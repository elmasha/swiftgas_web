<template>
  <div class="admin-layout">
    <!-- Sidebar -->
    <aside :class="['sidebar', { 'mobile-open': sidebarOpen }]">
      <div class="sidebar-header">
        <div class="logo">
          <span class="logo-icon">🛡️</span>
          <span class="logo-text">SwiftGas Admin</span>
        </div>
        <button class="close-mobile" @click="sidebarOpen = false">×</button>
      </div>

      <nav class="sidebar-nav">
        <NuxtLink to="/admin" class="nav-item" exact-active-class="active">
          <span class="nav-icon">📊</span>
          <span>Overview</span>
        </NuxtLink>
        
        <NuxtLink to="/admin/merchants" class="nav-item" active-class="active">
          <span class="nav-icon">🏪</span>
          <span>Merchants</span>
        </NuxtLink>
        
        <NuxtLink to="/admin/orders" class="nav-item" active-class="active">
          <span class="nav-icon">📦</span>
          <span>Orders</span>
        </NuxtLink>
        
        <NuxtLink to="/admin/customers" class="nav-item" active-class="active">
          <span class="nav-icon">👥</span>
          <span>Customers</span>
        </NuxtLink>
        <NuxtLink to="/admin/settings" class="nav-item" active-class="active">
          <span class="nav-icon">⚙️</span>
          <span>Settings</span>
        </NuxtLink>

        <NuxtLink to="/admin/logs" class="nav-item" active-class="active">
          <span class="nav-icon">📝</span>
          <span>Audit Logs</span>
        </NuxtLink>
      </nav>

      <div class="sidebar-footer">
        <button @click="handleLogout" class="btn-logout">
          <span>🚪</span> Logout
        </button>
      </div>
    </aside>

    <!-- Overlay for mobile sidebar -->
    <div v-if="sidebarOpen" class="sidebar-overlay" @click="sidebarOpen = false"></div>

    <!-- Main Content Area -->
    <div class="main-wrapper">
      <!-- Top Mobile Header -->
      <header class="mobile-header">
        <button @click="sidebarOpen = true" class="menu-btn">☰</button>
        <span class="mobile-title">SwiftGas Admin</span>
      </header>

      <!-- Page Content -->
      <main class="page-content">
        <Nuxt />
      </main>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      sidebarOpen: false
    };
  },
  methods: {
    handleLogout() {
      // Clear the admin token and redirect
      localStorage.removeItem('adminToken');
      this.$router.push('/admin-login');
    }
  }
};
</script>

<style scoped>
/* Base Layout */
.admin-layout {
  display: flex;
  min-height: 100vh;
  background: #f8fafc;
}

/* ---------------- SIDEBAR ---------------- */
.sidebar {
  width: 260px;
  background: #1E293B; /* Navy */
  color: #fff;
  display: flex;
  flex-direction: column;
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 50;
  transition: transform 0.3s ease;
}

.sidebar-header {
  padding: 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.2rem;
  font-weight: 900;
  color: #fff;
}
.logo-icon { font-size: 1.4rem; }
.logo-text { color: #F97316; } /* Orange */

.close-mobile {
  display: none; /* Hidden on desktop */
  background: transparent;
  border: none;
  color: #fff;
  font-size: 1.5rem;
  cursor: pointer;
}

.sidebar-nav {
  flex: 1;
  padding: 24px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 10px;
  color: #94a3b8;
  text-decoration: none;
  font-weight: 600;
  font-size: 0.95rem;
  transition: all 0.2s;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
}

.nav-item.active {
  background: #F97316;
  color: #fff;
  font-weight: 800;
}

.nav-icon { font-size: 1.1rem; }

.sidebar-footer {
  padding: 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.btn-logout {
  width: 100%;
  padding: 12px;
  background: transparent;
  border: 1px solid rgba(239, 68, 68, 0.5);
  color: #fca5a5;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 700;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: background 0.2s;
}
.btn-logout:hover { background: rgba(239, 68, 68, 0.1); }

/* ---------------- MAIN CONTENT ---------------- */
.main-wrapper {
  flex: 1;
  margin-left: 260px; /* Offset for sidebar */
  display: flex;
  flex-direction: column;
}

.page-content {
  flex: 1;
  padding: 32px;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
}

/* ---------------- MOBILE HEADER ---------------- */
.mobile-header {
  display: none; /* Hidden on desktop */
  background: #fff;
  padding: 16px 20px;
  border-bottom: 1px solid #e2e8f0;
  align-items: center;
  gap: 16px;
  position: sticky;
  top: 0;
  z-index: 40;
}

.menu-btn {
  background: transparent;
  border: none;
  font-size: 1.5rem;
  color: #1E293B;
  cursor: pointer;
}

.mobile-title {
  font-weight: 800;
  color: #1E293B;
}

.sidebar-overlay {
  display: none;
}

/* ---------------- MOBILE RESPONSIVE ---------------- */
@media (max-width: 1024px) {
  .sidebar {
    transform: translateX(-100%); /* Hide off-screen */
  }
  
  .sidebar.mobile-open {
    transform: translateX(0); /* Slide in */
  }

  .close-mobile {
    display: block;
  }

  .main-wrapper {
    margin-left: 0; /* Reset offset */
  }

  .mobile-header {
    display: flex;
  }

  .sidebar-overlay {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(30, 41, 59, 0.6);
    backdrop-filter: blur(2px);
    z-index: 45;
  }

  .page-content {
    padding: 20px 16px;
  }
}
</style>