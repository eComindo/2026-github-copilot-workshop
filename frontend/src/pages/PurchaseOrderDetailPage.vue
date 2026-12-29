<script setup>
import { ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '../api';

const props = defineProps({
  id: { type: String, required: true },
});

const order = ref(null);
const loading = ref(true);
const submitting = ref(false);
const errorMessage = ref('');
let requestVersion = 0;

watch(() => props.id, async (id, previousId, onCleanup) => {
  requestVersion += 1;
  let active = true;
  onCleanup(() => { active = false; });
  order.value = null;
  loading.value = true;
  submitting.value = false;
  errorMessage.value = '';
  try {
    const result = await api.getPurchaseOrder(id);
    if (active) order.value = result;
  } catch (error) {
    if (active) errorMessage.value = error.message;
  } finally {
    if (active) loading.value = false;
  }
}, { immediate: true });

async function submitOrder() {
  if (submitting.value || order.value?.status !== 'DRAFT') return;
  const id = props.id;
  const version = requestVersion;
  submitting.value = true;
  errorMessage.value = '';
  try {
    const result = await api.submitPurchaseOrder(id);
    if (requestVersion === version) order.value = result;
  } catch (error) {
    if (requestVersion === version) errorMessage.value = error.message;
  } finally {
    if (requestVersion === version) submitting.value = false;
  }
}
</script>

<template>
  <section>
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/purchase-orders" class="back-btn" title="Back to list" aria-label="Back to purchase orders">&#8592;</RouterLink>
        <div>
          <h2>Detail Purchase Order</h2>
          <p class="muted">{{ order?.poNumber || '-' }} &mdash; Purchase Order information detail</p>
        </div>
      </div>
      <button v-if="order?.status === 'DRAFT'" class="btn btn-primary" :disabled="submitting" @click="submitOrder">
        {{ submitting ? 'Submitting...' : 'Submit PO' }}
      </button>
    </div>

    <p v-if="loading" class="muted" role="status">Loading purchase order...</p>
    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <template v-if="order">
      <div class="card-panel">
        <p class="form-section-title">PO Header</p>
        <div class="form-row">
          <div class="form-group">
            <label>PO Number</label>
            <span>{{ order.poNumber }}</span>
          </div>
          <div class="form-group">
            <label>Vendor</label>
            <span>{{ order.vendorName }}</span>
          </div>
          <div class="form-group">
            <label>Status</label>
            <span><span class="status-badge" :class="order.status.toLowerCase()">{{ order.status }}</span></span>
          </div>
          <div class="form-group">
            <label>Created</label>
            <span>{{ order.createdAt ? new Date(order.createdAt).toLocaleString() : '-' }}</span>
          </div>
          <div class="form-group">
            <label>Updated</label>
            <span>{{ order.updatedAt ? new Date(order.updatedAt).toLocaleString() : '-' }}</span>
          </div>
        </div>
      </div>

      <div class="card-panel table-scroll">
        <p class="form-section-title">PO Lines</p>
        <p v-if="!order.lines.length" class="muted">No purchase order lines found.</p>
        <table v-else>
          <thead>
            <tr>
              <th>Line</th>
              <th>Item Code</th>
              <th>Item Name</th>
              <th>Ordered</th>
              <th>Received</th>
              <th>Open for GR</th>
              <th>UOM</th>
              <th>Unit Price</th>
              <th>Site</th>
              <th>Required Date</th>
              <th>PR Allocations</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="line in order.lines" :key="line.id">
              <td>{{ line.lineNo }}</td>
              <td>{{ line.itemCode }}</td>
              <td>{{ line.itemName }}</td>
              <td>{{ line.qtyOrdered }}</td>
              <td>{{ line.qtyReceived }}</td>
              <td>{{ line.qtyOpenForGr }}</td>
              <td>{{ line.uom }}</td>
              <td>{{ line.unitPrice }}</td>
              <td>{{ line.siteCode }}</td>
              <td>{{ line.requiredDate ? line.requiredDate.slice(0, 10) : '-' }}</td>
              <td>
                <div v-for="allocation in line.allocations" :key="allocation.prLineId">
                  {{ allocation.prNumber }}: {{ allocation.allocatedQty }}
                </div>
                <span v-if="!line.allocations.length">-</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

<style scoped>
.table-scroll {
  overflow-x: auto;
}
</style>
