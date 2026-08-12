-- ToolNova Database & Storage Security Hardening (Supabase PostgreSQL RLS Policies)
-- Run this SQL script in the Supabase SQL Editor to enforce Row Level Security (RLS),
-- isolate user records, prevent IDOR, and secure user storage buckets.

-- ==========================================
-- 1. PROFILES TABLE SECURITY
-- ==========================================
ALTER TABLE IF EXISTS public.profiles ENABLE ROW LEVEL SECURITY;

-- Allow users to view only their own profile
CREATE POLICY "Users can select own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- Allow users to update only their own profile
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Allow authenticated user signup trigger/insert
CREATE POLICY "Users can insert own profile on signup" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- ==========================================
-- 2. TOOL HISTORY TABLE SECURITY
-- ==========================================
ALTER TABLE IF EXISTS public.tool_history ENABLE ROW LEVEL SECURITY;

-- Allow users to select only their own tool usage records
CREATE POLICY "Users can select own tool history" ON public.tool_history
  FOR SELECT USING (auth.uid() = user_id);

-- Enforce that inserts match the authenticated user's ID
CREATE POLICY "Users can insert own tool history" ON public.tool_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow users to delete only their own tool usage records
CREATE POLICY "Users can delete own tool history" ON public.tool_history
  FOR DELETE USING (auth.uid() = user_id);

-- ==========================================
-- 3. SAVED DOCUMENTS TABLE SECURITY
-- ==========================================
ALTER TABLE IF EXISTS public.saved_documents ENABLE ROW LEVEL SECURITY;

-- Allow users to select only their own saved documents
CREATE POLICY "Users can select own saved documents" ON public.saved_documents
  FOR SELECT USING (auth.uid() = user_id);

-- Enforce that document inserts match the authenticated user's ID
CREATE POLICY "Users can insert own saved documents" ON public.saved_documents
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow users to update only their own saved documents
CREATE POLICY "Users can update own saved documents" ON public.saved_documents
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow users to delete only their own saved documents
CREATE POLICY "Users can delete own saved documents" ON public.saved_documents
  FOR DELETE USING (auth.uid() = user_id);

-- ==========================================
-- 4. CONTACT MESSAGES TABLE SECURITY
-- ==========================================
ALTER TABLE IF EXISTS public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Allow anyone (guest or authenticated) to submit a contact message
CREATE POLICY "Anyone can submit contact messages" ON public.contact_messages
  FOR INSERT WITH CHECK (true);

-- Only admins can select/view contact messages
CREATE POLICY "Only admins can view contact messages" ON public.contact_messages
  FOR SELECT USING (
    (auth.jwt() ->> 'email') = 'admin@toolnova.com'
  );

-- ==========================================
-- 5. PAYMENT TRANSACTIONS TABLE SECURITY
-- ==========================================
ALTER TABLE IF EXISTS public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- Allow users to select only their own payment transactions
CREATE POLICY "Users can select own payment transactions" ON public.payment_transactions
  FOR SELECT USING (auth.uid() = user_id);

-- Allow users to insert payment transaction records for their own account
CREATE POLICY "Users can insert own payment transactions" ON public.payment_transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ==========================================
-- 6. STORAGE BUCKET SECURITY ('user_documents')
-- ==========================================
-- Ensure private storage bucket 'user_documents' enforces ownership via folder structure ({user_id}/*)

CREATE POLICY "Users can upload to own folder" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'user_documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view own uploaded documents" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'user_documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own uploaded documents" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'user_documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );
