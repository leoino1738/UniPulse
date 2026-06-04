FROM python:3.12-slim

WORKDIR /app

# System deps for psycopg2-binary (bundled libpq), bcrypt, and ffmpeg
# (ffmpeg is required by pydub for splitting large lecture audio at runtime)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev gcc ffmpeg \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# COPY app/ . places main.py, config.py, models/, routers/ etc. at /app root
# This keeps all flat imports (from config import settings, etc.) working unchanged
COPY app/ .

EXPOSE 8000

# Production default — no --reload. Dev override is in docker-compose.yml.
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
