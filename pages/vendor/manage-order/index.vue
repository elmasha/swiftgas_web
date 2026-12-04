<template>
  <div class="vendor-order-detail">
    <div class="header">
      <button @click="$router.push('/vendor/orders')" class="btn-back">← Back to Orders</button>
      <h1>Manage Order</h1>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading order details...</p>
    </div>

    <div v-else-if="error" class="error-state">
      <div class="error-icon">⚠️</div>
      <h3>Failed to load order</h3>
      <p>{{ error }}</p>
      <button @click="fetchOrder" class="btn-retry">Try Again</button>
    </div>

    <div v-else-if="order" class="details-grid">
      
      <!-- Left Column: Order Info -->
      <div class="left-column">
        
        <!-- Progress Tracker -->
        <div class="tracker-card">
          <div class="tracker-steps">
            <div class="tracker-step" :class="{ active: isStepActive('placed') }">
              <div class="step-dot">1</div>
              <span class="step-label">Placed</span>
            </div>
            <div class="tracker-line"></div>
            <div class="tracker-step" :class="{ active: isStepActive('accepted') }">
              <div class="step-dot">2</div>
              <span class="step-label">Accepted</span>
            </div>
            <div class="tracker-line"></div>
            <div class="tracker-step" :class="{ active: isStepActive('dispatched') }">
              <div class="step-dot">3</div>
              <span class="step-label">Dispatched</span>
            </div>
            <div class="tracker-line"></div>
            <div class="tracker-step" :class="{ active: isStepActive('delivered') }">
              <div class="step-dot">4</div>
              <span class="step-label">Delivered</span>
            </div>
          </div>
        </div>

        <!-- Order Details -->
        <div class="info-card">
          <div class="card-header">
            <h2>Order #{{ order.id.substring(0, 8) }}</h2>
            <span :class="['status-badge', order.status.toLowerCase()]">{{ formatStatus(order.status) }}</span>
          </div>

          <!-- Items List -->
          <div class="items-section">
            <h3>Items Ordered</h3>
            <div class="item-row" v-for="item in order.items" :key="item.id">
              <div class="item-info">
                <strong>{{ item.quantity }}x {{ item.size_label }} {{ item.brand_name }}</strong>
                <span>{{ item.type_label }}</span>
              </div>
              <div class="item-price">KES {{ formatMoney(item.line_total_kes) }}</div>
            </div>
            <div v-if="!order.items || order.items.length === 0" class="no-items">
              No items found for this order.
            </div>
          </div>

          <!-- Totals -->
          <div class="totals-section">
            <div class="info-row">
              <span>Gas Total</span>
              <span>KES {{ formatMoney(order.gas_total_kes) }}</span>
            </div>
            <div class="info-row">
              <span>Delivery Fee</span>
              <span>KES {{ formatMoney(order.delivery_fee_kes) }}</span>
            </div>
            <div class="info-row">
              <span>Service Fee</span>
              <span>KES {{ formatMoney(order.service_fee_kes) }}</span>
            </div>
            <div class="info-row total-row">
              <span>Total</span>
              <span>KES {{ formatMoney(calculateTotal) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Column: Actions & Customer -->
      <div class="right-column">
        
        <!-- Customer Info Card -->
        <div class="customer-card">
          <h3>Customer Details</h3>
          <div class="customer-info">
            <div class="info-block">
              <span class="label">Delivery Address</span>
              <span class="value">📍 {{ order.address_text || 'N/A' }}</span>
            </div>
            <div class="info-block" v-if="order.customer_phone">
              <span class="label">Phone Number</span>
              <span class="value">{{ order.customer_phone }}</span>
            </div>
          </div>
          <a v-if="order.customer_phone" :href="`tel:${order.customer_phone}`" class="btn-call">
            📞 Call Customer
          </a>
        </div>

        <!-- Action Card -->
        <div class="actions-card">
          <h3>Update Status</h3>
          
          <div class="action-body">
            <!-- Accept -->
            <div v-if="['pending', 'placed', 'fee_paid', 'assigned'].includes(order.status)" class="action-step">
              <p class="step-desc">Accept the order to begin preparation.</p>
              <button @click="updateStatus('accept')" class="btn-action btn-accept" :disabled="updating">
                {{ updating ? 'Processing...' : '✅ Accept Order' }}
              </button>
            </div>

            <!-- Dispatch -->
            <div v-else-if="['accepted', 'processing'].includes(order.status)" class="action-step">
              <p class="step-desc">Order ready? Dispatch it for delivery.</p>
              <button @click="updateStatus('dispatch')" class="btn-action btn-dispatch" :disabled="updating">
                {{ updating ? 'Processing...' : '🛵 Mark as Dispatched' }}
              </button>
            </div>

            <!-- Deliver -->
            <div v-else-if="['dispatched'].includes(order.status)" class="action-step">
              <p class="step-desc">Confirm the customer has received their gas.</p>
              <button @click="updateStatus('deliver')" class="btn-action btn-deliver" :disabled="updating">
                {{ updating ? 'Processing...' : '🏠 Mark as Delivered' }}
              </button>
            </div>

            <!-- Finished -->
            <div v-else class="status-finished">
              <div class="finished-icon">🎉</div>
              <p>This order is <strong>{{ formatStatus(order.status) }}</strong>.</p>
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
      orderId: this.$route.query.id, 
      order: null,
      loading: true,
      updating: false,
      error: null
    }
  },
  computed: {
    calculateTotal() {
      if (!this.order) return 0;
      return Number(this.order.gas_total_kes || 0) + Number(this.order.service_fee_kes || 0) + Number(this.order.delivery_fee_kes || 0);
    }
  },
  mounted() {
    if (!this.orderId) {
      this.$router.push('/vendor/orders');
      return;
    }
    this.fetchOrder();
  },
  methods: {
    formatMoney(val) {
      return Number(val || 0).toLocaleString('en-KE');
    },
    formatStatus(status) {
      if (!status) return '';
      return status.replace(/_/g, ' ').toUpperCase();
    },
    isStepActive(stepName) {
      if (!this.order) return false;
      const order = ['placed', 'fee_paid', 'accepted', 'processing', 'dispatched', 'delivered'];
      const currentIdx = order.indexOf(this.order.status);
      
      // Map logical steps to actual statuses
      let targetIdx = 0;
      if (stepName === 'placed') targetIdx = 0;
      if (stepName === 'accepted') targetIdx = 2;
      if (stepName === 'dispatched') targetIdx = 4;
      if (stepName === 'delivered') targetIdx = 5;

      return currentIdx >= targetIdx;
    },
    async fetchOrder() {
      this.loading = true;
      this.error = null;
      try {
        const token = localStorage.getItem('vendorToken');
        if (!token) {
          this.$router.push('/vendor-login');
          return;
        }

        const res = await this.$axios.get(`merchant/orders/${this.orderId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        this.order = res.data.order || res.data;
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401) {
          this.$router.push('/vendor-login');
        } else {
          this.error = err.response?.data?.error || 'Failed to load order details.';
        }
      } finally {
        this.loading = false;
      }
    },
    async updateStatus(action) {
      this.updating = true;
      this.error = null;
      try {
        const token = localStorage.getItem('vendorToken');
        const endpoint = `merchant/orders/${this.orderId}/${action}`;

        await this.$axios.post(endpoint, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });

        await this.fetchOrder();
        
      } catch (err) {
        console.error(err);
        this.error = err.response?.data?.error || `Failed to ${action} order.`;
      } finally {
        this.updating = false;
      }
    }
  }
}
</script>

<style scoped>
.vendor-order-detail { max-width: 1100px; margin: 0 auto; padding-bottom: 40px; }
.header { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
.btn-back { background: transparent; border: none; color: #F97316; font-weight: 700; cursor: pointer; font-size: 1rem; padding: 0; }
.header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0; }

.details-grid { display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 24px; align-items: start; }
@media (max-width: 850px) { .details-grid { grid-template-columns: 1fr; } }

/* Progress Tracker */
.tracker-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; margin-bottom: 24px; }
.tracker-steps { display: flex; align-items: center; justify-content: space-between; }
.tracker-step { display: flex; flex-direction: column; align-items: center; gap: 8px; position: relative; z-index: 2; }
.step-dot { width: 32px; height: 32px; border-radius: 50%; background: #f1f5f9; color: #94a3b8; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.85rem; border: 2px solid #e2e8f0; transition: all 0.3s; }
.step-label { font-size: 0.75rem; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; }
.tracker-line { flex: 1; height: 2px; background: #e2e8f0; margin: 0 12px; position: relative; top: -12px; z-index: 1; }

.tracker-step.active .step-dot { background: #F97316; color: #fff; border-color: #F97316; box-shadow: 0 0 0 4px rgba(249, 115, 22, 0.2); }
.tracker-step.active .step-label { color: #1E293B; }

/* Info Card */
.info-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; border-bottom: 1px solid #f1f5f9; padding-bottom: 16px; }
.card-header h2 { font-size: 1.3rem; font-weight: 900; color: #1E293B; margin: 0; }
.status-badge { padding: 6px 12px; border-radius: 999px; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
.status-badge.placed, .status-badge.pending, .status-badge.fee_paid { background: #fef3c7; color: #b45309; }
.status-badge.accepted { background: #e0f2fe; color: #0369a1; }
.status-badge.processing, .status-badge.dispatched { background: #f3e8ff; color: #7e22ce; }
.status-badge.delivered { background: #dcfce7; color: #15803d; }
.status-badge.cancelled { background: #fee2e2; color: #b91c1c; }

.items-section { margin-bottom: 24px; }
.items-section h3 { font-size: 1rem; font-weight: 800; color: #1E293B; margin: 0 0 16px; }
.item-row { display: flex; justify-content: space-between; margin-bottom: 12px; padding: 12px; background: #f8fafc; border-radius: 10px; }
.item-info strong { display: block; color: #1E293B; font-size: 0.95rem; }
.item-info span { color: #64748b; font-size: 0.85rem; }
.item-price { font-weight: 700; color: #1E293B; }
.no-items { color: #94a3b8; font-style: italic; font-size: 0.9rem; }

.info-row { display: flex; justify-content: space-between; padding: 12px 0; font-size: 0.95rem; color: #475569; border-bottom: 1px dashed #f1f5f9; }
.total-row { font-size: 1.2rem; font-weight: 900; color: #1E293B; border-bottom: none; margin-top: 8px; padding-top: 16px; border-top: 2px solid #e2e8f0; }

/* Right Column */
.right-column { display: flex; flex-direction: column; gap: 24px; }

/* Customer Card */
.customer-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; }
.customer-card h3 { font-size: 1.1rem; font-weight: 800; color: #1E293B; margin: 0 0 20px; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; }
.customer-info { display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px; }
.info-block { display: flex; flex-direction: column; gap: 4px; }
.info-block .label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; font-weight: 700; }
.info-block .value { font-size: 0.95rem; color: #1E293B; font-weight: 600; line-height: 1.5; }
.btn-call { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; background: #f0fdf4; color: #15803d; border: 1px solid #dcfce7; padding: 12px; border-radius: 10px; font-weight: 700; text-decoration: none; transition: background 0.2s; }
.btn-call:hover { background: #dcfce7; }

/* Action Card */
.actions-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; }
.actions-card h3 { font-size: 1.1rem; font-weight: 800; color: #1E293B; margin: 0 0 20px; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; }
.action-step { display: flex; flex-direction: column; gap: 12px; }
.step-desc { font-size: 0.9rem; color: #64748b; margin: 0; line-height: 1.5; }

.btn-action { width: 100%; padding: 16px; border: none; border-radius: 12px; font-weight: 800; font-size: 1rem; cursor: pointer; transition: all 0.2s; color: #fff; }
.btn-action:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-accept { background: #10b981; }
.btn-accept:hover:not(:disabled) { background: #059669; }
.btn-dispatch { background: #F97316; }
.btn-dispatch:hover:not(:disabled) { background: #EA580C; }
.btn-deliver { background: #3B82F6; }
.btn-deliver:hover:not(:disabled) { background: #2563EB; }

.status-finished { text-align: center; padding: 24px; background: #f8fafc; border-radius: 10px; color: #64748b; font-weight: 600; }
.finished-icon { font-size: 2.5rem; margin-bottom: 8px; }
.status-finished p { margin: 0; font-size: 0.95rem; }
.status-finished strong { color: #1E293B; text-transform: uppercase; }

/* States */
.loading-state, .error-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-icon { font-size: 3rem; margin-bottom: 16px; }
.error-state h3 { font-size: 1.2rem; color: #1E293B; margin-bottom: 8px; }
.btn-retry { margin-top: 16px; padding: 10px 20px; background: #F97316; color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: 700; }
</style>