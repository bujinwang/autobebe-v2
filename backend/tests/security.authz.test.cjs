'use strict';
/**
 * Security regression tests for the AutoBebe backend.
 *
 * Run locally against a THROWAWAY database only:
 *   DATABASE_URL="postgresql://bujin@127.0.0.1:5432/autobebe_sec_test?schema=public" \
 *     node --test tests/security.authz.test.cjs
 *
 * Covers:
 *   - origin-secret gate (Cloudflare -> Fly origin check)
 *   - authentication baseline (missing token, forged alg:none JWT)
 *   - role guards that already work (staff cannot create staff; clinic admin can list own staff)
 *   - A-01 missing function-level authorization + clinic scoping on /api/admin/patients
 *   - A-02 client-controlled clinicId / unscoped by-id access on /api/appointments
 *   - login rate limiter (50 / 60 s per IP) incl. X-Forwarded-For spoof attempt
 *   - reset-password limiter (5 / 15 min per IP)
 *
 * The A-01/A-02 tests describe the REQUIRED behaviour. On the current code they fail (red)
 * — that is intentional: they are the reproduction for the 2026-12-24 static-review findings.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const DB_URL =
  process.env.TEST_DATABASE_URL ||
  'postgresql://bujin@127.0.0.1:5432/autobebe_sec_test?schema=public';

// Safety rail: never point these tests at production or any non-throwaway database.
assert.match(DB_URL, /autobebe_sec_test/, 'Refusing to run: TEST_DATABASE_URL must target autobebe_sec_test');
assert.match(DB_URL, /@(127\.0\.0\.1|localhost)[:/]/, 'Refusing to run: database must be local');

process.env.NODE_ENV = 'production'; // same as prod: Swagger disabled
process.env.DATABASE_URL = DB_URL;
process.env.JWT_SECRET = 'security-test-only-jwt-secret';
process.env.ORIGIN_SECRET = 'security-test-only-origin-secret';
process.env.MEDICAL_AI_API_KEY = 'test-only';
process.env.MEDICAL_AI_URL = 'https://example.invalid';

const ORIGIN = { 'x-origin-secret': process.env.ORIGIN_SECRET, Origin: 'https://www.autobebesys.com' };

let server;
let base;
let prisma;
const tokens = {};
const fx = {};

function b64u(obj) {
  return Buffer.from(JSON.stringify(obj)).toString('base64url');
}

function forgedNoneJwt() {
  const header = b64u({ alg: 'none', typ: 'JWT' });
  const payload = b64u({
    userId: 1, email: 'forged@example.invalid', role: 'SUPER_ADMIN', clinicId: 'clinic-001',
    exp: Math.floor(Date.now() / 1000) + 3600,
  });
  return `${header}.${payload}.`;
}

function api(pathname, opts = {}) {
  const headers = { ...ORIGIN, ...(opts.headers || {}) };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  return fetch(base + pathname, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    redirect: 'manual',
  });
}

async function login(email, password) {
  const res = await api('/api/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(res.status, 200, `login ${email} -> ${res.status}`);
  return (await res.json()).token;
}

before(async () => {
  const app = require('../dist/app').default;
  const { PrismaClient } = require('@prisma/client');
  prisma = new PrismaClient();

  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  base = `http://127.0.0.1:${server.address().port}`;
  assert.match(base, /^http:\/\/127\.0\.0\.1:/, 'server must listen on loopback only');

  // Fixtures: one patient per clinic, one appointment in clinic-001 (all in the throwaway DB).
  let p1 = await prisma.patient.findFirst({ where: { phone: '7805550101' } });
  if (!p1) {
    p1 = await prisma.patient.create({
      data: { name: 'SecTest Patient Clinic1', phone: '7805550101', email: 'sectest1@example.invalid', clinicId: 'clinic-001' },
    });
  }
  let p2 = await prisma.patient.findFirst({ where: { phone: '7805550202' } });
  if (!p2) {
    p2 = await prisma.patient.create({
      data: { name: 'SecTest Patient Clinic2', phone: '7805550202', email: 'sectest2@example.invalid', clinicId: 'clinic-002' },
    });
  }
  let a1 = await prisma.appointment.findFirst({ where: { purposeOfVisit: 'SecTest fixture' } });
  if (!a1) {
    a1 = await prisma.appointment.create({
      data: {
        patientId: p1.id, clinicId: 'clinic-001', appointmentDate: new Date('2027-01-15T17:00:00Z'),
        status: 'SCHEDULED', followUpQuestions: '', followUpAnswers: '', possibleTreatments: '',
        suggestedPrescriptions: '', purposeOfVisit: 'SecTest fixture',
      },
    });
  }
  Object.assign(fx, { patientClinic1: p1, patientClinic2: p2, appointmentClinic1: a1 });

  // Dedicated throwaway users with a runtime-only password so these regression
  // fixtures never embed the retired seed credentials or any shared default.
  const fixturePassword = crypto.randomBytes(24).toString('base64url');
  const fixturePasswordHash = await bcrypt.hash(fixturePassword, 10);
  const fixtureUsers = [
    { key: 'staff2', email: 'sectest-staff2@example.invalid', name: 'SecTest Staff 2', role: 'STAFF', clinicId: 'clinic-002' },
    { key: 'admin2', email: 'sectest-admin2@example.invalid', name: 'SecTest Admin 2', role: 'CLINIC_ADMIN', clinicId: 'clinic-002' },
    { key: 'staff1', email: 'sectest-staff1@example.invalid', name: 'SecTest Staff 1', role: 'STAFF', clinicId: 'clinic-001' },
  ];
  for (const { key, ...fixtureUser } of fixtureUsers) {
    await prisma.user.upsert({
      where: { email: fixtureUser.email },
      update: { password: fixturePasswordHash, role: fixtureUser.role, clinicId: fixtureUser.clinicId, isActive: true },
      create: { ...fixtureUser, password: fixturePasswordHash },
    });
    tokens[key] = await login(fixtureUser.email, fixturePassword);
  }
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (prisma) await prisma.$disconnect();
});

test('origin gate: request without x-origin-secret is rejected (403)', async () => {
  const res = await fetch(`${base}/api/clinics/selection`, { headers: { Origin: 'https://www.autobebesys.com' } });
  assert.equal(res.status, 403);
  assert.deepEqual(await res.json(), { error: 'Forbidden' });
});

test('auth baseline: protected route without token -> 401', async () => {
  const res = await api('/api/admin/patients');
  assert.equal(res.status, 401);
  assert.deepEqual(await res.json(), { message: 'No token provided' });
});

test('auth baseline: forged alg=none JWT -> 401', async () => {
  const res = await api('/api/admin/patients', { token: forgedNoneJwt() });
  assert.equal(res.status, 401);
  assert.deepEqual(await res.json(), { message: 'Invalid token' });
});

test('malformed JSON returns a generic 400 and hides parser internals', async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { ...ORIGIN, 'Content-Type': 'application/json' },
    body: '{bad json',
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.deepEqual(body, { success: false, error: { message: 'Invalid JSON body' } });
  const raw = JSON.stringify(body);
  assert.doesNotMatch(raw, /Expected property|position|SyntaxError|stack/i);
});

test('role guards work: STAFF cannot create staff and PATIENT cannot list patients -> 403', async () => {
  const res = await api('/api/staff', {
    method: 'POST', token: tokens.staff2,
    body: { email: 'sectest-new@example.invalid', name: 'SecTest', password: 'SecTest-Pass-123!', role: 'STAFF', clinicId: 'clinic-002' },
  });
  assert.equal(res.status, 403);

  // Non-staff roles must be rejected by the route-level staff guard even when
  // their token carries a clinicId that the controller could otherwise scope to.
  const patientToken = jwt.sign(
    { userId: 999999, email: 'sectest-patient@example.invalid', role: 'PATIENT', clinicId: 'clinic-002' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );
  const patientsRes = await api('/api/admin/patients', { token: patientToken });
  assert.equal(patientsRes.status, 403, 'PATIENT must not access the staff patient list');
});

test('legit access: CLINIC_ADMIN can list own clinic staff -> 200', async () => {
  const res = await api('/api/staff?clinicId=clinic-002', { token: tokens.admin2 });
  assert.equal(res.status, 200);
  const staff = await res.json();
  assert.ok(Array.isArray(staff));
  assert.ok(staff.every(s => s.clinicId === 'clinic-002'), 'all returned staff must belong to clinic-002');
});

test('A-01: STAFF of clinic-002 must only see patients of clinic-002', async () => {
  const res = await api('/api/admin/patients', { token: tokens.staff2 });
  assert.equal(res.status, 200);
  const patients = await res.json();
  const foreign = patients.filter(p => p.clinicId !== 'clinic-002');
  assert.deepEqual(
    foreign.map(p => ({ id: p.id, clinicId: p.clinicId })),
    [],
    'GET /api/admin/patients leaked patients from other clinics to a clinic-002 STAFF token',
  );
});

test('A-01: STAFF of clinic-002 must not read a clinic-001 patient by id', async () => {
  const res = await api(`/api/admin/patients/${fx.patientClinic1.id}`, { token: tokens.staff2 });
  assert.ok([403, 404].includes(res.status),
    `expected 403/404, got ${res.status} ${JSON.stringify(await res.json().catch(() => null))}`);
});

test('A-02: STAFF must not list another clinic appointments via clinicId query', async () => {
  const res = await api('/api/appointments?clinicId=clinic-001', { token: tokens.staff2 });
  if (res.status === 200) {
    const list = await res.json();
    assert.equal(list.length, 0, `clinic-001 appointments were returned to a clinic-002 STAFF token: ${list.length} row(s)`);
  } else {
    assert.ok([403, 404].includes(res.status), `expected 403/404 or empty list, got ${res.status}`);
  }
});

test('A-02: STAFF must not read a clinic-001 appointment by id', async () => {
  const res = await api(`/api/appointments/${fx.appointmentClinic1.id}`, { token: tokens.staff2 });
  assert.ok([403, 404].includes(res.status),
    `expected 403/404, got ${res.status} ${JSON.stringify(await res.json().catch(() => null))}`);
});

test('A-02 baseline: STAFF can list own clinic appointments via clinicId query -> 200', async () => {
  const res = await api('/api/appointments?clinicId=clinic-002', { token: tokens.staff2 });
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(await res.json()));
});

test('login limiter: brute force is throttled (max 50 per window) and X-Forwarded-For does not bypass it', async () => {
  let first429At = null;
  let lastStatus = null;
  let limitHeader = null;
  for (let i = 1; i <= 60; i++) {
    const res = await api('/api/auth/login', {
      method: 'POST', body: { email: 'rate-limit-probe@example.invalid', password: `wrong-${i}` },
    });
    lastStatus = res.status;
    if (i === 1) limitHeader = res.headers.get('ratelimit-limit');
    if (res.status === 429 && first429At === null) {
      first429At = i;
      const body = await res.json();
      assert.deepEqual(body, { success: false, error: 'Too many requests, please try again later.' });
      break;
    }
    assert.ok([400, 401].includes(res.status), `unexpected status ${res.status} on attempt ${i}`);
  }
  assert.equal(limitHeader, '50', 'expected RateLimit-Limit: 50 on login responses');
  assert.ok(first429At !== null && first429At <= 50,
    `login limiter did not trigger within 50 attempts (first 429 at ${first429At}, last status ${lastStatus})`);

  // A spoofed X-Forwarded-For / X-Real-IP must not reset the limiter (trust proxy is off).
  const spoof = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'X-Forwarded-For': '203.0.113.7', 'X-Real-IP': '203.0.113.7' },
    body: { email: 'rate-limit-probe@example.invalid', password: 'wrong-spoof' },
  });
  assert.equal(spoof.status, 429, 'X-Forwarded-For spoofing bypassed the login rate limiter');
});

test('reset-password limiter: 5 attempts per window, 6th -> 429', async () => {
  const statuses = [];
  for (let i = 0; i < 6; i++) {
    const res = await api('/api/auth/reset-password', {
      method: 'POST', body: { token: `probe-invalid-${i}`, newPassword: 'SecTest-Pass-123!' },
    });
    statuses.push(res.status);
  }
  assert.deepEqual(statuses, [400, 400, 400, 400, 400, 429],
    `expected 5 x 400 then 429, got ${statuses.join(',')}`);
});
