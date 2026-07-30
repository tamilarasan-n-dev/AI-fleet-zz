FROM node:22-slim AS frontend-build

WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build


FROM python:3.11-slim

RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        libpq-dev gcc nginx supervisor curl && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./backend/
COPY dataset/ ./dataset/

COPY --from=frontend-build /app/frontend/dist /app/frontend-dist

RUN cat > /etc/nginx/sites-available/default <<'NGINX'
server {
    listen 3000;
    root /app/frontend-dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /health {
        proxy_pass http://127.0.0.1:8000;
    }
}
NGINX

RUN cat > /etc/supervisor/conf.d/fleet.conf <<'SUP'
[supervisord]
nodaemon=true
logfile=/dev/stdout
logfile_maxbytes=0

[program:backend]
command=python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
directory=/app/backend
autostart=true
autorestart=true
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0

[program:nginx]
command=nginx -g "daemon off;"
autostart=true
autorestart=true
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0
SUP

COPY <<'ENTRYPOINT' /app/entrypoint.sh
#!/bin/bash
set -e

echo "============================================"
echo "  AI Fleet Intelligence Platform"
echo "============================================"

echo "Waiting for PostgreSQL..."
for i in $(seq 1 30); do
    if python -c "
import psycopg2
psycopg2.connect('$DATABASE_URL')
print('Connected!')
" 2>/dev/null; then
        break
    fi
    echo "  Attempt $i/30 — waiting..."
    sleep 2
done

echo "Seeding database with synthetic data..."
cd /app/backend && python ../dataset/generate_data.py 2>&1 | grep -E "^(=|  |Tables|Generating|Login)"

echo ""
echo "============================================"
echo "  Platform is starting!"
echo "  Frontend : http://localhost:3000"
echo "  API Docs : http://localhost:8000/docs"
echo "============================================"
echo ""

exec /usr/bin/supervisord -c /etc/supervisor/supervisord.conf
ENTRYPOINT

RUN chmod +x /app/entrypoint.sh

EXPOSE 3000 8000

CMD ["/app/entrypoint.sh"]
