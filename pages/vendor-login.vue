<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-brand">
        <nuxt-link to="/" class="logo">
          <div class="logo-mark"><div class="logo-icon">🏪</div></div>
          <span class="logo-text">Swift<span>Vendor</span></span>
        </nuxt-link>
        <h1>{{ isLoginMode ? 'Welcome back!' : 'Create an Account' }}</h1>
        <p>{{ isLoginMode ? 'Log in to your merchant account' : 'Register your shop to get started' }}</p>
      </div>

      <div v-if="error" class="auth-error">{{ error }}</div>

      <form @submit.prevent="handleSubmit" class="auth-form">
        <!-- Register Only Fields -->
        <template v-if="!isLoginMode">
          <div class="field">
            <label>Business Name</label>
            <input v-model="form.businessName" type="text" placeholder="e.g. Kilimani Gas" required />
          </div>
          <div class="field">
            <label>Owner Name</label>
            <input v-model="form.ownerName" type="text" placeholder="Jane Wanjiku" required />
          </div>
          <div class="field">
            <label>Phone Number</label>
            <input v-model="form.phone" type="tel" placeholder="0712345678" required />
          </div>
        </template>

        <!-- Always Required Fields -->
        <div class="field">
          <label>Email Address</label>
          <input v-model="form.email" type="email" placeholder="vendor@example.com" required />
        </div>
        <div class="field">
          <label>Password</label>
          <input v-model="form.password" type="password" placeholder="••••••••" required />
        </div>

        <button type="submit" class="btn btn-primary" :disabled="loading">
          {{ loading ? 'Processing...' : (isLoginMode ? 'Log In' : 'Register') }}
        </button>
      </form>

      <div class="auth-footer">
        <span @click="toggleMode" class="toggle-link">
          {{ isLoginMode ? "Don't have an account? Register" : "Already have an account? Log in" }}
        </span>
      </div>
    </div>
  </div>
</template>

<script>
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from "firebase/auth";

export default {
  layout: false,
  data() {
    return {
      isLoginMode: true,
      loading: false,
      error: null,
      form: {
        email: '',
        password: '',
        businessName: '',
        ownerName: '',
        phone: ''
      }
    }
  },
  methods: {
    toggleMode() {
      this.isLoginMode = !this.isLoginMode;
      this.error = null;
    },
    async handleSubmit() {
      this.isLoginMode ? this.loginUser() : this.registerUser();
    },
    async loginUser() {
      this.error = null;
      this.loading = true;
      try {
        const userCredential = await signInWithEmailAndPassword(
          this.$firebaseAuth, 
          this.form.email, 
          this.form.password
        );
        // Force a fresh token on login too
        const token = await userCredential.user.getIdToken(true);
        localStorage.setItem('vendorToken', token);
        this.$router.push('/vendor');
      } catch (err) {
        console.error(err);
        if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
          this.error = 'Invalid email or password.';
        } else {
          this.error = err.message || 'Login failed.';
        }
      } finally {
        this.loading = false;
      }
    },
    async registerUser() {
      this.error = null;
      this.loading = true;
      
      // 1. Clear any stale data before starting
      localStorage.clear();

      try {
        // 2. Firebase Registration
        const userCredential = await createUserWithEmailAndPassword(
          this.$firebaseAuth, 
          this.form.email, 
          this.form.password
        );
        
        // 3. FORCE a fresh token (the "true" is critical to fix the 401 error)
        const token = await userCredential.user.getIdToken(true);
        
        // 4. Save to MySQL Backend (Using the exact Android path)
        await this.$axios.post('auth/merchant/register', {
          business_name: this.form.businessName,
          owner_name: this.form.ownerName,
          owner_phone: this.form.phone
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        // 5. Save token and go to Shop Setup
        localStorage.setItem('vendorToken', token);
        this.$router.push('/vendor/setup-shop');

      } catch (err) {
        console.error(err);
        
        // Handle Firebase specific errors
        if (err.code === 'auth/email-already-in-use') {
          this.error = 'Email already in use. Try logging in.';
          this.isLoginMode = true;
        } 
        // Handle Backend API errors (like a 401 or 400 from Express)
        else if (err.response && err.response.data) {
          this.error = err.response.data.error || err.response.data.message || 'Backend registration failed.';
        } 
        // Handle network errors
        else {
          this.error = err.message || 'Registration failed.';
        }
      } finally {
        this.loading = false;
      }
    }
  }
}
</script>

<style scoped>
/* Standard Auth Styles */
.auth-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #f8fafc; padding: 20px; font-family: sans-serif; }
.auth-card { background: #fff; width: 100%; max-width: 420px; border-radius: 24px; padding: 40px; box-shadow: 0 20px 40px -10px rgba(30, 41, 59, 0.1); border: 1px solid #e2e8f0; }
.auth-brand { text-align: center; margin-bottom: 32px; }
.logo { display: inline-flex; align-items: center; gap: 10px; margin-bottom: 24px; text-decoration: none; }
.logo-mark { width: 38px; height: 38px; border-radius: 10px; background: #1E293B; color: #F97316; display: flex; align-items: center; justify-content: center; font-size: 22px; }
.logo-text { font-weight: 900; font-size: 18px; color: #1E293B; }
.logo-text span { color: #F97316; }
.auth-brand h1 { font-size: 1.6rem; font-weight: 900; color: #1E293B; margin: 0 0 8px; }
.auth-brand p { font-size: 0.9rem; color: #64748b; margin: 0; }
.auth-form { display: flex; flex-direction: column; gap: 16px; }
.field { display: flex; flex-direction: column; gap: 6px; }
.field label { font-size: 12px; font-weight: 700; color: #1E293B; text-transform: uppercase; }
.field input { padding: 14px; border: 1px solid #e2e8f0; border-radius: 10px; font-size: 15px; outline: none; }
.field input:focus { border-color: #F97316; }
.btn { padding: 14px; border-radius: 10px; font-weight: 700; font-size: 15px; cursor: pointer; border: none; }
.btn-primary { background: #F97316; color: #fff; }
.btn-primary:disabled { opacity: 0.7; }
.auth-error { background: #fee2e2; color: #991b1b; padding: 12px; border-radius: 8px; font-size: 13px; font-weight: 600; margin-bottom: 20px; border-left: 3px solid #ef4444; }
.auth-footer { margin-top: 24px; text-align: center; }
.toggle-link { color: #F97316; font-weight: 700; cursor: pointer; font-size: 14px; }
.toggle-link:hover { text-decoration: underline; }
</style>