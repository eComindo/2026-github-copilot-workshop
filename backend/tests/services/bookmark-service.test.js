import { describe, test, expect, jest } from '@jest/globals';
import { addBookmark, listBookmarks, removeBookmark } from '../../src/services/bookmark-service.js';

const ID = '11111111-1111-1111-1111-111111111001';

const mockDb = (queryImpl = () => ({ rows: [], rowCount: 0 })) => ({ query: jest.fn(queryImpl) });

describe('bookmark-service', () => {
  test('listBookmarks passes filters and escapes search wildcards', async () => {
    const db = mockDb();

    await listBookmarks(db, { type: 'PO', status: 'SUBMITTED', search: ' 50%_ ' });

    expect(db.query.mock.calls[0][1]).toEqual(['PO', 'SUBMITTED', '%50\\%\\_%']);
  });

  test('listBookmarks rejects unknown type and status', async () => {
    await expect(listBookmarks(mockDb(), { type: 'GR' })).rejects.toMatchObject({ statusCode: 422 });
    await expect(listBookmarks(mockDb(), { status: 'X' })).rejects.toMatchObject({ statusCode: 422 });
  });

  test('addBookmark stores a PO bookmark idempotently', async () => {
    const db = mockDb(() => ({ rows: [{ id: ID }], rowCount: 1 }));

    await expect(addBookmark(db, { docType: 'PO', docId: ID })).resolves.toEqual({ docType: 'PO', docId: ID });
    expect(db.query.mock.calls[1][0]).toContain('ON CONFLICT (po_id) DO NOTHING');
  });

  test.each([
    [{ docType: 'GR', docId: ID }],
    [{ docType: 'toString', docId: ID }],
    [{ docType: 'PR', docId: 'abc' }],
    [undefined],
  ])('addBookmark rejects invalid payload %p', async (payload) => {
    const db = mockDb();

    await expect(addBookmark(db, payload)).rejects.toMatchObject({ statusCode: 422 });
    expect(db.query).not.toHaveBeenCalled();
  });

  test('addBookmark returns 404 for a missing document', async () => {
    await expect(addBookmark(mockDb(), { docType: 'PR', docId: ID })).rejects.toMatchObject({ statusCode: 404 });
  });

  test('removeBookmark reports whether a row was deleted', async () => {
    await expect(removeBookmark(mockDb(() => ({ rowCount: 1 })), 'PR', ID)).resolves.toBe(true);
    await expect(removeBookmark(mockDb(), 'PR', ID)).resolves.toBe(false);
  });
});
