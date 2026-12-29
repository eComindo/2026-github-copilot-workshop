<template>
  <section>
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/" class="back-btn" title="Back to Dashboard">&#8592;</RouterLink>
        <div>
          <h2>Purchase Requisitions</h2>
          <p class="muted">All purchase requisition records</p>
        </div>
      </div>
      <RouterLink class="btn btn-outline" to="/requisitions/new">+ New PR</RouterLink>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

    <div class="card-panel">
      <table>
        <thead>
          <tr>
            <th style="width:50px">Saved</th>
            <th>PR Number</th>
            <th>Requester</th>
            <th>Department</th>
            <th>Title</th>
            <th>Status</th>
            <th>Needed By</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td>
              <BookmarkButton :active="bookmarkedIds.has(item.id)" @toggle="toggleBookmark(item.id)" />
            </td>
            <td><RouterLink :to="`/requisitions/${item.id}`">{{ item.prNumber }}</RouterLink></td>
            <td>{{ item.requesterName }}</td>
            <td>{{ item.departmentName }}</td>
            <td>{{ item.title }}</td>
            <td>
              <span class="status-badge" :class="item.status.toLowerCase()">{{ item.status }}</span>
            </td>
            <td>{{ item.neededByDate || '-' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '../api';
import BookmarkButton from '../components/BookmarkButton.vue';

const items = ref([]);
const errorMessage = ref('');
const bookmarkedIds = ref(new Set());

async function loadBookmarks() {
  const payload = await api.listBookmarks({ type: 'PR' });
  bookmarkedIds.value = new Set(payload.items.map((item) => item.docId));
}

async function toggleBookmark(id) {
  errorMessage.value = '';
  try {
    if (bookmarkedIds.value.has(id)) {
      await api.removeBookmark('PR', id);
    } else {
      await api.addBookmark('PR', id);
    }
    await loadBookmarks();
  } catch (error) {
    errorMessage.value = error.message;
  }
}

onMounted(async () => {
  try {
    const payload = await api.listRequisitions();
    items.value = payload.items;
    await loadBookmarks();
  } catch (error) {
    errorMessage.value = error.message;
  }
});
</script>
