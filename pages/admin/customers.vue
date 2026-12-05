<template>
  <div class="admin-customers">
    <div class="page-header">
      <div>
        <h1>Customer Directory</h1>
        <p>View all registered customers on the platform.</p>
      </div>
      <div class="header-actions">
        <input 
          type="text" 
          v-model="searchQuery" 
          placeholder="Search by name, email or phone..." 
          class="search-input"
        />
      </div>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading customers...</p>
    </div>

    <div v-else-if="error" class="error-box">
      ⚠️ {{ error }}
    </div>

    <div v-else class="table-container">
      <table>
        <thead>
          <tr>
            <th>Full Name</th>
            <th>Email Address</th>
            <th>Phone Number</th>
            <th>Joined Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="customer in filteredCustomers" :key="customer.id">
            <td>
              <strong>{{ customer.full_name }}</strong>
            </td>
            <td>{{ customer.email }}</td>
            <td>{{ customer.phone_number || 'N/A' }}</td>
            <td>{{ formatDate(customer.created_at) }}</td>
            <td>
              <span :class="['badge', customer.status]">
                {{ customer.status.toUpperCase() }}
              </span>
            </td>
          </tr>
          <tr v-if="filteredCustomers.length === 0">
            <td colspan="5" class="empty-state">No customers found.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
export default {
  layout: 'admin',
  data() {
    return {
      loading: true,
      error: null,
      customers: [],
      searchQuery: ''
    };
  },
  computed: {
    filteredCustomers() {
      if (!this.searchQuery) return this.customers;
      const query = this.searchQuery.toLowerCase();
      return this.customers.filter(c => 
        c.full_name.toLowerCase().includes(query) || 
        c.email.toLowerCase().includes(query) ||
        (c.phone_number && c.phone_number.includes(query))
      );
    }
  },
  async mounted() {
    await this.fetchCustomers();
  },
  methods: {
    async fetchCustomers() {
      this.loading = true;
      try {
        const token = localStorage.getItem('adminToken');
        if (!token) return this.$router.push('/admin-login');

        const res = await this.$axios.get('admin/customers', {
          headers: { Authorization: `Bearer ${token}` }
        });
        this.customers = res.data;
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          localStorage.removeItem('adminToken');
          this.$router.push('/admin-login');
        } else {
          this.error = "Failed to load customers.";
        }
      } finally {
        this.loading = false;
      }
    },
    formatDate(dateString) {
      if (!dateString) return '';
      return new Date(dateString).toLocaleDateString('en-KE', {
        year: 'numeric', month: 'short', day: 'numeric'
      });
    }
  }
};
</script>

<style scoped>
/* Reuse the exact same styles as the Orders page for consistency */
.admin-customers { width: 100%; }
.page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 32px; flex-wrap: wrap; gap: 16px; }
.page-header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; letter-spacing: -0.5px; }
.page-header p { color: #64748b; margin: 0; font-size: 1rem; }
.search-input { padding: 12px 16px; border: 1px solid #e2e8f0; border-radius: 10px; font-size: 0.95rem; outline: none; width: 300px; background: #fff; transition: border-color 0.2s; }
.search-input:focus { border-color: #F97316; }
.table-container { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02); }
table { width: 100%; border-collapse: collapse; text-align: left; }
th { background: #f8fafc; padding: 16px; font-size: 0.8rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 800; border-bottom: 1px solid #e2e8f0; }
td { padding: 16px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; color: #1E293B; }
tr:hover td { background: #f8fafc; }
tr:last-child td { border-bottom: none; }
.badge { padding: 6px 12px; border-radius: 8px; font-size: 0.75rem; font-weight: 800; letter-spacing: 0.5px; display: inline-block; }
.badge.active { background: #dcfce7; color: #15803d; }
.badge.suspended { background: #fee2e2; color: #b91c1c; }
.badge.deleted { background: #f3f4f6; color: #4b5563; }
.empty-state { text-align: center; padding: 40px; color: #64748b; font-style: italic; }
.loading-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-box { background: #fee2e2; color: #991b1b; padding: 16px; border-radius: 12px; font-weight: 600; }
@media (max-width: 768px) { .search-input { width: 100%; } .table-container { overflow-x: auto; } table { min-width: 800px; } }
</style>