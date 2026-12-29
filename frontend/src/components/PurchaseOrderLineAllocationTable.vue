<script setup>
import calendarIcon from '../assets/po-calendar.svg';

const props = defineProps({
  lines: {
    type: Array,
    required: true,
  },
  selectedIds: {
    type: Array,
    required: true,
  },
});

const emit = defineEmits(['update:lines', 'update:selectedIds', 'refresh']);

function updateLine(index, field, value) {
  const updatedLines = props.lines.map((line, lineIndex) =>
    lineIndex === index ? { ...line, [field]: value } : line,
  );
  emit('update:lines', updatedLines);
}

function toggleLine(id, checked) {
  const selectedIds = checked
    ? [...props.selectedIds, id]
    : props.selectedIds.filter((selectedId) => selectedId !== id);
  emit('update:selectedIds', selectedIds);
}

function formatAmount(amount) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount || 0);
}
</script>

<template>
  <section class="card-panel allocation-card">
    <div class="allocation-heading">
      <h3>Approved PR Lines</h3>
      <button class="btn btn-outline refresh-button" type="button" @click="emit('refresh')">
        Refresh Open Lines
      </button>
    </div>

    <p class="muted">Delivery address is not supported by the PO API. Site is inherited from the PR line.</p>
    <div class="table-scroll">
      <table class="allocation-table">
        <thead>
          <tr>
            <th scope="col">Select</th>
            <th scope="col">PR No</th>
            <th scope="col">PR<br />Line</th>
            <th scope="col">Item Code</th>
            <th scope="col">Item Name</th>
            <th scope="col">UOM</th>
            <th scope="col">Requested<br />QTY</th>
            <th scope="col">Allocated<br />QTY</th>
            <th scope="col">Remaining<br />QTY</th>
            <th scope="col">Order<br />QTY</th>
            <th scope="col">Delivery<br />Address</th>
            <th scope="col">Delivery Date</th>
            <th scope="col">Unit Price</th>
            <th scope="col">Line Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(line, index) in lines" :key="line.id">
            <td>
              <input
                class="line-checkbox"
                type="checkbox"
                :checked="selectedIds.includes(line.id)"
                :aria-label="`Select ${line.itemCode}`"
                @change="toggleLine(line.id, $event.target.checked)"
              />
            </td>
            <td>{{ line.prNumber }}</td>
            <td>{{ line.prLine }}</td>
            <td>{{ line.itemCode }}</td>
            <td>{{ line.itemName }}</td>
            <td>{{ line.uom }}</td>
            <td>{{ line.requestedQty }}</td>
            <td>{{ line.allocatedQty }}</td>
            <td>{{ line.remainingQty }}</td>
            <td>
              <input
                class="allocation-input"
                type="number"
                min="0"
                step="0.01"
                :max="line.remainingQty"
                :value="line.orderQty"
                :aria-label="`Order quantity for ${line.itemCode}`"
                @input="updateLine(index, 'orderQty', Number($event.target.value))"
              />
            </td>
            <td>
              <input
                class="allocation-input"
                type="text"
                placeholder="Type..."
                :value="line.deliveryAddress"
                :aria-label="`Delivery address for ${line.itemCode}`"
                disabled
                title="Delivery address is not supported by the PO API"
                @input="updateLine(index, 'deliveryAddress', $event.target.value)"
              />
            </td>
            <td>
              <span class="date-input">
                <input
                  class="allocation-input"
                  type="date"
                  :value="line.deliveryDate"
                  :aria-label="`Delivery date for ${line.itemCode}`"
                  @input="updateLine(index, 'deliveryDate', $event.target.value)"
                />
                <img :src="calendarIcon" alt="" />
              </span>
            </td>
            <td>
              <input
                class="allocation-input"
                type="number"
                min="0"
                step="0.01"
                :value="line.unitPrice"
                :aria-label="`Unit price for ${line.itemCode}`"
                @input="updateLine(index, 'unitPrice', Number($event.target.value))"
              />
            </td>
            <td>{{ formatAmount(line.orderQty * line.unitPrice) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.allocation-card {
  padding: 24px;
}

.allocation-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}

.allocation-heading h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.refresh-button {
  min-height: 45px;
  border-radius: 30px;
  padding: 14px 24px;
  white-space: nowrap;
}

.table-scroll {
  overflow-x: auto;
  border-radius: 10px;
}

.allocation-table {
  min-width: 1180px;
  table-layout: fixed;
}

.allocation-table th,
.allocation-table td {
  font-size: 13px;
}

.allocation-table th {
  height: 55px;
  padding: 10px;
  font-size: 13px;
  line-height: 1.25;
}

.allocation-table td {
  padding: 4px 10px;
}

.allocation-table th:nth-child(1),
.allocation-table td:nth-child(1) { width: 57px; }
.allocation-table th:nth-child(2),
.allocation-table td:nth-child(2) { width: 70px; }
.allocation-table th:nth-child(3),
.allocation-table td:nth-child(3) { width: 47px; }
.allocation-table th:nth-child(4),
.allocation-table td:nth-child(4) { width: 85px; }
.allocation-table th:nth-child(5),
.allocation-table td:nth-child(5) { width: 105px; }
.allocation-table th:nth-child(6),
.allocation-table td:nth-child(6) { width: 58px; }
.allocation-table th:nth-child(7),
.allocation-table td:nth-child(7) { width: 89px; }
.allocation-table th:nth-child(8),
.allocation-table td:nth-child(8) { width: 82px; }
.allocation-table th:nth-child(9),
.allocation-table td:nth-child(9) { width: 89px; }
.allocation-table th:nth-child(10),
.allocation-table td:nth-child(10) { width: 95px; }
.allocation-table th:nth-child(11),
.allocation-table td:nth-child(11) { width: 115px; }
.allocation-table th:nth-child(12),
.allocation-table td:nth-child(12) { width: 115px; }
.allocation-table th:nth-child(13),
.allocation-table td:nth-child(13) { width: 115px; }
.allocation-table th:nth-child(14),
.allocation-table td:nth-child(14) { width: 115px; }

.line-checkbox {
  width: 16px;
  height: 16px;
  margin: 0;
  appearance: none;
  border: 1px solid var(--border);
  border-radius: 4px;
  cursor: pointer;
  vertical-align: middle;
}

.line-checkbox:checked {
  border: 0;
  background: url('../assets/po-checkbox-checked.svg') center / 16px 16px no-repeat;
}

.line-checkbox:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.allocation-input {
  width: 100%;
  height: 45px;
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--white);
  color: var(--text);
  font: inherit;
  font-size: 13px;
  padding: 10px;
}

.allocation-input:focus {
  border-color: var(--primary);
  outline: none;
}

.allocation-input::-webkit-calendar-picker-indicator {
  opacity: 0;
}

.date-input {
  display: block;
  position: relative;
}

.date-input img {
  position: absolute;
  top: 50%;
  right: 6px;
  width: 24px;
  height: 24px;
  pointer-events: none;
  transform: translateY(-50%);
}

@media (max-width: 760px) {
  .allocation-heading {
    align-items: flex-start;
  }
}
</style>
