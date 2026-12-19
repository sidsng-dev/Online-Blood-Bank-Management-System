# JeevanSetu | Blood Bank Management System

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)

JeevanSetu is a full-stack blood-bank coordination app for managing donor records, blood inventory, patient bookings, and urgent requests. It separates donor profiles from stock, protects personal information with role-based access, and tracks inventory by recorded blood-bag entries.

> This repository is a software project, not a medical service. Confirm stock, eligibility, and urgent requirements directly with the responsible blood bank.

## Live demo

- **Application:** [online-blood-bank-management-system.vercel.app](https://online-blood-bank-management-system.vercel.app/)

The demo uses free hosting: the API may sleep while idle, and Render's free Postgres database expires after 30 days. Do not use this deployment for real donor or patient information.

## Contents

- [Live demo](#live-demo)
- [Features](#features)
- [Roles and access](#roles-and-access)
- [Technology](#technology)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Application workflow](#application-workflow)
- [API overview](#api-overview)
- [Getting started](#getting-started)
- [Tests and production build](#tests-and-production-build)
- [Demo seed data](#demo-seed-data)
- [Deployment](#deployment)
- [Security and privacy](#security-and-privacy)

## Features

### Community access

- View aggregate blood availability and privacy-filtered urgent requests.
- Submit a booking or urgent request, then check booking status using its private reference.
- Donor contact records are not publicly browsable.

### Donor accounts

- Register and sign in as a donor; edit a private profile and view donation history.
- Pledge to compatible emergency requests while signed in.
- Delete an account after password confirmation. Linked donation and audit records are retained without donor contact details.

### Staff and administration

- Manage donor records, verify donor phone numbers, record deposits, review bookings, and close emergency requests.
- Use a separate administrator workspace for operational records and controls.
- Review audit history, export inventory as CSV, and track expiring stock.

### Data and operational safeguards

- Blood-group compatibility matching, FEFO stock selection, 90-day donation cooldown, and automatic expiration of outdated deposits.
- Transactional booking approvals and audit records for inventory changes.
- UTC-safe date handling for dates of birth and donations.
- Role-protected API operations for donors, staff, and administrators.

## Roles and access

| Role | Access |
| --- | --- |
| Public | View aggregate stock and privacy-filtered urgent requests, submit a booking or urgent request, and look up booking status by private reference |
| Donor | Update their own donor profile and view their linked donation history |
| Staff | Manage donor records, record blood deposits, process bookings, and close urgent requests; unverified donor phones remain hidden |
| Administrator | Access operational records and mark donor phone numbers verified |

Donors can register through the donor registration page. Donor directory records are visible only to authenticated staff and administrators. Donor phone numbers stay hidden until an administrator verifies them; changing a phone number clears verification. Staff registration requires the private `STAFF_REGISTRATION_CODE`. Public registration does not create administrator accounts; an authorised operator must provision them.

## Technology

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, Axios, Tailwind CSS 4, Lucide React |
| API | Node.js, Express 5, JSON Web Tokens, bcryptjs, node-cron |
| Data | PostgreSQL, Prisma 7 |
| Quality | Node.js built-in test runner, Oxlint |
| Hosting configuration | Render Blueprint for API/database, Vercel SPA routing for frontend |

## Architecture

The application is a two-part web app in one repository:

- **Frontend** — React single-page app with public community, donor, staff, and administrator views. The shared Axios client sends API requests to the configured API URL and attaches the signed-in user's bearer token.
- **Backend** — Express REST API. It validates requests, enforces role permissions, and uses Prisma to read and update PostgreSQL records.
- **Database** — PostgreSQL stores donor accounts, blood deposits, bookings, emergency requests, responses, and audit logs.
- **Expiry job** — The backend marks expired deposits at startup and periodically while the API process is running.

The frontend and API are deployed separately. The frontend calls the API under `/api`; the backend health endpoint is `/api/health`.

## Project structure

```text
online-blood-bank/
├── backend/
│   ├── prisma/                 # Prisma schema and demo seed
│   ├── src/
│   │   ├── config/             # Database client
│   │   ├── controllers/        # Auth, deposits, bookings, emergencies
│   │   ├── jobs/               # Deposit expiry job
│   │   ├── middleware/         # Authentication and error handling
│   │   └── routes/             # REST API routes
│   ├── test/                   # Node.js unit tests
│   ├── app.js                  # Express app and health endpoint
│   └── server.js               # API startup
└── frontend/
    ├── src/
    │   ├── api/                # Shared API client
    │   ├── components/         # Community portal and reusable UI
    │   ├── context/            # Authentication state
    │   ├── pages/              # Donor, inventory, and sign-in views
    │   └── utils/              # Display formatting helpers
    ├── public/                 # Static assets
    └── vercel.json             # SPA route fallback
```

## Application workflow

### Donor and inventory workflow

1. A donor registers and maintains their private profile. Donation dates are recorded by staff, not self-reported during registration.
2. Staff record a deposit only when blood has actually been collected; the bag entry is added to inventory with storage and expiry details.
3. Inventory totals use deposit records, not donor profiles. The expiry job updates deposits that have passed their expiry date.
4. Donors can review their linked donation history. Donation dates are recorded by staff, and the 90-day cooldown is enforced when a new donation is recorded.

### Booking and emergency workflow

1. A patient or representative submits a booking or posts an urgent request.
2. Staff review bookings and update their status, or close an emergency request when it has been resolved.
3. Signed-in donors with a compatible blood group can pledge to an open emergency request. Public listings do not include patient or donor contact details.
4. Users can look up booking status by private reference. Any urgent need should still be confirmed directly with a blood bank or hospital.

## API overview

All routes are mounted under `/api`. Endpoints that change or expose operational records require a bearer token with the relevant role.

| Area | Routes | Access |
| --- | --- | --- |
| Health | `GET /health` | Public; reports 503 when PostgreSQL is unavailable |
| Authentication | `POST /auth/register`, `POST /auth/login`, `GET/PATCH/DELETE /auth/me` | Public registration/login; donor token for `/auth/me` |
| Donors | `GET /donors`, `PATCH /donors/:id`, `PATCH /donors/:id/phone-verification`, `GET /donor/donations` | Donor directory requires staff/admin; phone verification is admin-only; donor history is owner-only |
| Deposits | `GET /deposits/summary`, `GET/POST /deposits`, `GET /deposits/export/csv`, `GET /audit-logs` | Summary public; other routes require staff/admin |
| Bookings | `POST /bookings`, `GET /bookings/lookup`, `GET /bookings`, `PATCH /bookings/:id/status` | Create and reference-only status lookup public; management requires staff/admin |
| Emergencies | `GET/POST /emergencies`, `POST /emergencies/:id/respond`, `PATCH /emergencies/:id/close` | Public listings omit patient and donor contacts; pledges require a donor token; close requires staff/admin |

`GET /health` is the relative path after the `/api` prefix (full URL: `/api/health`). See [bloodBankRoutes.js](./online-blood-bank/backend/src/routes/bloodBankRoutes.js) for the complete route definitions.

## Getting started

### Requirements

- Node.js 22.12 or newer
- PostgreSQL

### 1. Configure the API

```bash
cd online-blood-bank/backend
cp .env.example .env
```

Edit `backend/.env` and set:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long, random secret used to sign login tokens |
| `STAFF_REGISTRATION_CODE` | Separate private code for staff registration |
| `PORT` | API port; defaults to `5001` |
| `CORS_ORIGIN` | Comma-separated frontend origins allowed to call the API |

Keep `.env` private and never commit real credentials. Generate separate random values for `JWT_SECRET` and `STAFF_REGISTRATION_CODE`.

Install dependencies, generate the Prisma client, prepare the local database schema, and start the API:

```bash
npm ci
npx prisma generate
npx prisma db push
npm run dev
```

`prisma db push` adds the donor phone-verification field to the existing schema, defaulting existing numbers to unverified. The API listens on port `5001` by default. Its health check is available at `http://localhost:5001/api/health`.

### 2. Start the frontend

In another terminal, install dependencies:

```bash
cd online-blood-bank/frontend
npm ci
```

The default API URL is `http://localhost:5001/api`. To use another API URL, create `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:5001/api
```

Then run:

```bash
npm run dev
```

Open the Vite URL printed in the terminal, usually `http://localhost:5173`.

## Tests and production build

From the backend directory, run the unit tests:

```bash
cd online-blood-bank/backend
npm test
```

From the frontend directory, run lint and create a production build:

```bash
cd online-blood-bank/frontend
npm run lint
npm run build
```

The production frontend files are written to `online-blood-bank/frontend/dist`.

## Background jobs

The API performs an expiry check when it starts and runs the expiry cron job while the Node.js server remains active. Deploy the backend as a long-running Node.js service so the scheduled job continues to run.

## Demo seed data

`npm run seed` inserts sample blood bags and an example urgent request for local demonstration. These are fictional sample records; do not run the seed command against a production database.

## Deployment

The frontend and API are separate services. This repository includes a Render Blueprint at [render.yaml](./render.yaml) for the API and PostgreSQL database, and Vercel routing configuration at [vercel.json](./online-blood-bank/frontend/vercel.json) for React Router paths.

### Frontend service

- Root directory: `online-blood-bank/frontend`
- Build command: `npm ci && npm run build`
- Output directory: `dist`
- Set `VITE_API_URL` to the deployed API base URL ending in `/api`, for example `https://your-api.example.com/api`.

### API service

- Create the Render service from the Blueprint in this repository; it supplies the backend root directory, build/start commands, health check, and generated secrets.
- Root directory: `online-blood-bank/backend`
- Install/build command: `npm ci && npx prisma generate`
- Start command: `npx prisma db push && npm start` (the Blueprint applies the Prisma schema before starting the API).
- Set `DATABASE_URL`, `JWT_SECRET`, `STAFF_REGISTRATION_CODE`, `NODE_ENV=production`, and `CORS_ORIGIN`.
- Set `CORS_ORIGIN` to the exact deployed frontend origin (scheme and hostname, no path). Multiple origins may be comma-separated.
- Run `npx prisma db push` against the production database only after reviewing the schema change and confirming a database backup.
- Configure the service health check as `/api/health`.

The Blueprint uses Render's free plans. Free web services can spin down while idle, and free Postgres databases expire after 30 days; this setup is for a demo, not durable production service. Review [Render's free-instance limits](https://render.com/docs/free) before using it.

Do not use the demo seed in production. Configure production environment variables in the hosting provider's secret settings; do not upload local `.env` files.

## Security and privacy

- Never commit `.env` files, production connection strings, JWT secrets, or staff registration codes. The backend `.env.example` contains placeholders for local setup.
- Before handling real donor or patient information, configure HTTPS, database backups, access controls, retention policies, and the legal/privacy requirements that apply to your organisation.
- Configure and periodically restore-test PostgreSQL backups using the hosting provider or a separately secured backup job; the application does not store backup credentials or create backup files.
- Public donor registration does not add blood units to inventory; staff must record an actual deposit.
- Donor records and donor phone numbers are not public. Only an administrator can mark a phone number verified for authorised staff to view.
- Public booking tracking uses the private booking reference and returns status without patient identity or contact fields.
- Public emergency listings omit patient identity and contact fields; donor pledges use the signed-in donor's profile rather than caller-supplied contact details.
- Booking tracking and emergency-response features do not replace direct confirmation with a blood bank or hospital.
