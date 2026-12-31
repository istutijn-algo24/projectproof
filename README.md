# ProjectProof

An AI-powered web platform designed for engineering students, college students, and aspiring software developers to **understand, analyze, document, and improve** their GitHub repositories.

## Core Modules (Version 1)

1. **User Authentication & Dashboard** — Register/login with bcrypt + JWT (httpOnly cookies + Bearer fallback), personal workspace, project search/filtering, analysis status tracking, and saved history.
2. **GitHub Repository Analyzer** — Uses Octokit & the GitHub REST API to validate URLs, fetch metadata, README, recursive file tree, language shares, frameworks, dependencies, architecture layers (frontend/backend/database/testing/devops), config files, test files, and documentation gaps.
3. **AI Project Analysis & Documentation Generator** — Integrates the OpenAI API with Zod-validated structured JSON output (plus a transparent deterministic static-synthesis fallback when `OPENAI_API_KEY` is omitted). Generates editable Markdown documentation, Mermaid architecture diagrams, file-linked explanations, version history, and one-click `.md` export.
4. **Project Improvement Assistant** — Surfaces actionable recommendations across Documentation, Testing, Error Handling, Security Review, Code Quality, Dependencies, and Performance — linked to relevant repository files with clear automated-review disclaimers.

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, Tailwind CSS, React Router, TanStack Query, Axios |
| Diagrams & Docs | Mermaid, React Markdown (`remark-gfm`) |
| Backend | Node.js, Express.js, Zod, Helmet, CORS, Express Rate Limit, Multer |
| Database | MySQL 8.0 + Prisma ORM (6 tables) |
| Integrations | Octokit (GitHub REST API), OpenAI API |
| Auth | bcryptjs + JWT (httpOnly cookie + Bearer token) |
| Deployment | Vercel (`client/`) + Render (`server/`) |

## Architecture

```mermaid
flowchart LR
  student["Engineering Student"]
  client["React + Vite + Tailwind (Vercel)"]
  api["Node.js + Express + Zod (Render)"]
  db[("MySQL 8.0 + Prisma ORM")]
  gh["GitHub REST API (Octokit)"]
  ai["OpenAI API"]
  student --> client
  client -->|"Axios / REST"| api
  api --> db
  api --> gh
  api --> ai
```

## Database Schema (Prisma + MySQL)

- `users` — accounts and authentication
- `projects` — imported GitHub repositories
- `analyses` — versioned repository & AI analysis JSON reports
- `documents` — editable, versioned Markdown docs & Mermaid diagrams
- `suggestions` — categorized improvement recommendations linked to files
- `analysis_jobs` — background processing lifecycle, progress, duration & errors

## Local Development Setup

### 1. Start MySQL 8.0
```bash
docker compose up -d mysql
```

### 2. Configure & Start Backend
```bash
cd server
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run db:seed   # optional: creates demo@projectproof.dev / StudentPass123!
npm run dev
```

### 3. Start Frontend
```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

### Demo Account (after running `db:seed`)
- **Email:** `demo@projectproof.dev`
- **Password:** `StudentPass123!`

## Key API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health, database & config check |
| `POST` | `/api/auth/register` | Register a new student account |
| `POST` | `/api/auth/login` | Sign in and receive JWT cookie/token |
| `POST` | `/api/auth/logout` | Clear session cookie |
| `GET` | `/api/auth/me` | Current authenticated user |
| `GET` | `/api/projects` | List user projects & dashboard stats |
| `POST` | `/api/projects` | Import GitHub repo & start analysis job |
| `GET` | `/api/projects/:id` | Full project, analyses, docs, suggestions, jobs |
| `POST` | `/api/projects/:id/analyze` | Re-run repository analysis |
| `GET` | `/api/projects/:id/jobs` | Poll analysis job history |
| `DELETE` | `/api/projects/:id` | Delete project and related records |
| `POST` | `/api/projects/:projectId/documents` | Create new documentation version |
| `PUT` | `/api/documents/:docId` | Save edited documentation |
| `GET` | `/api/documents/:docId/export` | Download documentation as `.md` |
| `GET` | `/api/projects/:projectId/suggestions` | List improvement recommendations |
| `PATCH` | `/api/suggestions/:id` | Update suggestion status |

## Deploying (Vercel + Render + Managed MySQL)

1. **MySQL Database** — Provision a managed MySQL 8 database (e.g., Railway, Aiven, PlanetScale, or TiDB Cloud) and copy its `DATABASE_URL`.
2. **Backend on Render** — Connect this GitHub repo to Render. It auto-detects `render.yaml` (`rootDir: server`). Set:
   - `DATABASE_URL` (your MySQL connection string)
   - `CLIENT_URL` (your Vercel URL, e.g. `https://projectproof.vercel.app`)
   - `OPENAI_API_KEY` (optional, enables LLM analysis)
   - `GITHUB_TOKEN` (optional, raises GitHub rate limit from 60 to 5,000 req/hr)
   - `COOKIE_SECURE=true`
3. **Frontend on Vercel** — Connect this GitHub repo to Vercel (uses root `vercel.json`). Set:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`

## Disclaimer

Automated recommendations generated by the Project Improvement Assistant are heuristic and AI-assisted suggestions intended to guide code review — **not** guarantees that a security vulnerability or software defect exists.
