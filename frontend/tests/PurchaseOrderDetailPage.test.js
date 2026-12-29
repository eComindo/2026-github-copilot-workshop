import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import PurchaseOrderDetailPage from '../src/pages/PurchaseOrderDetailPage.vue';
import { api } from '../src/api';

vi.mock('../src/api', () => ({
  api: {
    getPurchaseOrder: vi.fn(),
    submitPurchaseOrder: vi.fn(),
  },
}));

const order = {
  id: 'po-1',
  poNumber: 'PO-001',
  vendorName: 'Supplier',
  status: 'DRAFT',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  lines: [{
    id: 'line-1',
    lineNo: 1,
    itemCode: 'ITEM-001',
    itemName: 'Bearing',
    qtyOrdered: 10,
    qtyReceived: 3,
    qtyOpenForGr: 7,
    uom: 'PCS',
    unitPrice: 12.5,
    siteCode: 'SITE-1',
    requiredDate: '2026-12-10',
    allocations: [{ prLineId: 'pr-line-1', prNumber: 'PR-001', allocatedQty: 10 }],
  }],
};

function mountPage(id = 'po-1') {
  return mount(PurchaseOrderDetailPage, {
    props: { id },
    global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  api.getPurchaseOrder.mockResolvedValue(order);
});

describe('PurchaseOrderDetailPage', () => {
  test('shows header, quantities, and PR allocation from the API', async () => {
    const wrapper = mountPage();
    await flushPromises();
    expect(api.getPurchaseOrder).toHaveBeenCalledWith('po-1');
    expect(wrapper.text()).toContain('PO-001');
    expect(wrapper.text()).toContain('Supplier');
    expect(wrapper.text()).toContain('ITEM-001');
    expect(wrapper.text()).toContain('PR-001: 10');
    expect(wrapper.text()).toContain('SITE-1');
    expect(wrapper.text()).toContain('Open for GR');
    const cells = wrapper.findAll('tbody td').map((cell) => cell.text());
    expect(cells.slice(3, 6)).toEqual(['10', '3', '7']);
  });

  test('submits a draft once and hides the action after success', async () => {
    let resolveSubmit;
    api.submitPurchaseOrder.mockReturnValue(new Promise((resolve) => { resolveSubmit = resolve; }));
    const wrapper = mountPage();
    await flushPromises();
    const button = wrapper.get('button');
    await button.trigger('click');
    expect(button.element.disabled).toBe(true);
    await button.trigger('click');
    expect(api.submitPurchaseOrder).toHaveBeenCalledTimes(1);
    expect(api.submitPurchaseOrder).toHaveBeenCalledWith('po-1');
    resolveSubmit({ ...order, status: 'SUBMITTED' });
    await flushPromises();
    expect(wrapper.text()).toContain('SUBMITTED');
    expect(wrapper.find('button').exists()).toBe(false);
  });

  test('shows API errors and permits retry after a failed submit', async () => {
    api.submitPurchaseOrder.mockRejectedValueOnce(new Error('Submit unavailable'));
    const wrapper = mountPage();
    await flushPromises();
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toBe('Submit unavailable');
    expect(wrapper.get('button').element.disabled).toBe(false);

    api.getPurchaseOrder.mockRejectedValueOnce(new Error('Purchase order not found'));
    await wrapper.setProps({ id: 'missing' });
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toBe('Purchase order not found');
    expect(wrapper.text()).not.toContain('Supplier');
  });

  test('does not show stale results when the route changes during loading', async () => {
    let resolveFirst;
    api.getPurchaseOrder.mockReturnValueOnce(new Promise((resolve) => { resolveFirst = resolve; }));
    api.getPurchaseOrder.mockResolvedValueOnce({ ...order, id: 'po-2', poNumber: 'PO-002', status: 'SUBMITTED' });
    const wrapper = mountPage();
    await wrapper.setProps({ id: 'po-2' });
    await flushPromises();
    resolveFirst(order);
    await flushPromises();
    expect(wrapper.text()).toContain('PO-002');
    expect(wrapper.text()).not.toContain('PO-001');
    expect(wrapper.find('button').exists()).toBe(false);
  });
});
