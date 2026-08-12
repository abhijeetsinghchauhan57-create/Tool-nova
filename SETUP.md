# ToolNova Setup & Razorpay Integration Guide

Welcome to **ToolNova** ("Powerful Online Tools. Simple, Fast & Free.")!

Below are the live links to access and test your application, as well as the status of your Razorpay test integration.

---

## 🌐 Application Links

- **Live Published Application**: [https://ais-pre-td35goooraqqpkijv4sjfm-711275486991.asia-southeast1.run.app](https://ais-pre-td35goooraqqpkijv4sjfm-711275486991.asia-southeast1.run.app)
- **Development Preview**: [https://ais-dev-td35goooraqqpkijv4sjfm-711275486991.asia-southeast1.run.app](https://ais-dev-td35goooraqqpkijv4sjfm-711275486991.asia-southeast1.run.app)

---

## 💳 Razorpay Credentials Configured

Your test credentials have been successfully linked and configured in `server.ts` and `PricingPage.tsx`:

- **Test API Key ID**: `rzp_test_TNDrLTVDPZIphv`
- **Test Key Secret**: `RBtx6miznaQC1lAj2jjYgMyl`

---

## 🚀 How to Test Payment Flow

1. Open the application link: [https://ais-pre-td35goooraqqpkijv4sjfm-711275486991.asia-southeast1.run.app](https://ais-pre-td35goooraqqpkijv4sjfm-711275486991.asia-southeast1.run.app)
2. Go to **Pricing** or click **Upgrade to Pro** in the header/dashboard.
3. Select your preferred Pro plan:
   - **Weekly Pro Pass**: ₹29 for 7 days (One-time pass)
   - **Monthly Pro**: ₹99 / month (Recurring subscription)
   - **Yearly Pro**: ₹799 / year (Recurring subscription — Best Value)
4. If not logged in, you will be prompted to log in or create an account.
5. The server creates a genuine Razorpay order (`/api/payment/create-order`) or subscription (`/api/payment/create-subscription`) and launches the native Razorpay payment checkout modal.
6. **UPI Payment Options**: Select **UPI / QR / Apps** in the Razorpay Checkout modal to pay via Google Pay, PhonePe, Paytm, BHIM, UPI ID (e.g. `success@razorpay`), or QR code. Credit/Debit Cards, NetBanking, and Wallets are also fully supported.
7. Upon successful payment, the backend verifies the cryptographic HMAC signature (`/api/payment/verify-signature`), activates your Pro plan, and updates your Dashboard!

---

## 🔑 Switching to Production Live Keys

When you are ready to accept live Indian payments:
1. Complete KYC verification on your [Razorpay Dashboard](https://dashboard.razorpay.com/).
2. Generate **Live API Keys** from **Settings -> API Keys**.
3. Update environment variables in `.env`:
```env
PAYMENT_KEY_ID="rzp_live_your_live_key_id"
PAYMENT_KEY_SECRET="your_live_key_secret"
PAYMENT_WEBHOOK_SECRET="your_live_webhook_secret"
```
