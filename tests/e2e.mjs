// End-to-end behaviour trace.
//   npm test                         run against a fresh build of this project
//   BASE_URL=http://... node tests/e2e.mjs --trace out.json   run against any server
//
// Drives every user flow in a real browser against the mock API, asserts the
// outcome, and records each API call, redirect and storage change. The expected
// recording in baseline-trace.json was captured from the original (pre-redesign)
// frontend, so a pass means the UI still behaves the same way on the wire.
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { startMockApi, DEMO_PASSWORD } from './mock-api.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const API_PORT = Number(process.env.MOCK_PORT || 5055);
const API = `http://localhost:${API_PORT}/api`;
const EMAIL = { donor: 'donor@foodloop.test', ngo: 'ngo@foodloop.test', admin: 'admin@foodloop.test' };

const api = await startMockApi(API_PORT);
let previewServer;
let BASE = process.env.BASE_URL;
if (!BASE) {
  process.env.VITE_API_BASE_URL = API;
  await build({ root: here('..'), logLevel: 'error', build: { outDir: here('../node_modules/.e2e-dist'), emptyOutDir: true } });
  previewServer = await preview({ root: here('..'), logLevel: 'error', build: { outDir: here('../node_modules/.e2e-dist') }, preview: { port: 4179, strictPort: true } });
  BASE = 'http://localhost:4179';
}

const local = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'].find(existsSync);
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH || local ? { executablePath: process.env.CHROME_PATH || local } : { channel: 'chrome' }) });

const trace = [];
const errors = [];
let page;
let passed = 0;
const failures = [];

const newPage = async () => {
  if (page) await page.context().close();
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('dialog', (d) => d.accept());
  page.on('pageerror', (e) => errors.push(process.env.STACKS ? e.stack : String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|Auth error|ERR_/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => { window.print = () => { window.__printed = true; }; });
  await page.route(/nominatim\.openstreetmap\.org\/reverse/, (r) => r.fulfill({ json: { display_name: 'Reverse Street, Bengaluru' }, headers: { 'Access-Control-Allow-Origin': '*' } }));
  await page.route(/nominatim\.openstreetmap\.org\/search/, (r) => r.fulfill({ json: [{ lat: '12.9352', lon: '77.6245', display_name: 'Searched Place, Koramangala' }], headers: { 'Access-Control-Allow-Origin': '*' } }));
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
};

const normalise = (e) => JSON.parse(JSON.stringify(e, (k, v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v) ? '<datetime>' : v)));
const reset = () => fetch(`${API}/__reset`);

// Records what the flow did: ordered writes, the set of reads, final URL, storage.
const flow = async (name, fn) => {
  const only = process.env.ONLY;
  if (only && !name.includes(only)) return;
  await reset();
  await newPage();
  try {
    await fn();
    await page.waitForTimeout(250);
    const log = (await (await fetch(`${API}/__log`)).json()).map(normalise);
    trace.push({
      flow: name,
      writes: log.filter((e) => e.method !== 'GET'),
      reads: [...new Set(log.filter((e) => e.method === 'GET').map((e) => `${e.path} ${e.auth}`))].sort(),
      url: new URL(page.url()).pathname + new URL(page.url()).search,
      storage: normalise(await page.evaluate(() => {
        const out = {};
        for (const k of ['token', 'user', 'foodloop_notifications']) { const v = localStorage.getItem(k); out[k] = v && v.startsWith('{') ? JSON.parse(v) : v; }
        return out;
      })),
      adminDark: await page.evaluate(() => document.documentElement.classList.contains('admin-dark') && document.body.classList.contains('admin-dark'))
    });
    passed++;
    console.log(`  ok    ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`  FAIL  ${name}\n        ${String(e.message).split('\n').slice(0, 6).join('\n        ')}`);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/fail-${name.replace(/\W+/g, '-')}.png` }).catch(() => {});
  }
};

// --- helpers that work for native and custom controls
const go = async (p) => { await page.goto(BASE + p); await page.waitForTimeout(150); };
const btn = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' });
const text = (t) => page.getByText(t).first().waitFor();
const path = async (p) => page.waitForURL((u) => u.pathname === p);
const pick = async (locator, value, label) => {
  if ((await locator.evaluate((n) => n.tagName)) === 'SELECT') return locator.selectOption(value);
  await locator.click();
  return page.getByRole('option', { name: label }).first().click();
};
const selects = (scope = page.locator('main')) => scope.locator('select, [data-select]');
const confirmIfAsked = async () => {
  const d = page.locator('[role=alertdialog] [data-confirm]');
  if (await d.waitFor({ timeout: 700 }).then(() => true, () => false)) await d.click();
};
// Advances a stepped form until the target is visible. A one-page form needs no steps.
const reveal = async (target) => {
  for (let i = 0; i < 4 && !(await target.isVisible()); i++) {
    const next = page.getByRole('dialog').getByRole('button', { name: /^(Next|Continue)/ });
    if (!(await next.isVisible())) break;
    await next.click();
    await page.waitForTimeout(450);
  }
  await target.waitFor();
};
const signIn = async (who) => {
  await go('/auth');
  await page.locator('#email').fill(EMAIL[who]);
  await page.locator('#password').fill(DEMO_PASSWORD);
  await page.locator('form button[type=submit]').click();
  await path(who === 'admin' ? '/admin-dashboard' : '/');
  await page.waitForTimeout(1000); // let the landing page finish its first requests
};
const card = (name) => page.locator('article', { hasText: name }).first();
const row = (name) => page.locator('tr', { hasText: name }).first();

console.log(`\nFoodLoop behaviour trace -> ${BASE}\n`);

await flow('guest home, FAQ and calls to action', async () => {
  await go('/');
  await text(/Turn surplus food into/i);
  await btn('How quickly does food need to be picked up?').click();
  await text(/exact pickup deadline/);
  await page.getByRole('link', { name: 'Donate Food' }).first().click();
  await path('/auth');
});

await flow('guests are redirected from protected routes', async () => {
  for (const p of ['/provider', '/donor-dashboard', '/ngo', '/receiver-dashboard', '/tracking', '/analytics', '/profile', '/admin-dashboard']) { await go(p); await path('/auth'); }
  await go('/does-not-exist');
  await path('/');
});

await flow('login validation and server error', async () => {
  await go('/auth');
  const submit = page.locator('form button[type=submit]');
  await submit.click();
  await text('Email address is required');
  await text('Password is required');
  await page.locator('#email').fill('nope');
  await page.locator('#password').fill('x');
  await submit.click();
  await text('Enter a valid email address');
  await page.locator('#email').fill(EMAIL.donor);
  await submit.click();
  await text('Invalid email or password');
});

await flow('register validation', async () => {
  await go('/register');
  await page.locator('form button[type=submit]').click();
  await text('Name is required');
  await btn(/^NGO/).click();
  await page.locator('#email').fill('a@b.co');
  await page.locator('#password').fill('short');
  await page.locator('form button[type=submit]').click();
  await text('Organisation name is required');
  await text('Password must be at least 8 characters');
});

await flow('register NGO signs in automatically', async () => {
  await go('/auth');
  await btn('Register').click();
  await btn(/^NGO/).click();
  await page.locator('#name').fill('  New Shelter ');
  await page.locator('#phone').fill('+91 1');
  await pick(page.locator('#accountType'), 'INDIVIDUAL', 'Individual Receiver');
  await page.locator('#email').fill('new@foodloop.test');
  await page.locator('#password').fill('long-enough');
  await page.locator('form button[type=submit]').click();
  await path('/');
});

await flow('register provider', async () => {
  await go('/register');
  await page.locator('#name').fill('New Hotel');
  await pick(page.locator('#accountType'), 'HOTEL', 'Hotel');
  await page.locator('#email').fill('hotel@foodloop.test');
  await page.locator('#password').fill('long-enough');
  await page.locator('form button[type=submit]').click();
  await path('/');
});

await flow('donor login, role guard, sign out', async () => {
  await signIn('donor');
  await go('/ngo'); await path('/');
  await go('/admin-dashboard'); await path('/');
  await go('/auth'); await path('/');
  await page.getByRole('button', { name: 'Sign out' }).first().click();
  await path('/auth');
});

await flow('donor approves and rejects claims', async () => {
  await signIn('donor');
  await go('/provider');
  await text('Incoming Claims & Requests');
  await btn('Approve').first().click();
  await page.waitForTimeout(700);
  await btn('Reject').first().click();
  await page.waitForTimeout(700);
  assert.equal(await btn('Approve').count(), 0);
});

await flow('donor filters and searches listings', async () => {
  await signIn('donor');
  await go('/provider');
  await card('Veg Biryani Trays').waitFor();
  await btn(/^Completed \(/).click();
  await card('Orange Juice').waitFor();
  await page.waitForTimeout(600);
  assert.equal(await page.locator('article:visible').count(), 1);
  await btn(/^All \(/).click();
  await page.getByPlaceholder(/Filter listings/).fill('whitefield');
  await page.waitForTimeout(700);
  assert.equal(await page.locator('article:visible').count(), 1);
  await btn('Refresh').first().click();
});

await flow('donor posts a donation with photo, map pin and preset', async () => {
  await signIn('donor');
  await go('/provider');
  await btn('Add donation').first().click();
  const d = page.getByRole('dialog');
  await d.locator('[name=food_name]').fill('Test Thali');
  await pick(d.locator('#category_id'), '4', /Bakery & Pastry/);
  await d.locator('[name=quantity_available]').fill('12.5');
  await pick(selects(d).nth(1), 'KG', 'KG');
  const photo = d.locator('#food_photo');
  const loc = d.locator('#donor_location');
  const preset = d.getByRole('button', { name: /\+6h/ });
  const desc = d.locator('[name=description]');
  const setPhoto = () => photo.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgo=', 'base64') });
  await setPhoto();
  await reveal(loc);
  await d.getByRole('button', { name: 'Select on Map' }).click();
  await page.getByText('Reverse Street, Bengaluru').first().waitFor();
  await page.waitForTimeout(500);
  await page.getByPlaceholder(/Search street/).fill('koramangala');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await text('Searched Place, Koramangala');
  await page.getByRole('button', { name: /Confirm & Use This Location/ }).click();
  await page.waitForTimeout(500);
  assert.equal(await loc.inputValue(), 'Searched Place, Koramangala');
  await reveal(preset);
  await preset.click();
  await reveal(desc);
  await desc.fill('Keep warm');
  await d.getByRole('button', { name: 'Submit Donation' }).click();
  await text('Donation submitted for review');
  await card('Test Thali').waitFor();
});

await flow('donor date rules are enforced', async () => {
  await signIn('donor');
  await go('/provider');
  await btn('Add donation').first().click();
  const d = page.getByRole('dialog');
  await d.locator('[name=food_name]').fill('Bad dates');
  await d.locator('[name=quantity_available]').fill('1');
  await reveal(d.locator('#donor_location'));
  await d.locator('#donor_location').fill('Somewhere');
  await reveal(d.locator('#prepared_at'));
  await d.locator('#prepared_at').fill('2030-01-01T10:00');
  await d.locator('#expiry_at').fill('2030-01-01T09:00');
  await d.locator('#pickup_deadline').fill('2020-01-01T09:00');
  await reveal(d.getByRole('button', { name: 'Submit Donation' }));
  await d.getByRole('button', { name: 'Submit Donation' }).click();
  await text('Pickup deadline must be in the future');
  await d.locator('#pickup_deadline').fill('2030-01-01T09:00');
  await d.getByRole('button', { name: 'Submit Donation' }).click();
  await text(/Expiry must be after preparation/);
  await d.getByRole('button', { name: 'Cancel' }).click();
});

await flow('donor removes a donation after confirming', async () => {
  await signIn('donor');
  await go('/provider');
  await card('Sourdough').getByRole('button', { name: 'Remove donation' }).click();
  await btn('Keep donation').click();
  await page.waitForTimeout(500);
  await card('Sourdough').getByRole('button', { name: 'Remove donation' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Remove donation' }).click();
  await page.waitForTimeout(800);
  assert.equal(await card('Sourdough').getByRole('button', { name: 'Remove donation' }).count(), 0);
});

await flow('donor report prints, map viewer opens', async () => {
  await signIn('donor');
  await go('/provider');
  await btn('Export Report').click();
  await text('Donation Impact Summary');
  await btn('Print Certificate').click();
  assert.equal(await page.evaluate(() => window.__printed), true);
  await btn('Close').last().click();
  await page.waitForTimeout(500);
  await card('Veg Biryani').getByRole('button', { name: 'View on Map' }).click();
  await text(/Pickup Location: Veg Biryani Trays/);
  await page.waitForTimeout(800);
  await btn('Cancel').last().click();
});

await flow('donor impact page and share', async () => {
  await signIn('donor');
  await go('/analytics');
  await text('Fulfillment Efficiency');
  await btn('Share Impact').click();
  await text('Impact Copied!');
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /rescued over 15 meals and avoided 38kg/);
});

await flow('profile save, validation, toggles, map and sign out', async () => {
  await signIn('donor');
  await go('/profile');
  await page.locator('#displayName').fill('A');
  await btn('Save Profile Changes').click();
  await text('Name must be at least 2 characters');
  await page.locator('#displayName').fill('Greener Bakery');
  await page.locator('#phone').fill('+91 5');
  await btn('Select on Map').click();
  await page.waitForTimeout(800);
  await btn('Indiranagar').click();
  await page.waitForTimeout(400);
  await page.getByText('Reverse Street, Bengaluru').first().waitFor();
  await page.getByRole('button', { name: /Confirm & Use This Location/ }).click();
  await page.waitForTimeout(500);
  await btn('Save Profile Changes').click();
  await text('Profile updated successfully');
  const boxes = page.locator('input[type=checkbox]');
  for (const i of [0, 2]) await boxes.nth(i).evaluate((n) => n.click());
});

await flow('profile sign out', async () => {
  await signIn('ngo');
  await go('/profile');
  await btn('Sign Out from FoodLoop').click();
  await path('/auth');
});

await flow('receiver home feed, filters and sorting', async () => {
  await signIn('ngo');
  await text('Urgent Food Available for Pickup');
  await go('/ngo');
  await card('Veg Biryani Trays').waitFor();
  assert.match(await page.locator('article').first().innerText(), /Veg Biryani/);
  await pick(page.locator('#sortBy'), 'newest', /Newest Listed/);
  await page.waitForTimeout(600);
  assert.match(await page.locator('article').first().innerText(), /Mixed Fruit/);
  await pick(page.locator('#location'), 'Koramangala, Bengaluru', 'Koramangala, Bengaluru');
  await page.waitForTimeout(700);
  assert.equal(await page.locator('article:visible').count(), 1);
  await btn('Reset filters').click();
  await btn('Under 6h (Urgent)').click();
  await page.waitForTimeout(700);
  assert.equal(await page.locator('article:visible').count(), 2);
  await page.locator('#q').fill('zzz');
  await text('No donations match your filters');
  await btn('Clear All Filters').click();
  await card('Mixed Fruit').waitFor();
});

await flow('receiver claims food', async () => {
  await signIn('ngo');
  await go('/ngo');
  await card('Veg Biryani').getByRole('button', { name: 'Claim Food' }).click();
  const d = page.getByRole('dialog');
  await d.getByRole('button', { name: '50% (Half)' }).click();
  assert.equal(await d.locator('input[type=number]').inputValue(), '20');
  await pick(d.locator('#claim_pickup_eta'), 'Within 30 mins', /Within 30 mins/);
  await d.locator('#claim_receiver_phone').fill('+91 77');
  await d.getByRole('button', { name: 'Confirm Claim Request' }).click();
  await text('Claim request submitted');
  await page.waitForTimeout(1800);
  assert.equal(await page.getByRole('dialog').count(), 0);
});

await flow('receiver details modal and cancel', async () => {
  await signIn('ngo');
  await go('/ngo');
  await card('Sourdough').getByRole('button', { name: 'Details' }).click();
  const d = page.getByRole('dialog');
  await d.getByRole('button', { name: '25%' }).click();
  assert.equal(await d.locator('input[type=number]').inputValue(), '6');
  await d.getByRole('button', { name: 'Cancel' }).click();
});

await flow('tracking pickup, delivery and tabs', async () => {
  await signIn('ngo');
  await go('/tracking');
  await text('Paneer Wraps');
  await btn('Confirm Pickup').first().click();
  await page.waitForTimeout(700);
  await btn('Mark Delivered & Distributed').first().click();
  await page.waitForTimeout(700);
  await btn(/^Delivered \(2\)/).click();
  await btn(/^Active \(3\)/).click();
  await btn(/^All \(5\)/).click();
  await go('/analytics');
  await text('Fulfillment Efficiency');
});

await flow('admin overview and dark theme', async () => {
  await signIn('admin');
  await text('Platform Analytics');
  await go('/'); await path('/admin-dashboard');
  await btn('Refresh').first().click();
  await go('/analytics');
  await text('Fulfillment Efficiency');
});

await flow('admin manages users', async () => {
  await signIn('admin');
  await btn('Manage Users').click();
  await row('Green Bakery').waitFor();
  await row('Green Bakery').getByRole('button', { name: 'Suspend' }).click();
  await confirmIfAsked();
  await row('Green Bakery').getByRole('button', { name: 'Reactivate' }).waitFor();
  await row('Green Bakery').getByRole('button', { name: 'Reactivate' }).click();
  await confirmIfAsked();
  await row('Green Bakery').getByRole('button', { name: 'Deactivate' }).waitFor();
  await page.waitForTimeout(400);
  await row('Hope Community').getByRole('button', { name: 'Deactivate' }).click();
  await confirmIfAsked();
  await row('Hope Community').getByRole('button', { name: 'Reactivate' }).waitFor();
  await page.waitForTimeout(400);
  await pick(selects().nth(0), 'DONOR', 'Donors');
  await page.waitForTimeout(400);
  await pick(selects().nth(1), 'ACTIVE', 'Active');
  await page.waitForTimeout(400);
  await page.getByPlaceholder(/Search by name/).fill('bakery');
  await btn('Filter').click();
  await page.waitForTimeout(400);
});

await flow('admin pagination', async () => {
  await signIn('admin');
  await btn('Manage Users').click();
  await row('Green Bakery').waitFor();
  const pager = page.getByText(/Page 1 of 3/).first();
  await pager.waitFor();
  const pagerButtons = pager.locator('xpath=ancestor-or-self::*[.//button][1]').locator('button');
  await pagerButtons.last().click();
  await page.getByText(/Page 2 of 3/).first().waitFor();
  await row('Partner 12').waitFor();
});

await flow('admin creates a user', async () => {
  await signIn('admin');
  await btn('Manage Users').click();
  await btn('Add User').click();
  const form = page.locator('form', { hasText: 'Full Name' });
  await form.locator('input[type=text]').fill('Made By Admin');
  await form.locator('input[type=email]').fill('made@foodloop.test');
  await form.locator('input[type=password]').fill('long-enough');
  await pick(selects(form).nth(0), 'DONOR', 'Donor (Provider)');
  await pick(selects(form).nth(1), 'HOTEL', 'Hotel');
  await btn('Create').click();
  await text('User created successfully!');
  await row('Made By Admin').waitFor();
});

await flow('admin moderates listings', async () => {
  await signIn('admin');
  await btn('Food Listings').click();
  await row('Garden Salad').getByRole('button', { name: 'Approve' }).click();
  await row('Garden Salad').waitFor({ state: 'detached' });
  await row('Dal and Rice').getByRole('button', { name: 'Reject' }).click();
  await row('Dal and Rice').waitFor({ state: 'detached' });
  await row('Day-old Pastries').getByRole('button').last().click();
  await confirmIfAsked();
  await text('No food listings found');
  await pick(selects().nth(0), '', 'All Statuses');
  await row('Orange Juice').waitFor();
  await page.getByPlaceholder(/Search food/).fill('juice');
  await page.waitForTimeout(500);
  await btn('Refresh').first().click();
});

await flow('admin oversees requests', async () => {
  await signIn('admin');
  await btn('Food Requests').click();
  await row('Veg Biryani').getByRole('button', { name: 'Approve' }).click();
  await page.waitForTimeout(600);
  await row('Sourdough').getByRole('button', { name: 'Reject' }).click();
  await page.waitForTimeout(600);
  await pick(selects().nth(0), 'COMPLETED', 'Completed');
  await page.waitForTimeout(500);
  await page.getByPlaceholder(/Search requests/).fill('juice');
  await btn('Filter').click();
  await page.waitForTimeout(300);
});

await flow('admin sign out clears dark theme', async () => {
  await signIn('admin');
  await text('Platform Analytics');
  await page.getByRole('button', { name: 'Sign out' }).first().click();
  await path('/auth');
});

await flow('expired session is cleared and redirected', async () => {
  await go('/');
  await page.evaluate(() => { localStorage.setItem('token', 'expired'); localStorage.setItem('user', JSON.stringify({ role: 'DONOR', name: 'X' })); });
  await go('/provider');
  await path('/auth');
});

await browser.close();
await previewServer?.close();
api.close();
api.closeAllConnections?.();

const out = arg('--trace');
if (out) writeFileSync(out, JSON.stringify(trace, null, 2) + '\n');

const baselineFile = here('./baseline-trace.json');
let diffs = 0;
if (!process.env.ONLY && existsSync(baselineFile) && !process.argv.includes('--no-compare')) {
  console.log('\nComparing with the original frontend\n');
  for (const expected of JSON.parse(readFileSync(baselineFile, 'utf8'))) {
    const actual = trace.find((t) => t.flow === expected.flow);
    try { assert.deepEqual(actual, expected); console.log(`  same  ${expected.flow}`); } catch (e) { diffs++; console.log(`  DIFF  ${expected.flow}\n${e.message.split('\n').slice(0, 40).join('\n')}`); }
  }
}
if (errors.length) console.log(`\nConsole errors:\n  ${[...new Set(errors)].join('\n  ')}`);
console.log(`\n${passed} passed, ${failures.length} failed, ${diffs} behaviour differences, ${errors.length} console errors\n`);
process.exit(failures.length || diffs || errors.length ? 1 : 0);
