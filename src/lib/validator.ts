/**
 * Input Validation & Schema Hardening Utility for ToolNova
 * Provides strict type, length, range, format, and sanitization validation
 * for all client and server endpoints.
 */

export interface ValidationResult<T> {
  valid: boolean;
  data?: T;
  error?: string;
}

// Regex Patterns
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const ALPHANUMERIC_ID_REGEX = /^[a-zA-Z0-9_\-.:@]+$/;
const LANGUAGE_CODE_REGEX = /^[a-zA-Z]{2,10}(-[a-zA-Z0-9]{2,10})?$/;

/**
 * Validates Contact Form Payload
 */
export function validateContactInput(body: any): ValidationResult<{ name: string; email: string; message: string }> {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid payload structure.' };
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!name || name.length < 2 || name.length > 100) {
    return { valid: false, error: 'Name must be between 2 and 100 characters.' };
  }

  if (!email || !EMAIL_REGEX.test(email) || email.length > 255) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }

  if (!message || message.length < 5 || message.length > 2000) {
    return { valid: false, error: 'Message must be between 5 and 2000 characters.' };
  }

  return {
    valid: true,
    data: { name, email, message },
  };
}

/**
 * Validates Notes Formatter Input
 */
export function validateNotesInput(body: any): ValidationResult<{ text: string; mode: string; language: string }> {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid request body.' };
  }

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const mode = typeof body.mode === 'string' ? body.mode.trim().toLowerCase() : 'standard';
  const language = typeof body.language === 'string' ? body.language.trim().toLowerCase() : 'auto';

  if (!text) {
    return { valid: false, error: 'No note text provided.' };
  }

  if (text.length > 100000) {
    return { valid: false, error: 'Note text exceeds maximum limit of 100,000 characters.' };
  }

  const allowedModes = ['standard', 'exact', 'short', 'very_short'];
  if (!allowedModes.includes(mode)) {
    return { valid: false, error: `Invalid mode. Allowed modes: ${allowedModes.join(', ')}` };
  }

  if (language !== 'auto' && !LANGUAGE_CODE_REGEX.test(language)) {
    return { valid: false, error: 'Invalid language code format.' };
  }

  return {
    valid: true,
    data: { text, mode, language },
  };
}

/**
 * Validates Document Translation Input
 */
export function validateTranslationInput(body: any): ValidationResult<{ text: string; sourceLang: string; targetLang: string }> {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid request body.' };
  }

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const sourceLang = typeof body.sourceLang === 'string' ? body.sourceLang.trim().toLowerCase() : 'auto';
  const targetLang = typeof body.targetLang === 'string' ? body.targetLang.trim().toLowerCase() : 'hi';

  if (!text) {
    return { valid: false, error: 'No text provided for translation.' };
  }

  if (text.length > 100000) {
    return { valid: false, error: 'Text exceeds maximum limit of 100,000 characters.' };
  }

  if (sourceLang !== 'auto' && !LANGUAGE_CODE_REGEX.test(sourceLang)) {
    return { valid: false, error: 'Invalid source language code format.' };
  }

  if (!LANGUAGE_CODE_REGEX.test(targetLang)) {
    return { valid: false, error: 'Invalid target language code format.' };
  }

  return {
    valid: true,
    data: { text, sourceLang, targetLang },
  };
}

/**
 * Validates Payment Order Request Input
 */
export function validateCreateOrderInput(body: any): ValidationResult<{ planKey: string; userId: string }> {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid request body.' };
  }

  const planKey = typeof body.planKey === 'string' ? body.planKey.trim().toUpperCase() : 'WEEKLY';
  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';

  const allowedPlans = ['WEEKLY', 'MONTHLY', 'YEARLY'];
  if (!allowedPlans.includes(planKey)) {
    return { valid: false, error: `Invalid plan specified: ${planKey}` };
  }

  if (!userId || userId === 'guest' || !ALPHANUMERIC_ID_REGEX.test(userId) || userId.length > 128) {
    return { valid: false, error: 'Valid authenticated user ID is required.' };
  }

  return {
    valid: true,
    data: { planKey, userId },
  };
}

/**
 * Validates Payment Signature Verification Input
 */
export function validateSignatureInput(body: any): ValidationResult<{
  razorpay_order_id?: string;
  razorpay_subscription_id?: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  userId: string;
  planKey: string;
  currentExpiresAt?: string;
}> {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid request payload.' };
  }

  const razorpay_order_id = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : undefined;
  const razorpay_subscription_id = typeof body.razorpay_subscription_id === 'string' ? body.razorpay_subscription_id.trim() : undefined;
  const razorpay_payment_id = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
  const razorpay_signature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';
  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
  const planKey = typeof body.planKey === 'string' ? body.planKey.trim().toUpperCase() : 'WEEKLY';
  const currentExpiresAt = typeof body.currentExpiresAt === 'string' ? body.currentExpiresAt.trim() : undefined;

  if (!razorpay_payment_id || !ALPHANUMERIC_ID_REGEX.test(razorpay_payment_id) || razorpay_payment_id.length > 128) {
    return { valid: false, error: 'Missing or invalid razorpay_payment_id.' };
  }

  if (!razorpay_signature || !/^[a-fA-F0-9]{64}$/.test(razorpay_signature)) {
    return { valid: false, error: 'Missing or invalid razorpay_signature format.' };
  }

  if (!razorpay_order_id && !razorpay_subscription_id) {
    return { valid: false, error: 'Either razorpay_order_id or razorpay_subscription_id must be provided.' };
  }

  if (razorpay_order_id && (!ALPHANUMERIC_ID_REGEX.test(razorpay_order_id) || razorpay_order_id.length > 128)) {
    return { valid: false, error: 'Invalid razorpay_order_id format.' };
  }

  if (razorpay_subscription_id && (!ALPHANUMERIC_ID_REGEX.test(razorpay_subscription_id) || razorpay_subscription_id.length > 128)) {
    return { valid: false, error: 'Invalid razorpay_subscription_id format.' };
  }

  if (!userId || userId === 'guest' || !ALPHANUMERIC_ID_REGEX.test(userId) || userId.length > 128) {
    return { valid: false, error: 'Valid authenticated user ID is required.' };
  }

  return {
    valid: true,
    data: {
      razorpay_order_id,
      razorpay_subscription_id,
      razorpay_payment_id,
      razorpay_signature,
      userId,
      planKey,
      currentExpiresAt,
    },
  };
}
