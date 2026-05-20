/* ═══════════════════════════════════════════
   GUROEMPIRE — Analytics (GA4)
   Replace G-XXXXXXXXXX with your GA4 ID
   ═══════════════════════════════════════════ */

// ── GA4 SETUP ─────────────────────────────
// Add this to every page <head>:
// <script async src="https://www.googletagmanager.com/gtag/js?id=G-L4MSV2S5TD"></script>
// <script>
//   window.dataLayer = window.dataLayer || [];
//   function gtag(){dataLayer.push(arguments);}
//   gtag('js', new Date());
//   gtag('config', 'G-L4MSV2S5TD');
// </script>

var GE = window.GE || {};

// Central event tracker — safe wrapper around gtag
GE.trackEvent = function(eventName, params) {
  try {
    if (typeof gtag === 'undefined') return;
    gtag('event', eventName, Object.assign({
      page_path: window.location.pathname
    }, params || {}));
  } catch(e) {}
};

// ── AUTO-TRACK EVENTS ─────────────────────
window.addEventListener('DOMContentLoaded', function() {

  // Track paywall opens
  document.addEventListener('click', function(e) {
    var el = e.target.closest('[data-track]');
    if (!el) return;
    var ev = el.dataset.track;
    var props = {};
    try { props = JSON.parse(el.dataset.trackProps || '{}'); } catch(e) {}
    GE.trackEvent(ev, props);
  });

  // Auto-track page view
  GE.trackEvent('page_view', {
    page_title: document.title,
    page_path:  location.pathname
  });
});

// ── NAMED TRACKING HELPERS ────────────────
GE.trackToolUsed = function(toolName) {
  GE.trackEvent('tool_used', { tool_name: toolName, plan: GE.isPro() ? 'pro' : 'free' });
};

GE.trackGenerationComplete = function(toolName) {
  GE.trackEvent('generation_completed', { tool_name: toolName, plan: GE.isPro() ? 'pro' : 'free' });
};

GE.trackPaywallHit = function(feature) {
  GE.trackEvent('paywall_hit', { feature: feature, path: location.pathname });
};

GE.trackUpgradeClick = function(location) {
  GE.trackEvent('upgrade_clicked', { button_location: location, plan: GE._selectedPlan || 'monthly' });
};

GE.trackPaymentSuccess = function(planType, ref) {
  GE.trackEvent('payment_success', { plan: planType, transaction_id: ref });
};

GE.trackPDFDownload = function(planType) {
  GE.trackEvent('pdf_downloaded', { plan: planType });
};

GE.trackDOCXDownload = function() {
  GE.trackEvent('docx_downloaded', { plan: 'pro' });
};

GE.trackDailyLimitReached = function(toolName) {
  GE.trackEvent('daily_limit_reached', { tool_name: toolName });
};

window.GE = GE;
