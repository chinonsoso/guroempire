/* ═══════════════════════════════════════════
   GUROEMPIRE — Toast Notification System
   ═══════════════════════════════════════════ */

(function() {
  // Create toast container on load
  function ensureWrap() {
    var wrap = document.getElementById('toastWrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'toastWrap';
      document.body.appendChild(wrap);
    }
    return wrap;
  }

  window.showToast = function(msg, type, duration) {
    type = type || 'success';
    duration = duration || 4000;
    var wrap = ensureWrap();

    var t = document.createElement('div');
    t.className = 'toast ' + type;
    t.textContent = msg;
    t.onclick = function() { dismiss(t); };
    wrap.appendChild(t);

    var timer = setTimeout(function() { dismiss(t); }, duration);

    function dismiss(el) {
      clearTimeout(timer);
      el.style.animation = 'toastOut .3s ease forwards';
      setTimeout(function() { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
    }
  };

  // Convenience wrappers
  window.toastSuccess = function(msg) { showToast(msg, 'success'); };
  window.toastError   = function(msg) { showToast(msg, 'error'); };
  window.toastWarn    = function(msg) { showToast(msg, 'warn'); };
  window.toastInfo    = function(msg) { showToast(msg, 'info'); };
  window.toastCopy    = function(msg) { showToast(msg || 'Copied to clipboard ✓', 'copy'); };
})();
