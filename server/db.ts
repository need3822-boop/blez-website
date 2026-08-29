import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const DB_PATH = path.join(process.cwd(), 'blez_store.db');

let dbInstance: Database | null = null;

// Helper to save DB to disk
export function persistDb() {
  if (!dbInstance) return;
  try {
    const data = dbInstance.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  } catch (err) {
    console.error('Failed to persist database:', err);
  }
}

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const SQL = await initSqlJs();
  
  if (fs.existsSync(DB_PATH)) {
    try {
      const fileBuffer = fs.readFileSync(DB_PATH);
      dbInstance = new SQL.Database(fileBuffer);
    } catch (e) {
      console.warn('Could not read existing DB, creating fresh DB:', e);
      dbInstance = new SQL.Database();
    }
  } else {
    dbInstance = new SQL.Database();
  }

  // Enable foreign keys
  dbInstance.run("PRAGMA foreign_keys = ON;");

  // Initialize schema
  initializeSchema(dbInstance);

  return dbInstance;
}

function initializeSchema(db: Database) {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      avatar_url TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT,
      image_url TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      tag_line TEXT,
      description TEXT NOT NULL,
      detailed_specs TEXT,
      features_json TEXT,
      base_price_bdt INTEGER NOT NULL,
      compare_at_price_bdt INTEGER,
      discount_percent INTEGER DEFAULT 0,
      category_id TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      is_featured INTEGER DEFAULT 0,
      is_new INTEGER DEFAULT 0,
      is_coming_soon INTEGER DEFAULT 0,
      launch_date TEXT,
      launch_time TEXT,
      three_d_model_type TEXT DEFAULT 'cyber_cube',
      three_d_primary_color TEXT DEFAULT '#ff5500',
      sku TEXT UNIQUE,
      total_stock INTEGER DEFAULT 0,
      view_count INTEGER DEFAULT 0,
      sales_count INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      image_url TEXT NOT NULL,
      alt_text TEXT,
      is_primary INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      title TEXT NOT NULL,
      size TEXT,
      color_name TEXT,
      color_hex TEXT,
      sku TEXT,
      price_override_bdt INTEGER,
      stock INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      variant_id TEXT,
      stock_quantity INTEGER DEFAULT 0,
      reserved_quantity INTEGER DEFAULT 0,
      low_stock_threshold INTEGER DEFAULT 5,
      location TEXT DEFAULT 'BLEZ Dhaka Central Warehouse',
      last_updated TEXT NOT NULL,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      user_id TEXT,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT,
      district TEXT NOT NULL,
      area TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      postal_code TEXT,
      order_notes TEXT,
      subtotal_bdt INTEGER NOT NULL,
      delivery_fee_bdt INTEGER NOT NULL,
      discount_bdt INTEGER DEFAULT 0,
      total_bdt INTEGER NOT NULL,
      coupon_code TEXT,
      order_status TEXT NOT NULL DEFAULT 'Pending',
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      payment_method TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      variant_id TEXT,
      product_name TEXT NOT NULL,
      variant_title TEXT,
      unit_price_bdt INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      total_price_bdt INTEGER NOT NULL,
      image_url TEXT,
      FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      transaction_id TEXT NOT NULL,
      sender_phone TEXT NOT NULL,
      amount_bdt INTEGER NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      gateway_ref TEXT,
      verified_by_admin TEXT,
      verified_at TEXT,
      admin_notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      user_id TEXT,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      title TEXT,
      review_text TEXT NOT NULL,
      is_verified_purchase INTEGER DEFAULT 1,
      status TEXT DEFAULT 'approved',
      created_at TEXT NOT NULL,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wishlist (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, product_id),
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      discount_type TEXT NOT NULL,
      discount_value INTEGER NOT NULL,
      min_order_bdt INTEGER DEFAULT 0,
      max_discount_bdt INTEGER,
      usage_limit INTEGER DEFAULT 100,
      times_used INTEGER DEFAULT 0,
      expires_at TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      label TEXT DEFAULT 'Home',
      recipient_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      district TEXT NOT NULL,
      area TEXT NOT NULL,
      full_address TEXT NOT NULL,
      postal_code TEXT,
      is_default INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS website_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS homepage_sections (
      id TEXT PRIMARY KEY,
      section_key TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT,
      cta_text TEXT,
      cta_link TEXT,
      is_enabled INTEGER DEFAULT 1,
      config_json TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_launches (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      launch_time TEXT NOT NULL,
      notify_subscribers_count INTEGER DEFAULT 0,
      status TEXT DEFAULT 'scheduled',
      created_at TEXT NOT NULL,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS admin_activity_logs (
      id TEXT PRIMARY KEY,
      admin_user_id TEXT NOT NULL,
      action_type TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL
    );

    -- Create Indexes for performance
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
    CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
    CREATE INDEX IF NOT EXISTS idx_wishlist_user ON wishlist(user_id);
  `);

  // Seed default admin, settings, and original BLEZ products if empty
  seedInitialData(db);
  persistDb();
}

function seedInitialData(db: Database) {
  // Check if admin exists
  const adminRes = db.exec("SELECT id FROM users WHERE email = 'admin@blez.com.bd'");
  if (adminRes.length === 0 || adminRes[0].values.length === 0) {
    const adminPasswordHash = bcrypt.hashSync('blez2026', 10);
    const now = new Date().toISOString();
    
    // Seed Admin
    db.run(`INSERT INTO users (id, name, email, phone, password_hash, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ['user_admin_blez', 'BLEZ Master Admin', 'admin@blez.com.bd', '+8801700000000', adminPasswordHash, 'admin', now, now]
    );

    // Seed Demo Customer
    const customerPasswordHash = bcrypt.hashSync('blezcustomer', 10);
    db.run(`INSERT INTO users (id, name, email, phone, password_hash, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ['user_cust_01', 'Tanvir Ahmed', 'tanvir@gmail.com', '01712345678', customerPasswordHash, 'customer', now, now]
    );

    // Seed Categories
    const categories = [
      {
        id: 'cat_audio',
        name: 'Acoustic & Audio',
        slug: 'acoustic-audio',
        description: 'Bespoke high-fidelity personal sound systems engineered in Bangladesh.',
        image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
        sort_order: 1
      },
      {
        id: 'cat_wearables',
        name: 'Smart Hardware',
        slug: 'smart-hardware',
        description: 'Futuristic EDC and connected tactile accessories crafted for modern creators.',
        image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
        sort_order: 2
      },
      {
        id: 'cat_lifestyle',
        name: 'Cyber Minimalist',
        slug: 'cyber-minimalist',
        description: 'Original high-durability apparel and tactile gear designed by BLEZ.',
        image_url: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=800&q=80',
        sort_order: 3
      }
    ];

    for (const cat of categories) {
      db.run(`INSERT INTO categories (id, name, slug, description, image_url, sort_order, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
        [cat.id, cat.name, cat.slug, cat.description, cat.image_url, cat.sort_order, now]
      );
    }

    // Seed Initial BLEZ Original Products
    const products = [
      {
        id: 'prod_blez_zenith',
        name: 'BLEZ Zenith-X True Wireless Earbuds',
        slug: 'blez-zenith-x-tws',
        tag_line: 'Titanium-coated planar drivers with 48dB Hybrid ANC.',
        description: 'The BLEZ Zenith-X is an original acoustic masterpiece designed for audiophiles. Engineered with custom 11mm beryllium-infused drivers, quad-mic ENC for crystal-clear Dhaka commutes, and high-res LDAC decoding.',
        detailed_specs: JSON.stringify({
          "Driver": "11mm Beryllium Dynamic + Planar Tweeter",
          "ANC Depth": "Up to -48dB Adaptive Noise Cancellation",
          "Battery Life": "9 hours single charge, 38 hours with billet aluminum case",
          "Water Resistance": "IPX7 Hydrophobic Nano-coating",
          "Connectivity": "Bluetooth 5.4 with LDAC, AAC, SBC",
          "Origin": "Designed & Assembled by BLEZ Labs, Dhaka"
        }),
        features_json: JSON.stringify([
          "Spatial 3D Sound Engine calibrated for cinematic staging",
          "Billet Aerospace-Grade Aluminum Charging Chamber",
          "Ultra-low latency (28ms) Dedicated Gaming & Studio Mode",
          "bKash/Nagad Instant Priority Warranty Registration"
        ]),
        base_price_bdt: 4499,
        compare_at_price_bdt: 5999,
        discount_percent: 25,
        category_id: 'cat_audio',
        status: 'published',
        is_featured: 1,
        is_new: 1,
        is_coming_soon: 0,
        three_d_model_type: 'audio_pod',
        three_d_primary_color: '#06b6d4',
        sku: 'BLZ-AUD-ZNX-01',
        total_stock: 45,
        images: [
          'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=900&q=80',
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&q=80',
          'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=900&q=80'
        ],
        variants: [
          { id: 'var_znx_stealth', title: 'Obsidian Stealth', color_name: 'Obsidian Black', color_hex: '#111827', size: 'Standard', sku: 'BLZ-ZNX-OBS', stock: 25, price_override_bdt: 4499 },
          { id: 'var_znx_silver', title: 'Cyber Chrome', color_name: 'Cyber Chrome', color_hex: '#94a3b8', size: 'Standard', sku: 'BLZ-ZNX-CRM', stock: 20, price_override_bdt: 4499 }
        ]
      },
      {
        id: 'prod_blez_pulse',
        name: 'BLEZ Pulse Chrono Cybernetic Timepiece',
        slug: 'blez-pulse-chrono',
        tag_line: 'Sapphire crystal dual-layer AMOLED with 14-day battery.',
        description: 'BLEZ Pulse Chrono combines raw aviation aesthetic with precision biometric sensors. Monolithic 316L stainless steel chassis milled to 0.01mm tolerance with custom cybernetic UI dial faces.',
        detailed_specs: JSON.stringify({
          "Display": "1.43\" Ultra Retina AMOLED 466x466 (1000 nits)",
          "Case Material": "CNC Milled 316L Surgical Stainless Steel",
          "Glass": "Pure Synthetic Sapphire Crystal",
          "Sensors": "Optical Heart Rate, SpO2, Skin Temp, 6-Axis Gyro",
          "Water Rating": "5 ATM (50 meters depth)",
          "Battery": "420mAh High-Density Polymer (Up to 14 Days)"
        }),
        features_json: JSON.stringify([
          "Dual-Layer Display Matrix with Always-On Ambient Glaze",
          "Integrated BLEZ Dhaka Transit & NFC Smart Key Module",
          "Aircraft Grade Fluoroelastomer and Metal Link Bands included",
          "Seamless Companion App with Zero Cloud Tracker Lock-in"
        ]),
        base_price_bdt: 6899,
        compare_at_price_bdt: 8500,
        discount_percent: 18,
        category_id: 'cat_wearables',
        status: 'published',
        is_featured: 1,
        is_new: 1,
        is_coming_soon: 0,
        three_d_model_type: 'smart_watch',
        three_d_primary_color: '#f59e0b',
        sku: 'BLZ-WRB-PLS-02',
        total_stock: 30,
        images: [
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=80',
          'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=900&q=80',
          'https://images.unsplash.com/photo-1544117518-30df57809dd1?w=900&q=80'
        ],
        variants: [
          { id: 'var_pls_titanium', title: 'Matte Titanium Gray', color_name: 'Titanium Gray', color_hex: '#475569', size: '44mm', sku: 'BLZ-PLS-TTN', stock: 18, price_override_bdt: 6899 },
          { id: 'var_pls_gold', title: 'Amber Gold Edition', color_name: 'Amber Gold', color_hex: '#d97706', size: '44mm', sku: 'BLZ-PLS-AMB', stock: 12, price_override_bdt: 7199 }
        ]
      },
      {
        id: 'prod_blez_quantum_speaker',
        name: 'BLEZ Quantum 360 Spatial Acoustic Cylinder',
        slug: 'blez-quantum-360-speaker',
        tag_line: '60W Omnidirectional High-Res Smart Amplifier.',
        description: 'Immersive sound sculpture featuring twin high-excursion woofers and ambient kinetic light ring. Tuned for rich acoustic warmth and deep sub-bass frequencies.',
        detailed_specs: JSON.stringify({
          "Power Output": "60W RMS (Peak 90W) Bi-Amplified",
          "Frequency Range": "35Hz – 22,000Hz",
          "Cabinet": "Acoustic Composite with Matte Soft-Touch Coating",
          "Inputs": "Bluetooth 5.3, USB-C Lossless Audio, 3.5mm AUX",
          "Battery Life": "Up to 20 Hours playback (8000mAh Battery)"
        }),
        features_json: JSON.stringify([
          "360-degree True Omnidirectional Sound Diffuser",
          "Dynamic Bass Radiator with RGB Reactive Luminescence",
          "BLEZ Link: Pair 2 speakers for True Wireless Stereo",
          "Fast Charging: 30 mins charge gives 6 hours playtime"
        ]),
        base_price_bdt: 5299,
        compare_at_price_bdt: 6999,
        discount_percent: 24,
        category_id: 'cat_audio',
        status: 'published',
        is_featured: 1,
        is_new: 0,
        is_coming_soon: 0,
        three_d_model_type: 'speaker_cylinder',
        three_d_primary_color: '#8b5cf6',
        sku: 'BLZ-AUD-QTM-03',
        total_stock: 22,
        images: [
          'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=900&q=80',
          'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900&q=80'
        ],
        variants: [
          { id: 'var_qtm_dark', title: 'Dark Graphite', color_name: 'Dark Graphite', color_hex: '#1e293b', size: 'Medium', sku: 'BLZ-QTM-DRK', stock: 12, price_override_bdt: 5299 },
          { id: 'var_qtm_white', title: 'Arctic Frost', color_name: 'Arctic Frost', color_hex: '#f1f5f9', size: 'Medium', sku: 'BLZ-QTM-ARC', stock: 10, price_override_bdt: 5299 }
        ]
      },
      {
        id: 'prod_blez_phantom_hoodie',
        name: 'BLEZ Phantom HexTech Waterproof Overshirt',
        slug: 'blez-phantom-hextech-overshirt',
        tag_line: 'Graphene-infused ripstop fabric with magnetic storm closures.',
        description: 'Engineered for Dhaka monsoon storms and urban cyber aesthetics. Breathable waterproof membrane with laser-cut ventilation ports and Fidlock magnetic utility pockets.',
        detailed_specs: JSON.stringify({
          "Material": "3-Layer Graphene Ripstop Nylon (20,000mm Hydrostatic Head)",
          "Zippers": "YKK AquaGuard Waterproof Zippers",
          "Hardware": "German Fidlock Magnetic Buckles",
          "Pockets": "7 Functional Ergonomic Compartments with RFID Shielding"
        }),
        features_json: JSON.stringify([
          "Thermal Graphene Grid lining for temperature self-regulation",
          "Concealed Passport & Dhaka Metro Smartcard Wrist Sleeve",
          "Reflective BLEZ Cyber Monogram for nighttime visibility",
          "100% Windproof & Waterproof Construction"
        ]),
        base_price_bdt: 3899,
        compare_at_price_bdt: 4999,
        discount_percent: 22,
        category_id: 'cat_lifestyle',
        status: 'published',
        is_featured: 0,
        is_new: 1,
        is_coming_soon: 0,
        three_d_model_type: 'tactical_apparel',
        three_d_primary_color: '#10b981',
        sku: 'BLZ-APP-PHT-04',
        total_stock: 35,
        images: [
          'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900&q=80',
          'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?w=900&q=80'
        ],
        variants: [
          { id: 'var_pht_m_blk', title: 'Size M / Tech Black', color_name: 'Tech Black', color_hex: '#0f172a', size: 'M', sku: 'BLZ-PHT-M-BLK', stock: 10, price_override_bdt: 3899 },
          { id: 'var_pht_l_blk', title: 'Size L / Tech Black', color_name: 'Tech Black', color_hex: '#0f172a', size: 'L', sku: 'BLZ-PHT-L-BLK', stock: 15, price_override_bdt: 3899 },
          { id: 'var_pht_xl_blk', title: 'Size XL / Tech Black', color_name: 'Tech Black', color_hex: '#0f172a', size: 'XL', sku: 'BLZ-PHT-XL-BLK', stock: 10, price_override_bdt: 3899 }
        ]
      },
      {
        id: 'prod_blez_aero_drone',
        name: 'BLEZ Aero-1 Precision 4K Micro Gimbal Drone',
        slug: 'blez-aero-1-micro-drone',
        tag_line: 'Sub-249g ultra-lightweight autonomous cinematic flyer.',
        description: 'Next-generation aerial creator tool designed by BLEZ Labs. 3-axis mechanical gimbal with 1/1.3-inch CMOS 4K sensor, 34-minute flight time, and obstacle avoidance matrix.',
        detailed_specs: JSON.stringify({
          "Weight": "242 grams (No license required in BD)",
          "Camera": "4K/60fps HDR, 48MP RAW Stills, 1/1.3\" CMOS Sensor",
          "Flight Time": "34 Minutes on Smart Battery Pack",
          "Transmission": "10km BLEZ OcuStream HD Video Link",
          "Gimbal": "3-Axis Ultra-Stabilized Mechanical Gimbal"
        }),
        features_json: JSON.stringify([
          "Omnidirectional LiDAR Night Flight Sensing",
          "Pre-programmed Cinematic QuickShots (Dronie, Helix, Rocket)",
          "Foldable Palm-Sized Aerodynamic Magnesium Alloy Frame",
          "Full 1-Year BLEZ Dhaka Instant Replacement Warranty"
        ]),
        base_price_bdt: 18499,
        compare_at_price_bdt: 22000,
        discount_percent: 15,
        category_id: 'cat_wearables',
        status: 'coming_soon',
        is_featured: 1,
        is_new: 1,
        is_coming_soon: 1,
        launch_date: '2026-09-15',
        launch_time: '20:00',
        three_d_model_type: 'drone_cyber',
        three_d_primary_color: '#ec4899',
        sku: 'BLZ-WRB-DRN-05',
        total_stock: 0,
        images: [
          'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?w=900&q=80',
          'https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=900&q=80'
        ],
        variants: [
          { id: 'var_drn_std', title: 'Fly More Creator Kit', color_name: 'Stealth White/Orange', color_hex: '#f8fafc', size: 'Creator Combo', sku: 'BLZ-DRN-CMB', stock: 0, price_override_bdt: 18499 }
        ]
      },
      {
        id: 'prod_blez_titan_power',
        name: 'BLEZ Titan-Power 140W GaN Cyber Charging Hub',
        slug: 'blez-titan-power-140w',
        tag_line: 'Multi-port Gallium Nitride fast charger with real-time OLED telemetry.',
        description: 'Ultra-compact power station powering your laptop, smartphone, and BLEZ audio gear simultaneously with smart dynamic wattage allocation and interactive power display.',
        detailed_specs: JSON.stringify({
          "Total Output": "140W Maximum Power Delivery 3.1",
          "Ports": "3x USB-C PD3.1, 1x USB-A QC4+",
          "Display": "0.96\" Crisp OLED Real-time Volt/Amp/Watt Meter",
          "Safety": "GaNPrime thermal dissipation with Over-temp shutdown"
        }),
        features_json: JSON.stringify([
          "Real-time voltage and amperage diagnostic screen",
          "Charges MacBook Pro 16\" to 50% in just 28 minutes",
          "Aviation certified flame-retardant translucent poly-carbonate",
          "Includes 240W braided braided silicone magnetic cable"
        ]),
        base_price_bdt: 3299,
        compare_at_price_bdt: 4200,
        discount_percent: 21,
        category_id: 'cat_wearables',
        status: 'published',
        is_featured: 0,
        is_new: 1,
        is_coming_soon: 0,
        three_d_model_type: 'power_cube',
        three_d_primary_color: '#eab308',
        sku: 'BLZ-PWR-TTN-06',
        total_stock: 40,
        images: [
          'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=900&q=80',
          'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=900&q=80'
        ],
        variants: [
          { id: 'var_ttn_translucent', title: 'Cyber Translucent Smoke', color_name: 'Smoke Gray', color_hex: '#334155', size: '140W', sku: 'BLZ-TTN-140', stock: 40, price_override_bdt: 3299 }
        ]
      }
    ];

    for (const p of products) {
      db.run(`INSERT INTO products (
        id, name, slug, tag_line, description, detailed_specs, features_json,
        base_price_bdt, compare_at_price_bdt, discount_percent, category_id, status,
        is_featured, is_new, is_coming_soon, launch_date, launch_time,
        three_d_model_type, three_d_primary_color, sku, total_stock, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.id, p.name, p.slug, p.tag_line, p.description, p.detailed_specs, p.features_json,
        p.base_price_bdt, p.compare_at_price_bdt, p.discount_percent, p.category_id, p.status,
        p.is_featured, p.is_new, p.is_coming_soon, p.launch_date || null, p.launch_time || null,
        p.three_d_model_type, p.three_d_primary_color, p.sku, p.total_stock, now, now
      ]);

      // Insert images
      p.images.forEach((imgUrl, idx) => {
        db.run(`INSERT INTO product_images (id, product_id, image_url, alt_text, is_primary, sort_order)
          VALUES (?, ?, ?, ?, ?, ?)`,
          [`img_${p.id}_${idx}`, p.id, imgUrl, `${p.name} Image ${idx + 1}`, idx === 0 ? 1 : 0, idx]
        );
      });

      // Insert variants
      for (const v of p.variants) {
        db.run(`INSERT INTO product_variants (id, product_id, title, size, color_name, color_hex, sku, price_override_bdt, stock, is_active)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [v.id, p.id, v.title, v.size, v.color_name, v.color_hex, v.sku, v.price_override_bdt, v.stock]
        );

        // Inventory record
        db.run(`INSERT INTO inventory (id, product_id, variant_id, stock_quantity, low_stock_threshold, location, last_updated)
          VALUES (?, ?, ?, ?, 5, 'BLEZ Dhaka Central Warehouse', ?)`,
          [`inv_${v.id}`, p.id, v.id, v.stock, now]
        );
      }

      // If product has launch_date, insert into product_launches
      if (p.is_coming_soon) {
        db.run(`INSERT INTO product_launches (id, product_id, title, description, launch_time, notify_subscribers_count, status, created_at)
          VALUES (?, ?, ?, ?, ?, 142, 'scheduled', ?)`,
          [`lnch_${p.id}`, p.id, p.name, p.tag_line, `${p.launch_date}T${p.launch_time || '20:00'}:00`, now]
        );
      }
    }

    // Seed Sample Reviews for Zenith-X and Pulse
    const reviews = [
      {
        id: 'rev_01',
        product_id: 'prod_blez_zenith',
        customer_name: 'Fahim Rahman',
        rating: 5,
        title: 'Outstanding Soundstage & ANC for Dhaka Commute',
        review_text: 'I was blown away by the clarity and ANC depth of the Zenith-X. Better sound tuning than many imported 15k TWS. Delivered to Banani in 24 hours via bKash payment verification.',
        is_verified_purchase: 1,
        created_at: now
      },
      {
        id: 'rev_02',
        product_id: 'prod_blez_zenith',
        customer_name: 'Nusrat Jahan',
        rating: 5,
        title: 'Premium build, love the aluminum case',
        review_text: 'The metallic tactile weight feels luxurious. Mic quality is top-notch in traffic noise.',
        is_verified_purchase: 1,
        created_at: now
      },
      {
        id: 'rev_03',
        product_id: 'prod_blez_pulse',
        customer_name: 'Saadman Sakib',
        rating: 5,
        title: 'Cyberpunk masterpiece on the wrist',
        review_text: 'The stainless steel case is heavy and premium. The AMOLED screen is super sharp under direct Bangladesh sunlight.',
        is_verified_purchase: 1,
        created_at: now
      }
    ];

    for (const r of reviews) {
      db.run(`INSERT INTO reviews (id, product_id, customer_name, rating, title, review_text, is_verified_purchase, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'approved', ?)`,
        [r.id, r.product_id, r.customer_name, r.rating, r.title, r.review_text, r.is_verified_purchase, r.created_at]
      );
    }

    // Seed Coupons
    const coupons = [
      {
        id: 'cpn_blez10',
        code: 'BLEZ10',
        discount_type: 'percentage',
        discount_value: 10,
        min_order_bdt: 2000,
        max_discount_bdt: 1000,
        usage_limit: 500,
        times_used: 14,
        expires_at: '2027-12-31',
        is_active: 1
      },
      {
        id: 'cpn_dhaka500',
        code: 'DHAKA500',
        discount_type: 'fixed',
        discount_value: 500,
        min_order_bdt: 5000,
        max_discount_bdt: 500,
        usage_limit: 200,
        times_used: 8,
        expires_at: '2027-12-31',
        is_active: 1
      },
      {
        id: 'cpn_launch20',
        code: 'LAUNCH20',
        discount_type: 'percentage',
        discount_value: 20,
        min_order_bdt: 3000,
        max_discount_bdt: 1500,
        usage_limit: 100,
        times_used: 3,
        expires_at: '2027-12-31',
        is_active: 1
      }
    ];

    for (const c of coupons) {
      db.run(`INSERT INTO coupons (id, code, discount_type, discount_value, min_order_bdt, max_discount_bdt, usage_limit, times_used, expires_at, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [c.id, c.code, c.discount_type, c.discount_value, c.min_order_bdt, c.max_discount_bdt, c.usage_limit, c.times_used, c.expires_at, c.is_active, now]
      );
    }

    // Seed Sample Initial Orders
    const sampleOrder1Id = 'ord_blez_001';
    db.run(`INSERT INTO orders (
      id, order_number, user_id, customer_name, customer_phone, customer_email,
      district, area, delivery_address, postal_code, order_notes,
      subtotal_bdt, delivery_fee_bdt, discount_bdt, total_bdt, coupon_code,
      order_status, payment_status, payment_method, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sampleOrder1Id, 'BLEZ-2026-000101', 'user_cust_01', 'Tanvir Ahmed', '01712345678', 'tanvir@gmail.com',
      'Dhaka', 'Gulshan-2', 'House 14, Road 45, Gulshan-2, Dhaka', '1212', 'Please call before delivery',
      4499, 80, 0, 4579, null,
      'Delivered', 'Paid', 'bKash', now, now
    ]);

    db.run(`INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, variant_title, unit_price_bdt, quantity, total_price_bdt, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['item_01', sampleOrder1Id, 'prod_blez_zenith', 'var_znx_stealth', 'BLEZ Zenith-X True Wireless Earbuds', 'Obsidian Stealth', 4499, 1, 4499, 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=900&q=80']
    );

    db.run(`INSERT INTO payments (id, order_id, payment_method, transaction_id, sender_phone, amount_bdt, payment_status, verified_by_admin, verified_at, admin_notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['pay_01', sampleOrder1Id, 'bKash', 'BK8A92K119Z', '01712345678', 4579, 'Paid', 'user_admin_blez', now, 'Payment confirmed via bKash merchant statement', now]
    );

    // Seed Sample Order 2 (Pending verification)
    const sampleOrder2Id = 'ord_blez_002';
    db.run(`INSERT INTO orders (
      id, order_number, user_id, customer_name, customer_phone, customer_email,
      district, area, delivery_address, postal_code, order_notes,
      subtotal_bdt, delivery_fee_bdt, discount_bdt, total_bdt, coupon_code,
      order_status, payment_status, payment_method, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sampleOrder2Id, 'BLEZ-2026-000102', 'user_cust_01', 'Kazi Mahfuzur', '01898765432', 'mahfuz@live.com',
      'Chattogram', 'GEC Circle', 'Building 5, Nasirabad Housing, Chattogram', '4000', 'Handle with care',
      6899, 150, 500, 6549, 'DHAKA500',
      'Confirmed', 'Manually verified', 'Nagad', now, now
    ]);

    db.run(`INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, variant_title, unit_price_bdt, quantity, total_price_bdt, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['item_02', sampleOrder2Id, 'prod_blez_pulse', 'var_pls_titanium', 'BLEZ Pulse Chrono Cybernetic Timepiece', 'Matte Titanium Gray', 6899, 1, 6899, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=80']
    );

    db.run(`INSERT INTO payments (id, order_id, payment_method, transaction_id, sender_phone, amount_bdt, payment_status, verified_by_admin, verified_at, admin_notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['pay_02', sampleOrder2Id, 'Nagad', 'NGD7X49021M', '01898765432', 6549, 'Manually verified', 'user_admin_blez', now, 'Nagad reference verified against balance', now]
    );

    // Seed Website Settings & Homepage CMS
    const settings = [
      { key: 'site_name', value: 'BLEZ' },
      { key: 'site_tagline', value: 'Original Bangladeshi Precision Tech & Audio Brand' },
      { key: 'announcement_bar_text', value: '⚡ FREE EXPRESS DELIVERY ACROSS BANGLADESH ON ORDERS OVER ৳5,000 | bKash & Nagad INSTANT PAYMENT ACCEPTED' },
      { key: 'announcement_bar_enabled', value: 'true' },
      { key: 'bkash_merchant_number', value: '01890-BLEZ-01 (01890253901)' },
      { key: 'nagad_merchant_number', value: '01790-BLEZ-02 (01790253902)' },
      { key: 'support_phone', value: '+880 9617-BLEZBD (+8809617253923)' },
      { key: 'support_email', value: 'support@blez.com.bd' },
      { key: 'store_address', value: 'BLEZ Experience Studio, Level 6, Tech Tower, Banani C/A, Dhaka-1213, Bangladesh' },
      { key: 'delivery_fee_inside_dhaka', value: '80' },
      { key: 'delivery_fee_outside_dhaka', value: '150' },
      { key: 'free_delivery_threshold', value: '5000' },
      { key: 'social_facebook', value: 'https://facebook.com/blezofficialbd' },
      { key: 'social_instagram', value: 'https://instagram.com/blez.official' },
      { key: 'social_youtube', value: 'https://youtube.com/@blezbangladesh' }
    ];

    for (const s of settings) {
      db.run(`INSERT INTO website_settings (key, value, updated_at) VALUES (?, ?, ?)`, [s.key, s.value, now]);
    }

    // Seed Homepage CMS Sections
    const homepageSections = [
      {
        id: 'sec_hero',
        section_key: 'hero',
        title: 'PRECISION ARCHITECTED IN DHAKA.',
        subtitle: 'BLEZ is an original Bangladeshi digital hardware brand. We forge monolithic acoustics, cybernetic timepieces, and high-performance tactile gear for the next generation.',
        cta_text: 'EXPLORE BLEZ CREATIONS',
        cta_link: '/shop',
        is_enabled: 1,
        config_json: JSON.stringify({
          secondary_cta_text: 'UPCOMING LAUNCHES',
          secondary_cta_link: '#launches',
          badge_text: 'ORIGINAL PRODUCT BRAND • EST. 2026',
          hero_3d_enabled: true
        })
      },
      {
        id: 'sec_why_blez',
        section_key: 'why_blez',
        title: 'WHY BLEZ ORIGINALS',
        subtitle: 'Zero dropshipping. Zero generic catalog clones. Every product is envisioned, custom-tooled, and backed directly by our Dhaka engineering studio.',
        cta_text: 'OUR BRAND MANIFESTO',
        cta_link: '/about',
        is_enabled: 1,
        config_json: JSON.stringify({
          features: [
            { icon: 'Cpu', title: 'Original Tooling & Architecture', description: 'Every enclosure, driver acoustic chamber, and circuit firmware is prototyped and quality tested in Dhaka.' },
            { icon: 'ShieldCheck', title: '1-Year Rapid Replacement Warranty', description: 'Direct doorstep pickup and 48-hour hardware replacement anywhere across Bangladesh.' },
            { icon: 'CreditCard', title: 'Seamless bKash & Nagad Gateways', description: 'Instant transaction verification with tamper-proof automated receipt generation.' },
            { icon: 'Truck', title: 'Dhaka Next-Day & Nationwide Courier', description: 'Real-time tracked deliveries packed in tamper-evident sealed BLEZ security casing.' }
          ]
        })
      }
    ];

    for (const sec of homepageSections) {
      db.run(`INSERT INTO homepage_sections (id, section_key, title, subtitle, cta_text, cta_link, is_enabled, config_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [sec.id, sec.section_key, sec.title, sec.subtitle, sec.cta_text, sec.cta_link, sec.is_enabled, sec.config_json, now]
      );
    }

    console.log('BLEZ Database successfully seeded with original products, admin credentials, and real relations.');
  }
}
