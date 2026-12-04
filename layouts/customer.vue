<template>
  <div class="customer-layout">
    <!-- Topbar -->
    <header class="topbar">
      <div class="topbar-inner">
        <div class="logo" @click="$router.push('/customer')">
          <div class="logo-mark">⚡</div>
          <span class="logo-text">Swift<span>Gas</span></span>
        </div>
        <button @click="logout" class="btn-logout">
          <span class="logout-icon">↪</span> <span class="logout-text">Logout</span>
        </button>
      </div>
    </header>

    <div class="layout-body">
      <!-- Desktop Sidebar -->
      <aside class="sidebar">
        <div class="sidebar-inner">
          <nav class="desktop-nav">
            <nuxt-link to="/customer" exact-active-class="active" class="nav-item">
              <svg class="nav-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              Find Gas
            </nuxt-link>
            <nuxt-link to="/customer/orders" active-class="active" class="nav-item">
              <svg class="nav-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg>
              My Orders
            </nuxt-link>
            <nuxt-link to="/customer/profile" active-class="active" class="nav-item">
              <svg class="nav-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
              Profile
            </nuxt-link>
          </nav>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="main-content">
        <div class="content-wrapper">
          <nuxt />
        </div>
      </main>
    </div>

    <!-- Mobile Bottom Nav -->
    <nav class="mobile-bottom-nav">
      <nuxt-link to="/customer" exact-active-class="active" class="mobile-nav-item">
        <svg class="mobile-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
        <span class="label">Find Gas</span>
      </nuxt-link>
      <nuxt-link to="/customer/orders" active-class="active" class="mobile-nav-item">
        <svg class="mobile-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg>
        <span class="label">Orders</span>
      </nuxt-link>
      <nuxt-link to="/customer/profile" active-class="active" class="mobile-nav-item">
        <svg class="mobile-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
        <span class="label">Profile</span>
      </nuxt-link>
    </nav>
  </div>
</template>

<script>
export default {
  methods: {
    logout() {
      if (this.$firebaseAuth) this.$firebaseAuth.signOut();
      localStorage.removeItem('customerToken');
      this.$router.push('/customer-login');
    }
  }
}
</script>

<style scoped>
/* ================= BASE LAYOUT ================= */
.customer-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;
  overflow-x: hidden;
  background: #f8fafc;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color: #1E293B;
}

/* ================= TOPBAR ================= */
.topbar {
  position: sticky;
  top: 0;
  z-index: 50;
  background: #1E293B;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  color: #fff;
  height: 64px;
  width: 100%;
  display: flex;
  align-items: center;
}

.topbar-inner {
  width: 100%;
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.logo-mark {
  width: 32px;
  height: 32px;
  background: #F97316;
  color: #fff;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  flex-shrink: 0;
}

.logo-text {
  font-weight: 900;
  font-size: 1.25rem;
  letter-spacing: -0.5px;
}
.logo-text span { color: #F97316; }

.btn-logout {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #e2e8f0;
  padding: 8px 16px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;
  white-space: nowrap;
}
.btn-logout:hover { background: rgba(255, 255, 255, 0.2); color: #fff; }

/* ================= BODY ================= */
.layout-body {
  display: flex;
  flex: 1;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
  align-items: flex-start;
}

/* ================= DESKTOP SIDEBAR ================= */
.sidebar {
  width: 260px;
  position: sticky;
  top: 64px;
  height: calc(100vh - 64px);
  padding: 24px 16px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.sidebar-inner { display: flex; flex-direction: column; height: 100%; }
.desktop-nav { display: flex; flex-direction: column; gap: 6px; }

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  color: #475569;
  text-decoration: none;
  border-radius: 12px;
  font-weight: 700;
  font-size: 0.95rem;
  transition: all 0.2s;
}

.nav-item:hover { background: #f1f5f9; color: #1E293B; }

.nav-item.active {
  background: #fff;
  color: #F97316;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
  border: 1px solid #e2e8f0;
}

/* SVG Sizing for Desktop */
.nav-svg {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

/* ================= MAIN CONTENT ================= */
.main-content {
  flex: 1;
  padding: 32px 40px;
  min-width: 0;
  box-sizing: border-box;
}

.content-wrapper {
  max-width: 1000px;
  margin: 0 auto;
  width: 100%;
}

/* ================= MOBILE NAV ================= */
.mobile-bottom-nav { display: none; }

/* ================= RESPONSIVE BREAKPOINTS ================= */
@media (max-width: 900px) {
  .sidebar { display: none; }
  .main-content { padding: 24px; padding-bottom: 100px; }
}

@media (max-width: 768px) {
  .topbar-inner { padding: 0 16px; }
  .logout-text { display: none; }
  .btn-logout { padding: 8px 12px; }
  
  .main-content {
    padding: 20px 16px;
    padding-bottom: calc(100px + env(safe-area-inset-bottom, 0px));
  }

  /* Floating Pill Mobile Nav */
  .mobile-bottom-nav {
    display: flex;
    position: fixed;
    bottom: 16px;
    left: 16px;
    right: 16px;
    bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    
    background: #ffffff;
    border: 1px solid #e2e8f0;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
    z-index: 100;
    justify-content: space-around;
    padding: 8px;
    border-radius: 20px;
  }

  .mobile-nav-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-decoration: none;
    color: #94a3b8;
    font-size: 0.7rem;
    font-weight: 700;
    gap: 4px;
    flex: 1;
    padding: 8px 0;
    border-radius: 12px;
    transition: all 0.2s;
  }
  
  /* SVG Sizing for Mobile */
  .mobile-svg {
    width: 24px;
    height: 24px;
    transition: transform 0.2s;
  }
  
  .mobile-nav-item.active {
    color: #F97316;
    background: rgba(249, 115, 22, 0.1);
  }
  
  .mobile-nav-item.active .mobile-svg { 
    transform: translateY(-2px); 
  }
}

@media (max-width: 400px) {
  .logo-text { font-size: 1.1rem; }
}
</style>