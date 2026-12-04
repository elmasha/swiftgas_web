<template>
  <div class="add-product-page">
    <div class="header">
      <button @click="$router.push('/vendor')" class="btn-back">← Back to Dashboard</button>
      <h1>Add New Product</h1>
      <p>Select the product details below.</p>
    </div>

    <div v-if="fetchingShop" class="loading-state">
      <div class="spinner"></div>
      <p>Verifying shop details...</p>
    </div>

    <div v-else-if="error" class="error-box">{{ error }}</div>

    <form v-else @submit.prevent="saveProduct" class="product-form">
      
      <!-- Size & Brand -->
      <div class="form-row">
        <div class="field">
          <label>Cylinder Size *</label>
          <select v-model="form.sizeInput" required>
            <option value="" disabled>Select size</option>
            <option value="6kg">6kg</option>
            <option value="13kg">13kg</option>
            <option value="50kg">50kg</option>
          </select>
        </div>

        <div class="field">
          <label>Brand Name *</label>
          <select v-model="form.brandInput" required>
            <option value="" disabled>Select brand</option>
            <option value="Afrigas">Afrigas</option>
            <option value="Total Energies">Total Energies</option>
            <option value="ProGas">ProGas</option>
            <option value="K-Gas">K-Gas</option>
            <option value="SeaGas">SeaGas</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <!-- Type & Price -->
      <div class="form-row">
        <div class="field">
          <label>Product Type *</label>
          <select v-model="form.typeInput" required>
            <option value="" disabled>Select type</option>
            <option value="Refill">Refill</option>
            <option value="Complete Set">Complete Set</option>
          </select>
        </div>

        <div class="field">
          <label>Price (KES) *</label>
          <input v-model="form.price" type="number" placeholder="e.g. 2800" required min="1" />
        </div>
      </div>

      <!-- Quantity & Image -->
      <div class="form-row">
        <div class="field">
          <label>Quantity Available *</label>
          <input v-model="form.quantity" type="number" placeholder="e.g. 10" required min="1" />
        </div>
        
        <div class="field">
          <label>Image URL (Optional)</label>
          <input v-model="form.imageUrl" type="url" placeholder="https://..." />
        </div>
      </div>

      <button type="submit" class="btn-primary" :disabled="loading">
        {{ loading ? 'Saving Product...' : 'Save Product' }}
      </button>
    </form>
  </div>
</template>

<script>
export default {
  layout: 'vendor',
  data() {
    return {
      shopId: this.$route.query.shop_id || null,
      loading: false,
      fetchingShop: true,
      error: null,
      form: {
        sizeInput: '',
        brandInput: '',
        typeInput: '',
        price: '',
        quantity: '',
        imageUrl: ''
      }
    }
  },
  async mounted() {
    if (!this.shopId) {
      try {
        const token = localStorage.getItem('vendorToken');
        const res = await this.$axios.get('merchant/shop', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        const rawShop = res.data?.data ?? res.data;
        const shops = Array.isArray(rawShop) ? rawShop : (rawShop ? [rawShop] : []);
        
        if (shops.length > 0) {
          this.shopId = shops[0].id;
        } else {
          this.error = "No shop found. Please register a shop first.";
        }
      } catch (err) {
        console.error("Failed to fetch shop:", err);
        this.error = "Could not verify your shop details. Please try again.";
      } finally {
        this.fetchingShop = false;
      }
    } else {
      this.fetchingShop = false;
    }
  },
  methods: {
    async saveProduct() {
      this.loading = true;
      this.error = null;
      
      try {
        const token = localStorage.getItem('vendorToken');
        if (!token) {
          this.$router.push('/vendor-login');
          return;
        }
        
        if (!this.shopId) {
          throw new Error("Shop ID is missing. Cannot save product.");
        }

        const payload = {
          size_name: this.form.sizeInput,
          brand_name: this.form.brandInput,
          type_name: this.form.typeInput,
          price_kes: parseFloat(this.form.price),
          quantity_available: parseInt(this.form.quantity),
        };

        if (this.form.imageUrl) payload.image_url = this.form.imageUrl;

        await this.$axios.post(`merchant/stock/${this.shopId}/stock`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });

        this.$router.push('/vendor');
        
      } catch (err) {
        console.error(err);
        this.error = err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to save product.';
      } finally {
        this.loading = false;
      }
    }
  }
}
</script>

<style scoped>
.add-product-page { max-width: 700px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0; }
.header { margin-bottom: 32px; position: relative; }
.btn-back { background: transparent; border: none; color: #F97316; font-weight: 700; cursor: pointer; padding: 0; margin-bottom: 16px; font-size: 1rem; }
.header h1 { font-size: 1.8rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; }
.header p { color: #64748b; margin: 0; }
.product-form { display: flex; flex-direction: column; gap: 24px; }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.field { display: flex; flex-direction: column; gap: 8px; }
label { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #1E293B; letter-spacing: 0.5px; }

/* Updated styles for inputs and selects */
input, select { padding: 14px; border: 1px solid #e2e8f0; border-radius: 10px; font-size: 15px; outline: none; background: #f8fafc; color: #1E293B; font-family: inherit; }
input:focus, select:focus { border-color: #F97316; background: #fff; }

.btn-primary { margin-top: 16px; padding: 16px; background: #F97316; color: #fff; border: none; border-radius: 10px; font-weight: 700; font-size: 1rem; cursor: pointer; transition: background 0.2s; }
.btn-primary:hover:not(:disabled) { background: #EA580C; }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
.error-box { background: #fee2e2; color: #991b1b; padding: 12px; border-radius: 8px; font-size: 14px; font-weight: 600; margin-bottom: 24px; border-left: 3px solid #ef4444; }

.loading-state { text-align: center; padding: 40px 20px; color: #64748b; }
.spinner { width: 30px; height: 30px; border: 3px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 600px) { .form-row { grid-template-columns: 1fr; } .add-product-page { padding: 24px; } }
</style>