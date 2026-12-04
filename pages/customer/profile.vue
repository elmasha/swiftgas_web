<template>
  <div class="customer-profile">
    <div class="header">
      <h1>My Profile</h1>
      <p class="subtitle">Manage your account details and preferences.</p>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading your details...</p>
    </div>

    <div v-else-if="error" class="error-state">
      <div class="error-icon">⚠️</div>
      <h3>Failed to load profile</h3>
      <p>{{ error }}</p>
      <button @click="loadProfile" class="btn-retry">Try Again</button>
    </div>

    <div v-else-if="profile" class="profile-content">
      
      <!-- Header Card (Avatar & Name) -->
      <div class="profile-header-card">
        <div class="avatar-circle">
          {{ getInitials(profile.full_name) }}
        </div>
        <div class="profile-title">
          <h2>{{ profile.full_name }}</h2>
          <p>Customer Account</p>
        </div>
      </div>

      <!-- Account Info Section -->
      <div class="profile-card">
        <h3 class="card-title">Account Details</h3>
        
        <div class="info-grid">
          <div class="info-item">
            <div class="info-icon">📧</div>
            <div class="info-text">
              <span class="label">Email Address</span>
              <span class="value">{{ profile.email || 'Not provided' }}</span>
            </div>
          </div>

          <div class="info-item">
            <div class="info-icon">📱</div>
            <div class="info-text">
              <span class="label">Phone Number</span>
              <span class="value">{{ profile.phone_number || 'Not provided' }}</span>
            </div>
          </div>

          <div class="info-item">
            <div class="info-icon">📅</div>
            <div class="info-text">
              <span class="label">Member Since</span>
              <span class="value">{{ formatDate(profile.created_at) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Preferences / Settings -->
      <div class="profile-card">
        <h3 class="card-title">Settings</h3>
        <div class="settings-list">
          <button class="settings-item" disabled>
            <span class="settings-icon">🔔</span>
            <span class="settings-label">Push Notifications</span>
            <span class="settings-arrow">→</span>
          </button>
          <button class="settings-item" disabled>
            <span class="settings-icon">🔒</span>
            <span class="settings-label">Change Password</span>
            <span class="settings-arrow">→</span>
          </button>
        </div>
      </div>

      <!-- Logout -->
      <button @click="logout" class="btn-logout">
        <span class="logout-icon">↪</span> Log Out
      </button>

    </div>
  </div>
</template>

<script>
export default {
  layout: 'customer',
  data() {
    return {
      profile: null,
      loading: true,
      error: null
    }
  },
  mounted() {
    this.loadProfile();
  },
  methods: {
    async loadProfile() {
      this.loading = true;
      this.error = null;
      try {
        const token = localStorage.getItem('customerToken');
        if (!token) {
          this.$router.push('/customer-login');
          return;
        }
        
        const res = await this.$axios.post('auth/verify', {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        const userData = res.data.user || res.data;
        
        this.profile = {
          full_name: userData.full_name || this.$firebaseAuth.currentUser?.displayName || 'Customer',
          email: userData.email || this.$firebaseAuth.currentUser?.email || '',
          phone_number: userData.phone_number || '',
          created_at: userData.created_at || new Date().toISOString()
        };

      } catch (err) {
        console.error("Profile Error:", err);
        if (err.response?.status === 401) {
          this.$router.push('/customer-login');
        } else {
          // Fallback to Firebase data if backend fails
          const currentUser = this.$firebaseAuth.currentUser;
          if (currentUser) {
            this.profile = {
              full_name: currentUser.displayName || 'Customer',
              email: currentUser.email,
              phone_number: '',
              created_at: new Date().toISOString()
            };
          } else {
            this.error = 'Failed to load profile details.';
          }
        }
      } finally {
        this.loading = false;
      }
    },
    getInitials(name) {
      if (!name) return 'U';
      return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    },
    formatDate(dateString) {
      if (!dateString) return 'N/A';
      return new Date(dateString).toLocaleDateString('en-KE', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    },
    logout() {
      if (confirm('Are you sure you want to log out?')) {
        this.$firebaseAuth.signOut();
        localStorage.removeItem('customerToken');
        this.$router.push('/customer-login');
      }
    }
  }
}
</script>

<style scoped>
.customer-profile { max-width: 800px; margin: 0 auto; padding-bottom: 40px; }
.header { margin-bottom: 32px; }
.header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 4px; }
.subtitle { color: #64748b; font-size: 1rem; margin: 0; }

/* Loading & Error */
.loading-state, .error-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-icon { font-size: 3rem; margin-bottom: 16px; }
.error-state h3 { font-size: 1.3rem; color: #1E293B; margin-bottom: 8px; font-weight: 800; }
.btn-retry { margin-top: 16px; padding: 10px 24px; background: #F97316; color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: 700; transition: background 0.2s; }
.btn-retry:hover { background: #EA580C; }

/* Profile Content */
.profile-content { display: flex; flex-direction: column; gap: 24px; }

/* Header Card */
.profile-header-card { display: flex; align-items: center; gap: 20px; background: linear-gradient(135deg, #1E293B, #0F172A); border-radius: 20px; padding: 32px; color: #fff; box-shadow: 0 10px 30px -10px rgba(30, 41, 59, 0.5); }
.avatar-circle { width: 72px; height: 72px; border-radius: 50%; background: #F97316; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 1.8rem; font-weight: 900; flex-shrink: 0; border: 3px solid rgba(255, 255, 255, 0.2); }
.profile-title h2 { font-size: 1.5rem; font-weight: 900; margin: 0 0 4px; }
.profile-title p { font-size: 0.9rem; color: #94a3b8; margin: 0; }

/* Info Cards */
.profile-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 32px; }
.card-title { font-size: 1.1rem; font-weight: 800; color: #1E293B; margin: 0 0 24px; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9; }

.info-grid { display: grid; grid-template-columns: 1fr; gap: 20px; }
@media (min-width: 600px) { .info-grid { grid-template-columns: 1fr 1fr; } }

.info-item { display: flex; align-items: flex-start; gap: 16px; }
.info-icon { width: 40px; height: 40px; background: #f8fafc; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; flex-shrink: 0; }
.info-text { display: flex; flex-direction: column; gap: 4px; }
.label { font-size: 0.8rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
.value { font-size: 1rem; font-weight: 600; color: #1E293B; word-break: break-word; }

/* Settings List */
.settings-list { display: flex; flex-direction: column; gap: 8px; }
.settings-item { display: flex; align-items: center; gap: 16px; padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; cursor: not-allowed; opacity: 0.6; width: 100%; text-align: left; }
.settings-icon { font-size: 1.2rem; }
.settings-label { flex: 1; font-weight: 700; color: #1E293B; font-size: 0.95rem; }
.settings-arrow { color: #94a3b8; font-weight: 900; }

/* Logout */
.btn-logout { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; padding: 16px; border-radius: 12px; font-weight: 800; font-size: 1rem; cursor: pointer; transition: background 0.2s; }
.btn-logout:hover { background: #fecaca; }
.logout-icon { font-size: 1.2rem; }
</style>