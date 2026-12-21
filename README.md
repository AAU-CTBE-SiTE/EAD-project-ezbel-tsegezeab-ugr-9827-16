# StayEase — Hotel Management System (Frontend)

> **A Stay to Remember.**  
> Enterprise Application Development (EAD) Final Capstone Project — Next.js App Router Frontend.

## Architecture Overview

This repository contains the **StayEase** web frontend built with:
- **Next.js** (App Router)
- **React**
- **TypeScript** (strict mode)
- **Tailwind CSS**
- **Lucide React**

All backend communication is routed exclusively through REST APIs exposed by the **Spring Cloud API Gateway** (`NEXT_PUBLIC_API_BASE_URL`). No individual microservice URLs are referenced in frontend components, and the frontend maintains **zero direct database connections**.

### Backend Persistence & Data Access

- **Database:** **PostgreSQL** (selected database — not MySQL), with separate database ownership per microservice.
- **ORM / Persistence Layer:** **Spring Data JPA** and **Hibernate** inside the Spring Boot microservices.
- **Frontend Boundary:** The Next.js application consumes data strictly over HTTP/JSON REST APIs through the API Gateway and never connects directly to PostgreSQL or imports database drivers.

### Planned Backend Microservices Integration

| Service | Gateway Prefix (Proposed) | Responsibility |
| --- | --- | --- |
| Auth Service | `/api/v1/auth/**`, `/api/v1/staff/**` | Authentication, JWT issuance/refresh, roles, staff accounts |
| Hotel Service | `/api/v1/rooms/**`, `/api/v1/settings/**` | Rooms, categories, pricing, amenities, hotel settings |
| Reservation Service | `/api/v1/reservations/**`, `/api/v1/guests/**`, `/api/v1/reports/**` | Reservations lifecycle, guests, occupancy & revenue analytics |
| AI Service | `/api/v1/ai/**` | Spring AI + Ollama grounded hotel assistant |

> **Contract Status:** Endpoint paths and DTO schemas in `services/` and `types/` are prepared as integration contracts and marked as pending verification against the backend OpenAPI specification (`springdoc-openapi`).

### Directory Structure

```text
app/          # Next.js App Router routes, layouts, error/loading boundaries
components/   # Reusable UI primitives (ui/) and structural layout components (layout/)
contexts/     # React contexts (AuthContext wired in Phase 3)
features/     # Domain-specific feature modules (populated incrementally in Phases 2–12)
hooks/        # Reusable custom React hooks
lib/          # Constants, env configuration, class utilities, validation helpers
public/       # Static assets and hotel photography
services/     # Centralized API client and backend microservice contract modules
types/        # Strict TypeScript Request/Response DTO interfaces
```

## Security & JWT Storage Strategy

- **Recommended strategy (to coordinate with Spring Security / Gateway):** Backend issues stateless JWT access tokens in **`HttpOnly`, `Secure`, `SameSite=Lax`** cookies (with optional short-lived refresh token cookie). The frontend sends requests with `credentials: "include"` and never stores long-lived JWTs in `localStorage`.
- **Fallback during local coordination:** If the backend initially returns bearer tokens in JSON before cookie support is finalized, keep the access token in **in-memory React state** (avoiding `localStorage` XSS exposure) and explicitly coordinate session persistence with the Auth Service.
- **Authorization:** Frontend route guards and role-aware navigation (`ADMIN`, `RECEPTIONIST`, `CUSTOMER`) improve UX only. All security enforcement lives in the Spring Boot backend.

## Getting Started

1. Copy `.env.example` to `.env.local` and configure `NEXT_PUBLIC_API_BASE_URL`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run development server:
   ```bash
   npm run dev
   ```
4. Quality checks:
   ```bash
   npm run lint
   npm run typecheck
   npm run build
   ```
