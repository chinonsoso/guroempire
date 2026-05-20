/* ═══════════════════════════════════════════
   GUROEMPIRE — Pro Access Control System
   ═══════════════════════════════════════════ */

var GE = window.GE || {};

// ── STORAGE KEYS ──────────────────────────
GE.SK = {
  pro:    'guro_pro',
  email:  'guro_user_email',
  ref:    'guro_pro_ref',
  plan:   'guro_pro_plan',
  expiry: 'guro_pro_expiry',
  count:  'guro_gen_count',
  date:   'guro_gen_date',
  history:'guro_history'
};

// ── PRO STATUS CHECK ──────────────────────
GE.checkProStatus = function() {
  var isPro   = localStorage.getItem(GE.SK.pro) === 'true';
  var expiry  = localStorage.getItem(GE.SK.expiry);
  var expired = expiry ? (Date.now() > new Date(expiry).getTime()) : true;

  if (isPro && !expired) return true;

  // Clean up expired session
  if (isPro && expired) {
    localStorage.removeItem(GE.SK.pro);
    localStorage.removeItem(GE.SK.expiry);
    localStorage.removeItem(GE.SK.plan);
    if (typeof showToast === 'function') {
      showToast('Your Pro plan has expired. Renew to continue.', 'warn');
    }
  }
  return false;
};

GE.isPro = function() { return GE.checkProStatus(); };

GE.getProInfo = function() {
  return {
    email:  localStorage.getItem(GE.SK.email)  || '',
    plan:   localStorage.getItem(GE.SK.plan)   || 'monthly',
    expiry: localStorage.getItem(GE.SK.expiry) || '',
    ref:    localStorage.getItem(GE.SK.ref)    || ''
  };
};

// ── DAILY GENERATION COUNTER ──────────────
GE.FREE_DAILY_LIMIT = 3;

GE.getDailyUses = function() {
  var today = new Date().toDateString();
  var saved = localStorage.getItem(GE.SK.date);
  if (saved !== today) {
    localStorage.setItem(GE.SK.date,  today);
    localStorage.setItem(GE.SK.count, '0');
    return 0;
  }
  return parseInt(localStorage.getItem(GE.SK.count) || '0');
};

GE.incrementDailyUses = function() {
  var n = GE.getDailyUses() + 1;
  localStorage.setItem(GE.SK.count, String(n));
  return n;
};

GE.usesLeft = function() {
  if (GE.isPro()) return Infinity;
  return Math.max(0, GE.FREE_DAILY_LIMIT - GE.getDailyUses());
};

GE.canGenerate = function() {
  return GE.isPro() || GE.getDailyUses() < GE.FREE_DAILY_LIMIT;
};

// ── UNLOCK PRO FEATURES ───────────────────
GE.unlockProFeatures = function() {
  // Show DOCX buttons, hide lock overlays, remove counters
  document.querySelectorAll('[data-pro-only]').forEach(function(el) {
    el.style.display = '';
  });
  document.querySelectorAll('[data-free-only]').forEach(function(el) {
    el.style.display = 'none';
  });
  document.querySelectorAll('.locked-panel').forEach(function(el) {
    if (el.dataset.proPanel) el.style.display = 'none';
  });
  GE.renderProBadge();
};

// ── HEADER BADGE ──────────────────────────
GE.renderProBadge = function() {
  var container = document.getElementById('proStatusBadge');
  if (!container) return;

  if (GE.isPro()) {
    var info = GE.getProInfo();
    var expDate = info.expiry
      ? new Date(info.expiry).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'Active';
    var planLabel = info.plan === 'yearly' ? 'Yearly ($79/yr)' : 'Monthly ($9/mo)';

    container.innerHTML =
      '<div class="pro-status-wrap" onclick="GE.toggleProDropdown()" id="proStatusWrap">' +
        '<div class="usage-badge pro"><span>&#10022; PRO</span></div>' +
        '<div class="pro-dropdown" id="proDropdown">' +
          '<div class="pro-drop-title">&#10022; Pro Active</div>' +
          '<div class="pro-drop-item"><span class="pro-drop-label">Plan</span><span class="pro-drop-val">' + planLabel + '</span></div>' +
          '<div class="pro-drop-item"><span class="pro-drop-label">Expires</span><span class="pro-drop-val">' + expDate + '</span></div>' +
          '<div class="pro-drop-item"><span class="pro-drop-label">Email</span><span class="pro-drop-val" style="font-size:9px">' + info.email + '</span></div>' +
        '</div>' +
      '</div>';
  } else {
    var left = GE.usesLeft();
    var cls  = left <= 0 ? 'danger' : left === 1 ? 'warn' : '';
    container.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;">' +
        '<div class="usage-badge free ' + cls + '">' +
          '<span id="usageCounter">' + (left <= 0 ? '0' : left) + '/' + GE.FREE_DAILY_LIMIT + ' free</span>' +
        '</div>' +
        '<button class="pro-btn" onclick="GE.openPaywall()">Pro &#8599;</button>' +
      '</div>';
  }
};

GE.toggleProDropdown = function() {
  var d = document.getElementById('proDropdown');
  if (d) d.classList.toggle('open');
  // Close on outside click
  setTimeout(function() {
    document.addEventListener('click', function handler(e) {
      var wrap = document.getElementById('proStatusWrap');
      if (wrap && !wrap.contains(e.target)) {
        var dd = document.getElementById('proDropdown');
        if (dd) dd.classList.remove('open');
        document.removeEventListener('click', handler);
      }
    });
  }, 0);
};

GE.updateCounter = function() {
  GE.renderProBadge();
  // Update warn banner
  var banner = document.getElementById('warnBanner');
  if (!banner) return;
  if (!GE.isPro() && GE.usesLeft() === 1) {
    banner.style.display = 'flex';
  } else {
    banner.style.display = 'none';
  }
};

// ── PAYWALL CONTROL ───────────────────────
GE.openPaywall = function(reason) {
  GE.trackEvent('paywall_hit', { reason: reason || 'manual', path: location.pathname });
  var modal = document.getElementById('paywallModal');
  if (modal) {
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }
};

GE.closePaywall = function() {
  var modal = document.getElementById('paywallModal');
  if (modal) modal.style.display = 'none';
  document.body.style.overflow = '';
};

// ── ANALYTICS ─────────────────────────────
GE.trackEvent = function(eventName, params) {
  try {
    if (typeof gtag !== 'undefined') {
      gtag('event', eventName, params || {});
    }
  } catch(e) {}
};

// ── HISTORY (PRO) ─────────────────────────
GE.MAX_HISTORY = 20;

GE.saveToHistory = function(tool, title, content) {
  if (!GE.isPro()) return;
  var history = GE.getHistory();
  var toolIcons = {
    resume: '📄', cover: '✉️', score: '🎯',
    linkedin: '💼', interview: '🌟', rewrite: '✏️'
  };
  history.unshift({
    id:        Date.now(),
    tool:      tool,
    icon:      toolIcons[tool] || '📄',
    title:     title,
    content:   content,
    timestamp: new Date().toISOString()
  });
  if (history.length > GE.MAX_HISTORY) history = history.slice(0, GE.MAX_HISTORY);
  try {
    localStorage.setItem(GE.SK.history, JSON.stringify(history));
  } catch(e) {
    showToast('History storage full. Oldest entry removed.', 'warn');
    history.pop();
    localStorage.setItem(GE.SK.history, JSON.stringify(history));
  }
};

GE.getHistory = function() {
  try { return JSON.parse(localStorage.getItem(GE.SK.history) || '[]'); }
  catch(e) { return []; }
};

GE.deleteHistoryItem = function(id) {
  var h = GE.getHistory().filter(function(e) { return e.id !== id; });
  localStorage.setItem(GE.SK.history, JSON.stringify(h));
};

GE.clearHistory = function() {
  localStorage.removeItem(GE.SK.history);
  showToast('History cleared.', 'info');
};

// ── INIT (run on every page load) ─────────
window.addEventListener('DOMContentLoaded', function() {
  GE.checkProStatus();  // validates expiry on every load
  GE.renderProBadge();
  GE.updateCounter();

  // Close paywall on overlay click
  var modal = document.getElementById('paywallModal');
  if (modal) {
    modal.addEventListener('click', function(e) {
      if (e.target === modal) GE.closePaywall();
    });
  }

  // Drawer close on link click
  var drawer = document.getElementById('drawer');
  if (drawer) {
    drawer.addEventListener('click', function(e) {
      if (e.target.tagName === 'A') closeNav();
    });
  }
});

window.GE = GE;
