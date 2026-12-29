<template>
  <button
    type="button"
    class="bookmark-btn"
    :class="{ active }"
    :title="active ? 'Remove bookmark' : 'Add bookmark'"
    :aria-label="active ? 'Remove bookmark' : 'Add bookmark'"
    :aria-pressed="active"
    @click="$emit('toggle')"
  >
    <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M4 1.5h8a.5.5 0 0 1 .5.5v12.5L8 11.5l-4.5 3V2a.5.5 0 0 1 .5-.5z"
        :fill="active ? 'currentColor' : 'none'"
        stroke="currentColor"
        stroke-width="1.3"
        stroke-linejoin="round"
      />
    </svg>
  </button>
</template>

<script setup>
defineProps({ active: Boolean });
defineEmits(['toggle']);
</script>

<style scoped>
.bookmark-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--white);
  color: var(--text-muted);
  cursor: pointer;
}
.bookmark-btn.active {
  border-color: var(--primary);
  color: var(--primary);
}
</style>
