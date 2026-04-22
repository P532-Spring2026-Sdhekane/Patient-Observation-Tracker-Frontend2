/**
 * api.js — HTTP client (Week 2 updated)
 *
 * Changes:
 *  C1: evaluateRulesApi returns richer RuleResult list
 *  C3: X-Acting-User header sent on all observation write calls
 *  C3: getUsers(), createUserApi(), undoCommandApi()
 *  C4: createPhenomenonApi accepts parentConceptId
 */

const BASE_URL = 'https://patient-observation-tracker-backend.onrender.com/api';

// Current acting user — set by the user-switcher in the nav (Change 3)
var currentActingUser = 'staff';

async function apiRequest(method, path, body, extraHeaders) {
  var opts = { method: method, headers: { 'Content-Type': 'application/json' } };
  if (extraHeaders) {
    Object.assign(opts.headers, extraHeaders);
  }
  if (body !== undefined) opts.body = JSON.stringify(body);
  var res  = await fetch(BASE_URL + path, opts);
  var data = await res.json();
  if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
  return data;
}

function actingUserHeader() {
  return { 'X-Acting-User': currentActingUser };
}

// ── Patients ──────────────────────────────────────────────────────────────────
function getPatients()       { return apiRequest('GET',  '/patients'); }
function getPatient(id)      { return apiRequest('GET',  '/patients/' + id); }
function createPatient(body) { return apiRequest('POST', '/patients', body, actingUserHeader()); }
function getObservations(pid){ return apiRequest('GET',  '/patients/' + pid + '/observations'); }
function evaluateRulesApi(pid){ return apiRequest('POST', '/patients/' + pid + '/evaluate'); }

// ── Observations (C3: pass X-Acting-User) ─────────────────────────────────────
function recordMeasurementApi(body) {
  return apiRequest('POST', '/observations/measurement', body, actingUserHeader());
}
function recordCategoryApi(body) {
  return apiRequest('POST', '/observations/category', body, actingUserHeader());
}
function rejectObservationApi(id, body) {
  return apiRequest('POST', '/observations/' + id + '/reject', body);
}

// ── Catalogue ─────────────────────────────────────────────────────────────────
function getPhenomenonTypes()              { return apiRequest('GET',  '/phenomenon-types'); }
function createPhenomenonTypeApi(body)     { return apiRequest('POST', '/phenomenon-types', body); }
function getPhenomena(typeId)              { return apiRequest('GET',  '/phenomenon-types/' + typeId + '/phenomena'); }

// C4: body may include parentConceptId
function createPhenomenonApi(typeId, body){ return apiRequest('POST', '/phenomenon-types/' + typeId + '/phenomena', body); }

function getProtocols()                    { return apiRequest('GET',  '/protocols'); }
function createProtocolApi(body)           { return apiRequest('POST', '/protocols', body); }
function getRules()                        { return apiRequest('GET',  '/rules'); }

// C1: body may include strategyType, weightsJson, threshold
function createRuleApi(body)               { return apiRequest('POST', '/rules', body); }

// ── Logs ──────────────────────────────────────────────────────────────────────
function getCommandLog()   { return apiRequest('GET',  '/command-log'); }
function getAuditLog()     { return apiRequest('GET',  '/audit-log'); }

// C3: undo a command
function undoCommandApi(entryId, username) {
  return apiRequest('POST', '/command-log/' + entryId + '/undo', { username: username });
}

// ── Users (C3) ────────────────────────────────────────────────────────────────
function getUsers()          { return apiRequest('GET',  '/users'); }
function createUserApi(body) { return apiRequest('POST', '/users', body); }
