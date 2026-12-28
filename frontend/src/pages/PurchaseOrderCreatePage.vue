<script setup>
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import arrowBackIcon from '../assets/po-arrow-back.svg';
import PurchaseOrderHeaderForm from '../components/PurchaseOrderHeaderForm.vue';
import PurchaseOrderLineAllocationTable from '../components/PurchaseOrderLineAllocationTable.vue';

function createSampleLines() {
  return [
    {
      id: 'pr-001-1',
      prNumber: 'PR-001',
      prLine: 1,
      itemCode: 'ITEM-001',
      itemName: 'Bearing-6205',
      uom: 'PCS',
      requestedQty: 20,
      allocatedQty: 5,
      remainingQty: 15,
      orderQty: 10,
      deliveryAddress: '',
      deliveryDate: '',
      unitPrice: 150000,
    },
    {
      id: 'pr-001-2',
      prNumber: 'PR-001',
      prLine: 2,
      itemCode: 'ITEM-009',
      itemName: 'Grease High Temp',
      uom: 'TUBE',
      requestedQty: 12,
      allocatedQty: 0,
      remainingQty: 12,
      orderQty: 0,
      deliveryAddress: '',
      deliveryDate: '',
      unitPrice: 0,
    },
    {
      id: 'pr-004-1',
      prNumber: 'PR-004',
      prLine: 1,
      itemCode: 'ITEM-015',
      itemName: 'Bearing-6205',
      uom: 'PAIR',
      requestedQty: 50,
      allocatedQty: 10,
      remainingQty: 40,
      orderQty: 20,
      deliveryAddress: '',
      deliveryDate: '',
      unitPrice: 32000,
    },
  ];
}

const header = ref({
  vendorName: '',
  neededByDate: '',
  currency: '',
  paymentTerms: '',
  notes: '',
});
const lines = ref(createSampleLines());
const selectedIds = ref(lines.value.map((line) => line.id));
const errorMessage = ref('');
const statusMessage = ref('');

const selectedLines = computed(() =>
  lines.value.filter((line) => selectedIds.value.includes(line.id)),
);
const estimatedTotal = computed(() =>
  selectedLines.value.reduce((total, line) => total + line.orderQty * line.unitPrice, 0),
);
const formattedTotal = computed(() =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(estimatedTotal.value),
);

function refreshSampleLines() {
  lines.value = createSampleLines();
  selectedIds.value = lines.value.map((line) => line.id);
  errorMessage.value = '';
  statusMessage.value = '';
}

function validateForm() {
  if (!header.value.vendorName.trim()) {
    return 'Vendor is required.';
  }

  if (selectedLines.value.length === 0) {
    return 'Select at least one approved PR line.';
  }

  const invalidLine = selectedLines.value.find(
    (line) =>
      !Number.isFinite(line.orderQty) ||
      line.orderQty <= 0 ||
      line.orderQty > line.remainingQty ||
      !Number.isFinite(line.unitPrice) ||
      line.unitPrice < 0,
  );

  if (invalidLine) {
    return `Enter an order quantity between 0 and ${invalidLine.remainingQty} and a valid price for ${invalidLine.itemCode}.`;
  }

  return '';
}

function handleAction(action) {
  errorMessage.value = validateForm();
  statusMessage.value = '';

  if (errorMessage.value) {
    return;
  }

  statusMessage.value =
    action === 'draft'
      ? 'Draft details validated locally; nothing was saved.'
      : 'PO details validated locally; no API request was sent.';
}
</script>

<template>
  <section class="po-page">
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/" class="back-btn po-back-btn" aria-label="Back to dashboard">
          <img :src="arrowBackIcon" alt="" />
        </RouterLink>
        <div>
          <h2>Create Purchase Order</h2>
          <p class="muted">Pick approved PR lines and allocate order quantities</p>
        </div>
      </div>
    </div>

    <form class="po-form" novalidate @submit.prevent="handleAction('submit')">
      <PurchaseOrderHeaderForm v-model="header" />
      <PurchaseOrderLineAllocationTable
        v-model:lines="lines"
        v-model:selected-ids="selectedIds"
        @refresh="refreshSampleLines"
      />

      <section class="card-panel po-summary" aria-label="Purchase order summary">
        <div class="summary-metric">
          <span>Selected Lines</span>
          <strong>{{ selectedLines.length }}</strong>
        </div>
        <div class="summary-metric summary-total">
          <span>Estimated Total</span>
          <strong>{{ formattedTotal }}</strong>
        </div>
      </section>

      <p v-if="errorMessage" class="error po-feedback" role="alert">{{ errorMessage }}</p>
      <p v-if="statusMessage" class="muted po-feedback" role="status">{{ statusMessage }}</p>

      <div class="btn-group po-actions">
        <button class="btn btn-outline" type="button" @click="handleAction('draft')">
          Save As Draft
        </button>
        <button class="btn btn-primary" type="submit">Submit PO</button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.po-page .page-header {
  min-height: 59px;
  margin-bottom: 32px;
}

.po-page .page-header h2 {
  margin-bottom: 4px;
}

.po-back-btn {
  width: 45px;
  height: 45px;
}

.po-back-btn img {
  width: 24px;
  height: 24px;
}

.po-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 118px;
  margin-bottom: 32px;
}

.summary-metric {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.summary-metric span {
  font-size: 13px;
}

.summary-metric strong {
  font-size: 32px;
  font-weight: 600;
  letter-spacing: -1.6px;
  line-height: 1.2;
}

.summary-total {
  align-items: flex-end;
  text-align: right;
}

.po-feedback {
  margin: -20px 0 16px;
}

.po-actions {
  gap: 8px;
}

.po-actions .btn {
  min-height: 45px;
  border-radius: 30px;
  padding: 14px 24px;
}

.po-actions .btn-outline {
  background: var(--secondary, #fdb702);
  border: 0;
  color: var(--white);
}

@media (max-width: 760px) {
  .po-page .page-header-left {
    gap: 12px;
  }

  .po-page .page-header h2 {
    font-size: 21px;
  }

  .po-summary {
    min-height: 100px;
  }
}
</style>
