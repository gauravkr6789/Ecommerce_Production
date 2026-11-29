import Razorpay from "razorpay";

export const isRazorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const unavailable = async () => {
  throw new Error("Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");
};

const razorpay = isRazorpayConfigured
  ? new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET })
  : { orders: { create: unavailable }, payments: { fetch: unavailable, capture: unavailable, refund: unavailable } };

export default razorpay;
