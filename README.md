# comfortspace-backend

REST API for the Comfort Space website and admin panel.
Node 22 · Express 5 · MongoDB Atlas (Mongoose) · Cloudinary · JWT · Docker

## Setup

```bash
cp .env.example .env
npm install
```

Fill in `.env`:

| Variable | Where it comes from |
|---|---|
| `MONGO_URI` | Atlas → your cluster → **Connect → Drivers**. Put the database name (`comfortspace`) after the host. In **Network Access**, allow your IP (or `0.0.0.0/0` while developing). |
| `JWT_SECRET` | Any long random string (32+ chars): `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `ADMIN_EMAIL` | The admin's login email |
| `ADMIN_PASSWORD_HASH` | `npm run hash-password -- "your-password"` — paste the printed line, **keeping the single quotes** |
| `CLOUDINARY_*` | Cloudinary → **Dashboard / API Keys**. Without these the API runs, but image uploads return a clear "not configured" error. |
| `CLIENT_URLS` | Comma-separated origins allowed to call the API (website + admin) |

The server refuses to start, listing the exact variables, if anything required is missing or malformed.

## Run

```bash
npm run seed     # load the website's current 6 services & 7 projects (safe to re-run)
npm run dev      # nodemon, http://localhost:5000
```

`npm run seed -- --reset` restores the seeded items to their original content.

### Docker

MongoDB lives in Atlas, so only the API runs in a container:

```bash
docker compose up --build -d
docker compose exec backend npm run seed
docker compose logs -f backend
```

The image is `node:22-alpine`, production dependencies only, runs as the non-root `node` user and has a
`HEALTHCHECK` on `/api/health`.

## API

All responses are `{ success, data }` or `{ success: false, message, details? }`
(`details` holds per-field validation messages).

| Method | Path | Access | |
|---|---|---|---|
| GET | `/api/health` | public | status + DB state |
| POST | `/api/auth/login` | public (10 attempts / 15 min) | `{ email, password }` → `{ token, expiresAt }` |
| GET | `/api/auth/me` | admin | |
| GET | `/api/services`, `/api/services/:slug` | public | published only, in display order |
| GET | `/api/projects?category=&featured=true`, `/api/projects/:slug` | public | published only |
| GET/POST | `/api/admin/services`, `/api/admin/projects` | admin | list (incl. hidden) / create |
| GET/PUT/PATCH/DELETE | `/api/admin/{services\|projects}/:id` | admin | read / replace / toggle `isPublished`·`featured` / delete |
| PATCH | `/api/admin/{services\|projects}/reorder` | admin | `{ ids: [...] }` in the new order |
| POST | `/api/admin/uploads` | admin | multipart `images` (≤10 files, ≤5 MB each) → `[{ url, publicId }]` |
| DELETE | `/api/admin/uploads?publicId=` | admin | |

Admin requests send `Authorization: Bearer <token>`.
Deleting an item, or removing an image from it, also deletes the file from Cloudinary.

## Structure

```
server.js                  start-up + graceful shutdown
src/app.js                 helmet, CORS allowlist, JSON, logging, routes, errors
src/config/                env (validated with zod), db, cloudinary
src/models/                Service, Project (+ shared image schema)
src/routes/index.js        every route in one place
src/controllers/           auth, public, admin CRUD factory, uploads
src/middleware/            auth (JWT), validate (zod), upload (multer), errorHandler
src/validators/schemas.js  request body schemas
src/seed/data.js           initial content (generated from the website's initialData.js)
scripts/                   seed.js, hash-password.js
```
