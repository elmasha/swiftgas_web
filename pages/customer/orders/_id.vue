<template>
  <div class="order-details-page">
    <div class="header">
      <button @click="$router.push('/customer/orders')" class="btn-back">← Back to Orders</button>
      <h1>Order Details</h1>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading order details...</p>
    </div>

    <div v-else-if="error" class="error-state">
      <p>⚠️ {{ error }}</p>
    </div>

    <div v-else-if="order" class="details-grid">
      
      <!-- Left Column: Items & Summary -->
      <div class="order-summary-card">
        <div class="card-header">
          <h2>Order #{{ order.id.substring(0, 8) }}</h2>
          <span :class="['status-badge', order.status.toLowerCase()]">{{ order.status }}</span>
        </div>
        
        <div class="date-info">
          <p>Placed on: {{ new Date(order.created_at).toLocaleString() }}</p>
        </div>

        <div class="items-list">
          <h3>Items</h3>
          <div v-for="item in items" :key="item.id" class="item-row">
            <div class="item-info">
              <strong>{{ item.quantity }}x {{ item.size_label }} {{ item.brand_name }}</strong>
              <span>{{ item.type_label }}</span>
            </div>
            <div class="item-price">KES {{ formatMoney(item.line_total_kes) }}</div>
          </div>
        </div>

        <div class="totals-section">
          <div class="total-row"><span>Gas Total</span><span>KES {{ formatMoney(order.gas_total_kes) }}</span></div>
          <div class="total-row"><span>Delivery Fee</span><span>KES {{ formatMoney(order.delivery_fee_kes) }}</span></div>
          <div class="total-row"><span>Service Fee</span><span>KES {{ formatMoney(order.service_fee_kes) }}</span></div>
          <div class="total-row grand-total"><span>Total</span><span>KES {{ formatMoney(calculateTotal) }}</span></div>
        </div>

        <div class="delivery-info">
          <h3>Delivery Address</h3>
          <p>{{ order.address_text || 'Address details not available' }}</p>
        </div>
      </div>

      <!-- Right Column: Live Tracking & Actions -->
      <div class="tracking-column">
        <div class="tracking-card">
          <h2>Live Tracking</h2>
          
          <!-- Progress Timeline -->
          <div class="timeline">
            <div v-for="(step, index) in trackingSteps" :key="index" class="timeline-step" :class="{ active: isStepActive(step.status) }">
              <div class="timeline-icon">{{ step.icon }}</div>
              <div class="timeline-content">
                <h4>{{ step.label }}</h4>
                <p>{{ step.desc }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="actions-card" v-if="order.status !== 'delivered' && order.status !== 'cancelled'">
          <h3>Need Help?</h3>
          <p class="help-text">Contact the merchant if you have questions about this delivery.</p>
          <a v-if="order.owner_phone" :href="`tel:${order.owner_phone}`" class="btn-contact">
            📞 Call {{ order.business_name || 'Merchant' }}
          </a>
          <button v-else disabled class="btn-contact disabled">Phone Unavailable</button>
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
      orderId: this.$route.params.id,
      order: null,
      items: [],
      loading: true,
      error: null,
      trackingSteps: [
        { status: 'placed', label: 'Order Placed', desc: 'Waiting for merchant to accept.', icon: '📝' },
        { status: 'accepted', label: 'Accepted', desc: 'Merchant is preparing your order.', icon: '✅' },
        { status: 'dispatched', label: 'On the Way', desc: 'Your gas is on the way.', icon: '🛵' },
        { status: 'delivered', label: 'Delivered', desc: 'Enjoy your gas!', icon: '🏠' }
      ]
    }
  },
  computed: {
    calculateTotal() {
      if (!this.order) return 0;
      return (this.order.gas_total_kes || 0) + (this.order.service_fee_kes || 0) + (this.order.delivery_fee_kes || 0);
    }
  },
  mounted() {
    this.fetchOrderDetails();
  },
  methods: {
    formatMoney(val) {
      return Number(val || 0).toLocaleString('en-KE');
    },
    async fetchOrderDetails() {
      try {
        const token = localStorage.getItem('customerToken');
        if (!token) {
          this.$router.push('/customer-login');
          return;
        }

        const res = await this.$axios.get(`customer/orders/${this.orderId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        this.order = res.data.order;
        this.items = res.data.items || [];
        
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401) {
          this.$router.push('/customer-login');
        } else {
          this.error = err.response?.data?.error || 'Failed to load order details.';
        }
      } finally {
        this.loading = false;
      }
    },
    isStepActive(stepStatus) {
      if (!this.order) return false;
      const statusOrder = ['placed', 'fee_paid', 'assigned', 'accepted', 'processing', 'dispatched', 'delivered'];
      const currentIndex = statusOrder.indexOf(this.order.status);
      const stepIndex = statusOrder.indexOf(stepStatus);
      return stepIndex <= currentIndex;
    }
  }
}
</script>

<style scoped>
.order-details-page { max-width: 1000px; margin: 0 auto; }
.header { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
.btn-back { background: transparent; border: none; color: #F97316; font-weight: 700; cursor: pointer; font-size: 1rem; padding: 0; }
.header h1 { font-size: 1.8rem; font-weight: 900; color: #1E293B; margin: 0; }

.details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
@media (max-width: 768px) { .details-grid { grid-template-columns: 1fr; } }

/* Left Column: Summary */
.order-summary-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
.card-header h2 { font-size: 1.3rem; font-weight: 900; color: #1E293B; margin: 0; }
.date-info p { color: #64748b; font-size: 0.9rem; margin: 0 0 24px; }
.status-badge { padding: 6px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 800; text-transform: uppercase; }
.status-badge.placed, .status-badge.pending { background: #fef3c7; color: #b45309; }
.status-badge.accepted { background: #e0f2fe; color: #0369a1; }
.status-badge.dispatched { background: #f3e8ff; color: #7e22ce; }
.status-badge.delivered { background: #dcfce7; color: #15803d; }
.status-badge.cancelled { background: #fee2e2; color: #b91c1c; }

.items-list { margin-bottom: 24px; }
.items-list h3 { font-size: 1rem; font-weight: 800; color: #1E293B; margin: 0 0 16px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; }
.item-row { display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 0.95rem; }
.item-info strong { display: block; color: #1E293B; }
.item-info span { color: #64748b; font-size: 0.85rem; }
.item-price { font-weight: 700; color: #1E293B; }

.totals-section { background: #f8fafc; padding: 16px; border-radius: 12px; margin-bottom: 24px; }
.total-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: 0.95rem; color: #475569; }
.grand-total { font-size: 1.2rem; font-weight: 900; color: #1E293B; border-top: 1px dashed #cbd5e1; margin-top: 8px; padding-top: 16px; }

.delivery-info h3 { font-size: 1rem; font-weight: 800; color: #1E293B; margin: 0 0 8px; }
.delivery-info p { color: #475569; font-size: 0.95rem; line-height: 1.5; margin: 0; }

/* Right Column: Tracking */
.tracking-column { display: flex; flex-direction: column; gap: 24px; }
.tracking-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; }
.tracking-card h2 { font-size: 1.2rem; font-weight: 900; color: #1E293B; margin: 0 0 24px; }

.timeline { position: relative; padding-left: 16px; }
.timeline::before { content: ''; position: absolute; left: 24px; top: 0; bottom: 0; width: 2px; background: #e2e8f0; z-index: 1; }
.timeline-step { display: flex; gap: 16px; margin-bottom: 24px; position: relative; z-index: 2; opacity: 0.4; transition: opacity 0.3s; }
.timeline-step.active { opacity: 1; }
.timeline-icon { width: 40px; height: 40px; background: #fff; border: 2px solid #e2e8f0; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; flex-shrink: 0; }
.timeline-step.active .timeline-icon { border-color: #F97316; background: #fff7ed; }
.timeline-content h4 { font-size: 1rem; font-weight: 800; color: #1E293B; margin: 0 0 4px; }
.timeline-content p { font-size: 0.85rem; color: #64748b; margin: 0; }

.actions-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; text-align: center; }
.actions-card h3 { font-size: 1.1rem; font-weight: 800; color: #1E293B; margin: 0 0 8px; }
.help-text { font-size: 0.9rem; color: #64748b; margin: 0 0 16px; }
.btn-contact { display: inline-block; width: 100%; background: #F97316; color: #fff; padding: 14px; border-radius: 10px; font-weight: 700; text-decoration: none; border: none; cursor: pointer; transition: background 0.2s; }
.btn-contact:hover { background: #EA580C; }
.btn-contact.disabled { background: #cbd5e1; cursor: not-allowed; }

.loading-state, .error-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>