<template>
  <div class="vendor-billing">
    <div class="header">
      <h1>Subscription & Billing</h1>
      <p class="subtitle">Manage your plan, view invoices, and unlock more features.</p>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading billing details...</p>
    </div>

    <div v-else class="billing-content">
      
      <!-- Current Plan Status -->
      <div class="current-plan-card">
        <div class="plan-header">
          <div>
            <span class="label">Current Plan</span>
            <h2 class="plan-name">{{ currentTier ? currentTier.name : 'No Active Plan' }}</h2>
          </div>
          <span :class="['status-badge', (merchant?.subscription_status || 'unknown').toLowerCase()]">
            {{ (merchant?.subscription_status || 'Unknown').toUpperCase() }}
          </span>
        </div>
        
        <div class="plan-body">
          <div class="plan-details">
            <div class="detail-row">
              <span class="detail-label">Next Renewal</span>
              <span class="detail-value">{{ formatDate(merchant?.subscription_renews_at) }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Amount Due</span>
              <span class="detail-value">KES {{ formatMoney(currentTier?.monthly_fee_kes || 0) }}</span>
            </div>
          </div>
          
          <div v-if="merchant?.subscription_status !== 'active'" class="warning-box">
            ⚠️ Your subscription is {{ merchant?.subscription_status }}. Please renew to keep your shop visible.
          </div>
        </div>
      </div>

      <!-- Available Plans -->
      <h2 class="section-title">Available Plans</h2>
      <div class="plans-grid">
        <div v-for="tier in tiers" :key="tier.id" :class="['plan-card', { current: merchant?.tier_id === tier.id }]">
          <div class="plan-badge" v-if="merchant?.tier_id === tier.id">Current Plan</div>
          
          <h3 class="plan-title">{{ tier.name }}</h3>
          <!-- FIX: Ensure the price formats correctly -->
          <p class="plan-price">
            KES {{ formatMoney(tier.monthly_fee_kes) }}<span>/mo</span>
          </p>
          
          <ul class="plan-features">
            <li v-if="tier.max_locations">✓ Up to {{ tier.max_locations }} shop locations</li>
            <li v-else>✓ Unlimited locations</li>
            <li v-if="tier.max_stock_items">✓ Up to {{ tier.max_stock_items }} stock items</li>
            <li v-else>✓ Unlimited stock items</li>
            <li v-for="feat in parseFeatures(tier.features)" :key="feat">✓ {{ formatFeature(feat) }}</li>
          </ul>

          <button 
            @click="openPaymentModal(tier)" 
            class="btn-subscribe"
            :class="{ 'btn-outline': merchant?.tier_id === tier.id }"
            :disabled="merchant?.tier_id === tier.id || paying || waitingForPin"
          >
            {{ merchant?.tier_id === tier.id ? 'Active Plan' : 'Subscribe Now' }}
          </button>
        </div>
      </div>

      <!-- Invoice History -->
      <h2 class="section-title">Payment History</h2>
      <div class="invoices-card">
        <div v-if="invoices.length === 0" class="empty-invoices">
          <p>No past invoices found.</p>
        </div>
        <div v-else class="invoice-list">
          <div v-for="inv in invoices" :key="inv.id" class="invoice-row">
            <div class="inv-info">
              <span class="inv-id">INV-{{ inv.id.substring(0, 8) }}</span>
              <span class="inv-date">Due: {{ formatDate(inv.due_at) }}</span>
            </div>
            <div class="inv-amount">KES {{ formatMoney(inv.amount_kes) }}</div>
            <span :class="['inv-status', inv.status]">{{ inv.status }}</span>
          </div>
        </div>
      </div>

    </div>

    <!-- PAYMENT MODAL (Strictly locked) -->
    <div v-if="showPaymentModal" class="modal-overlay" @click.self="handleOverlayClick">
      <div class="modal-content">
        <!-- Only show close button when we are NOT waiting -->
        <button 
          v-if="!paying && !waitingForPin" 
          class="modal-close" 
          @click="closeModal" 
          aria-label="Close"
        >×</button>

        <div class="modal-header">
          <div class="mpesa-logo">M-PESA</div>
          <h2>Subscription Payment</h2>
          <p>Pay <strong>KES {{ formatMoney(selectedTier?.monthly_fee_kes) }}</strong> for the <strong>{{ selectedTier?.name }}</strong> plan.</p>
        </div>
        
        <div class="field" v-if="!waitingForPin">
          <input 
            v-model="phoneNumber" 
            type="tel" 
            placeholder="0712 345 678" 
            class="phone-input" 
            required
          />
          <p class="input-hint">Enter the M-Pesa number to receive the STK push.</p>
        </div>
        
        <div v-if="paymentError" class="error-box">
          <span>⚠️</span> {{ paymentError }}
        </div>

        <button 
          v-if="!waitingForPin"
          @click="processPayment" 
          class="btn-modal" 
          :disabled="paying"
        >
          {{ paying ? 'Initiating...' : `Pay KES ${formatMoney(selectedTier?.monthly_fee_kes)} Now` }}
        </button>

        <!-- WAITING FOR PIN STATE WITH 25s TIMER -->
        <div v-else class="waiting-box">
          <div class="spinner-wrapper">
            <div class="spinner"></div>
          </div>
          <p class="waiting-title">STK Push sent to your phone.</p>
          <p class="small-text">Please enter your M-Pesa PIN to complete the payment.</p>
          
          <div v-if="timeRemaining > 0" class="timer-box">
            <div class="timer-progress" :style="{ width: (timeRemaining / 25) * 100 + '%' }"></div>
            <p class="timer-text">Auto-checking in <strong>{{ timeRemaining }}s</strong></p>
          </div>
          <div v-else class="timer-box timeout">
            <p class="timer-text">Querying payment status...</p>
          </div>

          <button @click="checkPaymentStatus" class="btn-refresh-status" :disabled="checkingStatus">
            {{ checkingStatus ? 'Checking...' : 'I have entered my PIN' }}
          </button>
        </div>

        <!-- Cancel is ONLY visible before STK push starts -->
        <button v-if="!waitingForPin" @click="closeModal" class="btn-cancel" :disabled="paying">
          Cancel
        </button>
        <button 
          v-else 
          @click="handleManualCancel" 
          class="btn-cancel" 
          :disabled="checkingStatus"
        >
          Cancel &amp; check later
        </button>
      </div>
    </div>

    <!-- SUCCESS MODAL -->
    <div v-if="showSuccessModal" class="modal-overlay">
      <div class="modal-content receipt-modal">
        <div class="success-animation">
          <div class="success-icon">✅</div>
        </div>
        <h2>Subscription Activated!</h2>
        <p>Your payment was received and your <strong>{{ selectedTier?.name }}</strong> plan is now active.</p>
        
        <div class="receipt-box">
          <div class="receipt-row">
            <span>Transaction ID:</span>
            <strong class="checkout-id-val">{{ checkoutId || 'Pending...' }}</strong>
          </div>
          <div class="receipt-row">
            <span>Amount Paid:</span>
            <strong>KES {{ formatMoney(selectedTier?.monthly_fee_kes) }}</strong>
          </div>
          <hr />
          <div class="receipt-row highlight">
            <span>Valid Until:</span>
            <strong>{{ formatDate(new Date(new Date().setMonth(new Date().getMonth() + 1))) }}</strong>
          </div>
        </div>

        <button @click="finishPayment" class="btn-modal">
          Back to Dashboard
        </button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  layout: 'vendor',
  data() {
    return {
      loading: true,
      merchant: null,
      tiers: [],
      invoices: [],
      
      // Payment State
      showPaymentModal: false,
      selectedTier: null,
      phoneNumber: '',
      paying: false,
      paymentError: null,
      waitingForPin: false,
      
      // Timer State (25 Seconds)
      timeRemaining: 25,
      countdownInterval: null,
      checkingStatus: false,

      // Success State
      showSuccessModal: false,
      checkoutId: '',
    };
  },
  computed: {
    // FIX: Ensure we match the backend property (tier_id) 
    currentTier() {
      if (!this.merchant || !this.merchant.tier_id) return null;
      return this.tiers.find(t => t.id === this.merchant.tier_id) || null;
    }
  },
  mounted() {
    this.fetchBillingData();
    window.addEventListener('keydown', this.handleKeydown);
  },
  beforeDestroy() {
    this.clearTimer();
    window.removeEventListener('keydown', this.handleKeydown);
  },
  methods: {
    // FIX: Robust money formatter that doesn't truncate strings
    formatMoney(val) {
      if (val === null || val === undefined) return '0';
      const num = Number(val);
      if (isNaN(num)) return '0';
      // Force to 2 decimals, then strip trailing zeros for clean look
      return num.toLocaleString('en-KE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    },
    formatDate(dateString) {
      if (!dateString) return 'N/A';
      return new Date(dateString).toLocaleDateString('en-KE', {
        year: 'numeric', month: 'short', day: 'numeric'
      });
    },
    formatFeature(feat) {
      return feat.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    },
    parseFeatures(features) {
      if (!features) return [];
      try {
        return Array.isArray(features) ? features : JSON.parse(features);
      } catch { return []; }
    },
    async fetchBillingData() {
      try {
        this.loading = true;
        const token = localStorage.getItem('vendorToken');
        if (!token) {
          this.$router.push('/vendor-login');
          return;
        }
        const headers = { Authorization: `Bearer ${token}` };

        const [meRes, tiersRes, invoicesRes] = await Promise.all([
          this.$axios.get('merchant/subscription', { headers }),
          this.$axios.get('merchant/subscription/tiers', { headers }),
          this.$axios.get('merchant/subscription/invoices', { headers })
        ]);

        // FIX: Properly extract merchant object
        this.merchant = meRes.data.merchant;
        this.tiers = tiersRes.data || [];
        this.invoices = invoicesRes.data || [];
        
      } catch (err) {
        console.error('Failed to load billing data:', err);
      } finally {
        this.loading = false;
      }
    },
    
    // --- MODAL CONTROL ---
    handleKeydown(e) {
      if (e.key === 'Escape' && this.showPaymentModal && !this.paying && !this.waitingForPin) {
        this.closeModal();
      }
    },
    handleOverlayClick() {
      if (this.paying || this.waitingForPin) return;
      this.closeModal();
    },
    handleManualCancel() {
      if (this.checkingStatus) return;
      this.clearTimer();
      this.showPaymentModal = false;
      this.waitingForPin = false;
      this.paymentError = null;
      this.$toast?.info?.('You can check your Payment History to confirm if the payment went through.');
    },
    openPaymentModal(tier) {
      this.selectedTier = tier;
      this.showPaymentModal = true;
      this.paymentError = null;
      this.phoneNumber = '';
      this.waitingForPin = false;
    },
    closeModal() {
      if (this.paying || this.waitingForPin) return;
      this.clearTimer();
      this.showPaymentModal = false;
      this.paymentError = null;
    },
    
    // --- PAYMENT FLOW ---
    async processPayment() {
      if (!this.phoneNumber || this.phoneNumber.length < 9) {
        this.paymentError = 'Please enter a valid M-Pesa phone number.';
        return;
      }

      this.paying = true;
      this.paymentError = null;

      try {
        const token = localStorage.getItem('vendorToken');
        
        let formattedPhone = this.phoneNumber.replace(/\D/g, '');
        if (formattedPhone.startsWith('0')) formattedPhone = '254' + formattedPhone.substring(1);
        else if (!formattedPhone.startsWith('254')) formattedPhone = '254' + formattedPhone;

        const res = await this.$axios.post('merchant/subscription/pay', {
          tier_id: this.selectedTier.id,
          phone: formattedPhone
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        this.checkoutId = res.data.checkout_request_id || 'N/A';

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
        this.paymentError = err.response?.data?.error || err.response?.data?.message || 'Payment failed. Please try again.';
        this.paying = false;
      }
    },
    
    async checkPaymentStatus() {
      if (this.checkingStatus) return;
      
      this.clearTimer();
      this.checkingStatus = true;
      this.paymentError = null;

      try {
        const token = localStorage.getItem('vendorToken');
        
        const res = await this.$axios.post(
          `merchant/subscription/query-status`,
          { checkout_request_id: this.checkoutId },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const { status, result_desc } = res.data;

        if (status === 'paid' || status === 'success') {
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
          this.fetchBillingData();
          this.showPaymentModal = false;
          this.waitingForPin = false;
          this.$toast?.info?.('Checking your payment history. If you paid, the plan will update shortly.');
        }
      } finally {
        this.checkingStatus = false;
      }
    },
    
    finishPayment() {
      this.showSuccessModal = false;
      this.fetchBillingData();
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
/* ... CSS stays completely identical to your previous version ... */
.vendor-billing { max-width: 1000px; margin: 0 auto; padding-bottom: 40px; }
.header { margin-bottom: 32px; }
.header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 4px; }
.subtitle { color: #64748b; font-size: 1rem; margin: 0; }

/* Current Plan Card */
.current-plan-card { background: #1E293B; color: #fff; border-radius: 20px; padding: 32px; margin-bottom: 40px; box-shadow: 0 10px 30px -10px rgba(30, 41, 59, 0.3); }
.plan-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
.plan-header .label { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; font-weight: 700; }
.plan-name { font-size: 2rem; font-weight: 900; margin: 4px 0 0; }

.plan-body { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 20px; }
.plan-details { display: flex; gap: 48px; }
.detail-row { display: flex; flex-direction: column; gap: 4px; }
.detail-label { font-size: 0.85rem; color: #94a3b8; font-weight: 600; }
.detail-value { font-size: 1.1rem; font-weight: 700; }

.warning-box { background: rgba(239, 68, 68, 0.2); color: #fca5a5; padding: 12px 16px; border-radius: 10px; font-size: 0.9rem; font-weight: 600; border: 1px solid rgba(239, 68, 68, 0.3); }

.status-badge { padding: 6px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 800; letter-spacing: 0.5px; }
.status-badge.active { background: #10b981; color: #fff; }
.status-badge.trial { background: #3b82f6; color: #fff; }
.status-badge.expired, .status-badge.grace { background: #ef4444; color: #fff; }
.status-badge.unknown { background: #64748b; color: #fff; }

/* Available Plans */
.section-title { font-size: 1.4rem; font-weight: 900; color: #1E293B; margin: 0 0 24px; }
.plans-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; margin-bottom: 48px; }

.plan-card { background: #fff; border: 2px solid #e2e8f0; border-radius: 20px; padding: 32px; position: relative; transition: all 0.2s; display: flex; flex-direction: column; }
.plan-card:hover { border-color: #cbd5e1; transform: translateY(-2px); box-shadow: 0 10px 20px -10px rgba(0,0,0,0.05); }
.plan-card.current { border-color: #10b981; background: #f0fdf4; }

.plan-badge { position: absolute; top: 0; right: 24px; transform: translateY(-50%); background: #10b981; color: #fff; padding: 4px 12px; border-radius: 999px; font-size: 0.75rem; font-weight: 800; }

.plan-title { font-size: 1.3rem; font-weight: 900; color: #1E293B; margin: 0 0 12px; }
.plan-price { font-size: 2rem; font-weight: 900; color: #F97316; margin: 0 0 24px; }
.plan-price span { font-size: 1rem; color: #64748b; font-weight: 600; }

.plan-features { list-style: none; padding: 0; margin: 0 0 32px; flex: 1; }
.plan-features li { padding: 8px 0; color: #475569; font-size: 0.95rem; display: flex; gap: 8px; }

.btn-subscribe { width: 100%; padding: 14px; background: #F97316; color: #fff; border: none; border-radius: 12px; font-weight: 800; cursor: pointer; transition: all 0.2s; }
.btn-subscribe:hover:not(:disabled) { background: #EA580C; }
.btn-subscribe:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-outline { background: transparent; color: #10b981; border: 2px solid #10b981; }
.btn-outline:hover:not(:disabled) { background: #10b981; color: #fff; }

/* Invoices */
.invoices-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 24px; }
.empty-invoices { text-align: center; padding: 24px; color: #64748b; }
.invoice-list { display: flex; flex-direction: column; }
.invoice-row { display: flex; justify-content: space-between; align-items: center; padding: 16px 0; border-bottom: 1px solid #f1f5f9; }
.invoice-row:last-child { border-bottom: none; }
.inv-info { display: flex; flex-direction: column; gap: 4px; }
.inv-id { font-weight: 800; color: #1E293B; font-size: 0.95rem; }
.inv-date { font-size: 0.8rem; color: #64748b; }
.inv-amount { font-weight: 700; color: #1E293B; margin-left: auto; margin-right: 24px; }
.inv-status { padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; }
.inv-status.paid { background: #dcfce7; color: #15803d; }
.inv-status.pending { background: #fef3c7; color: #b45309; }
.inv-status.failed { background: #fee2e2; color: #b91c1c; }

/* Modal */
.modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(30, 41, 59, 0.7); display: flex; align-items: center; justify-content: center; z-index: 999; padding: 20px; backdrop-filter: blur(4px); }
.modal-content { background: #fff; border-radius: 24px; padding: 40px; text-align: center; max-width: 420px; width: 100%; animation: slideUp 0.3s ease-out; position: relative; }
@keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

.modal-close { position: absolute; top: 16px; right: 16px; width: 36px; height: 36px; border: none; background: #f1f5f9; color: #475569; font-size: 24px; line-height: 1; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
.modal-close:hover { background: #fee2e2; color: #dc2626; }

.modal-header { margin-bottom: 24px; }
.mpesa-logo { display: inline-block; background: #10b981; color: #fff; font-weight: 900; font-size: 1.2rem; padding: 8px 16px; border-radius: 8px; margin-bottom: 16px; letter-spacing: -0.5px; }
.modal-content h2 { font-size: 1.5rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; }
.modal-content p { color: #64748b; font-size: 0.95rem; line-height: 1.5; margin: 0; }

.field { margin-bottom: 24px; }
.phone-input { padding: 16px; border: 2px solid #e2e8f0; border-radius: 12px; font-size: 1.2rem; width: 100%; outline: none; font-weight: 800; text-align: center; box-sizing: border-box; letter-spacing: 2px; transition: border-color 0.2s; }
.phone-input:focus { border-color: #F97316; box-shadow: 0 0 0 4px rgba(249, 115, 22, 0.1); }
.input-hint { font-size: 0.8rem; color: #94a3b8; margin: 8px 0 0; }

/* Waiting Box */
.waiting-box { background: #f8fafc; border: 1px dashed #cbd5e1; padding: 24px; border-radius: 16px; margin-bottom: 24px; }
.spinner-wrapper { display: flex; justify-content: center; margin-bottom: 16px; }
.waiting-box .spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; }
.waiting-title { font-weight: 800; color: #1E293B; margin-bottom: 8px; font-size: 1.05rem; }
.small-text { font-size: 0.9rem; color: #64748b; margin-bottom: 24px; }

.timer-box { position: relative; background: #fff; border: 1px solid #e2e8f0; padding: 12px; border-radius: 10px; margin-bottom: 16px; overflow: hidden; }
.timer-progress { position: absolute; top: 0; left: 0; height: 100%; background: rgba(249, 115, 22, 0.1); transition: width 1s linear; z-index: 1; }
.timer-text { position: relative; z-index: 2; font-size: 0.95rem; color: #475569; margin: 0; font-weight: 600; }
.timer-text strong { color: #F97316; font-size: 1.1rem; }
.timer-box.timeout { border-color: #fca5a5; background: #fee2e2; }
.timer-box.timeout .timer-text { color: #991b1b; }

.btn-refresh-status { background: #fff; border: 2px solid #F97316; color: #F97316; padding: 12px; border-radius: 10px; font-weight: 800; width: 100%; cursor: pointer; transition: all 0.2s; margin-bottom: 12px; }
.btn-refresh-status:hover:not(:disabled) { background: #fff7ed; }
.btn-refresh-status:disabled { opacity: 0.5; cursor: not-allowed; }

.btn-modal { width: 100%; background: #F97316; color: #fff; border: none; padding: 16px; border-radius: 12px; font-size: 1rem; font-weight: 800; cursor: pointer; transition: background 0.2s; margin-bottom: 12px; }
.btn-modal:hover:not(:disabled) { background: #EA580C; }
.btn-modal:disabled { opacity: 0.7; cursor: not-allowed; }
.btn-cancel { width: 100%; background: transparent; color: #64748b; border: none; padding: 12px; border-radius: 10px; font-size: 0.95rem; font-weight: 700; cursor: pointer; transition: color 0.2s; }
.btn-cancel:hover:not(:disabled) { color: #1E293B; background: #f1f5f9; }

.loading-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }

.error-box { background: #fee2e2; color: #991b1b; padding: 12px; border-radius: 8px; font-size: 0.9rem; font-weight: 600; margin-bottom: 24px; text-align: left; display: flex; align-items: center; gap: 8px; }

/* RECEIPT */
.receipt-modal { max-width: 420px; }
.success-animation { margin-bottom: 16px; animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
@keyframes popIn { 0% { transform: scale(0.5); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
.success-icon { font-size: 4rem; }

.receipt-box { background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 16px; padding: 24px; text-align: left; margin-bottom: 24px; }
.receipt-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 8px; font-size: 0.95rem; color: #475569; }
.receipt-row strong { color: #1E293B; text-align: right; }
.checkout-id-val { word-break: break-all; font-size: 0.85rem; font-family: monospace; }
.receipt-box hr { border: none; border-top: 1px dashed #cbd5e1; margin: 12px 0; }
.receipt-row.highlight { font-size: 1.1rem; font-weight: 800; color: #F97316; margin-top: 4px; }
.receipt-row.highlight strong { color: #F97316; }

/* MOBILE */
@media (max-width: 500px) {
  .modal-content { padding: 30px 20px; }
  .receipt-row { flex-direction: column; gap: 4px; text-align: left; }
  .receipt-row strong { text-align: left; }
  .invoice-row { flex-direction: column; align-items: flex-start; gap: 8px; }
  .inv-amount { margin: 0; }
}
</style>