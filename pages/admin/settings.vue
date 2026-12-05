<template>
  <div class="admin-settings">
    <div class="page-header">
      <h1>Platform Settings</h1>
      <p>Manage global fees and subscription plan limits.</p>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading settings...</p>
    </div>

    <div v-else class="settings-grid">
      
      <!-- Global Fees Card -->
      <div class="settings-card">
        <h2>Global Fees</h2>
        <p class="card-desc">These fees apply to all new customer orders.</p>
        
        <div class="field-row">
          <div class="field">
            <label>Delivery Fee (KES)</label>
            <input v-model.number="fees.delivery_fee" type="number" min="0" />
          </div>
          <div class="field">
            <label>Service Fee (KES)</label>
            <input v-model.number="fees.service_fee" type="number" min="0" />
          </div>
        </div>

        <button @click="saveFees" class="btn-primary" :disabled="savingFees">
          {{ savingFees ? 'Saving...' : 'Save Fees' }}
        </button>
      </div>

      <!-- Subscription Tiers Card -->
      <div class="settings-card">
        <h2>Subscription Tiers</h2>
        <p class="card-desc">Update the pricing and limits for merchant plans.</p>
        
        <div v-for="tier in tiers" :key="tier.id" class="tier-form">
          <h3>{{ tier.name }}</h3>
          <div class="field-row">
            <div class="field">
              <label>Monthly Price (KES)</label>
              <input v-model.number="tier.monthly_fee_kes" type="number" min="0" />
            </div>
            <div class="field">
              <label>Max Stock Items</label>
              <input v-model.number="tier.max_stock_items" type="number" min="1" placeholder="Leave empty for unlimited" />
            </div>
            <div class="field">
              <label>Max Locations</label>
              <input v-model.number="tier.max_locations" type="number" min="1" placeholder="Leave empty for unlimited" />
            </div>
          </div>
          <button @click="saveTier(tier)" class="btn-outline" :disabled="savingTiers[tier.id]">
            {{ savingTiers[tier.id] ? 'Updating...' : 'Update Tier' }}
          </button>
        </div>
      </div>

    </div>
  </div>
</template>

<script>
export default {
  layout: 'admin',
  data() {
    return {
      loading: true,
      fees: { delivery_fee: 0, service_fee: 0 },
      tiers: [],
      savingFees: false,
      savingTiers: {}
    };
  },
  async mounted() {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return this.$router.push('/admin-login');

      const headers = { Authorization: `Bearer ${token}` };
      
      // Fetch current fees and tiers in parallel
      const [feesRes, tiersRes] = await Promise.all([
        this.$axios.get('admin/settings', { headers }),
        this.$axios.get('merchant/subscription/tiers', { headers }) // Reusing the merchant endpoint
      ]);
      
      this.fees = feesRes.data;
      this.tiers = tiersRes.data;
    } catch (err) {
      alert('Failed to load settings.');
    } finally {
      this.loading = false;
    }
  },
  methods: {
    async saveFees() {
      this.savingFees = true;
      try {
        const token = localStorage.getItem('adminToken');
        await this.$axios.patch('admin/settings', this.fees, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert('Global fees updated successfully.');
      } catch (err) {
        alert('Failed to update fees.');
      } finally {
        this.savingFees = false;
      }
    },
    async saveTier(tier) {
      this.savingTiers[tier.id] = true;
      try {
        const token = localStorage.getItem('adminToken');
        await this.$axios.patch(`admin/tiers/${tier.id}`, {
          monthly_fee_kes: tier.monthly_fee_kes,
          max_stock_items: tier.max_stock_items || null,
          max_locations: tier.max_locations || null
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert(`${tier.name} plan updated successfully.`);
      } catch (err) {
        alert('Failed to update tier.');
      } finally {
        this.savingTiers[tier.id] = false;
      }
    }
  }
};
</script>

<style scoped>
.admin-settings { max-width: 1000px; }
.page-header { margin-bottom: 32px; }
.page-header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; letter-spacing: -0.5px; }
.page-header p { color: #64748b; margin: 0; font-size: 1rem; }

.settings-grid { display: flex; flex-direction: column; gap: 24px; }

.settings-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 32px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02);
}

.settings-card h2 { font-size: 1.3rem; font-weight: 800; color: #1E293B; margin: 0 0 4px; }
.card-desc { color: #64748b; font-size: 0.95rem; margin: 0 0 24px; }

.field-row { display: flex; gap: 20px; flex-wrap: wrap; margin-bottom: 20px; }
.field { display: flex; flex-direction: column; gap: 8px; flex: 1; min-width: 200px; }
.field label { font-size: 0.85rem; font-weight: 700; color: #1E293B; }
.field input { padding: 14px; border: 1px solid #e2e8f0; border-radius: 10px; font-size: 1rem; outline: none; }
.field input:focus { border-color: #F97316; }

.btn-primary {
  background: #F97316; color: #fff; border: none; padding: 14px 24px;
  border-radius: 10px; font-weight: 800; font-size: 0.95rem; cursor: pointer;
  transition: background 0.2s;
}
.btn-primary:hover:not(:disabled) { background: #EA580C; }
.btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }

.tier-form { border-top: 1px dashed #e2e8f0; padding-top: 24px; margin-top: 24px; }
.tier-form h3 { font-size: 1.1rem; font-weight: 800; color: #475569; margin: 0 0 16px; }

.btn-outline {
  background: transparent; color: #F97316; border: 2px solid #F97316;
  padding: 12px 24px; border-radius: 10px; font-weight: 800; font-size: 0.9rem;
  cursor: pointer; transition: all 0.2s;
}
.btn-outline:hover:not(:disabled) { background: #FFF7ED; }
.btn-outline:disabled { opacity: 0.7; cursor: not-allowed; }

.loading-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>