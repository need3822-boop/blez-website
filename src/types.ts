export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'customer';
  avatar_url?: string;
  created_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  sort_order: number;
  is_active: number;
}

export interface ProductVariant {
  id: string;
  product_id?: string;
  title: string;
  size?: string;
  color_name?: string;
  color_hex?: string;
  sku?: string;
  price_override_bdt?: number;
  stock: number;
  is_active?: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text?: string;
  is_primary: number;
  sort_order: number;
}

export type ProductStatus = 'draft' | 'coming_soon' | 'scheduled' | 'published' | 'unpublished' | 'sold_out' | 'archived';

export interface Product {
  id: string;
  name: string;
  slug: string;
  tag_line?: string;
  description: string;
  detailed_specs?: Record<string, string> | string;
  features_json?: string[] | string;
  base_price_bdt: number;
  compare_at_price_bdt?: number;
  discount_percent: number;
  category_id?: string;
  category_name?: string;
  category_slug?: string;
  status: ProductStatus;
  is_featured: number;
  is_new: number;
  is_coming_soon: number;
  launch_date?: string;
  launch_time?: string;
  three_d_model_type?: 'audio_pod' | 'smart_watch' | 'speaker_cylinder' | 'tactical_apparel' | 'drone_cyber' | 'power_cube' | 'cyber_cube';
  three_d_primary_color?: string;
  sku: string;
  total_stock: number;
  view_count?: number;
  sales_count?: number;
  created_at: string;
  updated_at?: string;
  images?: ProductImage[];
  primary_image?: string;
  variants?: ProductVariant[];
  reviews?: Review[];
  average_rating?: number;
  review_count?: number;
  related_products?: Product[];
}

export interface CartItem {
  product: Product;
  variant?: ProductVariant;
  quantity: number;
  unit_price_bdt: number;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded' | 'Manually verified';
export type PaymentMethod = 'bKash' | 'Nagad';

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id?: string;
  product_name: string;
  variant_title?: string;
  unit_price_bdt: number;
  quantity: number;
  total_price_bdt: number;
  image_url?: string;
}

export interface PaymentRecord {
  id: string;
  order_id: string;
  payment_method: PaymentMethod;
  transaction_id: string;
  sender_phone: string;
  amount_bdt: number;
  payment_status: PaymentStatus;
  verified_by_admin?: string;
  verified_at?: string;
  admin_notes?: string;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  district: string;
  area: string;
  delivery_address: string;
  postal_code?: string;
  order_notes?: string;
  subtotal_bdt: number;
  delivery_fee_bdt: number;
  discount_bdt: number;
  total_bdt: number;
  coupon_code?: string;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  payment?: PaymentRecord;
}

export interface Review {
  id: string;
  product_id: string;
  product_name?: string;
  user_id?: string;
  customer_name: string;
  rating: number;
  title?: string;
  review_text: string;
  is_verified_purchase: number;
  status: 'approved' | 'rejected' | 'hidden';
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_bdt: number;
  max_discount_bdt?: number;
  usage_limit: number;
  times_used: number;
  expires_at?: string;
  is_active: number;
  created_at: string;
}

export interface CustomerAddress {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  district: string;
  area: string;
  full_address: string;
  postal_code?: string;
  is_default: number;
  created_at: string;
}

export interface AdminMetrics {
  total_sales_bdt: number;
  today_sales_bdt: number;
  total_orders: number;
  orders_by_status: Record<OrderStatus, number>;
  total_customers: number;
  total_products: number;
  products_by_status: Record<string, number>;
  low_stock_products: number;
  recent_orders: Order[];
}

export interface InventoryItem {
  id: string;
  product_id: string;
  variant_id?: string;
  stock_quantity: number;
  reserved_quantity: number;
  low_stock_threshold: number;
  location: string;
  last_updated: string;
  product_name: string;
  product_slug: string;
  product_sku: string;
  variant_title?: string;
  variant_sku?: string;
  primary_image?: string;
}

export interface ProductLaunch {
  id: string;
  name: string;
  slug: string;
  tag_line?: string;
  description: string;
  base_price_bdt: number;
  launch_date: string;
  launch_time: string;
  three_d_model_type?: string;
  three_d_primary_color?: string;
  primary_image?: string;
  notify_subscribers_count: number;
}
