"""
RAG module: load PDF từ folder `data/`, chunk, embed bằng Gemini embeddings,
lưu vào ChromaDB persistent. Phục vụ retrieval cho từng query.
"""
from __future__ import annotations

import hashlib
import logging
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

import chromadb
import google.generativeai as genai
from chromadb.config import Settings
from pypdf import PdfReader

from . import config

log = logging.getLogger("rag")
log.setLevel(logging.INFO)


@dataclass
class RetrievedChunk:
    text: str
    source: str          # tên file PDF
    page: int            # số trang (1-indexed)
    score: float         # khoảng cách (càng nhỏ càng giống)


# ---------- PDF loading & chunking ----------

def _clean_text(text: str) -> str:
    """Dọn text raw từ PDF: bỏ ký tự lạ, gộp whitespace."""
    text = text.replace("\x00", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _split_into_chunks(
    text: str,
    chunk_size: int = config.CHUNK_SIZE,
    overlap: int = config.CHUNK_OVERLAP,
) -> list[str]:
    """
    Chunk theo paragraph + sliding window. Cố gắng cắt ở ranh giới câu/đoạn,
    không cắt giữa từ.
    """
    text = _clean_text(text)
    if len(text) <= chunk_size:
        return [text] if text else []

    chunks: list[str] = []
    start = 0
    n = len(text)
    while start < n:
        end = min(start + chunk_size, n)
        # Cố gắng lùi về dấu xuống dòng hoặc dấu câu gần nhất
        if end < n:
            window = text[start:end]
            for sep in ["\n\n", "\n", ". ", "! ", "? ", "; "]:
                idx = window.rfind(sep)
                if idx > chunk_size * 0.5:  # tránh cắt quá ngắn
                    end = start + idx + len(sep)
                    break
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= n:
            break
        start = max(end - overlap, start + 1)
    return chunks


def _read_pdf(path: Path) -> list[tuple[int, str]]:
    """Đọc PDF, trả về list (page_number, text)."""
    reader = PdfReader(str(path))
    pages = []
    for i, page in enumerate(reader.pages, start=1):
        try:
            text = page.extract_text() or ""
        except Exception as e:
            log.warning(f"Lỗi đọc trang {i} của {path.name}: {e}")
            text = ""
        if text.strip():
            pages.append((i, text))
    return pages


# ---------- Embedding ----------

def _embed_batch(texts: list[str], task_type: str) -> list[list[float]]:
    """
    Gọi Gemini embedding API. task_type: 'retrieval_document' khi index,
    'retrieval_query' khi search.
    """
    out: list[list[float]] = []
    # API hỗ trợ batch nhưng nhiều version SDK xử lý khác nhau → loop cho chắc.
    # Với folder data nhỏ (vài file PDF) thì tốc độ vẫn ổn.
    for t in texts:
        resp = genai.embed_content(
            model=f"models/{config.GEMINI_EMBED_MODEL}",
            content=t,
            task_type=task_type,
        )
        out.append(resp["embedding"])
    return out


# ---------- Vector store ----------

class RAGEngine:
    def __init__(self):
        if not config.GEMINI_API_KEY:
            raise RuntimeError(
                "GEMINI_API_KEY chưa được set. Tạo file backend/.env "
                "(copy từ .env.example) và dán API key vào."
            )
        genai.configure(api_key=config.GEMINI_API_KEY)

        config.VECTOR_DIR.mkdir(parents=True, exist_ok=True)
        self.client = chromadb.PersistentClient(
            path=str(config.VECTOR_DIR),
            settings=Settings(anonymized_telemetry=False),
        )
        # Không dùng embedding_function của Chroma -> tự embed bằng Gemini
        self.collection = self.client.get_or_create_collection(
            name=config.COLLECTION_NAME,
            metadata={"hnsw:space": "cosine"},
        )

    # ----- Indexing -----

    def _file_signature(self, path: Path) -> str:
        """Hash file để biết file đã thay đổi → re-index."""
        h = hashlib.md5()
        h.update(path.name.encode())
        h.update(str(path.stat().st_size).encode())
        h.update(str(int(path.stat().st_mtime)).encode())
        return h.hexdigest()

    def _already_indexed(self, file_sig: str) -> bool:
        existing = self.collection.get(where={"file_sig": file_sig}, limit=1)
        return len(existing.get("ids", [])) > 0

    def ingest_folder(self, folder: Path = config.DATA_DIR) -> dict:
        """
        Scan folder, ingest tất cả PDF. Skip file đã ingest (theo sig).
        Trả về thống kê.
        """
        folder = Path(folder)
        if not folder.exists():
            log.warning(f"Folder {folder} không tồn tại.")
            return {"files": 0, "chunks_added": 0}

        pdf_files = sorted(folder.glob("*.pdf"))
        if not pdf_files:
            log.warning(f"Không tìm thấy PDF trong {folder}.")
            return {"files": 0, "chunks_added": 0}

        total_added = 0
        files_processed = 0

        for pdf in pdf_files:
            sig = self._file_signature(pdf)
            if self._already_indexed(sig):
                log.info(f"⏭  Bỏ qua (đã index): {pdf.name}")
                files_processed += 1
                continue

            log.info(f"📖 Đang đọc: {pdf.name}")
            pages = _read_pdf(pdf)
            if not pages:
                log.warning(f"   → Không trích được text từ {pdf.name} (có thể là PDF scan).")
                continue

            # Chunk theo từng trang để giữ page metadata
            chunks_data: list[tuple[str, int]] = []  # (text, page_num)
            for page_num, page_text in pages:
                for c in _split_into_chunks(page_text):
                    chunks_data.append((c, page_num))

            if not chunks_data:
                continue

            log.info(f"   → Tạo {len(chunks_data)} chunks, đang embedding...")

            texts = [c[0] for c in chunks_data]
            embeddings = _embed_batch(texts, task_type="retrieval_document")

            ids = [f"{sig}_{i}" for i in range(len(chunks_data))]
            metadatas = [
                {"source": pdf.name, "page": page_num, "file_sig": sig}
                for _, page_num in chunks_data
            ]
            self.collection.add(
                ids=ids,
                documents=texts,
                embeddings=embeddings,
                metadatas=metadatas,
            )
            total_added += len(chunks_data)
            files_processed += 1
            log.info(f"   ✅ Đã index {len(chunks_data)} chunks từ {pdf.name}")

        return {"files": files_processed, "chunks_added": total_added}

    # ----- Retrieval -----

    def retrieve(self, query: str, top_k: int = config.TOP_K) -> list[RetrievedChunk]:
        if self.collection.count() == 0:
            return []
        q_emb = _embed_batch([query], task_type="retrieval_query")[0]
        res = self.collection.query(
            query_embeddings=[q_emb],
            n_results=top_k,
            include=["documents", "metadatas", "distances"],
        )
        out: list[RetrievedChunk] = []
        for doc, meta, dist in zip(
            res["documents"][0], res["metadatas"][0], res["distances"][0]
        ):
            out.append(
                RetrievedChunk(
                    text=doc,
                    source=meta.get("source", "unknown"),
                    page=int(meta.get("page", 0)),
                    score=float(dist),
                )
            )
        return out

    def stats(self) -> dict:
        return {
            "total_chunks": self.collection.count(),
            "embed_model": config.GEMINI_EMBED_MODEL,
            "chat_model": config.GEMINI_CHAT_MODEL,
        }


def build_context_block(chunks: Iterable[RetrievedChunk]) -> str:
    """Format các chunk thành block đưa vào prompt."""
    blocks = []
    for i, c in enumerate(chunks, 1):
        blocks.append(f"[Trích đoạn {i} – nguồn: {c.source}, trang {c.page}]\n{c.text}")
    return "\n\n".join(blocks)
