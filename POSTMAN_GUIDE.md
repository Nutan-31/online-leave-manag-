# Postman guide – full walkthrough (with login)

Base URL: `http://localhost:8080` · bodies: **Body → raw → JSON**.

Start from an empty database so the IDs match:
```sql
DROP DATABASE leave_db;  CREATE DATABASE leave_db;
```
On first start the backend creates the admin `admin` / `Admin@12345` (account id 1, no employee record).

Leave dates are in the future (today = 22 Nov 2026). Public holidays: 25 Dec 2026, 1 Jan 2027, 26 Jan 2027.

---
## 0. Login and how to send the token

`POST http://localhost:8080/api/auth/login`
```json
{ "username": "admin", "password": "Admin@12345" }
```
✅ 200 → `{ "token": "eyJ...", "tokenType": "Bearer", "expiresInSeconds": 3600, "role": "ADMIN", ... }`

**Easiest Postman setup**
1. In the login request open the **Scripts → Post-response** (older Postman: **Tests**) tab and paste:
   ```js
   pm.collectionVariables.set("token", pm.response.json().token);
   ```
2. On the **collection** (or each request) open **Authorization → Bearer Token** and enter `{{token}}`.
3. Whenever you log in as another user, run that login request again – the token variable is replaced.

(Manual alternative: header `Authorization: Bearer eyJ...` on every request.)

Checks
* `GET http://localhost:8080/api/auth/me` → who you are
* any `/api/...` call without a token → ❌ **401**
* wrong password → ❌ **401** "Invalid username or password"

---
## 1. As ADMIN: departments, employees, managers (Step 1)

`POST http://localhost:8080/api/departments`
```json
{ "departmentName": "Information Technology" }
```
```json
{ "departmentName": "Human Resources" }
```

`POST http://localhost:8080/api/employees?departmentId=1`
```json
{ "name": "Priya", "email": "priya@company.com", "designation": "Engineering Manager", "dateOfJoining": "2024-01-10" }
```
```json
{ "name": "Rahul", "email": "rahul@company.com", "designation": "Software Developer", "dateOfJoining": "2026-11-22" }
```
```json
{ "name": "Anita", "email": "anita@company.com", "designation": "Senior Developer", "dateOfJoining": "2024-03-01" }
```
```json
{ "name": "Admin User", "email": "admin@company.com", "designation": "HR Admin", "dateOfJoining": "2023-05-01" }
```
→ employee ids 1 Priya, 2 Rahul, 3 Anita, 4 Admin User.

Reporting managers: `PUT /api/employees/2/manager/1` and `PUT /api/employees/3/manager/1` (no body).  
`GET /api/employees/manager/1` → Rahul and Anita.

**Department manager:** `PUT http://localhost:8080/api/departments/1/manager/3` → Anita is department manager (Rahul's *reporting* manager is still Priya).

Negative tests
* `PUT /api/departments/2/manager/3` → ❌ 400 (wrong department)
* `PUT /api/departments/1/manager/99` → ❌ 404 · `PUT /api/departments/99/manager/3` → ❌ 404

---
## 2. As ADMIN: accounts
`POST http://localhost:8080/api/accounts`
```json
{ "employeeId": 4, "username": "admin.user", "password": "Admin@12345", "role": "ADMIN" }
```
```json
{ "employeeId": 1, "username": "priya", "password": "Manager@123", "role": "MANAGER" }
```
```json
{ "employeeId": 2, "username": "rahul", "password": "Employee@123", "role": "EMPLOYEE" }
```
```json
{ "employeeId": 3, "username": "anita", "password": "Manager@123", "role": "MANAGER" }
```
→ account ids 2 admin.user, 3 priya, 4 rahul, 5 anita. (Responses never contain the password.)

Negative: duplicate username → 409 · second account for employee 2 → 409 · MANAGER/EMPLOYEE without `employeeId` → 400 · short password → 400 with `fieldErrors`.

---
## 3. As ADMIN: leave types and balances
`POST http://localhost:8080/api/leave-types`
```json
{ "leaveTypeName": "General Paid Leave", "isPaid": true }
```
```json
{ "leaveTypeName": "Sick Leave", "isPaid": true }
```
```json
{ "leaveTypeName": "Unpaid Leave", "isPaid": false }
```
```json
{ "leaveTypeName": "Maternity Leave", "isPaid": true }
```
→ ids 1 General, 2 Sick, 3 Unpaid, 4 Maternity.

`POST http://localhost:8080/api/employee-leaves` – Rahul, defaults (15 days, id 1):
```json
{ "employeeId": 2, "leaveTypeId": 1 }
```
Priya, custom policy (id 2):
```json
{ "employeeId": 1, "leaveTypeId": 1, "allocatedDays": 15, "renewalFrequency": "ANNUAL",
  "carryForwardAllowed": true, "carryForwardLimit": 5, "maximumBalance": 18, "excessLeaveAction": "ENCASH" }
```
Negative: same pair again → 409 · unpaid type `{ "employeeId": 2, "leaveTypeId": 3 }` → 400.

---
## 4. Leave flow – log in as each person
(Use the login request with the matching username, then continue.)

### 4.1 As **rahul** (`Employee@123`) – apply
`POST http://localhost:8080/api/leave-requests`
```json
{ "employeeId": 2, "leaveTypeId": 1, "startDate": "2026-11-30", "endDate": "2026-12-02", "reason": "Family function" }
```
✅ `PENDING`, `totalDays: 3.0`, `reportingManagerId: 1`.

* Weekend skipping: `2026-12-04` → `2026-12-07` = **2.0** days. Cancel it with `PUT /api/leave-requests/{id}/cancel`.
* Only weekend (`2026-12-05`–`2026-12-06`) → 400.
* Overlap `2026-12-01` → 409 · start after end → 400 · 25 days `2026-12-07`–`2026-12-31` (18 working days) → 409 insufficient balance.
* Half day: `{ "employeeId": 2, "leaveTypeId": 1, "startDate": "2026-12-09", "endDate": "2026-12-09", "totalDays": 0.5 }` → `0.5`; `0.3` → 400.
* **Apply for someone else:** `{ "employeeId": 3, ... }` → ❌ **403** (you can only apply for yourself).

Role checks as rahul:
* `GET /api/accounts` → ❌ 403 · `POST /api/departments` → ❌ 403 · `GET /api/leave-requests` (all) → ❌ 403
* `PUT /api/leave-requests/1/approve` → ❌ 403 (EMPLOYEE role cannot approve)
* `GET /api/employee-leaves/2` (Priya's balance) → ❌ 403 · `GET /api/employee-leaves/1` (own) → ✅

### 4.2 As **anita** (department manager) – NOT the approver
`PUT http://localhost:8080/api/leave-requests/1/approve` → ❌ **403** "Only the reporting manager (employee id 1) can decide this request".

### 4.3 As **priya** (reporting manager)
* `GET http://localhost:8080/api/leave-requests/manager/1/pending` → Rahul's request
* `GET http://localhost:8080/api/leave-requests/manager/3/pending` → ❌ 403 (not your inbox)
* `PUT http://localhost:8080/api/leave-requests/1/approve` → ✅ `APPROVED`
* approve again → 409
* Reject another pending one: `PUT /api/leave-requests/{id}/reject` → `REJECTED`
* `GET /api/employee-leaves/1` (a direct report's balance) → ✅ `leaveBalance: 12.0, daysUsed: 3.0`

### 4.4 As **rahul** – check the ledger
`GET http://localhost:8080/api/employee-leaves/1/transactions` → CREDIT +15 (15.0), **DEBIT −3.0** (12.0, `requestId: 1`).

### 4.5 Cancel an APPROVED leave
1. **rahul:** `PUT /api/leave-requests/1/request-cancellation` → `CANCELLATION_PENDING`
2. **priya:** `GET /api/leave-requests/manager/1/pending` → appears there
3. **priya:** `PUT /api/leave-requests/1/approve-cancellation` → `CANCELLED`
4. **rahul:** `GET /api/employee-leaves/1` → `leaveBalance: 15.0, daysUsed: 0.0`; ledger has **RESTORATION +3.0**
(`reject-cancellation` instead of step 3 → back to `APPROVED`.) `PUT …/cancel` on an APPROVED request → 409.

### 4.6 Unpaid leave (no balance, no ledger row)
rahul applies `{ "employeeId": 2, "leaveTypeId": 3, "startDate": "2026-12-14", "endDate": "2026-12-15" }`, priya approves → `APPROVED`, no new transaction.

### 4.7 Employee without a reporting manager
**priya** applies `{ "employeeId": 1, "leaveTypeId": 3, "startDate": "2026-12-16", "endDate": "2026-12-16" }`.
* **anita** approves → ❌ 403 (not an admin)
* **admin.user** (ADMIN with an employee record) approves → ✅
* the first `admin` account (no employee record) approves → ❌ 403 "not linked to an employee record"

### 4.8 Deactivated account (as ADMIN)
`PUT /api/accounts/4/deactivate`
* rahul's **old token** → ❌ 401 immediately ("account is inactive")
* rahul logs in again → ❌ 403 "This account is inactive"
* `PUT /api/accounts/4/activate` → works again.

---
## 5. As ADMIN: adjustment, policy, renewal
`POST http://localhost:8080/api/employee-leaves/1/adjust` → `{ "days": 2 }` → +2 and an **ADJUSTMENT** row; `{ "days": -100 }` → 409; `{ "days": 0 }` → 400.

`PUT http://localhost:8080/api/employee-leaves/1/policy`
```json
{ "allocatedDays": 15, "renewalFrequency": "ANNUAL", "carryForwardAllowed": true,
  "carryForwardLimit": 5, "maximumBalance": 20, "excessLeaveAction": "EXPIRE" }
```

**Renewal demo on Priya's record (id 2: balance 15, carry limit 5, maximum 18, ENCASH):**  
`POST http://localhost:8080/api/employee-leaves/2/renew` → final `leaveBalance: 18.0`, `daysUsed: 0.0`. Ledger (`GET /api/employee-leaves/2/transactions`):

| # | type | days | balanceAfter |
|---|---|---|---|
| 1 | CREDIT | +15 | 15 |
| 2 | ENCASHMENT | −10 | 5 |
| 3 | CARRY_FORWARD | 5 | 5 (marker) |
| 4 | CREDIT | +15 | 20 |
| 5 | ENCASHMENT | −2 | 18 |

---
## 6. Error format and status codes
```json
{ "timestamp": "...", "status": 404, "error": "Not Found", "message": "Employee not found with id 99", "fieldErrors": {} }
```
| Status | Meaning |
|---|---|
| 400 | invalid input / business rule |
| 401 | no / invalid / expired token, wrong password, deactivated account |
| 403 | logged in, but your role or identity is not allowed |
| 404 | id not found |
| 409 | duplicate, overlapping leave, insufficient balance, wrong status |
