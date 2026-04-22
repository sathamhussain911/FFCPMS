# FFC Purchase Management System

A production-grade procurement workflow application for Fresh Fruits Company (FFC).

---

## Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React 18 + TypeScript + Vite      |
| Styling    | Tailwind CSS (FFC brand tokens)   |
| Routing    | React Router v6                   |
| Forms      | React Hook Form + Zod validation  |
| State      | Zustand                           |
| Backend    | Supabase (PostgreSQL + Auth)      |
| Realtime   | Supabase Realtime (notifications) |
| Deploy     | Vercel (frontend) + Supabase      |

---

## Project Structure

```
ffc-pms/
├── public/                  # Static assets
├── scripts/
│   └── seed-users.ts        # Demo user seed script
├── src/
│   ├── components/
│   │   ├── auth/            # Route guards
│   │   ├── layout/          # AppLayout (sidebar + topbar)
│   │   └── ui/              # Reusable UI components
│   ├── hooks/               # useAuth, useNotifications
│   ├── lib/                 # supabase client, utils
│   ├── pages/               # Page components (one per route)
│   ├── styles/              # globals.css
│   ├── types/               # TypeScript interfaces
│   ├── App.tsx              # Router
│   └── main.tsx             # Entry point
├── supabase/
│   └── schema.sql           # Full DB schema
├── .env.example             # Environment variables template
├── vercel.json              # Vercel deployment config
└── README.md
```

---

## Setup Guide

### Step 1 — Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Click **New Project**, fill in the details
3. Wait for the project to provision (~1 min)
4. Go to **Project Settings → API** and copy:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon / public key` → `VITE_SUPABASE_ANON_KEY`
   - `service_role key` → `SUPABASE_SERVICE_ROLE_KEY` *(seed script only)*

### Step 2 — Run the Database Schema

1. In your Supabase project, go to **SQL Editor**
2. Click **New Query**
3. Paste the entire contents of `supabase/schema.sql`
4. Click **Run**

### Step 3 — Configure Environment Variables

```bash
cp .env.example .env
# Edit .env and fill in your Supabase values
```

### Step 4 — Install Dependencies

```bash
npm install
```

### Step 5 — Seed Demo Users

```bash
npx tsx scripts/seed-users.ts
```

This creates 5 demo users in Supabase Auth + their profiles:

| Email                  | Password    | Role                  |
|------------------------|-------------|-----------------------|
| requester@ffc.ae       | password123 | Requester             |
| manager@ffc.ae         | password123 | Line Manager          |
| purchexec@ffc.ae       | password123 | Purchase Executive    |
| purchdept@ffc.ae       | password123 | Purchase Department   |
| admin@ffc.ae           | password123 | Administrator         |

### Step 6 — Run Locally

```bash
npm run dev
# Open http://localhost:5173
```

---

## Deployment to Vercel

### Option A — Vercel CLI

```bash
npm install -g vercel
vercel login
vercel --prod
```

### Option B — GitHub + Vercel Dashboard

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → **New Project**
3. Import your GitHub repository
4. Set **Framework**: Vite
5. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Click **Deploy**

---

## Build Modules

| Module | Status     | Description                              |
|--------|------------|------------------------------------------|
| M1     | ✅ Done     | Foundation, auth, routing, layout, DB    |
| M2     | 🔜 Next    | Purchase Request form + list             |
| M3     | ⏳ Planned | Manager approval workflow                |
| M4     | ⏳ Planned | Quotation management                     |
| M5     | ⏳ Planned | Purchase orders + PDF export             |
| M6     | ⏳ Planned | Delivery + acknowledgement               |
| M7     | ⏳ Planned | Reports & analytics                      |
| M8     | ⏳ Planned | Admin panel & settings                   |

---

## FFC Brand Colors

| Token         | Hex       | Usage                    |
|---------------|-----------|--------------------------|
| brand.dark    | #1a2e0e   | Sidebar background       |
| brand.green   | #3D7A18   | Primary green            |
| brand.logo    | #5BA829   | Buttons, accents         |
| brand.light   | #EDF7E0   | Backgrounds, highlights  |
| accent.orange | #F5A02A   | Pending states, CTA      |

---

## License

Internal use only — Fresh Fruits Company © 2026
