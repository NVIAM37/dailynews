# DailyNews & Magazine Platform 📰

A production-ready fullstack digital news platform and premium magazine flipbook reader. Originally built on a MERN stack, the application backend has been fully upgraded to Python Django and SQLite to supply a heavily armored dual-layer API serving a hyper-fast React Frontend.

---

## 🚀 Tech Stack

- **Frontend**: React + Vite + Tailwind CSS + Framer Motion
- **Backend Architecture**: Python 3, Django, Django REST Framework (DRF)
- **Database**: SQLite (Development)
- **Digital Image CDN**: Cloudinary
- **Local PDF Storage**: Django Native File Handling (`/media/magazines`)
- **Web Token Security**: PyJWT implementation manually checking Dual-Roles (Admin vs Member)

---

## ⚙️ Setup Instructions

### 1. Environment Configurations
Your backend requires a `.env` in the `server/` root.

**for install dependencies in server
pip install -r requirements.txt

**server/.env**:
```env
# Critical Django Secrets
JWT_SECRET=your_super_secret_jwt_key
PORT=5000

# Cloudinary Setup for News Banner Images
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

**client/.env**:
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Installations & Startup

Because we wrap the Django application neatly inside a NodeJS wrapper for compatibility, you can boot the entire stack natively utilizing normal NPM workflows.

```bash
# Terminal 1 - Boot the Django Backend API Server
cd server
npm run dev

# Terminal 2 - Boot the React Frontend
cd client
npm install --legacy-peer-deps
npm run dev
```

- 🌐 Public Frontend: http://localhost:5173
- 🔒 Admin Dashboard: http://localhost:5173/admin/login

---

## 🔒 Paywall System (Per-Issue Sales)
Every magazine is completely isolated inside the backend logic. Unauthenticated readers will visually bounce off an interactive Login/Signup layer natively injected into the `<MagazineViewer />` container. Authenticated readers without ownership will trigger the Cashfree purchase layer simulated endpoint (`/api/user/buy-magazine/<id>`), granting permanent account-level access to securely download and view the flipbook!

---

## 🔌 Unified API Endpoints

### 👮 User & Administrator Routes
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Open root method to establish a God-mode Administrator account. |
| POST | `/api/auth/login` | Dispenses Administrator JWT tokens securely via email verification. |
| GET | `/api/auth/me` | Parses the Admin JWT securely revealing payload ownership limits. |
| POST | `/api/user/register` | Provisions a Reader account completely isolated from Dashboard APIs. |
| POST | `/api/user/login` | Dispenses Reader JWT tokens dynamically unlocking partial paywall routes. |
| GET | `/api/user/me` | Reads Reader details checking internal purchased_magazines metadata constraints. |
| POST | `/api/user/buy-magazine/<id>` | Test-net route simulating Cashfree purchasing workflow. Appends `<id>` into ownership list permanently. |

### 🗞 News Routes
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/news` | Global news dictionary endpoint handling filtering by category parameter flags natively. |
| POST | `/api/news` | (ADMIN protected) Broadcasts new stories handling dynamic Cloudinary media injections. |
| GET | `/api/news/<id>` | Captures article IDs seamlessly logging a +1 View count into the database synchronously. |
| PUT | `/api/news/<id>` | (ADMIN protected) Force-updates Article content resolving potential image destruction cleanly. |
| DELETE | `/api/news/<id>` | (ADMIN protected) Completely purges all data mapping dropping CDN footprint dynamically. |
| GET | `/api/news/featured` | Exclusively fetches the article toggled specifically for Hero-Banner injection protocols. |
| GET | `/api/news/latest` | Exclusively runs datetime delta fetching purely 24-hour aged database artifacts. |
| GET | `/api/news/trending` | Exclusively ranks artifacts strictly analyzing overall absolute Views data tracking. |
| GET | `/api/news/admin/stats`| (ADMIN protected) Serves internal mathematical metrics running counts safely across all rows. |

### 📖 Premium Magazine Routes
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/magazines` | Iterates grid metadata covering ID, Names, and Description data strictly ignoring PDF payload. |
| POST | `/api/magazines/upload`| (ADMIN protected) Intercepts multipart/form-data natively routing binary Blob files directly to HDD `/media`. |
| GET | `/api/magazines/<id>` | Reads baseline title schemas describing specific Issue instances locally parsing basic metadata keys. |
| GET | `/api/magazines/<id>/cover`| Leverages pypdf mapping dynamically extracting only PDF Page #1 acting as lightweight Image preview. |
| GET | `/api/magazines/<id>/access`| (USER protected) Interrogates User JWT ensuring their JSON `purchased_magazines` array successfully intersects `<id>`. |
| GET | `/api/magazines/<id>/download`| (USER protected) Core PDF FileResponse pipe. Delivers RAW PDF payloads back to the Frontend's HTMLFlipbook. |
| PUT | `/api/magazines/<id>` | (ADMIN protected) Manipulate baseline Title/Description configurations bypassing PDF alterations gracefully. |
| DELETE | `/api/magazines/<id>` | (ADMIN protected) Totally destroys Magazine context while safely removing matching hardware media file references natively. |
