# Product Implementation Progress

**Last Updated:** 2026-12-29
**Overall Status:** PR and PO workshop flows implemented; GR and bookmarks deferred. PO end-to-end coverage remains outstanding.

---

## Summary

| Module | Status | Backend | Frontend | Tests | Spec |
|--------|--------|---------|----------|-------|------|
| **PR** (Purchase Requisition) | ✅ Complete | ✅ | ✅ | ✅ | ✅ |
| **PO** (Purchase Order) | ✅ Implemented | ✅ | ✅ List, create, detail | ✅ Unit/component; E2E pending | ✅ |
| **GR** (Goods Receipt) | ❌ Deferred | ❌ | ❌ | ❌ | Schema only |
| **Bookmarks** | ❌ Not Started | ❌ | ❌ | ❌ | ❌ |

---

## Module: Purchase Requisition (PR)

**Status:** ✅ **WORKSHOP BASELINE IMPLEMENTED**

### Overview
Entry point to the procurement workflow. Enables requesters to submit items needed for purchase with quantities, dates, and budget information. Supports a 3-stage approval workflow: DRAFT → SUBMITTED → APPROVED.

### Completed Deliverables

#### Backend (100%)
- **Service Layer** (`backend/src/services/requisition-service.js`)
  - `listRequisitions()` — fetch all PRs in reverse chronological order
  - `getRequisitionById()` — fetch PR with all header + line details
  - `getRequisitionOpenLines()` — fetch PR + lines with qtyOpenForPo > 0 (for PO allocation)
  - `createRequisition()` — atomic create PR + all line items (transaction-based)
  - `submitRequisition()` — DRAFT → SUBMITTED transition with validation
  - `approveRequisition()` — SUBMITTED → APPROVED transition with validation

- **Route Layer** (`backend/src/routes/requisition-routes.js`)
  - `GET /api/requisitions` — list all
  - `POST /api/requisitions` — create new
  - `GET /api/requisitions/{id}` — get by ID
  - `POST /api/requisitions/{id}/submit` — submit
  - `POST /api/requisitions/{id}/approve` — approve
  - `GET /api/requisitions/{id}/open-lines` — get open lines for PO creation

- **Business Logic**
  - Auto-generated PR numbers (currently hardcoded to `PR-2026-NNNN`)
  - Atomic transaction handling for multi-line creates
  - Status transition validation (DRAFT-only → SUBMITTED-only → APPROVED)
  - Denormalized quantity tracking (qtyAllocated, qtyReceived)
  - Open quantity calculation (qtyOpenForPo = qtyRequested - qtyAllocated)

#### Frontend (100%)
- **Pages**
  - `RequisitionListPage.vue` — table view of all PRs with status badges, navigation to detail
  - `RequisitionCreatePage.vue` — dynamic form with header fields + line items table, add/remove rows
  - `RequisitionDetailPage.vue` — read-only display with status badge, conditional Submit/Approve actions and a Create PO link for approved PRs

- **Features**
  - Form validation with inline error display
  - Dynamic line item management (add/remove rows)
  - Status badge styling (.draft, .submitted, .approved classes)
  - Navigation between list → create → detail flows
  - API error handling with user-friendly messages

#### Database (100%)
- **Tables**
  - `purchase_requisitions` — PR header with status, dates, notes
  - `pr_lines` — line items with quantities, pricing, site/budget info
  - Unique constraint on (pr_id, line_no) for sequential line numbering
  - Denormalized qty_allocated and qty_received for performance

#### Testing
- **Jest Tests** (`backend/tests/services/requisition-service.test.js`)
  - List mapping and empty-list behavior
  - Missing requisitions and open-line filtering
- **Vitest Tests** (`frontend/tests/RequisitionListPage.test.js`)
  - PR list rendering and API error handling

#### Documentation (100%)
- **Spec Document** (`docs/specs/000-module-PR.md`)
  - Comprehensive API documentation with request/response examples
  - Business rules and validation constraints
  - Data model with table schemas
  - User workflows and UI component details
  - Design decisions and future enhancements

### API Endpoints (All Implemented)
```
✅ GET    /api/requisitions
✅ POST   /api/requisitions
✅ GET    /api/requisitions/{id}
✅ POST   /api/requisitions/{id}/submit
✅ POST   /api/requisitions/{id}/approve
✅ GET    /api/requisitions/{id}/open-lines
```

### Known Limitations
- No reversal of approved PRs (by design for audit trail)
- No amendment workflow (future enhancement)
- No multi-level approval (simple 2-stage: submit + approve)
- No bulk import/export
- PR detail does not yet show linked POs/GRs or fulfillment quantities.
- PR creation and status transitions do not currently have dedicated service tests.

### Next Steps
- Add PR fulfillment tracking if the full PR → PO → GR flow is implemented.

---

## Module: Purchase Order (PO)

**Status:** ✅ **BACKEND AND FRONTEND IMPLEMENTED**

### Overview
Order creation from approved PR lines. Allocates PR quantities to specific POs and tracks delivery progress. Workflow: DRAFT → SUBMITTED.

### Completed Deliverables

#### Backend (100%)
- **Service Layer** (`backend/src/services/purchase-order-service.js`)
  - `listPurchaseOrders()` — fetch all POs in reverse chronological order
  - `getPurchaseOrderById()` — fetch PO with all header + line details
  - `getOpenPoLines()` — fetch PO + lines with qtyOpenForGr > 0 (for GR receipt)
  - `createPurchaseOrder()` — atomic create PO + all line items with PR allocation tracking
  - `submitPurchaseOrder()` — DRAFT → SUBMITTED transition with validation

- **Route Layer** (`backend/src/routes/purchase-order-routes.js`)
  - `GET /api/purchase-orders` — list all
  - `POST /api/purchase-orders` — create new
  - `GET /api/purchase-orders/{id}` — get by ID
  - `POST /api/purchase-orders/{id}/submit` — submit
  - `GET /api/purchase-orders/{id}/open-lines` — get open lines for GR receipt

- **Business Logic**
  - Auto-generated PO numbers (currently hardcoded to `PO-2026-NNNN`)
  - Atomic transaction handling with PR allocation updates
  - Over-allocation validation: allocated qty ≤ PR line remaining qty
  - Denormalized quantity tracking (qtyReceived)
  - Open quantity calculation (qtyOpenForGr = qtyOrdered - qtyReceived)
  - Bridge table `pr_line_allocations` tracks PR → PO line mapping

- **Validations** (Jest tested)
  - Cannot allocate more than available on PR line
  - Vendor name required
  - At least one line item required
  - qtyOrdered must be > 0
  - Cannot submit non-DRAFT PO
  - Rejects allocation with 422 if over-allocation detected

#### Database (100%)
- **Tables**
  - `purchase_orders` — PO header with vendor name, status
  - `po_lines` — line items linked to PR lines via allocations
  - `pr_line_allocations` — bridge table (pr_line_id, po_line_id, allocated_qty)
  - Unique constraint on (po_id, line_no) for sequential numbering
  - Denormalized qty_received for GR integration

#### Testing
- **Jest Tests** (`backend/tests/services/purchase-order-service.test.js`)
  - Over-allocation prevention (reject if qty > available)
  - Status transition validation (DRAFT → SUBMITTED only)
  - Vendor name validation
  - Error handling for missing POs
  - Atomic transaction behavior
- **Vitest Tests** (`frontend/tests/PurchaseOrder*.test.js`)
  - List and detail rendering, API errors, routing, and draft submission
  - Create form validation, PR allocation mapping, draft saving, submission, and retry
  - Allocation table interactions and PO API request paths

#### Documentation
- `docs/specs/001-module-PO.md` documents the PO workflows, endpoints, and data model.

### API Endpoints (All Implemented)
```
✅ GET    /api/purchase-orders
✅ POST   /api/purchase-orders
✅ GET    /api/purchase-orders/{id}
✅ POST   /api/purchase-orders/{id}/submit
✅ GET    /api/purchase-orders/{id}/open-lines
```

### Frontend Status: ✅ **IMPLEMENTED**
- `PurchaseOrderListPage.vue` lists POs and links to create and detail pages.
- `PurchaseOrderCreatePage.vue` loads approved PR open lines, validates allocations, and creates a draft or creates and submits a PO.
- Figma-generated header and line allocation components are retained. The API does not store currency, payment terms, notes, or delivery address, so those fields are disabled.
- `PurchaseOrderDetailPage.vue` displays header, lines, PR allocations, and open quantities; draft POs can be submitted.
- If submission fails after creation, the create page retains the draft and allows retry without creating another PO.

### Known Limitations
- No PO amendment (by design for MVP)
- No receiving against unscheduled quantities
- No multi-vendor orders (single vendor per PO)
- Cannot revert from SUBMITTED (future enhancement)
- PO currency, payment terms, notes, and delivery address are not supported by the API or stored in the PO schema.
- PO detail shows open-for-GR quantities, but receiving is not implemented.

### Next Steps
1. Add Playwright E2E coverage for the PR → PO flow.
2. Explore GR implementation separately from the workshop scope.

---

## Module: Goods Receipt (GR)

**Status:** ❌ **NOT STARTED**

### Overview
(Out of scope for MVP workshop. Receives goods against PO lines and posts receipt to close allocations.)

### Planned Scope
- Workflow: DRAFT → POSTED
- Endpoints:
  - `POST /api/goods-receipts` — create GR from open PO lines
  - `POST /api/goods-receipts/{id}/post` — post receipt
  - `GET /api/goods-receipts/{id}` — get GR details

- Tables:
  - `goods_receipts` (header)
  - `gr_lines` (line items)
  - Updates: `po_lines.qty_received`, `pr_lines.qty_received` via allocation chain

### Deferred To
- Post-MVP exploration or Phase 2
- Requires GR frontend pages (List, Create, Detail)
- Requires GR API service layer

---

## Feature: Bookmarks / Favorites

**Status:** ❌ **NOT STARTED**

### Overview
(GitHub Issue-driven feature. Mark requisitions/orders as favorites for quick access.)

### Planned Implementation
- Backend: Bookmark table, GET/POST/DELETE endpoints
- Frontend: Star icon toggle on list/detail pages
- UI: Filter by bookmarks on list pages
- Tests: Unit + E2E

### Deferred To
- Post-backlog, Issue-driven development
- Demonstrates GitHub workflow integration

---

## Database & Infrastructure

**Status:** ✅ **COMPLETE**

### Schema
- `db/migrations/001_init_procurement_mvp.sql` — all tables for PR, PO, GR
- `db/seeds/002_seed_procurement_mvp.sql` — sample data: 3 PRs (various statuses), 1 PO, 1 draft GR

### Docker & Postgres
- ✅ `docker-compose.yml` — PostgreSQL 16-alpine service
- ✅ `docker/postgres/init/00-init-mvp-db.sh` — entrypoint for schema + seed
- ✅ Bootstrap works for Windows/macOS/Linux (POSIX sh + LF normalization)

### Local Run
```bash
docker compose up -d db
# Then: Backend (PORT 3000) + Frontend (Vite dev server)
```

`docker compose down -v` removes the database volume and should only be used when a fresh bootstrap is intended.

---

## Testing Summary

| Category | PR | PO | GR |
|----------|----|----|-----|
| Jest (backend services and OpenAPI) | ✅ | ✅ | ❌ |
| Vitest (frontend components) | ✅ List | ✅ List, create, detail, allocation table | ❌ |
| Playwright (E2E) | ⏳ No tests present | ⏳ No tests present | ❌ |

Playwright is configured for `tests/e2e`, but no E2E test files are currently present.

---

## Code Quality & Documentation

| Item | Status | Notes |
|------|--------|-------|
| Linting | ⏳ | No lint script or ESLint dependency configured in the project manifests |
| Backend Code Style | ✅ | Clear naming, explicit validation, service layer pattern |
| Frontend Code Style | ✅ | Vue 3 composition API, reactive forms |
| API Documentation | ✅ PR, ✅ PO | Module specs and Fastify OpenAPI documentation at `/api-docs` |
| Database Docs | ✅ | Schema + ER diagram in product-context.md |
| Readme | ✅ | Setup instructions for contributors |

---

## Workshop Backlog Status

From `docs/product-context.md` Section 1 (Workshop Strategy):

| Task | Assigned To | Status |
|------|-------------|--------|
| Core schema migration + seed | Provided in repo | ✅ Complete |
| Home/Dashboard + PR module | Prebuilt baseline | ✅ Complete |
| PO module (participant focus) | Participants | ✅ Backend and list/create/detail UI implemented; E2E pending |
| GR module | Further exploration | ❌ Out of scope |
| Bookmark feature | GitHub Issue-driven | ❌ Out of scope |
| DB bootstrap (Windows/macOS/Linux) | Prepared | ✅ Complete |

---

## Blockers & Risks

| Issue | Severity | Status | Mitigation |
|-------|----------|--------|-----------|
| GR module not started | Low | Planned | Deferred to Phase 2; schema is ready |
| No Playwright E2E for PO | Low | Planned | Add an end-to-end PR → PO test |
| No bookmark feature | Low | Planned | GitHub Issue-driven; non-blocking for core flow |

---

## Handoff Checklist

- [x] Database schema and seed scripts provided
- [x] PR workshop baseline implemented (backend, frontend, focused tests, and spec)
- [x] PO backend, list/create/detail UI, and focused unit/component tests implemented
- [x] API contracts documented
- [x] Validation and not-found responses implemented for PR and PO routes
- [x] PO allocation quantity validation implemented
- [x] Business logic in service layer (not routes)
- [x] Jest tests cover PO allocation and status transition cases
- [x] CSS styling follows baseline conventions
- [x] PO Create screen uses approved PR open lines and PO APIs
- [x] PO list/detail pages and API integration
- [ ] Playwright E2E tests for PR → PO flow
- [ ] Bookmark feature implementation (post-MVP)

---

## Performance Notes

- Denormalized quantity fields (qty_allocated, qty_received) on PR/PO lines for query efficiency
- PO detail currently fetches allocations per PO line; PO creation loads open lines per approved requisition.
- Atomic transactions prevent data inconsistency on multi-row inserts/updates
- The migration defines selected foreign-key indexes; primary and unique constraints also have indexes.

---

## Security Considerations

- Create and transition operations include basic validation; validation is not a comprehensive security review.
- SQL parameter binding (node-postgres library) prevents injection
- No authentication or authorization is implemented; the system is intended for workshops, not production.

---

## Recommended Next Steps

1. **Immediate (This Sprint):**
   - Add Playwright E2E tests for the implemented PR → PO flow.
   - Review validation and numbering behavior before any production use.

2. **Short-term (Next Sprint):**
   - Implement GR module (backend + frontend)
   - Implement bookmark feature via GitHub Issues

3. **Long-term (Post-MVP):**
   - Multi-vendor PO support
   - Requisition amendment workflow
   - Multi-level approval chains
   - Attachment support
   - Search & advanced filtering
   - Audit log / history
