<template>
  <div class="auth-page">
    <div class="auth-card">
      <!-- Brand -->
      <div class="auth-brand">
        <nuxt-link to="/" class="logo">
          <div class="logo-mark"><div class="logo-icon">⚡</div></div>
          <span class="logo-text">Swift<span>Gas</span></span>
        </nuxt-link>
        <h1>{{ isLoginMode ? 'Welcome back!..' : 'Create an Account' }}</h1>
        <p>{{ isLoginMode ? 'Log in to start ordering gas.' : 'Register to start ordering gas.' }}</p>
      </div>

      <div v-if="error" class="auth-error">{{ error }}</div>

      <form @submit.prevent="handleSubmit" class="auth-form">
        <!-- Email -->
        <div class="field">
          <label>Email Address</label>
          <input v-model="form.email" type="email" placeholder="customer@example.com" required />
        </div>

        <!-- Full Name (Register Only) -->
        <div class="field" v-if="!isLoginMode">
          <label>Full Name</label>
          <input v-model="form.fullName" type="text" placeholder="Jane Wanjiku" required />
        </div>

        <!-- Phone Number (Register Only) -->
        <div class="field" v-if="!isLoginMode">
          <label>Phone Number (e.g. 0712345678)</label>
          <input v-model="form.phone" type="tel" placeholder="0712345678" required />
        </div>

        <!-- Password -->
        <div class="field">
          <label>Password</label>
          <input v-model="form.password" type="password" placeholder="••••••••" required />
        </div>

        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? 'Please wait...' : (isLoginMode ? 'Log in' : 'Register') }}
        </button>
      </form>

      <div class="auth-footer">
        <span @click="toggleMode" class="toggle-link">
          {{ isLoginMode ? "Don't have an account? Register here." : "Already have an account? Log in here." }}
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
  layout: false, // Full page auth screen
  data() {
    return {
      isLoginMode: true,
      loading: false,
      error: null,
      form: {
        email: '',
        password: '',
        fullName: '',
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
        const token = await userCredential.user.getIdToken(true);
        
        localStorage.setItem('customerToken', token);
        this.$router.push('/customer');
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
      
      try {
        // 1. Create Firebase User
        const userCredential = await createUserWithEmailAndPassword(
          this.$firebaseAuth, 
          this.form.email, 
          this.form.password
        );
        const token = await userCredential.user.getIdToken(true);
        
        // 2. Register in MySQL Backend (Matches Android payload)
        await this.$axios.post('customer/register', {
          full_name: this.form.fullName,
          phone_number: this.form.phone
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        // 3. Save token and redirect
        localStorage.setItem('customerToken', token);
        this.$router.push('/customer');

      } catch (err) {
        console.error(err);
        // If the user already exists in MySQL, still allow them to enter
        if (err.response?.status === 409 || err.response?.data?.error?.includes('Already registered')) {
          const token = await this.$firebaseAuth.currentUser.getIdToken(true);
          localStorage.setItem('customerToken', token);
          this.$router.push('/customer');
        } else if (err.code === 'auth/email-already-in-use') {
          this.error = 'Email already in use. Try logging in.';
          this.isLoginMode = true;
        } else {
          this.error = err.response?.data?.error || err.message || 'Registration failed.';
        }
      } finally {
        this.loading = false;
      }
    }
  }
}
</script>

<style scoped>
/* Dark Theme Auth Page matching Android layout */
.auth-page { 
  min-height: 100vh; 
  display: flex; 
  align-items: center; 
  justify-content: center; 
  background: #1E293B; /* Dark background matching Android colorBlack */
  padding: 20px; 
  font-family: 'Lato', sans-serif; 
}

.auth-card { 
  background: transparent; /* No card background, transparent to show dark bg */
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

.auth-footer { margin-top: 32px; text-align: center; }
.toggle-link { color: #F97316; font-weight: 700; cursor: pointer; font-size: 14px; }
.toggle-link:hover { text-decoration: underline; }
</style>