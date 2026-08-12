import { createClient } from '@supabase/supabase-js';
import { UserProfile, ToolUsageRecord, ContactMessage, SavedDocument, PaymentTransaction } from '../types';

// Safely obtain environment variables
const env = (import.meta as any).env || {};
const supabaseUrl = env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  !supabaseUrl.includes('your-supabase-project') &&
  !supabaseAnonKey.includes('your-supabase-anon-key')
);

// Initialize Supabase client if configured, otherwise null
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Local storage key constants for seamless state fallback
const STORAGE_KEYS = {
  USER_SESSION: 'toolnova_user_session',
  TOOL_HISTORY: 'toolnova_tool_history',
  SAVED_DOCS: 'toolnova_saved_documents',
  CONTACT_MSGS: 'toolnova_contact_messages',
  FAVORITE_TOOLS: 'toolnova_favorites',
  PAYMENT_TX: 'toolnova_payment_transactions',
};

// --- AUTH UTILITIES ---

export async function getCurrentUser(): Promise<UserProfile | null> {
  let userProfile: UserProfile | null = null;

  if (supabase) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Fetch or create profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (profile) {
          userProfile = profile as UserProfile;
        } else {
          userProfile = {
            id: user.id,
            email: user.email || '',
            full_name: user.user_metadata?.full_name || user.email?.split('@')[0],
            avatar_url: user.user_metadata?.avatar_url,
            plan: 'free',
            plan_type: 'free',
            role: user.email === 'admin@toolnova.com' ? 'admin' : 'user',
            created_at: user.created_at,
          };
        }
      }
    } catch (e) {
      console.warn('Supabase auth check failed, falling back to local session:', e);
    }
  }

  // Fallback local storage auth session
  if (!userProfile) {
    const stored = localStorage.getItem(STORAGE_KEYS.USER_SESSION);
    if (stored) {
      try {
        userProfile = JSON.parse(stored);
      } catch {
        userProfile = null;
      }
    }
  }

  // Check Expiry Logic for Pro status
  if (userProfile && userProfile.plan === 'pro' && userProfile.expires_at) {
    const now = new Date();
    const expiryDate = new Date(userProfile.expires_at);
    if (now > expiryDate) {
      // Pro has expired! Demote to free automatically
      userProfile.plan = 'free';
      userProfile.plan_type = 'free';
      userProfile.subscription_status = 'expired';
      await saveLocalSession(userProfile);
    }
  }

  return userProfile;
}

export async function saveLocalSession(profile: UserProfile | null) {
  if (profile) {
    localStorage.setItem(STORAGE_KEYS.USER_SESSION, JSON.stringify(profile));
  } else {
    localStorage.removeItem(STORAGE_KEYS.USER_SESSION);
  }
}

// --- TOOL HISTORY UTILITIES ---

export async function recordToolUsage(
  toolId: string, 
  toolName: string, 
  fileName?: string,
  status: 'completed' | 'processing' | 'failed' = 'completed'
): Promise<void> {
  const currentUser = await getCurrentUser();
  const newRecord: ToolUsageRecord = {
    id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
    user_id: currentUser?.id,
    tool_id: toolId,
    tool_name: toolName,
    file_name: fileName || toolName,
    status,
    created_at: new Date().toISOString(),
  };

  // Try Supabase first
  if (supabase && currentUser) {
    try {
      await supabase.from('tool_history').insert({
        user_id: currentUser.id,
        tool_id: toolId,
        file_name: fileName || toolName,
        status,
        created_at: newRecord.created_at,
      });
    } catch (err) {
      console.warn('Failed to store history in Supabase, saving locally:', err);
    }
  }

  // Always store in local history list
  const existing = getLocalHistory();
  const updated = [newRecord, ...existing.slice(0, 49)]; // keep latest 50
  localStorage.setItem(STORAGE_KEYS.TOOL_HISTORY, JSON.stringify(updated));
}

export function getLocalHistory(userId?: string): ToolUsageRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TOOL_HISTORY);
    const list: ToolUsageRecord[] = raw ? JSON.parse(raw) : [];
    if (userId) {
      return list.filter(r => r.user_id === userId);
    }
    return list;
  } catch {
    return [];
  }
}

export function clearLocalHistory(userId?: string): void {
  if (!userId) {
    localStorage.removeItem(STORAGE_KEYS.TOOL_HISTORY);
    return;
  }
  const current = getLocalHistory();
  const remaining = current.filter(r => r.user_id !== userId);
  localStorage.setItem(STORAGE_KEYS.TOOL_HISTORY, JSON.stringify(remaining));
}

// --- SAVED DOCUMENTS UTILITIES ---

export async function saveDocument(
  name: string,
  toolType: string,
  contentData: any
): Promise<SavedDocument> {
  const currentUser = await getCurrentUser();
  const ownerId = currentUser?.id || 'guest';
  const doc: SavedDocument = {
    id: 'doc_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    user_id: ownerId,
    name,
    tool_type: toolType,
    content_data: contentData,
    created_at: new Date().toISOString(),
  };

  if (supabase && currentUser) {
    try {
      const { data, error } = await supabase.from('saved_documents').insert({
        user_id: currentUser.id,
        name,
        tool_type: toolType,
        created_at: doc.created_at,
      }).select().single();
      if (!error && data) return data as SavedDocument;
    } catch (err) {
      console.warn('Failed to save document in Supabase:', err);
    }
  }

  // Local fallback
  const existing = getSavedDocuments();
  const updated = [doc, ...existing];
  localStorage.setItem(STORAGE_KEYS.SAVED_DOCS, JSON.stringify(updated));
  return doc;
}

export function getSavedDocuments(userId?: string): SavedDocument[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SAVED_DOCS);
    const list: SavedDocument[] = raw ? JSON.parse(raw) : [];
    if (userId) {
      return list.filter(d => d.user_id === userId);
    }
    return list;
  } catch {
    return [];
  }
}

export function deleteSavedDocument(id: string, userId?: string): boolean {
  const existing = getSavedDocuments();
  const docToDelete = existing.find(d => d.id === id);
  if (!docToDelete) return false;

  // Verify ownership before deleting
  if (userId && docToDelete.user_id && docToDelete.user_id !== userId) {
    console.warn(`Unauthorized attempt by user ${userId} to delete document ${id} owned by ${docToDelete.user_id}`);
    return false;
  }

  const filtered = existing.filter(d => d.id !== id);
  localStorage.setItem(STORAGE_KEYS.SAVED_DOCS, JSON.stringify(filtered));
  return true;
}

// --- CONTACT MESSAGES UTILITIES ---

export async function submitContactMessage(name: string, email: string, message: string): Promise<boolean> {
  const newMsg: ContactMessage = {
    id: 'msg_' + Date.now(),
    name,
    email,
    message,
    status: 'unread',
    created_at: new Date().toISOString(),
  };

  if (supabase) {
    try {
      const { error } = await supabase.from('contact_messages').insert({
        name,
        email,
        message,
        created_at: newMsg.created_at,
      });
      if (!error) return true;
    } catch (e) {
      console.warn('Supabase contact message error, saving locally:', e);
    }
  }

  const existing = getContactMessages();
  localStorage.setItem(STORAGE_KEYS.CONTACT_MSGS, JSON.stringify([newMsg, ...existing]));
  return true;
}

export function getContactMessages(): ContactMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONTACT_MSGS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// --- FAVORITES UTILITIES ---

export function getFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FAVORITE_TOOLS);
    return raw ? JSON.parse(raw) : ['jpg-to-pdf', 'image-compressor', 'percentage-calculator', 'qr-generator'];
  } catch {
    return [];
  }
}

export function toggleFavorite(toolSlug: string): boolean {
  const current = getFavorites();
  let updated: string[];
  let isFav = false;
  if (current.includes(toolSlug)) {
    updated = current.filter(s => s !== toolSlug);
  } else {
    updated = [...current, toolSlug];
    isFav = true;
  }
  localStorage.setItem(STORAGE_KEYS.FAVORITE_TOOLS, JSON.stringify(updated));
  return isFav;
}

// --- PAYMENT TRANSACTION UTILITIES ---

export async function recordPaymentTransaction(tx: PaymentTransaction): Promise<void> {
  if (supabase && tx.user_id && tx.user_id !== 'guest') {
    try {
      await supabase.from('payment_transactions').insert({
        user_id: tx.user_id,
        plan_type: tx.plan_type,
        plan_name: tx.plan_name || tx.plan_type,
        amount: tx.amount,
        currency: tx.currency,
        status: tx.status,
        razorpay_payment_id: tx.razorpay_payment_id,
        razorpay_order_id: tx.razorpay_order_id,
        razorpay_subscription_id: tx.razorpay_subscription_id,
        invoice_id: tx.invoice_id,
        created_at: tx.created_at || new Date().toISOString(),
      });
    } catch (e) {
      console.warn('Failed to insert transaction into Supabase:', e);
    }
  }

  // Always store in local storage list for fast offline/instant dashboard access
  const current = getPaymentTransactions();
  // Filter duplicate payment_id if present
  const filtered = current.filter(t => t.id !== tx.id && (tx.razorpay_payment_id ? t.razorpay_payment_id !== tx.razorpay_payment_id : true));
  const updated = [tx, ...filtered];
  localStorage.setItem(STORAGE_KEYS.PAYMENT_TX, JSON.stringify(updated));
}

export function getPaymentTransactions(userId?: string): PaymentTransaction[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PAYMENT_TX);
    const list: PaymentTransaction[] = raw ? JSON.parse(raw) : [];
    if (userId) {
      return list.filter(t => !t.user_id || t.user_id === userId || t.user_id === 'guest');
    }
    return list;
  } catch {
    return [];
  }
}

