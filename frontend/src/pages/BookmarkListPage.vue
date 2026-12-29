<template>
  <section>
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/" class="back-btn" title="Back to Dashboard">&#8592;</RouterLink>
        <div>
          <h2>Bookmarks</h2>
          <p class="muted">Saved purchase requisitions and purchase orders</p>
        </div>
      </div>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

    <form class="card-panel" @submit.prevent="addBookmark">
      <p class="form-section-title">Add Bookmark</p>
      <div class="form-row">
        <div class="form-group">
          <label for="add-type">Document Type</label>
          <select id="add-type" v-model="newBookmark.docType" @change="loadDocuments">
            <option value="PR">Purchase Requisition</option>
            <option value="PO">Purchase Order</option>
          </select>
        </div>
        <div class="form-group">
          <label for="add-document">Document</label>
          <select id="add-document" v-model="newBookmark.docId" required>
            <option value="" disabled>Select...</option>
            <option v-for="doc in documents" :key="doc.id" :value="doc.id">{{ doc.label }}</option>
          </select>
        </div>
      </div>
      <div class="btn-group">
        <button class="btn btn-primary" type="submit">Add Bookmark</button>
      </div>
    </form>

    <div class="card-panel">
      <p class="form-section-title">Filter</p>
      <div class="form-row">
        <div class="form-group">
          <label for="filter-search">Search</label>
          <input id="filter-search" v-model="filters.search" placeholder="Number, title or vendor" @input="loadBookmarks" />
        </div>
        <div class="form-group">
          <label for="filter-type">Type</label>
          <select id="filter-type" v-model="filters.type" @change="loadBookmarks">
            <option value="">All</option>
            <option value="PR">PR</option>
            <option value="PO">PO</option>
          </select>
        </div>
        <div class="form-group">
          <label for="filter-status">Status</label>
          <select id="filter-status" v-model="filters.status" @change="loadBookmarks">
            <option value="">All</option>
            <option value="DRAFT">DRAFT</option>
            <option value="SUBMITTED">SUBMITTED</option>
            <option value="APPROVED">APPROVED</option>
          </select>
        </div>
      </div>
    </div>

    <div class="card-panel">
      <table>
        <thead>
          <tr>
            <th style="width:50px">Saved</th>
            <th>Type</th>
            <th>Number</th>
            <th>Title / Vendor</th>
            <th>Status</th>
            <th>Bookmarked On</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td><BookmarkButton active @toggle="removeBookmark(item)" /></td>
            <td>{{ item.docType }}</td>
            <td>
              <RouterLink v-if="item.docType === 'PR'" :to="`/requisitions/${item.docId}`">{{ item.docNumber }}</RouterLink>
              <span v-else>{{ item.docNumber }}</span>
            </td>
            <td>{{ item.summary }}</td>
            <td>
              <span class="status-badge" :class="item.status.toLowerCase()">{{ item.status }}</span>
            </td>
            <td>{{ new Date(item.createdAt).toLocaleDateString() }}</td>
          </tr>
          <tr v-if="items.length === 0">
            <td colspan="6" class="muted">No bookmarks found</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '../api';
import BookmarkButton from '../components/BookmarkButton.vue';

const items = ref([]);
const documents = ref([]);
const errorMessage = ref('');
const filters = reactive({ search: '', type: '', status: '' });
const newBookmark = reactive({ docType: 'PR', docId: '' });
let latestRequest = 0;

const run = async (action) => {
  errorMessage.value = '';
  try {
    await action();
  } catch (error) {
    errorMessage.value = error.message;
  }
};

const loadBookmarks = () =>
  run(async () => {
    const request = ++latestRequest;
    const payload = await api.listBookmarks(filters);
    // Ignore responses that arrive after a newer filter change
    if (request === latestRequest) items.value = payload.items;
  });

const loadDocuments = () =>
  run(async () => {
    const { docType } = newBookmark;
    newBookmark.docId = '';
    documents.value = [];
    const payload = docType === 'PR' ? await api.listRequisitions() : await api.listPurchaseOrders();
    if (docType !== newBookmark.docType) return;
    documents.value = payload.items.map((doc) => ({
      id: doc.id,
      label: docType === 'PR' ? `${doc.prNumber} - ${doc.title}` : `${doc.poNumber} - ${doc.vendorName}`,
    }));
  });

const addBookmark = () =>
  run(async () => {
    await api.addBookmark(newBookmark.docType, newBookmark.docId);
    newBookmark.docId = '';
    await loadBookmarks();
  });

const removeBookmark = (item) =>
  run(async () => {
    await api.removeBookmark(item.docType, item.docId);
    await loadBookmarks();
  });

onMounted(async () => {
  await loadDocuments();
  await loadBookmarks();
});
</script>
