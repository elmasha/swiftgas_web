<template>
  <div class="view-order-page">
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

        <!-- PAY FEE ACTION (If Unpaid) -->
        <div class="actions-card pay-fee-card" v-if="order.status === 'placed' && order.fee_payment_status === 'pending'">
          <h3>Payment Required</h3>
          <p class="help-text">Please pay the service fee of <strong>KES {{ formatMoney(order.service_fee_kes) }}</strong> to confirm this order and dispatch it to the merchant.</p>
          <button @click="openPaymentModal" class="btn-contact pay-btn">
            💳 Pay Service Fee Now
          </button>
        </div>

        <!-- HELP ACTION -->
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

    <!-- M-PESA PAYMENT MODAL -->
    <div v-if="showPaymentModal" class="modal-overlay" @click.self="closePaymentModal">
      <div class="modal-content">
        <!-- Close button (hidden while STK is being initiated) -->
        <button
          v-if="!paying"
          class="modal-close"
          @click="closePaymentModal"
          aria-label="Close"
        >×</button>

        <h2>M-Pesa Payment</h2>
        <p>Pay the <strong>Service Fee</strong> of <strong>KES {{ formatMoney(order.service_fee_kes) }}</strong> to confirm your order.</p>
        
        <div class="field" v-if="!waitingForPin">
          <input 
            v-model="phoneNumber" 
            type="tel" 
            placeholder="0712345678" 
            class="phone-input" 
            required
          />
        </div>
        
        <div v-if="paymentError" class="error-box">{{ paymentError }}</div>

        <button 
          v-if="!waitingForPin"
          @click="processPayment" 
          class="btn-modal" 
          :disabled="paying"
        >
          {{ paying ? 'Initiating...' : `Pay KES ${formatMoney(order.service_fee_kes)} Now` }}
        </button>

        <!-- WAITING FOR PIN STATE WITH 25s TIMER -->
        <div v-else class="waiting-box">
          <div class="spinner"></div>
          <p class="waiting-title">STK Push sent to your phone.</p>
          <p class="small-text">Please enter your M-Pesa PIN to complete the payment.</p>
          
          <div v-if="timeRemaining > 0" class="timer-box">
            <p class="timer-text">Automatically checking payment status in <strong>{{ timeRemaining }}s</strong>...</p>
          </div>
          <div v-else class="timer-box timeout">
            <p class="timer-text">Querying payment status...</p>
          </div>

          <button @click="checkPaymentStatus" class="btn-refresh-status" :disabled="checkingStatus">
            {{ checkingStatus ? 'Checking...' : 'I have entered my PIN' }}
          </button>
        </div>

        <button v-if="!waitingForPin" @click="closePaymentModal" class="btn-cancel" :disabled="paying">
          Cancel
        </button>
        <button v-else @click="closePaymentModal" class="btn-cancel">
          Close &amp; check later
        </button>
      </div>
    </div>

    <!-- RECEIPT MODAL -->
    <div v-if="showSuccessModal" class="modal-overlay">
      <div class="modal-content receipt-modal">
        <div class="success-icon">✅</div>
        <h2>Payment Successful!</h2>
        <p>Your service fee was paid successfully. The merchant has been notified.</p>
        
        <div class="receipt-box">
          <div class="receipt-row">
            <span>Checkout ID:</span>
            <strong class="checkout-id-val">{{ checkoutId || 'Pending...' }}</strong>
          </div>
          <div class="receipt-row">
            <span>Service Fee Paid:</span>
            <strong>KES {{ formatMoney(order.service_fee_kes) }}</strong>
          </div>
          <hr />
          <div class="receipt-row highlight">
            <span>Pay on Delivery:</span>
            <strong>KES {{ formatMoney(balanceDue) }}</strong>
          </div>
          <p class="receipt-note">The remaining balance covers gas and delivery fees. Pay this directly to the merchant.</p>
        </div>

        <button @click="showSuccessModal = false; fetchOrderDetails()" class="btn-modal">
          Continue
        </button>
      </div>
    </div>

  </div>
</template>

<script>
export default {
  layout: 'customer',
  data() {
    return {
      orderId: this.$route.query.id,
      order: null,
      items: [],
      loading: true,
      error: null,
      trackingSteps: [
        { status: 'placed', label: 'Order Placed', desc: 'Waiting for merchant to accept.', icon: '📝' },
        { status: 'accepted', label: 'Accepted', desc: 'Merchant is preparing your order.', icon: '✅' },
        { status: 'dispatched', label: 'On the Way', desc: 'Your gas is on the way.', icon: '🛵' },
        { status: 'delivered', label: 'Delivered', desc: 'Enjoy your gas!', icon: '🏠' }
      ],
      
      // Payment State
      showPaymentModal: false,
      phoneNumber: '',
      paying: false,
      paymentError: null,
      waitingForPin: false,
      
      // Timer State (25 Seconds)
      timeRemaining: 25,
      countdownInterval: null,
      checkingStatus: false,

      // Success/Receipt State
      showSuccessModal: false,
      checkoutId: '',
      balanceDue: 0
    }
  },
  computed: {
    calculateTotal() {
      if (!this.order) return 0;
      return (this.order.gas_total_kes || 0) + (this.order.service_fee_kes || 0) + (this.order.delivery_fee_kes || 0);
    }
  },
  mounted() {
    if (!this.orderId) {
      this.$router.push('/customer/orders');
      return;
    }
    this.fetchOrderDetails();
    window.addEventListener('keydown', this.handleKeydown);
  },
  beforeDestroy() {
    this.clearTimer();
    window.removeEventListener('keydown', this.handleKeydown);
  },
  methods: {
    formatMoney(val) {
      return Number(val || 0).toLocaleString('en-KE');
    },
    async fetchOrderDetails() {
      try {
        this.loading = true;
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
    },

    /* ========================================= */
    /* PAYMENT METHODS                           */
    /* ========================================= */
    handleKeydown(e) {
      if (e.key === 'Escape' && this.showPaymentModal && !this.paying) {
        this.closePaymentModal();
      }
    },
    closePaymentModal() {
      if (this.paying) return;
      this.clearTimer();
      if (this.waitingForPin) {
        this.$toast?.info?.('You can check your Orders page to see if the payment went through.');
      }
      this.showPaymentModal = false;
      this.waitingForPin = false;
      this.paymentError = null;
    },
    openPaymentModal() {
      this.paymentError = null;
      this.phoneNumber = '';
      this.showPaymentModal = true;
    },
    async processPayment() {
      if (!this.phoneNumber || this.phoneNumber.length < 9) {
        this.paymentError = "Please enter a valid M-Pesa phone number.";
        return;
      }

      this.paying = true;
      this.paymentError = null;

      try {
        const token = localStorage.getItem('customerToken');
        
        let formattedPhone = this.phoneNumber.replace(/\D/g, '');
        if (formattedPhone.startsWith('0')) {
          formattedPhone = '254' + formattedPhone.substring(1);
        } else if (!formattedPhone.startsWith('254')) {
          formattedPhone = '254' + formattedPhone;
        }

        // Note: We call the same pay-fee endpoint, passing the existing order ID
        const res = await this.$axios.post(`customer/orders/${this.orderId}/pay-fee`, {
          phone: formattedPhone
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        this.checkoutId = res.data.checkout_request_id || 'N/A';
        this.balanceDue = res.data.balance_due_on_delivery || (this.order.gas_total_kes + this.order.delivery_fee_kes);

        // START 25 SECOND COUNTDOWN
        this.waitingForPin = true;
        this.paying = false;
        this.timeRemaining = 25;

        this.countdownInterval = setInterval(() => {
          this.timeRemaining--;
          if (this.timeRemaining <= 0) {
            this.clearTimer();
            this.checkPaymentStatus();
          }
        }, 1000);

      } catch (err) {
        this.paymentError = err.response?.data?.error || err.response?.data?.message || "Payment failed. Please try again.";
        this.paying = false;
      }
    },
    async checkPaymentStatus() {
      if (this.checkingStatus) return;
      
      this.clearTimer();
      this.checkingStatus = true;
      this.paymentError = null;

      try {
        const token = localStorage.getItem('customerToken');
        const res = await this.$axios.post(
          `customer/orders/${this.orderId}/query-status`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const { status, result_desc } = res.data;

        if (status === 'paid') {
          this.waitingForPin = false;
          this.showPaymentModal = false;
          this.showSuccessModal = true;
          return;
        }

        if (status === 'failed') {
          this.waitingForPin = false;
          this.paymentError = result_desc || 'Payment failed. Please try again.';
          return;
        }

        this.paymentError = 'Payment not yet received. Please enter your PIN and tap "I have entered my PIN" again.';
      } catch (err) {
        if (err.response?.status === 429) {
          this.paymentError = 'System busy checking status. Please wait a moment and retry.';
        } else {
          this.paymentError = 'Could not check status. Please try again.';
        }
      } finally {
        this.checkingStatus = false;
      }
    },
    clearTimer() {
      if (this.countdownInterval) {
        clearInterval(this.countdownInterval);
        this.countdownInterval = null;
      }
    }
  }
}
</script>

<style scoped>
.view-order-page { max-width: 1000px; margin: 0 auto; }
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

/* Actions */
.actions-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; text-align: center; }
.actions-card h3 { font-size: 1.1rem; font-weight: 800; color: #1E293B; margin: 0 0 8px; }
.help-text { font-size: 0.9rem; color: #64748b; margin: 0 0 16px; }
.btn-contact { display: inline-block; width: 100%; background: #F97316; color: #fff; padding: 14px; border-radius: 10px; font-weight: 700; text-decoration: none; border: none; cursor: pointer; transition: background 0.2s; box-sizing: border-box; }
.btn-contact:hover { background: #EA580C; }
.btn-contact.disabled { background: #cbd5e1; cursor: not-allowed; }

.pay-fee-card { border: 2px solid #10B981; background: #f0fdf4; }
.pay-btn { background: #10B981 !important; }
.pay-btn:hover { background: #059669 !important; }

/* MODAL & PAYMENT STYLES */
.modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(30, 41, 59, 0.7); display: flex; align-items: center; justify-content: center; z-index: 999; padding: 20px; backdrop-filter: blur(4px); }
.modal-content { background: #fff; border-radius: 20px; padding: 40px; text-align: center; max-width: 400px; width: 100%; animation: slideUp 0.3s ease-out; position: relative; }
@keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

.modal-close { position: absolute; top: 14px; right: 16px; width: 32px; height: 32px; border: none; background: #f1f5f9; color: #475569; font-size: 22px; line-height: 1; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.15s, color 0.15s; }
.modal-close:hover { background: #fee2e2; color: #dc2626; }

.success-icon { font-size: 4rem; margin-bottom: 16px; }
.modal-content h2 { font-size: 1.5rem; font-weight: 900; color: #1E293B; margin-bottom: 12px; border: none; padding: 0; }
.modal-content p { color: #64748b; font-size: 1rem; line-height: 1.5; margin-bottom: 24px; }

.field { display: flex; flex-direction: column; gap: 8px; margin-bottom: 24px; }
.phone-input { padding: 14px; border: 2px solid #e2e8f0; border-radius: 8px; font-size: 16px; width: 100%; outline: none; font-weight: bold; text-align: center; box-sizing: border-box; }
.phone-input:focus { border-color: #F97316; }
.error-box { background: #fee2e2; color: #991b1b; padding: 12px; border-radius: 8px; font-size: 14px; font-weight: 600; margin-bottom: 24px; text-align: left; }

.btn-modal { width: 100%; background: #F97316; color: #fff; border: none; padding: 16px; border-radius: 10px; font-size: 1rem; font-weight: 800; cursor: pointer; transition: background 0.2s; margin-bottom: 12px; }
.btn-modal:hover:not(:disabled) { background: #EA580C; }
.btn-modal:disabled { opacity: 0.7; cursor: not-allowed; }
.btn-cancel { width: 100%; background: #fff; color: #64748b; border: 1px solid #e2e8f0; padding: 16px; border-radius: 10px; font-size: 1rem; font-weight: 800; cursor: pointer; transition: all 0.2s; }
.btn-cancel:hover:not(:disabled) { background: #f1f5f9; }

.waiting-box { background: #f8fafc; border: 1px dashed #cbd5e1; padding: 24px; border-radius: 12px; margin-bottom: 24px; }
.spinner { width: 30px; height: 30px; border: 3px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.waiting-title { font-weight: 700; color: #1E293B; margin-bottom: 8px; }
.small-text { font-size: 0.85rem; color: #64748b; margin-bottom: 16px; }
.timer-box { background: #fff; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px; margin-bottom: 16px; }
.timer-text { font-size: 0.95rem; color: #475569; margin: 0; }
.timer-text strong { color: #F97316; font-size: 1.1rem; }
.timer-box.timeout { border-color: #fca5a5; background: #fee2e2; }
.timer-box.timeout .timer-text { color: #991b1b; font-weight: 600; }
.btn-refresh-status { background: #fff; border: 1px solid #F97316; color: #F97316; padding: 10px; border-radius: 8px; font-weight: 700; width: 100%; cursor: pointer; transition: all 0.2s; }
.btn-refresh-status:hover:not(:disabled) { background: #fff7ed; }
.btn-refresh-status:disabled { opacity: 0.5; cursor: not-allowed; }

/* RECEIPT */
.receipt-modal { max-width: 450px; }
.receipt-box { background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 20px; text-align: left; margin-bottom: 24px; min-width: 0; }
.receipt-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 8px; font-size: 0.95rem; color: #475569; }
.receipt-row strong { color: #1E293B; text-align: right; }
.checkout-id-val { word-break: break-all; font-size: 0.85rem; }
.receipt-box hr { border: none; border-top: 1px dashed #cbd5e1; margin: 12px 0; }
.receipt-row.highlight { font-size: 1.1rem; font-weight: 800; color: #F97316; }
.receipt-row.highlight strong { color: #F97316; }
.receipt-note { font-size: 0.8rem; color: #64748b; margin: 12px 0 0; line-height: 1.4; }

@media (max-width: 400px) {
  .modal-content { padding: 30px 20px; }
  .receipt-row { flex-direction: column; gap: 4px; text-align: left; }
  .receipt-row strong { text-align: left; }
}
</style>