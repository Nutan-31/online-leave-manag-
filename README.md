# LeaveDesk — frontend for your Leave Management backend

React + Vite (plain JavaScript). Dark, minimal UI. Talks to your Spring Boot API.

## Run it (3 steps)

1. Install **Node.js 18 or newer** from https://nodejs.org (one time).
2. Start your Spring Boot backend as usual (it must be on http://localhost:8080).
3. In this folder:

   ```
   npm install
   npm run dev
   ```

   Open **http://localhost:5500** and sign in with `admin` / `Admin@12345`.

> Keep the port at **5500** — your backend's `CorsConfig` allows that origin.
> Backend on another address? Change `BACKEND` in `vite.config.js`.

## First-time setup (as admin)

The built-in `admin` has no employee record, so it can manage everything but cannot apply for leave itself. Suggested order:

1. **Departments** → create one.
2. **Employees** → create people, then **Set manager** for reporting lines.
3. **Leave types** → e.g. General Paid Leave (paid), Unpaid Leave.
4. **Accounts** → create a login per person (EMPLOYEE / MANAGER; an ADMIN linked to an employee can also approve for people without a manager).
5. **Policies & balances** → **Assign policy** to give each person their days.

Then sign in as an employee, apply for leave, and approve it as their manager.

## What each role sees

| Role | Pages |
|---|---|
| Employee | Dashboard, My leave (apply / cancel / request cancellation), Balances + ledger |
| Manager | the above + Approvals inbox, My team |
| Admin | everything + All requests, Employees, Departments, Leave types, Policies & balances (adjust / renew), Accounts |

## Project layout

```
src/api.js          all calls to the backend + token handling
src/auth.jsx        login state
src/components/     layout, tables, modals, shared UI
src/pages/          one file per screen
src/styles.css      the whole theme (colours are variables at the top)
```

## Production build

`npm run build` creates `dist/`. Host it anywhere and set `VITE_API_URL=https://your-backend` before building.
(To serve it from Spring Boot's `static` folder, also add `"/assets/**"` to the `permitAll()` list in `SecurityConfig`.)
