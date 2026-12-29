import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server.js';

let server;
let baseUrl;

async function req(path, { method = 'GET', body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return {
    status: res.status,
    data,
    cookie: res.headers.get('set-cookie')
  };
}

describe('FarmDirect End-to-End API', () => {
  before(async () => {
    const app = createApp({ dbPath: ':memory:' });
    server = app.server;
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('discovers nearby farms sorted by distance and supports search/radius filters', async () => {
    const health = await req('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);

    const all = await req('/api/farms?lat=12.9784&lng=77.6408');
    assert.equal(all.status, 200);
    assert.ok(all.data.farms.length >= 10, `Expected at least 10 farms, got ${all.data.farms.length}`);
    assert.ok(all.data.farms[0].distanceKm <= all.data.farms[1].distanceKm);

    const nearOnly = await req('/api/farms?lat=12.9784&lng=77.6408&radiusKm=12');
    assert.equal(nearOnly.status, 200);
    assert.ok(nearOnly.data.farms.every((f) => f.distanceKm <= 12));

    const searchMango = await req('/api/farms?q=mango');
    assert.equal(searchMango.status, 200);
    assert.ok(searchMango.data.farms.length >= 1, 'Mango search should return at least 1 farm');
    assert.ok(searchMango.data.farms.some(f => f.name === 'Nandi Valley Orchard'), 'Nandi Valley Orchard should be in mango results');
  });

  it('supports direct customer-farmer chat in both directions', async () => {
    const custLogin = await req('/api/auth/demo-switch', {
      method: 'POST',
      body: { role: 'customer' }
    });
    assert.equal(custLogin.status, 200);
    const custCookie = custLogin.cookie.split(';')[0];

    const openConv = await req('/api/conversations', {
      method: 'POST',
      cookie: custCookie,
      body: {
        farmId: 1,
        initialMessage: 'Hello Kavitha, testing direct chat!'
      }
    });
    assert.equal(openConv.status, 200);
    const convId = openConv.data.conversationId;

    const farmerLogin = await req('/api/auth/demo-switch', {
      method: 'POST',
      body: { role: 'farmer' }
    });
    assert.equal(farmerLogin.status, 200);
    const farmerCookie = farmerLogin.cookie.split(';')[0];

    const thread = await req(`/api/conversations/${convId}/messages`, {
      cookie: farmerCookie
    });
    assert.equal(thread.status, 200);
    assert.ok(
      thread.data.messages.some(
        (m) => m.body === 'Hello Kavitha, testing direct chat!'
      )
    );

    const reply = await req(`/api/conversations/${convId}/messages`, {
      method: 'POST',
      cookie: farmerCookie,
      body: { body: 'Received! Everything is fresh today.' }
    });
    assert.equal(reply.status, 201);
    assert.equal(reply.data.message.body, 'Received! Everything is fresh today.');
  });

  it('places scheduled order with UPI payment, updates stock, and lets farmer fulfill', async () => {
    const custLogin = await req('/api/auth/demo-switch', {
      method: 'POST',
      body: { role: 'customer' }
    });
    const custCookie = custLogin.cookie.split(';')[0];

    const beforeFarm = await req('/api/farms/1');
    const tomatoes = beforeFarm.data.products.find((p) =>
      p.name.includes('Tomatoes')
    );
    const initialStock = tomatoes.stockQty;

    const orderRes = await req('/api/orders', {
      method: 'POST',
      cookie: custCookie,
      body: {
        farmId: 1,
        items: [{ productId: tomatoes.id, qty: 2 }],
        fulfillmentType: 'delivery',
        scheduledSlot: 'Tomorrow · 7:00 AM – 9:00 AM',
        deliveryAddress: '12th Main Indiranagar, Bengaluru',
        paymentMethod: 'upi',
        paymentDetails: { upiId: 'aarav@okaxis' }
      }
    });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.data.order.payment_status, 'paid');
    assert.ok(orderRes.data.order.payment_ref.startsWith('UPI-'));

    const afterFarm = await req('/api/farms/1');
    const updatedTomatoes = afterFarm.data.products.find(
      (p) => p.id === tomatoes.id
    );
    assert.equal(updatedTomatoes.stockQty, initialStock - 2);

    // Reject ordering more than remaining stock
    const overflow = await req('/api/orders', {
      method: 'POST',
      cookie: custCookie,
      body: {
        farmId: 1,
        items: [{ productId: tomatoes.id, qty: 999 }],
        fulfillmentType: 'pickup',
        scheduledSlot: 'Tomorrow · 7:00 AM – 9:00 AM',
        paymentMethod: 'cod'
      }
    });
    assert.equal(overflow.status, 409);

    // Customer cannot access farmer dashboard
    const denied = await req('/api/farmer/dashboard', { cookie: custCookie });
    assert.equal(denied.status, 403);

    // Farmer advances order and adds inventory
    const farmerLogin = await req('/api/auth/demo-switch', {
      method: 'POST',
      body: { role: 'farmer' }
    });
    const farmerCookie = farmerLogin.cookie.split(';')[0];

    const advance = await req(
      `/api/orders/${orderRes.data.order.id}/status`,
      {
        method: 'PATCH',
        cookie: farmerCookie,
        body: { status: 'harvesting' }
      }
    );
    assert.equal(advance.status, 200);
    assert.equal(advance.data.order.order_status, 'harvesting');

    const newProd = await req('/api/farmer/products', {
      method: 'POST',
      cookie: farmerCookie,
      body: {
        name: 'Fresh Curry Leaves',
        category: 'Leafy Greens',
        priceRupees: 20,
        unit: '100 g bunch',
        stockQty: 30
      }
    });
    assert.equal(newProd.status, 201);
    assert.equal(newProd.data.product.pricePaise, 2000);

    const dash = await req('/api/farmer/dashboard', { cookie: farmerCookie });
    assert.equal(dash.status, 200);
    assert.ok(dash.data.metrics.totalRevenuePaise > 0);
  });

  it('allows same email for both farmer and customer while blocking duplicate same-role registration', async () => {
    const farmerReg = await req('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Surya Farmer',
        email: 'surya@farmtest.in',
        password: 'pass123',
        role: 'farmer',
        farmName: 'Surya Natural Farm'
      }
    });
    assert.equal(farmerReg.status, 201);
    assert.equal(farmerReg.data.user.role, 'farmer');

    // Duplicate farmer registration with same email must fail with 409
    const dupFarmer = await req('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Other Person',
        email: 'surya@farmtest.in',
        password: 'pass999',
        role: 'farmer',
        farmName: 'Duplicate Farm'
      }
    });
    assert.equal(dupFarmer.status, 409);

    // Same email registering as customer must succeed
    const custReg = await req('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Surya Buyer',
        email: 'surya@farmtest.in',
        password: 'pass123',
        role: 'customer'
      }
    });
    assert.equal(custReg.status, 201);
    assert.equal(custReg.data.user.role, 'customer');

    // Farmer who hasn't registered as customer yet can also log into customer portal with same credentials
    const farmOnly = await req('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Anitha Grower',
        email: 'anitha@farmtest.in',
        password: 'secret123',
        role: 'farmer',
        farmName: 'Anitha Greens'
      }
    });
    assert.equal(farmOnly.status, 201);

    const custLogin = await req('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'anitha@farmtest.in',
        password: 'secret123',
        role: 'customer'
      }
    });
    assert.equal(custLogin.status, 200);
    assert.equal(custLogin.data.user.role, 'customer');

    const badPass = await req('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'anitha@farmtest.in',
        password: 'wrong',
        role: 'customer'
      }
    });
    assert.equal(badPass.status, 401);
  });

  it('allows any location inside India and rejects locations outside India', async () => {
    const chennai = await req('/api/farms?lat=13.085&lng=80.2101');
    assert.equal(chennai.status, 200);
    assert.equal(chennai.data.serviceable, true);
    assert.ok(chennai.data.farms.length >= 10);

    const outside = await req('/api/farms?lat=51.5074&lng=-0.1278');
    assert.equal(outside.status, 200);
    assert.equal(outside.data.serviceable, false);
    assert.equal(outside.data.farms.length, 0);
    assert.match(outside.data.message, /not servicing in this area/i);

    const custLogin = await req('/api/auth/demo-switch', {
      method: 'POST',
      body: { role: 'customer' }
    });
    const custCookie = custLogin.cookie.split(';')[0];
    const rejectLoc = await req('/api/auth/location', {
      method: 'PATCH',
      cookie: custCookie,
      body: { locationLabel: 'London', lat: 51.5074, lng: -0.1278 }
    });
    assert.equal(rejectLoc.status, 400);
    assert.match(rejectLoc.data.error, /not servicing in this area/i);
  });
});
