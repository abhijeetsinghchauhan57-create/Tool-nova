import { runAuthorizationTests } from './src/__tests__/authorization.test.ts';
import { runAISecurityTests } from './src/__tests__/ai_security.test.ts';
import { runRazorpaySecurityTests } from './src/__tests__/razorpay.test.ts';

// Polyfill localStorage for Node test runner
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (key: string) => store.get(key) || null,
    setItem: (key: string, value: string) => store.set(key, value.toString()),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
  };
}

console.log('----------------------------------------------------');
console.log('Running ToolNova Automated Security & Functionality Verification Suite...');
console.log('----------------------------------------------------');

try {
  const authResults = runAuthorizationTests();
  console.log('✅ AUTHORIZATION TEST PASSED:', authResults.message);

  const aiResults = runAISecurityTests();
  console.log('✅ AI SECURITY TEST PASSED:', aiResults.message);

  const rzpResults = runRazorpaySecurityTests();
  console.log('✅ RAZORPAY SECURITY TEST PASSED:', rzpResults.message);

  console.log('----------------------------------------------------');
  console.log('🎉 ALL SECURITY & INTEGRATION TESTS SUCCEEDED!');
  console.log('----------------------------------------------------');
} catch (error: any) {
  console.error('❌ TEST SUITE FAILED:', error.message || error);
  process.exit(1);
}

