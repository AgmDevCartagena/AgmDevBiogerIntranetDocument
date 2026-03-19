# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SIGER (Sistema Integrado de Gestión) is an intranet for Bioger S.A.E.S.P that manages organizational processes, documents, and quality policies. The PRD (`PRD.md` at repo root) is the authoritative spec.

## Monorepo Structure

- `SIGER-frontend/` — React 19 SPA (Vite 8, TypeScript, Tailwind v4, shadcn/ui)
- `siger-backend/` — NestJS v11 API (TypeScript, Prisma v7, PostgreSQL, Redis, MinIO)

## Commands

### Full Stack (root)

```bash
docker compose up -d              # Start everything: PostgreSQL, Redis, MinIO, backend, frontend
docker compose down               # Stop all services
```

Services: PostgreSQL 16 (:5432), Redis 7 (:6379), MinIO (:9000 API / :9001 console), Backend (:3000), Frontend via nginx (:8080).

### Frontend (`cd SIGER-frontend`)

| Task       | Command          |
| ---------- | ---------------- |
| Dev server | `npm run dev`    |
| Build      | `npm run build`  |
| Lint       | `npm run lint`   |
| Format     | `npm run format` |

### Backend (`cd siger-backend`)

| Task        | Command                         |
| ----------- | ------------------------------- |
| Dev server  | `npm run start:dev`             |
| Build       | `npm run build`                 |
| Production  | `npm run start:prod`            |
| Lint        | `npm run lint`                  |
| Format      | `npm run format`                |
| All tests   | `npm run test`                  |
| Single test | `npx jest path/to/file.spec.ts` |
| E2E tests   | `npm run test:e2e`              |

### Prisma (`cd siger-backend`)

```bash
npx prisma generate          # Regenerate client after schema changes
npx prisma db push            # Push schema to PostgreSQL
npx prisma migrate dev        # Create migration
npx prisma studio             # Visual DB browser
npx tsx prisma/seed.ts        # Seed processes + admin user
```

Prisma client is generated to `siger-backend/generated/prisma/` (custom output path in schema).

## Architecture

### Backend (NestJS)

Modular structure under `siger-backend/src/`:

- **AppModule** — root module, imports all feature modules. Global guards (`JwtAuthGuard`, `RolesGuard`, `CustomThrottlerGuard`) registered via `APP_GUARD`.
- **AuthModule** (`auth/`) — full JWT authentication with Redis-backed refresh tokens. Exports `JwtService`.
- **RedisModule** (`redis/`) — `@Global()` module wrapping ioredis. Manages refresh token storage/rotation and access token blacklisting.
- **UsersModule** (`users/`) — user CRUD service and controller.
- **ProcessModule** (`process/`) — process listing. Controller route: `GET /processes`.
- **DocumentModule** (`document/`) — full document CRUD with file upload, versioning, history, and search. Includes `StorageService` (local/MinIO) and `MinioService`.
- **PrismaService** (`prisma.service.ts`) — singleton DB client using `@prisma/adapter-pg`.

API prefix: `/api/v1` — backend runs on port 3000.

#### File Storage (MinIO / Local)

`StorageService` abstracts file storage with two backends controlled by `FILE_STORAGE_TYPE` env var:
- `bucket` (default) — uses MinIO via `MinioService`. Bucket name from `MINIO_BUCKET_NAME` (default: `siger-docs`). Auto-creates bucket on startup.
- `local` — writes to `FILE_STORAGE_BASE_PATH` (default: `./uploads`).

Files are stored with path structure: `{process-name}/{document-name}/v{version}-{timestamp}-{uuid}.{ext}`. The `MinioService` wraps the `minio` npm package and handles `putObject`, `getObject`, `removeObject`.

#### Auth Flow (JWT + Redis)

1. **Login** (`POST /auth/login`): Returns `accessToken` (JWT, 15min) + `refreshToken` (UUID, 7d). Refresh token set as HttpOnly cookie and stored in Redis with dual-key lookup (`refresh_token:{userId}` + `refresh_lookup:{token}`).
2. **Refresh** (`POST /auth/refresh`): Reads refresh token from body or cookie. Rotates to new token atomically in Redis.
3. **Logout** (`POST /auth/logout`): Deletes refresh token from Redis, blacklists access token JTI for remaining TTL.
4. **Profile** (`GET /auth/me`): Protected — returns authenticated user.

JwtService uses the `jsonwebtoken` library. Secret from `JWT_SECRET` env var.

#### Guard System

All routes are protected by default via global `APP_GUARD` registration:
- `JwtAuthGuard` — verifies Bearer token, checks Redis blacklist, attaches user to `request.user` (excludes `passwordHash`).
- `RolesGuard` — enforces `@Roles()` decorator requirements.
- `CustomThrottlerGuard` — extends `ThrottlerGuard`, skips rate limiting for ADMIN users.
- Use `@Public()` decorator to bypass auth on public routes.
- Use `@Roles('ADMIN')` or `@Roles('ADMIN', 'EDITOR')` for role restrictions.
- Use `@CurrentUser()` parameter decorator to inject the authenticated user.

All decorators live in `src/auth/decorators/`, guards in `src/auth/guards/`.

#### Document Download

`GET /documents/:id/download` serves files inline by default (for in-browser preview). Pass `?disposition=attachment` to force download. Helmet is configured with `crossOriginResourcePolicy: 'cross-origin'` and `frameguard: false` to allow cross-origin iframe embedding (needed for PDF preview on different ports).

### Frontend (React + Vite)

Key architectural patterns:

- **Routing**: React Router v7 in `src/routes.tsx`. Lazy-loaded routes using `.then()` pattern for wrapping with auth guards. Admin routes wrapped with `RequireAuth roles={['ADMIN', 'EDITOR']}`.
- **Auth**: React Context (`useAuth` hook) with JWT access token in localStorage (`siger_token`). Profile fetched from `GET /auth/me` on mount — no user data stored in localStorage, only the token. `RequireAuth` checks `loading` state to avoid premature redirects on page reload.
- **API client**: `src/lib/api.ts` exports `apiFetch<T>()` — wraps fetch with JSON handling, auto-attaches Bearer token, credentials included. Hardcoded to `http://localhost:3000/api/v1`.
- **UI components**: shadcn/ui in `src/components/ui/`. App-specific components alongside in `src/components/`.
- **Document preview**: `src/components/document-preview.tsx` — shared modal using `useDocumentPreview()` hook. PDFs render in `<iframe>`, images in `<img>`, Office docs (DOCX, XLSX) via `@cyntler/react-doc-viewer`, other types show download fallback.
- **Global search**: `src/components/global-search.tsx` — header search bar with 2s debounce, searches by document name, code, or process name via `GET /documents/search?q=`. Results popup navigates to `/processes/:slug`.
- **Admin layout**: `src/admin/admin-layout.tsx` — sidebar layout using shadcn `SidebarProvider` + `TooltipProvider`. Shows user profile (initials, role badge) in sidebar footer. Separate from main `Layout` shell.
- **Admin processes**: `src/processes/index.tsx` — state machine pattern (`list | detail | create | edit | history`) for inline panel navigation without route changes.
- **Breadcrumbs**: `useBreadcrumb()` returns no-op fallback when used outside `BreadcrumbProvider` (allows shared components between main and admin layouts).
- **Navbar**: `src/components/processes-navbar.tsx` — quick-access links point to process slugs (`/processes/gestion-integral`, `/processes/objetivos-del-sgi`, `/processes/politicas-del-sgi`) plus the process map page.
- **Path alias**: `@/*` maps to `src/*` (configured in tsconfig and vite).

### Docker

Root `docker-compose.yml` orchestrates everything. `docker compose up -d` starts all 5 services.

- **Frontend**: Multi-stage build (Node 22 → nginx 1.27). Nginx proxies `/api/` to `backend:3000` and serves the SPA with `try_files` fallback.
- **Backend**: Node 20 bookworm-slim with Prisma generate + build at image build time. Startup command waits for postgres, runs `prisma db push`, then starts.
- **MinIO**: Default credentials `minioadmin/minioadmin`, console at `:9001`.

Backend env is in `siger-backend/.env.docker`. Each sub-project also has its own `docker-compose.yml` for standalone development.

### Database (Prisma Schema)

PostgreSQL with cuid string IDs. Five models:
- `User` — field is `passwordHash` (not `password`). Soft delete via `deletedAt`. Has `ProcessEditor[]` relation.
- `Process` — identified by `slug` (unique). Has `ProcessEditor[]` for editor assignments.
- `ProcessEditor` — junction table linking users to processes with unique constraint on `[processId, userId]`.
- `Document` — has both `id` (cuid PK) and `code` (indexed, not unique). Tracks `version`, `fileUrl`, file metadata. Soft delete via `isActive` + `deletedAt`. Relates to `Process` and `User` (uploadedBy).
- `DocumentHistory` — version history entries. Relates to `Document` (by id) and `User` (changedBy).

Two roles: `ADMIN`, `EDITOR`. All tables use `@@map()` for snake_case table names.

Seed script (`prisma/seed.ts`) creates 11 processes matching the organizational process map (strategic, mission, support, quick-access) plus a default admin user (`admin@bioger.gov.co` / `admin1234`).

### Route Map

```
/auth                                → Login page (redirects to /admin if already authenticated)
/pages/process-map                   → Process map (default landing)
/processes/:slug                     → Process documents (public, also serves quick-access links)
/historical                          → Documents table with search
/admin/processes                     → Admin: process list with inline detail/create/edit/history (EDITOR+)
/admin/users                         → Admin: user management (ADMIN only)
```

Old routes `/pages/management`, `/pages/goals`, `/pages/policies` redirect to their process slug equivalents.

## Key Conventions

- The project uses Spanish for domain terms, comments, and UI text. Code identifiers (variables, functions, classes) are in English.
- Frontend uses React Compiler (`babel-plugin-react-compiler` enabled in Vite config).
- Backend uses NestJS decorators and dependency injection — follow existing module/service/controller pattern.
- Prisma schema lives at `siger-backend/prisma/schema.prisma`; client output is `siger-backend/generated/prisma/` (not default `node_modules`).
- DTOs use `class-validator` decorators. `ValidationPipe` is globally enabled with `whitelist: true, transform: true`.
- Passwords are hashed with `bcryptjs`. Auth service uses `compare()` against `user.passwordHash`.
