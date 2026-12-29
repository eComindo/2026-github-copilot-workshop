import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import PurchaseOrderCreatePage from '../src/pages/PurchaseOrderCreatePage.vue';
import { api } from '../src/api';

vi.mock('../src/api', () => ({
  api: {
    listRequisitions: vi.fn(),
    getRequisitionOpenLines: vi.fn(),
    createPurchaseOrder: vi.fn(),
    submitPurchaseOrder: vi.fn(),
  },
}));

const openLine = {
  id: 'line-1',
  lineNo: 1,
  itemCode: 'ITEM-001',
  itemName: 'Bearing',
  uom: 'PCS',
  siteCode: 'SITE-1',
  qtyRequested: 20,
  qtyAllocated: 5,
  qtyOpenForPo: 15,
  estUnitPrice: 12.5,
  requiredDate: '2026-12-01',
};

const RouterLinkStub = {
  props: ['to'],
  template: '<a><slot /></a>',
};

async function mountPage() {
  const wrapper = mount(PurchaseOrderCreatePage, {
    global: {
      stubs: { RouterLink: RouterLinkStub },
    },
  });
  await flushPromises();
  return wrapper;
}

async function fillValidForm(wrapper) {
  await wrapper.get('input[placeholder="Type..."]').setValue('PT Supplier');
  await wrapper.get('[aria-label="Select ITEM-001"]').setValue(true);
  await wrapper.get('[aria-label="Order quantity for ITEM-001"]').setValue(10);
}

const draftButton = (wrapper) =>
  wrapper.findAll('button').find((button) => button.text().includes('Save As Draft'));

beforeEach(() => {
  vi.resetAllMocks();
  api.listRequisitions.mockResolvedValue({
    items: [{ id: 'pr-1', status: 'APPROVED' }, { id: 'pr-2', status: 'DRAFT' }],
  });
  api.getRequisitionOpenLines.mockResolvedValue({
    requisition: { id: 'pr-1', prNumber: 'PR-001', status: 'APPROVED' },
    openLines: [openLine],
  });
  api.createPurchaseOrder.mockResolvedValue({ id: 'po-1', poNumber: 'PO-001', status: 'DRAFT' });
  api.submitPurchaseOrder.mockResolvedValue({ id: 'po-1', poNumber: 'PO-001', status: 'SUBMITTED' });
});

describe('PurchaseOrderCreatePage', () => {
  test('loads only approved requisitions and displays their open lines', async () => {
    const wrapper = await mountPage();
    expect(api.getRequisitionOpenLines).toHaveBeenCalledTimes(1);
    expect(api.getRequisitionOpenLines).toHaveBeenCalledWith('pr-1');
    expect(wrapper.text()).toContain('PR-001');
    expect(wrapper.text()).toContain('ITEM-001');
    expect(wrapper.get('[aria-label="Select ITEM-001"]').element.checked).toBe(false);
  });

  test('validates vendor and allocation before making a request', async () => {
    const wrapper = await mountPage();
    await wrapper.get('form').trigger('submit');
    expect(wrapper.get('[role="alert"]').text()).toBe('Vendor is required.');

    await fillValidForm(wrapper);
    await wrapper.get('[aria-label="Order quantity for ITEM-001"]').setValue(16);
    await wrapper.get('form').trigger('submit');
    expect(wrapper.get('[role="alert"]').text()).toContain('between 0 and 15');
    expect(api.createPurchaseOrder).not.toHaveBeenCalled();
  });

  test.each([0.001, 1.234])('rejects order quantity %s with excess precision', async (qty) => {
    const wrapper = await mountPage();
    await fillValidForm(wrapper);
    await wrapper.get('[aria-label="Order quantity for ITEM-001"]').setValue(qty);
    await draftButton(wrapper).trigger('click');
    expect(wrapper.get('[role="alert"]').text()).toContain('at most 2 decimal places');
    await wrapper.get('form').trigger('submit');
    expect(api.createPurchaseOrder).not.toHaveBeenCalled();
  });

  test.each([0.01, 0.29, 1.15])('accepts order quantity %s with supported precision', async (qty) => {
    const wrapper = await mountPage();
    await fillValidForm(wrapper);
    await wrapper.get('[aria-label="Order quantity for ITEM-001"]').setValue(qty);
    await draftButton(wrapper).trigger('click');
    await flushPromises();
    expect(api.createPurchaseOrder.mock.calls[0][0].lines[0].qtyOrdered).toBe(qty);
  });

  test('saves a draft with the selected PR allocation and does not submit', async () => {
    const wrapper = await mountPage();
    await fillValidForm(wrapper);
    await draftButton(wrapper).trigger('click');
    await flushPromises();
    expect(api.createPurchaseOrder).toHaveBeenCalledWith({
      vendorName: 'PT Supplier',
      lines: [{
        prLineId: 'line-1',
        itemCode: 'ITEM-001',
        itemName: 'Bearing',
        qtyOrdered: 10,
        uom: 'PCS',
        unitPrice: 12.5,
        siteCode: 'SITE-1',
        requiredDate: '2026-12-01',
      }],
    });
    expect(api.submitPurchaseOrder).not.toHaveBeenCalled();
    expect(wrapper.get('[role="status"]').text()).toContain('PO-001 saved as draft');
    expect(draftButton(wrapper).element.disabled).toBe(true);
    expect(wrapper.findAllComponents(RouterLinkStub).map((link) => link.props('to')))
      .toContain('/purchase-orders/po-1');
  });

  test('submits the created draft and prevents duplicate actions', async () => {
    const wrapper = await mountPage();
    await fillValidForm(wrapper);
    await wrapper.get('form').trigger('submit');
    await flushPromises();
    expect(api.submitPurchaseOrder).toHaveBeenCalledWith('po-1');
    expect(wrapper.get('[role="status"]').text()).toContain('PO-001 submitted');
    expect(wrapper.get('button[type="submit"]').element.disabled).toBe(true);
  });

  test('uses the header date when the PR line has no delivery date', async () => {
    api.getRequisitionOpenLines.mockResolvedValue({
      requisition: { id: 'pr-1', prNumber: 'PR-001', status: 'APPROVED' },
      openLines: [{ ...openLine, requiredDate: null }],
    });
    const wrapper = await mountPage();
    await fillValidForm(wrapper);
    await wrapper.get('[aria-label="Needed By date"]').setValue('2026-12-10');
    await draftButton(wrapper).trigger('click');
    await flushPromises();
    expect(api.createPurchaseOrder.mock.calls[0][0].lines[0].requiredDate).toBe('2026-12-10');
  });

  test('retries failed submission using the saved draft without creating another', async () => {
    api.submitPurchaseOrder.mockRejectedValueOnce(new Error('Unavailable'));
    const wrapper = await mountPage();
    await fillValidForm(wrapper);
    await wrapper.get('form').trigger('submit');
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain('PO-001 was saved as a draft');
    expect(wrapper.get('[role="alert"]').text()).toContain('Unavailable');

    await wrapper.get('form').trigger('submit');
    await flushPromises();
    expect(api.createPurchaseOrder).toHaveBeenCalledTimes(1);
    expect(api.submitPurchaseOrder).toHaveBeenCalledTimes(2);
    expect(wrapper.get('[role="status"]').text()).toContain('PO-001 submitted');
  });

  test('shows load and create errors and permits retry', async () => {
    api.listRequisitions.mockRejectedValueOnce(new Error('Offline'));
    const wrapper = await mountPage();
    expect(wrapper.get('[role="alert"]').text()).toContain('Offline');
    await wrapper.findAll('button').find((button) => button.text().includes('Refresh Open Lines')).trigger('click');
    await flushPromises();
    await fillValidForm(wrapper);
    api.createPurchaseOrder.mockRejectedValueOnce(new Error('Allocation changed'));
    await draftButton(wrapper).trigger('click');
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain('Allocation changed');
    expect(draftButton(wrapper).element.disabled).toBe(false);
  });
});

test('PO API methods send requests to the create and submit endpoints', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => ({ id: 'po-1' }),
  });
  vi.stubGlobal('fetch', fetchMock);
  try {
    const { api: realApi } = await vi.importActual('../src/api');
    const payload = { vendorName: 'Supplier', lines: [] };
    await realApi.createPurchaseOrder(payload);
    await realApi.submitPurchaseOrder('po-1');
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/purchase-orders$/);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/api\/purchase-orders\/po-1\/submit$/);
    expect(fetchMock.mock.calls[1][1].method).toBe('POST');
  } finally {
    vi.unstubAllGlobals();
  }
});
