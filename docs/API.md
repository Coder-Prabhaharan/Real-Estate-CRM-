# EstateHub CRM REST API Reference

Base URL: `http://localhost:8080/api`  
Interactive docs: `http://localhost:8080/swagger-ui.html`  
OpenAPI JSON: `http://localhost:8080/v3/api-docs`

## Conventions

### Response envelope

Every response (success or error) uses the same shape:

```json
{
  "success": true,
  "message": "Leads fetched successfully",
  "data": [ ... ],
  "errors": null,
  "timestamp": "2026-12-01T09:00:00.123Z"
}
```

Paginated endpoints return this in `data`:

```json
{
  "content": [ ... ],
  "page": 0,
  "size": 10,
  "totalElements": 30,
  "totalPages": 3,
  "first": true,
  "last": false
}
```

`page` is zero-based. Errors use HTTP status codes and put field validation messages in `errors`:

```json
{
  "success": false,
  "message": "Validation failed",
  "data": null,
  "errors": { "phone": "Enter a valid phone number" },
  "timestamp": "2026-12-01T09:00:00.123Z"
}
```

### Authentication

Sign in and send the returned token on every protected request:

```http
Authorization: Bearer <token>
```

Tokens are valid for 24 hours by default. A 401 response means the token is missing, invalid or expired; a 403 means the role is not allowed for that operation.

### Roles

| Short name | Value |
| --- | --- |
| Super admin | `SUPER_ADMIN` |
| Admin | `ADMIN` |
| Sales agent | `SALES_AGENT` |

Role abbreviations in tables: **SA** = super admin, **A** = admin, **AG** = agent. `AG*` means “records assigned to the agent's employee profile, plus unassigned leads where noted”.

### Enumerations

| Field | Allowed values |
| --- | --- |
| `role` | `SUPER_ADMIN`, `ADMIN`, `SALES_AGENT` |
| property `status` | `AVAILABLE`, `RESERVED`, `SOLD`, `RENTED`, `INACTIVE` |
| property `propertyType` | `APARTMENT`, `INDEPENDENT_HOUSE`, `VILLA`, `RESIDENTIAL_LAND`, `COMMERCIAL`, `OFFICE_SPACE`, `SHOP`, `AGRICULTURAL_LAND` |
| property `listingType` | `SALE`, `RENT` |
| lead `status` | `NEW`, `CONTACTED`, `INTERESTED`, `SITE_VISIT_SCHEDULED`, `NEGOTIATION`, `CONVERTED`, `LOST` |
| lead `source` | `WEBSITE`, `FACEBOOK`, `INSTAGRAM`, `GOOGLE_ADS`, `REFERRAL`, `WALK_IN`, `PHONE_CALL`, `OTHER` |
| `priority` | `HIGH`, `MEDIUM`, `LOW` |
| customer `type` | `BUYER`, `SELLER`, `TENANT`, `LANDLORD` |
| customer `status` | `ACTIVE`, `INACTIVE`, `CONVERTED` |
| employee `status` | `ACTIVE`, `INACTIVE` |
| visit `status` | `SCHEDULED`, `COMPLETED`, `CANCELLED`, `RESCHEDULED` |
| follow-up / task `status` | `PENDING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED` |
| follow-up `type` | `CALL`, `MEETING`, `SITE_VISIT`, `EMAIL`, `WHATSAPP` |
| deal `status` | `NEW`, `NEGOTIATION`, `AGREEMENT`, `CLOSED_WON`, `CLOSED_LOST` |
| transaction `type` | `ADVANCE`, `INSTALLMENT`, `FINAL`, `REFUND` |
| payment `mode` | `CASH`, `CHEQUE`, `BANK_TRANSFER`, `UPI`, `CARD`, `OTHER` |

Dates use `YYYY-MM-DD`. Date-times use ISO-8601, e.g. `2026-12-05T10:30:00`. Monetary values are JSON numbers.

---

## Authentication — `/api/auth`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/auth/login` | Public | Sign in, returns JWT + user profile |
| POST | `/auth/register` | Public | Create a sales-agent account/profile |
| POST | `/auth/forgot-password` | Public | Issue a reset token (exposed locally for development) |
| POST | `/auth/reset-password` | Public | Set a new password using a reset token |
| POST | `/auth/logout` | Token | Clear server-side session state; client should discard token |
| GET | `/auth/me` | Token | Current user profile |
| PUT | `/auth/me` | Token | Update `fullName`, `phone`, `avatar` |
| POST | `/auth/change-password` | Token | Change password after validating the current one |

### Login

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{ "email": "admin@estatehub.com", "password": "Admin@123" }
```

```json
{
  "success": true,
  "message": "Signed in successfully",
  "data": {
    "token": "eyJhbGciOiJIUzUxMiJ9...",
    "tokenType": "Bearer",
    "expiresIn": 86400,
    "user": {
      "id": 2,
      "fullName": "Ananya Menon",
      "email": "admin@estatehub.com",
      "phone": "+91 98400 11002",
      "avatar": null,
      "role": "ADMIN",
      "status": "ACTIVE",
      "employeeCode": null,
      "lastLoginAt": "2026-12-01T15:08:38.4535498"
    }
  }
}
```

### Forgot / reset

```json
{ "email": "admin@estatehub.com" }
```

Response `data`: `{ "message": "...", "resetToken": "...", "expiresAt": "..." }`. Then:

```json
{ "token": "<resetToken>", "newPassword": "NewPassword@123" }
```

### Profile update / password change

```json
{ "fullName": "Ananya Menon", "phone": "+91 98400 11002", "avatar": "https://…" }
```

```json
{ "currentPassword": "Admin@123", "newPassword": "NewPassword@123" }
```

---

## Metadata, dashboard, notifications — `/api`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/meta/options` | Token | Enum labels and agent list for forms |
| GET | `/meta/health` | Token | Service health timestamp |
| GET | `/dashboard/summary` | All roles | KPI summary, chart series, breakdowns, recent activity (agent-scoped) |
| GET | `/notifications` | Token | Page of notifications (`page`, `size`) |
| GET | `/notifications/latest` | Token | Latest 8 notifications |
| GET | `/notifications/unread-count` | Token | `{ "count": n }` |
| PATCH | `/notifications/{id}/read` | Token | Mark one as read |
| PATCH | `/notifications/read-all` | Token | Mark all read, returns remaining count |

Dashboard `data.summary` includes `totalProperties`, `availableProperties`, `soldProperties`, `rentedProperties`, `reservedProperties`, `totalLeads`, `newLeads`, `convertedLeads`, `lostLeads`, `openLeads`, `totalCustomers`, `totalEmployees`, `upcomingFollowUps`, `overdueFollowUps`, `scheduledSiteVisits`, `totalDeals`, `activeDeals`, `closedWonDeals`, `totalSales`, `monthlyRevenue`, `pipelineValue`, `leadConversionRate`.

---

## Properties — `/api/properties`

| Method | Endpoint | SA | A | AG | Description |
| --- | --- | :-: | :-: | :-: | --- |
| GET | `/properties` | ✓ | ✓ | ✓ | Filtered page |
| GET | `/properties/cities` | ✓ | ✓ | ✓ | Distinct cities |
| GET | `/properties/{id}` | ✓ | ✓ | ✓ | Detail with images |
| POST | `/properties` | ✓ | ✓ | — | Create |
| PUT | `/properties/{id}` | ✓ | ✓ | — | Update |
| PATCH | `/properties/{id}/status` | ✓ | ✓ | — | Change status |
| DELETE | `/properties/{id}` | ✓ | — | — | Delete |
| POST | `/properties/{id}/images` | ✓ | ✓ | — | Upload images (`multipart/form-data`, field `files`) |
| PATCH | `/properties/{id}/images/{imageId}/primary` | ✓ | ✓ | — | Set primary image |
| DELETE | `/properties/{id}/images/{imageId}` | ✓ | ✓ | — | Delete image |

List query parameters: `q`, `type`, `listingType`, `status`, `city`, `minPrice`, `maxPrice`, `bedrooms`, `page`, `size`, `sortBy`, `direction`.

Create/update body:

```json
{
  "title": "Lakeview Premium Villa",
  "propertyType": "VILLA",
  "listingType": "SALE",
  "description": "Corner plot with lake view",
  "price": 18500000,
  "negotiablePrice": 18000000,
  "bedrooms": 4,
  "bathrooms": 3,
  "builtUpArea": 3200,
  "landArea": 4800,
  "facingDirection": "SOUTH",
  "propertyAge": 2,
  "furnishingStatus": "SEMI_FURNISHED",
  "address": "12 Lake Road, Neelangarai",
  "city": "Chennai",
  "state": "Tamil Nadu",
  "pincode": "600041",
  "googleMapsLocation": "https://maps.google.com/?q=...",
  "status": "AVAILABLE",
  "imageUrls": []
}
```

Status body: `{ "status": "RESERVED" }`.

Image upload example:

```bash
curl -X POST http://localhost:8080/api/properties/1/images \
  -H "Authorization: Bearer $TOKEN" \
  -F "files=@frontend.jpg" -F "files=@living-room.jpg"
```

Each file is max 5 MB; a request is max 25 MB.

---

## Leads — `/api/leads`

| Method | Endpoint | SA | A | AG | Description |
| --- | --- | :-: | :-: | :-: | --- |
| GET | `/leads` | ✓ | ✓ | ✓* | Filtered page |
| GET | `/leads/{id}` | ✓ | ✓ | ✓* | Lead + history + follow-ups |
| POST | `/leads` | ✓ | ✓ | ✓ | Create |
| PUT | `/leads/{id}` | ✓ | ✓ | ✓* | Update |
| PATCH | `/leads/{id}/status` | ✓ | ✓ | ✓* | Status change + history entry |
| PATCH | `/leads/{id}/assign` | ✓ | ✓ | — | Assign to agent |
| POST | `/leads/{id}/notes` | ✓ | ✓ | ✓* | Append a note to history |
| POST | `/leads/{id}/convert` | ✓ | ✓ | ✓* | Create a customer from the lead |
| DELETE | `/leads/{id}` | ✓ | ✓ | — | Delete |

List query parameters: `q`, `status`, `source`, `priority`, `agentId`, `type`, `from`, `to`, `page`, `size`, `sortBy`, `direction`.

Create/update body:

```json
{
  "customerName": "Shruthi Rao",
  "email": "shruthi@example.com",
  "phone": "+91 98765 43210",
  "alternativePhone": "",
  "interestedPropertyId": 1,
  "propertyType": "APARTMENT",
  "budget": 9500000,
  "preferredLocation": "Anna Nagar",
  "leadSource": "REFERRAL",
  "assignedAgentId": 4,
  "status": "NEW",
  "priority": "HIGH",
  "followUpDate": "2026-12-02",
  "notes": "Looking for a 3BHK before March."
}
```

Other bodies:

```json
{ "status": "CONTACTED", "remarks": "Initial call completed" }
```

```json
{ "agentId": 4, "remarks": "Assign for follow-up" }
```

```json
{ "note": "Interested in the second floor unit." }
```

```json
{ "address": "42 Flower Street", "city": "Chennai", "customerType": "BUYER", "notes": "Converted from lead" }
```

Detail response `data`: `{ "lead": {...}, "history": [...], "followUps": [...] }`. A lead's `hasCustomer` flag becomes `true` after conversion.

---

## Customers — `/api/customers`

| Method | Endpoint | SA | A | AG | Description |
| --- | --- | :-: | :-: | :-: | --- |
| GET | `/customers` | ✓ | ✓ | ✓* | Filtered page |
| GET | `/customers/{id}` | ✓ | ✓ | ✓* | Customer + follow-ups + visits + deals + lead history |
| POST | `/customers` | ✓ | ✓ | ✓ | Create |
| PUT | `/customers/{id}` | ✓ | ✓ | ✓* | Update |
| PATCH | `/customers/{id}/status` | ✓ | ✓ | ✓* | Change status |
| DELETE | `/customers/{id}` | ✓ | ✓ | — | Delete |

List query parameters: `q`, `type`, `status`, `city`, `agentId`, `page`, `size`, `sortBy`, `direction`.

```json
{
  "fullName": "Shruthi Rao",
  "email": "shruthi@example.com",
  "phone": "+91 98765 43210",
  "address": "42 Flower Street",
  "city": "Chennai",
  "customerType": "BUYER",
  "interestedPropertyId": 1,
  "budget": 9500000,
  "assignedAgentId": 4,
  "status": "ACTIVE",
  "notes": "Preferred move-in: March.",
  "leadId": 26
}
```

Status body: `{ "status": "CONVERTED" }`.

---

## Employees — `/api/employees`

| Method | Endpoint | SA | A | AG | Description |
| --- | --- | :-: | :-: | :-: | --- |
| GET | `/employees` | ✓ | ✓ | — | Filtered page |
| GET | `/employees/agents` | ✓ | ✓ | ✓ | Lightweight agent list for selectors |
| GET | `/employees/performance` | ✓ | ✓ | — | Leads/visits/deals/revenue per agent |
| GET | `/employees/{id}` | ✓ | ✓ | — | Detail |
| POST | `/employees` | ✓ | ✓ | — | Create employee + login user |
| PUT | `/employees/{id}` | ✓ | ✓ | — | Update |
| PATCH | `/employees/{id}/status` | ✓ | ✓ | — | Activate/deactivate |
| DELETE | `/employees/{id}` | ✓ | — | — | Delete |

List query parameters: `q`, `status`, `department`, `page`, `size`, `sortBy`, `direction`.

```json
{
  "fullName": "Meera Iyer",
  "email": "meera@estatehub.com",
  "phone": "+91 98400 11009",
  "designation": "Sales Agent",
  "department": "Sales",
  "dateOfBirth": "1995-04-12",
  "dateOfJoining": "2026-01-10",
  "address": "Chennai",
  "salary": 450000,
  "status": "ACTIVE",
  "role": "SALES_AGENT",
  "password": "Agent@123"
}
```

---

## Follow-ups — `/api/follow-ups`

| Method | Endpoint | SA | A | AG | Description |
| --- | --- | :-: | :-: | :-: | --- |
| GET | `/follow-ups` | ✓ | ✓ | ✓* | Filtered page |
| GET | `/follow-ups/calendar` | ✓ | ✓ | ✓* | Date-range agenda |
| GET | `/follow-ups/{id}` | ✓ | ✓ | ✓* | Detail |
| POST | `/follow-ups` | ✓ | ✓ | ✓ | Create |
| PUT | `/follow-ups/{id}` | ✓ | ✓ | ✓* | Update |
| PATCH | `/follow-ups/{id}/status` | ✓ | ✓ | ✓* | Complete/cancel |
| DELETE | `/follow-ups/{id}` | ✓ | ✓ | ✓* | Delete |

List query parameters: `q`, `status`, `type`, `agentId`, `from`, `to`, `page`, `size`, `sortBy`, `direction`. Calendar accepts `from` and `to`.

```json
{
  "title": "Call Shruthi Rao",
  "description": "Confirm budget and preferred floor",
  "leadId": 26,
  "customerId": null,
  "propertyId": 1,
  "assignedToId": 4,
  "followUpDate": "2026-12-02T10:00:00",
  "followUpType": "CALL",
  "status": "PENDING",
  "reminder": true,
  "outcome": null
}
```

Status body: `{ "status": "COMPLETED", "outcome": "Budget confirmed" }`. Responses include `overdue`.

---

## Tasks — `/api/tasks`

| Method | Endpoint | SA | A | AG | Description |
| --- | --- | :-: | :-: | :-: | --- |
| GET | `/tasks` | ✓ | ✓ | ✓* | Filtered page |
| GET | `/tasks/{id}` | ✓ | ✓ | ✓* | Detail |
| POST | `/tasks` | ✓ | ✓ | ✓ | Create |
| PUT | `/tasks/{id}` | ✓ | ✓ | ✓* | Update |
| PATCH | `/tasks/{id}/status` | ✓ | ✓ | ✓* | Complete/cancel |
| DELETE | `/tasks/{id}` | ✓ | ✓ | ✓* | Delete |

List query parameters: `q`, `status`, `priority`, `agentId`, `page`, `size`, `sortBy`, `direction`.

```json
{
  "title": "Follow up on outstanding payment",
  "description": "Call the client and confirm the installment date",
  "assignedToId": 4,
  "dueDate": "2026-12-07T17:00:00",
  "priority": "HIGH",
  "status": "PENDING"
}
```

Status body: `{ "status": "COMPLETED" }`. Responses include `overdue`.

---

## Site visits — `/api/site-visits`

| Method | Endpoint | SA | A | AG | Description |
| --- | --- | :-: | :-: | :-: | --- |
| GET | `/site-visits` | ✓ | ✓ | ✓* | Filtered page |
| GET | `/site-visits/{id}` | ✓ | ✓ | ✓* | Detail |
| POST | `/site-visits` | ✓ | ✓ | ✓ | Schedule |
| PUT | `/site-visits/{id}` | ✓ | ✓ | ✓* | Update |
| PATCH | `/site-visits/{id}/status` | ✓ | ✓ | ✓* | Complete/cancel/reschedule |
| DELETE | `/site-visits/{id}` | ✓ | ✓ | ✓* | Delete |

List query parameters: `q`, `status`, `agentId`, `from`, `to`, `page`, `size`, `sortBy`, `direction`.

```json
{
  "customerId": 3,
  "propertyId": 5,
  "agentId": 4,
  "visitDate": "2026-12-05T10:30:00",
  "remarks": "Bring brochure and floor plan",
  "status": "SCHEDULED",
  "feedback": null,
  "rating": null
}
```

Status body: `{ "status": "COMPLETED", "feedback": "Client liked the layout", "rating": 5 }`.

---

## Deals — `/api/deals`

| Method | Endpoint | SA | A | AG | Description |
| --- | --- | :-: | :-: | :-: | --- |
| GET | `/deals` | ✓ | ✓ | ✓* | Filtered page |
| GET | `/deals/{id}` | ✓ | ✓ | ✓* | Detail with transactions |
| POST | `/deals` | ✓ | ✓ | — | Create |
| PUT | `/deals/{id}` | ✓ | ✓ | — | Update |
| PATCH | `/deals/{id}/status` | ✓ | ✓ | ✓* | Move stage |
| POST | `/deals/{id}/transactions` | ✓ | ✓ | — | Record payment/refund |
| DELETE | `/deals/{id}` | ✓ | ✓ | — | Delete |

List query parameters: `q`, `status`, `agentId`, `from`, `to`, `page`, `size`, `sortBy`, `direction`.

```json
{
  "title": "Lakeview Villa — Shruthi Rao",
  "customerId": 3,
  "propertyId": 5,
  "agentId": 4,
  "dealValue": 18500000,
  "advancePayment": 2000000,
  "status": "AGREEMENT",
  "expectedCloseDate": "2026-12-20",
  "notes": "Registration pending"
}
```

Status body: `{ "status": "CLOSED_WON", "remarks": "Registration completed" }`. Setting `CLOSED_WON` fills `closedDate`.

Transaction body:

```json
{
  "amount": 5000000,
  "transactionType": "INSTALLMENT",
  "paymentMode": "BANK_TRANSFER",
  "transactionDate": "2026-12-10",
  "referenceNo": "UTR-12345678",
  "notes": "Second installment"
}
```

Deal responses include `collectedAmount` and `remainingAmount`. Refund transactions subtract from the collected amount.

---

## Reports — `/api/reports`

**Access: admin roles only.** All report endpoints accept `from` and `to` as `YYYY-MM-DD` and return:

```json
{
  "report": "sales",
  "title": "Sales & Revenue Report",
  "from": "2026-11-02",
  "to": "2026-12-01",
  "summary": { "totalDeals": 11, "won": 4, "closedValue": 68500000 },
  "rows": [ { "dealCode": "DL-2026-001", "...": "..." } ],
  "series": [ { "label": "Dec", "value": 18500000, "series": "Revenue" } ],
  "breakdown": { "byStatus": [ { "label": "Closed won", "value": 4 } ] }
}
```

| Endpoint | Report | Notable summary keys |
| --- | --- | --- |
| `GET /reports` | Catalogue of `{ id, title, description }` | — |
| `GET /reports/properties` | Inventory | `totalProperties`, `available`, `reserved`, `sold`, `rented`, `inactive`, `totalListedValue`, `averagePrice` |
| `GET /reports/leads` | Conversion | `totalLeads`, `converted`, `lost`, `open`, `conversionRate`, `totalBudget` |
| `GET /reports/sales` | Revenue | `totalDeals`, `won`, `lost`, `open`, `closedValue`, `collected`, `pipelineValue` |
| `GET /reports/agents` | Agent performance | `totalAgents`, `totalLeads`, `convertedLeads`, `siteVisits`, `dealsWon`, `totalRevenue`, `conversionRate` |
| `GET /reports/customers` | Customers | `totalCustomers`, `active`, `converted`, `inactive`, `totalBudget` |
| `GET /reports/site-visits` | Visits | `totalVisits`, `scheduled`, `completed`, `cancelled`, `rescheduled`, `averageRating` |
| `GET /reports/follow-ups` | Follow-ups | `totalFollowUps`, `pending`, `inProgress`, `completed`, `cancelled`, `overdue` |
| `GET /reports/tasks` | Tasks | `totalTasks`, `pending`, `inProgress`, `completed`, `cancelled`, `overdue` |

Example:

```http
GET /api/reports/sales?from=2026-11-01&to=2026-12-01
Authorization: Bearer <token>
```

---

## Settings & audit — `/api`

| Method | Endpoint | SA | A | AG | Description |
| --- | --- | :-: | :-: | :-: | --- |
| GET | `/settings` | ✓ | ✓ | — | All settings |
| PUT | `/settings` | ✓ | — | — | Bulk update settings |
| GET | `/activity-logs` | ✓ | ✓ | — | Page (`page`, `size`) of audit logs |
| GET | `/activity-logs/recent` | ✓ | ✓ | — | Latest 8 audit logs |

Setting object: `{ "id": 1, "key": "company_name", "value": "EstateHub", "description": "...", "updatedAt": "..." }`.

Update body:

```json
{
  "settings": {
    "company_name": "EstateHub Realty",
    "company_email": "hello@estatehub.com",
    "company_phone": "+91 44 4500 1100",
    "company_address": "Chennai, Tamil Nadu",
    "currency": "INR",
    "date_format": "DD-MM-YYYY",
    "lead_sla_hours": "24",
    "maintenance_mode": "false"
  }
}
```

Unknown keys are created as custom settings. Audit log entries include `userName`, `action`, `entityType`, `entityId`, `description`, `ipAddress`, `createdAt`.

---

## Status codes

| Code | Meaning |
| --- | --- |
| 200 | Success (read/update) |
| 201 | Resource created |
| 400 | Validation or business-rule failure; see `errors` |
| 401 | Missing/invalid/expired JWT |
| 403 | Role not permitted or record outside agent scope |
| 404 | Resource not found |
| 409 | Duplicate value (e.g. email) or invalid state transition |
| 500 | Unexpected server error; see `backend.log` |

## Pagination and sorting tips

- Use zero-based `page`; `size` defaults are 10 for most lists, 12 for properties, 15 for notifications, 20 for activity logs.
- `sortBy` must match an entity field (for example `createdAt`, `price`, `dueDate`, `visitDate`); `direction` is `asc` or `desc`.
- Combine `q` with other filters; searches are case-insensitive across names, codes, phones and emails where applicable.
