<template>
  <div class="customer-home">
    <!-- Header -->
    <div class="header">
      <div class="header-content">
        <h1>Find Cooking Gas</h1>
        <div class="location-row">
          <span class="location-pin">📍</span>
          <p class="location-text" v-if="address">{{ address }}</p>
          <p class="location-text" v-else-if="locating">Detecting your location...</p>
          <button @click="getLocation" class="btn-refresh-loc" title="Refresh Location">↻</button>
        </div>
      </div>

      <!-- Search & Map Toggle -->
      <div class="search-row">
        <div class="search-bar">
          <input type="text" placeholder="Search shops..." v-model="searchQuery" />
        </div>
        <button @click="showMap = !showMap" class="btn-toggle-view">
          {{ showMap ? 'Hide Map' : 'Show Map' }}
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Finding open gas shops near you...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="error-state">
      <div class="error-icon">⚠️</div>
      <h3>Oops! Something went wrong</h3>
      <p>{{ error }}</p>
      <button @click="getLocation" class="btn-retry">Try Again</button>
    </div>

    <!-- Empty State -->
    <div v-else-if="filteredShops.length === 0" class="empty-state">
      <div class="empty-icon">🏪</div>
      <h3>No shops found nearby</h3>
      <p>We couldn't find any open gas shops within 10km. Try expanding your search or check back later.</p>
      <button @click="getLocation" class="btn-retry">Refresh Location</button>
    </div>

    <!-- Main Content (Map + List) -->
    <div v-else class="content-wrapper">
      
      <!-- The Map (conditionally rendered based on showMap) -->
      <client-only v-if="showMap">
        <div class="map-container-wrapper">
          <ShopMap :shops="filteredShops" />
        </div>
      </client-only>

      <!-- Shops Grid -->
      <div class="shops-grid">
        <div 
          v-for="shop in filteredShops" 
          :key="shop.id" 
          class="shop-card" 
          @click="goToShop(shop.id)"
        >
          <div class="card-top">
            <div class="shop-avatar">{{ shop.shop_name.charAt(0) }}</div>
            <div class="status-indicator" :class="{ 'is-open': shop.is_open }">
              <span class="dot"></span> {{ shop.is_open ? 'Open' : 'Closed' }}
            </div>
          </div>
          
          <div class="shop-info">
            <h3>{{ shop.shop_name }}</h3>
            <p class="address">{{ shop.address_text || 'Nairobi, Kenya' }}</p>
          </div>

          <div class="card-bottom">
            <div class="distance-tag" v-if="shop.distance_km">
              <span>🛵</span> {{ shop.distance_km }} km away
            </div>
            <div class="distance-tag" v-else>
              <span>📍</span> Nearby
            </div>
            <div class="arrow-btn">→</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ShopMap from '@/components/ShopMap.vue';

export default {
  layout: 'customer',
  components: {
    ShopMap
  },
  data() {
    return {
      shops: [],
      loading: true,
      locating: true,
      error: null,
      lat: -1.286389,
      lng: 36.817223,
      address: '',
      searchQuery: '',
      showMap: true // Set to true by default so they see it first
    }
  },
  computed: {
    filteredShops() {
      if (!this.searchQuery) return this.shops;
      const query = this.searchQuery.toLowerCase();
      return this.shops.filter(shop => 
        shop.shop_name.toLowerCase().includes(query) || 
        (shop.address_text && shop.address_text.toLowerCase().includes(query))
      );
    }
  },
  mounted() {
    this.getLocation();
  },
  methods: {
    getLocation() {
      this.loading = true;
      this.locating = true;
      this.error = null;
      this.shops = [];

      if (!navigator.geolocation) {
        this.error = "Geolocation is not supported by your browser.";
        this.loading = false;
        this.locating = false;
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          this.lat = position.coords.latitude;
          this.lng = position.coords.longitude;
          this.locating = false;
          
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${this.lat}&lon=${this.lng}`);
            const data = await res.json();
            this.address = data.display_name ? data.display_name.split(',').slice(0, 2).join(',') : 'Location found';
          } catch (e) {
            this.address = 'Location found';
          }

          this.fetchShops();
        },
        (error) => {
          console.error(error);
          this.error = "Location permission denied. Using default Nairobi center.";
          this.locating = false;
          this.fetchShops();
        },
        { timeout: 10000, maximumAge: 60000 }
      );
    },
    async fetchShops() {
      try {
        const token = localStorage.getItem('customerToken');
        if (!token) {
          this.$router.push('/customer-login');
          return;
        }

        const endpoint = `customer/shops/nearby?lat=${this.lat}&lng=${this.lng}&radius=10`;
        const { data } = await this.$axios.get(endpoint, {
          headers: { Authorization: `Bearer ${token}` }
        });

        this.shops = data.data || data || [];
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401) {
          this.$router.push('/customer-login');
        } else {
          this.error = "Failed to load nearby shops. Please try again.";
        }
      } finally {
        this.loading = false;
      }
    },
    goToShop(id) {
      this.$router.push(`/customer/shop/${id}`);
    }
  }
}
</script>

<style scoped>
.customer-home { max-width: 1000px; margin: 0 auto; padding-bottom: 40px; }

/* Header & Search */
.header { margin-bottom: 24px; }
.header-content { margin-bottom: 20px; }
.header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; letter-spacing: -0.5px; }
.location-row { display: flex; align-items: center; gap: 6px; }
.location-pin { font-size: 1.1rem; }
.location-text { color: #F97316; font-weight: 700; font-size: 0.95rem; margin: 0; }
.btn-refresh-loc { background: #f1f5f9; border: none; color: #64748b; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 1rem; transition: all 0.2s; margin-left: 8px; }
.btn-refresh-loc:hover { background: #e2e8f0; color: #F97316; }

/* Search Row with Toggle */
.search-row { display: flex; gap: 12px; }
.search-bar { flex: 1; }
.search-bar input { width: 100%; padding: 14px 20px; border: 1px solid #e2e8f0; border-radius: 12px; font-size: 1rem; color: #1E293B; background: #fff; outline: none; transition: border-color 0.2s; box-sizing: border-box; }
.search-bar input:focus { border-color: #F97316; box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.1); }

.btn-toggle-view { background: #1E293B; color: #fff; border: none; padding: 0 24px; border-radius: 12px; font-weight: 800; font-size: 0.95rem; cursor: pointer; transition: background 0.2s; white-space: nowrap; }
.btn-toggle-view:hover { background: #0F172A; }

/* Layout Wrapper */
.content-wrapper { display: flex; flex-direction: column; gap: 24px; }

/* Map Container */
.map-container-wrapper { width: 100%; height: 400px; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
/* Override ShopMap scoped height to fit this wrapper */
.map-container-wrapper :deep(.map-container) { height: 100%; border: none; border-radius: 0; }

/* Loading & Empty & Error States */
.loading-state, .error-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }

.error-icon, .empty-icon { font-size: 3rem; margin-bottom: 16px; }
.error-state h3, .empty-state h3 { font-size: 1.3rem; color: #1E293B; margin-bottom: 8px; font-weight: 800; }
.error-state p, .empty-state p { color: #64748b; margin-bottom: 24px; max-width: 400px; margin-left: auto; margin-right: auto; line-height: 1.5; }
.btn-retry { padding: 12px 24px; background: #F97316; color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: 800; transition: background 0.2s; }
.btn-retry:hover { background: #EA580C; }

.empty-state { background: #fff; border-radius: 16px; border: 1px dashed #cbd5e1; padding: 60px 20px; }

/* Shops Grid */
.shops-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }

.shop-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; cursor: pointer; transition: all 0.2s; display: flex; flex-direction: column; position: relative; overflow: hidden; }
.shop-card:hover { transform: translateY(-4px); box-shadow: 0 12px 24px -8px rgba(30, 41, 59, 0.12); border-color: #F97316; }

.card-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.shop-avatar { width: 52px; height: 52px; border-radius: 14px; background: #1E293B; color: #F97316; display: flex; align-items: center; justify-content: center; font-size: 1.4rem; font-weight: 900; }

.status-indicator { display: flex; align-items: center; gap: 6px; font-size: 0.8rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
.status-indicator .dot { width: 8px; height: 8px; border-radius: 50%; background: #cbd5e1; }
.status-indicator.is-open { color: #10b981; }
.status-indicator.is-open .dot { background: #10b981; box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2); animation: pulse 2s infinite; }

@keyframes pulse {
  0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4); }
  70% { box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); }
  100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
}

.shop-info { flex: 1; }
.shop-info h3 { font-size: 1.2rem; font-weight: 800; color: #1E293B; margin: 0 0 6px; }
.shop-info .address { font-size: 0.9rem; color: #64748b; margin: 0; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.card-bottom { display: flex; justify-content: space-between; align-items: center; margin-top: 20px; padding-top: 16px; border-top: 1px solid #f1f5f9; }
.distance-tag { display: flex; align-items: center; gap: 4px; font-size: 0.85rem; font-weight: 700; color: #475569; background: #f8fafc; padding: 6px 12px; border-radius: 8px; }
.arrow-btn { width: 32px; height: 32px; border-radius: 50%; background: #fff7ed; color: #F97316; display: flex; align-items: center; justify-content: center; font-weight: 900; transition: all 0.2s; }
.shop-card:hover .arrow-btn { background: #F97316; color: #fff; transform: translateX(4px); }

@media (max-width: 600px) {
  .header h1 { font-size: 1.6rem; }
  .shops-grid { grid-template-columns: 1fr; }
  .search-row { flex-direction: column; }
  .btn-toggle-view { padding: 14px 24px; width: 100%; }
}
</style>