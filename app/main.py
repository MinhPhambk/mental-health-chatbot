"""
An Yên · FastAPI backend + frontend gộp chung.

Phân chia rõ ràng:
  - GET  /            → trang Trò chuyện
  - GET  /mood        → trang Tâm trạng
  - GET  /assess      → trang Đánh giá
  - GET  /tools       → trang Công cụ
  - GET  /safety      → trang An toàn & Hỗ trợ

  - GET  /api/health  → kiểm tra trạng thái
  - GET  /api/stats   → thông tin vector store
  - POST /api/ingest  → quét lại thư mục data/
  - POST /api/chat    → chat streaming (SSE)
"""

import asyncio
import base64
import hashlib
import hmac
import json
import logging
import secrets
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import List, Optional

from urllib.parse import parse_qs

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import (
    StreamingResponse, HTMLResponse, Response, RedirectResponse, JSONResponse,
)
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, Field

import google.generativeai as genai

from . import config
from .rag import RAGEngine
from .safety import detect_crisis

logging.basicConfig(level=logging.INFO, format="%(asctime)s · %(levelname)s · %(message)s")
log = logging.getLogger("anyen")

BASE_DIR = Path(__file__).parent
TEMPLATES_DIR = BASE_DIR / "templates"
STATIC_DIR = BASE_DIR / "static"
DATA_DIR = BASE_DIR.parent / "data"

rag_engine: Optional[RAGEngine] = None


# =============================================================
# Vòng đời ứng dụng: khởi tạo RAG khi startup
# =============================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    global rag_engine
    log.info("Khởi tạo An Yên…")

    if not config.GEMINI_API_KEY:
        log.warning("⚠ Chưa cấu hình GEMINI_API_KEY — chat sẽ không hoạt động.")
        rag_engine = None
    else:
        try:
            rag_engine = RAGEngine()
            stats = rag_engine.ingest_folder()
            log.info("RAG sẵn sàng · %d chunks · +%d mới",
                     rag_engine.stats()["total_chunks"], stats["chunks_added"])
        except Exception as e:
            log.exception("Lỗi khởi tạo RAG: %s", e)
            rag_engine = None

    yield
    log.info("Tạm biệt!")


# =============================================================
# Khởi tạo app
# =============================================================
app = FastAPI(
    title="An Yên",
    description="Trợ lý sức khỏe tinh thần cho người dùng Việt Nam",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =============================================================
# Form login + signed session cookie (thay cho HTTP Basic Auth)
# Chặn toàn bộ truy cập (UI + API) khi AUTH_ENABLED=true, trừ trang /login,
# /logout và tài nguyên tĩnh. Chưa đăng nhập: trang HTML -> redirect /login,
# API -> 401 JSON.
# =============================================================
# Đường dẫn không cần đăng nhập
_PUBLIC_PATHS = ("/login", "/logout", "/static", "/favicon.ico", "/api/health")


def _b64e(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).decode().rstrip("=")


def _b64d(s: str) -> bytes:
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def _sign(payload: str) -> str:
    sig = hmac.new(config.SESSION_SECRET.encode(), payload.encode(),
                   hashlib.sha256).digest()
    return _b64e(sig)


def _make_session_token(username: str) -> str:
    payload = _b64e(json.dumps({"u": username, "t": int(time.time())},
                               separators=(",", ":")).encode())
    return f"{payload}.{_sign(payload)}"


def _session_valid(request: Request) -> bool:
    token = request.cookies.get(config.SESSION_COOKIE)
    if not token or "." not in token:
        return False
    payload, _, sig = token.partition(".")
    if not hmac.compare_digest(sig, _sign(payload)):
        return False
    try:
        data = json.loads(_b64d(payload))
        return (time.time() - float(data.get("t", 0))) < config.SESSION_MAX_AGE
    except Exception:
        return False


def _set_session_cookie(resp: Response, username: str) -> None:
    resp.set_cookie(
        config.SESSION_COOKIE, _make_session_token(username),
        max_age=config.SESSION_MAX_AGE, httponly=True, samesite="lax",
    )


@app.middleware("http")
async def auth_middleware(request: Request, call_next):
    if not config.AUTH_ENABLED:
        return await call_next(request)

    path = request.url.path
    if path.startswith(_PUBLIC_PATHS) or _session_valid(request):
        return await call_next(request)

    if path.startswith("/api"):
        return JSONResponse({"detail": "Cần đăng nhập"}, status_code=401)
    return RedirectResponse(url="/login", status_code=302)

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))


# =============================================================
# Schemas
# =============================================================
class ChatMessage(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: List[ChatMessage] = Field(default_factory=list)


# =============================================================
# Routes UI — mỗi view là 1 trang HTML riêng
# =============================================================
PAGES = [
    {"key": "chat",   "path": "/",        "title": "Trò chuyện"},
    {"key": "mood",   "path": "/mood",    "title": "Tâm trạng"},
    {"key": "assess", "path": "/assess",  "title": "Đánh giá"},
    {"key": "tools",  "path": "/tools",   "title": "Công cụ"},
    {"key": "relax",  "path": "/relax",   "title": "Góc thư giãn"},
    {"key": "safety", "path": "/safety",  "title": "An toàn & Hỗ trợ"},
]


def _page_context(active: str) -> dict:
    """Context dùng chung cho mọi page (sidebar, active state)."""
    return {"pages": PAGES, "active": active}


@app.get("/", response_class=HTMLResponse)
async def page_chat(request: Request):
    return templates.TemplateResponse(
        request=request, name="chat.html", context=_page_context("chat"))


@app.get("/mood", response_class=HTMLResponse)
async def page_mood(request: Request):
    return templates.TemplateResponse(
        request=request, name="mood.html", context=_page_context("mood"))


@app.get("/assess", response_class=HTMLResponse)
async def page_assess(request: Request):
    return templates.TemplateResponse(
        request=request, name="assess.html", context=_page_context("assess"))


@app.get("/tools", response_class=HTMLResponse)
async def page_tools(request: Request):
    return templates.TemplateResponse(
        request=request, name="tools.html", context=_page_context("tools"))


@app.get("/relax", response_class=HTMLResponse)
async def page_relax(request: Request):
    return templates.TemplateResponse(
        request=request, name="relax.html", context=_page_context("relax"))


@app.get("/safety", response_class=HTMLResponse)
async def page_safety(request: Request):
    return templates.TemplateResponse(
        request=request, name="safety.html", context=_page_context("safety"))


# =============================================================
# Auth pages
# =============================================================
@app.get("/login", response_class=HTMLResponse)
async def page_login(request: Request):
    # Đã đăng nhập rồi thì vào thẳng app
    if not config.AUTH_ENABLED or _session_valid(request):
        return RedirectResponse(url="/", status_code=302)
    return templates.TemplateResponse(
        request=request, name="login.html", context={"error": None})


@app.post("/login", response_class=HTMLResponse)
async def do_login(request: Request):
    # Parse form urlencoded bằng stdlib để không phụ thuộc python-multipart.
    body = (await request.body()).decode("utf-8", "ignore")
    form = parse_qs(body)
    username = (form.get("username") or [""])[0]
    password = (form.get("password") or [""])[0]
    user_ok = secrets.compare_digest(username, config.AUTH_USERNAME)
    pass_ok = secrets.compare_digest(password, config.AUTH_PASSWORD)
    if user_ok and pass_ok:
        resp = RedirectResponse(url="/", status_code=302)
        _set_session_cookie(resp, username)
        return resp
    return templates.TemplateResponse(
        request=request, name="login.html",
        context={"error": "Sai tên đăng nhập hoặc mật khẩu."}, status_code=401)


@app.get("/logout")
async def do_logout():
    resp = RedirectResponse(url="/login", status_code=302)
    resp.delete_cookie(config.SESSION_COOKIE)
    return resp


# =============================================================
# API endpoints
# =============================================================
@app.get("/api/health")
async def health():
    rag_ready = False
    chunk_count = 0
    if rag_engine:
        try:
            chunk_count = rag_engine.stats()["total_chunks"]
            rag_ready = chunk_count > 0
        except Exception:
            pass
    return {
        "ok": True,
        "service": "anyen",
        "version": "2.0.0",
        "rag_ready": rag_ready,
        "chunk_count": chunk_count,
    }


@app.get("/api/stats")
async def stats():
    if not rag_engine:
        return {"error": "RAG chưa khởi tạo — kiểm tra GEMINI_API_KEY"}
    s = rag_engine.stats()
    return {
        "chunk_count": s["total_chunks"],
        "data_dir": str(DATA_DIR),
        "chat_model": s["chat_model"],
        "embed_model": s["embed_model"],
        "top_k": config.TOP_K,
    }


@app.post("/api/ingest")
async def ingest():
    if not rag_engine:
        raise HTTPException(503, "RAG chưa khởi tạo")
    try:
        result = rag_engine.ingest_folder()
        return {"ok": True, **result}
    except Exception as e:
        raise HTTPException(500, str(e))


@app.post("/api/chat")
async def chat(req: ChatRequest):
    if not config.GEMINI_API_KEY:
        raise HTTPException(503, "Chưa cấu hình GEMINI_API_KEY trên máy chủ")
    if not rag_engine:
        raise HTTPException(503, "RAG chưa khởi tạo")

    return StreamingResponse(
        _stream_chat(req),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


def _sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


async def _stream_chat(req: ChatRequest):
    """Generator phát SSE — phân nhánh sớm nếu phát hiện khủng hoảng."""
    # 1) Kiểm tra khủng hoảng trước khi gọi LLM
    if config.ENABLE_CRISIS_DETECTION:
        crisis = detect_crisis(req.message)
        if crisis.is_crisis:
            log.warning("Phát hiện khủng hoảng: %s", crisis.matched_keywords)
            yield _sse("crisis", {"matched": crisis.matched_keywords})
            for chunk in _split_for_stream(crisis.message):
                yield _sse("token", {"text": chunk})
                await asyncio.sleep(0.03)
            yield _sse("done", {"sources": []})
            return

    # 2) Retrieve context từ RAG
    try:
        retrieved = rag_engine.retrieve(req.message)
    except Exception as e:
        log.exception("Lỗi retrieve: %s", e)
        yield _sse("error", {"message": f"Lỗi tra cứu tài liệu: {e}"})
        return

    sources = [
        {"source": r.source, "page": r.page, "score": round(r.score, 3)}
        for r in retrieved
    ]
    yield _sse("sources", {"sources": sources})

    # 3) Gọi Gemini stream
    context_block = "\n\n".join(
        f"[Nguồn: {r.source} · trang {r.page}]\n{r.text}"
        for r in retrieved
    ) or "(Không có ngữ cảnh từ tài liệu — trả lời dựa trên hiểu biết chung.)"

    # Lịch sử hội thoại để duy trì mạch
    history_lines = []
    for m in req.history[-10:]:  # giữ 10 lượt gần nhất
        speaker = "Người dùng" if m.role == "user" else "An"
        history_lines.append(f"{speaker}: {m.content}")
    history_block = "\n".join(history_lines) if history_lines else "(Bắt đầu cuộc trò chuyện)"

    full_prompt = (
        f"{config.SYSTEM_PROMPT}\n\n"
        f"=== NGỮ CẢNH TỪ TÀI LIỆU ===\n{context_block}\n\n"
        f"=== LỊCH SỬ TRÒ CHUYỆN ===\n{history_block}\n\n"
        f"=== TIN NHẮN HIỆN TẠI CỦA NGƯỜI DÙNG ===\n{req.message}\n\n"
        f"=== TRẢ LỜI CỦA AN (tiếng Việt, ấm áp, súc tích) ==="
    )

    try:
        model = genai.GenerativeModel(config.GEMINI_CHAT_MODEL)
        resp = await asyncio.to_thread(
            model.generate_content,
            full_prompt,
            stream=True,
            generation_config={
                "temperature": 0.7,
                "max_output_tokens": 1024,
            },
        )

        for chunk in resp:
            if chunk.text:
                yield _sse("token", {"text": chunk.text})
                await asyncio.sleep(0)  # nhường event loop

    except Exception as e:
        log.exception("Lỗi Gemini: %s", e)
        yield _sse("error", {"message": f"Lỗi từ máy chủ ngôn ngữ: {e}"})
        return

    yield _sse("done", {"sources": sources})


def _split_for_stream(text: str, chunk_size: int = 24):
    """Cắt text thành các đoạn nhỏ cho hiệu ứng streaming mượt."""
    for i in range(0, len(text), chunk_size):
        yield text[i:i + chunk_size]