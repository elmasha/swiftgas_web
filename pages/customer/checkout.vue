<template>
  <div class="checkout-page">
    <div class="header-nav">
      <button @click="$router.back()" class="btn-back">← Back to Shop</button>
      <h1>Checkout</h1>
    </div>

    <div class="checkout-grid">
      <!-- Left Column: Order Summary (Sticky) -->
      <div class="order-summary-wrapper">
        <div class="order-summary">
          <h2>Order Summary</h2>
          
          <div class="summary-row">
            <span>Product</span>
            <span class="summary-value">{{ productName }}</span>
          </div>
          <div class="summary-row">
            <span>Gas Price</span>
            <span class="summary-value">KES {{ formatMoney(gasPrice) }}</span>
          </div>
          <div class="summary-row">
            <span>Delivery Fee</span>
            <span class="summary-value">KES {{ formatMoney(deliveryFee) }}</span>
          </div>
          <div class="summary-row paid-online">
            <div class="label-with-badge">
              <span>Service Fee (Pay Now)</span>
              <span class="badge-mpesa">M-Pesa</span>
            </div>
            <span class="summary-value">KES {{ formatMoney(serviceFee) }}</span>
          </div>
          
          <div class="total-card">
            <span>Total</span>
            <span class="total-amount">KES {{ formatMoney(total) }}</span>
          </div>
        </div>
      </div>

      <!-- Right Column: Delivery Details -->
      <div class="delivery-details">
        <h2>Delivery Details</h2>
        
        <div class="field">
          <label>Delivery Location</label>
          <div class="address-box" :class="{ 'is-loading': locating }">
            <span class="address-icon">📍</span>
            <textarea 
              v-model="addressText" 
              rows="2" 
              :placeholder="locating ? 'Detecting your location...' : 'Address details'" 
              readonly
            ></textarea>
          </div>
          <p class="helper-text" v-if="!locating">Detected via GPS. You can't edit this manually right now.</p>
        </div>

        <div v-if="error" class="error-box">
          <span>⚠️</span> {{ error }}
        </div>

        <button 
          @click="openPaymentModal" 
          class="btn-place-order" 
          :disabled="locating || fetchingFees || !addressText || submittingOrder"
        >
          <span v-if="submittingOrder" class="btn-spinner"></span>
          {{ submittingOrder ? 'Initializing Order...' : (locating || fetchingFees ? 'Loading...' : `Pay Service Fee (KES ${formatMoney(serviceFee)})`) }}
        </button>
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

        <div class="modal-header">
          <div class="mpesa-logo">M-PESA</div>
          <h2>Complete Payment</h2>
          <p>Pay the <strong>Service Fee</strong> of <strong>KES {{ formatMoney(serviceFee) }}</strong> to place your order.</p>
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
          {{ paying ? 'Initiating...' : `Pay KES ${formatMoney(serviceFee)} Now` }}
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
        <div class="success-animation">
          <div class="success-icon">✅</div>
        </div>
        <h2>Order Placed!</h2>
        <p>Your service fee was paid successfully. Here is your receipt:</p>
        
        <div class="receipt-box">
          <div class="receipt-row">
            <span>Checkout ID:</span>
            <strong class="checkout-id-val">{{ checkoutId || 'Pending...' }}</strong>
          </div>
          <div class="receipt-row">
            <span>Service Fee Paid:</span>
            <strong>KES {{ formatMoney(serviceFee) }}</strong>
          </div>
          
          <div class="receipt-divider">
            <span class="scissors">✂️</span>
          </div>
          
          <div class="receipt-row highlight">
            <span>Pay on Delivery:</span>
            <strong>KES {{ formatMoney(balanceDue) }}</strong>
          </div>
          <p class="receipt-note">The remaining balance covers gas and delivery fees. Pay this directly to the merchant in cash or M-Pesa.</p>
        </div>

        <button @click="$router.push('/customer/orders')" class="btn-modal">
          View My Orders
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
      shopId: this.$route.query.shop_id,
      stockId: this.$route.query.stock_id,
      productName: this.$route.query.product_name,
      gasPrice: parseFloat(this.$route.query.price) || 0,
      
      deliveryFee: 0,
      serviceFee: 0,
      fetchingFees: true,
      
      lat: -1.286389, 
      lng: 36.817223,
      addressText: '',
      
      locating: true,
      error: null,
      submittingOrder: false,
      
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
      createdOrderId: null,
      checkoutId: '',
      balanceDue: 0
    }
  },
  computed: {
    total() {
      return this.gasPrice + this.deliveryFee + this.serviceFee;
    }
  },
  mounted() {
    this.fetchFees();
    this.getLocation();
    window.addEventListener('keydown', this.handleKeydown);
  },
  beforeDestroy() {
    this.clearTimer();
    window.removeEventListener('keydown', this.handleKeydown);
  },
  methods: {
    formatMoney(val) {
      return Number(val).toLocaleString('en-KE');
    },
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
    async fetchFees() {
      try {
        this.fetchingFees = true;
        const res = await this.$axios.get('reference/fees');
        this.deliveryFee = res.data.delivery_fee || 250;
        this.serviceFee = res.data.service_fee || 30;
      } catch (err) {
        console.error("Failed to fetch fees, using defaults:", err);
        this.deliveryFee = 250;
        this.serviceFee = 30;
      } finally {
        this.fetchingFees = false;
      }
    },
    getLocation() {
      if (!navigator.geolocation) {
        this.addressText = "Nairobi, Kenya (Default)";
        this.locating = false;
        return;
      }
      
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          this.lat = position.coords.latitude;
          this.lng = position.coords.longitude;
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${this.lat}&lon=${this.lng}`);
            const data = await res.json();
            this.addressText = data.display_name || "Detected Location";
          } catch (e) {
            this.addressText = "Detected Location";
          } finally {
            this.locating = false;
          }
        },
        () => {
          this.addressText = "Nairobi, Kenya (Default)";
          this.locating = false;
        },
        { timeout: 10000 }
      );
    },
    async openPaymentModal() {
      this.error = null;
      this.paymentError = null;
      this.phoneNumber = '';
      this.submittingOrder = true;
      
      try {
        const token = localStorage.getItem('customerToken');
        if (!token) {
          this.$router.push('/customer-login');
          return;
        }

        const payload = {
          items: [{ stock_item_id: this.stockId, quantity: 1 }],
          customer_lat: this.lat,
          customer_lng: this.lng,
          delivery_fee_kes: this.deliveryFee,
          service_fee_kes: this.serviceFee, 
          address_text: this.addressText
        };

        const res = await this.$axios.post('customer/orders', payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        this.createdOrderId = res.data.order_id || res.data.id;
        this.showPaymentModal = true;
        
      } catch (err) {
        this.error = err.response?.data?.message || err.response?.data?.error || "Failed to initialize order.";
      } finally {
        this.submittingOrder = false;
      }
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

        const res = await this.$axios.post(`customer/orders/${this.createdOrderId}/pay-fee`, {
          phone: formattedPhone
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        this.checkoutId = res.data.checkout_request_id || 'N/A';
        this.balanceDue = res.data.balance_due_on_delivery || (this.gasPrice + this.deliveryFee);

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
          `customer/orders/${this.createdOrderId}/query-status`,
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

        // pending
        this.paymentError = 'Payment not yet received. Please enter your PIN and tap "I have entered my PIN" again, or check your Orders page.';
      } catch (err) {
        if (err.response?.status === 429) {
          this.paymentError = 'System busy checking status. Please wait a moment and retry.';
        } else {
          this.paymentError = 'Could not check status. Please try again or check your Orders page.';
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
.checkout-page { max-width: 1000px; margin: 0 auto; padding-bottom: 40px; }

/* Header */
.header-nav { display: flex; align-items: center; gap: 16px; margin-bottom: 32px; }
.btn-back { background: transparent; border: none; color: #F97316; font-weight: 700; cursor: pointer; padding: 0; font-size: 1rem; transition: color 0.2s; }
.btn-back:hover { color: #EA580C; }
.header-nav h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0; }

/* Grid Layout */
.checkout-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; }
@media (max-width: 768px) { .checkout-grid { grid-template-columns: 1fr; } }

/* Left: Order Summary */
.order-summary-wrapper { position: sticky; top: 100px; }
.order-summary { background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 32px; }
h2 { font-size: 1.2rem; font-weight: 800; color: #1E293B; margin: 0 0 24px; border-bottom: 1px solid #f1f5f9; padding-bottom: 16px; }

.summary-row { display: flex; justify-content: space-between; padding: 14px 0; font-size: 0.95rem; color: #475569; border-bottom: 1px dashed #f1f5f9; }
.summary-value { font-weight: 700; color: #1E293B; text-align: right; max-width: 60%; }

.paid-online { color: #10b981; font-weight: 700; border-bottom: none; margin-top: 8px; background: #f0fdf4; padding: 14px; border-radius: 12px; }
.label-with-badge { display: flex; flex-direction: column; gap: 4px; }
.badge-mpesa { font-size: 0.65rem; background: #10b981; color: #fff; padding: 2px 6px; border-radius: 4px; width: max-content; text-transform: uppercase; letter-spacing: 0.5px; }

.total-card { background: #1E293B; color: #fff; padding: 20px; border-radius: 16px; margin-top: 24px; display: flex; justify-content: space-between; align-items: center; }
.total-card span:first-child { font-weight: 600; font-size: 1.1rem; }
.total-amount { font-size: 1.5rem; font-weight: 900; color: #F97316; }

/* Right: Delivery Details */
.delivery-details { background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 32px; }

.field { display: flex; flex-direction: column; gap: 8px; margin-bottom: 24px; }
.field label { font-size: 0.85rem; font-weight: 800; text-transform: uppercase; color: #1E293B; letter-spacing: 0.5px; }

.address-box { display: flex; align-items: flex-start; gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; transition: border-color 0.2s; }
.address-box.is-loading { opacity: 0.7; }
.address-icon { font-size: 1.5rem; }
.address-box textarea { width: 100%; border: none; background: transparent; font-size: 0.95rem; font-family: inherit; resize: none; color: #475569; outline: none; padding: 0; line-height: 1.5; }
.helper-text { font-size: 0.8rem; color: #94a3b8; margin: 0; }

.error-box { background: #fee2e2; color: #991b1b; padding: 16px; border-radius: 12px; font-size: 0.9rem; font-weight: 600; margin-bottom: 24px; display: flex; align-items: center; gap: 8px; }

.btn-place-order { width: 100%; background: #F97316; color: #fff; border: none; padding: 18px; border-radius: 12px; font-size: 1.1rem; font-weight: 800; cursor: pointer; transition: background 0.2s, transform 0.1s; display: flex; justify-content: center; align-items: center; gap: 8px; }
.btn-place-order:hover:not(:disabled) { background: #EA580C; transform: translateY(-1px); }
.btn-place-order:disabled { opacity: 0.7; cursor: not-allowed; }
.btn-spinner { width: 20px; height: 20px; border: 3px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 1s linear infinite; }

/* MODAL STYLES */
.modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(30, 41, 59, 0.7); display: flex; align-items: center; justify-content: center; z-index: 999; padding: 20px; backdrop-filter: blur(4px); }
.modal-content { background: #fff; border-radius: 24px; padding: 40px; text-align: center; max-width: 420px; width: 100%; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); position: relative; }
@keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

.modal-close { position: absolute; top: 16px; right: 16px; width: 36px; height: 36px; border: none; background: #f1f5f9; color: #475569; font-size: 24px; line-height: 1; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
.modal-close:hover { background: #fee2e2; color: #dc2626; }

.modal-header { margin-bottom: 24px; }
.mpesa-logo { display: inline-block; background: #10b981; color: #fff; font-weight: 900; font-size: 1.2rem; padding: 8px 16px; border-radius: 8px; margin-bottom: 16px; letter-spacing: -0.5px; }
.modal-content h2 { font-size: 1.5rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; }
.modal-content p { color: #64748b; font-size: 0.95rem; line-height: 1.5; margin: 0; }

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

/* RECEIPT */
.receipt-modal { max-width: 420px; }
.success-animation { margin-bottom: 16px; animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
@keyframes popIn { 0% { transform: scale(0.5); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
.success-icon { font-size: 4rem; }

.receipt-box { background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 16px; padding: 24px; text-align: left; margin-bottom: 24px; }
.receipt-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 8px; font-size: 0.95rem; color: #475569; }
.receipt-row strong { color: #1E293B; text-align: right; }
.checkout-id-val { word-break: break-all; font-size: 0.85rem; font-family: monospace; }

.receipt-divider { position: relative; text-align: center; margin: 20px 0; border-top: 1px dashed #cbd5e1; }
.scissors { position: absolute; top: -12px; left: 50%; transform: translateX(-50%); background: #f8fafc; padding: 0 8px; font-size: 1rem; color: #94a3b8; }

.receipt-row.highlight { font-size: 1.1rem; font-weight: 800; color: #F97316; margin-top: 4px; }
.receipt-row.highlight strong { color: #F97316; }
.receipt-note { font-size: 0.8rem; color: #64748b; margin: 12px 0 0; line-height: 1.5; }

/* MOBILE ADJUSTMENTS */
@media (max-width: 500px) {
  .order-summary-wrapper { position: static; }
  .order-summary, .delivery-details { padding: 24px; }
  .modal-content { padding: 30px 20px; }
  .receipt-row { flex-direction: column; gap: 4px; text-align: left; }
  .receipt-row strong { text-align: left; }
}

@keyframes spin { to { transform: rotate(360deg); } }
</style>