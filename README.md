# Smart Leads Dashboard

A production-grade, full-stack MERN application for managing and tracking sales leads. Built with strict TypeScript, Tailwind CSS, and sensible defaults for security and operations.

## Tech stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Axios, React Router
- **Backend:** Node.js, Express, TypeScript, MongoDB, Mongoose
- **Security:** JWT authentication, Helmet, Express rate limiting (auth routes), Zod validation
- **Infrastructure:** Docker, Docker Compose, Nginx (static client)

## Features

- **Role-based access control:** Admin vs Sales permissions
- **Filtering and pagination:** Debounced search, status and source filters, sort by date
- **CSV export:** Admin-only export that respects the same filters as the list view
- **Dark mode:** Toggle in the app header (Tailwind `class` strategy on the document root).

## Prerequisites

- Node.js 20+
- MongoDB (local or Docker)
- Docker and Docker Compose (optional)

## Local development

### 1. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
cd .. && npm install
```

The root `package.json` only adds `concurrently` so you can start the API and Vite together.

### 2. Environment variables

Copy the example files and adjust as needed:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**Server (`server/.env`)**

| Variable         | Description                          |
|-----------------|--------------------------------------|
| `PORT`          | HTTP port (default `5000`)           |
| `MONGO_URI`     | MongoDB connection string            |
| `JWT_SECRET`    | Secret for signing JWTs              |
| `JWT_EXPIRES_IN`| JWT expiry (e.g. `7d`)             |
| `NODE_ENV`      | `development` or `production`        |
| `CLIENT_URL`    | Origin allowed by CORS (Vite URL)    |

**Client (`client/.env`)**

| Variable               | Description                    |
|------------------------|--------------------------------|
| `VITE_API_BASE_URL`    | Default in `.env.example` is `/api` (Vite proxies to port 5000). In **development**, if this is unset or still `http://localhost:5000/api` / `http://127.0.0.1:5000/api`, the client **automatically uses `/api`** so the browser does not call port 5000 directly. Production builds should set a full URL (see Docker). |

### 3. Run MongoDB

Ensure MongoDB is reachable at `MONGO_URI` (for example `mongodb://localhost:27017/smart-leads`).

### 4. Start the apps

**Recommended — one command from the repo root** (starts MongoDB via Docker if needed, then API + Vite):

```bash
npm run dev
```

This runs `scripts/ensure-dev.js`, which checks port `27017` and runs `docker compose up mongo -d` when MongoDB is not already running. Ensure Docker is installed for that auto-start, or start MongoDB yourself first.

**Or two terminals:**

```bash
cd server && npm run dev
```

```bash
cd client && npm run dev
```

Open `http://localhost:5173`. With the default `VITE_API_BASE_URL=/api`, API calls go through Vite’s proxy to the server on port 5000. Register the first user (choose **Admin** for delete and CSV export), then sign in and manage leads.

### Troubleshooting “Cannot reach the API” / connection refused

1. **MongoDB must be running** on `localhost:27017`. The API will not start without it. `npm run dev` tries to start Mongo via Docker automatically; if that fails, run one of:
   - `docker run -d --name smart-leads-mongo -p 27017:27017 -v smart_leads_mongo_data:/data/db mongo:7`
   - `sudo systemctl start mongod` (if installed as a system service)
2. Confirm the API is up: `curl http://127.0.0.1:5000/api/health` should return JSON with `"message":"OK"`.
3. Use **`npm run dev` from the repo root** (not client-only) so both server and client start. Client should use `VITE_API_BASE_URL=/api` in `client/.env`.

## Docker

Build and run MongoDB, API, and Nginx-served client:

```bash
export JWT_SECRET="a_long_random_secret"
docker compose up -d --build
```

- API: `http://localhost:5000/api`
- Client: `http://localhost:5173` (mapped to container port 80)
- MongoDB: `localhost:27017`

The client image is built with `VITE_API_BASE_URL=http://localhost:5000/api` so the browser talks to the API on the host. If you deploy behind another host or TLS, rebuild the client with the appropriate `VITE_API_BASE_URL` build argument.

## API reference

Base path: `/api`

### Auth

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/register` | Register (`name`, `email`, `password`, `role`) |
| `POST` | `/api/auth/login` | Login; returns JWT and user |
| `GET`  | `/api/auth/me` | Current user (Bearer token) |

### Leads

| Method | Path | Description |
|--------|------|-------------|
| `GET`  | `/api/leads` | List leads. Query: `status`, `source`, `search`, `sort` (`latest` \| `oldest`), `page`, `limit` |
| `POST` | `/api/leads` | Create lead (authenticated) |
| `GET`  | `/api/leads/:id` | Get one lead |
| `PUT`  | `/api/leads/:id` | Update lead |
| `DELETE` | `/api/leads/:id` | Delete lead (**Admin only**) |
| `GET`  | `/api/leads/export/csv` | CSV export (**Admin only**); same filter query params as list (without pagination) |

## Role permissions

| Feature | Admin | Sales |
|---------|:-----:|:-----:|
| View dashboard | Yes | Yes |
| Create / edit leads | Yes | Yes |
| View lead details | Yes | Yes |
| Delete leads | Yes | No |
| Export CSV | Yes | No |

## Production notes

- Set strong `JWT_SECRET` and restrict `CLIENT_URL` to your real front-end origin.
- Run the API behind HTTPS and terminate TLS at your reverse proxy.
- Consider rate limits and monitoring appropriate to your traffic.
