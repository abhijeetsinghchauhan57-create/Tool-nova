export type ToolCategory = 'pdf' | 'image' | 'text' | 'calculators' | 'student' | 'qr';

export interface ToolItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: ToolCategory;
  categoryName: string;
  iconName: string; // Lucide icon name string
  keywords: string[];
  isPopular?: boolean;
  isNew?: boolean;
  freeLimit?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  plan: 'free' | 'pro';
  plan_type?: 'weekly' | 'monthly' | 'yearly' | 'free';
  started_at?: string;
  expires_at?: string;
  next_billing_at?: string;
  subscription_status?: 'active' | 'cancelled' | 'expired';
  razorpay_order_id?: string;
  razorpay_subscription_id?: string;
  razorpay_payment_id?: string;
  role?: 'user' | 'admin';
  created_at: string;
  updated_at?: string;
}

export interface PaymentTransaction {
  id: string;
  user_id: string;
  plan_type: 'weekly' | 'monthly' | 'yearly';
  plan_name?: string;
  amount: number;
  currency: string;
  status: 'captured' | 'failed' | 'pending' | 'cancelled';
  razorpay_payment_id?: string;
  razorpay_order_id?: string;
  razorpay_subscription_id?: string;
  invoice_id?: string;
  created_at: string;
}

export interface ToolUsageRecord {
  id: string;
  user_id?: string;
  tool_id: string;
  tool_name: string;
  file_name?: string;
  status: 'completed' | 'processing' | 'failed';
  created_at: string;
}

export interface SavedDocument {
  id: string;
  user_id: string;
  name: string;
  tool_type: string;
  content_data?: any;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  status: 'unread' | 'read' | 'replied';
  created_at: string;
}

export interface PlanFeature {
  name: string;
  includedInFree: boolean;
  includedInPro: boolean;
}
