# SKINNOVA

AI-powered skin health & dermatology screening platform with a Node.js/Express backend gateway, WebRTC signaling server, PostgreSQL (`pgvector`) schema, and prebuilt static frontend.

> Built as a Smart India Hackathon (SIH) 2026 project. For detailed backend architecture and database table documentation, see [`backend/README.md`](backend/README.md).

## Disclaimer

Skinnova is intended for educational, hackathon, and AI-assisted screening purposes only. It is **not** a substitute for professional medical advice, diagnosis, or treatment.

## Repository Structure

```text
skinnova/
├── backend/
│   ├── database/
│   │   ├── schema.sql          # PostgreSQL 16 + pgvector schema
│   │   └── seed.sql            # Seed data
│   ├── src/
│   │   ├── config/             # Environment config & DB / in-memory fallback store
│   │   ├── middlewares/        # Auth (JWT/RBAC), HIPAA audit, rate limiter, error handler
│   │   ├── modules/
│   │   │   ├── auth/           # Registration, login, NMC doctor verification, ABHA linking
│   │   │   ├── chatbot/        # RAG clinical Q&A & active ingredient conflict checking
│   │   │   ├── diagnostics/    # Skin scan analysis (Gemini Vision when configured) & history
│   │   │   ├── products/       # Non-comedogenic skincare product catalog
│   │   │   ├── scheduling/     # Dermatologist listings & appointment booking
│   │   │   └── telehealth/     # WebRTC room credentials & FHIR prescription issuance
│   │   ├── realtime/           # Socket.IO WebRTC signaling server (/webrtc-socket/)
│   │   └── server.js           # Express & Socket.IO entrypoint
│   ├── test/
│   │   └── smoke.js            # Automated API smoke test suite
│   ├── uploads/                # Runtime upload directory (.gitkeep tracked; uploads ignored)
│   ├── .env.example            # Environment variable template
│   ├── package.json
│   └── README.md               # Detailed backend documentation
├── frontend/                   # Prebuilt static frontend bundle (index.html, assets/, images)
└── .gitignore
```

> **Note:** `frontend/` contains only the compiled static output (no source `src/` or `package.json` is included in this repository), and `backend/src/server.js` serves only the API, `/uploads`, and Socket.IO — host `frontend/` with any static file server.

## Tech Stack

- **Backend:** Node.js (v20+), Express 4, Socket.IO 4, Multer, JWT (`jsonwebtoken`), `bcryptjs`
- **Database:** PostgreSQL 16 with `pgvector` (falls back automatically to an in-memory store when PostgreSQL is unavailable)
- **AI Vision Integration:** Google Gemini Vision API (optional, enabled via `GEMINI_API_KEY`)
- **Frontend:** Prebuilt Vite static bundle

## Getting Started

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your own values (never commit `.env`):

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `PORT` | HTTP & WebSocket server port | `5000` (code default) / `5050` (`.env.example`) |
| `NODE_ENV` | Runtime mode | `development` |
| `JWT_SECRET` | Secret for signing JWTs | Set a strong secret in production |
| `JWT_EXPIRES_IN` | JWT lifetime | `7d` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/skinnova` |
| `CORS_ORIGIN` | Allowed CORS origin | `*` |
| `UPLOAD_DIR` | Upload directory for skin scans | `./uploads` |
| `ABDM_FACILITY_ID` | ABDM facility identifier | `IN-ABDM-DERMA-99214` |
| `RAZORPAY_KEY_ID` | Razorpay key ID (optional) | `your_razorpay_key_id` |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret (optional) | `your_razorpay_key_secret` |
| `GEMINI_API_KEY` | Google Gemini API key for vision analysis (optional) | `your_gemini_api_key` |

### 2. Optional PostgreSQL Setup

If you want persistent storage instead of the built-in in-memory fallback, create a PostgreSQL 16 database with `pgvector` enabled and run:

```bash
psql "$DATABASE_URL" -f database/schema.sql
psql "$DATABASE_URL" -f database/seed.sql
```

### 3. Run the Backend

```bash
npm start
# or with auto-reload:
npm run dev
```

Key endpoints when running locally:
- Health check: `GET /api/v1/health`
- WebSocket signaling: `ws://localhost:<PORT>/webrtc-socket/`

### 4. Run Smoke Tests

`backend/test/smoke.js` expects the server to be running on `http://localhost:5000`:

```bash
# With PORT=5000 (or unset) and the backend running in another terminal:
npm test
```

### 5. Serve the Static Frontend

Serve `frontend/` with any static server (e.g., `npx serve -s frontend`).

## API Overview

All REST endpoints are mounted under `/api/v1`:

| Module | Endpoints |
| :--- | :--- |
| **Health** | `GET /health` |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/verify-doctor`, `POST /auth/link-abha` |
| **Diagnostics** | `POST /diagnostics/analyze` (multipart `skin_image` or JSON), `GET /diagnostics/history` |
| **Scheduling** | `GET /scheduling/doctors`, `GET /scheduling/doctors/:id`, `POST /scheduling/book`, `GET /scheduling/my-appointments` |
| **Telehealth** | `GET /telehealth/room/:appointmentId`, `POST /telehealth/prescribe` (doctor/admin) |
| **Chatbot** | `POST /chatbot/message`, `POST /chatbot/check-conflicts` |
| **Products** | `GET /products`, `GET /products/:id` |

Realtime Socket.IO events on `/webrtc-socket/`: `join-room`, `offer`, `answer`, `ice-candidate`, `trigger-4k-freeze`, `toggle-gradcam-overlay`, `send-telehealth-message`.

## License

MIT — see `backend/package.json`.
