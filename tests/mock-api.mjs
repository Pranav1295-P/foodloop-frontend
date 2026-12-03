// Dependency-free stand-in for the FoodLoop backend, used by `npm test` and by
// anyone who wants to explore the UI without the real server.
//   node tests/mock-api.mjs            -> http://localhost:5055/api
// It implements only the endpoints the frontend calls and keeps data in memory.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HOUR = 3600_000;
const iso = (h) => new Date(Date.now() + h * HOUR).toISOString();
const photo = readFileSync(fileURLToPath(new URL('../src/assets/hero-food.jpg', import.meta.url)));

// Throwaway accounts that exist only inside this mock.
export const DEMO_PASSWORD = 'demo-password';

function seed() {
  const users = [
    { user_id: 1, name: 'Green Bakery', email: 'donor@foodloop.test', phone: '+91 90000 00001', role: 'DONOR', account_type: 'RESTAURANT', account_status: 'ACTIVE', address: '12 MG Road, Bengaluru', created_at: '2026-01-10T09:00:00Z' },
    { user_id: 2, name: 'Hope Community Meals', email: 'ngo@foodloop.test', phone: '+91 90000 00002', role: 'RECEIVER', account_type: 'NGO', account_status: 'ACTIVE', address: '4 Church Street, Bengaluru', created_at: '2026-02-01T09:00:00Z' },
    { user_id: 3, name: 'Platform Admin', email: 'admin@foodloop.test', phone: '', role: 'ADMIN', account_type: 'INDIVIDUAL', account_status: 'ACTIVE', address: '', created_at: '2026-01-01T09:00:00Z' },
    { user_id: 4, name: 'Suspended Cafe', email: 'cafe@foodloop.test', phone: '', role: 'DONOR', account_type: 'RESTAURANT', account_status: 'SUSPENDED', address: '', created_at: '2026-03-01T09:00:00Z' }
  ];
  for (let i = 5; i <= 24; i++) {
    users.push({ user_id: i, name: `Partner ${i}`, email: `partner${i}@foodloop.test`, phone: '', role: i % 2 ? 'DONOR' : 'RECEIVER', account_type: 'INDIVIDUAL', account_status: 'ACTIVE', address: i % 3 ? `${i} Residency Road, Bengaluru` : '', created_at: '2026-04-01T09:00:00Z' });
  }
  const f = (food_id, food_name, quantity_available, unit, location, hours, status, extra = {}) => ({
    food_id, food_name, quantity_available, available_quantity: quantity_available, unit, location,
    prepared_at: iso(-2), expiry_at: iso(hours), pickup_deadline: iso(hours - 0.5), status, donor_id: 1, donor_name: 'Green Bakery', ...extra
  });
  const food = [
    f(101, 'Veg Biryani Trays', 40, 'PORTIONS', 'Indiranagar, Bengaluru', 1.4, 'AVAILABLE', { description: 'Packed hot, contains dairy.', image_url: '/uploads/food.jpg' }),
    f(102, 'Sourdough Loaves', 24, 'PACKETS', 'Koramangala, Bengaluru', 5, 'AVAILABLE', { description: 'Baked this morning.' }),
    f(103, 'Mixed Fruit Crates', 18, 'KG', 'Whitefield, Bengaluru', 22, 'AVAILABLE', { donor_name: 'Fresh Mart', image_url: '/uploads/food.jpg' }),
    f(104, 'Paneer Wraps', 60, 'BOXES', 'Jayanagar, Bengaluru', 40, 'RESERVED'),
    f(105, 'Orange Juice', 30, 'LITRES', 'Indiranagar, Bengaluru', 70, 'COMPLETED'),
    f(106, 'Garden Salad Bowls', 25, 'PORTIONS', 'MG Road, Bengaluru', 8, 'PENDING_APPROVAL'),
    f(107, 'Dal and Rice', 80, 'PORTIONS', 'MG Road, Bengaluru', 9, 'PENDING_APPROVAL'),
    f(108, 'Day-old Pastries', 15, 'BOXES', 'Koramangala, Bengaluru', 10, 'PENDING_APPROVAL')
  ];
  const r = (request_id, food_name, quantity_requested, unit, request_status, extra = {}) => ({
    request_id, food_name, quantity_requested, unit, request_status, request_date: iso(-3), food_id: 101,
    receiver_id: 2, receiver_name: 'Hope Community Meals', receiver_email: 'ngo@foodloop.test', receiver_phone: '+91 90000 00002',
    receiver_address: '4 Church Street, Bengaluru (ETA: Within 1 hour)', donor_name: 'Green Bakery', donor_phone: '+91 90000 00001',
    location: 'Indiranagar, Bengaluru', ...extra
  });
  const requests = [
    r(201, 'Veg Biryani Trays', 20, 'PORTIONS', 'PENDING'),
    r(202, 'Sourdough Loaves', 10, 'PACKETS', 'PENDING'),
    r(203, 'Paneer Wraps', 30, 'BOXES', 'APPROVED'),
    r(204, 'Orange Juice', 30, 'LITRES', 'COMPLETED', { completed_at: iso(-20), picked_up_at: iso(-22), quantity_donated: 30 }),
    r(205, 'Mixed Fruit Crates', 8, 'KG', 'APPROVED', { picked_up_at: iso(-1) })
  ];
  return { users, food, requests, nextId: 900, log: [] };
}

let db = seed();

const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, {
    'Content-Type': type,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS'
  });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};
const publicUser = (u) => ({ ...u });
const page = (rows, q) => {
  const p = Number(q.get('page') || 1);
  const limit = Number(q.get('limit') || 10);
  return { rows: rows.slice((p - 1) * limit, p * limit), totalPages: Math.max(1, Math.ceil(rows.length / limit)), total: rows.length };
};
const has = (v, q) => String(v || '').toLowerCase().includes(q.toLowerCase());

async function handle(req, res) {
  if (req.method === 'OPTIONS') return send(res, 204, '');
  const url = new URL(req.url, 'http://x');
  const path = url.pathname.replace(/^\/api/, '');
  const q = url.searchParams;

  if (path === '/uploads/food.jpg') return send(res, 200, photo, 'image/jpeg');
  if (path === '/__log') return send(res, 200, db.log);
  if (path === '/__reset') { db = seed(); return send(res, 200, { ok: true }); }

  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks);
  const isJson = (req.headers['content-type'] || '').includes('application/json');
  let body = {};
  if (raw.length && isJson) { try { body = JSON.parse(raw.toString()); } catch { body = {}; } }
  const auth = req.headers.authorization || '';
  db.log.push({ method: req.method, path: path + url.search, auth, contentType: raw.length ? req.headers['content-type'] : undefined, body: isJson ? body : raw.length ? `<binary ${raw.length}>` : undefined });

  const delay = Number(process.env.MOCK_DELAY || 60);
  await new Promise((r) => setTimeout(r, delay));

  // --- public
  if (req.method === 'POST' && path === '/auth/login') {
    const u = db.users.find((x) => x.email === body.email);
    if (!u || body.password !== (u.password || DEMO_PASSWORD)) return send(res, 401, { message: 'Invalid email or password' });
    return send(res, 200, { token: `mock-${u.user_id}`, user: publicUser({ ...u, password: undefined }) });
  }
  if (req.method === 'POST' && path === '/auth/register') {
    if (db.users.some((x) => x.email === body.email)) return send(res, 409, { message: 'Email already registered' });
    db.users.push({ ...body, user_id: db.nextId++, account_status: 'ACTIVE', created_at: new Date().toISOString() });
    return send(res, 201, { message: 'Registration successful' });
  }

  const me = db.users.find((u) => `Bearer mock-${u.user_id}` === auth);
  if (!me) return send(res, 401, { message: 'Session expired' });

  // --- profile
  if (path === '/auth/profile') {
    if (req.method === 'PATCH') Object.assign(me, body);
    return send(res, 200, { message: 'Profile updated successfully', user: publicUser({ ...me, password: undefined }) });
  }

  // --- food
  if (req.method === 'GET' && path === '/food') return send(res, 200, { food: db.food.filter((f) => f.status === 'AVAILABLE') });
  if (req.method === 'GET' && path === '/food/mine') return send(res, 200, { food: db.food.filter((f) => f.donor_id === me.user_id) });
  if (req.method === 'GET' && path === '/food/donor-requests') return send(res, 200, { requests: me.user_id === 1 ? db.requests : [] });
  if (req.method === 'GET' && path === '/food/my-requests') return send(res, 200, { requests: db.requests.filter((r) => r.receiver_id === me.user_id) });
  if (path === '/food/images') return send(res, req.method === 'POST' ? 201 : 200, { image_url: '/uploads/food.jpg' });
  if (req.method === 'POST' && path === '/food') {
    db.food.unshift({ ...body, food_id: db.nextId++, available_quantity: body.quantity_available, status: 'PENDING_APPROVAL', donor_id: me.user_id, donor_name: me.name });
    return send(res, 201, { message: 'Donation submitted for review' });
  }
  if (req.method === 'POST' && path === '/food/request') {
    const item = db.food.find((f) => f.food_id === body.food_id);
    db.requests.unshift({ ...body, request_id: db.nextId++, food_name: item?.food_name, unit: item?.unit, location: item?.location, request_status: 'PENDING', request_date: new Date().toISOString(), receiver_id: me.user_id, donor_name: item?.donor_name });
    return send(res, 201, { message: 'Claim request submitted' });
  }
  let m;
  if ((m = path.match(/^\/food\/requests\/(\d+)\/(status|pickup|complete)$/))) {
    const r = db.requests.find((x) => x.request_id === Number(m[1]));
    if (!r) return send(res, 404, { message: 'Request not found' });
    if (m[2] === 'status') r.request_status = body.status;
    if (m[2] === 'pickup') r.picked_up_at = new Date().toISOString();
    if (m[2] === 'complete') { r.request_status = 'COMPLETED'; r.completed_at = new Date().toISOString(); }
    return send(res, 200, { message: 'ok' });
  }
  if (req.method === 'DELETE' && (m = path.match(/^\/food\/(\d+)$/))) {
    const item = db.food.find((x) => x.food_id === Number(m[1]));
    if (!item) return send(res, 404, { message: 'Listing not found' });
    item.status = 'CANCELLED';
    return send(res, 200, { message: 'removed' });
  }

  // --- admin
  if (path.startsWith('/admin') && me.role !== 'ADMIN') return send(res, 403, { message: 'Admins only' });
  if (path === '/admin/dashboard/stats') {
    const c = (list, k, v) => list.filter((x) => x[k] === v).length;
    return send(res, 200, {
      users: { totalUsers: db.users.length, totalDonors: c(db.users, 'role', 'DONOR'), totalReceivers: c(db.users, 'role', 'RECEIVER'), totalAdmins: c(db.users, 'role', 'ADMIN') },
      food: { totalFoodListings: db.food.length, availableFood: c(db.food, 'status', 'AVAILABLE'), partiallyReserved: 0, reservedFood: c(db.food, 'status', 'RESERVED'), completedFood: c(db.food, 'status', 'COMPLETED') },
      requests: { totalRequests: db.requests.length, pendingRequests: c(db.requests, 'request_status', 'PENDING'), approvedRequests: c(db.requests, 'request_status', 'APPROVED'), completedRequests: c(db.requests, 'request_status', 'COMPLETED') },
      donations: { totalDonations: 1, totalQuantityDonated: 30 }
    });
  }
  if (path === '/admin/users') {
    if (req.method === 'POST') {
      db.users.unshift({ ...body, user_id: db.nextId++, account_status: 'ACTIVE' });
      return send(res, 201, { message: 'User created successfully!' });
    }
    const s = q.get('search') || '';
    const rows = db.users.filter((u) => (!s || has(u.name, s) || has(u.email, s)) && (!q.get('role') || u.role === q.get('role')) && (!q.get('status') || u.account_status === q.get('status')));
    const p = page(rows, q);
    return send(res, 200, { users: p.rows, pagination: { totalPages: p.totalPages, totalUsers: p.total } });
  }
  if ((m = path.match(/^\/admin\/users\/(\d+)\/(suspend|deactivate|reactivate)$/))) {
    const u = db.users.find((x) => x.user_id === Number(m[1]));
    u.account_status = { suspend: 'SUSPENDED', deactivate: 'DEACTIVATED', reactivate: 'ACTIVE' }[m[2]];
    return send(res, 200, { message: 'ok' });
  }
  if (path === '/admin/food-listings') {
    const s = q.get('search') || '';
    const rows = db.food.filter((f) => (!s || has(f.food_name, s) || has(f.donor_name, s)) && (!q.get('status') || f.status === q.get('status')));
    const p = page(rows, q);
    return send(res, 200, { listings: p.rows, pagination: { totalPages: p.totalPages, total: p.total } });
  }
  if ((m = path.match(/^\/admin\/food-listings\/(\d+)(?:\/(approve|reject))?$/))) {
    const i = db.food.findIndex((x) => x.food_id === Number(m[1]));
    if (req.method === 'DELETE') db.food.splice(i, 1);
    else db.food[i].status = m[2] === 'approve' ? 'AVAILABLE' : 'REJECTED';
    return send(res, 200, { message: 'ok' });
  }
  if (path === '/admin/food-requests') {
    const s = q.get('search') || '';
    const rows = db.requests.filter((r) => (!s || has(r.food_name, s) || has(r.receiver_name, s)) && (!q.get('status') || r.request_status === q.get('status')));
    const p = page(rows, q);
    return send(res, 200, { requests: p.rows, pagination: { totalPages: p.totalPages, totalRequests: p.total } });
  }
  if ((m = path.match(/^\/admin\/food-requests\/(\d+)\/(approve|reject)$/))) {
    db.requests.find((x) => x.request_id === Number(m[1])).request_status = m[2] === 'approve' ? 'APPROVED' : 'REJECTED';
    return send(res, 200, { message: 'ok' });
  }
  return send(res, 404, { message: `No mock for ${req.method} ${path}` });
}

export function startMockApi(port = 5055) {
  const server = http.createServer((req, res) => handle(req, res).catch((e) => send(res, 500, { message: String(e) })));
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 5055);
  await startMockApi(port);
  console.log(`Mock FoodLoop API   http://localhost:${port}/api`);
  console.log(`Demo accounts       donor@foodloop.test · ngo@foodloop.test · admin@foodloop.test`);
  console.log(`Demo password       ${DEMO_PASSWORD}`);
}
