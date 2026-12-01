# EstateHub — Real Estate CRM

A complete, database-driven CRM for property teams. The frontend is a hand-built React/Vite application (React Router, Axios, Lucide icons, custom CSS only). The backend is a Spring Boot REST API secured with JWT and role-based access control. All data lives in MySQL/MariaDB via XAMPP — there is no mock data layer.

![Stack](https://img.shields.io/badge/React-18-61DAFB) ![Stack](https://img.shields.io/badge/Spring%20Boot-3.5-6DB33F) ![Stack](https://img.shields.io/badge/MySQL-XAMPP-4479A1) ![Stack](https://img.shields.io/badge/auth-JWT%20%2B%20BCrypt-2563EB)

---

## 1. What is included

| Area | Features |
| --- | --- |
| **Authentication** | Login, logout, password change, forgot/reset flow, JWT (HS512), BCrypt passwords, protected routes, session restore |
| **Roles** | `SUPER_ADMIN`, `ADMIN`, `SALES_AGENT`; enforced both in React routes/components and with Spring `@PreAuthorize` |
| **Dashboard** | Live KPI cards, revenue/conversion charts, pipeline, upcoming follow-ups, recent activity |
| **Properties** | Grid + table views, search/filter/sort/pagination, create/edit/delete, status changes, multi-image upload, primary image, gallery |
| **Leads** | Search/filter, create/edit/delete, status history, assignment, notes, follow-ups, convert to customer |
| **Customers** | Directory, profiles, linked visits/deals/follow-ups, status changes, conversion from leads |
| **Employees** | Team directory, create/edit/status/delete, agent performance report |
| **Follow-ups & Tasks** | Lists, filters, due/overdue states, status transitions, calendar view |
| **Site visits** | Scheduling, feedback/rating, status updates, date filters |
| **Deals** | Pipeline, status transitions, payment transactions, collected/remaining amounts, deal detail |
| **Reports** | 8 reports, date presets/custom ranges, summary cards, custom SVG charts, CSV export, print stylesheet |
| **Notifications** | Bell panel plus full inbox, unread count, mark read/all, deep links to records |
| **Settings** | Company profile, operational rules, permission matrix, audit log, health panel (super admin) |
| **Profile** | Edit name/phone/avatar URL, change password, role/session summary |
| **Tooling** | Complete SQL schema + seed, REST docs, Postman collection, one-click start scripts, Maven wrapper |

No Tailwind, Bootstrap, Material UI, chart library, or template was used. Charts are inline SVG components; styling is a single custom design system in `frontend/src/styles/global.css`.

---

## 2. Prerequisites

- **XAMPP** with MySQL/MariaDB running on port `3306` (root user, empty password by default)
- **JDK 21+** (the project targets Java 21; it has also been verified on Java 26)
- **Node.js 18+** and npm (verified on Node 24)
- Maven is optional — the included `mvnw` wrapper downloads the pinned Maven 3.9.16 automatically

Optional: phpMyAdmin at `http://localhost/phpmyadmin` to inspect the `real_estate_crm` database.

---

## 3. Quick start

### 3.1 Database

Import `database/real_estate_crm.sql`. In phpMyAdmin: **Import → choose file → Go**.

Or from a terminal:

```bat
"C:\xampp\mysql\bin\mysql.exe" -u root < "database\real_estate_crm.sql"
```

The script creates `real_estate_crm`, all 16 tables, and realistic seed data: 5 users, 6 employees, 24 properties, 30 leads, 15 customers, 18 follow-ups, 12 tasks, 14 site visits, 11 deals, transactions, notifications, settings, and activity logs.

> Re-importing the script **drops and recreates** the CRM tables. Export your data first if you have made changes.

### 3.2 Backend (port 8080)

```bat
cd backend
mvnw.cmd -q -DskipTests package
java -jar target\real-estate-crm.jar
```

Or simply run `scripts/start-backend.bat` from the project root.

The API is available at `http://localhost:8080/api`. Swagger UI: `http://localhost:8080/swagger-ui.html`. OpenAPI JSON: `http://localhost:8080/v3/api-docs`.

### 3.3 Frontend (port 5173)

```bat
cd frontend
npm install
npm run dev
```

Or run `scripts/start-frontend.bat`. Open **http://localhost:5173**.

The Vite dev server proxies `/api` and `/uploads` to `http://localhost:8080`, so the browser never needs CORS for normal use. CORS is also configured broadly for local development (`http://localhost:*`, `http://127.0.0.1:*`).

### 3.4 Start both

Run `scripts/start-all.bat`. It opens two windows: the API and the web app. Wait for the line `Started RealEstateCrmApplication` before signing in.

---

## 4. Demo accounts

| Role | Email | Password | Access |
| --- | --- | --- | --- |
| Super admin | `superadmin@estatehub.com` | `Admin@123` | Everything, including settings, deletes, employees and reports |
| Admin | `admin@estatehub.com` | `Admin@123` | Properties, leads, customers, team, pipeline, reports, activity log |
| Sales agent | `rahul@estatehub.com` | `Agent@123` | Own/assigned records plus unassigned leads; no reports, employees or settings |
| Sales agent | `priya@estatehub.com` | `Agent@123` | Same as above |
| Sales agent | `arjun@estatehub.com` | `Agent@123` | Same as above |

The login screen has one-click credential buttons for these accounts.

---

## 5. Configuration

`backend/src/main/resources/application.properties` contains the defaults:

| Property | Default | Purpose |
| --- | --- | --- |
| `spring.datasource.url` | `jdbc:mysql://localhost:3306/real_estate_crm` | MySQL connection |
| `spring.datasource.username` / `password` | `root` / empty | XAMPP defaults |
| `app.jwt.secret` | development secret, override with `JWT_SECRET` | JWT signing key |
| `app.jwt.expiration-ms` | `86400000` | 24-hour token lifetime |
| `app.cors.allowed-origins` | `http://localhost:*`, `http://127.0.0.1:*` | Local dev origins |
| `app.upload-dir` | `uploads` | Property image storage, relative to the backend working directory |
| `spring.servlet.multipart.max-file-size` | `5MB` | Per-image limit |
| `spring.servlet.multipart.max-request-size` | `25MB` | Total upload limit |
| `app.reset-token-expose` | `true` | Returns reset token in the API response for local development; set to `false` in production with email delivery |
| `app.reset-token-ttl-minutes` | `30` | Password reset token validity |

Environment overrides use standard Spring placeholders, e.g.:

```bat
set JWT_SECRET=replace-with-a-long-random-secret
java -jar target\real-estate-crm.jar --spring.datasource.password=your-password
```

Seeded property photos are included in `backend/uploads/properties/property-1.jpg` … `property-12.jpg` and are served at `/uploads/properties/...`.

---

## 6. Project structure

```text
Real Estate CRM/
├── backend/
│   ├── .mvn/wrapper/
│   ├── mvnw, mvnw.cmd
│   ├── pom.xml
│   ├── uploads/properties/
│   └── src/main/java/com/estatehub/crm/
│       ├── common/            ApiResponse, PageResponse, DomainConstants
│       ├── config/            SecurityConfig, WebConfig, OpenApiConfig
│       ├── controller/        Auth, Meta, Settings, Property, Lead, Customer,
│       │                      Employee, FollowUp, Task, SiteVisit, Deal,
│       │                      Dashboard, Report, Notification, Activity
│       ├── dto/               Request/response records grouped by module
│       ├── entity/            JPA entities for every table
│       ├── exception/         Custom exceptions + global handler
│       ├── mapper/            Entity → DTO mappers
│       ├── repository/        Spring Data JPA repositories
│       ├── security/          JWT filter/service, current-user resolution
│       ├── service/           Domain services + dashboard/report services
│       └── EstateHubCrmApplication.java
├── database/
│   └── real_estate_crm.sql    Schema, indexes, constraints, seed data
├── docs/
│   └── API.md                 Endpoint reference
├── frontend/
│   ├── public/favicon.svg
│   ├── src/api/               Axios client + one module per resource
│   ├── src/components/        Layout, route guard, UI kit, SVG charts
│   ├── src/context/           AuthContext, ToastContext
│   ├── src/hooks/             useQuery, useDebounced, useSubmit
│   ├── src/pages/             All screens listed in section 1
│   ├── src/styles/global.css  Complete custom design system + print styles
│   ├── index.html, vite.config.js, package.json
├── postman/
│   └── EstateHub-CRM.postman_collection.json
├── scripts/
│   ├── start-backend.bat
│   ├── start-frontend.bat
│   ├── start-all.bat
│   └── stop-services.bat
└── README.md
```

---

## 7. API overview

- Base URL: `http://localhost:8080/api`
- All responses use `{ "success", "message", "data", "errors", "timestamp" }`
- Paginated `data` objects use `{ "content", "page", "size", "totalElements", "totalPages", "first", "last" }` with **zero-based** pages
- Protected endpoints require `Authorization: Bearer <token>`
- Validation errors are returned as a field-name → message map in `errors` with HTTP 400
- Full endpoint reference: [`docs/API.md`](docs/API.md)
- Importable collection: [`postman/EstateHub-CRM.postman_collection.json`](postman/EstateHub-CRM.postman_collection.json)
- Interactive Swagger UI: `http://localhost:8080/swagger-ui.html`

Example:

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@estatehub.com","password":"Admin@123"}'
```

---

## 8. Role enforcement

The same rules apply to the UI and the API; hiding a button is never the only protection.

| Module | Super admin | Admin | Sales agent |
| --- | --- | --- | --- |
| Dashboard | Full | Full | Scoped to own records |
| Properties | Create/edit/delete/status/images | Create/edit/delete/status/images | View only |
| Leads | Full + assign/convert/delete | Full + assign/convert/delete | Create/edit own, view unassigned, notes/status |
| Customers | Full | Full | View assigned |
| Employees | Full incl. delete | Create/edit/view, no delete | No access |
| Follow-ups / tasks | Full | Full | Assigned items only |
| Site visits | Full | Full | Own visits |
| Deals | Full | Full | View + stage updates; no create/edit/delete/payments |
| Reports | All 8 | All 8 | No access |
| Settings / activity log | Full | Settings read / activity read | No access |

Agent scoping is resolved server-side from the logged-in user's linked `employees` record (`CurrentUserService.getCurrentEmployeeId()`).

---

## 9. Reports

`GET /api/reports` lists the catalogue. Each report accepts `from` and `to` query parameters (`YYYY-MM-DD`) and returns `{ report, title, from, to, summary, rows, series, breakdown }`.

Available reports: `properties`, `leads`, `sales`, `agents`, `customers`, `site-visits`, `follow-ups`, `tasks`.

The Reports screen defaults to the last 30 days, offers 7/30/90-day and current-month presets, renders summary cards and custom SVG charts, exports the visible columns as UTF-8 CSV, and includes a print stylesheet that hides navigation and controls.

---

## 10. Verification checklist

After setup, confirm:

1. Sign in as each demo role; verify the sidebar changes.
2. Agent opening `/reports`, `/employees` or `/settings` directly gets a 403-style screen; the API also returns HTTP 403.
3. Create → edit → change status → delete a property; upload an image and set it as primary.
4. Create a lead, assign it, add a note/status change, convert it to a customer.
5. Schedule a site visit, add a follow-up and a task, complete them.
6. Create a deal, record a payment, move it to `CLOSED_WON`; check dashboard revenue and the sales report.
7. Open notifications, mark one/all as read.
8. Change your profile and password; sign out and sign back in with the new password.
9. Export a CSV and preview/print a report.
10. Resize the browser from 320px to 1920px; there should be no horizontal page scroll.

---

## 11. Troubleshooting

| Symptom | Fix |
| --- | --- |
| API returns 500 on startup | Confirm XAMPP MySQL is running and the `real_estate_crm` database was imported. |
| Login works in curl but not in browser | Ensure the frontend runs through Vite (port 5173) so the `/api` proxy is active; do not open `dist/index.html` directly. |
| `Invalid CORS request` | Restart the backend after pulling this version; allowed origins use `http://localhost:*` patterns. |
| Images do not load | Run the backend from the `backend/` directory so `app.upload-dir=uploads` resolves to `backend/uploads`. |
| `npm run build` fails with a Rollup native-module error | This environment blocks the native Rollup binary. `package.json` pins `rollup` to `@rollup/wasm-node`, so rebuild after `npm install` picks up that override. |
| Port already in use | Change `server.port` in `application.properties` and the Vite proxy target together, or stop the existing process with `scripts/stop-services.bat`. |
| Forgotten password in local demo | Re-import the SQL script to restore the seeded BCrypt hashes. |

---

## 12. Notes for production

- Replace the development JWT secret via `JWT_SECRET` and disable `app.reset-token-expose`.
- Add rate limiting and email delivery before exposing the forgot-password endpoint publicly.
- Restrict `app.cors.allowed-origins` to the deployed frontend origin.
- Put the API behind HTTPS and serve uploads from a hardened path or object storage.
- Review the seeded accounts and change all passwords before any non-local deployment.

EstateHub CRM is delivered as a self-contained project for demonstration and further development.
