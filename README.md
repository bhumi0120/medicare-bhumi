# MediCare

MediCare is a hospital-management demo with patient, doctor, pharmacist, and admin portals. The frontend is a React/Vite app; the API is an Express server backed by MySQL.

## Requirements

- Node.js and npm
- MySQL

## Database setup

Run `database/schema.sql` and then `database/seed.sql` in MySQL Workbench or the MySQL command-line client. The schema script starts with `DROP DATABASE IF EXISTS medicare`; running it again deletes the existing MediCare database and its data.

The seed script creates six doctors, demo patient accounts, medicines, appointments, prescriptions, and lab tests.

## Start the backend

1. In `backend`, install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set your MySQL password and a private `JWT_SECRET`.
3. Run `node server.js`.

The API listens on `http://localhost:5000`. Its health endpoint is `http://localhost:5000/api/health`.

## Start the frontend

1. In `frontend`, install dependencies with `npm install`.
2. Run `npm run dev` and open the URL printed by Vite.

The frontend calls the API at `http://localhost:5000/api`.

## Checks

Run `npm run lint` and `npm run build` from `frontend`. The backend currently has no automated test suite.

## Demo sign-in

- Patient: `priya@medicare.in` / `patient123`
- Doctor: `dr.rao@medicare.in` / `doctor123`
- Pharmacist: `pharma@medicare.in` / `pharma123`
- Admin: `admin@medicare.in` / `admin123`