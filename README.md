# StayEase — Hotel Management System

[![StayEase CI](https://github.com/AAU-CTBE-SiTE/EAD-project-ezbel-tsegezeab-ugr-9827-16/actions/workflows/ci.yml/badge.svg)](https://github.com/AAU-CTBE-SiTE/EAD-project-ezbel-tsegezeab-ugr-9827-16/actions/workflows/ci.yml)

> **A Stay to Remember.**  
> Individual Enterprise Application Development (EAD) Capstone Project — Addis Ababa University, Software Engineering.

StayEase is a full-stack, microservices-based boutique hotel management system built with **Spring Boot 4.2.1 (Java 21)**, **Spring Cloud 2026.0.1**, **PostgreSQL 17**, **Spring AI 2.1.1 (Ollama)**, **Springdoc OpenAPI 3.1.1**, **OpenTelemetry / Jaeger**, and **Next.js 16 (React 19, TypeScript, Tailwind CSS)**.

---

## 1. Architecture Overview

```mermaid
flowchart LR
    Client["Next.js Frontend (3000)"] -->|"HTTP/JSON + HttpOnly JWT"| GW["API Gateway (8080)"]
    GW -->|"lb://AUTH-SERVICE"| Auth["Auth Service (8081)"]
    GW -->|"lb://HOTEL-SERVICE"| Hotel["Hotel Service (8082)"]
    GW -->|"lb://RESERVATION-SERVICE"| Res["Reservation & AI Service (8083)"]
    Res -->|"RestClient (Eureka)"| Hotel
    Hotel -->|"Active-stay check"| Res
    Res -->|"Spring AI @Tool calling"| Ollama["Ollama LLM (11434)"]
    Auth --> AuthDB[("PostgreSQL: stayease_auth")]
    Hotel --> HotelDB[("PostgreSQL: stayease_hotel")]
    Res --> ResDB[("PostgreSQL: stayease_reservation")]
    Config["Config Server (8888)"] -->|"Git"| GitCfg["GitHub Config Repo"]
    Eureka["Eureka Server (8761)"] -.->|"Service Registry"| GW
    Eureka -.->|"Service Registry"| Auth
    Eureka -.->|"Service Registry"| Hotel
    Eureka -.->|"Service Registry"| Res
    GW -.->|"OTLP traces"| Jaeger["Jaeger (4318 / 16686)"]
    Auth -.->|"OTLP traces"| Jaeger
    Hotel -.->|"OTLP traces"| Jaeger
    Res -.->|"OTLP traces"| Jaeger
```

| Component | Port | Responsibility | Database |
| --- | ---: | --- | --- |
| **Config Server** | `8888` | Centralized configuration served from GitHub config repo (or `native` profile locally) | — |
| **Eureka Server** | `8761` | Service discovery registry | — |
| **API Gateway** | `8080` | Single frontend entry point, load-balanced routing (`lb://`), CORS with credentials | — |
| **Auth Service** | `8081` | Registration, login, JWT cookie (`STAYEASE_ACCESS_TOKEN`), profile, password, staff CRUD | `stayease_auth` |
| **Hotel Service** | `8082` | Room types, rooms, amenities, status management, property settings, user preferences | `stayease_hotel` |
| **Reservation Service** | `8083` | Guests, reservations lifecycle, conflict detection, reports/analytics, Spring AI Assistant | `stayease_reservation` |
| **Ollama (Local LLM)** | `11434` | Local inference for Spring AI Assistant (`llama3.2:3b`) | — |
| **Next.js Frontend** | `3000` | Public hotel site, auth, admin/receptionist dashboard, customer portal, AI chat | None (REST via Gateway only) |

### Key Design Decisions
- **Database:** **PostgreSQL 17** (one logical database per domain microservice inside Docker Compose container `stayease-compose-postgres` with named volume `stayease_postgres_data`). No cross-database JPA relationships. *(For legacy local host-only runs, `stayease-auth-db` is kept separate and untouched.)*
- **Security:** Stateless HS256 JWT stored in an `HttpOnly`, `SameSite=Lax` cookie (`STAYEASE_ACCESS_TOKEN`) — zero JWTs in `localStorage`. All services also accept `Authorization: Bearer <token>` as a secondary fallback. BCrypt password hashing; zero password hashes returned in DTOs; secrets loaded strictly from environment variables.
- **Guest vs User Separation:** A `Guest` in `stayease_reservation` is independent of an authenticated `User` in `stayease_auth` (walk-in guests do not need login accounts). `Guest.linkedUserId` optionally links a registered `CUSTOMER` user. Customer self-booking always resolves the guest from the JWT identity server-side.
- **Spring AI Tool Calling:** Integrated into `reservation-service` (`spring-ai-starter-model-ollama` 2.1.1) using genuine **`@Tool` function calling** (`StayEaseAiTools`) with five role-scoped tools: `getRoomCatalog`, `getHotelMetrics`, `getTodaysCheckIns`, `getReservationsOverview`, and `searchGuestReservations`. Returns invoked tool names and sources for transparency; customers only receive public catalog data and their own personal reservations. Never invents data or executes writes.
- **Frontend Boundary:** Communicates exclusively over HTTP/JSON through `NEXT_PUBLIC_API_BASE_URL` (`http://localhost:8080`). No direct PostgreSQL connections.

---

## 2. Database Structure (PostgreSQL 17)

- **`stayease_auth`**
  - `users` (`id UUID PK`, `full_name`, `email UNIQUE`, `phone`, `password`, `role`, `active`, `department`, `job_title`, `last_login_at`, `created_at`, `updated_at`)
- **`stayease_hotel`**
  - `room_types` (`id BIGSERIAL PK`, `name UNIQUE`, `description`, `max_occupancy`, `base_price`)
  - `rooms` (`id BIGSERIAL PK`, `room_number UNIQUE`, `name`, `floor`, `size_sqm`, `description`, `status`, `room_type_id FK -> room_types.id`)
  - `room_amenities` (`room_id FK -> rooms.id`, `amenity`)
  - `room_image_urls` (`room_id FK -> rooms.id`, `image_url`)
  - `room_images` (`id UUID PK`, `original_filename`, `content_type`, `size_bytes`, `data bytea`, `created_at`)
  - `property_settings` (`id BIGINT PK = 1`, `hotel_name`, `tagline`, `description`, `email`, `phone`, `address`, `city`, `country`, `check_in_time`, `check_out_time`, `currency`, `timezone`)
  - `user_preferences` (`user_id UUID PK`, `email_notifications`, `reservation_alerts`, `daily_summary_report`, `compact_tables`)
- **`stayease_reservation`**
  - `guests` (`id UUID PK`, `full_name`, `email UNIQUE`, `phone`, `address`, `id_document_number`, `nationality`, `notes`, `linked_user_id UNIQUE`, `created_at`, `updated_at`)
  - `reservations` (`id BIGSERIAL PK`, `reservation_reference UNIQUE`, `customer_id`, `guest_id FK -> guests.id`, `room_id`, room snapshot columns, `check_in_date`, `check_out_date`, `number_of_guests`, `price_per_night`, `total_price`, `currency`, `status`, `special_requests`, `cancellation_reason`, `created_at`, `updated_at`)

---

## 3. REST API Endpoints (via API Gateway `http://localhost:8080`)

### Auth & Staff Service (`auth-service`)
| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a `CUSTOMER` account (always assigns `CUSTOMER`) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate & issue `STAYEASE_ACCESS_TOKEN` HttpOnly cookie |
| `POST` | `/api/v1/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/v1/auth/me` | Authenticated | Current user profile |
| `PUT` | `/api/v1/auth/profile` | Authenticated | Update full name & phone |
| `PUT` | `/api/v1/auth/password` | Authenticated | Change password (verifies current password) |
| `GET/POST` | `/api/v1/staff` | `ADMIN` | List (search/filter/paginate) & create staff (`ADMIN`/`RECEPTIONIST`) |
| `GET/PUT` | `/api/v1/staff/{id}` | `ADMIN` | Get & update staff account |
| `PATCH` | `/api/v1/staff/{id}/status` | `ADMIN` | Activate / deactivate staff account |

### Hotel Service (`hotel-service`)
| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/room-types`, `/{id}` | Public | List & view room categories |
| `POST/PUT/DELETE` | `/api/v1/room-types`, `/{id}` | `ADMIN` | Create, update, delete (blocked if rooms assigned) |
| `GET` | `/api/v1/rooms`, `/{id}` | Public | Search/filter/paginate rooms (`search`, `status`, `roomTypeId`, `category`, `capacity`, `minPrice`, `maxPrice`) |
| `POST/PUT/DELETE` | `/api/v1/rooms`, `/{id}` | `ADMIN` | Manage rooms & amenities |
| `PATCH` | `/api/v1/rooms/{id}/status` | `ADMIN` | Update room status (`AVAILABLE`, `OCCUPIED`, `MAINTENANCE`, `INACTIVE`) |
| `POST` | `/api/v1/rooms/images` | `ADMIN` | Upload room photo (`multipart/form-data`, JPEG/PNG/WebP, max 5 MB, persisted in `room_images`) |
| `GET` | `/api/v1/rooms/images/{id}` | Public | Retrieve uploaded room photo with `Content-Type` and caching headers |
| `DELETE` | `/api/v1/rooms/images/{id}` | `ADMIN` | Delete an uploaded room photo |
| `GET` | `/api/v1/settings/property` | Public | Read property metadata & currency |
| `PUT` | `/api/v1/settings/property` | `ADMIN` | Update property settings |
| `GET/PUT` | `/api/v1/settings/preferences` | `ADMIN` | Admin workspace notification & display preferences |

### Reservation, Guest, Reports & AI Service (`reservation-service`)
| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/reservations/unavailable-rooms` | Public | Returns room IDs occupied between `checkInDate` and `checkOutDate` (no guest PII) |
| `GET` | `/api/v1/reservations/rooms/{roomId}/active-stay` | Public | Returns `{"hasActiveStay": boolean}` for `CHECKED_IN` protection (no guest PII) |
| `POST` | `/api/v1/reservations` | `CUSTOMER`, `RECEPTIONIST`, `ADMIN` | Create reservation with occupancy & overlap validation |
| `GET` | `/api/v1/reservations` | `ADMIN`, `RECEPTIONIST` | Search/filter/paginate all reservations |
| `GET` | `/api/v1/reservations/me` (alias `/my`) | `CUSTOMER` | Current customer's reservations |
| `GET` | `/api/v1/reservations/{id}` & `/reference/{ref}` | Staff or owner | View reservation details |
| `PUT` | `/api/v1/reservations/{id}` | `ADMIN`, `RECEPTIONIST` | Edit pending/confirmed reservation |
| `PATCH` | `/api/v1/reservations/{id}/status` | Role-checked | Unified transition (`PENDING -> CONFIRMED -> CHECKED_IN -> CHECKED_OUT` or `CANCELLED`) |
| `PATCH` | `/api/v1/reservations/{id}/confirm|check-in|check-out` | `ADMIN`, `RECEPTIONIST` | Explicit lifecycle actions |
| `PATCH` | `/api/v1/reservations/{id}/cancel` | Staff or owner | Cancel eligible reservation with optional `reason` |
| `GET/POST/PUT` | `/api/v1/guests`, `/{id}` | `ADMIN`, `RECEPTIONIST` | Search, paginate, register, edit guests |
| `GET` | `/api/v1/guests/{id}/reservations` | `ADMIN`, `RECEPTIONIST` | Guest stay history |
| `GET` | `/api/v1/reports/dashboard` | `ADMIN`, `RECEPTIONIST` | Live KPI counts & occupancy summary |
| `GET` | `/api/v1/reports/analytics?from=&to=` | `ADMIN` | Revenue trends, category performance, status distribution |
| `POST` | `/api/v1/ai/chat` | Authenticated | Spring AI + Ollama grounded assistant |

---

## 4. Required Environment Variables

Set these in your PowerShell session or IntelliJ Run Configurations (**never commit real values**):

```powershell
$env:AUTH_DB_USERNAME = "stayease"
$env:AUTH_DB_PASSWORD = "<your-postgres-password>"
$env:HOTEL_DB_USERNAME = "stayease"
$env:HOTEL_DB_PASSWORD = "<your-postgres-password>"
$env:RESERVATION_DB_USERNAME = "stayease"
$env:RESERVATION_DB_PASSWORD = "<your-postgres-password>"
$env:AUTH_JWT_SECRET = "<random-secret-at-least-32-characters-long>"

# Optional: bootstrap an initial ADMIN account on first Auth Service startup
$env:AUTH_BOOTSTRAP_ADMIN_EMAIL = "admin@stayease.local"
$env:AUTH_BOOTSTRAP_ADMIN_PASSWORD = "<strong-admin-password>"
$env:AUTH_BOOTSTRAP_ADMIN_NAME = "StayEase Administrator"

# Optional: Ollama overrides (defaults shown)
$env:OLLAMA_BASE_URL = "http://localhost:11434"
$env:OLLAMA_MODEL = "llama3.2:3b"
$env:FRONTEND_ORIGIN = "http://localhost:3000"
```

---

## 5. Quick Start

### Option A — Docker Compose (Recommended)

See [DEPLOYMENT.md](DEPLOYMENT.md) for the complete guide.

```bash
cp .env.example .env   # fill in database passwords and AUTH_JWT_SECRET
docker compose up --build -d
docker compose exec ollama ollama pull llama3.2:3b
```

A fresh `stayease_postgres_data` volume starts with empty `rooms` and `reservations` tables until created via the UI or API.

### Option B — Local Host Development (Windows PowerShell)

Start services in the following order (use a separate PowerShell window per service, or IntelliJ IDEA Services tab):

1. **PostgreSQL (Docker):**
   ```powershell
   docker start stayease-auth-db
   ```
2. **Ollama (AI Model):**
   ```powershell
   ollama list   # ensure llama3.2:3b is present
   ollama serve  # skip if already running as a background service
   ```
3. **Config Server (`8888`):**
   - If you have pushed the updated config repository to GitHub:
     ```powershell
     mvn -f backend\config-server\pom.xml spring-boot:run
     ```
   - Or locally using the `native` profile against the cloned config repo:
     ```powershell
     mvn -f backend\config-server\pom.xml spring-boot:run "-Dspring-boot.run.arguments=--spring.profiles.active=native --spring.cloud.config.server.native.search-locations=file:///C:/Users/GO/Desktop/Frontend/EAD-project-ezbel-tsegezeab-ugr-9827-16-config"
     ```
4. **Eureka Server (`8761`):**
   ```powershell
   mvn -f backend\eureka-server\pom.xml spring-boot:run
   ```
5. **Auth Service (`8081`), Hotel Service (`8082`), Reservation Service (`8083`):**
   *(In each terminal, set the env vars from Section 4 first.)*
   ```powershell
   mvn -f backend\auth-service\pom.xml spring-boot:run
   mvn -f backend\hotel-service\pom.xml spring-boot:run
   mvn -f backend\reservation-service\pom.xml spring-boot:run
   ```
6. **API Gateway (`8080`):**
   ```powershell
   mvn -f backend\api-gateway\pom.xml spring-boot:run
   ```
7. **Next.js Frontend (`3000`):**
   ```powershell
   cd frontend
   Copy-Item .env.example .env.local -ErrorAction SilentlyContinue
   npm install
   npm run dev
   ```

---

## 6. API Docs, Tracing & Test Users

- **Aggregated Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSONs (via Gateway):**
  - Auth & Staff Service: `http://localhost:8080/docs/auth/v3/api-docs`
  - Hotel Service: `http://localhost:8080/docs/hotel/v3/api-docs`
  - Reservation, Guests, Reports & AI Service: `http://localhost:8080/docs/reservation/v3/api-docs`
- **Postman Collection:** [StayEase.postman_collection.json](docs/postman/StayEase.postman_collection.json) (includes Spring AI `@Tool` endpoints)
- **Distributed Tracing Evidence (Jaeger):** [jaeger-trace.png](docs/evidence/jaeger-trace.png) (trace `5ef8aabda81d9a2b2f7e3a7f8995e128` across `api-gateway` and `reservation-service`)
- **Deployment Guide (Docker Compose one-command start):** [DEPLOYMENT.md](DEPLOYMENT.md)
- **Test Users per Role** *(no hardcoded credentials in Git; configure via `.env`)*:
  - `ADMIN`: Bootstrapped via `AUTH_BOOTSTRAP_ADMIN_EMAIL` / `AUTH_BOOTSTRAP_ADMIN_PASSWORD`
  - `RECEPTIONIST`: Created by `ADMIN` under **Dashboard → Staff → Add staff member**
  - `CUSTOMER`: Self-registers at `/register`

---

## 7. Testing Commands

Load environment variables first so Spring Boot `contextLoads` integration tests resolve DB and JWT placeholders without printing secrets:

```powershell
. .\backend\load-env.ps1

# Backend tests (all modules)
cd backend\eureka-server; .\mvnw.cmd -o test; cd ..\..
cd backend\config-server; .\mvnw.cmd -o test; cd ..\..
cd backend\api-gateway; .\mvnw.cmd -o test; cd ..\..
cd backend\auth-service; .\mvnw.cmd -o test; cd ..\..
cd backend\hotel-service; .\mvnw.cmd -o test; cd ..\..
cd backend\reservation-service; ..\hotel-service\mvnw.cmd -o test; cd ..\..

# Frontend quality checks
cd frontend
npm run typecheck
npm run lint
npm run build
```

---

## 8. Directory Structure

```text
EAD-project-ezbel-tsegezeab-ugr-9827-16-config/  # Centralized Spring Cloud Config properties
backend/
  config-server/         # Port 8888
  eureka-server/         # Port 8761
  api-gateway/           # Port 8080
  auth-service/          # Port 8081
  hotel-service/         # Port 8082
  reservation-service/   # Port 8083 (Reservations, Guests, Reports, Spring AI + Ollama)
frontend/                # Next.js 16 App Router (Port 3000)
```
