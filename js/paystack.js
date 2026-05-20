/* ═══════════════════════════════════════════
   GUROEMPIRE — Paystack Payment System
   ═══════════════════════════════════════════
   SETUP: Replace YOUR_PAYSTACK_PUBLIC_KEY below
   Get your key at: dashboard.paystack.com → Settings → API Keys
   ═══════════════════════════════════════════ */

var GE = window.GE || {};

// ── CONFIG ────────────────────────────────
// IMPORTANT: Replace with your real Paystack public key
GE.PAYSTACK_KEY = 'pk_live_ab62a8575d99f253ff491dff2a75bbb9efc8bcbe';

// Amounts in kobo (NGN * 100)
// $9 USD ≈ NGN 14,900 → 1,490,000 kobo
// $79 USD ≈ NGN 129,000 → 12,900,000 kobo
// Adjust these rates to match current USD/NGN exchange rate
GE.PLANS = {
  monthly: { amount: 1490000, label: 'GuroEmpire Pro Monthly', days: 30 },
  yearly:  { amount: 12900000, label: 'GuroEmpire Pro Yearly',  days: 365 }
};

GE._selectedPlan = 'monthly';

// ── SELECT PLAN ───────────────────────────
GE.selectPlan = function(plan) {
  GE._selectedPlan = plan;

  // Update plan button styles
  var mBtn = document.getElementById('planMonthly');
  var yBtn = document.getElementById('planYearly');
  if (mBtn) mBtn.className = 'plan-btn' + (plan === 'monthly' ? ' selected' : '');
  if (yBtn) yBtn.className = 'plan-btn' + (plan === 'yearly'  ? ' selected' : '');

  // Update main pay button text
  var payBtn = document.getElementById('upgradeBtn');
  if (payBtn) {
    payBtn.textContent = plan === 'monthly'
      ? 'Pay $9/month with Paystack →'
      : 'Pay $79/year with Paystack →';
  }

  // Update landing page pricing toggle
  var priceDisplay = document.getElementById('priceDisplay');
  if (priceDisplay) priceDisplay.textContent = plan === 'yearly' ? '$79' : '$9';
  var pricePeriod = document.getElementById('pricePeriod');
  if (pricePeriod) pricePeriod.textContent = plan === 'yearly' ? '/ year' : '/ month';
  var priceSave = document.getElementById('priceSaveBadge');
  if (priceSave) priceSave.style.display = plan === 'yearly' ? 'inline-block' : 'none';
};

// ── COLLECT EMAIL IF NEEDED ───────────────
GE.ensureEmail = function(callback) {
  var stored = localStorage.getItem(GE.SK.email);
  if (stored && stored.includes('@')) {
    callback(stored);
    return;
  }
  // Show email modal
  var emailModal = document.getElementById('emailCollectModal');
  if (emailModal) {
    emailModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    document.getElementById('emailCollectBtn').onclick = function() {
      var email = document.getElementById('collectEmailInput').value.trim();
      var errEl = document.getElementById('collectEmailErr');
      if (!email || !email.includes('@')) {
        errEl.textContent = 'Please enter a valid email address.';
        errEl.style.display = 'block';
        return;
      }
      errEl.style.display = 'none';
      localStorage.setItem(GE.SK.email, email);
      emailModal.style.display = 'none';
      document.body.style.overflow = '';
      callback(email);
    };
  } else {
    // Fallback: collect from paywall modal
    var pwEmail = document.getElementById('pwEmail');
    if (pwEmail && pwEmail.value.includes('@')) {
      var email = pwEmail.value.trim();
      localStorage.setItem(GE.SK.email, email);
      callback(email);
    } else {
      var pwErrEl = document.getElementById('pwEmailErr');
      if (pwErrEl) { pwErrEl.textContent = 'Please enter a valid email address.'; pwErrEl.style.display = 'block'; }
    }
  }
};

// ── INITIATE PAYMENT ──────────────────────
GE.goToPaystack = function() {
  var pwEmail = document.getElementById('pwEmail');
  var pwErr   = document.getElementById('pwEmailErr');

  // Validate email from paywall input
  if (pwEmail) {
    var email = pwEmail.value.trim();
    if (!email || !email.includes('@')) {
      if (pwErr) { pwErr.textContent = 'Please enter a valid email address.'; pwErr.style.display = 'block'; }
      return;
    }
    if (pwErr) pwErr.style.display = 'none';
    localStorage.setItem(GE.SK.email, email);
    GE._initiatePaystack(email);
  }
};

GE._initiatePaystack = function(email) {
  var plan   = GE.PLANS[GE._selectedPlan];
  var ref    = 'GURO_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9).toUpperCase();

  GE.trackEvent('upgrade_clicked', { plan: GE._selectedPlan });

  // Check if Paystack is loaded
  if (typeof PaystackPop === 'undefined') {
    showToast('Payment system loading. Please try again in a moment.', 'warn');
    // Attempt to reload Paystack
    var script = document.createElement('script');
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.onload = function() { GE._initiatePaystack(email); };
    document.head.appendChild(script);
    return;
  }

  try {
    var handler = PaystackPop.setup({
      key:      GE.PAYSTACK_KEY,
      email:    email,
      amount:   plan.amount,
      currency: 'NGN',
      ref:      ref,
      metadata: {
        plan:    GE._selectedPlan,
        product: 'GuroEmpire Pro',
        email:   email
      },
      label: plan.label,

      callback: function(response) {
        GE.handlePaymentSuccess(response, GE._selectedPlan, email);
      },
      onClose: function() {
        showToast('Payment cancelled. Try again when ready.', 'warn');
        GE.trackEvent('payment_cancelled', { plan: GE._selectedPlan });
      }
    });
    handler.openIframe();
  } catch(e) {
    showToast('Payment failed to open. Please try again.', 'error');
    GE.trackEvent('payment_error', { error: e.message });
  }
};

// ── HANDLE PAYMENT SUCCESS ────────────────
GE.handlePaymentSuccess = function(response, planType, email) {
  var plan   = GE.PLANS[planType];
  var expiry = new Date(Date.now() + plan.days * 24 * 60 * 60 * 1000);

  localStorage.setItem(GE.SK.pro,    'true');
  localStorage.setItem(GE.SK.email,  email);
  localStorage.setItem(GE.SK.ref,    response.reference);
  localStorage.setItem(GE.SK.plan,   planType);
  localStorage.setItem(GE.SK.expiry, expiry.toISOString());

  // Close paywall
  GE.closePaywall();

  // Update UI immediately
  GE.renderProBadge();
  GE.unlockProFeatures();

  // Success toast
  showToast('Pro activated! Unlimited access unlocked.', 'success');

  // Track
  GE.trackEvent('payment_success', {
    plan:      planType,
    reference: response.reference,
    amount:    plan.amount
  });

  // Trigger page-level pro activation if defined
  if (typeof onProActivated === 'function') onProActivated();
};

// ── PLAN TOGGLE (landing page) ────────────
GE.togglePlanPeriod = function() {
  var toggle = document.getElementById('planPeriodToggle');
  if (!toggle) return;
  var isYearly = toggle.classList.toggle('yearly');
  GE.selectPlan(isYearly ? 'yearly' : 'monthly');

  // Update label states
  var mLabel = document.getElementById('toggleMonthlyLabel');
  var yLabel = document.getElementById('toggleYearlyLabel');
  if (mLabel) mLabel.classList.toggle('active', !isYearly);
  if (yLabel) yLabel.classList.toggle('active',  isYearly);
};

window.GE = GE;
