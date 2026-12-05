<template>
  <div class="admin-orders">
    <div class="page-header">
      <div>
        <h1>Order Management</h1>
        <p>Monitor all transactions and resolve stuck orders.</p>
      </div>
      <div class="header-actions">
        <input 
          type="text" 
          v-model="searchQuery" 
          placeholder="Search by Order ID or Customer..." 
          class="search-input"
        />
      </div>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading orders...</p>
    </div>

    <div v-else-if="error" class="error-box">
      ⚠️ {{ error }}
    </div>

    <div v-else class="table-container">
      <table>
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Customer</th>
            <th>Merchant</th>
            <th>Total (KES)</th>
            <th>Date</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in filteredOrders" :key="order.id">
            <td>
              <strong class="order-id">{{ order.id.substring(0, 8) }}</strong>
            </td>
            <td>{{ order.customer_name }}</td>
            <td>
              <span v-if="order.merchant_name">{{ order.merchant_name }}</span>
              <span v-else class="text-muted">Unassigned</span>
            </td>
            <td>
              <strong>{{ formatNumber(order.gas_total_kes) }}</strong>
            </td>
            <td>
              <span class="date-text">{{ formatDate(order.created_at) }}</span>
            </td>
            <td>
              <span :class="['badge', order.status]">
                {{ order.status.toUpperCase() }}
              </span>
            </td>
            <td>
              <select 
                @change="updateStatus(order.id, $event.target.value)" 
                :value="order.status" 
                class="status-select"
              >
                <option value="placed">Placed</option>
                <option value="fee_paid">Fee Paid</option>
                <option value="accepted">Accepted</option>
                <option value="dispatched">Dispatched</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </td>
          </tr>
          <tr v-if="filteredOrders.length === 0">
            <td colspan="7" class="empty-state">No orders found.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
export default {
  layout: 'admin',
  data() {
    return {
      loading: true,
      error: null,
      orders: [],
      searchQuery: ''
    };
  },
  computed: {
    filteredOrders() {
      if (!this.searchQuery) return this.orders;
      const query = this.searchQuery.toLowerCase();
      return this.orders.filter(o => 
        o.id.toLowerCase().includes(query) || 
        (o.customer_name && o.customer_name.toLowerCase().includes(query)) ||
        (o.merchant_name && o.merchant_name.toLowerCase().includes(query))
      );
    }
  },
  async mounted() {
    await this.fetchOrders();
  },
  methods: {
    async fetchOrders() {
      this.loading = true;
      try {
        const token = localStorage.getItem('adminToken');
        if (!token) return this.$router.push('/admin-login');

        const res = await this.$axios.get('admin/orders', {
          headers: { Authorization: `Bearer ${token}` }
        });
        this.orders = res.data;
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          localStorage.removeItem('adminToken');
          this.$router.push('/admin-login');
        } else {
          this.error = "Failed to load orders.";
        }
      } finally {
        this.loading = false;
      }
    },
    async updateStatus(orderId, newStatus) {
      if (!confirm(`Are you sure you want to change this order status to ${newStatus}?`)) {
        // If they cancel the confirm, you'd ideally reset the select box, 
        // but Vue will re-render based on the 'orders' array state.
        return;
      }

      try {
        const token = localStorage.getItem('adminToken');
        await this.$axios.patch(`admin/orders/${orderId}/status`, 
          { status: newStatus },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        
        // Update local state to reflect change instantly
        const order = this.orders.find(o => o.id === orderId);
        if (order) order.status = newStatus;
        
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to update order status.');
      }
    },
    formatNumber(val) {
      return Number(val || 0).toLocaleString('en-KE');
    },
    formatDate(dateString) {
      if (!dateString) return '';
      return new Date(dateString).toLocaleDateString('en-KE', {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    }
  }
};
</script>

<style scoped>
.admin-orders {
  width: 100%;
}

/* Header */
.page-header { 
  display: flex; 
  justify-content: space-between; 
  align-items: flex-end; 
  margin-bottom: 32px; 
  flex-wrap: wrap;
  gap: 16px;
}
.page-header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; letter-spacing: -0.5px; }
.page-header p { color: #64748b; margin: 0; font-size: 1rem; }

/* Search */
.search-input {
  padding: 12px 16px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  font-size: 0.95rem;
  outline: none;
  width: 300px;
  background: #fff;
  transition: border-color 0.2s;
}
.search-input:focus { border-color: #F97316; }

/* Table */
.table-container {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02);
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

th {
  background: #f8fafc;
  padding: 16px;
  font-size: 0.8rem;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  font-weight: 800;
  border-bottom: 1px solid #e2e8f0;
}

td {
  padding: 16px;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
  color: #1E293B;
}

tr:hover td {
  background: #f8fafc;
}

tr:last-child td { border-bottom: none; }

.order-id {
  font-family: monospace;
  font-size: 1rem;
  color: #475569;
}

.text-muted {
  color: #94a3b8;
  font-style: italic;
}

.date-text {
  color: #64748b;
  font-size: 0.9rem;
}

/* Badges */
.badge {
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.5px;
  display: inline-block;
}
.badge.placed { background: #f1f5f9; color: #475569; }
.badge.fee_paid { background: #e0f2fe; color: #0369a1; }
.badge.accepted { background: #fef3c7; color: #b45309; }
.badge.dispatched { background: #e0e7ff; color: #3730a3; }
.badge.delivered { background: #dcfce7; color: #15803d; }
.badge.cancelled { background: #fee2e2; color: #b91c1c; }

/* Select Box */
.status-select {
  padding: 8px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 700;
  color: #1E293B;
  outline: none;
  background: #fff;
  cursor: pointer;
}
.status-select:focus { border-color: #F97316; }

/* States */
.empty-state { text-align: center; padding: 40px; color: #64748b; font-style: italic; }
.loading-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-box { background: #fee2e2; color: #991b1b; padding: 16px; border-radius: 12px; font-weight: 600; }

@media (max-width: 768px) {
  .search-input { width: 100%; }
  .table-container { overflow-x: auto; }
  table { min-width: 900px; }
}
</style>