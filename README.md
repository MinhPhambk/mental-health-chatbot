# An Yên — Trợ lý sức khỏe tinh thần 💙

Ứng dụng web chatbot hỗ trợ **sức khỏe tinh thần** cho người dùng Việt Nam, xây dựng theo kiến trúc **RAG** (Retrieval-Augmented Generation): bot trả lời dựa trên kho tài liệu PDF chuyên môn tiếng Việt, kết hợp mô hình **Google Gemini**.

Toàn bộ frontend + backend gộp chung trong **một process FastAPI** (server-side render bằng Jinja2), nên cài đặt và triển khai rất gọn — không cần dựng riêng frontend.

> ⚠️ **Lưu ý quan trọng:** Đây là công cụ hỗ trợ tâm lý mang tính tham khảo, **KHÔNG thay thế** bác sĩ, chuyên gia tâm lý hay dịch vụ cấp cứu. Khi có dấu hiệu khủng hoảng, ứng dụng sẽ tự động hiển thị đường dây nóng hỗ trợ.

---

## 📋 Mục lục

1. [Tính năng chính](#-tính-năng-chính)
2. [Yêu cầu hệ thống](#-yêu-cầu-hệ-thống)
3. [Cài đặt từ đầu (chi tiết)](#-cài-đặt-từ-đầu-chi-tiết)
   - [Bước 1 — Cài Visual Studio Code](#bước-1--cài-visual-studio-code)
   - [Bước 2 — Cài Python](#bước-2--cài-python)
   - [Bước 3 — Tải mã nguồn về](#bước-3--tải-mã-nguồn-về)
   - [Bước 4 — Tạo môi trường ảo (venv)](#bước-4--tạo-môi-trường-ảo-venv)
   - [Bước 5 — Cài thư viện phụ thuộc](#bước-5--cài-thư-viện-phụ-thuộc)
   - [Bước 6 — Lấy API Key Gemini (miễn phí)](#bước-6--lấy-api-key-gemini-miễn-phí)
   - [Bước 7 — Tạo file cấu hình `.env`](#bước-7--tạo-file-cấu-hình-env)
   - [Bước 8 — Thêm tài liệu PDF](#bước-8--thêm-tài-liệu-pdf)
   - [Bước 9 — Chạy ứng dụng](#bước-9--chạy-ứng-dụng)
4. [Bảng cấu hình (.env)](#-bảng-cấu-hình-env)
5. [Cấu trúc thư mục](#-cấu-trúc-thư-mục)
6. [API Endpoints](#-api-endpoints)
7. [Triển khai (Deploy)](#-triển-khai-deploy)
8. [Xử lý lỗi thường gặp](#-xử-lý-lỗi-thường-gặp)
9. [Đẩy lên GitHub](#-đẩy-lên-github)

---

## ✨ Tính năng chính

| Tính năng | Mô tả |
|---|---|
| 💬 **Trò chuyện (RAG Chatbot)** | Chat thời gian thực (streaming SSE) với trợ lý "An". Câu trả lời dựa trên tài liệu PDF tiếng Việt được nạp vào hệ thống, có **trích dẫn nguồn + số trang**. |
| 🛡️ **Phát hiện khủng hoảng** | Tự động nhận diện tín hiệu tự hại/tự tử trong tin nhắn (tiếng Việt có dấu, không dấu, và tiếng Anh) → hiển thị ngay **đường dây nóng** thay vì để LLM trả lời. |
| 📊 **Theo dõi tâm trạng** | Ghi nhận cảm xúc hằng ngày, hiển thị biểu đồ 14 ngày gần nhất. |
| 📝 **Bài đánh giá tâm lý** | Các thang đo chuẩn: **PHQ‑9** (trầm cảm), **GAD‑7** (lo âu), **PSS‑10** (căng thẳng). |
| 🧘 **Công cụ thực hành** | Bài tập thở, grounding (neo giác quan), CBT thought record (ghi chép nhận thức). |
| 🆘 **Kế hoạch an toàn** | Trang an toàn & hỗ trợ kèm danh sách đường dây nóng tại Việt Nam. |
| 🔒 **Bảo vệ truy cập** | HTTP Basic Auth (bật/tắt qua `.env`) để chặn truy cập khi deploy công khai. |

**Công nghệ sử dụng:** FastAPI · Uvicorn · Jinja2 · ChromaDB (vector store) · Google Gemini (chat + embedding) · pypdf.

---

## 💻 Yêu cầu hệ thống

- **Python 3.10 → 3.12** (khuyến nghị 3.11)
- Kết nối Internet (để gọi Gemini API)
- Một tài khoản Google để lấy **API Key Gemini miễn phí**
- ~500 MB dung lượng trống (chủ yếu cho thư viện)

Hệ điều hành: Windows, macOS hoặc Linux đều chạy được.

---

## 🚀 Cài đặt từ đầu (chi tiết)

> Phần này hướng dẫn **từ con số 0** — kể cả khi máy bạn chưa có gì.

### Bước 1 — Cài Visual Studio Code

VS Code là trình soạn thảo code miễn phí, dễ dùng.

1. Tải tại: **https://code.visualstudio.com/**
2. Cài đặt như phần mềm thông thường.
3. Mở VS Code → vào tab **Extensions** (biểu tượng 4 ô vuông bên trái, hoặc `Ctrl+Shift+X`) → tìm và cài:
   - **Python** (của Microsoft) — bắt buộc
   - **Pylance** — gợi ý code (thường tự cài kèm Python)
4. Mở terminal tích hợp trong VS Code bằng menu **Terminal → New Terminal** (hoặc `` Ctrl+` ``). Mọi lệnh bên dưới gõ vào đây.

### Bước 2 — Cài Python

**Windows:**
1. Tải Python tại **https://www.python.org/downloads/** (chọn bản 3.11.x).
2. Khi cài, **BẮT BUỘC tích vào ô “Add Python to PATH”** ở màn hình đầu tiên, rồi bấm *Install Now*.
3. Kiểm tra: mở terminal gõ:
   ```bash
   python --version
   ```
   Phải hiện ra `Python 3.11.x`.

**macOS:**
```bash
# Nếu chưa có Homebrew, cài tại https://brew.sh trước
brew install python@3.11
python3 --version
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install python3.11 python3.11-venv python3-pip
python3 --version
```

> 💡 Trên macOS/Linux thường gõ `python3` và `pip3` thay cho `python` / `pip`.

### Bước 3 — Tải mã nguồn về

Nếu dự án đã ở trên GitHub:
```bash
git clone https://github.com/<tên-bạn>/mental-health-chatbot.git
cd mental-health-chatbot
```

Hoặc nếu đã có sẵn thư mục dự án, chỉ cần mở nó trong VS Code: **File → Open Folder**.

### Bước 4 — Tạo môi trường ảo (venv)

**Môi trường ảo** giúp cô lập thư viện của dự án này, tránh xung đột với Python hệ thống.

```bash
# Tạo venv (chỉ làm 1 lần)
python -m venv .venv
```

**Kích hoạt venv** (làm mỗi lần mở terminal mới):

| Hệ điều hành | Lệnh kích hoạt |
|---|---|
| Windows (PowerShell) | `.venv\Scripts\Activate.ps1` |
| Windows (CMD) | `.venv\Scripts\activate.bat` |
| macOS / Linux | `source .venv/bin/activate` |

Khi kích hoạt thành công, đầu dòng terminal sẽ có chữ **`(.venv)`**.

> 🪟 Nếu Windows báo lỗi *"running scripts is disabled"*, mở PowerShell với quyền Admin và chạy một lần:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

> 💡 Trong VS Code, bạn có thể bấm `Ctrl+Shift+P` → gõ **"Python: Select Interpreter"** → chọn interpreter nằm trong `.venv` để editor tự nhận đúng môi trường.

### Bước 5 — Cài thư viện phụ thuộc

Đảm bảo venv đang bật (`(.venv)` hiển thị), rồi chạy:

```bash
pip install -r requirements.txt
```

Lệnh này cài: FastAPI, Uvicorn, Pydantic, python-dotenv, google-generativeai, ChromaDB, pypdf, Jinja2.

### Bước 6 — Lấy API Key Gemini (miễn phí)

1. Truy cập **Google AI Studio**: https://aistudio.google.com/apikey
2. Đăng nhập bằng tài khoản Google.
3. Bấm **"Create API key"** → sao chép chuỗi key (dạng `AIza...`).
4. Giữ key này cẩn thận — **đừng commit lên GitHub** (file `.env` đã được `.gitignore` bỏ qua sẵn).

> Gói miễn phí của Gemini đủ cho học tập/thử nghiệm (giới hạn requests/ngày). Model mặc định `gemini-2.5-flash-lite` được chọn để tối ưu cho free tier.

### Bước 7 — Tạo file cấu hình `.env`

Sao chép file mẫu `.env.example` thành `.env`:

```bash
# macOS / Linux
cp .env.example .env

# Windows
copy .env.example .env
```

Mở `.env` trong VS Code và **dán API key** vào dòng `GEMINI_API_KEY`:

```ini
GEMINI_API_KEY=AIzaSyD...dán_key_của_bạn_vào_đây
```

Các giá trị còn lại có thể để mặc định. Xem [bảng cấu hình](#-bảng-cấu-hình-env) bên dưới để tinh chỉnh.

### Bước 8 — Thêm tài liệu PDF

Đặt các file PDF tiếng Việt (cẩm nang, tài liệu sức khỏe tinh thần…) vào thư mục **`data/`**.

Dự án đã có sẵn vài tài liệu mẫu trong `data/`. Bạn có thể thêm/bớt tùy ý — hệ thống sẽ tự quét và nạp khi khởi động.

> ⚠️ Chỉ hỗ trợ PDF có **text thật** (text-based). PDF dạng ảnh scan sẽ không trích xuất được nội dung.

### Bước 9 — Chạy ứng dụng

```bash
uvicorn app.main:app --reload --port 8000
```

- `--reload`: tự khởi động lại khi sửa code (tiện khi dev).
- Lần khởi động **đầu tiên** sẽ mất ~30 giây – 1 phút để chunk + embedding toàn bộ PDF. Các lần sau load nhanh nhờ ChromaDB đã lưu cache trong `backend/.chroma/`.

Mở trình duyệt và truy cập: **http://localhost:8000**

> 🔐 Mặc định `AUTH_ENABLED=true`, trình duyệt sẽ hỏi đăng nhập. Tài khoản mặc định: **user / user123** (đổi trong `.env`). Khi dev local có thể đặt `AUTH_ENABLED=false`.

---

## ⚙️ Bảng cấu hình (.env)

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `GEMINI_API_KEY` | *(trống)* | **Bắt buộc.** Khóa API Gemini. Thiếu key → chat không hoạt động. |
| `GEMINI_CHAT_MODEL` | `gemini-2.5-flash-lite` | Model sinh câu trả lời. Có thể đổi sang `gemini-2.5-flash` cho chất lượng cao hơn. |
| `GEMINI_EMBED_MODEL` | `gemini-embedding-001` | Model embedding để vector hóa tài liệu. |
| `CHUNK_SIZE` | `900` | Số ký tự mỗi đoạn (chunk) khi cắt tài liệu. |
| `CHUNK_OVERLAP` | `150` | Phần chồng lấn giữa các chunk (giữ ngữ cảnh liền mạch). |
| `TOP_K` | `5` | Số đoạn tài liệu liên quan nhất lấy ra cho mỗi câu hỏi. |
| `COLLECTION_NAME` | `mental_health_kb` | Tên collection trong ChromaDB. |
| `PORT` | `8000` | Cổng chạy server. **Hugging Face Spaces yêu cầu `7860`.** |
| `CORS_ORIGINS` | `*` | Domain được phép gọi API. Để `*` khi dev, đặt domain thật khi deploy. |
| `AUTH_ENABLED` | `true` | Bật/tắt HTTP Basic Auth. |
| `AUTH_USERNAME` | `user` | Tên đăng nhập Basic Auth. |
| `AUTH_PASSWORD` | `user123` | Mật khẩu Basic Auth. **Đổi trước khi deploy công khai!** |
| `ENABLE_CRISIS_DETECTION` | `true` | Bật/tắt bộ phát hiện khủng hoảng. **Luôn bật ở production.** |
| `DATA_DIR` | `./data` | Thư mục chứa PDF. |
| `VECTOR_DIR` | `./backend/.chroma` | Thư mục lưu vector store. |

---

## 📁 Cấu trúc thư mục

```
mental-health-chatbot/
├── app/
│   ├── main.py              # FastAPI · routes UI + API + Basic Auth
│   ├── config.py            # Đọc cấu hình từ .env
│   ├── rag.py               # ChromaDB + chunking + embedding + retrieval
│   ├── safety.py            # Phát hiện khủng hoảng + đường dây nóng
│   ├── templates/           # Giao diện Jinja2
│   │   ├── base.html
│   │   ├── chat.html        # GET /
│   │   ├── mood.html        # GET /mood
│   │   ├── assess.html      # GET /assess
│   │   ├── tools.html       # GET /tools
│   │   └── safety.html      # GET /safety
│   └── static/
│       ├── styles.css
│       └── js/              # common, chat, mood, assess, tools, safety
├── data/                    # 📄 Đặt file PDF tại đây
├── backend/.chroma/         # Vector DB (tự sinh, đã .gitignore)
├── requirements.txt         # Thư viện Python
├── .env.example             # Mẫu cấu hình
├── .env                      # Cấu hình thật (KHÔNG commit)
├── .gitignore
├── Dockerfile               # Đóng gói để deploy
├── README.md
└── REPORT.md                # Báo cáo dự án đầy đủ
```

---

## 🔌 API Endpoints

| Method & Path | Mô tả |
|---|---|
| `GET /` | Trang trò chuyện |
| `GET /mood` | Trang theo dõi tâm trạng |
| `GET /assess` | Trang bài đánh giá (PHQ‑9, GAD‑7, PSS‑10) |
| `GET /tools` | Trang công cụ thực hành |
| `GET /safety` | Trang an toàn & hỗ trợ |
| `GET /api/health` | Kiểm tra trạng thái server + RAG |
| `GET /api/stats` | Thông tin vector store (số chunk, model…) |
| `POST /api/ingest` | Quét lại thư mục `data/` và index PDF mới |
| `POST /api/chat` | Chat streaming (Server-Sent Events) |

---

## 🐳 Triển khai (Deploy)

### Hugging Face Spaces (miễn phí, khuyến nghị)

1. Tạo **Space** mới → chọn **SDK = Docker**, hardware **CPU basic** (miễn phí).
2. Push toàn bộ repo lên Space (`Dockerfile` đã cấu hình sẵn dùng port `7860`).
3. Vào **Settings → Variables and secrets**, thêm secret `GEMINI_API_KEY` (và `AUTH_PASSWORD` nếu muốn đổi).
4. Đợi build xong → truy cập tại `https://<user>-<space>.hf.space`.

Vì frontend + backend **chung một origin**, không cần cấu hình CORS hay URL backend — mở link là chạy.

### Docker (tự host)

```bash
docker build -t anyen .
docker run -p 7860:7860 -e GEMINI_API_KEY=AIza... anyen
```

---

## 🛠️ Xử lý lỗi thường gặp

| Triệu chứng | Nguyên nhân & cách xử lý |
|---|---|
| Chat báo lỗi `503` / "Chưa cấu hình GEMINI_API_KEY" | Chưa điền key vào `.env`, hoặc quên khởi động lại server sau khi sửa. |
| `command not found: uvicorn` | Chưa kích hoạt venv, hoặc chưa `pip install -r requirements.txt`. |
| Trình duyệt hỏi user/password | Đó là Basic Auth (`user`/`user123`). Đặt `AUTH_ENABLED=false` khi dev. |
| Bot trả lời "tài liệu không có nội dung" | Thư mục `data/` trống, hoặc PDF là ảnh scan (không có text). |
| Port `8000` đang bận | Đổi cổng: `uvicorn app.main:app --reload --port 8001`. |
| Sửa PDF nhưng nội dung không cập nhật | Gọi `POST /api/ingest`, hoặc khởi động lại server (hệ thống nhận diện file thay đổi qua hash). |

---

## 📤 Đẩy lên GitHub

Đảm bảo `.gitignore` đã loại trừ `.env`, `.venv/`, và `backend/.chroma/` (đã cấu hình sẵn). **Không bao giờ commit API key.**

```bash
git init
git add .
git commit -m "An Yên — mental health chatbot"
git branch -M main
git remote add origin https://github.com/<tên-bạn>/mental-health-chatbot.git
git push -u origin main
```

> ✅ Kiểm tra trước khi push: chạy `git status` và chắc chắn **`.env` KHÔNG** nằm trong danh sách file được commit.

---

## 📚 Tài liệu thêm

- `REPORT.md` — báo cáo dự án đầy đủ (kiến trúc, quyết định kỹ thuật, kết quả).

---

*Made with 💙 — An Yên không thay thế chuyên gia y tế. Trong tình huống khẩn cấp, hãy gọi **115** hoặc đường dây nóng phù hợp.*
