<template>
  <div class="customer-orders">
    <div class="header">
      <div>
        <h1>My Orders</h1>
        <p class="subtitle">Track your gas deliveries and history.</p>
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
      <p>Fetching your orders...</p>
    </div>

    <!-- Empty State (No orders at all) -->
    <div v-else-if="orders.length === 0" class="empty-state">
      <div class="empty-icon">📦</div>
      <h3>No orders yet</h3>
      <p>You haven't placed any gas orders. Find a shop near you to get started.</p>
      <nuxt-link to="/customer" class="btn-primary">Find Gas Shops</nuxt-link>
    </div>

    <!-- Empty State (Filtered) -->
    <div v-else-if="filteredOrders.length === 0" class="empty-state compact">
      <p>No {{ activeTab }} orders found.</p>
      <button @click="activeTab = 'all'" class="btn-ghost">View All Orders</button>
    </div>

    <!-- Orders List -->
    <div v-else class="orders-list">
      <div 
        v-for="order in filteredOrders" 
        :key="order.id" 
        class="order-card"
        :class="{ 'needs-payment': order.status === 'placed' }"
        @click="$router.push(`/customer/view-order?id=${order.id}`)" 
      >
        <!-- Card Header -->
        <div class="order-header">
          <div class="order-meta">
            <span class="order-id">Order #{{ order.id.substring(0, 8) }}</span>
            <span class="order-date">{{ formatDate(order.created_at) }}</span>
          </div>
          <span :class="['status-badge', order.status.toLowerCase()]">
            {{ formatStatus(order.status) }}
          </span>
        </div>

        <!-- Items Summary -->
        <div class="order-items-preview" v-if="order.items && order.items.length > 0">
          <div class="item-thumb" v-for="(item, index) in order.items.slice(0, 2)" :key="index">
            {{ item.size_label }}
          </div>
          <span class="more-items" v-if="order.items.length > 2">+{{ order.items.length - 2 }} more</span>
        </div>

        <!-- Card Footer -->
        <div class="order-footer">
          <div class="price-info">
            <span class="price-label">Total Amount</span>
            <span class="price-value">KES {{ formatMoney(calculateTotal(order)) }}</span>
          </div>
          
          <!-- Action Button -->
          <div class="action-btn" :class="{ 'pay-now': order.status === 'placed' }">
            {{ order.status === 'placed' ? 'Pay Now' : 'View Details →' }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  layout: 'customer',
  data() {
    return {
      orders: [],
      loading: true,
      activeTab: 'all',
      tabs: [
        { id: 'all', label: 'All Orders' },
        { id: 'active', label: 'Active' },
        { id: 'completed', label: 'Completed' },
        { id: 'cancelled', label: 'Cancelled' }
      ]
    }
  },
  computed: {
    filteredOrders() {
      if (this.activeTab === 'all') return this.orders;
      
      return this.orders.filter(order => {
        const s = order.status.toLowerCase();
        if (this.activeTab === 'active') {
          return ['placed', 'fee_paid', 'accepted', 'processing', 'dispatched'].includes(s);
        }
        if (this.activeTab === 'completed') {
          return s === 'delivered';
        }
        if (this.activeTab === 'cancelled') {
          return ['cancelled', 'failed', 'expired'].includes(s);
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
    getCount(tabId) {
      if (tabId === 'all') return this.orders.length;
      return this.orders.filter(order => {
        const s = order.status.toLowerCase();
        if (tabId === 'active') return ['placed', 'fee_paid', 'accepted', 'processing', 'dispatched'].includes(s);
        if (tabId === 'completed') return s === 'delivered';
        if (tabId === 'cancelled') return ['cancelled', 'failed', 'expired'].includes(s);
        return false;
      }).length;
    },
    async loadOrders() {
      this.loading = true;
      try {
        const token = localStorage.getItem('customerToken');
        if (!token) {
          this.$router.push('/customer-login');
          return;
        }

        const { data } = await this.$axios.get('customer/orders', {
          headers: { Authorization: `Bearer ${token}` }
        });

        // Ensure items array exists for the preview
        this.orders = (data.data || data || []).map(order => ({
          ...order,
          items: order.items || [] 
        }));

      } catch (err) {
        console.error("Failed to fetch orders", err);
        if (err.response?.status === 401) {
          this.$router.push('/customer-login');
        }
      } finally {
        this.loading = false;
      }
    }
  }
}
</script>

<style scoped>
.customer-orders { max-width: 900px; margin: 0 auto; padding-bottom: 40px; }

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

/* Loading */
.loading-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }

/* Empty States */
.empty-state { text-align: center; padding: 60px 20px; background: #fff; border-radius: 16px; border: 1px dashed #cbd5e1; }
.empty-icon { font-size: 3rem; margin-bottom: 16px; }
.empty-state h3 { font-size: 1.3rem; color: #1E293B; margin-bottom: 8px; font-weight: 800; }
.empty-state p { color: #64748b; margin-bottom: 24px; }
.empty-state.compact { padding: 40px 20px; }
.btn-primary { background: #F97316; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: 700; text-decoration: none; display: inline-block; transition: background 0.2s; }
.btn-primary:hover { background: #EA580C; }
.btn-ghost { background: transparent; border: 1px solid #e2e8f0; padding: 10px 20px; border-radius: 8px; font-weight: 700; color: #475569; cursor: pointer; }

/* Orders List */
.orders-list { display: flex; flex-direction: column; gap: 16px; }

.order-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; transition: all 0.2s; cursor: pointer; position: relative; overflow: hidden; }
.order-card:hover { box-shadow: 0 12px 24px -8px rgba(30, 41, 59, 0.12); transform: translateY(-2px); border-color: #F97316; }
.order-card.needs-payment { border: 2px solid #10b981; background: #f0fdf4; }

/* Card Header */
.order-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.order-meta { display: flex; flex-direction: column; gap: 4px; }
.order-id { font-weight: 900; color: #1E293B; font-size: 1.1rem; }
.order-date { font-size: 0.8rem; color: #64748b; font-weight: 600; }

.status-badge { padding: 6px 12px; border-radius: 999px; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
.status-badge.pending, .status-badge.placed { background: #fef3c7; color: #b45309; }
.status-badge.fee_paid, .status-badge.accepted { background: #e0f2fe; color: #0369a1; }
.status-badge.processing, .status-badge.dispatched { background: #f3e8ff; color: #7e22ce; }
.status-badge.delivered { background: #dcfce7; color: #15803d; }
.status-badge.cancelled, .status-badge.failed, .status-badge.expired { background: #fee2e2; color: #b91c1c; }

/* Items Preview */
.order-items-preview { display: flex; align-items: center; gap: 8px; margin-bottom: 20px; }
.item-thumb { background: #f1f5f9; color: #475569; font-size: 0.8rem; font-weight: 800; padding: 6px 12px; border-radius: 8px; border: 1px solid #e2e8f0; }
.more-items { font-size: 0.8rem; color: #64748b; font-weight: 600; }

/* Card Footer */
.order-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 16px; border-top: 1px dashed #e2e8f0; }
.price-info { display: flex; flex-direction: column; }
.price-label { font-size: 0.75rem; color: #64748b; font-weight: 700; text-transform: uppercase; }
.price-value { font-size: 1.2rem; font-weight: 900; color: #1E293B; }

.action-btn { font-size: 0.9rem; font-weight: 800; color: #F97316; transition: transform 0.2s; }
.order-card:hover .action-btn { transform: translateX(4px); }
.action-btn.pay-now { background: #10b981; color: #fff; padding: 8px 16px; border-radius: 8px; }
.order-card:hover .action-btn.pay-now { transform: translateY(-1px); background: #059669; }

@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 500px) {
  .header { flex-direction: column; gap: 16px; }
  .order-header { flex-direction: column; gap: 12px; }
  .status-badge { align-self: flex-start; }
  .order-footer { flex-direction: column; align-items: flex-start; gap: 16px; }
  .action-btn { width: 100%; text-align: center; padding: 12px; background: #f8fafc; border-radius: 8px; }
  .action-btn.pay-now { background: #10b981; color: #fff; }
}
</style>