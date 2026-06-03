# BÁO CÁO DỰ ÁN

# An Yên — Ứng dụng chăm sóc sức khỏe tinh thần

> *"Một không gian an toàn để lắng nghe."*

---

## 1. Tóm tắt dự án

**An Yên** là ứng dụng web hỗ trợ sức khỏe tinh thần bằng tiếng Việt, được thiết kế
cho cộng đồng học sinh – sinh viên – phụ huynh và người dùng phổ thông. Khác với một
chatbot đơn thuần, An Yên tích hợp **bốn nhóm tính năng** chính, tạo thành một hệ sinh
thái nhỏ giúp người dùng tự chăm sóc bản thân:

1. **Trò chuyện thấu cảm** với mô hình ngôn ngữ Gemini, được tăng cường bằng RAG
   (Retrieval-Augmented Generation) dựa trên tài liệu PDF chuyên môn.
2. **Theo dõi tâm trạng** hằng ngày với biểu đồ trực quan 14 ngày.
3. **Bài đánh giá sàng lọc** theo các thang đo chuẩn quốc tế: PHQ-9, GAD-7, PSS-10.
4. **Công cụ thực hành** ngay lập tức: bài tập thở, grounding 5-4-3-2-1, ghi chép CBT.
5. **Kế hoạch an toàn cá nhân** và danh bạ đường dây nóng tại Việt Nam.

Toàn bộ dữ liệu cá nhân (nhật ký tâm trạng, kết quả đánh giá, kế hoạch an toàn)
được lưu hoàn toàn **cục bộ trên trình duyệt người dùng** thông qua `localStorage`,
**không gửi về máy chủ**, đảm bảo quyền riêng tư tuyệt đối.

Toàn bộ chi phí vận hành ở mức sử dụng cá nhân hoặc demo có thể giữ ở **0 đồng**
nhờ sử dụng các tầng miễn phí của Google AI Studio (Gemini), Hugging Face Spaces
và Vercel.

---

## 2. Mục tiêu & đối tượng người dùng

### 2.1 Vấn đề muốn giải quyết

Tại Việt Nam, các rào cản tiếp cận hỗ trợ tâm lý còn rất lớn: thiếu chuyên gia,
chi phí cao, sự kỳ thị xã hội, và đặc biệt là sự thiếu hiểu biết về sức khỏe
tinh thần. Người trẻ và phụ huynh thường không biết bắt đầu từ đâu khi nhận ra
mình hoặc người thân đang gặp khó khăn.

### 2.2 Đối tượng người dùng

- **Học sinh, sinh viên**: cần một nơi để giãi bày, tự đánh giá mức độ căng thẳng,
  học các kỹ năng quản lý cảm xúc.
- **Phụ huynh, giáo viên**: cần kiến thức về sức khỏe tinh thần trẻ vị thành niên.
- **Người trưởng thành**: cần công cụ tự chăm sóc giữa các buổi tư vấn chuyên môn,
  hoặc khi chưa sẵn sàng gặp chuyên gia.

### 2.3 Định vị

An Yên **không thay thế** chuyên gia tâm lý hay bác sĩ. Vai trò của ứng dụng:

- Là **bước đầu tiên** giúp người dùng làm quen với chăm sóc sức khỏe tinh thần.
- Là **công cụ tự theo dõi** giữa các buổi tư vấn.
- Là **cầu nối** đến các đường dây nóng và chuyên gia khi cần thiết.

---

## 3. Tính năng chi tiết

### 3.1 Trò chuyện (RAG Chatbot)

| Thuộc tính | Mô tả |
|---|---|
| **Mô hình ngôn ngữ** | Gemini 2.5 Flash-Lite (mặc định, miễn phí 1.500 lượt/ngày) |
| **Mô hình embedding** | Gemini `text-embedding-004` (768 chiều, miễn phí) |
| **Dữ liệu RAG** | Các file PDF trong thư mục `data/` — được tự động chunk + embed lần đầu khởi động |
| **Streaming** | Phản hồi từng token qua SSE (Server-Sent Events), không phải chờ trọn câu |
| **Trích dẫn nguồn** | Mỗi câu trả lời hiển thị danh sách file PDF + số trang đã tham chiếu |
| **Lưu lịch sử** | Lưu vào `localStorage` (tối đa 50 lượt gần nhất) |
| **Multi-turn** | Gửi toàn bộ ngữ cảnh hội thoại để duy trì mạch chuyện |
| **Câu gợi ý mở đầu** | 4 prompt mẫu giúp người dùng dễ bắt đầu |

**Phát hiện khủng hoảng (Crisis detection):**
Hệ thống quét tin nhắn người dùng bằng danh sách 30+ từ khóa nguy hiểm (tiếng Việt
có dấu / không dấu / tiếng Anh). Khi phát hiện, hệ thống **không chuyển tin nhắn
cho LLM**, mà trả lời bằng một thông điệp được soạn sẵn kèm danh sách đường dây nóng.
Nguyên tắc: thà false-positive (hiển thị hotline thừa) còn hơn bỏ sót.

### 3.2 Theo dõi tâm trạng (Mood Tracker)

- **Ghi nhận** tâm trạng theo thang 5 mức (rất tệ → rất tốt) với biểu cảm, kèm
  ghi chú tùy chọn.
- **Biểu đồ đường** 14 ngày gần nhất, vẽ bằng SVG thuần (không phụ thuộc thư viện).
- **Lịch sử** 20 ghi chép gần nhất với khả năng xóa.
- **Thống kê** trung bình cảm xúc 7 ngày gần nhất.

### 3.3 Bài đánh giá sàng lọc

Ba thang đo chuẩn quốc tế đã được Việt hóa:

| Bài | Tên đầy đủ | Số câu | Thang điểm | Đo gì |
|---|---|---|---|---|
| **PHQ-9** | Patient Health Questionnaire-9 | 9 | 0–27 | Mức độ trầm cảm trong 2 tuần |
| **GAD-7** | Generalized Anxiety Disorder-7 | 7 | 0–21 | Mức độ lo âu trong 2 tuần |
| **PSS-10** | Perceived Stress Scale-10 | 10 | 0–40 | Cảm nhận căng thẳng tháng qua |

**Đặc điểm kỹ thuật:**
- Tính điểm tự động, phân tầng kết quả (vd: tối thiểu / nhẹ / trung bình / nặng).
- PSS-10 xử lý chính xác 4 câu hỏi đảo điểm (reverse-scored items).
- PHQ-9 có **flag đặc biệt** cho câu 9 (suy nghĩ tự hại): nếu người dùng chọn từ
  mức 1 trở lên, hiển thị cảnh báo khẩn cấp + đường dây nóng.
- Mỗi lần làm bài đều được lưu vào lịch sử để theo dõi xu hướng.
- Sau mỗi bài có gợi ý bước tiếp theo (làm bài tập, trò chuyện, gặp chuyên gia).

### 3.4 Công cụ thực hành

| Công cụ | Mô tả | Thời lượng |
|---|---|---|
| **Thở 4–7–8** | Kỹ thuật thở thư giãn của Dr. Andrew Weil. Hít vào 4s, giữ 7s, thở ra 8s | 3–5 chu kỳ |
| **Thở hình hộp** | 4-4-4-4. Sử dụng phổ biến trong huấn luyện đặc nhiệm | 5 phút |
| **Grounding 5-4-3-2-1** | Bài tập 5 giác quan đưa tâm trí về hiện tại — đặc hiệu cho cơn lo âu cấp | 3–5 phút |
| **Ghi chép suy nghĩ CBT** | 7 bước phân tích & cân bằng lại một suy nghĩ tiêu cực | 10–15 phút |

Bài tập thở có **animation SVG đồng bộ với nhịp thở** (vòng tròn phình ra/xẹp vào),
mang lại trải nghiệm trực quan thay vì chỉ hiển thị số đếm ngược.

CBT thought record tự lưu nháp khi người dùng gõ, không sợ mất dữ liệu.

### 3.5 An toàn & Hỗ trợ

**Kế hoạch an toàn (Stanley-Brown Safety Plan)** — chuẩn mực hàng đầu thế giới về
can thiệp dự phòng tự tử, gồm 6 mục để người dùng điền trước khi khủng hoảng:

1. Dấu hiệu cảnh báo của cá nhân
2. Cách tự xoa dịu (làm một mình)
3. Người và nơi giúp giải khuây
4. Người tin tưởng có thể nhờ giúp đỡ
5. Chuyên gia và dịch vụ có thể liên hệ
6. Bảo vệ môi trường an toàn

**Danh bạ đường dây nóng** đầy đủ tại Việt Nam:

| Tên | Số | Giờ hoạt động |
|---|---|---|
| Ngày Mai — Phòng chống tự tử | 1800-599-920 | Thứ 4–CN, 13:00–20:30 |
| Tổng đài Quốc gia Bảo vệ Trẻ em | 111 | 24/7 |
| Cấp cứu y tế | 115 | 24/7 |
| Công an | 113 | 24/7 |

---

## 4. Kiến trúc & công nghệ

### 4.1 Sơ đồ kiến trúc

```
┌─────────────────────┐         HTTPS/SSE         ┌──────────────────────┐
│                     │ ───────────────────────▶  │                      │
│   Trình duyệt       │                            │   FastAPI Backend    │
│   (Vercel/CDN)      │ ◀───────────────────────  │   (Hugging Face)     │
│                     │      streaming text        │                      │
│   • HTML/CSS/JS     │                            │  ┌────────────────┐  │
│   • localStorage    │                            │  │  RAG Engine    │  │
│     (data riêng tư) │                            │  │  • ChromaDB    │  │
│                     │                            │  │  • PDF chunker │  │
└─────────────────────┘                            │  └───────┬────────┘  │
                                                   │          │           │
                                                   │  ┌───────▼────────┐  │
                                                   │  │ Safety Filter  │  │
                                                   │  │ (keyword-based)│  │
                                                   │  └───────┬────────┘  │
                                                   └──────────┼───────────┘
                                                              │
                                                              ▼
                                                   ┌──────────────────────┐
                                                   │  Google Gemini API   │
                                                   │  • text-embedding-004│
                                                   │  • 2.5-flash-lite    │
                                                   └──────────────────────┘
```

### 4.2 Ngăn xếp công nghệ (Tech stack)

| Lớp | Công nghệ | Phiên bản | Lý do chọn |
|---|---|---|---|
| **LLM** | Google Gemini 2.5 Flash-Lite | API mới nhất | Free 1.500 req/ngày, tiếng Việt tốt |
| **Embedding** | Gemini `text-embedding-004` | – | Free, hỗ trợ đa ngôn ngữ tốt |
| **Backend** | FastAPI + Uvicorn (Python) | 0.115.0 | Async tự nhiên, SSE dễ implement |
| **Vector DB** | ChromaDB | 0.5.15 | Embedded, không cần service riêng |
| **PDF parser** | pypdf | 5.0.1 | Pure-Python, không cần system dependencies |
| **Frontend** | HTML/CSS/JS thuần | – | Không cần build tool, dễ deploy |
| **Markdown render** | marked.js | CDN | Nhẹ, nhanh, đủ dùng |
| **Fonts** | Fraunces + Geist + JetBrains Mono | Google Fonts | Cảm xúc + sạch sẽ + kỹ thuật |
| **Hosting BE** | Hugging Face Spaces (Docker) | Free tier | 16GB RAM, không ngủ, miễn phí |
| **Hosting FE** | Vercel hoặc Cloudflare Pages | Free tier | Bandwidth 100GB+/tháng |

### 4.3 Hệ thống thiết kế (Design System)

**Bảng màu** — chủ đề "wellness editorial", lấy cảm hứng từ tạp chí thiền và
không gian phòng tư vấn ấm áp:

- Nền chính: `#F2EBDD` (kem ấm)
- Bề mặt thẻ: `#FAF5EB` (kem sáng hơn)
- Mực chính: `#2A332D` (xanh rừng đậm)
- Nhấn chính: `#B85C3E` (terracotta / đất nung)
- Sidebar: `#2A332D` (xanh rừng tối)
- Cảnh báo: `#8C3838` (đỏ ấm, không gắt)

**Typography:**

- **Fraunces** (serif có chữ nghiêng đẹp): tiêu đề, nhấn — tạo cảm giác văn chương,
  ấm áp, gần với nhật ký giấy hơn là sản phẩm phần mềm.
- **Geist** (sans hiện đại): body, UI — đảm bảo dễ đọc trên mọi kích thước.
- **JetBrains Mono**: dùng cho mã số, điểm số đánh giá, mã định danh — tạo điểm
  nhấn kỹ thuật, dễ phân biệt.

**Thành phần đặc biệt:**

- Lớp grain texture nhẹ trên toàn trang (SVG `feTurbulence`) → cảm giác hữu cơ,
  bớt "phẳng" như app thông thường.
- Vòng tròn animation thở (4–8 giây transition) → trải nghiệm thiền trực quan.
- Biểu đồ SVG vẽ tay, không dùng thư viện chart → nhẹ và đồng nhất phong cách.

---

## 5. Cấu trúc thư mục

```
anyen/
├── app/                          # Toàn bộ ứng dụng FastAPI
│   ├── __init__.py
│   ├── main.py                   # Routes UI + API trong một process
│   ├── config.py                 # Đọc cấu hình từ .env
│   ├── rag.py                    # PDF loader + chunking + ChromaDB
│   ├── safety.py                 # Phát hiện khủng hoảng (keyword-based)
│   │
│   ├── templates/                # Jinja2 templates
│   │   ├── base.html             # Layout chung: sidebar + slot main
│   │   ├── chat.html             # → GET /
│   │   ├── mood.html             # → GET /mood
│   │   ├── assess.html           # → GET /assess
│   │   ├── tools.html            # → GET /tools
│   │   └── safety.html           # → GET /safety
│   │
│   └── static/                   # File tĩnh phục vụ qua /static/*
│       ├── styles.css
│       └── js/
│           ├── common.js         # Load mọi trang: Store, utilities, settings modal
│           ├── chat.js           # Chỉ load ở /
│           ├── mood.js           # Chỉ load ở /mood
│           ├── assess.js         # Chỉ load ở /assess
│           ├── tools.js          # Chỉ load ở /tools
│           └── safety.js         # Chỉ load ở /safety
│
├── data/                         # Người dùng đặt PDF vào đây
├── Dockerfile                    # Cho Hugging Face Spaces (port 7860)
├── requirements.txt              # 8 thư viện Python
├── .env.example                  # Template cấu hình
├── .gitignore
├── README.md                     # Quick start
└── REPORT.md                     # File này
```

**Tổng kích thước mã nguồn** (không tính PDF): ~120 KB — đọc và hiểu hết được trong vài giờ.

### 5.1 Kiến trúc full-stack một process

Khác với mô hình FE/BE tách rời thường gặp, An Yên gộp cả frontend và backend vào **một process FastAPI duy nhất**:

- FastAPI vừa serve **trang HTML** (qua Jinja2 templates) vừa cung cấp **API endpoints**.
- File tĩnh CSS/JS được mount tại `/static/*` thông qua `StaticFiles`.
- Mỗi tab điều hướng là một **URL thực** (`/`, `/mood`, `/assess`, …), không phải SPA hidden views.
- Sidebar dùng chung qua template `base.html`, kế thừa bằng cú pháp `{% extends "base.html" %}`.
- JavaScript được tách theo trang: chỉ tải code cần thiết cho view hiện tại.

**Ưu điểm:**

- Triển khai đơn giản — chỉ cần 1 lệnh `uvicorn`, không cần CORS, không cần cấu hình backend URL.
- Mỗi page có URL riêng → hỗ trợ bookmark, share link, back/forward, SEO.
- Mỗi page tải nhẹ hơn (không bundle toàn bộ JS của 5 view).
- Cùng origin → tránh các vấn đề CORS, cookie, CSRF khi mở rộng sau này.

---

## 6. Hướng dẫn cài đặt & vận hành

### 6.1 Yêu cầu

- Python 3.10 trở lên
- Khóa API Gemini (miễn phí, không cần thẻ tín dụng): https://aistudio.google.com/apikey
- Một số file PDF tài liệu chuyên môn về sức khỏe tinh thần (tiếng Việt)

### 6.2 Chạy thử trên máy (local)

```bash
# 1. Cài đặt thư viện Python
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# 2. Cấu hình API key
cp .env.example .env
# Mở file .env, điền giá trị cho GEMINI_API_KEY

# 3. Đặt PDF tài liệu vào thư mục data/
# Ví dụ: data/Sổ tay chăm sóc sức khoẻ tinh thần.pdf

# 4. Khởi động backend (từ thư mục gốc dự án)
cd ..
uvicorn backend.main:app --reload --port 8000
```

**Lần đầu khởi động** sẽ mất 30 giây đến 1 phút để chunk và embed các file PDF.
Kết quả được lưu vào `backend/.chroma/` — các lần sau khởi động trong vài giây.

```bash
# 5. Chạy frontend (terminal riêng)
cd frontend
python -m http.server 5500
# Truy cập http://localhost:5500
```

Frontend sẽ tự kết nối tới backend tại `http://localhost:8000`.

### 6.3 Kiểm tra hệ thống

```bash
# Kiểm tra trạng thái backend
curl http://localhost:8000/

# Xem thông tin vector store
curl http://localhost:8000/api/stats

# Buộc index lại tất cả PDF (sau khi thêm file mới)
curl -X POST http://localhost:8000/api/ingest

# Gửi thử một câu hỏi
curl -N -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Làm sao để giảm lo âu trước giờ đi ngủ?","history":[]}'
```

---

## 7. Triển khai miễn phí lên cloud

### 7.1 Backend lên Hugging Face Spaces

1. Đăng ký tài khoản tại https://huggingface.co (miễn phí).
2. Tạo Space mới: **New Space** → Space SDK chọn **Docker** → Hardware: **CPU basic (Free)**.
3. Push toàn bộ mã nguồn lên Space:

   ```bash
   git clone https://huggingface.co/spaces/<username>/<space-name>
   # Sao chép toàn bộ file dự án vào (kể cả Dockerfile)
   git add . && git commit -m "Initial deployment" && git push
   ```

4. Vào **Settings → Variables and secrets** của Space, thêm secret mới:
   - Key: `GEMINI_API_KEY`
   - Value: (dán API key)

5. Đợi quá trình build (~3–5 phút). Khi xong, API sẽ truy cập được tại địa chỉ:
   `https://<username>-<space-name>.hf.space`

**Lưu ý:** File PDF trong `data/` sẽ được commit kèm vào repo Space. Nếu là tài liệu
nhạy cảm hoặc bản quyền giới hạn, hãy đặt Space ở chế độ **Private** hoặc upload
qua endpoint riêng được bảo vệ.

### 7.2 Frontend lên Vercel

1. Push mã nguồn lên GitHub (public hoặc private đều được).
2. Đăng nhập https://vercel.com bằng tài khoản GitHub.
3. Click **New Project** → chọn repo vừa push.
4. Cấu hình:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Other
   - **Build Command**: (để trống)
   - **Output Directory**: `.`
5. Deploy. Sau ~30 giây sẽ có URL `https://<your-app>.vercel.app`.
6. Mở ứng dụng → vào **Cấu hình** (icon bánh răng góc trái) → dán URL Hugging Face
   Space vào → Lưu.

### 7.3 Tổng chi phí

| Hạng mục | Nhà cung cấp | Chi phí | Giới hạn miễn phí |
|---|---|---|---|
| LLM Gemini | Google AI Studio | 0 đ | 1.500 lượt/ngày (Flash-Lite) |
| Backend hosting | Hugging Face Spaces | 0 đ | 16GB RAM, không ngủ |
| Frontend hosting | Vercel | 0 đ | 100GB bandwidth/tháng |
| Vector DB | ChromaDB (embedded) | 0 đ | Lưu local trong container |
| Tên miền | Vercel/HF subdomain | 0 đ | `.vercel.app` / `.hf.space` |
| **Tổng** | | **0 đ** | |

Quy mô có thể phục vụ: ~50 người dùng tích cực mỗi ngày (mỗi người ~30 lượt chat).

---

## 8. Tài liệu API

### 8.1 Các endpoint

| Method | Path | Mô tả |
|---|---|---|
| `GET` | `/` | Kiểm tra trạng thái máy chủ |
| `GET` | `/api/stats` | Thông tin vector store (số chunk, model) |
| `POST` | `/api/ingest` | Quét lại thư mục `data/` và index PDF mới |
| `POST` | `/api/chat` | Chat với bot (streaming SSE) |

### 8.2 Định dạng `/api/chat`

**Request body** (JSON):

```json
{
  "message": "Câu hỏi của người dùng",
  "history": [
    { "role": "user", "content": "Tin nhắn trước của user" },
    { "role": "assistant", "content": "Trả lời trước của bot" }
  ]
}
```

**Response**: Stream SSE với các loại sự kiện:

| Event | Data | Khi nào gửi |
|---|---|---|
| `crisis` | `{ "matched": ["muốn chết", ...] }` | Phát hiện từ khóa nguy hiểm |
| `sources` | `{ "sources": [{ "source": "...", "page": 3, "score": 0.42 }] }` | Sau khi retrieve, trước khi LLM trả lời |
| `token` | `{ "text": "đoạn text" }` | Mỗi token mới từ LLM |
| `error` | `{ "message": "..." }` | Có lỗi xảy ra |
| `done` | `{ "sources": [...] }` | Kết thúc stream |

---

## 9. Cấu hình

Toàn bộ cấu hình qua file `.env` ở thư mục `backend/`:

```bash
# Bắt buộc
GEMINI_API_KEY=khóa_của_bạn

# Tùy chọn (có giá trị mặc định)
GEMINI_CHAT_MODEL=gemini-2.5-flash-lite    # Model trả lời chính
GEMINI_EMBED_MODEL=text-embedding-004      # Model embedding
CHUNK_SIZE=900                              # Kích thước chunk (ký tự)
CHUNK_OVERLAP=150                           # Phần overlap giữa chunks
TOP_K=5                                     # Số chunk lấy ra mỗi câu hỏi
CORS_ORIGINS=*                              # Domain được phép gọi API
ENABLE_CRISIS_DETECTION=true                # Bật bộ lọc khủng hoảng
PORT=8000                                   # Port server
```

### Bảng tinh chỉnh

| Bạn muốn… | Sửa ở đâu |
|---|---|
| Đổi giọng điệu / phong cách của bot | `backend/config.py` → `SYSTEM_PROMPT` |
| Thêm hoặc sửa đường dây nóng | `backend/safety.py` → `HELPLINES` và `frontend/app.js` → `Safety.HOTLINES` |
| Bổ sung từ khóa khủng hoảng | `backend/safety.py` → `CRISIS_KEYWORDS` |
| Đổi model Gemini | `.env` → `GEMINI_CHAT_MODEL` (thử `gemini-2.5-flash` hoặc `gemini-3.1-flash-lite`) |
| Thay đổi màu sắc / font / layout | `frontend/styles.css` → biến CSS ở `:root` |
| Đổi câu hỏi gợi ý mở đầu | `frontend/index.html` → `.suggested-btn` |
| Thêm bài đánh giá mới | `frontend/app.js` → `Assess.TESTS` |
| Thêm công cụ thực hành mới | `frontend/app.js` → `Tools.openTool()` + thêm card vào HTML |

---

## 10. Bảo mật & quyền riêng tư

### 10.1 Nguyên tắc

- **Không có hệ thống đăng nhập**: ứng dụng không yêu cầu tên, email, hay bất kỳ
  thông tin định danh nào của người dùng.
- **Dữ liệu cá nhân lưu cục bộ**: nhật ký tâm trạng, kết quả đánh giá, ghi chép CBT,
  kế hoạch an toàn — tất cả chỉ lưu trên trình duyệt của người dùng
  (`localStorage`), **không bao giờ rời khỏi thiết bị**.
- **Tin nhắn chat**: được gửi tới backend để xử lý → backend gửi đến Gemini API.
  Trong cấu hình mặc định, **chỉ tin nhắn hiện tại + lịch sử ngữ cảnh** được gửi
  qua mạng. Backend **không lưu trữ** chat vào cơ sở dữ liệu nào.

### 10.2 Lưu ý quan trọng về Gemini Free Tier

Theo điều khoản của Google AI Studio, dữ liệu gửi qua **bậc miễn phí** của Gemini
API **có thể được Google sử dụng để cải thiện sản phẩm** (training). Khi triển khai
cho người dùng thật:

- Nếu xử lý dữ liệu nhạy cảm: **nâng cấp lên bậc trả phí** (bật billing trong Google
  Cloud, chuyển sang chế độ pay-as-you-go) — khi đó dữ liệu không được dùng để
  training.
- Hoặc cân nhắc **Vertex AI** (Google Cloud, có hợp đồng dữ liệu doanh nghiệp).

### 10.3 Pháp lý

Nếu cung cấp dịch vụ cho người dùng ở **EU/UK/Thụy Sĩ**, Google **bắt buộc** dùng
bậc trả phí của Gemini API. Đây là yêu cầu của điều khoản dịch vụ.

---

## 11. Giới hạn & cảnh báo

### 11.1 Giới hạn kỹ thuật

| Vấn đề | Mức ảnh hưởng | Khuyến nghị |
|---|---|---|
| PDF dạng ảnh scan không trích được text | Cao — phụ thuộc nguồn tài liệu | OCR trước bằng `ocrmypdf` |
| Free tier Gemini có giới hạn 1.500 lượt/ngày | Trung bình — đủ cho demo | Theo dõi qua dashboard, nâng cấp khi cần |
| ChromaDB embedded mất khi container reset | Trung bình — re-index sẽ tự chạy | Mount volume nếu deploy quy mô lớn |
| Crisis detection dựa trên keyword | Có khả năng bỏ sót | Bổ sung classifier ML khi mở rộng |
| Lịch sử chat tối đa 50 lượt | Thấp | Tăng giới hạn nếu cần |

### 11.2 Cảnh báo về phạm vi sử dụng

> **An Yên là công cụ hỗ trợ, KHÔNG phải dịch vụ y tế.**

- Không chẩn đoán bệnh — chỉ sàng lọc và đề nghị gặp chuyên gia.
- Không kê đơn thuốc.
- Không thay thế trị liệu chuyên môn.
- Crisis detection có thể bỏ sót — không phải hệ thống can thiệp y tế.

Mọi giao diện đều có disclaimer phù hợp và hướng người dùng đến hỗ trợ chuyên môn
khi cần.

---

## 12. Hướng phát triển

### 12.1 Tính năng tiềm năng (ngắn hạn)

- [ ] **Nhật ký tự do** với các prompt gợi ý theo ngày (gratitude, reflection).
- [ ] **Mood tracker chi tiết hơn**: tag cảm xúc cụ thể (lo lắng / buồn / tức giận),
  liên kết với hoạt động trong ngày.
- [ ] **Xuất dữ liệu** ra file PDF/CSV để mang đến cuộc hẹn với chuyên gia.
- [ ] **Bài tập thiền có âm thanh** (sử dụng Web Audio API).
- [ ] **Thêm bài đánh giá**: AUDIT (sử dụng chất gây nghiện), ISI (chất lượng giấc ngủ).
- [ ] **Đa giọng điệu cho An**: ấm áp / tỉnh táo / hài hước nhẹ, người dùng chọn.

### 12.2 Mở rộng kỹ thuật (trung hạn)

- [ ] **Re-ranking** kết quả retrieval với Cohere hoặc Jina Reranker để chất lượng câu trả lời tốt hơn.
- [ ] **Hybrid search** (BM25 + dense vector) — cải thiện kết quả với truy vấn ngắn.
- [ ] **PostgreSQL + pgvector** thay ChromaDB khi dữ liệu vượt 50K chunks.
- [ ] **Caching response** cho câu hỏi lặp để tiết kiệm quota Gemini.
- [ ] **Phân tích sentiment** trên message để đề xuất công cụ phù hợp (vd: nhận diện
  lo âu → gợi ý bài thở).

### 12.3 Tính năng cộng đồng (dài hạn)

- [ ] **Tài khoản người dùng** (Supabase Auth, miễn phí) để đồng bộ dữ liệu đa thiết bị.
- [ ] **Đặt lịch với chuyên gia tâm lý** (tích hợp Cal.com).
- [ ] **Bản đồ phòng khám tâm lý** ở Việt Nam.
- [ ] **Diễn đàn ngang hàng** ẩn danh có moderator chuyên môn.
- [ ] **Phiên bản di động** (PWA hoặc React Native).
- [ ] **Tích hợp wearable**: nhập dữ liệu từ Apple Health / Google Fit (giấc ngủ,
  nhịp tim, hoạt động) để có cái nhìn toàn diện.

### 12.4 Vận hành thực tế

Khi đưa ra cộng đồng thật:

1. **Hợp tác với chuyên gia tâm lý** để review nội dung PDF nguồn, system prompt,
   từ khóa crisis.
2. **Đăng ký với cơ quan có thẩm quyền** nếu định danh là dịch vụ chăm sóc sức khỏe.
3. **Thu thập feedback có cấu trúc** từ người dùng và chuyên gia, lặp cải tiến.
4. **Theo dõi tỷ lệ trigger crisis filter** — quá cao có nghĩa keyword set quá rộng,
   quá thấp có thể bỏ sót.
5. **Plan có người trực** cho trường hợp hệ thống chuyển lên chế độ khủng hoảng
   (vd: backup là hotline đối tác).

---

## 13. Tổng kết

An Yên là một ví dụ thực tế về cách kết hợp **AI hiện đại** với **mô hình chăm sóc
sức khỏe tinh thần cộng đồng**, với chi phí vận hành tiệm cận không. Các quyết định
thiết kế đều ưu tiên:

- **Quyền riêng tư**: dữ liệu cá nhân không rời thiết bị người dùng.
- **An toàn**: phát hiện khủng hoảng đặt trước, không để LLM tự xử lý các
  tình huống nguy hiểm.
- **Khả năng tiếp cận**: tiếng Việt, miễn phí, không cần đăng ký.
- **Cảm xúc**: thiết kế ấm áp, không như công cụ phần mềm khô khan.
- **Có thể mở rộng**: kiến trúc tách biệt FE/BE, dễ thay model, dễ thêm tính năng.

Đồng thời, ứng dụng luôn rõ ràng về **giới hạn của nó**: là công cụ hỗ trợ và là
cầu nối tới chuyên gia, **không phải thay thế**. Đây là nguyên tắc đạo đức không
thể thỏa hiệp khi làm sản phẩm trong lĩnh vực sức khỏe tinh thần.

---

*Báo cáo này được sinh tự động kèm theo mã nguồn dự án.*
*Cập nhật cuối: tháng 5, 2026.*
