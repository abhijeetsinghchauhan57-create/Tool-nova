import {
  getLocalHistory,
  clearLocalHistory,
  getSavedDocuments,
  deleteSavedDocument,
  getPaymentTransactions,
} from '../lib/supabase';
import { SavedDocument, ToolUsageRecord, PaymentTransaction } from '../types';

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(`Assertion Failed: ${message}`);
}

export function runAuthorizationTests() {
  const userA_ID = 'usr_userA_12345';
  const userB_ID = 'usr_userB_67890';

  // Clear mock local storage before test run
  if (typeof localStorage !== 'undefined') {
    localStorage.clear();
  }

  // 1. Isolated Document Storage
  const docA: SavedDocument = {
    id: 'doc_1001',
    user_id: userA_ID,
    name: 'User A Confidential Notes',
    tool_type: 'notes-formatter',
    content_data: { notes: 'User A Secret Data' },
    created_at: new Date().toISOString(),
  };

  const docB: SavedDocument = {
    id: 'doc_1002',
    user_id: userB_ID,
    name: 'User B Confidential Notes',
    tool_type: 'notes-formatter',
    content_data: { notes: 'User B Secret Data' },
    created_at: new Date().toISOString(),
  };

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('toolnova_saved_documents', JSON.stringify([docA, docB]));
  }

  const docsForUserA = getSavedDocuments(userA_ID);
  assert(docsForUserA.length === 1, 'User A should only see 1 document');
  assert(docsForUserA[0].id === 'doc_1001', 'User A document ID mismatch');

  const docsForUserB = getSavedDocuments(userB_ID);
  assert(docsForUserB.length === 1, 'User B should only see 1 document');
  assert(docsForUserB[0].id === 'doc_1002', 'User B document ID mismatch');

  // 2. Unauthorized Deletion Defense
  const deleteResult = deleteSavedDocument('doc_1002', userA_ID);
  assert(deleteResult === false, 'User A must not be allowed to delete User B document');

  // 3. Tool History Isolation
  const historyA: ToolUsageRecord = {
    id: 'hist_1',
    user_id: userA_ID,
    tool_id: 'pdf-to-word',
    tool_name: 'PDF to Word',
    status: 'completed',
    created_at: new Date().toISOString(),
  };

  const historyB: ToolUsageRecord = {
    id: 'hist_2',
    user_id: userB_ID,
    tool_id: 'image-compressor',
    tool_name: 'Image Compressor',
    status: 'completed',
    created_at: new Date().toISOString(),
  };

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('toolnova_tool_history', JSON.stringify([historyA, historyB]));
  }

  const historyForA = getLocalHistory(userA_ID);
  assert(historyForA.length === 1, 'User A should only see 1 history item');

  clearLocalHistory(userA_ID);
  const historyForB = getLocalHistory(userB_ID);
  assert(historyForB.length === 1 && historyForB[0].id === 'hist_2', 'User B history should remain intact');

  // 4. Payment Transaction Isolation
  const txA: PaymentTransaction = {
    id: 'tx_101',
    user_id: userA_ID,
    plan_type: 'monthly',
    amount: 999,
    currency: 'INR',
    status: 'captured',
    razorpay_payment_id: 'pay_AAA111',
    created_at: new Date().toISOString(),
  };

  const txB: PaymentTransaction = {
    id: 'tx_102',
    user_id: userB_ID,
    plan_type: 'yearly',
    amount: 4999,
    currency: 'INR',
    status: 'captured',
    razorpay_payment_id: 'pay_BBB222',
    created_at: new Date().toISOString(),
  };

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('toolnova_payment_transactions', JSON.stringify([txA, txB]));
  }

  const txListA = getPaymentTransactions(userA_ID);
  assert(txListA.length === 1 && txListA[0].user_id === userA_ID, 'User A transaction isolation failed');

  return { success: true, message: 'All cross-user authorization tests passed!' };
}
