import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";

const rawUrl = process.env.TURSO_DATABASE_URL?.trim();
const isRemote = Boolean(rawUrl && /^(libsql|https?|wss?):/.test(rawUrl));

const db = createClient({
  url: isRemote ? rawUrl : `file:${rawUrl || "local.db"}`,
  authToken: isRemote ? process.env.TURSO_AUTH_TOKEN?.trim() : undefined,
});

const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  phone         TEXT,
  role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user','kabadiwala','admin')),
  city          TEXT,
  address       TEXT,
  shop_name     TEXT,
  verified      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS material_rates (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  category    TEXT    NOT NULL UNIQUE,
  rate_per_kg REAL    NOT NULL,
  updated_at  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS listings (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  seller_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title           TEXT    NOT NULL,
  category        TEXT    NOT NULL,
  description     TEXT,
  weight_kg       REAL    NOT NULL,
  expected_price  REAL,
  address         TEXT    NOT NULL,
  city            TEXT    NOT NULL,
  pincode         TEXT,
  pickup_notes    TEXT,
  image           TEXT,
  status          TEXT    NOT NULL DEFAULT 'open'
                    CHECK (status IN ('open','assigned','completed','cancelled')),
  accepted_bid_id INTEGER,
  buyer_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,
  agreed_amount   REAL,
  completed_at    TEXT,
  created_at      TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bids (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount     REAL    NOT NULL,
  message    TEXT,
  status     TEXT    NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending','accepted','rejected','withdrawn')),
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (listing_id, buyer_id)
);

CREATE TABLE IF NOT EXISTS transactions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id INTEGER,
  withdrawal_id INTEGER,
  kind       TEXT    NOT NULL CHECK (kind IN ('sale','withdrawal','refund','adjustment')),
  amount     REAL    NOT NULL,
  status     TEXT    NOT NULL DEFAULT 'completed'
               CHECK (status IN ('pending','completed','rejected')),
  note       TEXT,
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS withdrawals (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount       REAL    NOT NULL,
  method       TEXT    NOT NULL DEFAULT 'upi',
  account      TEXT    NOT NULL,
  status       TEXT    NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','paid','rejected')),
  created_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_listings_status  ON listings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_seller  ON listings (seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_city    ON listings (city);
CREATE INDEX IF NOT EXISTS idx_bids_listing     ON bids (listing_id);
CREATE INDEX IF NOT EXISTS idx_bids_buyer       ON bids (buyer_id, status);
CREATE INDEX IF NOT EXISTS idx_tx_user          ON transactions (user_id);
`;

const RATES = [
  ["paper", 14],
  ["plastic", 22],
  ["metal", 38],
  ["ewaste", 65],
  ["glass", 6],
  ["textile", 9],
  ["appliance", 30],
  ["battery", 80],
  ["other", 12],
];

async function seedRates() {
  for (const [category, rate] of RATES) {
    await db.execute({
      sql: `INSERT INTO material_rates (category, rate_per_kg) VALUES (?, ?)
            ON CONFLICT(category) DO UPDATE SET rate_per_kg = excluded.rate_per_kg`,
      args: [category, rate],
    });
  }
  console.log(`Rates ready (${RATES.length} materials).`);
}

async function seed() {
  const accounts = [
    {
      name: "Site Admin",
      email: process.env.SEED_ADMIN_EMAIL || "admin@kabadiwala.test",
      password: process.env.SEED_ADMIN_PASSWORD || "admin12345",
      role: "admin",
      city: "Indore",
      phone: "9000000001",
    },
    {
      name: "Riya Sharma",
      email: process.env.SEED_USER_EMAIL || "seller@kabadiwala.test",
      password: process.env.SEED_USER_PASSWORD || "seller12345",
      role: "user",
      city: "Indore",
      phone: "9000000002",
      address: "12, Vijay Nagar, Indore",
    },
    {
      name: "Imran Khan",
      email: process.env.SEED_KABADI_EMAIL || "kabadiwala@kabadiwala.test",
      password: process.env.SEED_KABADI_PASSWORD || "kabadi12345",
      role: "kabadiwala",
      city: "Indore",
      phone: "9000000003",
      shop_name: "Khan Scrap Traders",
    },
  ];

  for (const a of accounts) {
    const hash = await bcrypt.hash(a.password, 10);
    await db.execute({
      sql: `INSERT INTO users (name, email, password_hash, phone, role, city, address, shop_name, verified)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
            ON CONFLICT(email) DO NOTHING`,
      args: [a.name, a.email, hash, a.phone ?? null, a.role, a.city ?? null, a.address ?? null, a.shop_name ?? null],
    });
  }

  await seedRates();

  const seller = await db.execute({
    sql: "SELECT id FROM users WHERE email = ?",
    args: [process.env.SEED_USER_EMAIL || "seller@kabadiwala.test"],
  });
  const sellerId = seller.rows[0]?.id;

  const existing = await db.execute("SELECT COUNT(*) AS n FROM listings");
  if (sellerId && Number(existing.rows[0]?.n) === 0) {
    await db.execute({
      sql: `INSERT INTO listings (seller_id, title, category, description, weight_kg, expected_price,
                                  address, city, pincode, pickup_notes)
            VALUES (?,?,?,?,?,?,?,?,?,?)`,
      args: [
        sellerId,
        "Old newspapers and school books",
        "paper",
        "Around 4 bundles of newspaper plus class 10-12 books. Already tied up and kept in the balcony.",
        32,
        450,
        "12, Vijay Nagar, Indore",
        "Indore",
        "452010",
        "Ring the bell twice, gate is on the left.",
      ],
    });
    await db.execute({
      sql: `INSERT INTO listings (seller_id, title, category, description, weight_kg, expected_price,
                                  address, city, pincode, pickup_notes)
            VALUES (?,?,?,?,?,?,?,?,?,?)`,
      args: [
        sellerId,
        "Broken ceiling fan + old inverter battery",
        "appliance",
        "Fan stopped working last month. Inverter battery is dead but heavy.",
        26,
        900,
        "12, Vijay Nagar, Indore",
        "Indore",
        "452010",
        "Ground floor, easy loading.",
      ],
    });
  }

  console.log("Seed complete.");
}

async function main() {
  console.log(`Target: ${isRemote ? rawUrl : `file:${rawUrl || "local.db"}`}`);
  const statements = SCHEMA.split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith("PRAGMA"));

  for (const sql of statements) {
    await db.execute(sql);
  }
  console.log("Schema applied.");

  if (process.argv.includes("--seed")) {
    await seed();
  } else if (process.argv.includes("--rates")) {
    await seedRates();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
