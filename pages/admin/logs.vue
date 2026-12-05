<template>
  <div class="admin-logs">
    <div class="page-header">
      <div>
        <h1>System Audit Logs</h1>
        <p>A permanent record of all critical actions across the platform.</p>
      </div>
      <div class="header-actions">
        <input 
          type="text" 
          v-model="searchQuery" 
          placeholder="Search by action or role..." 
          class="search-input"
        />
      </div>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading audit trail...</p>
    </div>

    <div v-else-if="error" class="error-box">
      ⚠️ {{ error }}
    </div>

    <div v-else class="logs-container">
      <div v-if="filteredLogs.length === 0" class="empty-state">
        No logs found matching your search.
      </div>

      <div v-else class="timeline">
        <div v-for="log in filteredLogs" :key="log.id" class="timeline-item">
          
          <!-- Timeline Dot & Line -->
          <div class="timeline-marker">
            <div :class="['dot', log.actor_role]"></div>
            <div class="line"></div>
          </div>

          <!-- Log Content -->
          <div class="timeline-content">
            <div class="log-header">
              <div class="log-title">
                <span :class="['role-badge', log.actor_role]">
                  {{ log.actor_role.toUpperCase() }}
                </span>
                <strong class="action-text">{{ formatAction(log.action) }}</strong>
              </div>
              <span class="log-time">{{ formatDate(log.created_at) }}</span>
            </div>

            <div class="log-body">
              <p class="entity-text">Target: <strong>{{ log.entity_type }}</strong> (ID: {{ log.entity_id ? log.entity_id.substring(0, 8) : 'N/A' }})</p>
              
              <!-- Data Changes (Old vs New) -->
              <div v-if="log.new_values || log.old_values" class="data-diff">
                <div v-if="log.old_values" class="diff-box old">
                  <span class="diff-label">Before</span>
                  <pre class="json-data">{{ formatJson(log.old_values) }}</pre>
                </div>
                <div v-if="log.new_values" class="diff-box new">
                  <span class="diff-label">After</span>
                  <pre class="json-data">{{ formatJson(log.new_values) }}</pre>
                </div>
              </div>
            </div>
            
            <div class="log-meta">
              <span title="IP Address">🌐 {{ log.ip_address || 'Unknown IP' }}</span>
            </div>
          </div>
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
      error: null,
      logs: [],
      searchQuery: ''
    };
  },
  computed: {
    filteredLogs() {
      if (!this.searchQuery) return this.logs;
      const query = this.searchQuery.toLowerCase();
      return this.logs.filter(log => 
        log.action.toLowerCase().includes(query) || 
        log.actor_role.toLowerCase().includes(query) ||
        log.entity_type.toLowerCase().includes(query)
      );
    }
  },
  async mounted() {
    await this.fetchLogs();
  },
  methods: {
    async fetchLogs() {
      this.loading = true;
      try {
        const token = localStorage.getItem('adminToken');
        if (!token) return this.$router.push('/admin-login');

        // Fetch latest 100 logs using your existing auditController logic
        const res = await this.$axios.get('admin/audit-logs?limit=100', {
          headers: { Authorization: `Bearer ${token}` }
        });
        this.logs = res.data.data;
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          localStorage.removeItem('adminToken');
          this.$router.push('/admin-login');
        } else {
          this.error = "Failed to load audit logs.";
        }
      } finally {
        this.loading = false;
      }
    },
    formatDate(dateString) {
      if (!dateString) return '';
      const d = new Date(dateString);
      return d.toLocaleDateString('en-KE', { month: 'short', day: 'numeric', year: 'numeric' }) + ' at ' + 
             d.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' });
    },
    formatAction(action) {
      // Turns 'CREATE_STOCK' into 'Create Stock'
      return action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
    },
    formatJson(val) {
      if (!val) return 'None';
      try {
        // Handle both stringified JSON and already parsed objects
        const parsed = typeof val === 'string' ? JSON.parse(val) : val;
        // Only show keys, not the whole massive nested object if it's too big
        const keys = Object.keys(parsed);
        const summary = {};
        keys.forEach(k => {
          // Truncate long strings for display
          summary[k] = typeof parsed[k] === 'string' && parsed[k].length > 30 
            ? parsed[k].substring(0, 30) + '...' 
            : parsed[k];
        });
        return JSON.stringify(summary, null, 2);
      } catch (e) {
        return val;
      }
    }
  }
};
</script>

<style scoped>
.admin-logs { width: 100%; max-width: 1000px; }

/* Header */
.page-header { 
  display: flex; 
  justify-content: space-between; 
  align-items: flex-end; 
  margin-bottom: 32px; 
  flex-wrap: wrap;
  gap: 16px;
}
.page-header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; letter-spacing: -0.5px; }
.page-header p { color: #64748b; margin: 0; font-size: 1rem; }

.search-input {
  padding: 12px 16px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  font-size: 0.95rem;
  outline: none;
  width: 300px;
  background: #fff;
  transition: border-color 0.2s;
}
.search-input:focus { border-color: #F97316; }

/* Timeline Layout */
.logs-container {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 32px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02);
}

.timeline {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.timeline-item {
  display: flex;
  gap: 20px;
  position: relative;
}

.timeline-marker {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 20px;
  flex-shrink: 0;
}

.dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #cbd5e1;
  margin-top: 6px;
  z-index: 2;
  border: 3px solid #fff;
  box-shadow: 0 0 0 1px #cbd5e1;
}
.dot.merchant { background: #3b82f6; box-shadow: 0 0 0 1px #3b82f6; }
.dot.customer { background: #10b981; box-shadow: 0 0 0 1px #10b981; }
.dot.admin { background: #ef4444; box-shadow: 0 0 0 1px #ef4444; }
.dot.system { background: #64748b; box-shadow: 0 0 0 1px #64748b; }

.line {
  width: 2px;
  background: #e2e8f0;
  flex: 1;
  margin-top: 4px;
  margin-bottom: -16px; /* Stretch to next item */
}
.timeline-item:last-child .line { display: none; }

/* Timeline Content */
.timeline-content {
  flex: 1;
  padding-bottom: 32px;
  min-width: 0; /* Prevents flex blowout */
}

.log-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
  flex-wrap: wrap;
  gap: 8px;
}

.log-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.role-badge {
  font-size: 0.7rem;
  font-weight: 800;
  padding: 4px 8px;
  border-radius: 6px;
  letter-spacing: 0.5px;
}
.role-badge.merchant { background: #e0f2fe; color: #0369a1; }
.role-badge.customer { background: #dcfce7; color: #15803d; }
.role-badge.admin { background: #fee2e2; color: #b91c1c; }
.role-badge.system { background: #f1f5f9; color: #475569; }

.action-text {
  font-size: 1.05rem;
  color: #1E293B;
  font-weight: 800;
}

.log-time {
  font-size: 0.85rem;
  color: #94a3b8;
  font-weight: 600;
}

/* Log Body */
.log-body {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 8px;
}

.entity-text {
  margin: 0 0 12px;
  font-size: 0.9rem;
  color: #475569;
}

/* Data Diff */
.data-diff {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.diff-box {
  flex: 1;
  min-width: 200px;
  background: #fff;
  border-radius: 8px;
  padding: 12px;
  border: 1px solid #e2e8f0;
}
.diff-box.old { border-left: 3px solid #ef4444; }
.diff-box.new { border-left: 3px solid #10b981; }

.diff-label {
  display: block;
  font-size: 0.7rem;
  font-weight: 800;
  color: #64748b;
  text-transform: uppercase;
  margin-bottom: 8px;
}

.json-data {
  margin: 0;
  font-family: monospace;
  font-size: 0.8rem;
  color: #1E293B;
  white-space: pre-wrap;
  word-break: break-all;
}

.log-meta {
  font-size: 0.8rem;
  color: #94a3b8;
  display: flex;
  gap: 16px;
}

/* States */
.empty-state { text-align: center; padding: 40px; color: #64748b; font-style: italic; }
.loading-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-box { background: #fee2e2; color: #991b1b; padding: 16px; border-radius: 12px; font-weight: 600; }

@media (max-width: 600px) {
  .search-input { width: 100%; }
  .log-header { flex-direction: column; align-items: flex-start; }
  .data-diff { flex-direction: column; }
}
</style>