FROM python:3.11-slim

WORKDIR /code

# Cài deps trước để cache layer
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy mã nguồn
COPY app ./app
COPY data ./data

# Hugging Face Spaces bắt buộc dùng port 7860
ENV PORT=7860
EXPOSE 7860

# Tạo user non-root (HF Spaces khuyến nghị)
RUN useradd -m -u 1000 user && chown -R user:user /code
USER user

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
