<template>
  <div class="find-shop-page">
    <div class="header">
      <h1>Find a Gas Shop</h1>
      <p>Browse nearby vendors and order your refill.</p>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Locating shops near you...</p>
    </div>

    <div v-else-if="error" class="error-box">
      {{ error }}
    </div>

    <!-- Wrap in client-only to prevent Nuxt SSR errors with Mapbox -->
    <client-only v-else>
      <ShopMap :shops="shops" />
      
      <div class="shop-list">
        <h2>Available Shops ({{ shops.length }})</h2>
        <div v-for="shop in shops" :key="shop.id" class="shop-card">
          <div>
            <h3>{{ shop.shop_name }}</h3>
            <p>{{ shop.address_text }}</p>
          </div>
          <button class="btn-order" @click="$router.push(`/customer/shop/${shop.id}`)">
            View Shop
          </button>
        </div>
      </div>
    </client-only>
  </div>
</template>

<script>
import ShopMap from '@/components/ShopMap.vue';

export default {
  components: {
    ShopMap
  },
  data() {
    return {
      loading: true,
      error: null,
      shops: []
    };
  },
  async mounted() {
    try {
      const token = localStorage.getItem('customerToken');
      if (!token) {
        this.$router.push('/customer-login');
        return;
      }

      // Fetch shops from your customer discovery endpoint
      const res = await this.$axios.get('customer/shops', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Handle whatever shape your API returns
      const rawData = res.data?.data ?? res.data;
      this.shops = Array.isArray(rawData) ? rawData : [];
      
    } catch (err) {
      console.error("Failed to fetch shops:", err);
      this.error = err.response?.data?.error || 'Could not load shops.';
    } finally {
      this.loading = false;
    }
  }
};
</script>

<style scoped>
.find-shop-page { max-width: 1000px; margin: 0 auto; padding: 32px 20px; }
.header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; }
.header p { color: #64748b; margin: 0 0 24px; }

.shop-list { margin-top: 32px; }
.shop-list h2 { font-size: 1.2rem; font-weight: 800; color: #1E293B; margin-bottom: 16px; }

.shop-card { display: flex; justify-content: space-between; align-items: center; background: #fff; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 12px; }
.shop-card h3 { margin: 0 0 4px; font-size: 1.1rem; font-weight: 800; color: #1E293B; }
.shop-card p { margin: 0; font-size: 0.9rem; color: #64748b; }

.btn-order { background: #F97316; color: #fff; padding: 8px 16px; border-radius: 8px; font-weight: 700; border: none; cursor: pointer; }
.btn-order:hover { background: #EA580C; }

.loading-state { text-align: center; padding: 40px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-box { background: #fee2e2; color: #991b1b; padding: 12px; border-radius: 8px; }
</style>