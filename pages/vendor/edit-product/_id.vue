<template>
  <div class="edit-product-page">
    <div class="header">
      <button @click="$router.push('/vendor')" class="btn-back">← Back to Dashboard</button>
      <h1>Edit Product</h1>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading product details...</p>
    </div>

    <div v-else-if="error" class="error-state">
      <div class="error-icon">⚠️</div>
      <h3>Something went wrong</h3>
      <p>{{ error }}</p>
      <button @click="$router.push('/vendor/home')" class="btn-retry">Back to Dashboard</button>
    </div>

    <div v-else-if="product" class="form-container">
      
      <!-- Image Upload Section -->
      <div class="image-section">
        <div class="image-preview" :class="{ 'has-image': imagePreview }">
          <img v-if="imagePreview" :src="imagePreview" alt="Product Image" />
          <div v-else class="placeholder">
            <span class="icon">🛢️</span>
            <p>No image uploaded</p>
          </div>
        </div>
        
        <div class="image-actions">
          <label for="image-upload" class="btn-upload">
            {{ uploadingImage ? 'Uploading...' : 'Change Image' }}
          </label>
          <input 
            id="image-upload" 
            type="file" 
            accept="image/*" 
            @change="handleImageUpload" 
            class="file-input" 
          />
        </div>
      </div>

      <!-- Details Form -->
      <form @submit.prevent="saveProduct" class="product-form">
        
        <!-- Basic Info (Read Only) -->
        <div class="form-group readonly-group">
          <label>Product Type</label>
          <div class="readonly-value">
            {{ product.size_label }} {{ product.brand_name }} ({{ product.type_label }})
          </div>
          <p class="hint">Size, brand, and type cannot be changed once created.</p>
        </div>

        <!-- Pricing & Stock (Editable) -->
        <div class="form-row">
          <div class="form-group">
            <label>Price (KES)</label>
            <input 
              v-model.number="formData.price_kes" 
              type="number" 
              required 
              class="input" 
              min="0"
              step="10"
            />
          </div>

          <div class="form-group">
            <label>Quantity Available</label>
            <input 
              v-model.number="formData.quantity_available" 
              type="number" 
              required 
              class="input" 
              min="0"
            />
          </div>
        </div>

        <!-- Description -->
        <div class="form-group">
          <label>Description (Optional)</label>
          <textarea 
            v-model="formData.description" 
            rows="3" 
            class="input" 
            placeholder="e.g. Fresh stock, includes free regulator..."
          ></textarea>
        </div>

        <!-- Visibility Toggle -->
        <div class="form-group toggle-group">
          <label class="toggle-label">
            <input 
              type="checkbox" 
              v-model="formData.is_active" 
              class="toggle-input"
            />
            <span class="toggle-text">Visible to Customers</span>
          </label>
          <p class="hint">Uncheck to hide this item from the shop temporarily.</p>
        </div>

        <div v-if="saveError" class="error-box">
          <span>⚠️</span> {{ saveError }}
        </div>

        <!-- Actions -->
        <div class="form-actions">
          <button type="button" @click="confirmDelete" class="btn-danger" :disabled="saving || deleting">
            {{ deleting ? 'Deleting...' : 'Delete Product' }}
          </button>
          
          <button type="submit" class="btn-primary" :disabled="saving || deleting || uploadingImage">
            <span v-if="saving" class="btn-spinner"></span>
            {{ saving ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>

      </form>
    </div>
  </div>
</template>

<script>
export default {
  layout: 'vendor',
  data() {
    return {
      // Read the ID from the URL parameter (e.g., /vendor/edit-product/123)
      productId: this.$route.params.id,
      
      product: null,
      loading: true,
      error: null,
      
      // Form State
      formData: {
        price_kes: 0,
        quantity_available: 0,
        description: '',
        is_active: true
      },
      
      // Image State
      imagePreview: null,
      imageFile: null,
      uploadingImage: false,

      // Submission State
      saving: false,
      deleting: false,
      saveError: null
    }
  },
  mounted() {
    if (!this.productId) {
      this.$router.push('/vendor/home');
      return;
    }
    this.fetchProduct();
  },
  methods: {
    async fetchProduct() {
      this.loading = true;
      this.error = null;
      try {
        const token = localStorage.getItem('vendorToken');
        if (!token) {
          this.$router.push('/vendor-login');
          return;
        }

        // NOTE: Ensure this endpoint exists on your backend to get a single stock item
        const res = await this.$axios.get(`merchant/stock/${this.productId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        const item = res.data.data || res.data;
        
        this.product = item;
        this.imagePreview = item.image_url;
        
        // Populate form
        this.formData = {
          price_kes: Number(item.price_kes),
          quantity_available: item.quantity_available,
          description: item.description || '',
          is_active: item.is_active === 1 || item.is_active === true
        };

      } catch (err) {
        console.error("Fetch Product Error:", err);
        this.error = err.response?.data?.error || 'Failed to load product details.';
      } finally {
        this.loading = false;
      }
    },

    handleImageUpload(event) {
      const file = event.target.files[0];
      if (!file) return;

      // Optional: validate size/type here
      if (file.size > 5 * 1024 * 1024) {
        alert('Image must be less than 5MB');
        return;
      }

      this.imageFile = file;
      this.imagePreview = URL.createObjectURL(file);
    },

    async saveProduct() {
      this.saving = true;
      this.saveError = null;

      try {
        const token = localStorage.getItem('vendorToken');
        let imageUrl = this.product.image_url;

        // 1. Upload new image if selected
        if (this.imageFile) {
          this.uploadingImage = true;
          const formData = new FormData();
          formData.append('image', this.imageFile);
          
          const uploadRes = await this.$axios.post('merchant/upload', formData, {
            headers: { 
              'Content-Type': 'multipart/form-data',
              Authorization: `Bearer ${token}` 
            }
          });
          imageUrl = uploadRes.data.url;
          this.uploadingImage = false;
        }

        // 2. Save the updated details
        const payload = {
          price_kes: this.formData.price_kes,
          quantity_available: this.formData.quantity_available,
          description: this.formData.description,
          is_active: this.formData.is_active,
          image_url: imageUrl
        };

        // NOTE: Ensure this PATCH endpoint exists on your backend
        await this.$axios.patch(`merchant/stock/${this.productId}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });

        // 3. Redirect back to dashboard
        this.$router.push('/vendor/home');

      } catch (err) {
        console.error("Save Product Error:", err);
        this.saveError = err.response?.data?.error || 'Failed to save changes.';
        this.uploadingImage = false;
      } finally {
        this.saving = false;
      }
    },

    async confirmDelete() {
      if (!confirm('Are you sure you want to delete this product? This cannot be undone.')) return;
      
      this.deleting = true;
      try {
        const token = localStorage.getItem('vendorToken');
        
        // NOTE: Ensure this DELETE endpoint exists on your backend
        await this.$axios.delete(`merchant/stock/${this.productId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        this.$router.push('/vendor/home');
      } catch (err) {
        console.error("Delete Product Error:", err);
        alert(err.response?.data?.error || 'Failed to delete product.');
        this.deleting = false;
      }
    }
  }
}
</script>

<style scoped>
.edit-product-page { max-width: 800px; margin: 0 auto; padding-bottom: 40px; }
.header { display: flex; align-items: center; gap: 16px; margin-bottom: 32px; }
.btn-back { background: transparent; border: none; color: #F97316; font-weight: 700; cursor: pointer; padding: 0; font-size: 1rem; }
.header h1 { font-size: 1.8rem; font-weight: 900; color: #1E293B; margin: 0; }

.form-container { background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 32px; }

/* Image Section */
.image-section { display: flex; flex-direction: column; align-items: center; gap: 16px; margin-bottom: 32px; }
.image-preview { width: 100%; max-width: 300px; height: 200px; background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 16px; overflow: hidden; display: flex; align-items: center; justify-content: center; }
.image-preview.has-image { border-style: solid; border-color: #e2e8f0; }
.image-preview img { width: 100%; height: 100%; object-fit: cover; }
.placeholder { text-align: center; color: #94a3b8; }
.placeholder .icon { font-size: 3rem; display: block; margin-bottom: 8px; }
.placeholder p { font-size: 0.85rem; margin: 0; }

.file-input { display: none; }
.btn-upload { background: #f1f5f9; color: #475569; padding: 10px 20px; border-radius: 8px; font-weight: 700; font-size: 0.9rem; cursor: pointer; border: 1px solid #e2e8f0; transition: background 0.2s; }
.btn-upload:hover { background: #e2e8f0; }

/* Form */
.product-form { display: flex; flex-direction: column; gap: 24px; }

.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
@media (max-width: 600px) { .form-row { grid-template-columns: 1fr; } }

.form-group { display: flex; flex-direction: column; gap: 8px; }
.form-group label { font-size: 0.85rem; font-weight: 800; color: #1E293B; text-transform: uppercase; letter-spacing: 0.5px; }
.input { padding: 14px; border: 2px solid #e2e8f0; border-radius: 10px; font-size: 1rem; font-family: inherit; outline: none; transition: border-color 0.2s; }
.input:focus { border-color: #F97316; box-shadow: 0 0 0 4px rgba(249, 115, 22, 0.1); }
.hint { font-size: 0.8rem; color: #94a3b8; margin: 0; }

/* Readonly Group */
.readonly-group .readonly-value { padding: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; color: #475569; font-weight: 600; }

/* Toggle Group */
.toggle-group { background: #f8fafc; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0; }
.toggle-label { display: flex; align-items: center; gap: 12px; cursor: pointer; }
.toggle-input { width: 20px; height: 20px; accent-color: #10b981; cursor: pointer; }
.toggle-text { font-size: 0.95rem; font-weight: 700; color: #1E293B; text-transform: none; letter-spacing: 0; }

/* Actions */
.form-actions { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; padding-top: 24px; border-top: 1px solid #f1f5f9; gap: 16px; }
@media (max-width: 500px) { .form-actions { flex-direction: column-reverse; } }

.btn-primary { background: #F97316; color: #fff; border: none; padding: 16px 32px; border-radius: 10px; font-size: 1rem; font-weight: 800; cursor: pointer; transition: background 0.2s; display: flex; justify-content: center; align-items: center; gap: 8px; width: 100%; }
.btn-primary:hover:not(:disabled) { background: #EA580C; }
.btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }
.btn-spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 1s linear infinite; }

.btn-danger { background: #fee2e2; color: #b91c1c; border: none; padding: 16px 32px; border-radius: 10px; font-size: 1rem; font-weight: 800; cursor: pointer; transition: background 0.2s; width: 100%; }
.btn-danger:hover:not(:disabled) { background: #fecaca; }
.btn-danger:disabled { opacity: 0.7; cursor: not-allowed; }

.error-box { background: #fee2e2; color: #991b1b; padding: 12px; border-radius: 8px; font-weight: 600; font-size: 0.9rem; margin-top: 16px; display: flex; align-items: center; gap: 8px; }

/* States */
.loading-state, .error-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-icon { font-size: 3rem; margin-bottom: 16px; }
.error-state h3 { font-size: 1.2rem; color: #1E293B; margin-bottom: 8px; }
.btn-retry { margin-top: 16px; padding: 10px 20px; background: #F97316; color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: 700; }
</style>