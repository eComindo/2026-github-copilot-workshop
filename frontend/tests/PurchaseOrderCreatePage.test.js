import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';
import PurchaseOrderCreatePage from '../src/pages/PurchaseOrderCreatePage.vue';

const RouterLinkStub = {
  props: ['to'],
  template: '<a><slot /></a>',
};

function mountPage() {
  return mount(PurchaseOrderCreatePage, {
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
}

describe('PurchaseOrderCreatePage', () => {
  test('renders the PO form and sample line summary', () => {
    const wrapper = mountPage();

    expect(wrapper.text()).toContain('Create Purchase Order');
    expect(wrapper.text()).toContain('Approved PR Lines');
    expect(wrapper.text()).toContain('Estimated Total');
  });

  test('requires a vendor before submitting', async () => {
    const wrapper = mountPage();

    await wrapper.get('form').trigger('submit');

    expect(wrapper.get('[role="alert"]').text()).toBe('Vendor is required.');
  });

  test('rejects an order quantity above the remaining quantity', async () => {
    const wrapper = mountPage();
    await wrapper.get('input[placeholder="Type..."]').setValue('PT Supplier');
    await wrapper.get('[aria-label="Order quantity for ITEM-001"]').setValue(16);

    await wrapper.get('form').trigger('submit');

    expect(wrapper.get('[role="alert"]').text()).toContain(
      'Enter an order quantity between 0 and 15',
    );
  });

  test('shows a success status for a valid draft', async () => {
    const wrapper = mountPage();
    await wrapper.get('input[placeholder="Type..."]').setValue('PT Supplier');
    await wrapper.get('[aria-label="Order quantity for ITEM-009"]').setValue(1);

    const draftButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('Save As Draft'));
    await draftButton.trigger('click');

    expect(wrapper.get('[role="status"]').text()).toBe(
      'Draft details validated locally; nothing was saved.',
    );
  });
});
