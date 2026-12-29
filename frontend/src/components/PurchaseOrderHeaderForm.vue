<script setup>
import calendarIcon from '../assets/po-calendar.svg';

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(['update:modelValue']);

function updateField(field, value) {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  });
}
</script>

<template>
  <section class="card-panel po-header">
    <h3 class="form-section-title">PO Header</h3>
    <div class="po-header-fields">
      <div class="po-header-grid">
        <label class="po-field">
          <span>Vendor</span>
          <input
            :value="modelValue.vendorName"
            placeholder="Type..."
            required
            @input="updateField('vendorName', $event.target.value)"
          />
        </label>

        <label class="po-field">
          <span>Needed By date</span>
          <span class="po-date-input">
            <input
              :value="modelValue.neededByDate"
              type="date"
              aria-label="Needed By date"
              @input="updateField('neededByDate', $event.target.value)"
            />
            <img :src="calendarIcon" alt="" />
          </span>
        </label>

        <label class="po-field">
          <span>Currency</span>
          <input
            :value="modelValue.currency"
            placeholder="IDR..."
            disabled
            @input="updateField('currency', $event.target.value)"
          />
        </label>

        <label class="po-field">
          <span>Payment Terms</span>
          <input
            :value="modelValue.paymentTerms"
            placeholder="Type..."
            disabled
            @input="updateField('paymentTerms', $event.target.value)"
          />
        </label>
      </div>

      <label class="po-field po-notes">
        <span>Notes</span>
        <textarea
          :value="modelValue.notes"
          placeholder="Type..."
          disabled
          @input="updateField('notes', $event.target.value)"
        />
      </label>
      <p class="muted">Needed By is used when a line has no delivery date. Currency, payment terms, and notes are not supported by the PO API.</p>
    </div>
  </section>
</template>

<style scoped>
.po-header {
  padding: 24px;
  min-height: 288px;
}

.po-header .form-section-title {
  margin-bottom: 0;
}

.po-header-fields {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
}

.po-header-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24px;
}

.po-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.po-field > span:first-child {
  color: var(--text-muted);
  font-size: 13px;
}

.po-field input,
.po-field textarea {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--white);
  color: var(--text);
  font: inherit;
  font-size: 13px;
  padding: 10px 12px;
}

.po-field input {
  height: 45px;
}

.po-field input:focus,
.po-field textarea:focus {
  border-color: var(--primary);
  outline: none;
}

.po-date-input {
  position: relative;
}

.po-date-input input {
  padding-right: 42px;
}

.po-date-input img {
  position: absolute;
  top: 50%;
  right: 8px;
  width: 24px;
  height: 24px;
  pointer-events: none;
  transform: translateY(-50%);
}

.po-date-input input::-webkit-calendar-picker-indicator {
  opacity: 0;
}

.po-field textarea {
  min-height: 91px;
  resize: vertical;
}

@media (max-width: 900px) {
  .po-header {
    min-height: 0;
  }

  .po-header-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .po-header-grid {
    grid-template-columns: 1fr;
  }
}
</style>
