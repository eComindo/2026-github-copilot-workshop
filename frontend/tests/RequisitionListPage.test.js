import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import RequisitionListPage from '../src/pages/RequisitionListPage.vue';
import { api } from '../src/api.js';

vi.mock('../src/api.js', () => ({
  api: {
    listRequisitions: vi.fn(),
  },
}));

const RouterLinkStub = {
  props: ['to'],
  template: '<a><slot /></a>',
};

function mountPage() {
  return mount(RequisitionListPage, {
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
}

describe('RequisitionListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders requisitions returned by the list service', async () => {
    api.listRequisitions.mockResolvedValue({
      items: [{
        id: 'pr-1',
        prNumber: 'PR-2026-0001',
        requesterName: 'Rina',
        departmentName: 'Operations',
        title: 'Spare parts',
        status: 'APPROVED',
        neededByDate: '2026-06-15',
      }],
    });

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('PR-2026-0001');
    expect(wrapper.text()).toContain('Rina');
    expect(wrapper.text()).toContain('Spare parts');
    expect(wrapper.text()).toContain('APPROVED');
  });

  test('renders an API error instead of requisition rows', async () => {
    api.listRequisitions.mockRejectedValue(new Error('List unavailable'));

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.get('[role="alert"]').text()).toBe('List unavailable');
  });
});
