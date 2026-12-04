<template>
  <div class="landing">
    <!-- ============ NAVBAR ============ -->
    <header class="nav">
      <div class="nav-inner">
        <div class="logo">
          <div class="logo-mark">
            <div class="logo-icon">⚡</div>
          </div>
          <span class="logo-text">Swift<span>Gas</span></span>
        </div>

        <nav class="nav-links">
          <a href="#how">How it works</a>
          <a href="#sizes">Pricing</a>
          <a href="#merchants">For Vendors</a>
          <a href="#faq">FAQ</a>
        </nav>

        <div class="nav-cta">
          <a href="#portals" class="btn btn-primary">Get Started</a>
        </div>
      </div>
    </header>

    <!-- ============ HERO ============ -->
    <section class="hero">
      <div class="hero-glow"></div>
      <div class="hero-glow secondary"></div>
      
      <div class="hero-inner">
        <div class="hero-copy">
          <span class="badge">🔥 Kenya's #1 Cooking Gas Marketplace</span>
          <h1>Cooking gas,<br><span class="accent">delivered to your door.</span></h1>
          <p class="lead">
            Find open gas shops near you, order a refill or a complete cylinder,
            and pay only a small service fee. Your merchant delivers — fast, on
            a boda, straight to your home or business.
          </p>

          <div class="hero-actions">
            <a href="#portals" class="btn btn-primary btn-lg">
              🚀 Access your portal
            </a>
            <a href="#how" class="btn btn-ghost btn-lg">
              See how it works
            </a>
          </div>

          <div class="hero-stats">
            <div class="stat">
              <span class="stat-num">6 / 13 / 50</span>
              <span class="stat-label">kg cylinder sizes</span>
            </div>
            <div class="stat">
              <span class="stat-num">KES 20–50</span>
              <span class="stat-label">per-order service fee</span>
            </div>
            <div class="stat">
              <span class="stat-num">0%</span>
              <span class="stat-label">commission on gas</span>
            </div>
          </div>
        </div>

        <div class="hero-visual">
          <!-- Floating UI elements -->
          <div class="floating-badge badge-1">⚡ Fast Delivery</div>
          <div class="floating-badge badge-2">🔒 Secure M-Pesa</div>
          
          <div class="phone">
            <div class="phone-notch"></div>
            <div class="phone-screen">
              <div class="phone-header">
                <span>Nearby shops</span>
                <span class="phone-dot"></span>
              </div>
              <div class="shop-card" v-for="s in sampleShops" :key="s.name">
                <div class="shop-avatar">{{ s.initial }}</div>
                <div class="shop-info">
                  <strong>{{ s.name }}</strong>
                  <span>{{ s.distance }} · {{ s.size }}</span>
                </div>
                <div class="shop-price">{{ s.price }}</div>
              </div>
              <div class="phone-cta">Order refill</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ============ HOW IT WORKS ============ -->
    <section id="how" class="section">
      <div class="section-inner">
        <div class="section-head">
          <h2>How SwiftGas works</h2>
          <p>Three simple steps. No commission. Your merchant delivers.</p>
        </div>

        <div class="steps">
          <div class="step" v-for="(s, i) in steps" :key="i">
            <div class="step-num">{{ i + 1 }}</div>
            <h3>{{ s.title }}</h3>
            <p>{{ s.body }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ============ SIZES & FEES ============ -->
    <section id="sizes" class="section section-alt">
      <div class="section-inner">
        <div class="section-head">
          <h2>Cylinder sizes &amp; service fees</h2>
          <p>
            You pay the merchant for the gas directly. SwiftGas charges only a
            small tiered service fee per cylinder — no commission on the gas itself.
          </p>
        </div>

        <div class="fee-grid">
          <div class="fee-card" v-for="f in fees" :key="f.size">
            <div class="fee-size">{{ f.size }}</div>
            <div class="fee-price">{{ f.gas }}</div>
            <div class="fee-divider"></div>
            <div class="fee-service">
              <span>Service fee</span>
              <strong>{{ f.fee }}</strong>
            </div>
            <div class="fee-pct">{{ f.pct }} of order value</div>
            <div class="fee-user">{{ f.user }}</div>
          </div>
        </div>

        <p class="fee-note">
          Fees are per cylinder. Ordering two 6kg cylinders = KES 40 service fee.
          Service fee is paid in-app; gas and delivery are paid to the merchant on delivery.
        </p>
      </div>
    </section>

    <!-- ============ FOR MERCHANTS ============ -->
    <section id="merchants" class="section">
      <div class="merchant-wrap">
        <div class="merchant-copy">
          <span class="badge badge-amber">For gas merchants</span>
          <h2>Grow your gas shop. Go digital.</h2>
          <p>
            List your shop on SwiftGas, upload your stock, and receive orders from
            customers in your area. No per-order fees. No commission. Just a low
            monthly subscription to stay listed and visible.
          </p>

          <ul class="check-list">
            <li>✓ Create your shop &amp; add stock with images and prices</li>
            <li>✓ Open/close your shop daily in real time</li>
            <li>✓ Accept, process and track orders from multiple locations</li>
            <li>✓ You deliver — you keep 100% of the gas price and delivery fee</li>
            <li>✓ Flat subscription — no hidden transaction cuts</li>
          </ul>

          <nuxt-link to="/vendor-login" class="btn btn-primary btn-lg">
            Join as a merchant
          </nuxt-link>
        </div>

        <div class="merchant-visual">
          <div class="vendor-card">
            <div class="vendor-head">
              <span class="status-dot"></span>
              <strong>Shop is open</strong>
            </div>
            <div class="vendor-row">
              <span>13kg Refill</span>
              <span class="vendor-stock">24 in stock</span>
            </div>
            <div class="vendor-row">
              <span>6kg Refill</span>
              <span class="vendor-stock">18 in stock</span>
            </div>
            <div class="vendor-row">
              <span>50kg Commercial</span>
              <span class="vendor-stock">5 in stock</span>
            </div>
            <div class="vendor-order">
              <span>🔔 New order · 13kg refill</span>
              <span class="vendor-order-cta">Accept</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ============ CHOOSE YOUR PORTAL ============ -->
    <section id="portals" class="section section-cta">
      <div class="section-inner cta-inner">
        <h2>Choose how you want to use SwiftGas</h2>
        <p>Select your role below to register or log in to your portal.</p>
        
        <div class="app-choice-grid">
          <!-- Customer Portal Choice -->
          <nuxt-link to="/customer-login" class="choice-card">
            <div class="choice-icon">🛒</div>
            <h3>I am a Customer</h3>
            <p>Find nearby gas shops, order refills, and track your delivery.</p>
            <div class="btn btn-ghost choice-btn">
              Go to Customer Portal →
            </div>
          </nuxt-link>

          <!-- Vendor Portal Choice -->
          <nuxt-link to="/vendor-login" class="choice-card choice-card-vendor">
            <div class="choice-icon">🏪</div>
            <h3>I am a Vendor</h3>
            <p>List your shop, manage your stock, and receive orders from customers.</p>
            <div class="btn btn-primary choice-btn">
              Go to Vendor Portal →
            </div>
          </nuxt-link>
        </div>
      </div>
    </section>

    <!-- ============ FAQ ============ -->
    <section id="faq" class="section section-alt">
      <div class="section-inner">
        <div class="section-head">
          <h2>Frequently asked questions</h2>
        </div>

        <div class="faq">
          <details v-for="(q, i) in faqs" :key="i" class="faq-item">
            <summary>{{ q.q }}</summary>
            <p>{{ q.a }}</p>
          </details>
        </div>
      </div>
    </section>

    <!-- ============ FOOTER ============ -->
    <footer class="footer">
      <div class="footer-inner">
        <div class="footer-brand">
          <div class="logo">
            <div class="logo-mark">
              <div class="logo-icon">⚡</div>
            </div>
            <span class="logo-text">Swift<span>Gas</span></span>
          </div>
          <p>Kenya's cooking gas marketplace. Linking customers and merchants — no commission, no fleet, just fast refills.</p>
        </div>

        <div class="footer-col">
          <h4>Product</h4>
          <a href="#how">How it works</a>
          <a href="#sizes">Sizes &amp; fees</a>
          <nuxt-link to="/customer-login">Customer Login</nuxt-link>
        </div>

        <div class="footer-col">
          <h4>Merchants</h4>
          <nuxt-link to="/vendor-login">Vendor Login</nuxt-link>
          <nuxt-link to="/vendor-login">Vendor Registration</nuxt-link>
          <a href="#">Subscription plans</a>
        </div>

        <div class="footer-col">
          <h4>Legal</h4>
          <a href="#">Terms &amp; Conditions</a>
          <a href="#">Privacy Policy</a>
          <a href="#">Contact</a>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© {{ year }} SwiftGas. All rights reserved.</span>
        <span>Made in Kenya 🇰🇪</span>
      </div>
    </footer>
  </div>
</template>

<script>
export default {
  layout: false,
  data() {
    return {
      year: new Date().getFullYear(),
      sampleShops: [
        { initial: 'T', name: 'Total Energies — Kilimani', distance: '0.8 km', size: '13kg', price: 'KES 2,850' },
        { initial: 'A', name: 'Afrigas Depot — Yaya', distance: '1.2 km', size: '6kg', price: 'KES 1,250' },
        { initial: 'P', name: 'ProGas Kileleshwa', distance: '1.5 km', size: '50kg', price: 'KES 9,800' }
      ],
      steps: [
        { title: 'Find a nearby shop', body: 'Open SwiftGas and see open gas shops around you on a map. Filter by cylinder size and check prices and stock in real time.' },
        { title: 'Place your order', body: 'Buy a new cylinder or refill your existing one. Pay only the small tiered service fee in the app via M-Pesa.' },
        { title: 'Merchant delivers', body: 'Your merchant delivers on a boda or tuk-tuk. You pay the merchant directly for the gas and delivery when it arrives.' }
      ],
      fees: [
        { size: '6 kg', gas: '~KES 1,200', fee: 'KES 20', pct: '1.7%', user: 'Households, small families, budget buyers' },
        { size: '13 kg', gas: '~KES 2,800', fee: 'KES 30', pct: '1.1%', user: 'Standard household — most common size' },
        { size: '50 kg', gas: '~KES 10,000+', fee: 'KES 50', pct: '<0.5%', user: 'Restaurants, hotels, commercial kitchens' }
      ],
      faqs: [
        { q: 'Do I pay for the gas through the app?', a: 'No. You pay the merchant directly on delivery (cash or M-Pesa). SwiftGas only charges a small service fee in the app, so you never hand your gas money to a third party.' },
        { q: 'How much does SwiftGas charge?', a: 'A tiered service fee per cylinder: KES 20 for 6kg, KES 30 for 13kg, and KES 50 for 50kg. It is charged per cylinder, so two 6kg cylinders = KES 40.' },
        { q: 'Who delivers the gas?', a: 'The merchant delivers — usually on a boda or tuk-tuk, as is standard in Kenya. Delivery fees are set by the merchant and paid directly to them.' },
        { q: 'Is SwiftGas available for merchants?', a: 'Yes. Merchants use the Vendor Portal to create a shop, upload stock, and receive orders. They pay a low flat monthly subscription — no commission, no per-order fees.' },
        { q: 'Which cylinder sizes are supported?', a: '6kg, 13kg and 50kg — covering household and commercial needs across Kenya.' },
        { q: 'Where is SwiftGas available?', a: 'SwiftGas is designed for Kenyan urban users. Launching in Nairobi, with other towns to follow.' }
      ]
    }
  }
}
</script>

<style scoped>
/* =========================================
   BASE & UTILS
   ========================================= */
.landing {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color: #1E293B;
  background: #ffffff;
  overflow-x: hidden;
}
a { text-decoration: none; color: inherit; }
ul { list-style: none; padding: 0; margin: 0; }

.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  transition: transform 0.1s, background 0.15s, box-shadow 0.15s;
  border: none;
}
.btn-primary {
  background: #F97316;
  color: #fff;
  box-shadow: 0 8px 20px -8px rgba(249, 115, 22, 0.7);
}
.btn-primary:hover { background: #EA580C; transform: translateY(-1px); }
.btn-ghost {
  background: transparent;
  color: #1E293B;
  border: 1px solid #e2e8f0;
}
.btn-ghost:hover { background: #f8fafc; }
.btn-lg { padding: 14px 26px; font-size: 15px; }

.badge {
  display: inline-block;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  background: rgba(249, 115, 22, 0.12);
  color: #EA580C;
  margin-bottom: 18px;
}
.badge-amber {
  background: rgba(249, 115, 22, 0.15);
  color: #EA580C;
}

/* =========================================
   NAVBAR
   ========================================= */
.nav {
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(255,255,255,0.85);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid #f1f5f9;
}
.nav-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 16px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.logo { display: flex; align-items: center; gap: 10px; }
.logo-mark {
  width: 38px; height: 38px;
  border-radius: 10px;
  background: #1E293B;
  color: #F97316;
  display: flex; align-items: center; justify-content: center;
  font-size: 22px;
  position: relative;
  box-shadow: 0 6px 16px -6px rgba(30, 41, 59, 0.5);
}
.logo-icon { transform: rotate(15deg); }
.logo-text { font-weight: 900; font-size: 18px; letter-spacing: -0.5px; color: #1E293B; }
.logo-text span { color: #F97316; }
.nav-links { display: flex; gap: 32px; }
.nav-links a {
  font-size: 14px;
  font-weight: 600;
  color: #475569;
  transition: color 0.15s;
}
.nav-links a:hover { color: #F97316; }
@media (max-width: 860px) {
  .nav-links { display: none; }
}

/* =========================================
   HERO
   ========================================= */
.hero { position: relative; padding: 80px 24px 100px; overflow: hidden; }
.hero-glow { position: absolute; width: 800px; height: 800px; border-radius: 50%; background: radial-gradient(circle, rgba(249, 115, 22, 0.12), transparent 60%); top: -300px; right: -200px; pointer-events: none; }
.hero-glow.secondary { background: radial-gradient(circle, rgba(30, 41, 59, 0.05), transparent 60%); top: auto; bottom: -300px; left: -200px; right: auto; }

.hero-inner { max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 60px; align-items: center; position: relative; }
.hero-copy h1 { font-size: 3.5rem; line-height: 1.1; font-weight: 900; letter-spacing: -1.5px; margin: 0 0 24px; color: #1E293B; }
.hero-copy .accent { 
  color: #F97316; 
  background: linear-gradient(135deg, #F97316 0%, #EA580C 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
.lead { font-size: 1.15rem; color: #475569; line-height: 1.6; max-width: 520px; margin: 0 0 36px; }
.hero-actions { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 48px; }
.hero-stats { display: flex; gap: 40px; flex-wrap: wrap; }
.stat { display: flex; flex-direction: column; }
.stat-num { font-size: 1.6rem; font-weight: 900; color: #1E293B; }
.stat-label { font-size: 12px; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px; }

/* Phone Mockup */
.hero-visual { display: flex; justify-content: center; position: relative; }
.floating-badge { position: absolute; background: #fff; border: 1px solid #e2e8f0; padding: 8px 16px; border-radius: 999px; font-size: 0.85rem; font-weight: 800; color: #1E293B; box-shadow: 0 10px 20px -10px rgba(0,0,0,0.1); z-index: 10; }
.badge-1 { top: 40px; left: -20px; animation: float 3s ease-in-out infinite; }
.badge-2 { bottom: 80px; right: -20px; animation: float 3s ease-in-out infinite 1.5s; }
@keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }

.phone { width: 300px; height: 580px; background: #1E293B; border-radius: 44px; padding: 10px; box-shadow: 0 40px 80px -20px rgba(30, 41, 59, 0.4); position: relative; border: 4px solid #0F172A; }
.phone-notch { position: absolute; top: 18px; left: 50%; transform: translateX(-50%); width: 100px; height: 22px; background: #0F172A; border-radius: 12px; z-index: 2; }
.phone-screen { background: #f8fafc; height: 100%; border-radius: 34px; padding: 60px 16px 16px; overflow: hidden; }
.phone-header { display: flex; justify-content: space-between; align-items: center; font-weight: 800; font-size: 15px; margin-bottom: 20px; color: #1E293B; }
.phone-dot { width: 10px; height: 10px; border-radius: 50%; background: #F97316; box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.2); }
.shop-card { display: flex; align-items: center; gap: 12px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px; margin-bottom: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); }
.shop-avatar { width: 40px; height: 40px; border-radius: 12px; background: #1E293B; color: #F97316; display: flex; align-items: center; justify-content: center; font-weight: 900; flex-shrink: 0; }
.shop-info { display: flex; flex-direction: column; flex: 1; min-width: 0; }
.shop-info strong { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #1E293B; }
.shop-info span { font-size: 11px; color: #64748b; margin-top: 2px; }
.shop-price { font-size: 13px; font-weight: 900; color: #F97316; }
.phone-cta { margin-top: 24px; text-align: center; padding: 14px; background: #F97316; color: #fff; border-radius: 12px; font-weight: 800; font-size: 14px; box-shadow: 0 8px 16px -8px rgba(249, 115, 22, 0.5); }

@media (max-width: 960px) {
  .hero-inner { grid-template-columns: 1fr; gap: 60px; text-align: center; }
  .hero-copy h1 { font-size: 2.8rem; }
  .lead { margin-left: auto; margin-right: auto; }
  .hero-actions, .hero-stats { justify-content: center; }
  .floating-badge { display: none; }
}

/* =========================================
   SECTIONS
   ========================================= */
.section { padding: 100px 24px; }
.section-alt { background: #f8fafc; }
.section-inner { max-width: 1100px; margin: 0 auto; }
.section-head { text-align: center; max-width: 640px; margin: 0 auto 64px; }
.section-head h2 { font-size: 2.4rem; font-weight: 900; letter-spacing: -1px; margin: 0 0 16px; color: #1E293B; }
.section-head p { font-size: 1.1rem; color: #475569; margin: 0; line-height: 1.6; }

/* Steps */
.steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
.step { background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 40px 32px; transition: transform 0.2s, box-shadow 0.2s; }
.step:hover { transform: translateY(-6px); box-shadow: 0 20px 40px -20px rgba(30, 41, 59, 0.15); border-color: #F97316; }
.step-num { width: 48px; height: 48px; border-radius: 14px; background: rgba(249, 115, 22, 0.1); color: #F97316; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 20px; margin-bottom: 24px; }
.step h3 { font-size: 1.25rem; font-weight: 800; margin: 0 0 12px; color: #1E293B; }
.step p { font-size: 0.95rem; color: #475569; line-height: 1.6; margin: 0; }
@media (max-width: 860px) { .steps { grid-template-columns: 1fr; } }

/* Fees */
.fee-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-bottom: 40px; }
.fee-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 32px 24px; text-align: center; transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s; }
.fee-card:hover { transform: translateY(-6px); border-color: #F97316; box-shadow: 0 20px 40px -20px rgba(249, 115, 22, 0.2); }
.fee-size { font-size: 1.8rem; font-weight: 900; color: #F97316; margin-bottom: 8px; }
.fee-price { font-size: 0.95rem; color: #64748b; font-weight: 600; }
.fee-divider { height: 1px; background: #e2e8f0; margin: 24px 0; }
.fee-service { display: flex; justify-content: space-between; align-items: center; font-size: 1rem; margin-bottom: 8px; }
.fee-service strong { font-size: 1.4rem; color: #1E293B; font-weight: 900; }
.fee-pct { font-size: 0.85rem; color: #64748b; margin-bottom: 16px; }
.fee-user { font-size: 0.85rem; color: #475569; line-height: 1.5; }
.fee-note { text-align: center; font-size: 0.95rem; color: #64748b; max-width: 680px; margin: 0 auto; line-height: 1.6; }
@media (max-width: 860px) { .fee-grid { grid-template-columns: 1fr; } }

/* Merchants */
.merchant-wrap { max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 80px; align-items: center; }
.merchant-copy h2 { font-size: 2.4rem; font-weight: 900; letter-spacing: -1px; margin: 0 0 20px; color: #1E293B; }
.merchant-copy p { font-size: 1.1rem; color: #475569; line-height: 1.7; margin: 0 0 32px; }
.check-list { margin-bottom: 40px; }
.check-list li { padding: 10px 0; color: #334155; font-size: 1rem; line-height: 1.5; display: flex; gap: 10px; }
.check-list li::before { content: '✓'; color: #F97316; font-weight: 900; }
.merchant-visual { display: flex; justify-content: center; }
.vendor-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 32px; width: 340px; box-shadow: 0 40px 80px -40px rgba(30, 41, 59, 0.2); }
.vendor-head { display: flex; align-items: center; gap: 10px; margin-bottom: 24px; font-size: 15px; color: #1E293B; }
.status-dot { width: 12px; height: 12px; border-radius: 50%; background: #10B981; box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.15); }
.vendor-row { display: flex; justify-content: space-between; padding: 14px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #1E293B; font-weight: 500; }
.vendor-stock { color: #F97316; font-weight: 700; }
.vendor-order { display: flex; justify-content: space-between; align-items: center; margin-top: 24px; padding: 16px; background: rgba(249, 115, 22, 0.08); border-radius: 12px; font-size: 13px; font-weight: 700; color: #EA580C; }
.vendor-order-cta { background: #F97316; color: #fff; padding: 8px 14px; border-radius: 8px; font-size: 12px; font-weight: 800; cursor: pointer; }
@media (max-width: 860px) { .merchant-wrap { grid-template-columns: 1fr; gap: 60px; } }

/* CTA / Portals */
.section-cta { background: #1E293B; color: #fff; padding: 100px 24px; }
.cta-inner { text-align: center; max-width: 900px; margin: 0 auto; }
.section-cta h2 { font-size: 2.6rem; font-weight: 900; letter-spacing: -1px; margin: 0 0 16px; color: #fff; }
.section-cta p { font-size: 1.1rem; color: #cbd5e1; margin: 0 0 56px; }
.app-choice-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
.choice-card { background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 24px; padding: 48px 40px; text-align: left; transition: all 0.3s ease; position: relative; overflow: hidden; display: flex; flex-direction: column; }
.choice-card:hover { background: rgba(255, 255, 255, 0.06); border-color: rgba(255, 255, 255, 0.2); transform: translateY(-4px); }
.choice-card-vendor { background: rgba(249, 115, 22, 0.1); border-color: rgba(249, 115, 22, 0.3); }
.choice-card-vendor:hover { background: rgba(249, 115, 22, 0.15); border-color: #F97316; }
.choice-icon { font-size: 3rem; margin-bottom: 24px; }
.choice-card h3 { font-size: 1.8rem; font-weight: 900; margin: 0 0 16px; color: #fff; }
.choice-card p { font-size: 1rem; color: #cbd5e1; line-height: 1.6; margin: 0 0 40px; flex: 1; }
.choice-btn { width: 100%; justify-content: center; padding: 16px; margin-top: auto; border-radius: 12px; }
.choice-card-vendor .choice-btn { background: #F97316; color: #fff; border: none; }
.choice-card-vendor .choice-btn:hover { background: #EA580C; }
@media (max-width: 768px) { .app-choice-grid { grid-template-columns: 1fr; } .choice-card { padding: 32px 24px; } }

/* FAQ */
.faq { max-width: 720px; margin: 0 auto; }
.faq-item { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 0 24px; margin-bottom: 16px; transition: border-color 0.2s, box-shadow 0.2s; }
.faq-item:hover { border-color: #cbd5e1; }
.faq-item[open] { border-color: #F97316; box-shadow: 0 4px 12px rgba(249, 115, 22, 0.05); }
.faq-item summary { padding: 20px 0; font-weight: 800; font-size: 1.05rem; cursor: pointer; list-style: none; display: flex; justify-content: space-between; align-items: center; color: #1E293B; }
.faq-item summary::-webkit-details-marker { display: none; }
.faq-item summary::after { content: "+"; font-size: 1.5rem; color: #F97316; font-weight: 400; transition: transform 0.2s; }
.faq-item[open] summary::after { transform: rotate(45deg); }
.faq-item p { margin: 0 0 24px; color: #475569; font-size: 0.95rem; line-height: 1.6; }

/* Footer */
.footer { background: #1E293B; color: #cbd5e1; padding: 80px 24px 32px; }
.footer-inner { max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 48px; padding-bottom: 48px; border-bottom: 1px solid #334155; }
.footer-brand p { font-size: 0.95rem; color: #94a3b8; line-height: 1.6; margin: 20px 0 0; max-width: 320px; }
.footer-col h4 { font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.8px; color: #64748b; margin: 0 0 20px; }
.footer-col a { display: block; font-size: 0.95rem; color: #cbd5e1; padding: 8px 0; transition: color 0.15s; }
.footer-col a:hover { color: #F97316; }
.footer-bottom { max-width: 1100px; margin: 0 auto; padding-top: 32px; display: flex; justify-content: space-between; font-size: 0.85rem; color: #64748b; flex-wrap: wrap; gap: 16px; }
@media (max-width: 860px) { .footer-inner { grid-template-columns: 1fr 1fr; gap: 32px; } .footer-brand { grid-column: 1 / -1; } }
</style>