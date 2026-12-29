# Module Specification: Purchase Order (PO)

## Overview

The Purchase Order (PO) module converts approved Purchase Requisition (PR) lines into confirmed vendor orders. It allocates requisition quantities to PO lines, prevents over-allocation, and exposes open PO quantities for later Goods Receipt (GR) processing.

**Module Status:** Backend and PO list, create, and detail pages implemented

---

## Business Purpose

PO is the second stage of the procurement flow:

1. PR: request to buy items
2. PO: confirmed order issued to a vendor
3. GR: receipt and posting of delivered items

A PO begins in `DRAFT` status and may be submitted once. On creation, each PO line is linked to an approved PR line and reduces that PR line's remaining open quantity.

The PO module must enforce:

- The source PR line is approved.
- Allocated quantity does not exceed the PR line's remaining open quantity.
- Allocation updates are atomic.
- A submitted PO cannot be edited or submitted again.

---

## User Workflows

### List Purchase Orders

1. User navigates to the PO List page.
2. The system shows POs in reverse chronological order.
3. Each row links to the PO detail page.

### Create a Purchase Order

1. User starts PO creation from an approved PR or the PO Create page.
2. User enters the vendor name.
3. User selects one or more open PR lines.
4. For each line, the user confirms or enters:
   - PR line reference
   - Item code
   - Item name
   - Quantity ordered
   - Unit of measure
   - Unit price
   - Site code
   - Required date
5. The system validates PR approval and remaining quantity.
6. The system creates the PO as `DRAFT`, creates PO lines, creates PR-to-PO allocation records, and increments `pr_lines.qty_allocated`.
7. The system returns the complete PO detail.

### Submit a Purchase Order

1. User opens a PO in `DRAFT` status.
2. User selects **Submit PO**.
3. The system validates that the PO is still `DRAFT`.
4. The PO status changes to `SUBMITTED`.

### View Purchase Order Details

The detail view displays:

- PO number
- Status
- Vendor name
- Created and updated timestamps
- PO line items
- Allocation source for each PO line
- Ordered, received, and open-for-GR quantities

---

## API Endpoints

### List Purchase Orders

```text
GET /api/purchase-orders
```

**Response (200):**

```json
{
  "items": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440001",
      "poNumber": "PO-2026-0001",
      "status": "DRAFT",
      "vendorName": "PT Supplier Jaya",
      "createdAt": "2026-11-23T08:00:00Z",
      "updatedAt": "2026-11-23T08:00:00Z"
    }
  ]
}
```

---

### Create Purchase Order

```text
POST /api/purchase-orders
```

**Request Body:**

```json
{
  "vendorName": "PT Supplier Jaya",
  "lines": [
    {
      "prLineId": "550e8400-e29b-41d4-a716-446655440010",
      "itemCode": "ITEM-001",
      "itemName": "A4 Printer Paper",
      "qtyOrdered": 40,
      "uom": "REAM",
      "unitPrice": 5.5,
      "siteCode": "SG-01",
      "requiredDate": "2026-12-01"
    }
  ]
}
```

**Validation Rules:**

- `vendorName` is required and must not be blank.
- `lines` must be an array containing at least one item.
- Each line must contain `prLineId`, `itemCode`, `itemName`, `uom`, and `siteCode`.
- `qtyOrdered` must be greater than `0`.
- `unitPrice` must be greater than or equal to `0`; it defaults to `0` when omitted.
- `requiredDate` is optional.
- Each referenced PR line must exist and belong to an `APPROVED` requisition.
- The sum of allocations for a PR line must not exceed `qtyRequested`.

**Response (201):**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "poNumber": "PO-2026-0001",
  "status": "DRAFT",
  "vendorName": "PT Supplier Jaya",
  "createdAt": "2026-11-23T08:00:00Z",
  "updatedAt": "2026-11-23T08:00:00Z",
  "lines": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440020",
      "lineNo": 1,
      "itemCode": "ITEM-001",
      "itemName": "A4 Printer Paper",
      "qtyOrdered": 40,
      "qtyReceived": 0,
      "qtyOpenForGr": 40,
      "uom": "REAM",
      "unitPrice": 5.5,
      "siteCode": "SG-01",
      "requiredDate": "2026-12-01",
      "allocations": [
        {
          "prLineId": "550e8400-e29b-41d4-a716-446655440010",
          "prNumber": "PR-2026-0001",
          "allocatedQty": 40
        }
      ]
    }
  ]
}
```

**Error Responses:**

- `422`: Missing or invalid fields, missing PR line, PR not approved, or over-allocation.

```json
{
  "message": "lines[0]: allocation qty 5 exceeds remaining 3"
}
```

---

### Get Purchase Order by ID

```text
GET /api/purchase-orders/:id
```

**Response (200):**

The response format is the same complete PO object returned after create.

**Response (404):**

```json
{
  "message": "Purchase order not found"
}
```

---

### Submit Purchase Order

```text
POST /api/purchase-orders/:id/submit
```

Transitions a `DRAFT` PO to `SUBMITTED`.

**Validation Rules:**

- PO must exist.
- PO must be in `DRAFT` status.

**Response (200):**

The response is the complete updated PO object.

**Error Responses:**

- `404`: PO not found.
- `422`: PO is not in `DRAFT` status.

```json
{
  "message": "Only DRAFT purchase order can be submitted"
}
```

---

### Get Purchase Order Open Lines

```text
GET /api/purchase-orders/:id/open-lines
```

Returns only PO lines with `qtyOrdered - qtyReceived > 0`. This endpoint supports future Goods Receipt processing.

**Response (200):**

```json
{
  "purchaseOrder": {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "poNumber": "PO-2026-0001",
    "status": "SUBMITTED"
  },
  "openLines": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440020",
      "lineNo": 1,
      "itemCode": "ITEM-001",
      "itemName": "A4 Printer Paper",
      "qtyOrdered": 40,
      "qtyReceived": 10,
      "qtyOpenForGr": 30,
      "uom": "REAM",
      "unitPrice": 5.5,
      "siteCode": "SG-01",
      "requiredDate": "2026-12-01"
    }
  ]
}
```

**Response (404):**

```json
{
  "message": "Purchase order not found"
}
```

---

## Data Model

### purchase_orders

| Column | Type | Key | Notes |
|--------|------|-----|-------|
| `id` | UUID | PK | Auto-generated |
| `po_number` | VARCHAR(30) | UNIQUE | Format: `PO-YYYY-NNNN`, auto-generated |
| `vendor_name` | VARCHAR(255) | | Required |
| `status` | VARCHAR(20) | | `DRAFT` or `SUBMITTED` |
| `created_at` | TIMESTAMPTZ | | Auto-set |
| `updated_at` | TIMESTAMPTZ | | Auto-set and updated on status change |

### po_lines

| Column | Type | Key | Notes |
|--------|------|-----|-------|
| `id` | UUID | PK | Auto-generated |
| `po_id` | UUID | FK | References `purchase_orders.id` |
| `line_no` | INT | | 1-based sequence |
| `item_code` | VARCHAR(60) | | Required |
| `item_name` | VARCHAR(255) | | Required |
| `qty_ordered` | NUMERIC(14,2) | | Greater than `0` |
| `qty_received` | NUMERIC(14,2) | | Greater than or equal to `0`; default `0` |
| `uom` | VARCHAR(20) | | Required |
| `unit_price` | NUMERIC(14,2) | | Greater than or equal to `0`; default `0` |
| `site_code` | VARCHAR(50) | | Required |
| `required_date` | DATE | | Optional |
| `(po_id, line_no)` | | UNIQUE | Unique line numbering per PO |

### pr_line_allocations

| Column | Type | Key | Notes |
|--------|------|-----|-------|
| `id` | UUID | PK | Auto-generated |
| `pr_line_id` | UUID | FK | References `pr_lines.id` |
| `po_line_id` | UUID | FK | References `po_lines.id` |
| `allocated_qty` | NUMERIC(14,2) | | Greater than `0` |
| `created_at` | TIMESTAMPTZ | | Auto-set |
| `(pr_line_id, po_line_id)` | | UNIQUE | Prevents duplicate allocation records |

---

## State Transitions

```text
DRAFT -> SUBMITTED
```

Validation rules:

- Only `DRAFT` POs can be submitted.
- `SUBMITTED` is terminal in the MVP.
- PO data is immutable after submission.
- No cancellation or reversal state is supported.

---

## Business Rules

### Allocation

For each PO line:

```text
remainingQty = pr_line.qty_requested - pr_line.qty_allocated
valid = qtyOrdered <= remainingQty
```

The `qty_allocated` value on the PR line is increased by `qtyOrdered` during PO creation.

### Transactionality

PO creation must be atomic:

1. Begin transaction.
2. Lock each referenced PR line with `FOR UPDATE`.
3. Validate PR status and remaining quantity.
4. Insert the PO header.
5. Insert each PO line.
6. Insert the allocation bridge record.
7. Increment `pr_lines.qty_allocated`.
8. Commit or roll back all changes together.

The PO number is generated before the PO header is inserted.

### Open Quantities

For PR lines:

```text
qtyOpenForPo = qtyRequested - qtyAllocated
```

For PO lines:

```text
qtyOpenForGr = qtyOrdered - qtyReceived
```

### Status and Immutability

- New POs always start as `DRAFT`.
- Once submitted, the PO and its line data cannot be changed in the MVP.
- Receiving quantities is managed by the GR module and does not change PO status.

---

## Integrations

### PR Module

- PO creation reads approved PR lines from the PR open-lines workflow.
- PO creation requires `APPROVED` PR status.
- PO creation updates `pr_lines.qty_allocated`.
- PO creation creates `pr_line_allocations` records linking the PR and PO lines.
- PR detail must include cumulative allocated and received quantities.

### GR Module

- GR creation uses `GET /api/purchase-orders/:id/open-lines`.
- GR posting updates `po_lines.qty_received`.
- GR posting updates PR received quantities through the PO allocation chain.
- A PO line is no longer eligible for receipt when `qtyOpenForGr` is `0`.

---

## UI Components

### Purchase Order List Page

**Route:** `/purchase-orders`

**File:** `frontend/src/pages/PurchaseOrderListPage.vue`

- Table with PO number, vendor, status, and created date.
- Status badges for `DRAFT` and `SUBMITTED`.
- Row navigation to PO detail.
- **New PO** action navigation to PO create.

### Purchase Order Create Page

**Route:** `/purchase-orders/new`

**File:** `frontend/src/pages/PurchaseOrderCreatePage.vue`

- Vendor name field.
- Approved PR open-line selector.
- Selectable PR lines with editable order quantity, price, and delivery date; item details, UOM, and site come from the PR.
- Inline client-side validation.
- Save As Draft creates a `DRAFT` PO; Submit PO creates and submits it.
- If submission fails after creation, retry submits the existing draft without creating another PO.
- The header needed-by date is used for lines without a delivery date. Currency, payment terms, notes, and delivery address are unavailable because the API does not store them.

### Purchase Order Detail Page

**Route:** `/purchase-orders/:id`

**File:** `frontend/src/pages/PurchaseOrderDetailPage.vue`

- Read-only PO header and line display.
- Status badge.
- Allocation source information for each line.
- Ordered, received, and open-for-GR quantities.
- **Submit PO** action shown only for `DRAFT`.
- Submitted PO detail is read-only.

### Frontend Conventions

- Use Vue 3 with JavaScript and existing baseline CSS variables.
- Use existing page, table, form, card, badge, and error-message patterns.
- Add PO endpoints to `frontend/src/api.js`.
- Add PO routes to `frontend/src/router/index.js`.
- Add navigation links from PR detail/open lines to PO create.

---

## Error Handling

All API errors return JSON with a human-readable `message` field:

```json
{
  "message": "Human-readable error description"
}
```

| Condition | Status | Message |
|-----------|--------|---------|
| Missing request body | 422 | `Body is required` |
| Missing vendor | 422 | `vendorName is required` |
| No PO lines | 422 | `lines must contain at least one item` |
| Missing PR line reference | 422 | `lines[0].prLineId is required` |
| Missing required line fields | 422 | `lines[0] itemCode, itemName, uom, and siteCode are required` |
| Invalid quantity | 422 | `lines[0].qtyOrdered must be greater than 0` |
| Negative unit price | 422 | `lines[0].unitPrice must be greater than or equal to 0` |
| PR line missing | 422 | `lines[0]: PR line not found` |
| PR not approved | 422 | `lines[0]: PR must be APPROVED before allocation` |
| Over-allocation | 422 | `lines[0]: allocation qty 5 exceeds remaining 3` |
| PO missing | 404 | `Purchase order not found` |
| Invalid submit state | 422 | `Only DRAFT purchase order can be submitted` |

Unexpected database or internal failures should be handled using the application's normal Fastify error path.

---

## Testing

### Unit Tests

- Reject a null or empty create payload.
- Reject a missing or blank vendor name.
- Reject missing, empty, or invalid PO lines.
- Reject missing PR line references.
- Reject missing required line fields.
- Reject zero or negative quantities.
- Reject negative unit prices.
- Reject allocation to missing PR lines.
- Reject allocation from non-approved PRs.
- Reject over-allocation.
- Allow allocation equal to the exact remaining quantity.
- Roll back and release the database client on transaction failure.
- Reject submit for missing POs.
- Reject submit for already-submitted POs.
- Verify list mapping and open-line filtering.

### Integration Tests

- Create a PO from an approved PR and verify the allocation bridge record.
- Verify `pr_lines.qty_allocated` is incremented atomically.
- Verify a failed PO create leaves PR allocations unchanged.
- Submit a PO and verify status and `updated_at` change.
- Verify PO open lines exclude fully received lines.

### E2E Tests

- No need for E2E test

---

## Implementation Notes

### Key Files

- Routes: `backend/src/routes/purchase-order-routes.js`
- Service: `backend/src/services/purchase-order-service.js`
- Unit tests: `backend/tests/services/purchase-order-service.test.js`
- Database schema: `db/migrations/001_init_procurement_mvp.sql`
- API client: `frontend/src/api.js`
- Frontend router: `frontend/src/router/index.js`
- PO pages:
  - `frontend/src/pages/PurchaseOrderListPage.vue`
  - `frontend/src/pages/PurchaseOrderCreatePage.vue`
  - `frontend/src/pages/PurchaseOrderDetailPage.vue`

### Design Decisions

1. Use service functions for PO business rules and thin route handlers.
2. Use database transactions for PO creation and allocation updates.
3. Lock referenced PR line rows to prevent concurrent over-allocation.
4. Store allocation history in `pr_line_allocations`.
5. Use denormalized quantity fields on PR and PO lines for efficient reads.
6. Keep the frontend workshop-simple and consistent with existing PR patterns.

---

## Future Enhancements

Out of scope for the MVP:

- PO amendment and revision history
- Cancellation and state reversal
- Multi-vendor POs
- Search and advanced filtering
- Attachments and approvals
- Audit log
- Receiving scheduled quantities directly outside the GR workflow