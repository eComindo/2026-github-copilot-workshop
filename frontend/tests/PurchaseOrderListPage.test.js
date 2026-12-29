import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import PurchaseOrderListPage from '../src/pages/PurchaseOrderListPage.vue';
import { api } from '../src/api';
import router from '../src/router';

vi.mock('../src/api', () => ({
  api: { listPurchaseOrders: vi.fn() },
}));

const RouterLinkStub = {
  props: ['to'],
  template: '<a><slot /></a>',
};

function mountPage() {
  return mount(PurchaseOrderListPage, {
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
}

beforeEach(() => vi.resetAllMocks());

describe('PurchaseOrderListPage', () => {
  test('shows purchase orders with links to their details and creation', async () => {
    api.listPurchaseOrders.mockResolvedValue({
      items: [{
        id: 'po-1', poNumber: 'PO-001', vendorName: 'Supplier',
        status: 'DRAFT', createdAt: '2026-12-01T10:00:00Z',
      }],
    });
    const wrapper = mountPage();
    await flushPromises();
    expect(wrapper.text()).toContain('PO-001');
    expect(wrapper.text()).toContain('Supplier');
    expect(wrapper.text()).toContain('DRAFT');
    const destinations = wrapper.findAllComponents(RouterLinkStub).map((link) => link.props('to'));
    expect(destinations).toContain('/purchase-orders/po-1');
    expect(destinations).toContain('/purchase-orders/new');
  });

  test('distinguishes an empty list from a loading error', async () => {
    api.listPurchaseOrders.mockResolvedValueOnce({ items: [] });
    const empty = mountPage();
    await flushPromises();
    expect(empty.text()).toContain('No purchase orders found.');

    api.listPurchaseOrders.mockRejectedValueOnce(new Error('List unavailable'));
    const failed = mountPage();
    await flushPromises();
    expect(failed.get('[role="alert"]').text()).toBe('List unavailable');
    expect(failed.text()).not.toContain('No purchase orders found.');
  });
});

test('PO routes resolve list, create, and detail separately', () => {
  expect(router.resolve('/purchase-orders').name).toBe('purchase-orders-list');
  expect(router.resolve('/purchase-orders/new').name).toBe('purchase-orders-create');
  expect(router.resolve('/purchase-orders/po-1').name).toBe('purchase-orders-detail');
});

test('PO API methods request list and detail endpoints', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => ({}),
  });
  vi.stubGlobal('fetch', fetchMock);
  try {
    const { api: realApi } = await vi.importActual('../src/api');
    await realApi.listPurchaseOrders();
    await realApi.getPurchaseOrder('po-1');
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/purchase-orders$/);
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/api\/purchase-orders\/po-1$/);
  } finally {
    vi.unstubAllGlobals();
  }
});
