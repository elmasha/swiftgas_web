<template>
  <div class="vendor-orders">
    <!-- Header -->
    <div class="header">
      <div>
        <h1>Incoming Orders</h1>
        <p class="subtitle">Manage and track your customer deliveries.</p>
      </div>
      <button @click="loadOrders" class="btn-refresh" :disabled="loading">
        <span class="refresh-icon" :class="{ 'spinning': loading }">🔄</span> 
        {{ loading ? 'Refreshing' : 'Refresh' }}
      </button>
    </div>

    <!-- Filter Tabs -->
    <div class="tabs-container">
      <div class="tabs">
        <button 
          v-for="tab in tabs" 
          :key="tab.id"
          :class="['tab-btn', { 'active': activeTab === tab.id }]"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
          <span class="tab-count" v-if="getCount(tab.id) > 0">{{ getCount(tab.id) }}</span>
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading && orders.length === 0" class="loading-state">
      <div class="spinner"></div>
      <p>Loading orders...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="error-state">
      <div class="error-icon">⚠️</div>
      <h3>Failed to load orders</h3>
      <p>{{ error }}</p>
      <button @click="loadOrders" class="btn-retry">Try Again</button>
    </div>

    <!-- Empty State (No orders at all) -->
    <div v-else-if="orders.length === 0" class="empty-state">
      <div class="empty-icon">📦</div>
      <h3>No orders yet</h3>
      <p>When customers place orders, they will appear here.</p>
    </div>

    <!-- Empty State (Filtered) -->
    <div v-else-if="filteredOrders.length === 0" class="empty-state compact">
      <p>No {{ activeTab }} orders found.</p>
      <button @click="activeTab = 'new'" class="btn-ghost">View New Orders</button>
    </div>

    <!-- Orders List -->
    <div v-else class="orders-list">
      <div 
        v-for="order in filteredOrders" 
        :key="order.id" 
        class="order-card"
        @click="$router.push(`/vendor/manage-order?id=${order.id}`)"
      >
        <!-- Card Header -->
        <div class="order-header">
          <div class="order-id-wrap">
            <span class="order-id">Order #{{ order.id.substring(0, 8) }}</span>
            <span class="order-date">{{ formatDate(order.created_at) }}</span>
          </div>
          <span :class="['status-badge', order.status.toLowerCase()]">
            {{ formatStatus(order.status) }}
          </span>
        </div>

        <!-- Order Body -->
        <div class="order-body">
          <!-- Left: Details -->
          <div class="order-details">
            <div class="detail-group">
              <span class="detail-label">Items</span>
              <span class="detail-value">
                {{ getItemsSummary(order) }}
              </span>
            </div>
            <div class="detail-group">
              <span class="detail-label">Delivery To</span>
              <span class="detail-value address-text">📍 {{ truncate(order.address_text, 30) || 'N/A' }}</span>
            </div>
          </div>

          <!-- Right: Total & Action -->
          <div class="order-summary">
            <span class="total-label">Total</span>
            <span class="total-value">KES {{ formatMoney(calculateTotal(order)) }}</span>
            <div class="action-indicator">
              Manage Order <span class="arrow">→</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  layout: 'vendor',
  data() {
    return {
      orders: [],
      loading: true,
      error: null,
      activeTab: 'new',
      tabs: [
        { id: 'new', label: 'New Orders' },
        { id: 'active', label: 'In Progress' },
        { id: 'completed', label: 'Completed' }
      ]
    }
  },
  computed: {
    filteredOrders() {
      return this.orders.filter(order => {
        const s = order.status.toLowerCase();
        if (this.activeTab === 'new') {
          return ['placed', 'fee_paid'].includes(s);
        }
        if (this.activeTab === 'active') {
          return ['accepted', 'processing', 'dispatched'].includes(s);
        }
        if (this.activeTab === 'completed') {
          return ['delivered', 'cancelled'].includes(s);
        }
        return true;
      });
    }
  },
  mounted() {
    this.loadOrders();
  },
  methods: {
    formatMoney(val) {
      return Number(val || 0).toLocaleString('en-KE');
    },
    calculateTotal(order) {
      return (order.gas_total_kes || 0) + (order.service_fee_kes || 0) + (order.delivery_fee_kes || 0);
    },
    formatDate(dateString) {
      if (!dateString) return '';
      const d = new Date(dateString);
      return d.toLocaleDateString('en-KE', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    },
    formatStatus(status) {
      if (!status) return '';
      return status.replace(/_/g, ' ').toUpperCase();
    },
    truncate(str, len) {
      if (!str) return '';
      return str.length > len ? str.substring(0, len) + '...' : str;
    },
    getItemsSummary(order) {
      // If the backend sends order items array
      if (order.items && order.items.length > 0) {
        const firstItem = order.items[0];
        const name = `${firstItem.size_label} ${firstItem.brand_name || ''}`.trim();
        const count = order.items.length;
        return count > 1 ? `${name} + ${count - 1} more` : name;
      }
      return 'Gas Cylinder';
    },
    getCount(tabId) {
      return this.orders.filter(order => {
        const s = order.status.toLowerCase();
        if (tabId === 'new') return ['placed', 'fee_paid'].includes(s);
        if (tabId === 'active') return ['accepted', 'processing', 'dispatched'].includes(s);
        if (tabId === 'completed') return ['delivered', 'cancelled'].includes(s);
        return false;
      }).length;
    },
    async loadOrders() {
      this.loading = true;
      this.error = null;
      try {
        const token = localStorage.getItem('vendorToken');
        if (!token) {
          this.$router.push('/vendor-login');
          return;
        }
        
        const res = await this.$axios.get('merchant/orders', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        this.orders = res.data.data || res.data || [];
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401) {
          this.$router.push('/vendor-login');
        } else {
          this.error = err.response?.data?.error || 'Failed to load orders.';
        }
      } finally {
        this.loading = false;
      }
    }
  }
}
</script>

<style scoped>
.vendor-orders { max-width: 1000px; margin: 0 auto; padding-bottom: 40px; }

/* Header */
.header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
.header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 4px; }
.subtitle { color: #64748b; font-size: 1rem; margin: 0; }

.btn-refresh { display: flex; align-items: center; gap: 8px; background: #fff; border: 1px solid #e2e8f0; padding: 10px 16px; border-radius: 10px; font-weight: 700; cursor: pointer; color: #475569; transition: all 0.2s; }
.btn-refresh:hover:not(:disabled) { background: #f8fafc; border-color: #cbd5e1; }
.btn-refresh:disabled { opacity: 0.7; cursor: not-allowed; }
.refresh-icon { display: inline-block; }
.refresh-icon.spinning { animation: spin 1s linear infinite; }

/* Tabs */
.tabs-container { margin-bottom: 24px; overflow-x: auto; padding-bottom: 4px; }
.tabs { display: flex; gap: 8px; background: #f1f5f9; padding: 4px; border-radius: 12px; width: max-content; min-width: 100%; }
.tab-btn { display: flex; align-items: center; gap: 6px; background: transparent; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; color: #64748b; cursor: pointer; transition: all 0.2s; white-space: nowrap; }
.tab-btn:hover { color: #1E293B; }
.tab-btn.active { background: #fff; color: #F97316; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
.tab-count { background: #e2e8f0; color: #475569; font-size: 0.75rem; padding: 2px 8px; border-radius: 10px; }
.tab-btn.active .tab-count { background: #fff7ed; color: #F97316; }

/* States */
.loading-state, .error-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-icon { font-size: 3rem; margin-bottom: 16px; }
.error-state h3 { font-size: 1.2rem; color: #1E293B; margin-bottom: 8px; }
.btn-retry { margin-top: 16px; padding: 10px 20px; background: #F97316; color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: 700; }

.empty-state { text-align: center; padding: 60px 20px; background: #fff; border-radius: 16px; border: 1px dashed #cbd5e1; }
.empty-icon { font-size: 3rem; margin-bottom: 12px; }
.empty-state h3 { font-size: 1.2rem; color: #1E293B; margin: 0 0 8px; }
.empty-state p { color: #64748b; margin: 0; }
.empty-state.compact { padding: 40px 20px; }
.btn-ghost { margin-top: 16px; background: transparent; border: 1px solid #e2e8f0; color: #475569; padding: 10px 20px; border-radius: 8px; font-weight: 700; cursor: pointer; }

/* Order Cards */
.orders-list { display: flex; flex-direction: column; gap: 16px; }
.order-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; cursor: pointer; transition: all 0.2s; display: flex; flex-direction: column; }
.order-card:hover { border-color: #F97316; transform: translateY(-2px); box-shadow: 0 12px 24px -8px rgba(30, 41, 59, 0.12); }

/* Card Header */
.order-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px dashed #f1f5f9; }
.order-id-wrap { display: flex; flex-direction: column; gap: 4px; }
.order-id { font-size: 1.1rem; font-weight: 900; color: #1E293B; }
.order-date { font-size: 0.8rem; color: #64748b; font-weight: 600; }

.status-badge { padding: 6px 12px; border-radius: 999px; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
.status-badge.pending, .status-badge.placed, .status-badge.fee_paid { background: #fef3c7; color: #b45309; }
.status-badge.accepted { background: #e0f2fe; color: #0369a1; }
.status-badge.processing, .status-badge.dispatched { background: #f3e8ff; color: #7e22ce; }
.status-badge.delivered { background: #dcfce7; color: #15803d; }
.status-badge.cancelled { background: #fee2e2; color: #b91c1c; }

/* Card Body */
.order-body { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; }
.order-details { display: flex; flex-direction: column; gap: 12px; flex: 1; min-width: 0; }
.detail-group { display: flex; flex-direction: column; gap: 2px; }
.detail-label { font-size: 0.75rem; color: #94a3b8; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
.detail-value { font-size: 0.95rem; color: #1E293B; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.address-text { color: #475569; font-weight: 500; }

.order-summary { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex-shrink: 0; }
.total-label { font-size: 0.75rem; color: #94a3b8; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
.total-value { font-size: 1.3rem; font-weight: 900; color: #F97316; }
.action-indicator { font-size: 0.85rem; font-weight: 800; color: #1E293B; margin-top: 8px; display: flex; align-items: center; gap: 4px; background: #f1f5f9; padding: 6px 12px; border-radius: 8px; transition: background 0.2s; }
.order-card:hover .action-indicator { background: #F97316; color: #fff; }
.arrow { transition: transform 0.2s; }
.order-card:hover .arrow { transform: translateX(4px); }

@media (max-width: 600px) {
  .header { flex-direction: column; gap: 16px; }
  .order-body { flex-direction: column; align-items: stretch; }
  .order-summary { align-items: flex-start; margin-top: 12px; padding-top: 16px; border-top: 1px solid #f1f5f9; }
  .action-indicator { width: 100%; justify-content: center; }
}
</style>