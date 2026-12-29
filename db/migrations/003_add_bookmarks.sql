-- Bookmarks for PR and PO. Each row points to exactly one document.
CREATE TABLE IF NOT EXISTS bookmarks (
  id UUID PRIMARY KEY,
  pr_id UUID UNIQUE REFERENCES purchase_requisitions(id) ON DELETE CASCADE,
  po_id UUID UNIQUE REFERENCES purchase_orders(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (num_nonnulls(pr_id, po_id) = 1)
);
