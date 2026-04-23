# DailyNews — Comprehensive Project Analysis & Technical Manual
> An exhaustive, master-level technical breakdown of the full-stack Django/React platform. Intended for onboarding new developers, scaling the architecture, or understanding the internal data flow.

---

## TABLE OF CONTENTS

1. [Executive Summary & Business Logic](#1-executive-summary--business-logic)
2. [System Architecture Overview](#2-system-architecture-overview)
3. [Deep Database Schema Analysis](#3-deep-database-schema-analysis)
4. [The Dual-Layer Authentication Flow](#4-the-dual-layer-authentication-flow)
5. [The Cashfree Paywall Matrix](#5-the-cashfree-paywall-matrix)
6. [The PDF Magazine Pipeline](#6-the-pdf-magazine-pipeline)
7. [Frontend React Mechanics](#7-frontend-react-mechanics)
8. [Comprehensive API Endpoint Dictionary](#8-comprehensive-api-endpoint-dictionary)

---

## 1. EXECUTIVE SUMMARY & BUSINESS LOGIC

### What is DailyNews?
**DailyNews** is a modernized, production-ready digital publishing platform explicitly designed for two distinct mediums:
1. **Free Daily News**: Fast, categorized, easily-digestible text articles with rich media.
2. **Paid Premium Magazines**: High-definition, fully-rendered digital PDF flipbooks simulating physical print issues.

### The Business Model
The platform operates on a **Freemium + Pay-Per-Issue** model:
- **Free Readers** can browse the homepage, read news articles, view "Top Trending" analytics, and admire the covers of the physical magazines.
- **Paid Readers** encounter an encrypted paywall intercepting the PDF Flipbook. They must register an account and complete a simulated $5 (Cashfree) checkout process per individual magazine issue, granting them permanent unlocking rights for that specific document.

---

## 2. SYSTEM ARCHITECTURE OVERVIEW

The application utilizes a completely decoupled SPA (Single Page Application) architecture.

### The Frontend: React + Vite
The client is purely built on React.js using Vite as the bundler.
- **Styling**: Tailwind CSS (providing deep dark-mode support and grid layouts).
- **Interactivity**: Framer Motion (page transitions), HeroIcons.
- **The Flipbook**: `react-pageflip` layered directly on top of Mozilla's `react-pdf` web worker.
- **Network**: Axios intercepts all HTTP events to inject JWT tokens silently into the Authorization header.

### The Backend: Python Django + Django REST Framework (DRF)
The server acts purely as a stateless JSON API provider.
- **Database**: SQLite (Development) — perfectly stores unstructured JSON arrays utilizing Django's native `JSONField`.
- **Stateless Tokens**: Security relies entirely on `PyJWT`. The server remembers nothing about user sessions; the database is only queried if the cryptographic signature is mathematically valid.
- **Image Offloading**: To save bandwidth bandwidth, banner image processing is instantly redirected to the **Cloudinary** cloud CDN system using direct API pipes. The server merely stores the Cloudinary URL.
- **Local PDF Handling**: Unlike images, heavy magazine PDFs are natively saved directly to the host machine's hard drive under `/media/magazines` to allow strict byte-range extraction by the reader.

---

## 3. DEEP DATABASE SCHEMA ANALYSIS

The SQLite database leverages four core ORM (Object-Relational Mapping) Classes. 

### 1. `Admin` (The Superuser)
*Provides God-mode administrative abilities.*
- `username` / `email` : Unique descriptors.
- `password` : Intercepted by a custom `save()` model hook utilizing Django's native `make_password` (pbkdf2_sha256). Passwords are mathematically impossible to reverse-engineer.

### 2. `User` (The Customer)
*Standard accounts generated from the frontend Paywall.*
- `name` / `email` / `password`.
- `purchased_magazines`: A **JSONField** array. Example state: `["1", "4", "7"]`. If issue `#4` is in this exact array, the paywall drops. If not, it charges the credit card.

### 3. `News` (The Articles)
*Stores the dynamic, searchable free content.*
- `title`, `description`, `category` (World, Tech, Politics, etc.).
- `contentBlocks`: A complex **JSONField** utilized by the premium editorial frontend. Can store varying arrays like `[{"type": "text", "text": "Hello"}, {"type": "image", "url": "..."}]` guaranteeing articles don't look like boring walls of text.
- `imageUrl` / `imagePublicId`: Maps explicitly to Cloudinary. The `publicId` acts as the specific tracking mechanism allowing the backend to actively delete the cloud image if the Admin deletes the article.
- `views`: Auto-increments +1 every time the endpoint is tapped.

### 4. `Magazine` (The Digital Issues)
*Stores the physical files.*
- `title` / `description`.
- `filePath`: A relative file system string (`media/magazines/issue1.pdf`). 

---

## 4. THE DUAL-LAYER AUTHENTICATION FLOW

Authentication relies entirely on the custom Python `@protect_access` decorator.

1. **The Request Arrives**: The frontend sends an API query asking for protected data (e.g., getting a PDF).
2. **The Intercept**: The `@protect_access` decorator pauses the function. It extracts the HTTP Authorization string (`Bearer eyJ...`).
3. **The Validation**: It feeds the hash to `PyJWT`. If valid, it returns an ID.
4. **The Split**:
   - Depending on the *type* of token generated, it will fetch the record from either the `Admin` database or the `User` database.
   - It seamlessly attaches this object precisely to the request execution thread (`request.admin = AdminObject` or `request.user = UserObject`).
5. **The Logic**: The primary backend function executes, completely aware of exactly *who* is asking!

---

## 5. THE CASHFREE PAYWALL MATRIX

The masterpiece of the application is the `MagazineViewer.jsx` React file mapping to `magazine_views.py`.

### Step 1: The Encounter
A user clicks a Magazine. React generates the Flipbook shell and immediately pings `GET /api/magazines/1/access`.

### Step 2: The Security Bounce
The backend hits the DB.
- If no token exists: `401 Login Required`.
- If a User token exists, it cross-references `User.purchased_magazines` for ID `1`. If absent: `403 Payment Required`.

### Step 3: Frontend Interpolation
React catches the 401/403. Instead of crashing, it blurs the entire PDF Viewer in CSS and summons a sleek Overlay.
- **Login Modal**: Allows the user to instantly register (`/user/register`).
- **Pay Modal**: Once registered, it presents a $5 Purchase Button.

### Step 4: The Transaction Simulation
When the button is pressed, the frontend POSTs to `/api/user/buy-magazine/1`.
In production, this integrates heavily with the Cashfree Gateway. In this localized flow, the backend universally approves the payment, executes `user.purchased_magazines.append('1')`, and saves the database.

### Step 5: Unlocking
React refreshes. It pings `/api/magazines/1/access` again. Since ID 1 is now officially cataloged in the JSON database, the Django API responds `200 OK`. The frontend visually drops the blurred lock, and the PDF begins rendering onto the screen dynamically natively bypassing all Paywalls permanently!

---

## 6. THE PDF MAGAZINE PIPELINE

Why are images on Cloudinary but PDFs on the native Server?
Because React-PDF `(pdfjs-dist worker)` mathematically relies on extracting physical "Byte Ranges". Cloud delivery networks often scramble range requests, resulting in broken flipbooks. 

### The Upload Process
When the Admin uses the Dashboard to POST a magazine, `request.FILES` grabs the binary payload. Django's `FileSystemStorage` saves it perfectly to `c:/.../media/magazines`.

### The Cover Generation Tool (`/cover` Endpoint)
It is too slow to send a 50MB PDF to a user just to see the thumbnail on the homepage.
The backend intercepts this via the Python `pypdf` library. When the frontend asks for a cover, the backend physically opens the 50MB PDF locally, extracts exclusively **Page 1**, and forcefully acts as a stream renderer, piping that specific page out as a visual component gracefully.

### The Download Stream (`/download` Endpoint)
Secured by the Paywall logic. Once breached, it uses Django's raw `FileResponse`. This allows the React-PDF worker to dynamically digest the massive file in localized memory chunks rather than waiting 15 seconds to download the whole thing before rendering.

---

## 7. FRONTEND REACT MECHANICS

The `client/src` directory encapsulates the system logic natively.

- `AuthContext.jsx`: A master singleton state managing `admin` and `user` payloads. Checks `localStorage` instantly upon refresh ensuring the user is never accidentally kicked to the login screen unintentionally.
- `axios.js`: Unified event loop modifying all outbound HTTP calls so developers never have to manually type JWT headers.
- `MagazineCard.jsx`: Demonstrates dynamic cross-origin compatibility by calling the backend `<id>/cover` API perfectly asynchronously inside an `img` tag source bypassing memory restrictions natively.

---

## 8. COMPREHENSIVE API ENDPOINT DICTIONARY

All APIs act upon `http://localhost:5000/api/` via standardized REST protocols.

### 🛡 Core Authentication & User Accounting
| Method | Endpoint | Protection Level | Exact Functionality |
|--------|----------|------------------|---------------------|
| **POST** | `/auth/register` | Open Public | Instantiates the Root Administrator account safely dropping pbkdf2 hashed passwords into SQLite. |
| **POST** | `/auth/login` | Open Public | Validates Email/Password combo rendering the 7-day administrative `PyJWT` string. |
| **GET** | `/auth/me` | ADMIN only | Rapid ping decoding the active JWT returning Administrator telemetry to React context. |
| **POST** | `/user/register` | Open Public | Creates the consumer account (The End Reader) injecting a totally empty JSON Ledger. |
| **POST** | `/user/login` | Open Public | Disburses the End Reader JWT token enabling paywall logic triggers. |
| **GET** | `/user/me` | USER only | Validates JWT returning Reader properties mapping purchased library artifacts. |
| **POST** | `/user/buy-magazine/<id>` | USER only | Cashfree Simulation: Dynamically manipulates the User DB row injecting `<id>` into the `purchased_magazines` list gracefully. |

### 📰 The Editorial News Dispatcher
| Method | Endpoint | Protection Level | Exact Functionality |
|--------|----------|------------------|---------------------|
| **GET** | `/news` | Open Public | Extracts Paginated arrays of News data analyzing parameters for `?category=` filter parsing. |
| **POST** | `/news` | ADMIN only | Extracts `multipart/form-data`, routes image binaries globally to Cloudinary, and saves text/block strings. |
| **GET** | `/news/<id>` | Open Public | Returns an exact JSON object mapped to the news row, atomically stepping the `views` counter up by +1. |
| **PUT** | `/news/<id>` | ADMIN only | Full row rewrite protocol resolving potential image ID destruction seamlessly. |
| **DELETE** | `/news/<id>`| ADMIN only | Fires API keys sequentially into Cloudinary demanding cloud annihilation of the image before dropping the SQL row. |
| **GET** | `/news/featured` | Open Public | Optimized bypass scanning for `isFeatured=True` mapping natively into the UI Hero Banner logic. |
| **GET** | `/news/latest` | Open Public | Evaluates `timezone.now() - timedelta(hours=24)` generating an array of purely 24-hr fresh artifacts. |
| **GET** | `/news/trending` | Open Public | Skips timeline checks sorting natively by absolute maximum `views` integers globally. |
| **GET** | `/news/admin/stats`| ADMIN only | Aggregates mathematical counts measuring all total tables calculating daily publishing bandwidth metrics. |

### 📖 The Flipbook Asset Management
| Method | Endpoint | Protection Level | Exact Functionality |
|--------|----------|------------------|---------------------|
| **GET** | `/magazines` | Open Public | Harvests the entire Magazine catalog delivering titles/desc without attaching multi-megabyte physical files. |
| **POST** | `/magazines/upload`| ADMIN only | Triggers OS-level `FileSystemStorage` dumping massive raw PDF binaries into `/media/magazines` efficiently. |
| **GET** | `/magazines/<id>` | Open Public | Maps physical row providing strictly JSON telemetry regarding the title and description text fields statically. |
| **GET** | `/magazines/<id>/cover` | Open Public | Launches `pypdf` reading the localized native disk, isolating strictly Page 1, outputting visual bytes transparently. |
| **GET** | `/magazines/<id>/access`| USER only | Evaluates if `<id>` is globally matching inside `request.user.purchased_magazines` rendering 403 or 200 properly. |
| **GET** | `/magazines/<id>/download`| USER only | Acts upon 200 validations establishing a dynamic byte-range `FileResponse` pipe sending the massive raw PDF chunks directly into the React Viewer component natively. |
| **PUT** | `/magazines/<id>` | ADMIN only | Re-evaluates baseline text schemas inside the DB gracefully bypassing the locked media file components safely. |
| **DELETE** | `/magazines/<id>` | ADMIN only | Drops DB schema before utilizing OS libraries dynamically invoking permanent file destruction on the local disk media. |
