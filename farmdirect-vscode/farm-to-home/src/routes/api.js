import {
  createSession,
  destroySession,
  getAuthenticatedUser,
  hashPassword,
  verifyPassword
} from '../utils/auth.js';
import { haversineKm, isInsideIndia, PRESET_LOCATIONS } from '../utils/geo.js';
import { readJsonBody, sendError, sendJson } from '../utils/http.js';
import { processPayment } from '../services/payments.js';

const VALID_STATUS_TRANSITIONS = {
  pending: ['confirmed', 'harvesting', 'cancelled'],
  confirmed: ['harvesting', 'ready', 'cancelled'],
  harvesting: ['ready', 'completed', 'cancelled'],
  ready: ['completed', 'cancelled'],
  completed: [],
  cancelled: []
};

function parseJsonArray(text, fallback = []) {
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function hydrateFarm(row, userLat, userLng) {
  const distanceKm = haversineKm(userLat, userLng, row.lat, row.lng);
  return {
    id: row.id,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    ownerPhone: row.owner_phone,
    name: row.name,
    tagline: row.tagline,
    story: row.story,
    avatarEmoji: row.avatar_emoji,
    accentColor: row.accent_color,
    address: row.address,
    city: row.city,
    lat: row.lat,
    lng: row.lng,
    practices: parseJsonArray(row.practices_json),
    pickupSlots: parseJsonArray(row.pickup_slots_json),
    deliveryRadiusKm: row.delivery_radius_km,
    deliveryFeePaise: row.delivery_fee_paise,
    rating: row.rating,
    reviewCount: row.review_count,
    verified: Boolean(row.verified),
    distanceKm,
    deliversToUser: distanceKm <= row.delivery_radius_km
  };
}

function hydrateProduct(row) {
  return {
    id: row.id,
    farmId: row.farm_id,
    name: row.name,
    category: row.category,
    description: row.description,
    pricePaise: row.price_paise,
    unit: row.unit,
    stockQty: row.stock_qty,
    harvestDate: row.harvest_date,
    badge: row.badge,
    emoji: row.emoji,
    isAvailable: Boolean(row.is_available)
  };
}

function getDemoAccounts(db) {
  return db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, f.name AS farm_name
       FROM users u
       LEFT JOIN farms f ON f.owner_id = u.id
       WHERE u.email IN ('aarav@farmdirect.local', 'kavitha@farmdirect.local', 'ramesh@farmdirect.local')
       ORDER BY u.role ASC, u.id ASC`
    )
    .all();
}

function requireAuth(db, req, res) {
  const user = getAuthenticatedUser(db, req);
  if (!user) {
    sendError(res, 401, 'Please sign in to continue.');
    return null;
  }
  return user;
}

/**
 * Handles all /api/* routes. Returns true if handled, false otherwise.
 */
export async function handleApiRoute(db, eventHub, req, res, url) {
  const pathname = url.pathname;
  const method = req.method || 'GET';

  if (!pathname.startsWith('/api/')) return false;

  try {
    // Health check
    if (method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, { ok: true, service: 'FarmDirect API' });
      return true;
    }

    // SSE live updates stream
    if (method === 'GET' && pathname === '/api/events') {
      const user = getAuthenticatedUser(db, req);
      if (!user) {
        sendError(res, 401, 'Unauthorized');
        return true;
      }
      eventHub.subscribe(user.id, res);
      return true;
    }

    // Current user + presets
    if (method === 'GET' && pathname === '/api/auth/me') {
      const user = getAuthenticatedUser(db, req);
      sendJson(res, 200, {
        user,
        presetLocations: PRESET_LOCATIONS,
        demoAccounts: getDemoAccounts(db)
      });
      return true;
    }

    // Login
    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const requestedRole =
        body.role === 'farmer' || body.role === 'customer' ? body.role : null;

      let row = requestedRole
        ? db
            .prepare('SELECT * FROM users WHERE LOWER(email) = ? AND role = ?')
            .get(email, requestedRole)
        : db
            .prepare('SELECT * FROM users WHERE LOWER(email) = ? ORDER BY id ASC')
            .get(email);

      // Allow an existing Farmer account to visit/log into the Customer portal with the same email & password
      if (!row && requestedRole === 'customer') {
        const farmerRow = db
          .prepare("SELECT * FROM users WHERE LOWER(email) = ? AND role = 'farmer'")
          .get(email);
        if (farmerRow && verifyPassword(password, farmerRow.password_hash)) {
          const newCustId = db
            .prepare(
              `INSERT INTO users (name, email, password_hash, role, phone, location_label, lat, lng)
               VALUES (?, ?, ?, 'customer', ?, ?, ?, ?)`
            )
            .run(
              farmerRow.name,
              farmerRow.email,
              farmerRow.password_hash,
              farmerRow.phone,
              farmerRow.location_label,
              farmerRow.lat,
              farmerRow.lng
            ).lastInsertRowid;
          row = db.prepare('SELECT * FROM users WHERE id = ?').get(newCustId);
        }
      }

      if (!row || !verifyPassword(password, row.password_hash)) {
        if (requestedRole === 'farmer') {
          const hasCustomer = db
            .prepare("SELECT id FROM users WHERE LOWER(email) = ? AND role = 'customer'")
            .get(email);
          if (hasCustomer) {
            sendError(
              res,
              401,
              'No farmer account found for this email. Switch to Create Account to register your farm.'
            );
            return true;
          }
        }
        sendError(res, 401, 'Invalid email or password.');
        return true;
      }
      const { cookieHeader } = createSession(db, row.id);
      const { password_hash: _ph, ...safeUser } = row;
      sendJson(res, 200, { user: safeUser }, { 'Set-Cookie': cookieHeader });
      return true;
    }

    // Register
    if (method === 'POST' && pathname === '/api/auth/register') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const role = body.role === 'farmer' ? 'farmer' : 'customer';
      const phone = String(body.phone || '').trim();
      const locationLabel =
        String(body.locationLabel || '').trim() || 'Indiranagar, Bengaluru';
      const lat = Number.isFinite(Number(body.lat)) ? Number(body.lat) : 12.9784;
      const lng = Number.isFinite(Number(body.lng)) ? Number(body.lng) : 77.6408;

      if (!name || !email || password.length < 4) {
        sendError(
          res,
          400,
          'Name, valid email, and password (at least 4 characters) are required.'
        );
        return true;
      }

      const exists = db
        .prepare('SELECT id FROM users WHERE LOWER(email) = ? AND role = ?')
        .get(email, role);
      if (exists) {
        sendError(
          res,
          409,
          `A ${role} account with this email already exists.`
        );
        return true;
      }

      let createdUserId;
      db.exec('BEGIN');
      try {
        createdUserId = db
          .prepare(
            `INSERT INTO users (name, email, password_hash, role, phone, location_label, lat, lng)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            name,
            email,
            hashPassword(password),
            role,
            phone,
            locationLabel,
            lat,
            lng
          ).lastInsertRowid;

        if (role === 'farmer') {
          const farmName = String(body.farmName || '').trim() || `${name}'s Farm`;
          db.prepare(
            `INSERT INTO farms (
               owner_id, name, tagline, story, avatar_emoji, accent_color,
               address, city, lat, lng, practices_json, pickup_slots_json
             ) VALUES (?, ?, ?, ?, '🌱', '#1F4D36', ?, 'Bengaluru', ?, ?, ?, ?)`
          ).run(
            createdUserId,
            farmName,
            'Fresh local harvest directly from our fields',
            `${farmName} joined FarmDirect to share fresh, transparently grown produce directly with neighbors.`,
            locationLabel,
            lat,
            lng,
            JSON.stringify(['Locally Grown', 'Direct Harvest']),
            JSON.stringify([
              'Tomorrow · 7:30 AM – 10:00 AM',
              'Tomorrow · 5:00 PM – 7:00 PM'
            ])
          );
        }
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      const user = db
        .prepare(
          'SELECT id, name, email, role, phone, location_label, lat, lng FROM users WHERE id = ?'
        )
        .get(createdUserId);
      const { cookieHeader } = createSession(db, createdUserId);
      sendJson(res, 201, { user }, { 'Set-Cookie': cookieHeader });
      return true;
    }

    // Demo Role Switcher
    if (method === 'POST' && pathname === '/api/auth/demo-switch') {
      const body = await readJsonBody(req);
      const email =
        body.email ||
        (body.role === 'farmer'
          ? 'kavitha@farmdirect.local'
          : 'aarav@farmdirect.local');
      const row = db
        .prepare(
          'SELECT id, name, email, role, phone, location_label, lat, lng FROM users WHERE email = ?'
        )
        .get(email);
      if (!row) {
        sendError(res, 404, 'Demo account not found.');
        return true;
      }
      const { cookieHeader } = createSession(db, row.id);
      sendJson(res, 200, { user: row }, { 'Set-Cookie': cookieHeader });
      return true;
    }

    // Logout
    if (method === 'POST' && pathname === '/api/auth/logout') {
      const clearCookie = destroySession(db, req);
      sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearCookie });
      return true;
    }

    // Update User Location
    if (method === 'PATCH' && pathname === '/api/auth/location') {
      const user = requireAuth(db, req, res);
      if (!user) return true;
      const body = await readJsonBody(req);
      const lat = Number(body.lat);
      const lng = Number(body.lng);
      const label = String(body.locationLabel || '').trim() || 'Custom Location';
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        sendError(res, 400, 'Valid latitude and longitude are required.');
        return true;
      }
      if (!isInsideIndia(lat, lng)) {
        sendError(
          res,
          400,
          'We are not servicing in this area. FarmDirect currently serves locations within India only.'
        );
        return true;
      }
      db.prepare(
        'UPDATE users SET location_label = ?, lat = ?, lng = ? WHERE id = ?'
      ).run(label, lat, lng, user.id);
      const updated = db
        .prepare(
          'SELECT id, name, email, role, phone, location_label, lat, lng FROM users WHERE id = ?'
        )
        .get(user.id);
      sendJson(res, 200, { user: updated });
      return true;
    }

    // List Farms + Nearby Discovery + Produce Search
    if (method === 'GET' && pathname === '/api/farms') {
      const user = getAuthenticatedUser(db, req);
      const userLat = url.searchParams.has('lat')
        ? Number(url.searchParams.get('lat'))
        : (user?.lat ?? 12.9784);
      const userLng = url.searchParams.has('lng')
        ? Number(url.searchParams.get('lng'))
        : (user?.lng ?? 77.6408);
      const radiusKm = Number(url.searchParams.get('radiusKm')) || 0;
      const category = (url.searchParams.get('category') || '').trim();
      const query = (url.searchParams.get('q') || '').trim().toLowerCase();

      if (!isInsideIndia(userLat, userLng)) {
        sendJson(res, 200, {
          farms: [],
          categories: ['All'],
          origin: { lat: userLat, lng: userLng },
          serviceable: false,
          message:
            'We are not servicing in this area. FarmDirect currently serves locations across India only.'
        });
        return true;
      }

      const farmRows = db
        .prepare(
          `SELECT f.*, u.name AS owner_name, u.phone AS owner_phone
           FROM farms f
           JOIN users u ON u.id = f.owner_id`
        )
        .all();

      const productRows = db
        .prepare('SELECT * FROM products WHERE is_available = 1 ORDER BY id ASC')
        .all();

      const productsByFarm = new Map();
      for (const p of productRows) {
        if (!productsByFarm.has(p.farm_id)) productsByFarm.set(p.farm_id, []);
        productsByFarm.get(p.farm_id).push(hydrateProduct(p));
      }

      const farms = farmRows
        .map((row) => {
          const farm = hydrateFarm(row, userLat, userLng);
          const allProducts = productsByFarm.get(farm.id) || [];
          const matchingProducts = allProducts.filter((p) => {
            const catOk =
              !category || category === 'All' || p.category === category;
            const qOk =
              !query ||
              p.name.toLowerCase().includes(query) ||
              p.description.toLowerCase().includes(query) ||
              farm.name.toLowerCase().includes(query) ||
              farm.tagline.toLowerCase().includes(query);
            return catOk && qOk;
          });
          return {
            ...farm,
            productCount: allProducts.length,
            featuredProducts: matchingProducts.slice(0, 4),
            matchesFilter:
              matchingProducts.length > 0 ||
              ((!category || category === 'All') && !query)
          };
        })
        .filter((f) => f.matchesFilter && (radiusKm <= 0 || f.distanceKm <= radiusKm))
        .sort((a, b) => a.distanceKm - b.distanceKm);

      const categories = [
        'All',
        ...new Set(productRows.map((p) => p.category))
      ];

      sendJson(res, 200, {
        farms,
        categories,
        origin: { lat: userLat, lng: userLng },
        serviceable: true
      });
      return true;
    }

    // Single Farm Storefront
    const farmMatch = pathname.match(/^\/api\/farms\/(\d+)$/);
    if (method === 'GET' && farmMatch) {
      const farmId = Number(farmMatch[1]);
      const user = getAuthenticatedUser(db, req);
      const userLat = Number(url.searchParams.get('lat')) || user?.lat || 12.9784;
      const userLng = Number(url.searchParams.get('lng')) || user?.lng || 77.6408;

      const row = db
        .prepare(
          `SELECT f.*, u.name AS owner_name, u.phone AS owner_phone
           FROM farms f
           JOIN users u ON u.id = f.owner_id
           WHERE f.id = ?`
        )
        .get(farmId);

      if (!row) {
        sendError(res, 404, 'Farm not found.');
        return true;
      }

      const products = db
        .prepare(
          'SELECT * FROM products WHERE farm_id = ? AND is_available = 1 ORDER BY stock_qty DESC, id ASC'
        )
        .all(farmId)
        .map(hydrateProduct);

      sendJson(res, 200, {
        farm: hydrateFarm(row, userLat, userLng),
        products
      });
      return true;
    }

    // Conversations List
    if (method === 'GET' && pathname === '/api/conversations') {
      const user = requireAuth(db, req, res);
      if (!user) return true;

      const sql =
        user.role === 'farmer'
          ? `SELECT c.*, f.name AS farm_name, f.avatar_emoji, f.owner_id,
                    cu.name AS customer_name, cu.location_label AS customer_location,
                    o.order_code,
                    (SELECT body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message,
                    (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id != ? AND m.is_read = 0) AS unread_count
             FROM conversations c
             JOIN farms f ON f.id = c.farm_id
             JOIN users cu ON cu.id = c.customer_id
             LEFT JOIN orders o ON o.id = c.order_id
             WHERE f.owner_id = ?
             ORDER BY c.last_message_at DESC, c.id DESC`
          : `SELECT c.*, f.name AS farm_name, f.avatar_emoji, f.owner_id,
                    cu.name AS customer_name, cu.location_label AS customer_location,
                    o.order_code,
                    (SELECT body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message,
                    (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id != ? AND m.is_read = 0) AS unread_count
             FROM conversations c
             JOIN farms f ON f.id = c.farm_id
             JOIN users cu ON cu.id = c.customer_id
             LEFT JOIN orders o ON o.id = c.order_id
             WHERE c.customer_id = ?
             ORDER BY c.last_message_at DESC, c.id DESC`;

      const rows = db.prepare(sql).all(user.id, user.id);
      sendJson(res, 200, { conversations: rows });
      return true;
    }

    // Create or Open Conversation
    if (method === 'POST' && pathname === '/api/conversations') {
      const user = requireAuth(db, req, res);
      if (!user) return true;
      const body = await readJsonBody(req);
      const farmId = Number(body.farmId);
      const orderId = body.orderId ? Number(body.orderId) : null;
      const initialMessage = String(body.initialMessage || '').trim();

      const farm = db.prepare('SELECT * FROM farms WHERE id = ?').get(farmId);
      if (!farm) {
        sendError(res, 404, 'Farm not found.');
        return true;
      }

      if (farm.owner_id === user.id) {
        sendError(res, 400, 'You cannot start a customer chat with your own farm.');
        return true;
      }

      let conv = db
        .prepare(
          'SELECT * FROM conversations WHERE customer_id = ? AND farm_id = ?'
        )
        .get(user.id, farmId);

      if (!conv) {
        const newId = db
          .prepare(
            `INSERT INTO conversations (customer_id, farm_id, order_id, last_message_at)
             VALUES (?, ?, ?, datetime('now'))`
          )
          .run(user.id, farmId, orderId).lastInsertRowid;
        conv = db.prepare('SELECT * FROM conversations WHERE id = ?').get(newId);
      } else if (orderId && conv.order_id !== orderId) {
        db.prepare('UPDATE conversations SET order_id = ? WHERE id = ?').run(
          orderId,
          conv.id
        );
      }

      if (initialMessage) {
        const msgId = db
          .prepare(
            `INSERT INTO messages (conversation_id, sender_id, body)
             VALUES (?, ?, ?)`
          )
          .run(conv.id, user.id, initialMessage).lastInsertRowid;
        db.prepare(
          "UPDATE conversations SET last_message_at = datetime('now') WHERE id = ?"
        ).run(conv.id);

        const msg = db
          .prepare(
            `SELECT m.*, u.name AS sender_name, u.role AS sender_role
             FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.id = ?`
          )
          .get(msgId);
        eventHub.emitToUser(farm.owner_id, 'chat:message', {
          conversationId: conv.id,
          message: msg
        });
      }

      sendJson(res, 200, { conversationId: conv.id });
      return true;
    }

    // Conversation Messages (GET & POST)
    const msgMatch = pathname.match(/^\/api\/conversations\/(\d+)\/messages$/);
    if (msgMatch) {
      const user = requireAuth(db, req, res);
      if (!user) return true;
      const conversationId = Number(msgMatch[1]);

      const conv = db
        .prepare(
          `SELECT c.*, f.owner_id AS farm_owner_id, f.name AS farm_name, f.avatar_emoji,
                  cu.name AS customer_name, o.order_code
           FROM conversations c
           JOIN farms f ON f.id = c.farm_id
           JOIN users cu ON cu.id = c.customer_id
           LEFT JOIN orders o ON o.id = c.order_id
           WHERE c.id = ?`
        )
        .get(conversationId);

      if (!conv) {
        sendError(res, 404, 'Conversation not found.');
        return true;
      }

      const isParticipant =
        conv.customer_id === user.id || conv.farm_owner_id === user.id;
      if (!isParticipant) {
        sendError(res, 403, 'Access denied to this conversation.');
        return true;
      }

      if (method === 'GET') {
        db.prepare(
          'UPDATE messages SET is_read = 1 WHERE conversation_id = ? AND sender_id != ? AND is_read = 0'
        ).run(conversationId, user.id);

        const messages = db
          .prepare(
            `SELECT m.*, u.name AS sender_name, u.role AS sender_role
             FROM messages m
             JOIN users u ON u.id = m.sender_id
             WHERE m.conversation_id = ?
             ORDER BY m.id ASC`
          )
          .all(conversationId);

        sendJson(res, 200, { conversation: conv, messages });
        return true;
      }

      if (method === 'POST') {
        const body = await readJsonBody(req);
        const text = String(body.body || '').trim();
        if (!text) {
          sendError(res, 400, 'Message cannot be empty.');
          return true;
        }

        const msgId = db
          .prepare(
            'INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)'
          )
          .run(conversationId, user.id, text).lastInsertRowid;

        db.prepare(
          "UPDATE conversations SET last_message_at = datetime('now') WHERE id = ?"
        ).run(conversationId);

        const message = db
          .prepare(
            `SELECT m.*, u.name AS sender_name, u.role AS sender_role
             FROM messages m
             JOIN users u ON u.id = m.sender_id
             WHERE m.id = ?`
          )
          .get(msgId);

        const recipientId =
          user.id === conv.customer_id ? conv.farm_owner_id : conv.customer_id;
        eventHub.emitToUser(recipientId, 'chat:message', {
          conversationId,
          message
        });

        sendJson(res, 201, { message });
        return true;
      }
    }

    // List Customer Orders
    if (method === 'GET' && pathname === '/api/orders') {
      const user = requireAuth(db, req, res);
      if (!user) return true;

      const orders = db
        .prepare(
          `SELECT o.*, f.name AS farm_name, f.avatar_emoji, f.address AS farm_address, f.owner_id AS farm_owner_id
           FROM orders o
           JOIN farms f ON f.id = o.farm_id
           WHERE o.customer_id = ?
           ORDER BY o.id DESC`
        )
        .all(user.id);

      const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
      const enriched = orders.map((o) => ({
        ...o,
        items: getItems.all(o.id)
      }));

      sendJson(res, 200, { orders: enriched });
      return true;
    }

    // Create Order + Payment + Stock Update
    if (method === 'POST' && pathname === '/api/orders') {
      const user = requireAuth(db, req, res);
      if (!user) return true;
      const body = await readJsonBody(req);

      const farmId = Number(body.farmId);
      const items = Array.isArray(body.items) ? body.items : [];
      const fulfillmentType =
        body.fulfillmentType === 'delivery' ? 'delivery' : 'pickup';
      const scheduledSlot = String(body.scheduledSlot || '').trim();
      const deliveryAddress = String(body.deliveryAddress || '').trim();
      const notes = String(body.notes || '').trim();
      const paymentMethod = String(body.paymentMethod || 'cod');

      if (!farmId || items.length === 0) {
        sendError(res, 400, 'Please select at least one item to order.');
        return true;
      }
      if (!scheduledSlot) {
        sendError(res, 400, 'Please choose a pickup or delivery time slot.');
        return true;
      }
      if (fulfillmentType === 'delivery' && deliveryAddress.length < 6) {
        sendError(res, 400, 'Please enter your delivery address.');
        return true;
      }

      const farm = db.prepare('SELECT * FROM farms WHERE id = ?').get(farmId);
      if (!farm) {
        sendError(res, 404, 'Farm not found.');
        return true;
      }

      let createdOrder;
      db.exec('BEGIN IMMEDIATE');
      try {
        let subtotalPaise = 0;
        const resolvedItems = [];

        for (const reqItem of items) {
          const productId = Number(reqItem.productId);
          const qty = Math.floor(Number(reqItem.qty));
          if (!productId || qty <= 0) {
            throw Object.assign(new Error('Invalid item quantity.'), { status: 400 });
          }

          const prod = db
            .prepare(
              'SELECT * FROM products WHERE id = ? AND farm_id = ? AND is_available = 1'
            )
            .get(productId, farmId);
          if (!prod) {
            throw Object.assign(
              new Error('One of the requested items is unavailable from this farm.'),
              { status: 400 }
            );
          }
          if (prod.stock_qty < qty) {
            throw Object.assign(
              new Error(
                `Only ${prod.stock_qty} ${prod.unit} left of ${prod.name}.`
              ),
              { status: 409 }
            );
          }

          const lineTotal = prod.price_paise * qty;
          subtotalPaise += lineTotal;
          resolvedItems.push({ prod, qty, lineTotal });
        }

        const deliveryFeePaise =
          fulfillmentType === 'delivery' ? farm.delivery_fee_paise : 0;
        const totalPaise = subtotalPaise + deliveryFeePaise;

        const paymentResult = processPayment({
          method: paymentMethod,
          amountPaise: totalPaise,
          details: body.paymentDetails || {}
        });
        if (!paymentResult.ok) {
          throw Object.assign(new Error(paymentResult.error), { status: 400 });
        }

        const orderCode = `FD-${Math.floor(3000 + Math.random() * 6999)}`;
        const orderId = db
          .prepare(
            `INSERT INTO orders (
               order_code, customer_id, farm_id, fulfillment_type, scheduled_slot,
               delivery_address, notes, payment_method, payment_status, payment_ref,
               order_status, subtotal_paise, delivery_fee_paise, total_paise
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?)`
          )
          .run(
            orderCode,
            user.id,
            farmId,
            fulfillmentType,
            scheduledSlot,
            deliveryAddress,
            notes,
            paymentMethod,
            paymentResult.paymentStatus,
            paymentResult.paymentRef,
            subtotalPaise,
            deliveryFeePaise,
            totalPaise
          ).lastInsertRowid;

        const insertItem = db.prepare(
          `INSERT INTO order_items (
             order_id, product_id, product_name, unit, qty, unit_price_paise, line_total_paise
           ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        );
        const decrementStock = db.prepare(
          'UPDATE products SET stock_qty = stock_qty - ? WHERE id = ?'
        );

        for (const item of resolvedItems) {
          insertItem.run(
            orderId,
            item.prod.id,
            item.prod.name,
            item.prod.unit,
            item.qty,
            item.prod.price_paise,
            item.lineTotal
          );
          decrementStock.run(item.qty, item.prod.id);
        }

        createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
        createdOrder.items = db
          .prepare('SELECT * FROM order_items WHERE order_id = ?')
          .all(orderId);

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        if (err.status) {
          sendError(res, err.status, err.message);
          return true;
        }
        throw err;
      }

      eventHub.emitToUser(farm.owner_id, 'order:created', {
        order: createdOrder
      });
      sendJson(res, 201, { order: createdOrder });
      return true;
    }

    // Update Order Status
    const orderStatusMatch = pathname.match(/^\/api\/orders\/(\d+)\/status$/);
    if (method === 'PATCH' && orderStatusMatch) {
      const user = requireAuth(db, req, res);
      if (!user) return true;
      const orderId = Number(orderStatusMatch[1]);
      const body = await readJsonBody(req);
      const nextStatus = String(body.status || '').trim();

      const order = db
        .prepare(
          `SELECT o.*, f.owner_id AS farm_owner_id
           FROM orders o
           JOIN farms f ON f.id = o.farm_id
           WHERE o.id = ?`
        )
        .get(orderId);

      if (!order) {
        sendError(res, 404, 'Order not found.');
        return true;
      }

      const isFarmerOwner = order.farm_owner_id === user.id;
      const isCustomerCancel =
        order.customer_id === user.id &&
        nextStatus === 'cancelled' &&
        (order.order_status === 'pending' || order.order_status === 'confirmed');

      if (!isFarmerOwner && !isCustomerCancel) {
        sendError(res, 403, 'You do not have permission to update this order.');
        return true;
      }

      const allowed = VALID_STATUS_TRANSITIONS[order.order_status] || [];
      if (!allowed.includes(nextStatus)) {
        sendError(
          res,
          400,
          `Cannot move order from "${order.order_status}" to "${nextStatus}".`
        );
        return true;
      }

      const nextPaymentStatus =
        nextStatus === 'completed' ? 'paid' : order.payment_status;

      db.prepare(
        `UPDATE orders
         SET order_status = ?, payment_status = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(nextStatus, nextPaymentStatus, orderId);

      const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      eventHub.emitToUser(order.customer_id, 'order:status', {
        orderId,
        orderCode: updated.order_code,
        orderStatus: updated.order_status
      });

      sendJson(res, 200, { order: updated });
      return true;
    }

    // Farmer Dashboard Overview
    if (method === 'GET' && pathname === '/api/farmer/dashboard') {
      const user = requireAuth(db, req, res);
      if (!user) return true;
      if (user.role !== 'farmer') {
        sendError(res, 403, 'Farmer account required.');
        return true;
      }

      const farmRow = db
        .prepare(
          `SELECT f.*, u.name AS owner_name, u.phone AS owner_phone
           FROM farms f JOIN users u ON u.id = f.owner_id WHERE f.owner_id = ?`
        )
        .get(user.id);
      if (!farmRow) {
        sendError(res, 404, 'Farm profile not found.');
        return true;
      }

      const farm = hydrateFarm(farmRow, farmRow.lat, farmRow.lng);
      const products = db
        .prepare('SELECT * FROM products WHERE farm_id = ? ORDER BY id DESC')
        .all(farm.id)
        .map(hydrateProduct);

      const orders = db
        .prepare(
          `SELECT o.*, cu.name AS customer_name, cu.phone AS customer_phone
           FROM orders o
           JOIN users cu ON cu.id = o.customer_id
           WHERE o.farm_id = ?
           ORDER BY o.id DESC`
        )
        .all(farm.id);

      const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
      const enrichedOrders = orders.map((o) => ({
        ...o,
        items: getItems.all(o.id)
      }));

      const totalRevenuePaise = orders
        .filter((o) => o.order_status !== 'cancelled')
        .reduce((sum, o) => sum + o.total_paise, 0);
      const activeOrders = orders.filter((o) =>
        ['pending', 'confirmed', 'harvesting', 'ready'].includes(o.order_status)
      ).length;
      const lowStockCount = products.filter(
        (p) => p.isAvailable && p.stockQty <= 8
      ).length;
      const unreadMessages = db
        .prepare(
          `SELECT COUNT(*) AS cnt
           FROM messages m
           JOIN conversations c ON c.id = m.conversation_id
           WHERE c.farm_id = ? AND m.sender_id != ? AND m.is_read = 0`
        )
        .get(farm.id, user.id).cnt;

      sendJson(res, 200, {
        farm,
        metrics: {
          totalRevenuePaise,
          totalOrders: orders.length,
          activeOrders,
          lowStockCount,
          unreadMessages
        },
        products,
        orders: enrichedOrders
      });
      return true;
    }

    // Farmer Create Product
    if (method === 'POST' && pathname === '/api/farmer/products') {
      const user = requireAuth(db, req, res);
      if (!user) return true;
      const farm = db
        .prepare('SELECT * FROM farms WHERE owner_id = ?')
        .get(user.id);
      if (!farm) {
        sendError(res, 403, 'Farmer farm profile required.');
        return true;
      }

      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const category = String(body.category || 'Vegetables').trim();
      const description = String(body.description || '').trim();
      const priceRupees = Number(body.priceRupees);
      const unit = String(body.unit || '1 kg').trim();
      const stockQty = Math.max(0, Math.floor(Number(body.stockQty || 0)));
      const harvestDate =
        String(body.harvestDate || '').trim() ||
        new Date().toISOString().slice(0, 10);
      const badge = String(body.badge || 'Fresh Harvest').trim();
      const emoji = String(body.emoji || '🥬').trim();

      if (!name || !Number.isFinite(priceRupees) || priceRupees <= 0) {
        sendError(res, 400, 'Product name and a positive price are required.');
        return true;
      }

      const productId = db
        .prepare(
          `INSERT INTO products (
             farm_id, name, category, description, price_paise, unit,
             stock_qty, harvest_date, badge, emoji, is_available
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
        )
        .run(
          farm.id,
          name,
          category,
          description || 'Grown naturally and harvested fresh.',
          Math.round(priceRupees * 100),
          unit,
          stockQty,
          harvestDate,
          badge,
          emoji
        ).lastInsertRowid;

      const product = hydrateProduct(
        db.prepare('SELECT * FROM products WHERE id = ?').get(productId)
      );
      sendJson(res, 201, { product });
      return true;
    }

    // Farmer Update / Delete Product
    const farmerProdMatch = pathname.match(/^\/api\/farmer\/products\/(\d+)$/);
    if (farmerProdMatch) {
      const user = requireAuth(db, req, res);
      if (!user) return true;
      const productId = Number(farmerProdMatch[1]);
      const prod = db
        .prepare(
          `SELECT p.*, f.owner_id
           FROM products p JOIN farms f ON f.id = p.farm_id WHERE p.id = ?`
        )
        .get(productId);

      if (!prod || prod.owner_id !== user.id) {
        sendError(res, 404, 'Product not found for your farm.');
        return true;
      }

      if (method === 'PATCH') {
        const body = await readJsonBody(req);
        const name = body.name !== undefined ? String(body.name).trim() : prod.name;
        const category =
          body.category !== undefined ? String(body.category).trim() : prod.category;
        const description =
          body.description !== undefined
            ? String(body.description).trim()
            : prod.description;
        const pricePaise =
          body.priceRupees !== undefined
            ? Math.max(100, Math.round(Number(body.priceRupees) * 100))
            : prod.price_paise;
        const unit = body.unit !== undefined ? String(body.unit).trim() : prod.unit;
        const stockQty =
          body.stockQty !== undefined
            ? Math.max(0, Math.floor(Number(body.stockQty)))
            : prod.stock_qty;
        const harvestDate =
          body.harvestDate !== undefined
            ? String(body.harvestDate).trim()
            : prod.harvest_date;
        const badge =
          body.badge !== undefined ? String(body.badge).trim() : prod.badge;
        const isAvailable =
          body.isAvailable !== undefined
            ? body.isAvailable
              ? 1
              : 0
            : prod.is_available;

        db.prepare(
          `UPDATE products
           SET name = ?, category = ?, description = ?, price_paise = ?, unit = ?,
               stock_qty = ?, harvest_date = ?, badge = ?, is_available = ?
           WHERE id = ?`
        ).run(
          name,
          category,
          description,
          pricePaise,
          unit,
          stockQty,
          harvestDate,
          badge,
          isAvailable,
          productId
        );

        const updated = hydrateProduct(
          db.prepare('SELECT * FROM products WHERE id = ?').get(productId)
        );
        sendJson(res, 200, { product: updated });
        return true;
      }

      if (method === 'DELETE') {
        // Soft-disable if referenced by existing order items to preserve order history
        const refCount = db
          .prepare('SELECT COUNT(*) AS cnt FROM order_items WHERE product_id = ?')
          .get(productId).cnt;
        if (refCount > 0) {
          db.prepare('UPDATE products SET is_available = 0 WHERE id = ?').run(
            productId
          );
        } else {
          db.prepare('DELETE FROM products WHERE id = ?').run(productId);
        }
        sendJson(res, 200, { ok: true });
        return true;
      }
    }

    // Farmer Update Farm Settings
    if (method === 'PATCH' && pathname === '/api/farmer/farm') {
      const user = requireAuth(db, req, res);
      if (!user) return true;
      const farm = db
        .prepare('SELECT * FROM farms WHERE owner_id = ?')
        .get(user.id);
      if (!farm) {
        sendError(res, 403, 'Farmer farm profile required.');
        return true;
      }

      const body = await readJsonBody(req);
      const tagline =
        body.tagline !== undefined ? String(body.tagline).trim() : farm.tagline;
      const story =
        body.story !== undefined ? String(body.story).trim() : farm.story;
      const deliveryRadiusKm =
        body.deliveryRadiusKm !== undefined
          ? Math.max(1, Number(body.deliveryRadiusKm))
          : farm.delivery_radius_km;
      const deliveryFeePaise =
        body.deliveryFeeRupees !== undefined
          ? Math.max(0, Math.round(Number(body.deliveryFeeRupees) * 100))
          : farm.delivery_fee_paise;
      const pickupSlotsJson = Array.isArray(body.pickupSlots)
        ? JSON.stringify(body.pickupSlots)
        : farm.pickup_slots_json;

      db.prepare(
        `UPDATE farms
         SET tagline = ?, story = ?, delivery_radius_km = ?, delivery_fee_paise = ?, pickup_slots_json = ?
         WHERE id = ?`
      ).run(
        tagline,
        story,
        deliveryRadiusKm,
        deliveryFeePaise,
        pickupSlotsJson,
        farm.id
      );

      const updated = db
        .prepare(
          `SELECT f.*, u.name AS owner_name, u.phone AS owner_phone
           FROM farms f JOIN users u ON u.id = f.owner_id WHERE f.id = ?`
        )
        .get(farm.id);
      sendJson(res, 200, { farm: hydrateFarm(updated, updated.lat, updated.lng) });
      return true;
    }

    sendError(res, 404, 'API endpoint not found.');
    return true;
  } catch (err) {
    console.error('API Error:', err);
    sendError(res, 500, err.message || 'Internal server error');
    return true;
  }
}
