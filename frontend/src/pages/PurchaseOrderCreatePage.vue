<script setup>
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '../api';
import arrowBackIcon from '../assets/po-arrow-back.svg';
import PurchaseOrderHeaderForm from '../components/PurchaseOrderHeaderForm.vue';
import PurchaseOrderLineAllocationTable from '../components/PurchaseOrderLineAllocationTable.vue';

const header = ref({
  vendorName: '',
  neededByDate: '',
  currency: '',
  paymentTerms: '',
  notes: '',
});
const lines = ref([]);
const selectedIds = ref([]);
const errorMessage = ref('');
const statusMessage = ref('');
const loading = ref(false);
const saving = ref(false);
const savedOrder = ref(null);

const selectedLines = computed(() =>
  lines.value.filter((line) => selectedIds.value.includes(line.id)),
);
const estimatedTotal = computed(() =>
  selectedLines.value.reduce((total, line) => total + line.orderQty * line.unitPrice, 0),
);
const formattedTotal = computed(() =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(estimatedTotal.value),
);

async function refreshOpenLines() {
  if (loading.value || saving.value || savedOrder.value) return;
  loading.value = true;
  errorMessage.value = '';
  statusMessage.value = '';
  try {
    const { items } = await api.listRequisitions();
    const approved = items.filter((item) => item.status === 'APPROVED');
    const results = await Promise.all(approved.map((item) => api.getRequisitionOpenLines(item.id)));
    lines.value = results
      .filter((result) => result.requisition.status === 'APPROVED')
      .flatMap(({ requisition, openLines }) => openLines.map((line) => ({
        id: line.id,
        prNumber: requisition.prNumber,
        prLine: line.lineNo,
        itemCode: line.itemCode,
        itemName: line.itemName,
        uom: line.uom,
        siteCode: line.siteCode,
        requestedQty: line.qtyRequested,
        allocatedQty: line.qtyAllocated,
        remainingQty: line.qtyOpenForPo,
        orderQty: 0,
        deliveryDate: line.requiredDate ? line.requiredDate.slice(0, 10) : '',
        unitPrice: line.estUnitPrice,
      })));
    selectedIds.value = [];
  } catch (error) {
    errorMessage.value = `Unable to load open PR lines: ${error.message}`;
  } finally {
    loading.value = false;
  }
}

function validateForm() {
  if (!header.value.vendorName.trim()) {
    return 'Vendor is required.';
  }

  if (selectedLines.value.length === 0) {
    return 'Select at least one approved PR line.';
  }

  const invalidPrecision = selectedLines.value.find(
    (line) => Number.isFinite(line.orderQty) && Number(line.orderQty.toFixed(2)) !== line.orderQty,
  );
  if (invalidPrecision) {
    return `Order quantity for ${invalidPrecision.itemCode} must have at most 2 decimal places.`;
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

async function handleAction(action) {
  if (loading.value || saving.value || savedOrder.value?.status === 'SUBMITTED') return;
  errorMessage.value = savedOrder.value ? '' : validateForm();
  statusMessage.value = '';

  if (errorMessage.value) {
    return;
  }

  saving.value = true;
  try {
    if (!savedOrder.value) {
      savedOrder.value = await api.createPurchaseOrder({
        vendorName: header.value.vendorName.trim(),
        lines: selectedLines.value.map((line) => ({
          prLineId: line.id,
          itemCode: line.itemCode,
          itemName: line.itemName,
          qtyOrdered: line.orderQty,
          uom: line.uom,
          unitPrice: line.unitPrice,
          siteCode: line.siteCode,
          requiredDate: line.deliveryDate || header.value.neededByDate || null,
        })),
      });
    }

    if (action === 'submit') {
      savedOrder.value = await api.submitPurchaseOrder(savedOrder.value.id);
    }
    statusMessage.value = `Purchase order ${savedOrder.value.poNumber} ${savedOrder.value.status === 'SUBMITTED' ? 'submitted' : 'saved as draft'}.`;
  } catch (error) {
    errorMessage.value = savedOrder.value
      ? `Purchase order ${savedOrder.value.poNumber} was saved as a draft, but submission failed: ${error.message}`
      : error.message;
  } finally {
    saving.value = false;
  }
}

onMounted(refreshOpenLines);
</script>

<template>
  <section class="po-page">
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/purchase-orders" class="back-btn po-back-btn" aria-label="Back to purchase orders">
          <img :src="arrowBackIcon" alt="" />
        </RouterLink>
        <div>
          <h2>Create Purchase Order</h2>
          <p class="muted">Pick approved PR lines and allocate order quantities</p>
        </div>
      </div>
    </div>

    <form class="po-form" novalidate @submit.prevent="handleAction('submit')">
      <fieldset class="po-fields" :disabled="loading || saving || !!savedOrder">
        <PurchaseOrderHeaderForm v-model="header" />
        <PurchaseOrderLineAllocationTable
          v-model:lines="lines"
          v-model:selected-ids="selectedIds"
          @refresh="refreshOpenLines"
        />
      </fieldset>
      <p v-if="loading" class="muted" role="status">Loading approved PR lines...</p>
      <p v-else-if="!lines.length && !errorMessage" class="muted">No approved PR lines are available.</p>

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
      <p v-if="savedOrder"><RouterLink :to="`/purchase-orders/${savedOrder.id}`">View purchase order</RouterLink></p>

      <div class="btn-group po-actions">
        <button class="btn btn-outline" type="button" :disabled="loading || saving || !!savedOrder" @click="handleAction('draft')">
          Save As Draft
        </button>
        <button class="btn btn-primary" type="submit" :disabled="loading || saving || savedOrder?.status === 'SUBMITTED'">
          {{ savedOrder ? 'Submit Saved Draft' : 'Submit PO' }}
        </button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.po-fields {
  padding: 0;
  margin: 0;
  border: 0;
  min-width: 0;
}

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
