
# 87tools.com — Online Tools Platform

Browser-based image, text, aur PDF tools ka platform. User ka data browser mein hi process hota hai — server pe file nahi jaati (sirf login aur usage count ke liye backend call hoti hai).

---

## 1. Project kya hai?

- **Image Converter** — JPG, PNG, WebP, AVIF, BMP, PDF mein convert (browser mein).
- **Image Compressor** — size kam karo, quality ya target size se.
- **Fancy Text Generator** — 30+ fonts, gaming names, symbols, Instagram bio.
- **PDF Editor** — PDF text edit karo browser mein.
- **PDF Tools** — Merge, Compress, Split.

**Limits (admin se control hote hain):**
- Guest: 5 use per din, ek baar mein 1 (default).
- Login: unlimited, ek baar mein 10 (default).
- Admin panel se sab badal sakte ho.

---

## 2. Technology

**Frontend (`apps/web`):**
- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- Axios (API calls)
- `pdf-lib` (PDF merge/compress/split)
- `pdfcanvas` + `pdfjs-dist` + `@embedpdf/pdfium` (PDF text edit)
- `browser-image-compression`, `jszip` (image tools)

**Backend (`apps/api`):**
- NestJS
- TypeScript
- MongoDB + Mongoose
- Redis (usage counters, settings cache)
- JWT (HttpOnly cookie)
- bcrypt (password hash)
- class-validator (input validation)

**Monorepo:**
- npm workspaces

---

## 3. Folder structure

```
87tools/
├── apps/
│   ├── web/                    # Next.js frontend
│   │   ├── app/
│   │   │   ├── page.tsx        # Home
│   │   │   ├── layout.tsx      # Root layout (Header)
│   │   │   ├── auth/           # Login/register
│   │   │   ├── admin/          # Admin dashboard
│   │   │   ├── admin-login/    # Admin login (kabhi 404 nahi hota)
│   │   │   ├── 404-page/       # Page off hone pe yahan rewrite hota hai
│   │   │   └── tools/
│   │   │       ├── converter/  # Image Converter
│   │   │       ├── compressor/ # Image Compressor
│   │   │       ├── fancy-text/ # Fancy Text (5 tabs)
│   │   │       ├── pdf-editor/ # PDF Editor
│   │   │       └── pdf-tools/  # PDF Merge/Compress/Split (3 tabs)
│   │   ├── components/
│   │   │   └── Header.tsx
│   │   ├── lib/
│   │   │   ├── api.ts          # Axios client (withCredentials)
│   │   │   ├── useUsage.ts     # Usage status hook
│   │   │   ├── useSettings.ts  # Public settings hook
│   │   │   ├── convertImage.ts
│   │   │   ├── compressImage.ts
│   │   │   └── fancyFonts.ts   # Font styles + symbols
│   │   ├── proxy.ts            # Page on/off middleware (Next.js 16)
│   │   └── public/
│   │       ├── pdfjs/          # PDF.js worker + cmaps
│   │       ├── pdfium/         # PDFium wasm
│   │       └── fonts/          # pdfcanvas fonts
│   │
│   └── api/                    # NestJS backend
│       ├── src/
│       │   ├── main.ts         # Bootstrap, CORS, cookie-parser
│       │   ├── app.module.ts
│       │   ├── auth/           # Register, OTP, login, JWT guard
│       │   ├── users/          # User schema
│       │   ├── redis/          # Redis module
│       │   ├── settings/       # Global settings (flags, limits, pages)
│       │   ├── usage/          # Redis counters + MongoDB history
│       │   └── admin/          # Admin routes (guarded)
│       └── .env
│
├── packages/
│   └── shared/                 # Shared types (future)
│
├── package.json
└── README.md
```

---

## 4. Backend aur frontend alag kyun hain?

**Haan, alag hain, aur alag rakhne chahiye.**

- `apps/web` — browser ka code. Isme DB, JWT secret, kuch nahi. Sirf UI aur API calls.
- `apps/api` — server ka code. DB, Redis, JWT, sab yahan.

**Faayde:**
- Security — backend ka code frontend bundle mein nahi jaata.
- Deploy — frontend Vercel pe, backend AWS/Render pe. Ek down ho to doosra chale.
- Scale — load badhe to sirf backend scale karo.
- Test — alag-alag test kar sakte ho.

**Monorepo ka matlab:** Code ek folder mein, par deploy alag. Ye industry standard hai.

---

## 5. Setup (naya developer ke liye)

### Prerequisites

- Node.js 20+
- MongoDB (local ya Atlas)
- Redis (local ya cloud)
- npm

### Install

```bash
git clone <repo>
cd 87tools
npm install
```

### Environment files

**`apps/api/.env`:**

```
MONGODB_URI=mongodb://localhost:27017/87tools
REDIS_URL=redis://localhost:6379
JWT_SECRET=change-this-to-a-long-random-string
PORT=3001
```

**`apps/web/.env.local`** (agar chahiye):

```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### MongoDB aur Redis chalao

Mac:
```bash
brew services start mongodb-community
brew services start redis
```

Ya `redis-cli ping` se check karo (`PONG` aana chahiye).

### Chalao

```bash
# Backend (terminal 1)
npm run dev:api      # http://localhost:3001

# Frontend (terminal 2)
npm run dev:web      # http://localhost:3000
```

---

## 6. Pehla admin banao

Database mein manually ek user ka role `ADMIN` karna hai:

```bash
mongosh
use 87tools
db.users.updateOne({ email: "tumhara@email.com" }, { $set: { role: "ADMIN" } })
```

Ab `/admin-login` se login karo, `/admin` pe dashboard milega.

---

## 7. Auth flow (kaise kaam karta hai)

1. **Register** — `POST /auth/register` (email + password). OTP generate hota hai, Redis mein 5 min ke liye, console pe print hota hai.
2. **Verify OTP** — `POST /auth/verify-otp`. Sahi OTP pe JWT cookie set hoti hai (`HttpOnly`, `SameSite=Lax`).
3. **Login** — `POST /auth/login`. Password check, JWT cookie.
4. **Logout** — `POST /auth/logout`. Cookie clear.
5. **Protected routes** — JWT guard cookie se token nikalta hai, verify karta hai.

**OTP abhi console pe** — email integration baad mein (Nodemailer).

---

## 8. Settings aur admin control

Backend mein ek **global settings document** hai (MongoDB). Isme:

- `loginEnabled` — login on/off. Off hone pe `/auth` 404, sab guest, guest ko admin-set limit.
- `premiumEnabled` — premium on/off.
- `adsEnabled` — ads on/off.
- `guestDailyLimit`, `guestBatchMax` — guest limits.
- `loggedInDailyLimit`, `loggedInBatchMax` — login limits.
- `loginOffBatchMax` — login off hone pe guest batch.
- `pages` — har page ka on/off. Off hone pe 404 (proxy se).

**Admin panel (`/admin`):**
- Users tab — users list, premium toggle, delete.
- Flags & Limits tab — flags aur limits.
- Pages tab — pages on/off.
- Usage tab — kis user ne kaunsa tool kitna use kiya.

**Turant effect:** Settings Redis mein cache hoti hai. Admin toggle kare to cache clear, agla request nayi settings uthaata hai.

**Page off kaise kaam karta hai:**
- Frontend `proxy.ts` har request pe settings check karta hai.
- Off page pe `/404-page` rewrite hota hai (URL same, content 404).
- `/admin` aur `/admin-login` kabhi off nahi hote (lockout se bachao).

---

## 9. Usage tracking

- **Redis** — per user per din count (`usage:<identity>:<date>`). Fast, atomic (Lua script).
- **MongoDB `toolusages`** — logged-in users ka permanent history (`userId`, `tool`, `date`, `count`).
- Guest ka history save **nahi** hota (jaisa design hai).

---

## 10. Tools kaise kaam karte hain (browser mein)

| Tool | Library | Server pe file jaati hai? |
|---|---|---|
| Image Converter | Canvas API | Nahi |
| Image Compressor | `browser-image-compression` | Nahi |
| Fancy Text | Unicode mapping (`fancyFonts.ts`) | Nahi |
| PDF Editor | `pdfcanvas` (PDFium wasm) | Nahi |
| PDF Merge/Compress/Split | `pdf-lib` | Nahi |

**Sirf usage check ke liye** backend call hoti hai (`POST /usage/check`), file nahi jaati.

---

## 11. Naya tool add karna (future)

1. `settings.service.ts` ke `defaultPages()` mein naya path add karo.
2. Frontend page banao (`apps/web/app/tools/<slug>/page.tsx`).
3. Usage tracking ke liye `tool: '<slug>'` bhejo.
4. Backend mein kuch nahi badalna (browser wale tools ke liye).

**Server-side tool** (jaise background remover) ke liye worker, BullMQ, S3 chahiye — abhi nahi.

---

## 12. Abhi kya baaki hai

- PDF to Word (browser mein reliable nahi, baad mein).
- Design/SEO (abhi basic UI).
- Razorpay billing.
- Email OTP (abhi console).
- Testing, rate limiting, security hardening.
- Docker/production deploy.

---

## 13. Commands

```bash
npm run dev:web      # Frontend
npm run dev:api      # Backend
npm install --workspace=apps/web <pkg>   # Frontend package
npm install --workspace=apps/api <pkg>   # Backend package
redis-cli DEL settings:global            # Settings cache clear
```

---

## 14. Important notes

- **Settings cache:** Admin change ke baad 5 second ya cache clear hone pe effect. Turant chahiye to `redis-cli DEL settings:global`.
- **MongoDB collection names:** Mongoose plural karta hai (`toolusages`, `users`, `settings`).
- **PDF Editor:** Scanned PDF (photo) edit nahi hoti. Fancy fonts abhi nahi (Work Sans/Liberation Sans only).
- **PDF Compress:** Browser compression guarantee nahi — size kam ya bada ho sakta hai.
- **Auth cookie:** `HttpOnly`, `SameSite=Lax`. CORS mein `credentials: true` zaroori.
```

---

