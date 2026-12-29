import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';
import PurchaseOrderLineAllocationTable from '../src/components/PurchaseOrderLineAllocationTable.vue';

const line = {
  id: 'line-1',
  prNumber: 'PR-001',
  prLine: 1,
  itemCode: 'ITEM-001',
  itemName: 'Bearing',
  uom: 'PCS',
  requestedQty: 20,
  allocatedQty: 5,
  remainingQty: 15,
  orderQty: 10,
  deliveryAddress: '',
  deliveryDate: '',
  unitPrice: 150000,
};

function mountTable(overrides = {}) {
  return mount(PurchaseOrderLineAllocationTable, {
    props: {
      lines: [line],
      selectedIds: ['line-1'],
      ...overrides,
    },
  });
}

describe('PurchaseOrderLineAllocationTable', () => {
  test('renders line values and calculated amount', () => {
    const wrapper = mountTable();

    expect(wrapper.text()).toContain('ITEM-001');
    expect(wrapper.text()).toContain('1,500,000');
  });

  test('updates line quantity and selected IDs', async () => {
    const wrapper = mountTable();

    await wrapper.get('[aria-label="Order quantity for ITEM-001"]').setValue(12);
    await wrapper.get('[aria-label="Select ITEM-001"]').setValue(false);

    expect(wrapper.emitted('update:lines')[0][0][0].orderQty).toBe(12);
    expect(wrapper.emitted('update:selectedIds')[0][0]).toEqual([]);
  });
});
