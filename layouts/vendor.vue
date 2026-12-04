<template>
  <div class="vendor-layout">
    <!-- Top Header (Visible on both Desktop and Mobile) -->
    <header class="topbar">
      <div class="logo">
        <div class="logo-mark">🏪</div>
        <span class="logo-text">Swift<span>Vendor</span></span>
      </div>
      <button @click="logout" class="btn-logout">Logout</button>
    </header>

    <div class="layout-body">
      <!-- Desktop Sidebar (Hidden on Mobile) -->
      <aside class="sidebar">
        <nav class="desktop-nav">
          <nuxt-link to="/vendor" exact-active-class="active" class="nav-item">
            <span class="icon">🏠</span> Dashboard
          </nuxt-link>
          <nuxt-link to="/vendor/orders" active-class="active" class="nav-item">
            <span class="icon">📦</span> Orders
          </nuxt-link>
          <nuxt-link to="/vendor/profile" active-class="active" class="nav-item">
            <span class="icon">👤</span> Profile
          </nuxt-link>
        </nav>
      </aside>

      <!-- Main Content Area -->
      <main class="main-content">
        <nuxt />
      </main>
    </div>

    <!-- Mobile Bottom Navigation (Hidden on Desktop) -->
    <nav class="mobile-bottom-nav">
      <nuxt-link to="/vendor" exact-active-class="active" class="mobile-nav-item">
        <span class="icon">🏠</span>
        <span class="label">Home</span>
      </nuxt-link>
      <nuxt-link to="/vendor/orders" active-class="active" class="mobile-nav-item">
        <span class="icon">📦</span>
        <span class="label">Orders</span>
      </nuxt-link>
      <nuxt-link to="/vendor/profile" active-class="active" class="mobile-nav-item">
        <span class="icon">👤</span>
        <span class="label">Profile</span>
      </nuxt-link>
    </nav>
  </div>
</template>

<script>
export default {
  methods: {
    logout() {
      this.$firebaseAuth.signOut();
      localStorage.removeItem('vendorToken');
      this.$router.push('/vendor-login');
    }
  }
}
</script>

<style scoped>
.vendor-layout { display: flex; flex-direction: column; min-height: 100vh; background: #f8fafc; font-family: 'Lato', sans-serif; }

/* Topbar */
.topbar { background: #1E293B; color: #fff; padding: 16px 24px; display: flex; justify-content: space-between; align-items: center; }
.logo { display: flex; align-items: center; gap: 10px; font-weight: 900; font-size: 1.2rem; }
.logo-mark { width: 32px; height: 32px; background: #F97316; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
.logo-text span { color: #F97316; }
.btn-logout { background: transparent; border: 1px solid #475569; color: #cbd5e1; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-weight: 600; }
.btn-logout:hover { background: #334155; color: #fff; }

/* Layout Body */
.layout-body { display: flex; flex: 1; overflow: hidden; }

/* Sidebar (Desktop) */
.sidebar { width: 250px; background: #fff; border-right: 1px solid #e2e8f0; padding: 24px 16px; }
.desktop-nav { display: flex; flex-direction: column; gap: 8px; }
.nav-item { display: flex; align-items: center; gap: 12px; padding: 12px 16px; color: #475569; text-decoration: none; border-radius: 8px; font-weight: 700; transition: all 0.2s; }
.nav-item:hover { background: #f1f5f9; color: #1E293B; }
.nav-item.active { background: rgba(249, 115, 22, 0.1); color: #F97316; }
.icon { font-size: 1.2rem; }

/* Main Content */
.main-content { flex: 1; padding: 32px; overflow-y: auto; padding-bottom: 32px; }

/* Mobile Bottom Nav */
.mobile-bottom-nav { display: none; } /* Hidden by default */

/* Responsive Adjustments */
@media (max-width: 768px) {
  .layout-body { flex-direction: column; }
  
  .sidebar { display: none; } /* Hide sidebar on mobile */
  
  .main-content { padding: 16px; padding-bottom: 80px; } /* Add padding so content isn't hidden behind bottom nav */
  
  /* Show and style bottom nav */
  .mobile-bottom-nav {
    display: flex;
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: #fff;
    border-top: 1px solid #e2e8f0;
    box-shadow: 0 -4px 12px rgba(0,0,0,0.05);
    z-index: 100;
    justify-content: space-around;
    padding: 8px 0;
  }
  
  .mobile-nav-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-decoration: none;
    color: #64748b;
    font-size: 0.75rem;
    font-weight: 600;
    gap: 4px;
    flex: 1;
  }
  
  .mobile-nav-item .icon { font-size: 1.4rem; }
  
  .mobile-nav-item.active { color: #F97316; }
}
</style>