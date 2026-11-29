import crypto from "crypto";
import Payment from "../model/paymentSchema.js";
import Order from "../model/orderschema.model.js";
import Refund from "../model/refund.model.js";
import WebhookEvent from "../model/webhookSchema.js";
import Cart from "../model/cartSchema.js";
import { sendOrderStatusEmail } from "../services/orderNotification.service.js";
import { recordCouponUsageForOrder } from "../utils/validateCoupon/recordCouponUsage.js";
import razorpay from "../rozerpay/rozerPayConfig.js";
import { releaseOrderStock, commitOrderStock } from "../utils/inventory/orderInventory.js";

export const razorpayWebhook = async (req, res) => {
  let webhookRecord;
  try {
    const signature = req.headers["x-razorpay-signature"];
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) return res.status(503).json({ success: false, message: "Webhook secret is not configured" });
    if (!signature || !Buffer.isBuffer(req.body)) return res.status(400).json({ success: false, message: "Webhook signature or raw payload is missing" });

    const expected = crypto.createHmac("sha256", secret).update(req.body).digest();
    let received;
    try { received = Buffer.from(String(signature), "hex"); } catch { received = Buffer.alloc(0); }
    if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) return res.status(400).json({ success: false, message: "Invalid webhook signature" });

    const event = JSON.parse(req.body.toString("utf8"));
    const eventId = String(req.headers["x-razorpay-event-id"] || crypto.createHash("sha256").update(req.body).digest("hex"));
    try { webhookRecord = await WebhookEvent.create({ eventId, eventType: event.event || "unknown" }); }
    catch (error) {
      if (error.code !== 11000) throw error;
      webhookRecord = await WebhookEvent.findOne({ eventId });
      if (webhookRecord?.processed) return res.status(200).json({ success: true, message: "Duplicate webhook already processed" });
    }

    if (event.event === "payment.captured") await handlePaymentCaptured(event);
    else if (event.event === "payment.failed") await handlePaymentFailed(event);
    else if (event.event === "refund.processed") await handleRefundProcessed(event);
    else if (event.event === "refund.failed") await handleRefundFailed(event);

    if (webhookRecord) { webhookRecord.processed = true; webhookRecord.processedAt = new Date(); webhookRecord.error = null; await webhookRecord.save(); }
    return res.status(200).json({ success: true, message: "Webhook processed successfully" });
  } catch (error) {
    if (webhookRecord) { webhookRecord.error = String(error.message || "Webhook processing failed").slice(0, 500); await webhookRecord.save().catch(() => {}); }
    console.error("Razorpay webhook error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to process webhook" });
  }
};

async function handlePaymentCaptured(event) {
  const gatewayPayment = event.payload?.payment?.entity;
  if (!gatewayPayment?.order_id || !gatewayPayment?.id) return;
  const order = await Order.findOne({ razorpayOrderId: gatewayPayment.order_id });
  if (!order) return;
  if (order.orderStatus === "cancelled" || order.stockReleasedAt) {
    const refundResponse = await razorpay.payments.refund(gatewayPayment.id, { notes: { orderId: order._id.toString(), reason: "Stock reservation expired before payment confirmation" } });
    order.paymentStatus = "refunded";
    order.razorpayPaymentId = gatewayPayment.id;
    await order.save();
    await Payment.findOneAndUpdate({ razorpayOrderId: gatewayPayment.order_id }, { status: "refunded", razorpayPaymentId: gatewayPayment.id });
    console.warn(`Late captured payment auto-refunded: ${refundResponse.id}`);
    return;
  }
  order.paymentStatus = "paid";
  if (order.orderStatus === "pending" || order.orderStatus === "placed") order.orderStatus = "confirmed";
  order.razorpayPaymentId = gatewayPayment.id;
  order.paidAt = order.paidAt || new Date();
  await order.save();
  await Payment.findOneAndUpdate({ razorpayOrderId: gatewayPayment.order_id }, { status: "paid", razorpayPaymentId: gatewayPayment.id, paidAt: new Date(), method: gatewayPayment.method || null });
  await commitOrderStock(order);
  await recordCouponUsageForOrder(order);
  await Cart.updateOne({ user: order.user }, { $set: { items: [] } });
  if (!order.orderConfirmationEmailSentAt) {
    const email = await sendOrderStatusEmail(order, "confirmed", { invoice: true });
    if (email.success) { order.orderConfirmationEmailSentAt = new Date(); await order.save(); }
    else console.error("Order confirmation email failed:", email.message);
  }
}

async function handlePaymentFailed(event) {
  const gatewayPayment = event.payload?.payment?.entity;
  if (!gatewayPayment?.order_id) return;
  const order = await Order.findOne({ razorpayOrderId: gatewayPayment.order_id });
  if (!order || order.paymentStatus === "paid") return;
  order.paymentStatus = "failed";
  order.orderStatus = "cancelled";
  order.cancelledAt = new Date();
  await order.save();
  await releaseOrderStock(order);
  await Payment.findOneAndUpdate({ razorpayOrderId: gatewayPayment.order_id }, { status: "failed", failureReason: gatewayPayment.error_description || "Payment failed" });
  const email = await sendOrderStatusEmail(order, "payment-failed");
  if (!email.success) console.error("Payment failure email failed:", email.message);
}

async function handleRefundProcessed(event) {
  const gatewayRefund = event.payload?.refund?.entity;
  if (!gatewayRefund?.payment_id) return;
  const payment = await Payment.findOne({ razorpayPaymentId: gatewayRefund.payment_id });
  const order = payment ? await Order.findById(payment.order) : await Order.findOne({ razorpayPaymentId: gatewayRefund.payment_id });
  if (!order) return;
  order.paymentStatus = "refunded";
  await order.save();
  if (payment) { payment.status = "refunded"; await payment.save(); }
  const refundFilter = payment ? { $or: [{ razorpayRefundId: gatewayRefund.id }, { payment: payment._id, status: "processing" }] } : { razorpayRefundId: gatewayRefund.id };
  await Refund.findOneAndUpdate(refundFilter, { status: "processed", razorpayRefundId: gatewayRefund.id, processedAt: new Date() });
  if (!order.refundEmailSentAt) {
    const email = await sendOrderStatusEmail(order, "refunded");
    if (email.success) { order.refundEmailSentAt = new Date(); await order.save(); }
    else console.error("Refund email failed:", email.message);
  }
}

async function handleRefundFailed(event) {
  const gatewayRefund = event.payload?.refund?.entity;
  if (!gatewayRefund?.id) return;
  const payment = gatewayRefund.payment_id ? await Payment.findOne({ razorpayPaymentId: gatewayRefund.payment_id }) : null;
  const filter = payment ? { $or: [{ razorpayRefundId: gatewayRefund.id }, { payment: payment._id, status: "processing" }] } : { razorpayRefundId: gatewayRefund.id };
  await Refund.findOneAndUpdate(filter, { status: "failed", razorpayRefundId: gatewayRefund.id, failureReason: gatewayRefund.error_reason || gatewayRefund.error_description || "Refund failed" });
}
