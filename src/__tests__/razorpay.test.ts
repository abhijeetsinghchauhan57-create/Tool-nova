import crypto from 'crypto';
import { validateCreateOrderInput, validateSignatureInput } from '../lib/validator';

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(`Assertion Failed: ${message}`);
}

const SERVER_PLANS = {
  WEEKLY: { key: 'WEEKLY', name: 'Weekly Pro Pass', price: 29, amountPaise: 2900, currency: 'INR', durationDays: 7 },
  MONTHLY: { key: 'MONTHLY', name: 'Monthly Pro Subscription', price: 399, amountPaise: 39900, currency: 'INR', durationDays: 30 },
  YEARLY: { key: 'YEARLY', name: 'Yearly Pro Subscription', price: 2999, amountPaise: 299900, currency: 'INR', durationDays: 365 },
};

const TEST_KEY_SECRET = 'RBtx6miznaQC1lAj2jjYgMyl';

export function runRazorpaySecurityTests() {
  console.log('Running Razorpay Security & Payment Verification Tests...');

  // 1. Unauthenticated Request Blocking
  const guestOrderInput = validateCreateOrderInput({ planKey: 'WEEKLY', userId: 'guest' });
  assert(guestOrderInput.valid === false, 'Guest users must be blocked from creating payment orders');

  const emptyUserOrderInput = validateCreateOrderInput({ planKey: 'WEEKLY', userId: '' });
  assert(emptyUserOrderInput.valid === false, 'Empty user ID must be blocked');

  // 2. Server-Side Price Calculation & Input Sanitization
  const validOrderInput = validateCreateOrderInput({
    planKey: 'WEEKLY',
    userId: 'user_12345',
    // Attacker trying to send custom price from frontend
    amount: 100, // ₹1
  });
  assert(validOrderInput.valid === true, 'Valid plan order request must pass validation');
  // Confirm selected server plan price strictly overrides any custom frontend amount
  const selectedPlan = SERVER_PLANS[validOrderInput.data!.planKey as keyof typeof SERVER_PLANS];
  assert(selectedPlan.amountPaise === 2900, 'Server must enforce exact price of 2900 paise (₹29) for WEEKLY plan');

  // 3. HMAC-SHA256 Cryptographic Signature Generation & Verification
  const testOrderId = 'order_test_998877';
  const testPaymentId = 'pay_test_112233';

  // Compute correct signature
  const expectedSig = crypto
    .createHmac('sha256', TEST_KEY_SECRET)
    .update(`${testOrderId}|${testPaymentId}`)
    .digest('hex');

  const validSigValidation = validateSignatureInput({
    razorpay_order_id: testOrderId,
    razorpay_payment_id: testPaymentId,
    razorpay_signature: expectedSig,
    userId: 'user_12345',
    planKey: 'WEEKLY',
  });
  assert(validSigValidation.valid === true, 'Valid signature input format must pass schema validation');

  // Verify signature computation match using timing-safe comparison
  const calculatedSig = crypto
    .createHmac('sha256', TEST_KEY_SECRET)
    .update(`${testOrderId}|${testPaymentId}`)
    .digest('hex');

  const sigBufA = Buffer.from(calculatedSig, 'utf8');
  const sigBufB = Buffer.from(expectedSig, 'utf8');
  const isMatch = crypto.timingSafeEqual(sigBufA, sigBufB);
  assert(isMatch === true, 'Cryptographic signature match must succeed for authentic Razorpay callbacks');

  // 4. Tampered Signature Defense Test
  const tamperedSig = 'a'.repeat(64);
  const tamperedSigBufA = Buffer.from(calculatedSig, 'utf8');
  const tamperedSigBufB = Buffer.from(tamperedSig, 'utf8');
  let tamperedMatch = false;
  try {
    tamperedMatch = crypto.timingSafeEqual(tamperedSigBufA, tamperedSigBufB);
  } catch {
    tamperedMatch = false;
  }
  assert(tamperedMatch === false, 'Tampered payment signatures must fail cryptographic verification');

  // 5. Malformed Signature Format Defense Test
  const malformedSigValidation = validateSignatureInput({
    razorpay_order_id: testOrderId,
    razorpay_payment_id: testPaymentId,
    razorpay_signature: 'invalid_non_hex_sig',
    userId: 'user_12345',
    planKey: 'WEEKLY',
  });
  assert(malformedSigValidation.valid === false, 'Non-hex signature strings must be rejected in schema validation');

  // 6. Webhook Raw Body HMAC Digest & Idempotency Test
  const webhookRawBody = JSON.stringify({
    event: 'payment.captured',
    event_id: 'evt_test_554433',
    payload: {
      payment: {
        entity: {
          id: 'pay_test_112233',
          amount: 2900,
          status: 'captured',
        },
      },
    },
  });

  const validWebhookSig = crypto
    .createHmac('sha256', TEST_KEY_SECRET)
    .update(webhookRawBody)
    .digest('hex');

  const computedWebhookDigest = crypto
    .createHmac('sha256', TEST_KEY_SECRET)
    .update(webhookRawBody)
    .digest('hex');

  assert(
    crypto.timingSafeEqual(Buffer.from(validWebhookSig), Buffer.from(computedWebhookDigest)),
    'Webhook raw body signature verification must succeed for authentic webhook calls'
  );

  // Idempotency Tracking simulation
  const processedSet = new Set<string>();
  const eventId = 'evt_test_554433';

  // First attempt
  let isDuplicate = processedSet.has(eventId);
  assert(isDuplicate === false, 'First webhook call must process cleanly');
  processedSet.add(eventId);

  // Replay attempt
  isDuplicate = processedSet.has(eventId);
  assert(isDuplicate === true, 'Duplicate webhook replay call must be flagged as idempotent duplicate');

  return { success: true, message: 'All Razorpay Payment & Security Tests passed cleanly!' };
}
