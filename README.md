# AI Fleet Intelligence Platform

Smart Equipment Rental Tracking System with AI-powered anomaly detection, demand forecasting, predictive maintenance, and actionable recommendations.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Bootstrap, Chart.js |
| Backend | FastAPI, SQLAlchemy, Pydantic, JWT Auth |
| Database | PostgreSQL |
| ML | Scikit-learn (Isolation Forest, Random Forest) |
| Data | Faker (synthetic dataset generation) |
| DevOps | Docker, Docker Compose, Nginx, Supervisor |

---


## Quick Start with Docker (Recommended)

**One command** — sets up PostgreSQL, seeds 16,000+ records, starts the backend and frontend.

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/) installed

### Linux / macOS

```bash
git clone <repo-url> && cd thon

docker compose up --build
```

### Windows (PowerShell)

```powershell
git clone <repo-url>
cd thon

docker compose up --build
```

### Windows (CMD)

```cmd
git clone <repo-url>
cd thon

docker compose up --build
```

### What happens

1. PostgreSQL 15 container starts and becomes healthy
2. App container builds (installs Python + Node deps, compiles React frontend)
3. Database is seeded with 16,000+ synthetic records
4. Backend (FastAPI) starts on port 8000
5. Frontend (Nginx) starts on port 3000, proxying API calls to backend

### Access the app

| Service | URL |
|---|---|
| **Frontend** | [http://localhost:3000](http://localhost:3000) |
| **API Docs (Swagger)** | [http://localhost:8000/docs](http://localhost:8000/docs) |

### Login credentials

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Fleet Manager | `fleet_manager` | `fleet123` |
| Site Manager | `site_manager` | `site123` |
| Operator | `operator` | `op123` |

### Stop

```bash
docker compose down
```

### Full reset (delete database)

```bash
docker compose down -v
docker compose up --build
```

---

## Manual Setup (without Docker)

### 1. Database

```bash
createdb fleet_intelligence
```

### 2. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate      # Linux/macOS
# .venv\Scripts\activate       # Windows
pip install -r requirements.txt
```

### 3. Configure `.env`

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/fleet_intelligence
SECRET_KEY=your-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=480
```

### 4. Seed database

```bash
cd backend
python ../dataset/generate_data.py
```

### 5. Start backend

```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

### 6. Start frontend

```bash
cd frontend
npm install
VITE_API_URL=http://localhost:8000 npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Modules

| # | Module | Description |
|---|---|---|
| 1 | **Dashboard** | Action-driven KPIs with AI recommendations |
| 2 | **Equipment** | 500+ assets with search, filter, QR codes |
| 3 | **Sites** | Construction / Mining / Storage yard management |
| 4 | **Operators** | Performance, productivity scoring, ratings |
| 5 | **Rentals** | Full lifecycle — create, return, extend, late fees |
| 6 | **Usage Logging** | Runtime, idle, fuel, utilization metrics |
| 7 | **Analytics** | Utilization by type/site, fuel analysis, cost analysis |
| 8 | **Alerts** | Smart severity (Critical/High/Medium/Info) + escalation |
| 9 | **QR Check-In/Out** | Scan-based equipment check-in and check-out |
| 10 | **Demand Forecast** | AI predictions with heatmap, pre-positioning |
| 11 | **Anomaly Detection** | Behavioral baseline monitoring, not fixed thresholds |
| 12 | **Maintenance** | Predictive maintenance risk with engine hours |
| 13 | **Cost Intelligence** | Rental, idle, late return cost analysis |
| 14 | **AI Copilot** | "What should I do today?" recommendations |

## Dataset

Generated synthetic data:
- 4 Users, 100 Sites, 300 Operators, 500 Equipment
- 2,000 Rentals, 12,000 Usage Logs, 150 Alerts
- 1,760 Maintenance Records, 50 AI Recommendations
