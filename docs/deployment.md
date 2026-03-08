# Deployment Guide

Production deployment on a VPS using Docker Compose.

---

## Infrastructure Overview

```
Internet
    │
    ▼
[ VPS / Cloud VM ]
    ├── Nginx (80/443)  ← reverse proxy + SSL termination
    ├── Next.js web     ← port 3100 (internal)
    ├── NestJS API      ← port 3101 (internal)
    ├── Execution Worker
    ├── PostgreSQL      ← port 5432 (internal)
    ├── Redis           ← port 6379 (internal)
    ├── Prometheus      ← port 9190 (internal)
    └── Grafana         ← port 3200 (internal)
```

All services run inside Docker. Only Nginx is exposed to the internet on ports 80 and 443.

---

## Recommended VPS Specs

| Resource | Minimum | Recommended |
|----------|---------|-------------|
| CPU | 2 vCPU | 4 vCPU |
| RAM | 4 GB | 8 GB |
| Disk | 40 GB SSD | 80 GB SSD |
| OS | Ubuntu 22.04 LTS | Ubuntu 22.04 LTS |

Providers: DigitalOcean, Hetzner, Linode, AWS EC2 t3.medium, etc.

---

## Part 1 — Server Setup

### 1.1 Create and connect to your VPS

```bash
ssh root@YOUR_SERVER_IP
```

### 1.2 Create a non-root user

```bash
adduser deploy
usermod -aG sudo deploy
# Copy your SSH key
mkdir -p /home/deploy/.ssh
cp ~/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
```

Log out and reconnect as `deploy`:

```bash
ssh deploy@YOUR_SERVER_IP
```

### 1.3 Update the system

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl wget git unzip ufw
```

### 1.4 Configure firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

---

## Part 2 — Install Docker

```bash
# Install Docker
curl -fsSL https://get.docker.com | sh

# Add deploy user to docker group (no sudo needed)
sudo usermod -aG docker deploy

# Reload group membership
newgrp docker

# Verify
docker --version
docker compose version
```

---

## Part 3 — Deploy the Application

### 3.1 Clone the repository

```bash
cd /opt
sudo mkdir codearena
sudo chown deploy:deploy codearena
git clone https://github.com/YOUR_USERNAME/codearena-ai.git codearena
cd codearena
```

### 3.2 Configure environment variables

```bash
cp .env.example .env
nano .env
```

Edit the following values — everything else can stay as default:

```env
NODE_ENV=production

# Database (change passwords!)
POSTGRES_PASSWORD=STRONG_RANDOM_PASSWORD_HERE
POSTGRES_USER=codearena
POSTGRES_DB=codearena

# JWT secrets (generate with: openssl rand -hex 32)
JWT_SECRET=GENERATE_A_LONG_RANDOM_STRING
JWT_REFRESH_SECRET=GENERATE_ANOTHER_LONG_RANDOM_STRING
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# AI (choose one)
AI_PROVIDER=openai                          # or: ollama
OPENAI_API_KEY=sk-...                       # if using OpenAI
OLLAMA_BASE_URL=http://ollama:11434         # if using Ollama in Docker

# Frontend URL (your domain or IP)
FRONTEND_URL=https://yourdomain.com
NEXT_PUBLIC_API_URL=https://yourdomain.com/api/v1
NEXT_PUBLIC_WS_URL=https://yourdomain.com

# Monitoring
GRAFANA_ADMIN_PASSWORD=CHANGE_THIS
```

Generate secure secrets:

```bash
openssl rand -hex 32   # run twice for JWT_SECRET and JWT_REFRESH_SECRET
```

### 3.3 Build sandbox images

```bash
bash infra/scripts/build-sandboxes.sh
```

This builds the 5 language sandbox images on the server. Run once (or after Dockerfile changes).

### 3.4 Build and start all services

```bash
docker compose build
docker compose up -d
```

Check service status:

```bash
docker compose ps
```

All services should show `healthy` or `running`.

### 3.5 Seed the database

```bash
docker compose exec api pnpm --filter @codearena/api db:seed
```

Default admin: `admin@codearena.dev` / `Admin123!`
**Change this password immediately after first login.**

---

## Part 4 — SSL with Let's Encrypt

### 4.1 Point your domain to the VPS

In your DNS provider, create an A record:

```
Type: A
Name: @ (or your subdomain)
Value: YOUR_SERVER_IP
TTL: 300
```

Wait for DNS to propagate (a few minutes to an hour).

### 4.2 Install Certbot

```bash
sudo apt install -y certbot python3-certbot-nginx
```

### 4.3 Obtain SSL certificate

Stop Nginx temporarily:

```bash
docker compose stop nginx
```

Get the certificate:

```bash
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com
```

Certificates are saved to `/etc/letsencrypt/live/yourdomain.com/`.

### 4.4 Update Nginx config

Edit `infra/docker/nginx/nginx.conf` to enable HTTPS:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate     /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Web app
    location / {
        proxy_pass http://web:3100;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # API
    location /api/ {
        proxy_pass http://api:3101;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # WebSocket
    location /socket.io/ {
        proxy_pass http://api:3101;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

Mount certificates in `docker-compose.yml` under the `nginx` service:

```yaml
nginx:
  volumes:
    - ./infra/docker/nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    - /etc/letsencrypt:/etc/letsencrypt:ro
```

Restart Nginx:

```bash
docker compose up -d nginx
```

### 4.5 Auto-renew certificates

```bash
sudo crontab -e
```

Add:

```
0 3 * * * certbot renew --quiet && docker compose -f /opt/codearena/docker-compose.yml restart nginx
```

---

## Part 5 — Managing the Application

### View logs

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f api
docker compose logs -f execution-worker
docker compose logs -f web
```

### Restart a service

```bash
docker compose restart api
docker compose restart execution-worker
```

### Stop everything

```bash
docker compose down
```

### Stop and wipe data (destructive)

```bash
docker compose down -v   # removes volumes (database, redis data)
```

### Update to a new version

```bash
git pull
docker compose build
docker compose up -d
```

### Check resource usage

```bash
docker stats
```

---

## Part 6 — Monitoring (Prometheus + Grafana)

Prometheus and Grafana are included in the Docker Compose stack.

> **Security**: These ports are not exposed through Nginx by default. Access via SSH tunnel.

```bash
# Forward Grafana to your local machine
ssh -L 3200:localhost:3200 deploy@YOUR_SERVER_IP
```

Open: http://localhost:3200
Login: `admin` / value of `GRAFANA_ADMIN_PASSWORD` in `.env`

The Prometheus datasource is pre-configured. Import dashboards from `infra/docker/monitoring/`.

---

## Part 7 — Database Backups

### Manual backup

```bash
docker compose exec postgres pg_dump -U codearena codearena > backup_$(date +%Y%m%d).sql
```

### Restore from backup

```bash
cat backup_20240101.sql | docker compose exec -T postgres psql -U codearena codearena
```

### Automated daily backups

```bash
sudo crontab -e
```

Add:

```
0 2 * * * docker compose -f /opt/codearena/docker-compose.yml exec -T postgres pg_dump -U codearena codearena > /opt/backups/codearena_$(date +\%Y\%m\%d).sql
```

Create the backup directory:

```bash
sudo mkdir -p /opt/backups
sudo chown deploy:deploy /opt/backups
```

---

## Part 8 — Optional: Ollama on Server (Local AI)

If you want to run Ollama on the server instead of using OpenAI:

### Add Ollama to docker-compose.yml

```yaml
ollama:
  image: ollama/ollama:latest
  restart: unless-stopped
  volumes:
    - ollama_data:/root/.ollama
  networks:
    - backend
```

Add `ollama_data` to the `volumes:` section.

Update `.env`:

```env
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://ollama:11434
OLLAMA_MODEL=qwen2.5-coder:7b
```

Pull the model:

```bash
docker compose exec ollama ollama pull qwen2.5-coder:7b
```

> **Note**: Ollama with a 7B model requires at least 6 GB of RAM. Use a larger VPS or use OpenAI on smaller servers.

---

## Environment Variable Reference

| Variable | Production Value | Notes |
|----------|-----------------|-------|
| `NODE_ENV` | `production` | |
| `API_PORT` | `3101` | Internal only |
| `POSTGRES_PASSWORD` | strong random string | Change from default |
| `JWT_SECRET` | 64-char random hex | `openssl rand -hex 32` |
| `JWT_REFRESH_SECRET` | 64-char random hex | Different from JWT_SECRET |
| `AI_PROVIDER` | `openai` or `ollama` | |
| `OPENAI_API_KEY` | `sk-...` | Required if openai |
| `FRONTEND_URL` | `https://yourdomain.com` | For CORS |
| `NEXT_PUBLIC_API_URL` | `https://yourdomain.com/api/v1` | |
| `NEXT_PUBLIC_WS_URL` | `https://yourdomain.com` | |
| `GRAFANA_ADMIN_PASSWORD` | strong password | Change from default |

---

## Troubleshooting

### Container exits immediately

```bash
docker compose logs SERVICE_NAME
```

### API can't connect to PostgreSQL

Verify the database container is healthy:

```bash
docker compose ps postgres
docker compose logs postgres
```

### Execution worker can't create containers

The worker needs access to the Docker socket. Verify in `docker-compose.yml`:

```yaml
execution-worker:
  volumes:
    - /var/run/docker.sock:/var/run/docker.sock
```

### Out of disk space

```bash
df -h
docker system prune -f   # remove unused images/containers/volumes
```

### SSL certificate issues

```bash
sudo certbot certificates        # check expiry
sudo certbot renew --dry-run     # test renewal
```
