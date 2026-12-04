<template>
  <div class="shop-details">
    <button @click="$router.back()" class="btn-back">← Back to shops</button>

    <div class="shop-header" v-if="shopName">
      <div class="header-text">
        <h1>{{ shopName }}</h1>
        <p class="address">📍 {{ shopAddress }}</p>
      </div>
      <div class="header-stats">
        <span class="stat-badge">{{ products.length }} Items</span>
      </div>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading products...</p>
    </div>

    <div v-else-if="products.length === 0" class="empty-state">
      <div class="empty-icon">📦</div>
      <p>No stock available for this shop right now.</p>
    </div>

    <div v-else class="products-grid">
      <div v-for="product in products" :key="product.id" class="product-card">
        
        <!-- Image / Visual Placeholder -->
        <div class="product-image-wrapper">
          <img 
            v-if="product.image_url" 
            :src="product.image_url" 
            :alt="product.brand_name" 
            class="product-img" 
          />
          <div v-else class="image-placeholder">
            <span class="gas-icon">🔥</span>
            <span class="size-text">{{ product.size_label }}</span>
          </div>
          
          <!-- Out of stock overlay -->
          <div v-if="product.quantity_available <= 0" class="out-of-stock-overlay">
            OUT OF STOCK
          </div>
        </div>

        <!-- Product Details -->
        <div class="product-info">
          <div class="info-header">
            <h3>{{ product.size_label }} {{ product.brand_name || 'Gas' }}</h3>
            <span class="type-badge">{{ product.type_label }}</span>
          </div>
          
          <p class="stock-text" :class="{ 'low-stock': product.quantity_available < 5 && product.quantity_available > 0, 'no-stock': product.quantity_available <= 0 }">
            {{ product.quantity_available > 0 ? `${product.quantity_available} available` : 'Out of stock' }}
          </p>

          <div class="pricing-section">
            <!-- Refill Price -->
            <div v-if="product.refill_price_kes" class="price-option">
              <div class="price-info">
                <span class="price-label">Refill Only</span>
                <span class="price-value">KES {{ formatMoney(product.refill_price_kes) }}</span>
              </div>
              <button 
                @click="goToCheckout(product, 'refill')" 
                class="btn-action"
                :disabled="product.quantity_available <= 0"
              >
                Buy
              </button>
            </div>

            <!-- Complete Set Price -->
            <div v-if="product.complete_price_kes" class="price-option">
              <div class="price-info">
                <span class="price-label">Complete Set</span>
                <span class="price-value">KES {{ formatMoney(product.complete_price_kes) }}</span>
              </div>
              <button 
                @click="goToCheckout(product, 'complete')" 
                class="btn-action btn-outline"
                :disabled="product.quantity_available <= 0"
              >
                Buy
              </button>
            </div>

            <!-- Fallback for legacy single price -->
            <div v-if="!product.refill_price_kes && !product.complete_price_kes" class="price-option">
              <div class="price-info">
                <span class="price-label">Price</span>
                <span class="price-value">KES {{ formatMoney(product.price_kes) }}</span>
              </div>
              <button 
                @click="goToCheckout(product, 'standard')" 
                class="btn-action"
                :disabled="product.quantity_available <= 0"
              >
                Buy
              </button>
            </div>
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
      shopId: this.$route.params.id,
      shopName: '',
      shopAddress: '',
      products: [],
      loading: true
    }
  },
  mounted() {
    this.fetchShopDetails();
  },
  methods: {
    formatMoney(val) {
      return Number(val || 0).toLocaleString('en-KE');
    },
    async fetchShopDetails() {
      try {
        const token = localStorage.getItem('customerToken');
        if (!token) {
          this.$router.push('/customer-login');
          return;
        }

        const { data } = await this.$axios.get(`customer/shops/${this.shopId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const shopObj = data.shop || data;
        this.shopName = shopObj.shop_name || 'Shop Details';
        this.shopAddress = shopObj.address_text || 'Address not available';
        
        this.products = data.stock || [];

      } catch (err) {
        console.error(err);
        this.shopName = 'Error loading shop';
      } finally {
        this.loading = false;
      }
    },
    goToCheckout(product, purchaseType) {
      // Determine which price to pass based on the button clicked
      let priceToCharge = product.price_kes;
      let typeName = product.type_label;

      if (purchaseType === 'refill' && product.refill_price_kes) {
        priceToCharge = product.refill_price_kes;
        typeName = 'Refill';
      } else if (purchaseType === 'complete' && product.complete_price_kes) {
        priceToCharge = product.complete_price_kes;
        typeName = 'Complete Set';
      }

      this.$router.push({
        path: '/customer/checkout',
        query: {
          shop_id: this.shopId,
          stock_id: product.id,
          product_name: `${product.size_label} ${product.brand_name || ''} (${typeName})`,
          price: priceToCharge,
          purchase_type: purchaseType
        }
      });
    }
  }
}
</script>

<style scoped>
.shop-details { max-width: 1100px; margin: 0 auto; padding-bottom: 40px; }
.btn-back { background: transparent; border: none; color: #F97316; font-weight: 700; cursor: pointer; margin-bottom: 24px; padding: 0; font-size: 1rem; transition: color 0.2s; }
.btn-back:hover { color: #EA580C; }

/* Header */
.shop-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 32px; padding-bottom: 24px; border-bottom: 1px solid #e2e8f0; }
.shop-header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; }
.shop-header .address { color: #64748b; font-size: 1rem; margin: 0; display: flex; align-items: center; gap: 6px; }
.stat-badge { background: #f1f5f9; color: #475569; padding: 6px 12px; border-radius: 999px; font-weight: 700; font-size: 0.85rem; }

/* Grid */
.products-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 24px; }

/* Card */
.product-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; transition: transform 0.2s, box-shadow 0.2s; display: flex; flex-direction: column; }
.product-card:hover { transform: translateY(-4px); box-shadow: 0 12px 24px -8px rgba(30, 41, 59, 0.12); }

/* Image Placeholder */
.product-image-wrapper { position: relative; height: 200px; background: #f8fafc; display: flex; align-items: center; justify-content: center; border-bottom: 1px solid #e2e8f0; overflow: hidden; }
.product-img { width: 100%; height: 100%; object-fit: cover; }
.image-placeholder { display: flex; flex-direction: column; align-items: center; color: #94a3b8; }
.gas-icon { font-size: 3rem; margin-bottom: 8px; }
.size-text { font-size: 1.2rem; font-weight: 800; color: #cbd5e1; }

.out-of-stock-overlay { position: absolute; inset: 0; background: rgba(255, 255, 255, 0.75); display: flex; align-items: center; justify-content: center; color: #ef4444; font-weight: 900; letter-spacing: 1px; backdrop-filter: blur(2px); }

/* Product Info */
.product-info { padding: 20px; display: flex; flex-direction: column; flex: 1; }
.info-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px; }
.info-header h3 { font-size: 1.1rem; font-weight: 800; color: #1E293B; margin: 0; }
.type-badge { font-size: 0.7rem; background: #f1f5f9; color: #64748b; padding: 4px 8px; border-radius: 6px; font-weight: 700; text-transform: uppercase; }

.stock-text { font-size: 0.8rem; color: #10b981; font-weight: 700; margin: 0 0 16px; }
.stock-text.low-stock { color: #d97706; }
.stock-text.no-stock { color: #ef4444; }

/* Pricing Options */
.pricing-section { margin-top: auto; display: flex; flex-direction: column; gap: 12px; background: #f8fafc; padding: 12px; border-radius: 12px; }
.price-option { display: flex; justify-content: space-between; align-items: center; }
.price-info { display: flex; flex-direction: column; }
.price-label { font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; }
.price-value { font-size: 1.1rem; font-weight: 900; color: #F97316; }

/* Buttons */
.btn-action { background: #F97316; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; transition: background 0.2s; font-size: 0.9rem; }
.btn-action:hover:not(:disabled) { background: #EA580C; }
.btn-action:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-outline { background: transparent; color: #F97316; border: 1px solid #F97316; }
.btn-outline:hover:not(:disabled) { background: #fff7ed; }

/* States */
.loading-state, .empty-state { text-align: center; padding: 60px 20px; color: #64748b; }
.empty-icon { font-size: 3rem; margin-bottom: 16px; opacity: 0.5; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 600px) {
  .shop-header { flex-direction: column; align-items: flex-start; gap: 16px; }
  .products-grid { grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); }
}
</style>