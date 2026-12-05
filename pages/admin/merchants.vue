<template>
  <div class="admin-merchants">
    <div class="page-header">
      <div>
        <h1>Merchant Management</h1>
        <p>View and manage all registered gas vendors on the platform.</p>
      </div>
      <div class="header-actions">
        <input 
          type="text" 
          v-model="searchQuery" 
          placeholder="Search merchants..." 
          class="search-input"
        />
        <button @click="showMap = !showMap" class="btn-toggle-map">
          {{ showMap ? 'Hide Map' : 'Show Map' }}
        </button>
      </div>
    </div>

    <!-- 👇 MAP VIEW -->
    <client-only v-if="showMap && !loading">
      <div class="map-container-wrapper">
        <ShopMap :shops="mappedShops" />
      </div>
    </client-only>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading merchants...</p>
    </div>

    <div v-else-if="error" class="error-box">
      ⚠️ {{ error }}
    </div>

    <div v-else class="table-container">
      <table>
        <thead>
          <tr>
            <th>Business Name</th>
            <th>Owner Details</th>
            <th>Subscription</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="merchant in filteredMerchants" :key="merchant.id">
            <td>
              <div class="business-cell">
                <strong>{{ merchant.business_name }}</strong>
                <span class="tier-badge" v-if="merchant.tier_name">{{ merchant.tier_name }}</span>
              </div>
            </td>
            <td>
              <div class="owner-cell">
                <span>{{ merchant.owner_name }}</span>
                <small>{{ merchant.email }}</small>
                <small>{{ merchant.owner_phone }}</small>
              </div>
            </td>
            <td>
              <span :class="['badge', merchant.subscription_status]">
                {{ merchant.subscription_status.toUpperCase() }}
              </span>
            </td>
            <td>
              <span :class="['badge', merchant.status]">
                {{ merchant.status.toUpperCase() }}
              </span>
            </td>
            <td>
              <div class="action-buttons">
                <button 
                  @click="toggleStatus(merchant)" 
                  :class="['btn-action', merchant.status === 'active' ? 'btn-suspend' : 'btn-activate']"
                >
                  {{ merchant.status === 'active' ? 'Suspend' : 'Activate' }}
                </button>
                <button 
                  @click="deleteMerchant(merchant)" 
                  class="btn-action btn-delete"
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="filteredMerchants.length === 0">
            <td colspan="5" class="empty-state">No merchants found matching your search.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
// 👇 1. Import the map component
import ShopMap from '@/components/ShopMap.vue';

export default {
  layout: 'admin',
  components: {
    ShopMap // 👈 2. Register it
  },
  data() {
    return {
      loading: true,
      error: null,
      merchants: [],
      searchQuery: '',
      showMap: false // 👈 3. Add state to toggle map
    };
  },
  computed: {
    filteredMerchants() {
      if (!this.searchQuery) return this.merchants;
      const query = this.searchQuery.toLowerCase();
      return this.merchants.filter(m => 
        m.business_name.toLowerCase().includes(query) || 
        m.owner_name.toLowerCase().includes(query) ||
        m.email.toLowerCase().includes(query)
      );
    },
    // 👇 4. Format merchant data so ShopMap can read it
    mappedShops() {
      return this.merchants
        .filter(m => m.latitude && m.longitude)
        .map(m => ({
          id: m.shop_id,
          shop_name: m.shop_name || m.business_name,
          latitude: Number(m.latitude),
          longitude: Number(m.longitude),
          address_text: m.owner_name
        }));
    }
  },
  async mounted() {
    await this.fetchMerchants();
  },
  methods: {
    async fetchMerchants() {
      this.loading = true;
      try {
        const token = localStorage.getItem('adminToken');
        if (!token) return this.$router.push('/admin-login');

        const res = await this.$axios.get('admin/merchants', {
          headers: { Authorization: `Bearer ${token}` }
        });
        this.merchants = res.data;
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          localStorage.removeItem('adminToken');
          this.$router.push('/admin-login');
        } else {
          this.error = "Failed to load merchants.";
        }
      } finally {
        this.loading = false;
      }
    },
    // ... (Keep your toggleStatus and deleteMerchant methods exactly as they are)
    async toggleStatus(merchant) {
      const newStatus = merchant.status === 'active' ? 'suspended' : 'active';
      if (!confirm(`Are you sure you want to mark ${merchant.business_name} as ${newStatus}?`)) return;

      try {
        const token = localStorage.getItem('adminToken');
        await this.$axios.patch(`admin/merchants/${merchant.id}`, 
          { status: newStatus },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        merchant.status = newStatus;
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to update status.');
      }
    },
    async deleteMerchant(merchant) {
      if (!confirm(`WARNING: Are you sure you want to permanently delete ${merchant.business_name}?`)) return;

      try {
        const token = localStorage.getItem('adminToken');
        await this.$axios.delete(`admin/merchants/${merchant.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        this.merchants = this.merchants.filter(m => m.id !== merchant.id);
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to delete merchant.');
      }
    }
  }
};
</script>

<style scoped>
/* Keep your existing styles */
.admin-merchants { width: 100%; }
.page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 32px; flex-wrap: wrap; gap: 16px; }
.page-header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; letter-spacing: -0.5px; }
.page-header p { color: #64748b; margin: 0; font-size: 1rem; }

.header-actions { display: flex; gap: 12px; align-items: center; }
.search-input { padding: 12px 16px; border: 1px solid #e2e8f0; border-radius: 10px; font-size: 0.95rem; outline: none; width: 260px; background: #fff; transition: border-color 0.2s; }
.search-input:focus { border-color: #F97316; }

/* 👇 5. Add styles for the map button and container */
.btn-toggle-map {
  background: #1E293B;
  color: #fff;
  border: none;
  padding: 12px 16px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
  transition: background 0.2s;
  white-space: nowrap;
}
.btn-toggle-map:hover { background: #0F172A; }

.map-container-wrapper {
  width: 100%;
  height: 400px;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  margin-bottom: 24px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}
.map-container-wrapper :deep(.map-container) { height: 100%; border: none; border-radius: 0; }

/* ... (Keep your existing table styles) ... */
.table-container { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02); }
table { width: 100%; border-collapse: collapse; text-align: left; }
th { background: #f8fafc; padding: 16px; font-size: 0.8rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 800; border-bottom: 1px solid #e2e8f0; }
td { padding: 16px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
tr:hover td { background: #f8fafc; }
tr:last-child td { border-bottom: none; }
.business-cell { display: flex; flex-direction: column; gap: 4px; align-items: flex-start; }
.business-cell strong { font-size: 1rem; color: #1E293B; }
.tier-badge { font-size: 0.7rem; background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 6px; font-weight: 800; text-transform: uppercase; }
.owner-cell { display: flex; flex-direction: column; gap: 2px; }
.owner-cell span { font-weight: 600; color: #1E293B; font-size: 0.95rem; }
.owner-cell small { color: #64748b; font-size: 0.85rem; }
.badge { padding: 6px 12px; border-radius: 8px; font-size: 0.75rem; font-weight: 800; letter-spacing: 0.5px; display: inline-block; }
.badge.active { background: #dcfce7; color: #15803d; }
.badge.trial { background: #fef3c7; color: #b45309; }
.badge.suspended { background: #fee2e2; color: #b91c1c; }
.badge.expired { background: #f3f4f6; color: #4b5563; }
.action-buttons { display: flex; gap: 8px; }
.btn-action { padding: 8px 12px; border-radius: 8px; font-size: 0.8rem; font-weight: 700; border: none; cursor: pointer; transition: opacity 0.2s; }
.btn-action:hover { opacity: 0.8; }
.btn-suspend { background: #fef3c7; color: #b45309; }
.btn-activate { background: #dcfce7; color: #15803d; }
.btn-delete { background: #fee2e2; color: #b91c1c; }
.empty-state { text-align: center; padding: 40px; color: #64748b; font-style: italic; }
.loading-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-box { background: #fee2e2; color: #991b1b; padding: 16px; border-radius: 12px; font-weight: 600; }
@media (max-width: 768px) { .header-actions { flex-direction: column; width: 100%; } .search-input, .btn-toggle-map { width: 100%; } .table-container { overflow-x: auto; } table { min-width: 800px; } }
</style>