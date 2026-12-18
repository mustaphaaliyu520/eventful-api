# Eventful API

Backend REST API for **Eventful**, built with Node.js 24, TypeScript, Prisma 7, PostgreSQL (Supabase), and Redis (Upstash) with TLS, featuring role-based access control (RBAC), event management, ticket booking with Paystack payment verification, QR ticketing, and reminders.

## Deployment

- **Live Base URL:** `https://eventful-api-mh6a.onrender.com`
- **API Base Prefix:** `https://eventful-api-mh6a.onrender.com/api/v1`
- **Health Check:** `GET https://eventful-api-mh6a.onrender.com/health`
- **Repository:** `https://github.com/mustaphaaliyu520/eventful-api`

## Tech Stack

- **Runtime & Language:** Node.js 24, TypeScript
- **Framework & Security:** Express, Helmet, CORS
- **Database & ORM:** PostgreSQL (Supabase), Prisma 7
- **Caching / Queue Store:** Redis (Upstash) via `ioredis` with `rediss://` TLS
- **Payments:** Paystack

## Route Mounts

| Prefix | Purpose |
| :--- | :--- |
| `GET /health` | Service liveness and timestamp check |
| `/api/v1/auth` | Authentication and user session routes |
| `/api/v1/events` | Event listing, creation, and metadata (including `shareSlug` and `CREATOR` profiles) |
| `/api/v1/tickets` | Ticket booking (`POST /api/v1/tickets/book`), payment verification, and QR flows |
| `/api/v1/reminders` | Event reminder management |

## Environment Variables

Configure these in your local `.env` (never commit `.env`) and in Render **Environment**:

- `NODE_ENV` — `production` or `development`
- `PORT` — Server port (managed by Render in production)
- `DATABASE_URL` — Supabase PostgreSQL connection string
- `REDIS_URL` — Upstash Redis TLS URI (`rediss://default:<token>@equipped-finch-257976.upstash.io:6379`)
- `PAYSTACK_SECRET_KEY` — Paystack secret key for payment initialization and verification
- `JWT_SECRET` — Secret used to sign and verify auth tokens

## Local Development & Build

```bash
npm install
npx prisma generate
npm run build
npm start
