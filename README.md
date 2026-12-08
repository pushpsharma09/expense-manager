# Expense Manager (MERN)

A straightforward full-stack expense manager built with React, Express, MongoDB and Mongoose.

## Included
- Register, login and logout with JWT; passwords hashed with bcrypt
- User-owned transactions with create, edit, delete, search, filters and server pagination
- Dashboard totals, recent transactions and monthly income/expense chart
- Accounts, monthly budgets, category budgets, savings goals and recurring transaction definitions
- Analytics summaries and category breakdowns calculated from stored transactions
- CSV export using the active transaction filters
- Request validation, rate limiting on authentication, Helmet, CORS allow-list and centralized errors

## Requirements
- Node.js 20+
- MongoDB Atlas database (or local MongoDB)

## Setup

### Backend
```bash
cd backend
cp .env.example .env
# Edit .env and set MONGODB_URI, JWT_SECRET and CLIENT_ORIGIN
npm install
npm run dev
```
The API runs on `http://localhost:5000`.

### Frontend
In another terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open the Vite URL, normally `http://localhost:5173`.

## Environment variables

Backend `.env`:
- `PORT`: API port (default 5000)
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: long random secret
- `JWT_EXPIRES_IN`: token lifetime (default `1d`)
- `CLIENT_ORIGIN`: allowed frontend origin (for local development use `http://localhost:5173`)

Frontend `.env`:
- `VITE_API_URL`: API base URL, e.g. `http://localhost:5000/api`

Never commit `.env` files or real secrets.

## API endpoints

All endpoints except register/login require `Authorization: Bearer <token>`.

| Method | Path | Purpose | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Create account | No |
| POST | `/api/auth/login` | Login | No |
| GET | `/api/auth/me` | Current user | Yes |
| GET/POST | `/api/transactions` | List (paginated/filterable) / create | Yes |
| GET/PUT/DELETE | `/api/transactions/:id` | Read/update/delete own transaction | Yes |
| GET | `/api/dashboard` | Dashboard totals and recent transactions | Yes |
| GET | `/api/analytics?range=week\\|month\\|3months\\|year` | Analytics summary | Yes |
| GET/POST | `/api/accounts` | List/create accounts | Yes |
| PUT/DELETE | `/api/accounts/:id` | Update/delete account | Yes |
| GET/POST | `/api/budgets` | List/create budgets | Yes |
| DELETE | `/api/budgets/:id` | Delete budget | Yes |
| GET/POST | `/api/goals` | List/create savings goals | Yes |
| PUT/DELETE | `/api/goals/:id` | Update/delete savings goal | Yes |
| GET/POST | `/api/recurring` | List/create recurring definitions | Yes |
| DELETE | `/api/recurring/:id` | Delete recurring definition | Yes |
| GET | `/api/transactions/export/csv` | Export filtered transactions | Yes |

## Notes and known limitations
- Recurring definitions are processed when the authenticated API is accessed; due occurrences are generated once and the next date is advanced. For production, use a dedicated scheduler/worker and add monitoring.
- Attachments are represented in the transaction schema as an optional URL. A production file-storage provider (such as S3/Cloudinary) must be configured before accepting uploads.
- Account balances are calculated from the user's transactions, not maintained as a separate mutable balance.
- Credit-card liability semantics are simplified; transactions are treated as income or expense consistently across accounts.
- This source is a clean starting implementation. Run the required automated backend and frontend test suites before submission and deploy against your own MongoDB Atlas database.
