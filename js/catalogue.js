/**
 * catalogue.js — Week 2 updated
 *
 * C1: Rule form adds strategyType dropdown; shows weight/threshold fields for WEIGHTED
 * C2: PhenomenonType form adds normalMin/normalMax for anomaly detection
 * C4: Phenomenon form adds optional parentConceptId dropdown
 */

// ── Tab switching ─────────────────────────────────────────────────────────────

function switchCatTab(name, clickedEl) {
  ['phentypes', 'protocols', 'rules'].forEach(function (t) {
    document.getElementById('cat-' + t).style.display = t === name ? '' : 'none';
  });
  document.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('active'); });
  clickedEl.classList.add('active');
}

// ── Phenomenon Type kind toggle ───────────────────────────────────────────────

function onPtKindChange() {
  var kind = document.getElementById('pt-kind').value;
  document.getElementById('pt-units-row').style.display     = (kind === 'QUANTITATIVE') ? '' : 'none';
  document.getElementById('pt-normal-row').style.display    = (kind === 'QUANTITATIVE') ? '' : 'none';
  document.getElementById('pt-phenomena-row').style.display = (kind === 'QUALITATIVE')  ? '' : 'none';
}

// ── Rule strategy toggle (C1) ─────────────────────────────────────────────────

function onStrategyTypeChange() {
  var strategy = document.getElementById('rl-strategy').value;
  document.getElementById('rl-weighted-fields').style.display =
    (strategy === 'WEIGHTED') ? '' : 'none';
}

// ── Phenomenon Types list ─────────────────────────────────────────────────────

async function loadCataloguePhentypes() {
  var container  = document.getElementById('pt-list-container');
  var qualSelect = document.getElementById('existing-qual-select');
  var parentSelect = document.getElementById('ph-parent-select');
  container.innerHTML = '<p class="empty">Loading…</p>';

  try {
    var types = await getPhenomenonTypes();
    var qualTypes = types.filter(function (t) { return t.kind === 'QUALITATIVE'; });

    // Refresh dropdowns
    if (!qualTypes.length) {
      qualSelect.innerHTML   = '<option value="">— no qualitative types yet —</option>';
      parentSelect.innerHTML = '<option value="">— none (top-level) —</option>';
    } else {
      var qualOpts = '<option value="">— select type —</option>';
      qualTypes.forEach(function (t) {
        qualOpts += '<option value="' + t.id + '">' + esc(t.name) + '</option>';
      });
      qualSelect.innerHTML = qualOpts;
    }

    if (!types.length) {
      container.innerHTML = '<p class="empty">No phenomenon types yet.</p>';
      return;
    }

    var rows = '';
    types.forEach(function (t) {
      var detail = (t.kind === 'QUANTITATIVE')
        ? esc(t.allowedUnitsRaw || '—') +
          (t.normalMin != null || t.normalMax != null
            ? ' <span style="color:var(--primary);font-size:.75rem">[' +
              (t.normalMin != null ? t.normalMin : '?') + ' – ' +
              (t.normalMax != null ? t.normalMax : '?') + ']</span>'
            : '')
        : '—';
      rows +=
        '<tr>' +
          '<td>' + t.id + '</td>' +
          '<td><strong>' + esc(t.name) + '</strong></td>' +
          '<td><span class="badge ' + (t.kind === 'QUANTITATIVE' ? 'badge-meas' : 'badge-cat') + '">' + t.kind + '</span></td>' +
          '<td style="font-size:.8rem">' + detail + '</td>' +
        '</tr>';
    });
    container.innerHTML =
      '<table>' +
        '<thead><tr><th>#</th><th>Name</th><th>Kind</th><th>Units / Range</th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table>';
  } catch (e) {
    container.innerHTML = '<p class="empty" style="color:red">' + esc(e.message) + '</p>';
  }
}

// ── Create Phenomenon Type (C2: normalMin/Max) ────────────────────────────────

async function handleCreatePhenomenonType() {
  var name         = document.getElementById('pt-name').value.trim();
  var kind         = document.getElementById('pt-kind').value;
  var allowedUnits = document.getElementById('pt-units').value.trim();
  var firstPhen    = document.getElementById('pt-first-phenomenon').value.trim();
  var normalMin    = document.getElementById('pt-normal-min').value;
  var normalMax    = document.getElementById('pt-normal-max').value;

  if (!name) { showAlert('pt-alert', 'Name is required.'); return; }
  if (kind === 'QUANTITATIVE' && !allowedUnits) {
    showAlert('pt-alert', 'Enter at least one allowed unit (e.g. °C,°F).'); return;
  }

  var body = { name: name, kind: kind, allowedUnits: allowedUnits };
  if (normalMin !== '') body.normalMin = parseFloat(normalMin);
  if (normalMax !== '') body.normalMax = parseFloat(normalMax);

  try {
    var created = await createPhenomenonTypeApi(body);
    if (kind === 'QUALITATIVE' && firstPhen) {
      await createPhenomenonApi(created.id, { name: firstPhen });
    }
    showAlert('pt-alert', 'Phenomenon type "' + esc(created.name) + '" created!', 'success');
    clearFields('pt-name', 'pt-units', 'pt-first-phenomenon', 'pt-normal-min', 'pt-normal-max');
    loadCataloguePhentypes();
  } catch (e) {
    showAlert('pt-alert', e.message);
  }
}

// ── Add Phenomenon (C4: parentConceptId) ──────────────────────────────────────

async function handleAddPhenomenon() {
  var typeId         = document.getElementById('existing-qual-select').value;
  var name           = document.getElementById('extra-ph-name').value.trim();
  var parentConceptId = document.getElementById('ph-parent-select').value || null;

  if (!typeId) { showAlert('pt-alert', 'Select a qualitative type first.'); return; }
  if (!name)   { showAlert('pt-alert', 'Phenomenon name is required.'); return; }

  // Refresh parent dropdown for this type before saving
  var body = { name: name };
  if (parentConceptId) body.parentConceptId = Number(parentConceptId);

  try {
    await createPhenomenonApi(typeId, body);
    showAlert('pt-alert', '"' + esc(name) + '" added!', 'success');
    clearFields('extra-ph-name');
    loadCataloguePhentypes();
    // Refresh parent dropdown
    refreshParentDropdown(typeId);
  } catch (e) {
    showAlert('pt-alert', e.message);
  }
}

// Refresh the parent concept dropdown when a type is selected (C4)
async function onExistingQualChange() {
  var typeId = document.getElementById('existing-qual-select').value;
  if (typeId) refreshParentDropdown(typeId);
}

async function refreshParentDropdown(typeId) {
  var sel = document.getElementById('ph-parent-select');
  sel.innerHTML = '<option value="">— none (top-level) —</option>';
  try {
    var phenomena = await getPhenomena(typeId);
    phenomena.forEach(function (p) {
      sel.innerHTML += '<option value="' + p.id + '">' + esc(p.name) + '</option>';
    });
  } catch (e) { /* silent */ }
}

// ── Protocols ─────────────────────────────────────────────────────────────────

async function loadProtocols() {
  var container = document.getElementById('proto-list-container');
  container.innerHTML = '<p class="empty">Loading…</p>';
  try {
    var protocols = await getProtocols();
    if (!protocols.length) { container.innerHTML = '<p class="empty">No protocols yet.</p>'; return; }
    var rows = '';
    protocols.forEach(function (p) {
      rows += '<tr><td>' + p.id + '</td><td><strong>' + esc(p.name) + '</strong></td>' +
              '<td>' + p.accuracyRating + '</td><td style="font-size:.8rem">' + esc(p.description || '—') + '</td></tr>';
    });
    container.innerHTML = '<table><thead><tr><th>#</th><th>Name</th><th>Rating</th><th>Description</th></tr></thead><tbody>' + rows + '</tbody></table>';
  } catch (e) { container.innerHTML = '<p class="empty" style="color:red">' + esc(e.message) + '</p>'; }
}

async function handleCreateProtocol() {
  var name = document.getElementById('pr-name').value.trim();
  var desc = document.getElementById('pr-desc').value.trim();
  var rating = document.getElementById('pr-rating').value;
  if (!name) { showAlert('proto-alert', 'Name is required.'); return; }
  try {
    await createProtocolApi({ name: name, description: desc, accuracyRating: rating });
    showAlert('proto-alert', 'Protocol created!', 'success');
    clearFields('pr-name', 'pr-desc');
    loadProtocols();
  } catch (e) { showAlert('proto-alert', e.message); }
}

// ── Diagnostic Rules (C1: strategyType, weightsJson, threshold) ───────────────

async function loadRules() {
  var container = document.getElementById('rules-list-container');
  container.innerHTML = '<p class="empty">Loading…</p>';
  try {
    var rules = await getRules();
    if (!rules.length) { container.innerHTML = '<p class="empty">No rules yet.</p>'; return; }
    var rows = '';
    rules.forEach(function (r) {
      var stratBadge = r.strategyType === 'WEIGHTED'
        ? '<span class="badge badge-cat">WEIGHTED</span>'
        : '<span class="badge badge-meas">CONJUNCTIVE</span>';
      var extra = r.strategyType === 'WEIGHTED'
        ? '<br/><span style="font-size:.72rem;color:var(--muted)">threshold: ' + (r.threshold || 0.5) + '</span>'
        : '';
      rows += '<tr>' +
        '<td>' + r.id + '</td>' +
        '<td><strong>' + esc(r.name) + '</strong></td>' +
        '<td>' + stratBadge + extra + '</td>' +
        '<td style="font-size:.8rem">' + esc(r.argumentConceptIds) + '</td>' +
        '<td>' + esc(r.productConcept) + '</td>' +
        '</tr>';
    });
    container.innerHTML = '<table><thead><tr><th>#</th><th>Name</th><th>Strategy</th><th>Arg IDs</th><th>Infers</th></tr></thead><tbody>' + rows + '</tbody></table>';
  } catch (e) { container.innerHTML = '<p class="empty" style="color:red">' + esc(e.message) + '</p>'; }
}

async function handleCreateRule() {
  var name     = document.getElementById('rl-name').value.trim();
  var args     = document.getElementById('rl-args').value.trim();
  var product  = document.getElementById('rl-product').value.trim();
  var strategy = document.getElementById('rl-strategy').value;
  var weights  = document.getElementById('rl-weights').value.trim();
  var threshold = document.getElementById('rl-threshold').value;

  if (!name || !args || !product) { showAlert('rules-alert', 'Name, argument IDs and product concept are required.'); return; }
  if (strategy === 'WEIGHTED' && !weights) { showAlert('rules-alert', 'Weights JSON is required for WEIGHTED strategy.'); return; }

  var body = { name: name, argumentConceptIds: args, productConcept: product, strategyType: strategy };
  if (strategy === 'WEIGHTED') {
    body.weightsJson = weights;
    if (threshold) body.threshold = parseFloat(threshold);
  }

  try {
    await createRuleApi(body);
    showAlert('rules-alert', 'Rule created!', 'success');
    clearFields('rl-name', 'rl-args', 'rl-product', 'rl-weights', 'rl-threshold');
    loadRules();
  } catch (e) { showAlert('rules-alert', e.message); }
}

// ── Users (C3) ────────────────────────────────────────────────────────────────

async function loadUsers() {
  var container = document.getElementById('users-list-container');
  container.innerHTML = '<p class="empty">Loading…</p>';
  try {
    var users = await getUsers();
    if (!users.length) { container.innerHTML = '<p class="empty">No users yet.</p>'; return; }
    var rows = '';
    users.forEach(function (u) {
      rows += '<tr><td>' + u.id + '</td><td><strong>' + esc(u.username) + '</strong></td><td>' + esc(u.role) + '</td></tr>';
    });
    container.innerHTML = '<table><thead><tr><th>#</th><th>Username</th><th>Role</th></tr></thead><tbody>' + rows + '</tbody></table>';
  } catch (e) { container.innerHTML = '<p class="empty" style="color:red">' + esc(e.message) + '</p>'; }
}

async function handleCreateUser() {
  var username = document.getElementById('usr-name').value.trim();
  var role     = document.getElementById('usr-role').value;
  if (!username) { showAlert('users-alert', 'Username is required.'); return; }
  try {
    await createUserApi({ username: username, role: role });
    showAlert('users-alert', 'User "' + esc(username) + '" created!', 'success');
    clearFields('usr-name');
    loadUsers();
    refreshUserSwitcher();
  } catch (e) { showAlert('users-alert', e.message); }
}
