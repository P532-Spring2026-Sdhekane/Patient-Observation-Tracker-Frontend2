/**
 * app.js — Week 2 updated
 *
 * C3: "Acting as" user switcher in nav. Populates from /api/users.
 *     Sets currentActingUser (used by api.js X-Acting-User header).
 *     Role switcher (Staff/Patient) still works independently.
 */

var currentRole        = 'staff';
var currentPatientUser = null;

// ── Boot ──────────────────────────────────────────────────────────────────────
showPage('patients');
applyRole();
refreshUserSwitcher();

// ── User switcher (C3) ────────────────────────────────────────────────────────

async function refreshUserSwitcher() {
  var sel = document.getElementById('user-switcher');
  if (!sel) return;
  try {
    var users = await getUsers();
    var opts  = '<option value="staff">staff (default)</option>';
    users.forEach(function (u) {
      opts += '<option value="' + esc(u.username) + '">' +
              esc(u.username) + ' (' + esc(u.role) + ')</option>';
    });
    sel.innerHTML = opts;
    // Restore selection
    sel.value = currentActingUser;
  } catch (e) { /* silent — server may not have users yet */ }
}

function onUserSwitcherChange() {
  currentActingUser = document.getElementById('user-switcher').value;
  var badge = document.getElementById('acting-user-badge');
  if (badge) badge.textContent = currentActingUser;
}

// ── Role switching (Staff / Patient) ─────────────────────────────────────────

async function onRoleChange() {
  currentRole = document.getElementById('role-select').value;
  if (currentRole === 'patient') {
    await populatePatientPicker();
    document.getElementById('patient-picker-wrap').style.display = 'flex';
  } else {
    document.getElementById('patient-picker-wrap').style.display = 'none';
    currentPatientUser = null;
    applyRole();
  }
}

async function populatePatientPicker() {
  var sel = document.getElementById('patient-picker');
  sel.innerHTML = '<option value="">— select your name —</option>';
  try {
    var patients = await getPatients();
    patients.forEach(function (p) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.fullName + (p.dateOfBirth ? ' (DOB: ' + p.dateOfBirth + ')' : '');
      sel.appendChild(opt);
    });
  } catch (e) {
    sel.innerHTML = '<option value="">— could not load patients —</option>';
  }
}

function onPatientPicked() {
  var sel          = document.getElementById('patient-picker');
  var selectedId   = sel.value;
  var selectedName = sel.options[sel.selectedIndex].textContent;
  if (!selectedId) return;
  currentPatientUser = { id: Number(selectedId), fullName: selectedName.split(' (DOB')[0] };
  applyRole();
  showDetail(currentPatientUser.id);
}

function applyRole() {
  var isStaff = (currentRole === 'staff');

  document.getElementById('nav-catalogue').style.display = isStaff ? '' : 'none';
  document.getElementById('nav-logs').style.display      = isStaff ? '' : 'none';

  var createCard = document.getElementById('create-patient-card');
  if (createCard) createCard.style.display = isStaff ? '' : 'none';

  var recordForms = document.getElementById('record-forms');
  if (recordForms) recordForms.style.display = isStaff ? '' : 'none';

  var evalBtn = document.getElementById('evaluate-btn');
  if (evalBtn) evalBtn.style.display = isStaff ? '' : 'none';

  // Hide user switcher from patients
  var userSwitcherWrap = document.getElementById('user-switcher-wrap');
  if (userSwitcherWrap) userSwitcherWrap.style.display = isStaff ? '' : 'none';

  if (!isStaff) {
    var cataloguePage = document.getElementById('page-catalogue');
    var logsPage      = document.getElementById('page-logs');
    if (cataloguePage && cataloguePage.classList.contains('active')) showPage('patients');
    if (logsPage      && logsPage.classList.contains('active'))      showPage('patients');
  }

  var badge = document.getElementById('role-badge');
  if (badge) {
    if (isStaff) {
      badge.textContent      = 'Staff';
      badge.style.background = 'var(--primary)';
    } else if (currentPatientUser) {
      badge.textContent      = currentPatientUser.fullName;
      badge.style.background = '#16a34a';
    } else {
      badge.textContent      = 'Patient';
      badge.style.background = '#16a34a';
    }
  }
}

// ── Navigation ────────────────────────────────────────────────────────────────

function showPage(name) {
  if (currentRole === 'patient' && (name === 'catalogue' || name === 'logs')) {
    if (currentPatientUser) { showDetail(currentPatientUser.id); }
    else { _activatePage('patients'); loadPatients(); }
    return;
  }
  _activatePage(name);
  if (name === 'patients')  loadPatients();
  if (name === 'catalogue') { loadCataloguePhentypes(); loadProtocols(); loadRules(); loadUsers(); }
  if (name === 'logs')      loadLogs();
}

function showDetail(patientId) {
  document.querySelectorAll('.page').forEach(function (p) { p.classList.remove('active'); });
  document.querySelectorAll('nav a').forEach(function (a) { a.classList.remove('active'); });
  document.getElementById('page-detail').classList.add('active');
  loadPatientDetail(patientId);
  applyRole();
}

function _activatePage(name) {
  document.querySelectorAll('.page').forEach(function (p) { p.classList.remove('active'); });
  document.querySelectorAll('nav a').forEach(function (a) { a.classList.remove('active'); });
  document.getElementById('page-' + name).classList.add('active');
  var navEl = document.getElementById('nav-' + name);
  if (navEl) navEl.classList.add('active');
}
