/* ═══════════════════════════════════════════
   GUROEMPIRE — Resume History System
   Pro only — saves to localStorage
   ═══════════════════════════════════════════ */

var GE = window.GE || {};

GE.renderHistory = function(containerId, onRestore) {
  var container = document.getElementById(containerId);
  if (!container) return;

  if (!GE.isPro()) {
    container.innerHTML =
      '<div class="locked-panel">' +
        '<div class="locked-icon">🔒</div>' +
        '<div class="locked-title">Save Your Generations</div>' +
        '<div class="locked-sub">Pro users can save up to 20 resume generations and restore them anytime.</div>' +
        '<button onclick="GE.openPaywall(\'history\')" class="btn-primary" style="max-width:260px;margin:0 auto">Upgrade to Pro</button>' +
      '</div>';
    return;
  }

  var history = GE.getHistory();

  if (history.length === 0) {
    container.innerHTML =
      '<div style="text-align:center;padding:40px 20px;">' +
        '<div style="font-size:28px;margin-bottom:12px;">📭</div>' +
        '<div style="font-family:var(--mono);font-size:11px;color:var(--muted);letter-spacing:2px;text-transform:uppercase;">No saved generations yet</div>' +
        '<div style="font-family:var(--mono);font-size:11px;color:var(--muted-2);margin-top:6px;">Generate a document and it will be saved here automatically.</div>' +
      '</div>';
    return;
  }

  var html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">' +
    '<div style="font-family:var(--mono);font-size:9px;letter-spacing:3px;text-transform:uppercase;color:var(--muted);">' + history.length + ' / ' + GE.MAX_HISTORY + ' saves</div>' +
    '<button onclick="GE.confirmClearHistory(\'' + containerId + '\')" style="background:transparent;border:none;font-family:var(--mono);font-size:9px;letter-spacing:2px;text-transform:uppercase;color:var(--muted-2);cursor:pointer;">Clear All</button>' +
  '</div>';

  history.forEach(function(entry) {
    var date = new Date(entry.timestamp).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
    html +=
      '<div class="history-item" id="hist-' + entry.id + '">' +
        '<div class="history-left" onclick="GE._restoreEntry(' + entry.id + ', \'' + containerId + '\')">' +
          '<div class="history-icon">' + entry.icon + '</div>' +
          '<div>' +
            '<div class="history-title">' + entry.title.replace(/</g,'&lt;') + '</div>' +
            '<div class="history-date">' + date + '</div>' +
          '</div>' +
        '</div>' +
        '<button class="history-del" onclick="GE._deleteEntry(' + entry.id + ', \'' + containerId + '\')" title="Delete">&#215;</button>' +
      '</div>';
  });

  container.innerHTML = html;
  GE._historyRestoreCallback = onRestore;
};

GE._restoreEntry = function(id, containerId) {
  var history = GE.getHistory();
  var entry = history.find(function(e) { return e.id === id; });
  if (!entry) return;
  if (typeof GE._historyRestoreCallback === 'function') {
    GE._historyRestoreCallback(entry);
  }
  showToast('Generation restored.', 'success');
};

GE._deleteEntry = function(id, containerId) {
  GE.deleteHistoryItem(id);
  GE.renderHistory(containerId, GE._historyRestoreCallback);
  showToast('Entry deleted.', 'info');
};

GE.confirmClearHistory = function(containerId) {
  if (confirm('Clear all saved generations? This cannot be undone.')) {
    GE.clearHistory();
    GE.renderHistory(containerId, GE._historyRestoreCallback);
  }
};

window.GE = GE;
