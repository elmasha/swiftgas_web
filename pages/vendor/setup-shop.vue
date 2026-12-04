<template>
  <div class="setup-page">
    <div class="setup-card">
      <div class="setup-header">
        <div class="logo-mark"><div class="logo-icon">🏪</div></div>
        <h1>Register Your Shop</h1>
        <p>Setup your shop location to start receiving orders from customers nearby.</p>
      </div>

      <div v-if="error" class="error-box">{{ error }}</div>

      <form @submit.prevent="saveShop" class="setup-form">
        <div class="field">
          <label>Shop Name</label>
          <input v-model="shopName" type="text" placeholder="e.g. Total Energies Kilimani" required />
        </div>
        
        <div class="field">
          <label>Shop Address</label>
          <input v-model="address" type="text" placeholder="Fetching your location..." readonly class="address-input" />
        </div>

        <div class="location-status" :class="{ 'success': locationFound, 'error': locationError }">
          <span v-if="!locationFound && !locationError">📍 Detecting your exact GPS location...</span>
          <span v-else-if="locationFound">✅ Location Found & Verified</span>
          <span v-else>❌ Location access denied. Please allow location in your browser.</span>
        </div>

        <button type="submit" class="btn-primary" :disabled="loading || !locationFound">
          {{ loading ? 'Saving Shop...' : 'Save Shop & Go to Dashboard' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script>
export default {
  layout: false, // Uses a clean standalone layout for setup
  data() {
    return {
      shopName: '',
      address: '',
      lat: null,
      lng: null,
      locationFound: false,
      locationError: false,
      loading: false,
      error: null
    }
  },
  mounted() {
    this.getLocation();
  },
  methods: {
    getLocation() {
      if (!navigator.geolocation) {
        this.locationError = true;
        this.address = "Geolocation is not supported by your browser.";
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          this.lat = position.coords.latitude;
          this.lng = position.coords.longitude;
          this.locationFound = true;
          
          // Reverse Geocode using OpenStreetMap (Free, no API key required)
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${this.lat}&lon=${this.lng}`);
            const data = await res.json();
            
            // Format a nice readable address
            if (data && data.display_name) {
              // Trim the address to make it shorter and cleaner if needed
              const addressParts = data.display_name.split(',');
              this.address = addressParts.slice(0, 3).join(','); // e.g. "Kilimani, Nairobi, Kenya"
            } else {
              this.address = "Location found (Address lookup failed)";
            }
          } catch (e) {
            console.error("Geocoding failed:", e);
            this.address = "Location found (Coordinates saved)";
          }
        },
        (err) => {
          console.error(err);
          this.locationError = true;
          this.address = "Permission denied. Please allow location.";
        },
        { timeout: 10000, enableHighAccuracy: true }
      );
    },
    async saveShop() {
  this.loading = true;
  this.error = null;
  
  try {
    const token = localStorage.getItem('vendorToken');
    
    const payload = {
      shop_name: this.shopName,
      address_text: this.address,
      latitude: this.lat,
      longitude: this.lng,
      is_open: false
    };

    // ✅ EXACTLY THIS:
    await this.$axios.post('merchant/shop', payload, {
      headers: { Authorization: `Bearer ${token}` }
    });

    this.$router.push('/vendor');
    
  } catch (err) {
    console.error(err);
    this.error = err.response?.data?.error || err.response?.data?.message || 'Failed to save shop.';
  } finally {
    this.loading = false;
  }
},
  }
}
</script>

<style scoped>
.setup-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #f8fafc; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
.setup-card { background: #fff; width: 100%; max-width: 480px; border-radius: 24px; padding: 40px; box-shadow: 0 20px 40px -10px rgba(30, 41, 59, 0.1); border: 1px solid #e2e8f0; }
.setup-header { text-align: center; margin-bottom: 32px; }
.logo-mark { width: 48px; height: 48px; border-radius: 12px; background: #1E293B; color: #F97316; display: flex; align-items: center; justify-content: center; font-size: 24px; margin: 0 auto 16px; }
h1 { font-size: 1.6rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; }
p { color: #64748b; margin: 0; font-size: 0.95rem; line-height: 1.5; }
.setup-form { display: flex; flex-direction: column; gap: 20px; }
.field { display: flex; flex-direction: column; gap: 8px; }
label { font-size: 12px; font-weight: 700; color: #1E293B; text-transform: uppercase; letter-spacing: 0.5px; }
input { padding: 14px; border: 1px solid #e2e8f0; border-radius: 10px; font-size: 15px; outline: none; transition: border-color 0.2s; }
input:focus { border-color: #F97316; }
.address-input { background: #f8fafc; color: #475569; cursor: not-allowed; }
.location-status { font-size: 14px; font-weight: 600; padding: 12px; border-radius: 8px; text-align: center; background: #f1f5f9; color: #64748b; }
.location-status.success { background: #dcfce7; color: #15803d; }
.location-status.error { background: #fee2e2; color: #b91c1c; }
.btn-primary { padding: 16px; background: #F97316; color: #fff; border: none; border-radius: 10px; font-weight: 700; font-size: 16px; cursor: pointer; transition: background 0.2s; margin-top: 8px; }
.btn-primary:hover:not(:disabled) { background: #EA580C; }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.error-box { background: #fee2e2; color: #991b1b; padding: 12px; border-radius: 8px; font-size: 13px; font-weight: 600; margin-bottom: 20px; border-left: 3px solid #ef4444; }
</style>