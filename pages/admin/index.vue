<template>
  <div class="admin-overview">
    <div class="page-header">
      <div>
        <h1>Platform Overview</h1>
        <p>Welcome back, Administrator. Here is the current status of SwiftGas.</p>
      </div>
      <div class="header-date">
        📅 {{ currentDate }}
      </div>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading platform metrics...</p>
    </div>

    <div v-else-if="error" class="error-box">
      ⚠️ {{ error }}
    </div>

    <template v-else>
      <!-- Main Stats Grid -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon orange">💰</div>
          <div class="stat-info">
            <span class="stat-label">Total Revenue</span>
            <span class="stat-value">KES {{ formatNumber(revenue?.total?.amount) }}</span>
            <span class="trend up">↑ 12% this month</span>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon blue">🏪</div>
          <div class="stat-info">
            <span class="stat-label">Active Merchants</span>
            <span class="stat-value">{{ formatNumber(stats.total_merchants) }}</span>
            <span class="trend up">↑ 5 new this week</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon purple">📦</div>
          <div class="stat-info">
            <span class="stat-label">Total Orders</span>
            <span class="stat-value">{{ formatNumber(stats.total_orders) }}</span>
            <span class="trend flat">— Steady</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon green">👥</div>
          <div class="stat-info">
            <span class="stat-label">Total Customers</span>
            <span class="stat-value">{{ formatNumber(stats.total_customers) }}</span>
            <span class="trend up">↑ 24% this month</span>
          </div>
        </div>
      </div>

      <!-- Charts & Revenue Split -->
      <div class="dashboard-charts">
        
        <!-- Revenue Chart -->
        <div class="panel chart-panel">
          <div class="panel-header-flex">
            <h2 class="panel-title">Revenue Trend (Last 7 Days)</h2>
          </div>
          <div class="chart-wrapper">
            <canvas id="revenueChart"></canvas>
          </div>
        </div>

        <!-- Revenue Breakdown -->
        <div class="panel revenue-panel">
          <h2 class="panel-title">Revenue Breakdown</h2>
          
          <div class="revenue-cards">
            <div class="rev-card">
              <div class="rev-icon">🛵</div>
              <div class="rev-details">
                <span class="rev-label">Service Fees</span>
                <span class="rev-amount">KES {{ formatNumber(revenue?.service_fees?.amount) }}</span>
              </div>
              <span class="rev-count">{{ revenue?.service_fees?.transactions || 0 }} txns</span>
            </div>
            
            <div class="rev-card">
              <div class="rev-icon">📅</div>
              <div class="rev-details">
                <span class="rev-label">Subscriptions</span>
                <span class="rev-amount">KES {{ formatNumber(revenue?.subscriptions?.amount) }}</span>
              </div>
              <span class="rev-count">{{ revenue?.subscriptions?.transactions || 0 }} payments</span>
            </div>
          </div>
        </div>

      </div>

      <!-- Recent Audit Logs -->
      <div class="panel logs-panel full-width">
        <div class="panel-header-flex">
          <h2 class="panel-title">Recent Platform Activity</h2>
          <NuxtLink to="/admin/logs" class="view-all">View All Logs →</NuxtLink>
        </div>
        
        <div v-if="recentLogs.length === 0" class="empty-state">
          No recent activity found.
        </div>
        
        <div v-else class="log-list">
          <div v-for="log in recentLogs" :key="log.id" class="log-item">
            <div class="log-icon" :class="log.actor_role">
              {{ getIconForAction(log.action) }}
            </div>
            <div class="log-content">
              <p class="log-text">
                <strong>{{ log.actor_role }}</strong> performed <strong>{{ formatAction(log.action) }}</strong> 
                on {{ log.entity_type }}
              </p>
              <span class="log-time">{{ formatDate(log.created_at) }}</span>
            </div>
          </div>
        </div>
      </div>

    </template>
  </div>
</template>

<script>
// 👇 Changed to standard Chart.js import for v2
import Chart from 'chart.js';

export default {
  layout: 'admin',
  data() {
    return {
      loading: true,
      error: null,
      stats: {},
      revenue: null,
      recentLogs: [],
      chartInstance: null
    };
  },
  computed: {
    currentDate() {
      return new Date().toLocaleDateString('en-KE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }
  },
  async mounted() {
    await this.loadDashboardData();
  },
  beforeDestroy() {
    if (this.chartInstance) {
      this.chartInstance.destroy();
    }
  },
  methods: {
    async loadDashboardData() {
      this.loading = true;
      this.error = null;
      try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
          this.$router.push('/admin-login');
          return;
        }
        const headers = { Authorization: `Bearer ${token}` };

        const [statsRes, revRes, logsRes] = await Promise.all([
          this.$axios.get('admin/stats', { headers }),
          this.$axios.get('admin/revenue', { headers }),
          this.$axios.get('admin/audit-logs?limit=10', { headers })
        ]);

        this.stats = statsRes.data;
        this.revenue = revRes.data;
        this.recentLogs = (logsRes.data.data || []).slice(0, 5);

        // Render the chart after data is loaded and DOM is updated
        this.$nextTick(() => {
          this.renderChart();
        });

      } catch (err) {
        console.error('Failed to load dashboard:', err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          localStorage.removeItem('adminToken');
          this.$router.push('/admin-login');
        } else {
          this.error = "Failed to load platform data. Please try again.";
        }
      } finally {
        this.loading = false;
      }
    },
    renderChart() {
      const canvas = document.getElementById('revenueChart');
      if (!canvas) return;

      let labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      let dataPoints = [0, 0, 0, 0, 0, 0, 0];

      if (this.revenue?.daily_trend && this.revenue.daily_trend.length > 0) {
        labels = this.revenue.daily_trend.map(d => new Date(d.date).toLocaleDateString('en-KE', { weekday: 'short' }));
        dataPoints = this.revenue.daily_trend.map(d => d.amount);
      } else {
        // Fallback Mock Data if no payments yet
        dataPoints = [1500, 2300, 1800, 3200, 2900, 4100, 3800];
      }

      // 👇 Chart.js v2 Syntax
      this.chartInstance = new Chart(canvas, {
        type: 'line',
        data: {
          labels: labels,
          datasets: [{
            label: 'Daily Revenue (KES)',
            data: dataPoints,
            borderColor: '#F97316',
            backgroundColor: 'rgba(249, 115, 22, 0.1)',
            borderWidth: 3,
            pointBackgroundColor: '#fff',
            pointBorderColor: '#F97316',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.4, 
            fill: true
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          legend: {
            display: false
          },
          scales: {
            yAxes: [{
              ticks: { beginAtZero: true, fontColor: '#64748b' },
              gridLines: { color: '#f1f5f9', zeroLineColor: '#f1f5f9' }
            }],
            xAxes: [{
              ticks: { fontColor: '#64748b' },
              gridLines: { display: false }
            }]
          }
        }
      });
    },
    formatNumber(val) {
      return Number(val || 0).toLocaleString('en-KE');
    },
    formatDate(dateString) {
      if (!dateString) return '';
      const d = new Date(dateString);
      return d.toLocaleDateString('en-KE', { month: 'short', day: 'numeric' }) + ' at ' + 
             d.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' });
    },
    formatAction(action) {
      return action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
    },
    getIconForAction(action) {
      if (action.includes('ORDER')) return '📦';
      if (action.includes('STOCK')) return '🛢️';
      if (action.includes('SUBSCRIBE') || action.includes('PAYMENT')) return '💳';
      if (action.includes('SUSPEND')) return '🚫';
      if (action.includes('CREATE')) return '✨';
      return '📝';
    }
  }
};
</script>

<style scoped>
.admin-overview { width: 100%; }

/* Header */
.page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 32px; flex-wrap: wrap; gap: 16px; }
.page-header h1 { font-size: 2rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; letter-spacing: -0.5px; }
.page-header p { color: #64748b; margin: 0; font-size: 1rem; }
.header-date { background: #fff; padding: 10px 16px; border-radius: 10px; border: 1px solid #e2e8f0; font-weight: 700; color: #475569; font-size: 0.9rem; }

/* Stats Grid */
.stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; margin-bottom: 24px; }
.stat-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; display: flex; align-items: flex-start; gap: 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02); transition: transform 0.2s; }
.stat-card:hover { transform: translateY(-2px); box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05); }

.stat-icon { width: 56px; height: 56px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.6rem; flex-shrink: 0; }
.stat-icon.orange { background: #fff7ed; }
.stat-icon.blue { background: #eff6ff; }
.stat-icon.purple { background: #faf5ff; }
.stat-icon.green { background: #f0fdf4; }

.stat-info { display: flex; flex-direction: column; gap: 4px; }
.stat-label { font-size: 0.85rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
.stat-value { font-size: 1.6rem; font-weight: 900; color: #1E293B; line-height: 1.2; }
.trend { font-size: 0.8rem; font-weight: 700; margin-top: 4px; }
.trend.up { color: #10b981; }
.trend.flat { color: #94a3b8; }

/* Charts Layout */
.dashboard-charts { display: grid; grid-template-columns: 2fr 1fr; gap: 24px; margin-bottom: 24px; }
@media (max-width: 1024px) { .dashboard-charts { grid-template-columns: 1fr; } }

.panel { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02); }
.panel-title { font-size: 1.2rem; font-weight: 800; color: #1E293B; margin: 0 0 20px; }
.panel-header-flex { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.panel-header-flex .panel-title { margin: 0; }

/* Chart */
.chart-panel { display: flex; flex-direction: column; }
.chart-wrapper { flex: 1; position: relative; min-height: 250px; width: 100%; }

/* Revenue Cards */
.revenue-cards { display: flex; flex-direction: column; gap: 16px; }
.rev-card { background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px 20px; border-radius: 12px; display: flex; align-items: center; gap: 16px; }
.rev-icon { font-size: 1.8rem; }
.rev-details { display: flex; flex-direction: column; gap: 2px; flex: 1; }
.rev-label { font-size: 0.85rem; font-weight: 700; color: #64748b; text-transform: uppercase; }
.rev-amount { font-size: 1.4rem; font-weight: 900; color: #1E293B; }
.rev-count { font-size: 0.8rem; font-weight: 700; color: #F97316; background: #fff7ed; padding: 4px 10px; border-radius: 8px; }

/* Logs List */
.logs-panel.full-width { width: 100%; }
.log-list { display: flex; flex-direction: column; gap: 12px; }
.log-item { display: flex; gap: 16px; align-items: center; padding: 12px; border-radius: 12px; transition: background 0.2s; }
.log-item:hover { background: #f8fafc; }

.log-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; flex-shrink: 0; }
.log-icon.merchant { background: #eff6ff; }
.log-icon.customer { background: #f0fdf4; }
.log-icon.admin { background: #fef2f2; }
.log-icon.system { background: #f8fafc; }

.log-content { display: flex; flex-direction: column; gap: 2px; }
.log-text { margin: 0; font-size: 0.95rem; color: #475569; line-height: 1.4; }
.log-text strong { color: #1E293B; font-weight: 800; }
.log-time { font-size: 0.8rem; color: #94a3b8; font-weight: 600; }

.view-all { color: #F97316; font-weight: 700; font-size: 0.9rem; text-decoration: none; }
.view-all:hover { text-decoration: underline; }

/* States */
.loading-state { text-align: center; padding: 60px 20px; color: #64748b; }
.spinner { width: 40px; height: 40px; border: 4px solid #e2e8f0; border-top-color: #F97316; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
.error-box { background: #fee2e2; color: #991b1b; padding: 16px; border-radius: 12px; font-weight: 600; }
.empty-state { text-align: center; color: #94a3b8; padding: 20px; font-style: italic; }
</style>