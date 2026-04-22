/**
 * logs.js — Week 2 updated
 *
 * C3: Command log shows undone status and an Undo button for eligible entries.
 *     Only entries matching the current acting user can be undone.
 */

async function loadLogs() {
  loadCommandLog();
  loadAuditLog();
}

async function loadCommandLog() {
  var container = document.getElementById('command-log-container');
  container.innerHTML = '<p class="empty">Loading…</p>';
  try {
    var entries = await getCommandLog();
    if (!entries.length) {
      container.innerHTML = '<p class="empty">No commands recorded yet.</p>';
      return;
    }
    var html = '';
    entries.forEach(function (e) {
      var undoneTag = e.undone
        ? ' <span class="badge badge-rejected" style="font-size:.7rem">UNDONE</span>'
        : '';

      // Show undo button only for the current acting user's entries that aren't undone
      // and are undoable types (not CREATE_PATIENT)
      var undoBtn = '';
      if (!e.undone && e.user === currentActingUser && e.commandType !== 'CREATE_PATIENT') {
        undoBtn = '<button class="btn btn-danger btn-sm" style="margin-top:4px" ' +
          'onclick="handleUndoCommand(' + e.id + ')">↩ Undo</button>';
      }

      html +=
        '<div class="log-entry">' +
          '<span class="log-time">' + fmtTime(e.executedAt) + '</span>' +
          ' <strong>' + esc(e.commandType) + '</strong>' + undoneTag +
          ' <span style="color:var(--muted)">by ' + esc(e.user) + '</span>' +
          '<div class="log-payload">' + esc(e.payload) + '</div>' +
          undoBtn +
        '</div>';
    });
    container.innerHTML = html;
  } catch (e) {
    container.innerHTML = '<p class="empty" style="color:red">' + esc(e.message) + '</p>';
  }
}

async function handleUndoCommand(entryId) {
  if (!confirm('Undo this command? This cannot be reversed.')) return;
  try {
    await undoCommandApi(entryId, currentActingUser);
    showAlert('logs-alert', 'Command undone successfully.', 'success');
    loadCommandLog();
  } catch (e) {
    showAlert('logs-alert', e.message);
  }
}

async function loadAuditLog() {
  var container = document.getElementById('audit-log-container');
  container.innerHTML = '<p class="empty">Loading…</p>';
  try {
    var entries = await getAuditLog();
    if (!entries.length) {
      container.innerHTML = '<p class="empty">No audit entries yet.</p>';
      return;
    }
    var html = '';
    entries.forEach(function (e) {
      html +=
        '<div class="log-entry">' +
          '<span class="log-time">' + fmtTime(e.timestamp) + '</span>' +
          ' <span>' + esc(e.event) + '</span>' +
        '</div>';
    });
    container.innerHTML = html;
  } catch (e) {
    container.innerHTML = '<p class="empty" style="color:red">' + esc(e.message) + '</p>';
  }
}
