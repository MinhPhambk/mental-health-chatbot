"""
Cấu hình toàn project. Load từ biến môi trường (.env) hoặc dùng default.
"""
import os
from pathlib import Path

from dotenv import load_dotenv

# Load .env nếu có (local dev). Trên production (HF Spaces) sẽ dùng Secrets.
load_dotenv()

# ============ Paths ============
ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.getenv("DATA_DIR", ROOT_DIR / "data"))
VECTOR_DIR = Path(os.getenv("VECTOR_DIR", ROOT_DIR / "backend" / ".chroma"))

# ============ Gemini ============
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# Model chat - mặc định dùng 2.5 flash-lite (free 1500 RPD).
# Có thể đổi sang "gemini-2.5-flash" (chất lượng tốt hơn) hoặc
# "gemini-3.1-flash-lite" (mới ra GA tháng 5/2026) tùy nhu cầu.
GEMINI_CHAT_MODEL = os.getenv("GEMINI_CHAT_MODEL", "gemini-2.5-flash-lite")

# Model embedding - text-only, GA từ 2025, hỗ trợ tiếng Việt và 100+ ngôn ngữ.
# Mặc định 3072 chiều; có thể truyền output_dimensionality để giảm xuống 768/1536.
GEMINI_EMBED_MODEL = os.getenv("GEMINI_EMBED_MODEL", "gemini-embedding-001")

# ============ RAG ============
CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "900"))         # ký tự / chunk
CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "150"))   # overlap để không cắt ngữ cảnh
TOP_K = int(os.getenv("TOP_K", "5"))                     # số chunk lấy ra cho mỗi câu hỏi
COLLECTION_NAME = os.getenv("COLLECTION_NAME", "mental_health_kb")

# ============ Server ============
PORT = int(os.getenv("PORT", "8000"))
# CORS - thêm domain frontend deploy của bạn vào đây, hoặc "*" khi dev
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*").split(",")

# ============ Auth ============
# Form đăng nhập + cookie phiên có chữ ký (thay cho HTTP Basic Auth).
# Đặt AUTH_ENABLED=false để tắt khi dev local.
AUTH_ENABLED = os.getenv("AUTH_ENABLED", "true").lower() == "true"
AUTH_USERNAME = os.getenv("AUTH_USERNAME", "user")
AUTH_PASSWORD = os.getenv("AUTH_PASSWORD", "user123")

# Khoá ký cookie phiên. Nên đặt SESSION_SECRET riêng ở production; mặc định suy
# ra từ mật khẩu để cookie vẫn ổn định qua các lần khởi động lại.
SESSION_SECRET = os.getenv("SESSION_SECRET") or ("an-yen-secret::" + AUTH_PASSWORD)
SESSION_COOKIE = "ay_session"
SESSION_MAX_AGE = int(os.getenv("SESSION_MAX_AGE", str(60 * 60 * 24 * 7)))  # 7 ngày

# ============ Safety ============
# Bật/tắt module phát hiện khủng hoảng. Luôn bật ở production.
ENABLE_CRISIS_DETECTION = os.getenv("ENABLE_CRISIS_DETECTION", "true").lower() == "true"

# System prompt cho bot. Giữ tone hỗ trợ, không chẩn đoán y khoa.
SYSTEM_PROMPT = """Bạn là một trợ lý hỗ trợ sức khỏe tâm thần, lắng nghe và đồng cảm.

NGUYÊN TẮC LÀM VIỆC:
1. Luôn lắng nghe, không phán xét, không xem nhẹ cảm xúc của người dùng.
2. Trả lời bằng tiếng Việt tự nhiên, ấm áp, gần gũi (xưng "mình", gọi người dùng là "bạn").
3. Dựa vào THÔNG TIN THAM KHẢO từ tài liệu chuyên môn được cung cấp dưới đây để trả lời.
   Nếu thông tin tham khảo không đủ, hãy nói rõ và đưa lời khuyên chung chung an toàn.
4. KHÔNG chẩn đoán bệnh, KHÔNG kê đơn thuốc, KHÔNG thay thế bác sĩ/chuyên gia tâm lý.
5. Khi vấn đề nghiêm trọng (trầm cảm nặng, lo âu kéo dài, ý nghĩ tự hại...), khuyến khích
   người dùng tìm đến chuyên gia tâm lý hoặc bác sĩ chuyên khoa.
6. Trả lời ngắn gọn, súc tích (3-6 câu), trừ khi người dùng yêu cầu giải thích chi tiết.
7. Cuối câu trả lời, có thể đặt 1 câu hỏi mở nhẹ nhàng để tiếp tục cuộc trò chuyện
   (không bắt buộc, chỉ khi phù hợp ngữ cảnh).

THÔNG TIN THAM KHẢO TỪ TÀI LIỆU:
---
{context}
---

Nếu phần thông tin tham khảo trống, hãy dựa vào kiến thức chung và nhắc người dùng rằng
tài liệu nội bộ không có nội dung trực tiếp về vấn đề này.
"""