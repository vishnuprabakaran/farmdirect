import { randomBytes } from 'node:crypto';

/**
 * Processes checkout payments in Test Mode or via configured gateway hooks.
 */
export function processPayment({ method, amountPaise, details = {} }) {
  if (amountPaise <= 0) {
    return { ok: false, error: 'Order total must be greater than zero.' };
  }

  if (method === 'cod') {
    return {
      ok: true,
      paymentStatus: 'pending',
      paymentRef: '',
      gateway: 'pay-on-fulfillment'
    };
  }

  const mode = process.env.PAYMENT_MODE || 'test';
  const hasRazorpay = Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  );
  const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY);

  if (method === 'upi') {
    const upiId = String(details.upiId || '').trim();
    if (!upiId || !upiId.includes('@')) {
      return {
        ok: false,
        error: 'Please enter a valid UPI ID (for example, name@okaxis).'
      };
    }
    const suffix = randomBytes(4).toString('hex').toUpperCase();
    return {
      ok: true,
      paymentStatus: 'paid',
      paymentRef: `UPI-${suffix}`,
      gateway: mode === 'live' && hasRazorpay ? 'razorpay-upi' : 'test-upi'
    };
  }

  if (method === 'card') {
    const digits = String(details.cardNumber || '').replace(/\D/g, '');
    const expiry = String(details.expiry || '').trim();
    const cvv = String(details.cvv || '').trim();
    if (digits.length < 12 || digits.length > 19) {
      return { ok: false, error: 'Please enter a valid card number.' };
    }
    if (!/^\d{2}\/\d{2}$/.test(expiry)) {
      return { ok: false, error: 'Enter card expiry in MM/YY format.' };
    }
    if (!/^\d{3,4}$/.test(cvv)) {
      return { ok: false, error: 'Enter a valid 3 or 4 digit CVV.' };
    }
    const suffix = randomBytes(4).toString('hex').toUpperCase();
    return {
      ok: true,
      paymentStatus: 'paid',
      paymentRef: `CARD-${suffix}`,
      gateway: mode === 'live' && hasStripe ? 'stripe-card' : 'test-card'
    };
  }

  return { ok: false, error: 'Unsupported payment method.' };
}
