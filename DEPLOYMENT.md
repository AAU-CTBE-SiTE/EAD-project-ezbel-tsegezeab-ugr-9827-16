# StayEase — Deployment & Live Demo Guide

> **A Stay to Remember.**
> Individual Enterprise Application Development (EAD) Capstone Project — Addis Ababa University (CTBE, SiTE).

This guide explains how to start, verify, troubleshoot, and tear down the complete StayEase microservices stack using Docker Compose.

---

## 1. Prerequisites

- **Docker Desktop** (Engine 24+ and Compose v2+) with at least **8 GB RAM** allocated (more if running larger Ollama models).
- **Git** (to clone the main repository).
- **Local development alternative (optional):** Java 21, Maven 3.9+, Node.js 22+, PostgreSQL 17, and Ollama.

---

## 2. Environment Variables

Copy the root template to `.env` (never commit `.env`):

```bash
cp .env.example .env
```

Fill in required values inside `.env`:

| Variable | Required | Default / Example | Description |
| --- | :---: | --- | --- |
| `POSTGRES_USER` | Yes | `stayease` | PostgreSQL superuser for the Compose container |
| `POSTGRES_PASSWORD` | Yes | *(generate strong password)* | PostgreSQL password |
| `AUTH_DB_USERNAME` / `AUTH_DB_PASSWORD` | Yes | `stayease` / same as above | Auth Service DB credentials (`stayease_auth`) |
| `HOTEL_DB_USERNAME` / `HOTEL_DB_PASSWORD` | Yes | `stayease` / same as above | Hotel Service DB credentials (`stayease_hotel`) |
| `RESERVATION_DB_USERNAME` / `RESERVATION_DB_PASSWORD` | Yes | `stayease` / same as above | Reservation Service DB credentials (`stayease_reservation`) |
| `AUTH_JWT_SECRET` | Yes | *(min 32 UTF-8 bytes random)* | Shared HS256 JWT signing secret across Auth, Hotel, and Reservation services |
| `SPRING_PROFILES_ACTIVE` | No | `docker` | Spring profile (`docker` for Compose, `dev` for host development) |
| `CONFIG_GIT_URI` | No | `https://github.com/AAU-CTBE-SiTE/EAD-project-ezbel-tsegezeab-ugr-9827-16-config.git` | Separate GitHub Spring Cloud Config repository |
| `FRONTEND_ORIGIN` | No | `http://localhost:3000` | Allowed CORS origin at the API Gateway |
| `NEXT_PUBLIC_API_BASE_URL` | No | `http://localhost:8080` | API Gateway URL baked into the Next.js bundle |
| `OLLAMA_BASE_URL` | No | `http://ollama:11434` | Ollama base URL inside Compose |
| `OLLAMA_MODEL` | No | `llama3.2:3b` | Tool-calling model name (e.g. `llama3.1:8b`, `qwen2.5:7b`, or `llama3.2:3b`) |
| `AUTH_BOOTSTRAP_ADMIN_EMAIL` | Optional | `admin@stayease.local` | Seeds an initial `ADMIN` account on first Auth Service startup |
| `AUTH_BOOTSTRAP_ADMIN_PASSWORD` | Optional | *(strong password)* | Password for the bootstrapped `ADMIN` (BCrypt-hashed) |
| `AUTH_BOOTSTRAP_ADMIN_NAME` | Optional | `StayEase Administrator` | Display name for the bootstrapped `ADMIN` |

---

## 3. One-Command Start-Up (Docker Compose)

From the repository root:

```bash
docker compose up --build -d
```

Pull the configured Ollama tool-calling model into the persistent `stayease_ollama_data` volume (first run only):

```bash
docker compose exec ollama ollama pull llama3.2:3b
```

Check container health:

```bash
docker compose ps
```

> **Port Isolation:** In accordance with the capstone specification, **only `api-gateway` (`8080`) and `frontend` (`3000`) publish host ports**. All databases, Config Server, Eureka, domain microservices, Jaeger, and Ollama communicate strictly over the internal `stayease-net` Docker bridge network.

---

## 4. URLs to Open

| Resource | URL |
| --- | --- |
| **StayEase Frontend (Public, Auth, Dashboard, AI Assistant)** | http://localhost:3000 |
| **API Gateway Health** | http://localhost:8080/actuator/health |
| **Aggregated Swagger UI (Gateway)** | http://localhost:8080/swagger-ui.html |
| **Auth Service OpenAPI JSON (via Gateway)** | http://localhost:8080/docs/auth/v3/api-docs |
| **Hotel Service OpenAPI JSON (via Gateway)** | http://localhost:8080/docs/hotel/v3/api-docs |
| **Reservation & AI Service OpenAPI JSON (via Gateway)** | http://localhost:8080/docs/reservation/v3/api-docs |
| **Postman Collection** | `docs/postman/StayEase.postman_collection.json` |
| **Jaeger UI** | Internal port `16686` inside `stayease-net` (or run `docker port stayease-jaeger` / temporarily forward during demo: `docker run` or port-forward `16686`) |

---

## 5. Seeded / Test Users per Role

No hardcoded passwords are stored in source code or Git:

- **ADMIN:** Created on startup when `AUTH_BOOTSTRAP_ADMIN_EMAIL` and `AUTH_BOOTSTRAP_ADMIN_PASSWORD` are set in `.env`.
- **RECEPTIONIST:** Created by the `ADMIN` from **Dashboard → Staff → Add staff member** (assigns `RECEPTIONIST` role server-side).
- **CUSTOMER:** Self-registers on **`/register`** (backend strictly forces `CUSTOMER` role regardless of request body).

---

## 6. Troubleshooting

1. **Services stuck waiting for Config Server or Eureka:**
   ```bash
   docker compose logs config-server eureka-server
   ```
   Verify `CONFIG_GIT_URI` is reachable and contains the pushed `*-docker.properties` files.
2. **Database authentication failure:**
   Ensure `POSTGRES_PASSWORD`, `AUTH_DB_PASSWORD`, `HOTEL_DB_PASSWORD`, and `RESERVATION_DB_PASSWORD` match in `.env`.
3. **AI Assistant returns HTTP `503`:**
   Confirm Ollama is running and the model is pulled:
   ```bash
   docker compose exec ollama ollama list
   ```
4. **Viewing `traceId` in logs:**
   Every log line prints `[<service-name>,<traceId>,<spanId>]` so requests can be correlated end to end from API Gateway to downstream services.
5. **Running local Maven tests on Windows PowerShell:**
   Load environment variables first without printing secret values:
   ```powershell
   . .\backend\load-env.ps1
   cd backend\auth-service
   .\mvnw.cmd -o test
   ```

---

## 7. Teardown

Stop containers while **preserving** PostgreSQL and Ollama volumes:

```bash
docker compose down
```

Remove containers **and** delete named volumes (destructive — wipes local Docker databases and pulled models):

```bash
docker compose down -v
```
