<template>
  <div class="auth-page">
    <div class="auth-card">
      <!-- Brand -->
      <div class="auth-brand">
        <nuxt-link to="/" class="logo">
          <div class="logo-mark"><div class="logo-icon">🛡️</div></div>
          <span class="logo-text">Swift<span>Admin</span></span>
        </nuxt-link>
        <h1>Admin Portal</h1>
        <p>Authorized personnel only.</p>
      </div>

      <div v-if="error" class="auth-error">{{ error }}</div>

      <form @submit.prevent="handleSubmit" class="auth-form">
        <!-- Email -->
        <div class="field">
          <label>Email Address</label>
          <input v-model="form.email" type="email" placeholder="admin@swiftgas.com" required />
        </div>

        <!-- Password -->
        <div class="field">
          <label>Password</label>
          <input v-model="form.password" type="password" placeholder="••••••••" required />
        </div>

        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? 'Authenticating...' : 'Log in to Dashboard' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script>
import { signInWithEmailAndPassword } from "firebase/auth";

export default {
  layout: false, // Full page auth screen
  data() {
    return {
      loading: false,
      error: null,
      form: {
        email: '',
        password: ''
      }
    }
  },
  mounted() {
    // If they already have a token, send them to the dashboard
    if (localStorage.getItem('adminToken')) {
      this.$router.push('/admin');
    }
  },
  methods: {
    async handleSubmit() {
      this.error = null;
      this.loading = true;
      
      try {
        // 1. Authenticate using this.$firebaseAuth (Matches your customer login)
        const userCredential = await signInWithEmailAndPassword(
          this.$firebaseAuth, 
          this.form.email, 
          this.form.password
        );
        
        // 2. Get the token
        const token = await userCredential.user.getIdToken(true);
        
        // 3. Verify admin status with backend
        await this.$axios.get('admin/stats', {
          headers: { Authorization: `Bearer ${token}` }
        });

        // 4. If successful, save token and redirect
        localStorage.setItem('adminToken', token);
        this.$router.push('/admin');
        
      } catch (err) {
        console.error(err);
        
        if (err.response?.status === 403) {
          this.error = "Access denied. You do not have admin privileges.";
        } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
          this.error = 'Invalid email or password.';
        } else {
          this.error = err.response?.data?.error || err.message || 'Login failed.';
        }
        
        // Sign out if backend rejected them
        if (this.$firebaseAuth.currentUser) {
          await this.$firebaseAuth.signOut();
        }
      } finally {
        this.loading = false;
      }
    }
  }
}
</script>

<style scoped>
.auth-page { 
  min-height: 100vh; 
  display: flex; 
  align-items: center; 
  justify-content: center; 
  background: #1E293B; 
  padding: 20px; 
  font-family: 'Lato', sans-serif; 
}

.auth-card { 
  background: transparent; 
  width: 100%; 
  max-width: 420px; 
  padding: 20px; 
  text-align: center;
}

.auth-brand { margin-bottom: 32px; }
.logo { display: inline-flex; align-items: center; gap: 10px; margin-bottom: 24px; text-decoration: none; }
.logo-mark { width: 40px; height: 40px; border-radius: 12px; background: #F97316; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 24px; }
.logo-text { font-weight: 900; font-size: 20px; color: #fff; letter-spacing: -0.5px; }
.logo-text span { color: #F97316; }

.auth-brand h1 { font-size: 1.8rem; font-weight: 900; color: #fff; margin: 0 0 8px; }
.auth-brand p { font-size: 0.95rem; color: #94a3b8; margin: 0; }

.auth-form { display: flex; flex-direction: column; gap: 16px; text-align: left; }
.field { display: flex; flex-direction: column; gap: 6px; }
.field label { font-size: 12px; font-weight: 700; color: #f8fafc; text-transform: uppercase; letter-spacing: 0.5px; }

.field input { 
  padding: 14px; 
  border: 2px solid #475569; 
  border-radius: 10px; 
  font-size: 15px; 
  outline: none; 
  background: #fff; 
  color: #1E293B; 
  transition: border-color 0.2s;
}
.field input:focus { border-color: #F97316; }

.btn-primary { 
  margin-top: 8px;
  padding: 16px; 
  background: #F97316; 
  color: #fff; 
  border: none; 
  border-radius: 12px; 
  font-weight: 800; 
  font-size: 16px; 
  cursor: pointer; 
  transition: background 0.2s; 
}
.btn-primary:hover:not(:disabled) { background: #EA580C; }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }

.auth-error { 
  background: rgba(239, 68, 68, 0.1); 
  color: #fca5a5; 
  padding: 12px; 
  border-radius: 8px; 
  font-size: 14px; 
  font-weight: 600; 
  margin-bottom: 20px; 
  border-left: 3px solid #ef4444; 
  text-align: left;
}
</style>