<template>
  <div ref="mapContainer" class="map-container"></div>
</template>

<script>
export default {
  name: 'ShopMap',
  props: {
    shops: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      map: null,
      markers: [],
      mapboxgl: null
    };
  },
  async mounted() {
    // 1. Load Mapbox dynamically from CDN
    await this.loadMapbox();

    // 2. Initialize the map
    this.mapboxgl.accessToken = process.env.MAPBOX_ACCESS_TOKEN;
    
    this.map = new this.mapboxgl.Map({
      container: this.$refs.mapContainer,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [36.8219, -1.2921], // Nairobi default
      zoom: 11,
    });

    this.map.addControl(new this.mapboxgl.NavigationControl(), 'top-right');
    this.addShopMarkers();
  },
  watch: {
    shops() {
      this.addShopMarkers();
    }
  },
  beforeDestroy() {
    if (this.map) {
      this.map.remove();
    }
  },
  methods: {
    loadMapbox() {
      return new Promise((resolve, reject) => {
        if (window.mapboxgl) {
          this.mapboxgl = window.mapboxgl;
          return resolve();
        }

        // Load CSS
        if (!document.getElementById('mapbox-css')) {
          const link = document.createElement('link');
          link.id = 'mapbox-css';
          link.rel = 'stylesheet';
          link.href = 'https://api.mapbox.com/mapbox-gl-js/v3.1.2/mapbox-gl.css';
          document.head.appendChild(link);
        }

        // Load JS
        const script = document.createElement('script');
        script.src = 'https://api.mapbox.com/mapbox-gl-js/v3.1.2/mapbox-gl.js';
        script.async = true;
        script.onload = () => {
          this.mapboxgl = window.mapboxgl;
          resolve();
        };
        script.onerror = reject;
        document.head.appendChild(script);
      });
    },

    addShopMarkers() {
      if (!this.map || !this.shops.length || !this.mapboxgl) return;

      // Clear old markers
      this.markers.forEach(m => m.remove());
      this.markers = [];

      // Create new markers for every shop
      this.shops.forEach((shop, index) => {
        const name = shop.shop_name || 'Gas Shop';
        const address = shop.address_text || '';
        
        // 👇 Add a tiny offset based on the index so they don't perfectly overlap
        const lat = Number(shop.latitude) + (index * 0.0002);
        const lng = Number(shop.longitude) + (index * 0.0002);

        // Popup HTML with a button that routes to the specific shop
        const popupHTML = `
          <div style="padding: 8px; max-width: 200px;">
            <h3 style="margin: 0 0 4px; font-size: 14px; font-weight: 800; color: #1E293B;">${name}</h3>
            <p style="margin: 0 0 12px; font-size: 12px; color: #64748b; line-height: 1.4;">${address}</p>
            <a 
              href="/customer/shop/${shop.id}"
              style="display: block; text-align: center; background: #F97316; color: white; padding: 8px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 12px;"
            >
              Order from here
            </a>
          </div>
        `;

        const marker = new this.mapboxgl.Marker({ color: '#F97316' })
          .setLngLat([lng, lat])
          .setPopup(new this.mapboxgl.Popup({ offset: 25 }).setHTML(popupHTML))
          .addTo(this.map);

        this.markers.push(marker);
      });

      // Auto-zoom the map so ALL vendors are visible on screen
      if (this.shops.length > 0) {
        const bounds = new this.mapboxgl.LngLatBounds();
        this.shops.forEach(shop => {
          bounds.extend([shop.longitude, shop.latitude]);
        });
        this.map.fitBounds(bounds, { padding: 50, maxZoom: 15 });
      }
    }
  }
};
</script>

<style scoped>
.map-container {
  width: 100%;
  height: 100%;
  min-height: 400px;
}
</style>