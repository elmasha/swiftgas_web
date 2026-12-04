<template>
  <div class="vendor-home">
    <!-- Loading State -->
    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading your dashboard...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="error-state">
      <div class="error-icon">⚠️</div>
      <h3>Something went wrong</h3>
      <p>{{ error }}</p>
      <button @click="loadDashboard" class="btn-retry">Try Again</button>
    </div>

    <template v-else>
      <!-- Subscription Warning Banner -->
      <div v-if="shop && !isSubscribed" class="subscription-warning">
        <div class="warning-icon">⚠️</div>
        <div class="warning-text">
          <h3>Active subscription required</h3>
          <p>Your account is currently on a <strong>{{ subscriptionStatus }}</strong> plan. You must upgrade to a paid plan to add or edit products and make your shop visible to customers.</p>
        </div>
        <button @click="$router.push('/vendor/billing')" class="btn-warning-action">Upgrade Plan</button>
      </div>

      <!-- Top Header: Shop Details & Status Toggle -->
      <div class="shop-header">
        <div class="shop-info">
          <div class="shop-title-row">
            <h1>{{ shop ? shop.shop_name : 'No Shop Registered' }}</h1>
            <span v-if="shop" :class="['status-pill', isOpen ? 'open' : 'closed']">
              {{ isOpen ? '● Open' : '● Closed' }}
            </span>
          </div>
          <p class="address" v-if="shop">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
            {{ shop.address_text }}
          </p>
        </div>

        <div class="shop-actions" v-if="shop">
          <div class="switch-wrapper">
            <span class="switch-label">{{ isOpen ? 'Accepting Orders' : 'Paused' }}</span>
            <label class="switch">
              <input
                type="checkbox"
                v-model="isOpen"
                @change="toggleShopStatus"
                :disabled="updatingStatus"
              >
              <span class="slider round"></span>
            </label>
          </div>
        </div>
      </div>

      <!-- Quick Stats Overview -->
      <div class="stats-grid" v-if="shop && stock.length > 0">
        <div class="stat-card">
          <div class="stat-icon">📦</div>
          <div class="stat-info">
            <span class="stat-label">Total Items</span>
            <span class="stat-value">{{ stock.length }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon warning">⚠️</div>
          <div class="stat-info">
            <span class="stat-label">Low Stock</span>
            <span class="stat-value" :class="{ 'text-red': lowStockCount > 0 }">{{ lowStockCount }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon success">💰</div>
          <div class="stat-info">
            <span class="stat-label">Inventory Value</span>
            <span class="stat-value">KES {{ formatMoney(totalInventoryValue) }}</span>
          </div>
        </div>
      </div>

      <!-- Action Bar -->
      <div class="action-bar">
        <button @click="goToAddProduct" class="btn-primary">
          <span class="btn-icon">+</span>
          {{ shop ? 'Add New Product' : 'Register Shop Now' }}
        </button>
      </div>

      <!-- Inventory Section -->
      <div v-if="shop" class="inventory-section">
        <div class="section-title">
          <h2>My Inventory</h2>
          <span class="item-count">{{ stock.length }} products</span>
        </div>

        <div v-if="stock.length === 0" class="empty-state">
          <div class="empty-icon">📦</div>
          <h3>No stock added yet</h3>
          <p>Add products to your shop so customers can start ordering.</p>
          <button @click="goToAddProduct" class="btn-ghost">Add Your First Product</button>
        </div>

        <div v-else class="stock-grid">
          <div v-for="item in stock" :key="item.id" class="stock-card">
            <!-- Image Container -->
            <div class="stock-image-container">
              <img
                v-if="item.image_url"
                :src="item.image_url"
                :alt="item.brand_name"
                class="stock-image"
              />
              <div v-else class="stock-image-placeholder">
                <span>🛢️</span>
              </div>
              <div class="stock-badges">
                <span class="type-badge">{{ item.type_label }}</span>
                <span v-if="item.quantity_available <= 5" class="low-badge">Low Stock</span>
              </div>
            </div>

            <div class="stock-card-body">
              <div class="stock-card-header">
                <h3>{{ item.size_label }} {{ item.brand_name }}</h3>
              </div>

              <div class="stock-details">
                <div class="detail-row">
                  <span>Price</span>
                  <strong class="price">KES {{ formatMoney(item.price_kes) }}</strong>
                </div>
                <div class="detail-row">
                  <span>Available</span>
                  <strong :class="{ 'text-red': item.quantity_available <= 5 }">
                    {{ item.quantity_available }} units
                  </strong>
                </div>
              </div>

              <div class="card-actions">
                <button 
                  class="btn-edit" 
                  @click="goToEditProduct(item.id)"
                  :disabled="!isSubscribed"
                  :class="{ 'disabled-btn': !isSubscribed }"
                >
                  Edit Product
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
export default {
  layout: 'vendor',
  data() {
    return {
      loading: true,
      error: null,
      shop: null,
      stock: [],
      isOpen: false,
      updatingStatus: false,
      subscriptionStatus: 'loading'
    }
  },
  computed: {
    isSubscribed() {
      // Strictly enforce 'active' status. Trials are blocked.
      return this.subscriptionStatus === 'active';
    },
    lowStockCount() {
      return this.stock.filter(item => item.quantity_available <= 5).length;
    },
    totalInventoryValue() {
      return this.stock.reduce(
        (total, item) => total + (Number(item.price_kes) * Number(item.quantity_available)),
        0
      );
    }
  },
  mounted() {
    this.loadDashboard();
  },
  methods: {
    formatMoney(val) {
      return Number(val || 0).toLocaleString('en-KE');
    },

    async loadDashboard() {
      this.loading = true;
      this.error = null;
      try {
        const token = localStorage.getItem('vendorToken');
        if (!token) {
          this.$router.push('/vendor-login');
          return;
        }
        const headers = { Authorization: `Bearer ${token}` };

        // 1. Fetch Shop
        const shopRes = await this.$axios.get('merchant/shop', { headers });
        const rawShop = shopRes.data?.data ?? shopRes.data;
        const shops = Array.isArray(rawShop) ? rawShop : (rawShop ? [rawShop] : []);

        if (shops.length > 0) {
          this.shop = shops[0];
          this.isOpen = this.shop.is_open === 1 || this.shop.is_open === true;

          // 2. Fetch Subscription Status
          try {
            const subRes = await this.$axios.get('merchant/subscription', { headers });
            this.subscriptionStatus = subRes.data.merchant?.subscription_status || 'expired';
          } catch (subErr) {
            console.warn('[Dashboard] Subscription fetch failed:', subErr.message);
            this.subscriptionStatus = 'expired'; 
          }

          // 3. Fetch Stock
          try {
            const stockRes = await this.$axios.get(
              `merchant/stock/${this.shop.id}/stock`,
              { headers }
            );
            const rawStock = stockRes.data?.data ?? stockRes.data;
            this.stock = Array.isArray(rawStock) ? rawStock : [];
          } catch (stockErr) {
            console.warn('[Dashboard] Stock fetch failed:', stockErr.response?.data || stockErr.message);
            this.stock = [];
          }
        }
      } catch (err) {
        console.error('[Dashboard] Load error:', err);
        if (err.response?.status === 401) {
          this.$router.push('/vendor-login');
        } else {
          this.error = err.response?.data?.error || 'Failed to load dashboard data.';
        }
      } finally {
        this.loading = false;
      }
    },

    goToAddProduct() {
      if (!this.isSubscribed) {
        alert("You must have an active paid subscription to add products. Redirecting to Billing...");
        this.$router.push('/vendor/billing');
        return;
      }

      if (this.shop) {
        this.$router.push({ path: '/vendor/add-product', query: { shop_id: this.shop.id } });
      } else {
        this.$router.push('/vendor/setup-shop');
      }
    },

    goToEditProduct(id) {
      if (!this.isSubscribed) {
        alert("You must have an active paid subscription to edit products. Redirecting to Billing...");
        this.$router.push('/vendor/billing');
        return;
      }
      this.$router.push(`/vendor/edit-product/${id}`);
    },

    async toggleShopStatus() {
      if (this.updatingStatus) return;
      this.updatingStatus = true;

      const token = localStorage.getItem('vendorToken');
      const endpoint = this.isOpen
        ? `merchant/shop/${this.shop.id}/open`
        : `merchant/shop/${this.shop.id}/close`;

      try {
        await this.$axios.patch(endpoint, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (err) {
        console.error('[Dashboard] Status update failed:', err);
        this.isOpen = !this.isOpen;
        alert(err.response?.data?.error || 'Failed to update shop status.');
      } finally {
        this.updatingStatus = false;
      }
    }
  }
}
</script>

<style scoped>
.vendor-home { max-width: 1100px; margin: 0 auto; padding-bottom: 40px; }

/* Subscription Warning */
.subscription-warning {
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-radius: 16px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}
.warning-icon { font-size: 2rem; }
.warning-text { flex: 1; }
.warning-text h3 { margin: 0 0 4px; color: #b45309; font-weight: 800; }
.warning-text p { margin: 0; color: #92400e; font-size: 0.9rem; }
.btn-warning-action {
  background: #f59e0b; color: #fff; border: none; padding: 10px 20px;
  border-radius: 8px; font-weight: 700; cursor: pointer; transition: background 0.2s;
  white-space: nowrap;
}
.btn-warning-action:hover { background: #d97706; }

/* Loading & Error */
.loading-state, .error-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-icon { font-size: 3rem; margin-bottom: 16px; }
.btn-retry { margin-top: 16px; padding: 10px 20px; background: #F97316; color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: 700; }

/* Shop Header */
.shop-header { display: flex; justify-content: space-between; align-items: center; background: #fff; padding: 24px 32px; border-radius: 16px; border: 1px solid #e2e8f0; margin-bottom: 24px; }
.shop-title-row { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
.shop-title-row h1 { font-size: 1.5rem; font-weight: 900; color: #1E293B; margin: 0; }
.status-pill { font-size: 0.75rem; font-weight: 800; padding: 4px 10px; border-radius: 999px; text-transform: uppercase; }
.status-pill.open { background: #dcfce7; color: #15803d; }
.status-pill.closed { background: #fee2e2; color: #b91c1c; }
.address { color: #64748b; font-size: 0.9rem; margin: 0; display: flex; align-items: center; gap: 6px; }

/* Toggle Switch */
.switch-wrapper { display: flex; align-items: center; gap: 12px; background: #f8fafc; padding: 8px 16px; border-radius: 12px; border: 1px solid #e2e8f0; }
.switch-label { font-weight: 700; color: #1E293B; font-size: 0.85rem; }
.switch { position: relative; display: inline-block; width: 48px; height: 26px; margin: 0; }
.switch input { opacity: 0; width: 0; height: 0; }
.slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #cbd5e1; transition: .3s; border-radius: 34px; }
.slider:before { position: absolute; content: ""; height: 20px; width: 20px; left: 3px; bottom: 3px; background-color: white; transition: .3s; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.2); }
input:checked + .slider { background-color: #10b981; }
input:checked + .slider:before { transform: translateX(22px); }
input:disabled + .slider { opacity: 0.5; cursor: not-allowed; }

/* Stats Grid */
.stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
.stat-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; display: flex; align-items: center; gap: 16px; }
.stat-icon { width: 48px; height: 48px; border-radius: 12px; background: #f8fafc; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; }
.stat-icon.warning { background: #fffbeb; }
.stat-icon.success { background: #f0fdf4; }
.stat-info { display: flex; flex-direction: column; }
.stat-label { font-size: 0.8rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
.stat-value { font-size: 1.4rem; font-weight: 900; color: #1E293B; }
.text-red { color: #ef4444 !important; }

/* Action Bar */
.action-bar { margin-bottom: 24px; display: flex; justify-content: flex-end; }
.btn-primary { background: #F97316; color: #fff; padding: 12px 24px; border-radius: 10px; font-weight: 800; border: none; cursor: pointer; font-size: 0.95rem; transition: background 0.2s, transform 0.1s; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(249, 115, 22, 0.3); }
.btn-primary:hover { background: #EA580C; transform: translateY(-1px); }
.btn-icon { font-size: 1.2rem; line-height: 1; }

/* Inventory Section */
.inventory-section { background: #fff; padding: 32px; border-radius: 20px; border: 1px solid #e2e8f0; }
.section-title { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; border-bottom: 1px solid #f1f5f9; padding-bottom: 16px; }
.section-title h2 { font-size: 1.3rem; font-weight: 900; color: #1E293B; margin: 0; }
.item-count { background: #f1f5f9; color: #475569; padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 700; }

.stock-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 24px; }
.stock-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; transition: transform 0.2s, box-shadow 0.2s; display: flex; flex-direction: column; }
.stock-card:hover { transform: translateY(-4px); box-shadow: 0 12px 24px -8px rgba(30, 41, 59, 0.12); border-color: #cbd5e1; }

.stock-image-container { width: 100%; height: 160px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; position: relative; }
.stock-image { width: 100%; height: 100%; object-fit: cover; }
.stock-image-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 3rem; opacity: 0.4; }
.stock-badges { position: absolute; top: 12px; left: 12px; display: flex; gap: 8px; flex-wrap: wrap; }
.type-badge { background: rgba(255,255,255,0.9); backdrop-filter: blur(4px); color: #0369a1; font-size: 0.7rem; font-weight: 800; padding: 4px 10px; border-radius: 8px; text-transform: uppercase; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
.low-badge { background: #ef4444; color: #fff; font-size: 0.7rem; font-weight: 800; padding: 4px 10px; border-radius: 8px; text-transform: uppercase; box-shadow: 0 2px 4px rgba(239, 68, 68, 0.3); }

.stock-card-body { padding: 20px; display: flex; flex-direction: column; flex: 1; }
.stock-card-header { margin-bottom: 16px; }
.stock-card-header h3 { font-size: 1.1rem; font-weight: 800; color: #1E293B; margin: 0; }

.stock-details { display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px; flex: 1; }
.detail-row { display: flex; justify-content: space-between; font-size: 0.9rem; color: #64748b; }
.detail-row strong { color: #1E293B; font-weight: 700; }
.price { color: #F97316 !important; font-size: 1.2rem; font-weight: 900 !important; }

.card-actions { margin-top: auto; padding-top: 16px; border-top: 1px dashed #e2e8f0; }
.btn-edit { width: 100%; background: #f8fafc; color: #475569; border: 1px solid #e2e8f0; padding: 10px; border-radius: 8px; font-weight: 700; cursor: pointer; transition: all 0.2s; font-size: 0.85rem; }
.btn-edit:hover:not(:disabled) { background: #f1f5f9; color: #1E293B; border-color: #cbd5e1; }
.btn-edit.disabled-btn { opacity: 0.5; cursor: not-allowed; background: #f1f5f9; border-style: dashed; }

.empty-state { text-align: center; padding: 60px 20px; color: #64748b; }
.empty-icon { font-size: 3rem; margin-bottom: 16px; }
.empty-state h3 { font-size: 1.2rem; color: #1E293B; margin: 0 0 8px; }
.btn-ghost { margin-top: 16px; background: transparent; border: 2px solid #e2e8f0; color: #475569; padding: 10px 20px; border-radius: 8px; font-weight: 700; cursor: pointer; }

@media (max-width: 768px) {
  .shop-header { flex-direction: column; gap: 16px; align-items: flex-start; }
  .shop-actions { width: 100%; }
  .switch-wrapper { width: 100%; justify-content: space-between; }
  .stats-grid { grid-template-columns: 1fr; }
  .action-bar { justify-content: stretch; }
  .btn-primary { width: 100%; justify-content: center; }
  .subscription-warning { flex-direction: column; text-align: center; }
}
</style>