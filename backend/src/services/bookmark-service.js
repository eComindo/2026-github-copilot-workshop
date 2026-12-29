import { v4 as uuidv4 } from 'uuid';

const DOC_TYPES = {
  PR: { table: 'purchase_requisitions', column: 'pr_id', label: 'Requisition' },
  PO: { table: 'purchase_orders', column: 'po_id', label: 'Purchase order' },
};
const STATUSES = ['DRAFT', 'SUBMITTED', 'APPROVED'];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const fail = (message, statusCode = 422) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  throw err;
};

const validateDocument = (docType, docId) => {
  if (!Object.hasOwn(DOC_TYPES, docType)) fail('docType must be PR or PO');
  if (typeof docId !== 'string' || !UUID_PATTERN.test(docId)) fail('docId must be a valid UUID');
};

const mapBookmark = (row) => ({
  id: row.id,
  docType: row.doc_type,
  docId: row.doc_id,
  docNumber: row.doc_number,
  summary: row.summary,
  status: row.status,
  createdAt: row.created_at,
});

export const listBookmarks = async (db, filters = {}) => {
  const { type, status, search } = filters;
  if (type && !Object.hasOwn(DOC_TYPES, type)) fail('type must be PR or PO');
  if (status && !STATUSES.includes(status)) fail(`status must be one of ${STATUSES.join(', ')}`);
  if (search && typeof search !== 'string') fail('search must be a single value');

  // Escape LIKE wildcards so the search text is matched literally
  const pattern = search?.trim() ? `%${search.trim().replace(/[\\%_]/g, '\\$&')}%` : null;

  const { rows } = await db.query(
    `SELECT * FROM (
       SELECT b.id, b.created_at,
              CASE WHEN b.pr_id IS NULL THEN 'PO' ELSE 'PR' END AS doc_type,
              COALESCE(b.pr_id, b.po_id) AS doc_id,
              COALESCE(pr.pr_number, po.po_number) AS doc_number,
              COALESCE(pr.title, po.vendor_name) AS summary,
              COALESCE(pr.status, po.status) AS status
       FROM bookmarks b
       LEFT JOIN purchase_requisitions pr ON pr.id = b.pr_id
       LEFT JOIN purchase_orders po ON po.id = b.po_id
     ) items
     WHERE ($1::text IS NULL OR doc_type = $1)
       AND ($2::text IS NULL OR status = $2)
       AND ($3::text IS NULL OR doc_number ILIKE $3 OR summary ILIKE $3)
     ORDER BY created_at DESC`,
    [type || null, status || null, pattern]
  );

  return rows.map(mapBookmark);
};

// Idempotent: bookmarking the same document twice keeps one row
export const addBookmark = async (db, payload) => {
  const { docType, docId } = payload || {};
  validateDocument(docType, docId);
  const { table, column, label } = DOC_TYPES[docType];

  const document = await db.query(`SELECT id FROM ${table} WHERE id = $1`, [docId]);
  if (document.rowCount === 0) fail(`${label} not found`, 404);

  await db.query(
    `INSERT INTO bookmarks (id, ${column}) VALUES ($1, $2) ON CONFLICT (${column}) DO NOTHING`,
    [uuidv4(), docId]
  );

  return { docType, docId };
};

export const removeBookmark = async (db, docType, docId) => {
  validateDocument(docType, docId);
  const { column } = DOC_TYPES[docType];
  const result = await db.query(`DELETE FROM bookmarks WHERE ${column} = $1`, [docId]);
  return result.rowCount > 0;
};
