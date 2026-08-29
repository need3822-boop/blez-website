import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { queryAll, queryOne, runQuery, executeTransaction } from './dbHelper.js';
import { AuthRequest, generateToken, requireAdmin, requireAuth } from './auth.js';

export const apiRouter = Router();

// ==========================================
// 1. AUTHENTICATION & PROFILE
// ==========================================

// Register customer
apiRouter.post('/auth/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const existing = await queryOne('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const id = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const passwordHash = bcrypt.hashSync(password, 10);
    const now = new Date().toISOString();

    await runQuery(
      `INSERT INTO users (id, name, email, phone, password_hash, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'customer', ?, ?)`,
      [id, name, email.toLowerCase(), phone || null, passwordHash, now, now]
    );

    const token = generateToken({ id, name, email: email.toLowerCase(), role: 'customer', phone });
    res.json({
      success: true,
      token,
      user: { id, name, email: email.toLowerCase(), role: 'customer', phone }
    });
  } catch (error: any) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
apiRouter.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await queryOne<{
      id: string;
      name: string;
      email: string;
      password_hash: string;
      role: 'admin' | 'customer';
      phone?: string;
      avatar_url?: string;
    }>('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isValid = bcrypt.compareSync(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone
    });

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar_url: user.avatar_url
      }
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user profile
apiRouter.get('/auth/me', async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  try {
    const user = await queryOne(
      'SELECT id, name, email, phone, role, avatar_url, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Update profile
apiRouter.put('/auth/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { name, phone } = req.body;
    const now = new Date().toISOString();
    await runQuery(
      'UPDATE users SET name = ?, phone = ?, updated_at = ? WHERE id = ?',
      [name, phone, now, req.user!.id]
    );
    const updated = await queryOne('SELECT id, name, email, phone, role FROM users WHERE id = ?', [req.user!.id]);
    res.json({ success: true, user: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Addresses
apiRouter.get('/auth/addresses', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const addresses = await queryAll('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC', [req.user!.id]);
    res.json({ addresses });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch addresses' });
  }
});

apiRouter.post('/auth/addresses', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { label, recipient_name, phone, district, area, full_address, postal_code, is_default } = req.body;
    const id = `addr_${Date.now()}`;
    const now = new Date().toISOString();

    if (is_default) {
      await runQuery('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user!.id]);
    }

    await runQuery(
      `INSERT INTO addresses (id, user_id, label, recipient_name, phone, district, area, full_address, postal_code, is_default, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.user!.id, label || 'Home', recipient_name, phone, district, area, full_address, postal_code || null, is_default ? 1 : 0, now]
    );

    res.json({ success: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add address' });
  }
});

apiRouter.delete('/auth/addresses/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await runQuery('DELETE FROM addresses WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete address' });
  }
});

// ==========================================
// 2. STOREFRONT CATEGORIES & PRODUCTS
// ==========================================

apiRouter.get('/categories', async (_req: Request, res: Response) => {
  try {
    const categories = await queryAll('SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC');
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

apiRouter.get('/products', async (req: Request, res: Response) => {
  try {
    const {
      category,
      search,
      minPrice,
      maxPrice,
      status,
      featured,
      isNew,
      comingSoon,
      sort = 'newest'
    } = req.query;

    let sql = `
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE (p.status = 'published' OR p.status = 'coming_soon')
    `;
    const params: any[] = [];

    if (category) {
      sql += ` AND (c.slug = ? OR c.id = ?)`;
      params.push(category, category);
    }

    if (search) {
      sql += ` AND (p.name LIKE ? OR p.tag_line LIKE ? OR p.description LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    if (minPrice) {
      sql += ` AND p.base_price_bdt >= ?`;
      params.push(Number(minPrice));
    }

    if (maxPrice) {
      sql += ` AND p.base_price_bdt <= ?`;
      params.push(Number(maxPrice));
    }

    if (featured === 'true' || featured === '1') {
      sql += ` AND p.is_featured = 1`;
    }

    if (isNew === 'true' || isNew === '1') {
      sql += ` AND p.is_new = 1`;
    }

    if (comingSoon === 'true' || comingSoon === '1') {
      sql += ` AND p.is_coming_soon = 1`;
    }

    // Sorting
    switch (sort) {
      case 'price_asc':
        sql += ` ORDER BY p.base_price_bdt ASC`;
        break;
      case 'price_desc':
        sql += ` ORDER BY p.base_price_bdt DESC`;
        break;
      case 'popular':
        sql += ` ORDER BY p.sales_count DESC, p.view_count DESC`;
        break;
      case 'newest':
      default:
        sql += ` ORDER BY p.created_at DESC`;
        break;
    }

    const products = await queryAll(sql, params);

    // Fetch images and primary image for each product
    for (const p of products) {
      const images = await queryAll(
        'SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC',
        [p.id]
      );
      p.images = images;
      p.primary_image = images.length > 0 ? images[0].image_url : null;
      
      const variants = await queryAll(
        'SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1',
        [p.id]
      );
      p.variants = variants;
    }

    res.json({ products });
  } catch (err) {
    console.error('Fetch products error:', err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

apiRouter.get('/products/:slug', async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const product = await queryOne<any>(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE (p.slug = ? OR p.id = ?) AND (p.status = 'published' OR p.status = 'coming_soon')`,
      [slug, slug]
    );

    if (!product) {
      return res.status(404).json({ error: 'BLEZ product not found' });
    }

    // Increment view count asynchronously
    runQuery('UPDATE products SET view_count = view_count + 1 WHERE id = ?', [product.id]).catch(() => {});

    // Parse JSON specs & features
    try {
      product.detailed_specs = product.detailed_specs ? JSON.parse(product.detailed_specs) : {};
    } catch {
      product.detailed_specs = {};
    }

    try {
      product.features_json = product.features_json ? JSON.parse(product.features_json) : [];
    } catch {
      product.features_json = [];
    }

    // Images
    product.images = await queryAll(
      'SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC',
      [product.id]
    );

    // Variants with live inventory
    const variants = await queryAll(
      `SELECT pv.*, inv.stock_quantity as available_stock
       FROM product_variants pv
       LEFT JOIN inventory inv ON pv.id = inv.variant_id
       WHERE pv.product_id = ? AND pv.is_active = 1`,
      [product.id]
    );
    product.variants = variants;

    // Approved Reviews
    const reviews = await queryAll(
      `SELECT * FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC`,
      [product.id]
    );
    product.reviews = reviews;

    // Calculate rating
    if (reviews.length > 0) {
      const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
      product.average_rating = Number((sum / reviews.length).toFixed(1));
      product.review_count = reviews.length;
    } else {
      product.average_rating = 5.0;
      product.review_count = 0;
    }

    // Related Products (from same category)
    const related = await queryAll(
      `SELECT p.id, p.name, p.slug, p.base_price_bdt, p.compare_at_price_bdt, p.discount_percent, p.is_coming_soon,
              (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC LIMIT 1) as primary_image
       FROM products p
       WHERE p.category_id = ? AND p.id != ? AND (p.status = 'published' OR p.status = 'coming_soon')
       LIMIT 4`,
      [product.category_id, product.id]
    );
    product.related_products = related;

    res.json({ product });
  } catch (err) {
    console.error('Fetch product detail error:', err);
    res.status(500).json({ error: 'Failed to fetch product detail' });
  }
});

// ==========================================
// 3. PRODUCT LAUNCHES & COUNTDOWNS
// ==========================================

apiRouter.get('/launches', async (_req: Request, res: Response) => {
  try {
    const launches = await queryAll(`
      SELECT p.id, p.name, p.slug, p.tag_line, p.description, p.base_price_bdt,
             p.launch_date, p.launch_time, p.three_d_model_type, p.three_d_primary_color,
             (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC LIMIT 1) as primary_image,
             pl.notify_subscribers_count
      FROM products p
      LEFT JOIN product_launches pl ON p.id = pl.product_id
      WHERE p.is_coming_soon = 1 AND p.launch_date IS NOT NULL
      ORDER BY p.launch_date ASC, p.launch_time ASC
    `);

    res.json({ launches });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch launches' });
  }
});

apiRouter.post('/launches/:id/notify', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    const { id } = req.params;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    await runQuery(
      `UPDATE product_launches SET notify_subscribers_count = notify_subscribers_count + 1 WHERE product_id = ?`,
      [id]
    );

    res.json({ success: true, message: "You're registered for launch priority notifications!" });
  } catch (err) {
    res.status(500).json({ error: 'Failed to subscribe' });
  }
});

// ==========================================
// 4. COUPONS
// ==========================================

apiRouter.post('/coupons/validate', async (req: Request, res: Response) => {
  try {
    const { code, subtotal } = req.body;
    if (!code) return res.status(400).json({ error: 'Coupon code required' });

    const coupon = await queryOne<any>(
      `SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND is_active = 1`,
      [code.trim()]
    );

    if (!coupon) {
      return res.status(400).json({ error: 'Invalid or inactive coupon code' });
    }

    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      return res.status(400).json({ error: 'This coupon has expired' });
    }

    if (coupon.usage_limit && coupon.times_used >= coupon.usage_limit) {
      return res.status(400).json({ error: 'Coupon usage limit reached' });
    }

    if (subtotal < coupon.min_order_bdt) {
      return res.status(400).json({
        error: `Minimum order of ৳${coupon.min_order_bdt.toLocaleString()} required for this coupon`
      });
    }

    let discountAmount = 0;
    if (coupon.discount_type === 'percentage') {
      discountAmount = Math.round((subtotal * coupon.discount_value) / 100);
      if (coupon.max_discount_bdt && discountAmount > coupon.max_discount_bdt) {
        discountAmount = coupon.max_discount_bdt;
      }
    } else {
      discountAmount = coupon.discount_value;
    }

    res.json({
      valid: true,
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      discount_bdt: discountAmount,
      message: `Coupon ${coupon.code} applied! You save ৳${discountAmount.toLocaleString()}`
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to validate coupon' });
  }
});

// ==========================================
// 5. CHECKOUT & ORDERS (BANGLADESH BDT)
// ==========================================

apiRouter.post('/orders/checkout', async (req: AuthRequest, res: Response) => {
  try {
    const {
      customer_name,
      customer_phone,
      customer_email,
      district,
      area,
      delivery_address,
      postal_code,
      order_notes,
      payment_method, // 'bKash' | 'Nagad'
      transaction_id,
      sender_phone,
      coupon_code,
      items // [{ product_id, variant_id, quantity }]
    } = req.body;

    // Strict validation
    if (!customer_name || !customer_phone || !district || !area || !delivery_address) {
      return res.status(400).json({ error: 'Please provide full delivery address and contact information' });
    }

    if (!payment_method || !['bKash', 'Nagad'].includes(payment_method)) {
      return res.status(400).json({ error: 'Please select a valid Bangladeshi payment method (bKash or Nagad)' });
    }

    if (!transaction_id || transaction_id.trim().length < 6) {
      return res.status(400).json({ error: 'Please enter a valid Transaction ID (TrxID) from your bKash/Nagad app or SMS' });
    }

    if (!sender_phone || sender_phone.trim().length < 11) {
      return res.status(400).json({ error: 'Please provide the 11-digit mobile number used to send payment' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // Calculate exact pricing from DB to prevent client manipulation
    let subtotalBDT = 0;
    const validatedItems: any[] = [];

    for (const item of items) {
      const product = await queryOne<any>(
        `SELECT id, name, slug, base_price_bdt, status, is_coming_soon, total_stock FROM products WHERE id = ?`,
        [item.product_id]
      );

      if (!product) {
        return res.status(400).json({ error: `Product ID ${item.product_id} no longer exists` });
      }

      if (product.status !== 'published' || product.is_coming_soon === 1) {
        return res.status(400).json({ error: `${product.name} is currently Coming Soon / not yet available for purchase` });
      }

      let variantTitle = 'Standard';
      let unitPrice = product.base_price_bdt;
      let variantStock = product.total_stock;

      if (item.variant_id) {
        const variant = await queryOne<any>(
          `SELECT id, title, price_override_bdt, stock FROM product_variants WHERE id = ? AND product_id = ?`,
          [item.variant_id, product.id]
        );
        if (variant) {
          variantTitle = variant.title;
          if (variant.price_override_bdt) unitPrice = variant.price_override_bdt;
          variantStock = variant.stock;
        }
      }

      if (variantStock < item.quantity) {
        return res.status(400).json({
          error: `Insufficient stock for ${product.name} (${variantTitle}). Only ${variantStock} available.`
        });
      }

      // Fetch primary image
      const img = await queryOne<any>(
        `SELECT image_url FROM product_images WHERE product_id = ? ORDER BY is_primary DESC LIMIT 1`,
        [product.id]
      );

      const itemTotal = unitPrice * item.quantity;
      subtotalBDT += itemTotal;

      validatedItems.push({
        product_id: product.id,
        variant_id: item.variant_id || null,
        product_name: product.name,
        variant_title: variantTitle,
        unit_price_bdt: unitPrice,
        quantity: item.quantity,
        total_price_bdt: itemTotal,
        image_url: img ? img.image_url : null
      });
    }

    // Delivery calculation
    const isDhaka = district.trim().toLowerCase().includes('dhaka');
    let deliveryFeeBDT = isDhaka ? 80 : 150;
    if (subtotalBDT >= 5000) {
      deliveryFeeBDT = 0; // Free delivery above ৳5,000
    }

    // Coupon discount calculation
    let discountBDT = 0;
    let appliedCoupon = null;
    if (coupon_code) {
      const coupon = await queryOne<any>(
        `SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND is_active = 1`,
        [coupon_code.trim()]
      );
      if (coupon && (!coupon.expires_at || new Date(coupon.expires_at) >= new Date()) && subtotalBDT >= coupon.min_order_bdt) {
        if (coupon.discount_type === 'percentage') {
          discountBDT = Math.round((subtotalBDT * coupon.discount_value) / 100);
          if (coupon.max_discount_bdt && discountBDT > coupon.max_discount_bdt) {
            discountBDT = coupon.max_discount_bdt;
          }
        } else {
          discountBDT = coupon.discount_value;
        }
        appliedCoupon = coupon.code;
      }
    }

    const totalBDT = Math.max(0, subtotalBDT + deliveryFeeBDT - discountBDT);

    // Generate unique order number: BLEZ-2026-XXXXXX
    const countRow = await queryOne<{ total: number }>('SELECT COUNT(*) as total FROM orders');
    const orderIndex = (countRow?.total || 0) + 101;
    const orderNumber = `BLEZ-2026-${orderIndex.toString().padStart(6, '0')}`;
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    const userId = req.user ? req.user.id : null;

    // Atomic Database Transaction
    await executeTransaction((db) => {
      // 1. Insert order
      db.run(
        `INSERT INTO orders (
          id, order_number, user_id, customer_name, customer_phone, customer_email,
          district, area, delivery_address, postal_code, order_notes,
          subtotal_bdt, delivery_fee_bdt, discount_bdt, total_bdt, coupon_code,
          order_status, payment_status, payment_method, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 'Pending', ?, ?, ?)`,
        [
          orderId, orderNumber, userId, customer_name, customer_phone, customer_email || null,
          district, area, delivery_address, postal_code || null, order_notes || null,
          subtotalBDT, deliveryFeeBDT, discountBDT, totalBDT, appliedCoupon,
          payment_method, now, now
        ]
      );

      // 2. Insert order items & deduct stock
      for (const item of validatedItems) {
        const itemId = `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        db.run(
          `INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, variant_title, unit_price_bdt, quantity, total_price_bdt, image_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [itemId, orderId, item.product_id, item.variant_id, item.product_name, item.variant_title, item.unit_price_bdt, item.quantity, item.total_price_bdt, item.image_url]
        );

        // Deduct variant stock
        if (item.variant_id) {
          db.run(
            `UPDATE product_variants SET stock = MAX(0, stock - ?) WHERE id = ?`,
            [item.quantity, item.variant_id]
          );
          db.run(
            `UPDATE inventory SET stock_quantity = MAX(0, stock_quantity - ?), last_updated = ? WHERE variant_id = ?`,
            [item.quantity, now, item.variant_id]
          );
        }

        // Deduct main product stock & increment sales count
        db.run(
          `UPDATE products SET total_stock = MAX(0, total_stock - ?), sales_count = sales_count + ? WHERE id = ?`,
          [item.quantity, item.quantity, item.product_id]
        );
      }

      // 3. Insert payment record (Pending verification by admin / automated bKash/Nagad callback)
      const paymentId = `pay_${Date.now()}`;
      db.run(
        `INSERT INTO payments (id, order_id, payment_method, transaction_id, sender_phone, amount_bdt, payment_status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?)`,
        [paymentId, orderId, payment_method, transaction_id.trim().toUpperCase(), sender_phone.trim(), totalBDT, now]
      );

      // 4. Update coupon usage
      if (appliedCoupon) {
        db.run(`UPDATE coupons SET times_used = times_used + 1 WHERE code = ?`, [appliedCoupon]);
      }
    });

    res.json({
      success: true,
      order_id: orderId,
      order_number: orderNumber,
      total_bdt: totalBDT,
      payment_method,
      transaction_id: transaction_id.trim().toUpperCase(),
      message: 'Order created successfully! Our verification team is confirming your payment.'
    });
  } catch (err: any) {
    console.error('Checkout error:', err);
    res.status(500).json({ error: err.message || 'Checkout failed' });
  }
});

// Order tracking
apiRouter.get('/orders/track/:orderNumber', async (req: Request, res: Response) => {
  try {
    const { orderNumber } = req.params;
    const order = await queryOne<any>(
      `SELECT * FROM orders WHERE order_number = ? OR id = ?`,
      [orderNumber, orderNumber]
    );

    if (!order) {
      return res.status(404).json({ error: 'Order not found with this reference' });
    }

    const items = await queryAll('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    const payment = await queryOne('SELECT * FROM payments WHERE order_id = ?', [order.id]);

    res.json({
      order: {
        ...order,
        items,
        payment
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to track order' });
  }
});

// My orders (Customer)
apiRouter.get('/orders/my-orders', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const orders = await queryAll(
      `SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC`,
      [req.user!.id]
    );

    for (const ord of orders) {
      ord.items = await queryAll('SELECT * FROM order_items WHERE order_id = ?', [ord.id]);
      ord.payment = await queryOne('SELECT * FROM payments WHERE order_id = ?', [ord.id]);
    }

    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch customer orders' });
  }
});

// ==========================================
// 6. PAYMENT INFO & METHODS
// ==========================================

apiRouter.get('/payments/methods', async (_req: Request, res: Response) => {
  try {
    const bkashSetting = await queryOne('SELECT value FROM website_settings WHERE key = "bkash_merchant_number"');
    const nagadSetting = await queryOne('SELECT value FROM website_settings WHERE key = "nagad_merchant_number"');

    res.json({
      methods: [
        {
          id: 'bKash',
          name: 'bKash Merchant / Personal Payment',
          number: bkashSetting?.value || '01890253901',
          type: 'Merchant / Send Money / Payment',
          instructions: [
            'Open your bKash app or dial *247#',
            'Select "Make Payment" or "Send Money" to BLEZ Account: ' + (bkashSetting?.value || '01890253901'),
            'Enter the exact Total Order Amount in BDT (৳)',
            'Enter Reference: "BLEZ" or your mobile number',
            'Copy the Transaction ID (TrxID) received via SMS and paste it below'
          ],
          color: '#E2136E',
          logo: 'https://images.unsplash.com/photo-1556742049-0a67c5576839?w=100&q=80'
        },
        {
          id: 'Nagad',
          name: 'Nagad Direct Gateway',
          number: nagadSetting?.value || '01790253902',
          type: 'Merchant / Send Money',
          instructions: [
            'Open your Nagad app or dial *167#',
            'Select "Merchant Pay" or "Send Money" to BLEZ Account: ' + (nagadSetting?.value || '01790253902'),
            'Enter the exact Total Order Amount in BDT (৳)',
            'Enter Reference: "BLEZ"',
            'Copy the 8-10 digit Nagad Transaction ID and paste it in the checkout field'
          ],
          color: '#F7941D',
          logo: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=100&q=80'
        }
      ]
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load payment methods' });
  }
});

// ==========================================
// 7. REVIEWS & WISHLIST
// ==========================================

apiRouter.get('/reviews/product/:productId', async (req: Request, res: Response) => {
  try {
    const reviews = await queryAll(
      `SELECT * FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC`,
      [req.params.productId]
    );
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

apiRouter.post('/reviews', async (req: AuthRequest, res: Response) => {
  try {
    const { product_id, customer_name, rating, title, review_text } = req.body;
    if (!product_id || !customer_name || !rating || !review_text) {
      return res.status(400).json({ error: 'Missing required review fields' });
    }

    const id = `rev_${Date.now()}`;
    const now = new Date().toISOString();
    const userId = req.user ? req.user.id : null;

    // Check if user is verified purchaser
    let isVerified = 0;
    if (userId) {
      const purchase = await queryOne(
        `SELECT oi.id FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE o.user_id = ? AND oi.product_id = ? AND o.order_status IN ('Delivered', 'Processing', 'Confirmed')`,
        [userId, product_id]
      );
      if (purchase) isVerified = 1;
    }

    await runQuery(
      `INSERT INTO reviews (id, product_id, user_id, customer_name, rating, title, review_text, is_verified_purchase, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved', ?)`,
      [id, product_id, userId, customer_name, Number(rating), title || null, review_text, isVerified, now]
    );

    res.json({ success: true, message: 'Review submitted successfully!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

apiRouter.get('/wishlist', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const items = await queryAll(
      `SELECT p.*, (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC LIMIT 1) as primary_image
       FROM wishlist w
       JOIN products p ON w.product_id = p.id
       WHERE w.user_id = ?`,
      [req.user!.id]
    );
    res.json({ wishlist: items });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch wishlist' });
  }
});

apiRouter.post('/wishlist/toggle', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { product_id } = req.body;
    if (!product_id) return res.status(400).json({ error: 'Product ID required' });

    const existing = await queryOne(
      'SELECT id FROM wishlist WHERE user_id = ? AND product_id = ?',
      [req.user!.id, product_id]
    );

    if (existing) {
      await runQuery('DELETE FROM wishlist WHERE id = ?', [existing.id]);
      res.json({ success: true, in_wishlist: false, message: 'Removed from wishlist' });
    } else {
      const id = `wsh_${Date.now()}`;
      const now = new Date().toISOString();
      await runQuery(
        'INSERT INTO wishlist (id, user_id, product_id, created_at) VALUES (?, ?, ?, ?)',
        [id, req.user!.id, product_id, now]
      );
      res.json({ success: true, in_wishlist: true, message: 'Saved to BLEZ wishlist' });
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle wishlist' });
  }
});

// ==========================================
// 8. SETTINGS & HOMEPAGE CMS (PUBLIC)
// ==========================================

apiRouter.get('/settings', async (_req: Request, res: Response) => {
  try {
    const settings = await queryAll('SELECT key, value FROM website_settings');
    const settingsMap: Record<string, string> = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });
    res.json({ settings: settingsMap });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

apiRouter.get('/homepage', async (_req: Request, res: Response) => {
  try {
    const sections = await queryAll('SELECT * FROM homepage_sections WHERE is_enabled = 1');
    const sectionsMap: Record<string, any> = {};
    sections.forEach((sec) => {
      let config = {};
      try {
        config = sec.config_json ? JSON.parse(sec.config_json) : {};
      } catch {}
      sectionsMap[sec.section_key] = {
        ...sec,
        config
      };
    });
    res.json({ sections: sectionsMap });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch homepage data' });
  }
});

// ==========================================
// 9. ADMIN DASHBOARD & MANAGEMENT (PROTECTED)
// ==========================================

// Dashboard Metrics
apiRouter.get('/admin/metrics', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    // Total & today sales
    const salesTotal = await queryOne<{ total: number }>(
      `SELECT SUM(total_bdt) as total FROM orders WHERE payment_status IN ('Paid', 'Manually verified')`
    );

    const todayStr = new Date().toISOString().split('T')[0];
    const salesToday = await queryOne<{ total: number }>(
      `SELECT SUM(total_bdt) as total FROM orders WHERE payment_status IN ('Paid', 'Manually verified') AND created_at LIKE ?`,
      [`${todayStr}%`]
    );

    // Orders counts by status
    const orderStats = await queryAll<{ order_status: string; count: number }>(
      `SELECT order_status, COUNT(*) as count FROM orders GROUP BY order_status`
    );

    const orderStatMap: Record<string, number> = {
      Pending: 0,
      Confirmed: 0,
      Processing: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0
    };
    orderStats.forEach((s) => {
      orderStatMap[s.order_status] = s.count;
    });

    const totalOrders = await queryOne<{ count: number }>('SELECT COUNT(*) as count FROM orders');
    const totalCustomers = await queryOne<{ count: number }>("SELECT COUNT(*) as count FROM users WHERE role = 'customer'");

    // Product status breakdown
    const prodStats = await queryAll<{ status: string; count: number }>(
      `SELECT status, COUNT(*) as count FROM products GROUP BY status`
    );
    const prodStatMap: Record<string, number> = {
      published: 0,
      coming_soon: 0,
      draft: 0,
      unpublished: 0,
      sold_out: 0
    };
    prodStats.forEach((s) => {
      prodStatMap[s.status] = s.count;
    });

    const totalProducts = await queryOne<{ count: number }>('SELECT COUNT(*) as count FROM products');
    const lowStockCount = await queryOne<{ count: number }>(
      `SELECT COUNT(*) as count FROM inventory WHERE stock_quantity <= low_stock_threshold`
    );

    // Recent orders
    const recentOrders = await queryAll(
      `SELECT id, order_number, customer_name, customer_phone, total_bdt, order_status, payment_status, payment_method, created_at
       FROM orders ORDER BY created_at DESC LIMIT 6`
    );

    res.json({
      metrics: {
        total_sales_bdt: salesTotal?.total || 0,
        today_sales_bdt: salesToday?.total || 0,
        total_orders: totalOrders?.count || 0,
        orders_by_status: orderStatMap,
        total_customers: totalCustomers?.count || 0,
        total_products: totalProducts?.count || 0,
        products_by_status: prodStatMap,
        low_stock_products: lowStockCount?.count || 0,
        recent_orders: recentOrders
      }
    });
  } catch (err) {
    console.error('Admin metrics error:', err);
    res.status(500).json({ error: 'Failed to fetch admin metrics' });
  }
});

// Admin Product Management
apiRouter.get('/admin/products', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const products = await queryAll(`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.created_at DESC
    `);

    for (const p of products) {
      p.images = await queryAll('SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC', [p.id]);
      p.variants = await queryAll('SELECT * FROM product_variants WHERE product_id = ?', [p.id]);
    }

    res.json({ products });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch admin products' });
  }
});

apiRouter.post('/admin/products', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const {
      name,
      slug,
      tag_line,
      description,
      detailed_specs,
      features_json,
      base_price_bdt,
      compare_at_price_bdt,
      discount_percent,
      category_id,
      status,
      is_featured,
      is_new,
      is_coming_soon,
      launch_date,
      launch_time,
      three_d_model_type,
      three_d_primary_color,
      sku,
      total_stock,
      images, // array of image_url strings
      variants // array of { title, size, color_name, color_hex, sku, price_override_bdt, stock }
    } = req.body;

    if (!name || !base_price_bdt) {
      return res.status(400).json({ error: 'Product name and base price in BDT are required' });
    }

    const productId = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const productSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const now = new Date().toISOString();

    await executeTransaction((db) => {
      db.run(
        `INSERT INTO products (
          id, name, slug, tag_line, description, detailed_specs, features_json,
          base_price_bdt, compare_at_price_bdt, discount_percent, category_id, status,
          is_featured, is_new, is_coming_soon, launch_date, launch_time,
          three_d_model_type, three_d_primary_color, sku, total_stock, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          productId, name, productSlug, tag_line || null, description || '',
          typeof detailed_specs === 'object' ? JSON.stringify(detailed_specs) : detailed_specs || '{}',
          Array.isArray(features_json) ? JSON.stringify(features_json) : features_json || '[]',
          Number(base_price_bdt), compare_at_price_bdt ? Number(compare_at_price_bdt) : null,
          discount_percent ? Number(discount_percent) : 0, category_id || null, status || 'draft',
          is_featured ? 1 : 0, is_new ? 1 : 0, is_coming_soon ? 1 : 0,
          launch_date || null, launch_time || null,
          three_d_model_type || 'cyber_cube', three_d_primary_color || '#ff5500',
          sku || `BLZ-${Date.now().toString().slice(-6)}`,
          Number(total_stock) || 0, now, now
        ]
      );

      // Images
      if (Array.isArray(images)) {
        images.forEach((imgUrl: string, idx: number) => {
          db.run(
            `INSERT INTO product_images (id, product_id, image_url, alt_text, is_primary, sort_order)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [`img_${Date.now()}_${idx}`, productId, imgUrl, `${name} Image`, idx === 0 ? 1 : 0, idx]
          );
        });
      }

      // Variants
      if (Array.isArray(variants) && variants.length > 0) {
        variants.forEach((v: any, idx: number) => {
          const varId = `var_${Date.now()}_${idx}`;
          db.run(
            `INSERT INTO product_variants (id, product_id, title, size, color_name, color_hex, sku, price_override_bdt, stock, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [varId, productId, v.title || 'Standard', v.size || null, v.color_name || null, v.color_hex || null, v.sku || null, v.price_override_bdt ? Number(v.price_override_bdt) : null, Number(v.stock) || 0]
          );

          db.run(
            `INSERT INTO inventory (id, product_id, variant_id, stock_quantity, low_stock_threshold, location, last_updated)
             VALUES (?, ?, ?, ?, 5, 'BLEZ Dhaka Central Warehouse', ?)`,
            [`inv_${varId}`, productId, varId, Number(v.stock) || 0, now]
          );
        });
      }

      // If scheduled / coming soon launch
      if (is_coming_soon && launch_date) {
        db.run(
          `INSERT INTO product_launches (id, product_id, title, description, launch_time, notify_subscribers_count, status, created_at)
           VALUES (?, ?, ?, ?, ?, 0, 'scheduled', ?)`,
          [`lnch_${productId}`, productId, name, tag_line || '', `${launch_date}T${launch_time || '20:00'}:00`, now]
        );
      }

      // Admin log
      db.run(
        `INSERT INTO admin_activity_logs (id, admin_user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
         VALUES (?, ?, 'CREATE', 'PRODUCT', ?, ?, '127.0.0.1', ?)`,
        [`log_${Date.now()}`, req.user!.id, productId, `Created BLEZ product: ${name}`, now]
      );
    });

    res.json({ success: true, product_id: productId });
  } catch (err: any) {
    console.error('Create product error:', err);
    res.status(500).json({ error: err.message || 'Failed to create product' });
  }
});

apiRouter.put('/admin/products/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const {
      name,
      slug,
      tag_line,
      description,
      detailed_specs,
      features_json,
      base_price_bdt,
      compare_at_price_bdt,
      discount_percent,
      category_id,
      status,
      is_featured,
      is_new,
      is_coming_soon,
      launch_date,
      launch_time,
      three_d_model_type,
      three_d_primary_color,
      sku,
      total_stock,
      images,
      variants
    } = req.body;

    const now = new Date().toISOString();

    await executeTransaction((db) => {
      db.run(
        `UPDATE products SET
          name = ?, slug = ?, tag_line = ?, description = ?, detailed_specs = ?, features_json = ?,
          base_price_bdt = ?, compare_at_price_bdt = ?, discount_percent = ?, category_id = ?, status = ?,
          is_featured = ?, is_new = ?, is_coming_soon = ?, launch_date = ?, launch_time = ?,
          three_d_model_type = ?, three_d_primary_color = ?, sku = ?, total_stock = ?, updated_at = ?
         WHERE id = ?`,
        [
          name, slug, tag_line, description,
          typeof detailed_specs === 'object' ? JSON.stringify(detailed_specs) : detailed_specs,
          Array.isArray(features_json) ? JSON.stringify(features_json) : features_json,
          Number(base_price_bdt), compare_at_price_bdt ? Number(compare_at_price_bdt) : null,
          Number(discount_percent || 0), category_id || null, status,
          is_featured ? 1 : 0, is_new ? 1 : 0, is_coming_soon ? 1 : 0,
          launch_date || null, launch_time || null,
          three_d_model_type || 'cyber_cube', three_d_primary_color || '#ff5500',
          sku, Number(total_stock), now, id
        ]
      );

      // Re-save images if provided
      if (Array.isArray(images)) {
        db.run('DELETE FROM product_images WHERE product_id = ?', [id]);
        images.forEach((imgUrl: string, idx: number) => {
          db.run(
            `INSERT INTO product_images (id, product_id, image_url, alt_text, is_primary, sort_order)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [`img_${Date.now()}_${idx}`, id, imgUrl, `${name} Image`, idx === 0 ? 1 : 0, idx]
          );
        });
      }

      // Update or replace variants if provided
      if (Array.isArray(variants)) {
        db.run('DELETE FROM product_variants WHERE product_id = ?', [id]);
        variants.forEach((v: any, idx: number) => {
          const varId = v.id || `var_${Date.now()}_${idx}`;
          db.run(
            `INSERT INTO product_variants (id, product_id, title, size, color_name, color_hex, sku, price_override_bdt, stock, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [varId, id, v.title || 'Standard', v.size || null, v.color_name || null, v.color_hex || null, v.sku || null, v.price_override_bdt ? Number(v.price_override_bdt) : null, Number(v.stock) || 0]
          );

          // Update inventory table
          db.run(
            `INSERT OR REPLACE INTO inventory (id, product_id, variant_id, stock_quantity, low_stock_threshold, location, last_updated)
             VALUES (?, ?, ?, ?, 5, 'BLEZ Dhaka Central Warehouse', ?)`,
            [`inv_${varId}`, id, varId, Number(v.stock) || 0, now]
          );
        });
      }
    });

    res.json({ success: true, message: 'Product updated successfully' });
  } catch (err: any) {
    console.error('Update product error:', err);
    res.status(500).json({ error: err.message || 'Failed to update product' });
  }
});

apiRouter.delete('/admin/products/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    await runQuery('DELETE FROM products WHERE id = ?', [id]);
    res.json({ success: true, message: 'Product deleted from BLEZ store' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

apiRouter.post('/admin/products/:id/toggle-status', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'published' | 'coming_soon' | 'draft' | 'unpublished'
    const now = new Date().toISOString();
    await runQuery('UPDATE products SET status = ?, updated_at = ? WHERE id = ?', [status, now, id]);
    res.json({ success: true, status });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update product status' });
  }
});

// Admin Inventory Tracking
apiRouter.get('/admin/inventory', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const items = await queryAll(`
      SELECT inv.*, p.name as product_name, p.slug as product_slug, p.sku as product_sku,
             pv.title as variant_title, pv.sku as variant_sku,
             (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC LIMIT 1) as primary_image
      FROM inventory inv
      JOIN products p ON inv.product_id = p.id
      LEFT JOIN product_variants pv ON inv.variant_id = pv.id
      ORDER BY inv.stock_quantity ASC
    `);

    res.json({ inventory: items });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch inventory' });
  }
});

apiRouter.put('/admin/inventory/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { stock_quantity, low_stock_threshold, location } = req.body;
    const now = new Date().toISOString();

    const inv = await queryOne<any>('SELECT * FROM inventory WHERE id = ?', [id]);
    if (!inv) return res.status(404).json({ error: 'Inventory record not found' });

    await runQuery(
      `UPDATE inventory SET stock_quantity = ?, low_stock_threshold = ?, location = ?, last_updated = ? WHERE id = ?`,
      [Number(stock_quantity), Number(low_stock_threshold || 5), location || 'BLEZ Dhaka Central Warehouse', now, id]
    );

    // Update variant stock
    if (inv.variant_id) {
      await runQuery('UPDATE product_variants SET stock = ? WHERE id = ?', [Number(stock_quantity), inv.variant_id]);
    }

    // Recalculate total product stock
    const sumRow = await queryOne<{ total: number }>(
      'SELECT SUM(stock_quantity) as total FROM inventory WHERE product_id = ?',
      [inv.product_id]
    );
    if (sumRow) {
      await runQuery('UPDATE products SET total_stock = ? WHERE id = ?', [sumRow.total, inv.product_id]);
    }

    res.json({ success: true, message: 'Stock updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update stock' });
  }
});

// Admin Order Management & bKash/Nagad Payment Verification
apiRouter.get('/admin/orders', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { status, payment_status, search } = req.query;
    let sql = 'SELECT * FROM orders WHERE 1=1';
    const params: any[] = [];

    if (status) {
      sql += ' AND order_status = ?';
      params.push(status);
    }

    if (payment_status) {
      sql += ' AND payment_status = ?';
      params.push(payment_status);
    }

    if (search) {
      sql += ' AND (order_number LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    sql += ' ORDER BY created_at DESC';
    const orders = await queryAll(sql, params);

    for (const o of orders) {
      o.items = await queryAll('SELECT * FROM order_items WHERE order_id = ?', [o.id]);
      o.payment = await queryOne('SELECT * FROM payments WHERE order_id = ?', [o.id]);
    }

    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch admin orders' });
  }
});

apiRouter.put('/admin/orders/:id/status', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { order_status } = req.body; // 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled'
    const now = new Date().toISOString();

    await runQuery('UPDATE orders SET order_status = ?, updated_at = ? WHERE id = ?', [order_status, now, id]);

    // If cancelled, restore stock
    if (order_status === 'Cancelled') {
      const items = await queryAll('SELECT product_id, variant_id, quantity FROM order_items WHERE order_id = ?', [id]);
      for (const item of items) {
        if (item.variant_id) {
          await runQuery('UPDATE product_variants SET stock = stock + ? WHERE id = ?', [item.quantity, item.variant_id]);
          await runQuery('UPDATE inventory SET stock_quantity = stock_quantity + ? WHERE variant_id = ?', [item.quantity, item.variant_id]);
        }
        await runQuery('UPDATE products SET total_stock = total_stock + ? WHERE id = ?', [item.quantity, item.product_id]);
      }
    }

    res.json({ success: true, order_status });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

apiRouter.post('/admin/orders/:id/verify-payment', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { payment_status, admin_notes } = req.body; // 'Paid' | 'Manually verified' | 'Failed' | 'Refunded'
    const now = new Date().toISOString();

    await runQuery('UPDATE orders SET payment_status = ?, updated_at = ? WHERE id = ?', [payment_status, now, id]);

    await runQuery(
      `UPDATE payments SET payment_status = ?, verified_by_admin = ?, verified_at = ?, admin_notes = ? WHERE order_id = ?`,
      [payment_status, req.user!.id, now, admin_notes || 'Verified by admin operator', id]
    );

    // Auto-advance order status to 'Confirmed' if it was Pending and now Paid
    if (payment_status === 'Paid' || payment_status === 'Manually verified') {
      await runQuery(`UPDATE orders SET order_status = 'Confirmed' WHERE id = ? AND order_status = 'Pending'`, [id]);
    }

    res.json({ success: true, payment_status, message: `Payment verified & recorded as ${payment_status}` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to verify payment' });
  }
});

// Admin Categories CRUD
apiRouter.get('/admin/categories', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const categories = await queryAll('SELECT * FROM categories ORDER BY sort_order ASC');
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

apiRouter.post('/admin/categories', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { name, slug, description, image_url, sort_order } = req.body;
    const id = `cat_${Date.now()}`;
    const categorySlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const now = new Date().toISOString();

    await runQuery(
      `INSERT INTO categories (id, name, slug, description, image_url, sort_order, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
      [id, name, categorySlug, description || null, image_url || null, Number(sort_order || 0), now]
    );

    res.json({ success: true, category_id: id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create category' });
  }
});

apiRouter.put('/admin/categories/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, slug, description, image_url, sort_order, is_active } = req.body;

    await runQuery(
      `UPDATE categories SET name = ?, slug = ?, description = ?, image_url = ?, sort_order = ?, is_active = ? WHERE id = ?`,
      [name, slug, description, image_url, Number(sort_order), is_active ? 1 : 0, id]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update category' });
  }
});

apiRouter.delete('/admin/categories/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await runQuery('DELETE FROM categories WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// Admin Customers Overview
apiRouter.get('/admin/customers', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const customers = await queryAll(`
      SELECT u.id, u.name, u.email, u.phone, u.created_at,
             COUNT(o.id) as total_orders,
             COALESCE(SUM(o.total_bdt), 0) as total_spent_bdt,
             MAX(o.created_at) as last_order_date
      FROM users u
      LEFT JOIN orders o ON u.id = o.user_id
      WHERE u.role = 'customer'
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);

    res.json({ customers });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
});

// Admin Coupons CRUD
apiRouter.get('/admin/coupons', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const coupons = await queryAll('SELECT * FROM coupons ORDER BY created_at DESC');
    res.json({ coupons });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch coupons' });
  }
});

apiRouter.post('/admin/coupons', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { code, discount_type, discount_value, min_order_bdt, max_discount_bdt, usage_limit, expires_at } = req.body;
    const id = `cpn_${Date.now()}`;
    const now = new Date().toISOString();

    await runQuery(
      `INSERT INTO coupons (id, code, discount_type, discount_value, min_order_bdt, max_discount_bdt, usage_limit, times_used, expires_at, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 1, ?)`,
      [id, code.toUpperCase(), discount_type, Number(discount_value), Number(min_order_bdt || 0), max_discount_bdt ? Number(max_discount_bdt) : null, Number(usage_limit || 100), expires_at || null, now]
    );

    res.json({ success: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create coupon' });
  }
});

apiRouter.put('/admin/coupons/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { code, discount_type, discount_value, min_order_bdt, max_discount_bdt, usage_limit, expires_at, is_active } = req.body;

    await runQuery(
      `UPDATE coupons SET code = ?, discount_type = ?, discount_value = ?, min_order_bdt = ?, max_discount_bdt = ?, usage_limit = ?, expires_at = ?, is_active = ? WHERE id = ?`,
      [code.toUpperCase(), discount_type, Number(discount_value), Number(min_order_bdt || 0), max_discount_bdt ? Number(max_discount_bdt) : null, Number(usage_limit || 100), expires_at || null, is_active ? 1 : 0, id]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update coupon' });
  }
});

apiRouter.delete('/admin/coupons/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await runQuery('DELETE FROM coupons WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete coupon' });
  }
});

// Admin Review Moderation
apiRouter.get('/admin/reviews', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const reviews = await queryAll(`
      SELECT r.*, p.name as product_name
      FROM reviews r
      JOIN products p ON r.product_id = p.id
      ORDER BY r.created_at DESC
    `);
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

apiRouter.put('/admin/reviews/:id/status', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'approved' | 'rejected' | 'hidden'
    await runQuery('UPDATE reviews SET status = ? WHERE id = ?', [status, id]);
    res.json({ success: true, status });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update review status' });
  }
});

apiRouter.delete('/admin/reviews/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await runQuery('DELETE FROM reviews WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete review' });
  }
});

// Admin Website Settings & Homepage CMS
apiRouter.put('/admin/settings', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { settings } = req.body; // { key: value }
    const now = new Date().toISOString();

    for (const [key, val] of Object.entries(settings)) {
      await runQuery(
        `INSERT OR REPLACE INTO website_settings (key, value, updated_at) VALUES (?, ?, ?)`,
        [key, String(val), now]
      );
    }

    res.json({ success: true, message: 'Settings saved successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

apiRouter.put('/admin/homepage', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { sections } = req.body; // array or map of sections
    const now = new Date().toISOString();

    for (const [secKey, data] of Object.entries(sections as Record<string, any>)) {
      await runQuery(
        `UPDATE homepage_sections SET title = ?, subtitle = ?, cta_text = ?, cta_link = ?, is_enabled = ?, config_json = ?, updated_at = ? WHERE section_key = ?`,
        [
          data.title,
          data.subtitle || null,
          data.cta_text || null,
          data.cta_link || null,
          data.is_enabled ? 1 : 0,
          typeof data.config === 'object' ? JSON.stringify(data.config) : data.config_json || '{}',
          now,
          secKey
        ]
      );
    }

    res.json({ success: true, message: 'Homepage CMS updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update homepage CMS' });
  }
});

// Admin Activity Logs
apiRouter.get('/admin/logs', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const logs = await queryAll(`
      SELECT l.*, u.name as admin_name, u.email as admin_email
      FROM admin_activity_logs l
      LEFT JOIN users u ON l.admin_user_id = u.id
      ORDER BY l.created_at DESC LIMIT 50
    `);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});
