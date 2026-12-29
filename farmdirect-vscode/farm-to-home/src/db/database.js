import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/**
 * Opens the SQLite database and initializes all required FarmDirect tables.
 */
export function initDatabase(dbPath) {
  const resolved = dbPath || path.resolve(process.cwd(), 'data', 'farmdirect.db');
  if (resolved !== ':memory:') {
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
  }

  const db = new DatabaseSync(resolved);
  db.exec('PRAGMA foreign_keys = ON;');
  if (resolved !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('customer', 'farmer')),
      phone TEXT DEFAULT '',
      location_label TEXT DEFAULT 'Indiranagar, Bengaluru',
      lat REAL DEFAULT 12.9784,
      lng REAL DEFAULT 77.6408,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (email, role)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS farms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      story TEXT NOT NULL,
      avatar_emoji TEXT NOT NULL DEFAULT '🌾',
      accent_color TEXT NOT NULL DEFAULT '#2D6A4F',
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      practices_json TEXT NOT NULL DEFAULT '[]',
      pickup_slots_json TEXT NOT NULL DEFAULT '[]',
      delivery_radius_km REAL NOT NULL DEFAULT 20,
      delivery_fee_paise INTEGER NOT NULL DEFAULT 4000,
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farm_id INTEGER NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      price_paise INTEGER NOT NULL,
      unit TEXT NOT NULL,
      stock_qty INTEGER NOT NULL DEFAULT 0,
      harvest_date TEXT NOT NULL,
      badge TEXT DEFAULT '',
      emoji TEXT NOT NULL DEFAULT '🥬',
      is_available INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      farm_id INTEGER NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
      order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
      last_message_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (customer_id, farm_id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      attachment_json TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      farm_id INTEGER NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
      fulfillment_type TEXT NOT NULL CHECK (fulfillment_type IN ('pickup', 'delivery')),
      scheduled_slot TEXT NOT NULL,
      delivery_address TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      payment_method TEXT NOT NULL CHECK (payment_method IN ('upi', 'card', 'cod')),
      payment_status TEXT NOT NULL CHECK (payment_status IN ('paid', 'pending')),
      payment_ref TEXT DEFAULT '',
      order_status TEXT NOT NULL CHECK (order_status IN ('pending', 'confirmed', 'harvesting', 'ready', 'completed', 'cancelled')),
      subtotal_paise INTEGER NOT NULL,
      delivery_fee_paise INTEGER NOT NULL DEFAULT 0,
      total_paise INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
      product_name TEXT NOT NULL,
      unit TEXT NOT NULL,
      qty INTEGER NOT NULL,
      unit_price_paise INTEGER NOT NULL,
      line_total_paise INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_farm ON products(farm_id);
    CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
    CREATE INDEX IF NOT EXISTS idx_orders_farm ON orders(farm_id);
    CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id);
  `);

  // Migrate legacy users table where email alone was UNIQUE to UNIQUE (email, role)
  const usersTable = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'")
    .get();
  if (usersTable && !/UNIQUE\s*\(\s*email\s*,\s*role\s*\)/i.test(usersTable.sql)) {
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec('BEGIN;');
    try {
      db.exec(`
        CREATE TABLE users_migrated (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('customer', 'farmer')),
          phone TEXT DEFAULT '',
          location_label TEXT DEFAULT 'Indiranagar, Bengaluru',
          lat REAL DEFAULT 12.9784,
          lng REAL DEFAULT 77.6408,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE (email, role)
        );
        INSERT INTO users_migrated (id, name, email, password_hash, role, phone, location_label, lat, lng, created_at)
        SELECT id, name, email, password_hash, role, phone, location_label, lat, lng, created_at FROM users;
        DROP TABLE users;
        ALTER TABLE users_migrated RENAME TO users;
      `);
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON;');
    }
  }

  return db;
}
