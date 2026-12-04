<template>
  <div class="vendor-profile">
    <div class="header">
      <h1>My Profile</h1>
      <p class="subtitle">Manage your business details and subscription.</p>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading profile...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="error-state">
      <div class="error-icon">⚠️</div>
      <h3>Failed to load profile</h3>
      <p>{{ error }}</p>
      <button @click="loadProfile" class="btn-retry">Try Again</button>
    </div>

    <!-- Profile Content -->
    <div v-else-if="profile" class="profile-content">
      
      <!-- Header Card -->
      <div class="profile-header-card">
        <div class="avatar-circle">
          {{ getInitials(profile.business_name) }}
        </div>
        <div class="profile-title">
          <h2>{{ profile.business_name }}</h2>
          <p>Managed by {{ profile.owner_name }}</p>
          <span v-if="profile.verified" class="verified-badge">✓ Verified Merchant</span>
        </div>
      </div>

      <!-- Account Details Card -->
      <div class="profile-card">
        <h3 class="card-title">Business Details</h3>
        
        <div class="info-grid">
          <div class="info-item">
            <div class="info-icon">📞</div>
            <div class="info-text">
              <span class="label">Phone Number</span>
              <span class="value">{{ profile.owner_phone || 'Not provided' }}</span>
            </div>
          </div>

          <div class="info-item">
            <div class="info-icon">📧</div>
            <div class="info-text">
              <span class="label">Email Address</span>
              <span class="value">{{ profile.email || 'Not provided' }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Subscription Card -->
      <div class="profile-card subscription-card">
        <div class="sub-header">
          <h3 class="card-title">Subscription Plan</h3>
          <span :class="['status-badge', (profile.subscription_status || 'unknown').toLowerCase()]">
            {{ (profile.subscription_status || 'Unknown').toUpperCase() }}
          </span>
        </div>

        <div class="sub-details">
          <div class="plan-info">
            <span class="plan-name">{{ profile.tier_name || 'Basic Plan' }}</span>
            <span class="plan-price">KES {{ formatMoney(profile.tier_price || 1500) }} <span class="per-month">/ month</span></span>
          </div>
          
          <div class="renewal-info" v-if="profile.subscription_renews_at">
            <span class="label">Next Renewal</span>
            <span class="value">{{ new Date(profile.subscription_renews_at).toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' }) }}</span>
          </div>
        </div>

        <div class="sub-actions">
          <button class="btn-upgrade" @click="$router.push('/vendor/billing')">
            {{ profile.subscription_status === 'active' ? 'Manage Plan' : 'Renew Subscription' }}
          </button>
        </div>
      </div>

      <!-- Settings List -->
      <div class="profile-card">
        <h3 class="card-title">Account Settings</h3>
        <div class="settings-list">
          <button class="settings-item" disabled>
            <span class="settings-icon">🏪</span>
            <span class="settings-label">Update Shop Details</span>
            <span class="settings-arrow">→</span>
          </button>
          <button class="settings-item" disabled>
            <span class="settings-icon">🔒</span>
            <span class="settings-label">Change Password</span>
            <span class="settings-arrow">→</span>
          </button>
          <button class="settings-item" disabled>
            <span class="settings-icon">🔔</span>
            <span class="settings-label">Notification Settings</span>
            <span class="settings-arrow">→</span>
          </button>
        </div>
      </div>

    </div>
  </div>
</template>

<script>
export default {
  layout: 'vendor',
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
    formatMoney(val) {
      return Number(val || 0).toLocaleString('en-KE');
    },
    getInitials(name) {
      if (!name) return 'V';
      return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    },
    async loadProfile() {
      this.loading = true;
      this.error = null;
      try {
        const token = localStorage.getItem('vendorToken');
        if (!token) {
          this.$router.push('/vendor-login');
          return;
        }
        
        const res = await this.$axios.get('merchant/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        this.profile = res.data.data || res.data;
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401) {
          this.$router.push('/vendor-login');
        } else {
          this.error = err.response?.data?.error || 'Failed to load profile.';
        }
      } finally {
        this.loading = false;
      }
    }
  }
}
</script>

<style scoped>
.vendor-profile { max-width: 800px; margin: 0 auto; padding-bottom: 40px; }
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
.profile-title p { font-size: 0.9rem; color: #94a3b8; margin: 0 0 8px; }
.verified-badge { display: inline-block; background: rgba(16, 185, 129, 0.2); color: #10b981; font-size: 0.75rem; font-weight: 800; padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(16, 185, 129, 0.3); }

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

/* Subscription Card */
.subscription-card { background: #f8fafc; border-color: #e2e8f0; }
.sub-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0; }
.sub-header .card-title { margin: 0; padding: 0; border: none; }

.status-badge { padding: 6px 12px; border-radius: 999px; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
.status-badge.active { background: #dcfce7; color: #15803d; }
.status-badge.trial { background: #e0f2fe; color: #0369a1; }
.status-badge.expired, .status-badge.grace { background: #fee2e2; color: #b91c1c; }
.status-badge.unknown { background: #f1f5f9; color: #475569; }

.sub-details { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 24px; }
.plan-info { display: flex; flex-direction: column; gap: 4px; }
.plan-name { font-size: 1.2rem; font-weight: 900; color: #1E293B; }
.plan-price { font-size: 1.5rem; font-weight: 900; color: #F97316; }
.per-month { font-size: 0.9rem; color: #64748b; font-weight: 600; }

.renewal-info { text-align: right; }
.renewal-info .value { font-weight: 700; color: #1E293B; margin-top: 4px; display: block; }

.btn-upgrade { width: 100%; background: #1E293B; color: #fff; border: none; padding: 14px; border-radius: 12px; font-weight: 800; font-size: 1rem; cursor: pointer; transition: background 0.2s; }
.btn-upgrade:hover { background: #0F172A; }

/* Settings List */
.settings-list { display: flex; flex-direction: column; gap: 8px; }
.settings-item { display: flex; align-items: center; gap: 16px; padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; cursor: not-allowed; opacity: 0.6; width: 100%; text-align: left; }
.settings-icon { font-size: 1.2rem; }
.settings-label { flex: 1; font-weight: 700; color: #1E293B; font-size: 0.95rem; }
.settings-arrow { color: #94a3b8; font-weight: 900; }
</style>