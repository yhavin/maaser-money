<template>
  <div class="landing-page">
    <nav class="landing-nav">
      <div class="container">
        <div class="nav-content">
          <div class="logo-section" @click="goToLanding">
            <img src="/img/icons/logo-circle.png" alt="Ma’aser Money Logo" class="nav-logo">
            <span class="brand-name">Ma’aser Money</span>
          </div>
          <div class="nav-buttons grid">
            <button @click="goToGuide" class="nav-btn tertiary">Guide</button>
            <button @click="goToLogin" class="nav-btn secondary">Log in</button>
            <button @click="goToSignUp" class="nav-btn primary">Sign up</button>
          </div>
        </div>
      </div>
    </nav>

    <main class="guide">
      <div class="container">
        <h1>Ma’aser Money guide</h1>
        <div class="toc">
          <h2>Contents</h2>
          <ul>
            <li><a href="#create-an-account">Create an account</a></li>
            <li><a href="#layout">Layout</a></li>
          </ul>
        </div>

        <section id="create-an-account">
          <h2>Create an account</h2>
          <p>A Ma’aser Money account requires an email address, a password, and a choice of currency.</p>
          <h4>Currency</h4>
          <p>The currency you choose is the base currency in which transactions will be displayed. You are able to enter income, deductions, and donations in multiple currencies, and these will be automatically converted to your chosen base currency. This way, your ma’aser balance is always shown in one number.</p>
        </section>

        <section id="layout">
          <h2>Layout</h2>
          <p>Once you have logged in, you will be taken to the <b>Dashboard</b>, which is where everything in the app happens. By default, the Dashboard has two sections, <b>Balance</b> and <b>Transactions</b>. The Balance section shows you your ma’aser balance, and the Transactions section lets you explore all your income, deduction, and donation transactions. If you have any recurring transactions, you will see a third section called <b>Schedules</b>, which lists the recurring schedules you have set up.</p>
        </section>

        <section id="add-transactions">
          <h2>Add transactions</h2>
          <p>Use the plus button in the top right corner of the app to add a transaction. Choose either income, deduction, or donation.</p>
          <h4>Add income</h4>
          <p>Every income needs a description and an amount. If the income is in a different currency, tick the <b>Convert currency</b> checkbox and choose from the available currencies. (If your desired currency is not displayed, please send an email using the link at the bottom of this page.)</p>
          <p>Next, choose the percentage of this income that you want to add to your ma’aser balance. By default, this is 10%, but some people prefer to give higher amounts, such as chomesh (20%).</p>
          <h6>Recurring income</h6>
          <p>If you would like this income to be added on a recurring basis (e.g., your salary), tick the <b>Recurring</b> checkbox. Then enter a name for the recurring schedule and choose the frequency, either every day, every week, every two weeks, or every month. If you choose every week or every two weeks, you will need to select a day of the week. If you choose every month, you will need to select a day of the month.</p> 
        </section>

      </div>
    </main>

    <footer class="landing-footer">
      <div class="container">
        <div class="footer-content">
          <FooterActions />
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import FooterActions from '../components/FooterActions.vue'

const router = useRouter()

const goToLogin = () => {
  router.push('/login')
}

const goToSignUp = () => {
  router.push('/signup')
}

const goToLanding = () => {
  router.push('/')
}

const goToGuide = () => {
  window.scrollTo(0, 0)
}
</script>

<style scoped>
/* Force light mode, matching the landing page */
.landing-page {
  color-scheme: light;
  background-color: white !important;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.landing-page .landing-footer {
  background: #f8f9fa !important;
}

.landing-page .landing-footer * {
  color: #6c757d !important;
}

/* Navigation */
.landing-nav {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(0, 137, 123, 0.1);
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  padding: 0.75rem 0;
}

.nav-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  height: 100%;
  min-height: 50px;
}

.logo-section {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  cursor: pointer;
  /* If the brand name doesn't fit beside the logo, it wraps to a second
     row, which the fixed height and overflow hide */
  flex-wrap: wrap;
  align-content: flex-start;
  height: 40px;
  overflow: hidden;
  min-width: 0;
  flex: 0 1 auto;
}

.nav-logo {
  width: 40px;
  height: 40px;
}

.brand-name {
  font-size: 1.25rem;
  font-weight: 200;
  color: var(--primary);
  white-space: nowrap;
}

.nav-buttons {
  display: grid;
  grid-template-columns: auto auto auto;
  flex-shrink: 0;
  gap: 0.5rem;
  align-items: center;
  height: 70%;
}

.nav-btn {
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 0.375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 1rem;
  height: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
}

.nav-btn.tertiary {
  background: transparent;
  color: var(--primary);
  border: 1px solid transparent;
}

.nav-btn.tertiary:hover {
  text-decoration: underline;
}

.nav-btn.tertiary:focus:not(:focus-visible) {
  box-shadow: none;
  outline: none;
}

.nav-btn.secondary {
  background: transparent;
  color: var(--primary);
  border: 1px solid var(--primary);
}

.nav-btn.secondary:hover {
  background: var(--primary-focus);
}

.nav-btn.primary {
  background: var(--primary);
  color: white;
  border: 1px solid var(--primary);
}

.nav-btn.primary:hover {
  background: var(--primary-hover);
  transform: translateY(-1px);
}

/* Guide content */
.guide {
  flex: 1;
  margin-top: 94px;
  padding: 3rem 0;
  background: white;
}

.guide .container {
  max-width: 760px;
}

.guide h1 {
  font-size: 2.5rem;
  color: var(--primary);
  font-weight: 900;
  margin-bottom: 1.5rem;
}

/* Footer */
.landing-footer {
  background: #f8f9fa;
  padding: 2rem 0;
  border-top: 1px solid #e9ecef;
}

.footer-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

/* Responsive Design */
@media (max-width: 768px) {
  .guide {
    margin-top: 60px;
    padding: 2rem 0;
  }

  .guide h1 {
    font-size: 2.2rem;
  }

  .brand-name {
    font-size: 1.1rem;
    margin-top: 4px;
  }

  .landing-nav {
    padding: 0.5rem 0;
  }

  .nav-content {
    min-height: 44px;
  }

  .nav-buttons {
    gap: 0.5rem;
  }

  .nav-btn {
    padding: 0.4rem 0.8rem;
    font-size: 0.85rem;
  }

  .nav-btn.tertiary {
    padding-left: 0.4rem;
    padding-right: 0.4rem;
  }
}

/* All guide headings: same colour and compact spacing.
   (PicoCSS gives headings large top/bottom margins by default.) */
.guide h2,
.guide h3,
.guide h4,
.guide h5,
.guide h6 {
  color: #2c3e50;
  margin-top: 0;
  margin-bottom: 0.5rem;
  /* In styles.css, weight 200 is mapped to the Colfax Medium font file,
     so this gives every heading the same Medium weight */
  font-weight: 200;
}

/* A heading that follows text gets a little breathing room above it */
.guide :is(p, ul, ol, table) + :is(h2, h3, h4, h5, h6) {
  margin-top: 1.5rem;
}

.guide p,
.guide li {
  color: #6b7280;
  line-height: 1.6;
}

.toc {
  background: #f8f9fa;
  padding: 1.5rem 2rem;
  border-radius: 0.75rem;
  margin-bottom: 3rem;
}

.toc h2 {
  font-size: 1.1rem;
  margin-bottom: 0.75rem;
}

.toc ol,
.toc ul {
  margin: 0;
}

.toc a {
  color: var(--primary);
}

.guide section {
  margin-bottom: 3rem;
}

/* Keep sections linked from the contents clear of the fixed nav bar */
.guide [id] {
  scroll-margin-top: 130px;
}

@media (max-width: 768px) {
  .guide [id] {
    scroll-margin-top: 85px;
  }
}

</style>
