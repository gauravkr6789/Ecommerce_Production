import crypto from "crypto";
import Payment from "../model/paymentSchema.js";
import Order from "../model/orderschema.model.js";
import razorpay, { isRazorpayConfigured } from "../rozerpay/rozerPayConfig.js";
import mongoose from "mongoose";
import Cart from "../model/cartSchema.js";
import { recordCouponUsageForOrder } from "../utils/validateCoupon/recordCouponUsage.js";
import { releaseExpiredOrderReservations, reserveLegacyOrderStock, commitOrderStock } from "../utils/inventory/orderInventory.js";
import { sendOrderStatusEmail } from "../services/orderNotification.service.js";


export const createPaymentOrder = async (req, res) => {
  try {
    await releaseExpiredOrderReservations();
    if (!isRazorpayConfigured) return res.status(503).json({ success: false, message: "Razorpay is not configured" });
    const { orderId } = req.body;

    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: "orderId is required",
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      user: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (!order.totalAmount || order.totalAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order amount",
      });
    }

    // Already created payment order
    if (["paid", "refunded"].includes(order.paymentStatus)) {
      return res.status(409).json({ success: false, message: "This order has already been paid or refunded" });
    }
    if (order.orderStatus === "cancelled") return res.status(409).json({ success: false, message: "This order is cancelled or its stock reservation expired. Please place a new order." });
    if (!(await reserveLegacyOrderStock(order))) return res.status(409).json({ success: false, message: "Product stock is no longer available. Please place a new order." });

    if (order.razorpayOrderId) {
      let existingPayment = await Payment.findOne({ razorpayOrderId: order.razorpayOrderId });
      if (!existingPayment) {
        existingPayment = await Payment.create({ order: order._id, user: req.user._id, razorpayOrderId: order.razorpayOrderId, amount: order.totalAmount, currency: "INR", status: "created" });
      }

      return res.status(200).json({
        success: true,
        message: "Payment order already exists",
        orderId: order._id,
        razorpayOrderId: order.razorpayOrderId,
        amount: order.totalAmount,
        currency: "INR",
        payment: existingPayment,
      });
    }

    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(order.totalAmount * 100),
      currency: "INR",
      receipt: `order_${order._id}`,
      notes: {
        orderId: order._id.toString(),
        userId: req.user._id.toString(),
      },
    });

    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    const payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      razorpayOrderId: razorpayOrder.id,
      amount: order.totalAmount,
      currency: "INR",
      status: "created",
    });

    return res.status(201).json({
      success: true,
      message: "Razorpay order created successfully",
      orderId: order._id,
      razorpayOrderId: razorpayOrder.id,
      amount: order.totalAmount,
      currency: "INR",
      payment,
    });
  } catch (error) {
    console.error("Create payment order error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    await releaseExpiredOrderReservations();
    if (!isRazorpayConfigured) return res.status(503).json({ success: false, message: "Razorpay is not configured" });
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Payment details are required",
      });
    }

    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
      user: req.user._id,
    });

    if (!payment) {
      return res.status(404).json({ success: false, message: "Payment record not found" });
    }
    if (payment.status === "refunded") return res.status(409).json({ success: false, message: "This payment has already been refunded" });
    if (payment.status === "paid") {
      const existingPaidOrder = await Order.findById(payment.order);
      if (existingPaidOrder?.paymentStatus === "paid") {
        await commitOrderStock(existingPaidOrder);
        await recordCouponUsageForOrder(existingPaidOrder);
        await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
        if (!existingPaidOrder.orderConfirmationEmailSentAt) {
          const emailResult = await sendOrderStatusEmail(existingPaidOrder, "confirmed", { invoice: true });
          if (emailResult.success) { existingPaidOrder.orderConfirmationEmailSentAt = new Date(); await existingPaidOrder.save(); }
        }
        return res.status(200).json({ success: true, message: "Payment already verified", orderId: payment.order });
      }
    }

    if (!process.env.RAZORPAY_KEY_SECRET) {
      return res.status(503).json({ success: false, message: "Payment gateway is not configured" });
    }
    const generatedSignature = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");
    const expectedBuffer = Buffer.from(generatedSignature, "hex");
    const receivedBuffer = Buffer.from(String(razorpay_signature), "hex");
    const validSignature = expectedBuffer.length === receivedBuffer.length && crypto.timingSafeEqual(expectedBuffer, receivedBuffer);

    if (!validSignature) {
      return res.status(400).json({
        success: false,
        message: "Payment verification failed",
      });
    }

    const order = await Order.findOne({
      _id: payment.order,
      user: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Confirm the payment belongs to this Razorpay order and the expected amount.
    const gatewayPayment = await razorpay.payments.fetch(razorpay_payment_id);
    if (gatewayPayment.order_id !== razorpay_order_id || Number(gatewayPayment.amount) !== Math.round(Number(payment.amount) * 100) || gatewayPayment.currency !== "INR") {
      return res.status(400).json({ success: false, message: "Payment details do not match this order" });
    }
    if (gatewayPayment.status === "authorized") {
      await razorpay.payments.capture(razorpay_payment_id, gatewayPayment.amount, "INR");
    } else if (gatewayPayment.status !== "captured") {
      return res.status(409).json({ success: false, message: "Payment has not been captured" });
    }

    if (order.orderStatus === "cancelled" || order.stockReleasedAt) {
      try {
        const refundResponse = await razorpay.payments.refund(razorpay_payment_id, { notes: { orderId: order._id.toString(), reason: "Stock reservation expired before payment confirmation" } });
        payment.status = "refunded";
        payment.razorpayPaymentId = razorpay_payment_id;
        order.paymentStatus = "refunded";
        await Promise.all([payment.save(), order.save()]);
        return res.status(409).json({ success: false, message: `Order reservation expired. A refund has been initiated (${refundResponse.id}).` });
      } catch (refundError) {
        console.error("Late payment auto-refund failed:", refundError.message);
        return res.status(502).json({ success: false, message: "Order reservation expired and automatic refund could not be completed. Contact support with your payment ID." });
      }
    }

    // Idempotency
    if (payment.status === "paid") {
      await commitOrderStock(order);
      await recordCouponUsageForOrder(order);
      await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
      if (!order.orderConfirmationEmailSentAt) {
        const emailResult = await sendOrderStatusEmail(order, "confirmed", { invoice: true });
        if (emailResult.success) { order.orderConfirmationEmailSentAt = new Date(); await order.save(); }
        else console.error("Order confirmation email failed:", emailResult.message);
      }
      return res.status(200).json({ success: true, message: "Payment already verified", order, payment });
    }

    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.status = "paid";
    payment.paidAt = new Date();

    order.razorpayPaymentId = razorpay_payment_id;
    order.paymentStatus = "paid";
    order.orderStatus = "confirmed";
    order.paidAt = new Date();

    await Promise.all([payment.save(), order.save()]);
    await commitOrderStock(order);
    await recordCouponUsageForOrder(order);
    await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });

    if (!order.orderConfirmationEmailSentAt) {
      const emailResult = await sendOrderStatusEmail(order, "confirmed", { invoice: true });
      if (emailResult.success) { order.orderConfirmationEmailSentAt = new Date(); await order.save(); }
      else console.error("Order confirmation email failed:", emailResult.message);
    }

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      order,
      payment,
    });
  } catch (error) {
    console.error("Verify payment error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



