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
import json
import logging
import secrets
from contextlib import asynccontextmanager
from pathlib import Path
from typing import List, Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, HTMLResponse, Response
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
# HTTP Basic Auth middleware
# Chặn toàn bộ truy cập (cả UI lẫn API) khi AUTH_ENABLED=true.
# Browser sẽ tự popup hỏi user/password lần đầu, sau đó nhớ cho session.
# =============================================================
@app.middleware("http")
async def basic_auth_middleware(request: Request, call_next):
    if not config.AUTH_ENABLED:
        return await call_next(request)

    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Basic "):
        try:
            decoded = base64.b64decode(auth_header[6:]).decode("utf-8")
            username, _, password = decoded.partition(":")
            # Constant-time compare để tránh timing attack
            user_ok = secrets.compare_digest(username, config.AUTH_USERNAME)
            pass_ok = secrets.compare_digest(password, config.AUTH_PASSWORD)
            if user_ok and pass_ok:
                return await call_next(request)
        except Exception:
            pass

    return Response(
        content="Cần đăng nhập để truy cập An Yên.",
        status_code=401,
        headers={"WWW-Authenticate": 'Basic realm="An Yen"'},
    )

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


@app.get("/safety", response_class=HTMLResponse)
async def page_safety(request: Request):
    return templates.TemplateResponse(
        request=request, name="safety.html", context=_page_context("safety"))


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