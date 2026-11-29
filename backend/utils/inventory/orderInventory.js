import Product from "../../model/productschema.model.js";
import Order from "../../model/orderschema.model.js";
import { sendOrderStatusEmail } from "../../services/orderNotification.service.js";

export const reserveStockForItems = async (items) => {
  const reserved = [];
  for (const item of items) {
    const quantity = Number(item.quantity);
    const result = await Product.updateOne(
      { _id: item.product, isActive: true, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
    );
    if (result.modifiedCount !== 1) {
      await restoreReservedItems(reserved);
      return { success: false, reserved: [] };
    }
    reserved.push({ product: item.product, quantity });
  }
  return { success: true, reserved };
};

export const restoreReservedItems = async (items = []) => {
  await Promise.all(items.map((item) => Product.updateOne(
    { _id: item.product },
    { $inc: { stock: Number(item.quantity) } },
  )));
};

export const releaseOrderStock = async (orderOrId) => {
  const orderId = orderOrId?._id || orderOrId;
  const now = new Date();
  const claimed = await Order.findOneAndUpdate(
    { _id: orderId, stockReservedAt: { $ne: null }, stockReleasedAt: null, inventoryCommittedAt: null },
    { $set: { stockReleasedAt: now, stockReservationExpiresAt: null } },
    { new: true },
  ).select("items");
  if (!claimed) return false;
  await restoreReservedItems(claimed.items);
  return true;
};

export const commitOrderStock = async (orderOrId) => {
  const orderId = orderOrId?._id || orderOrId;
  const now = new Date();
  const committed = await Order.findOneAndUpdate(
    { _id: orderId, stockReservedAt: { $ne: null }, stockReleasedAt: null, inventoryCommittedAt: null },
    { $set: { inventoryCommittedAt: now, stockReservationExpiresAt: null } },
    { new: true },
  ).select("items");
  if (committed) {
    await Promise.all(committed.items.map((item) => Product.updateOne(
      { _id: item.product },
      { $inc: { soldCount: Number(item.quantity) } },
    )));
    return true;
  }
  const existing = await Order.findById(orderId).select("inventoryCommittedAt stockReleasedAt");
  return Boolean(existing?.inventoryCommittedAt && !existing.stockReleasedAt);
};

export const releaseExpiredOrderReservations = async () => {
  const now = new Date();
  const expiredOrders = await Order.find({
    paymentStatus: { $in: ["pending", "failed"] },
    orderStatus: { $ne: "cancelled" },
    stockReservationExpiresAt: { $lte: now },
    stockReleasedAt: null,
    inventoryCommittedAt: null,
  }).select("_id").limit(100);
  for (const order of expiredOrders) {
    const released = await releaseOrderStock(order._id);
    if (released) {
      const result = await Order.updateOne({ _id: order._id, paymentStatus: { $ne: "paid" } }, { $set: { orderStatus: "cancelled", cancelledAt: now } });
      if (result.modifiedCount) {
        const emailResult = await sendOrderStatusEmail(order._id, "cancelled");
        if (!emailResult.success) console.error("Expired order notification failed:", emailResult.message);
      }
    }
  }
  return expiredOrders.length;
};

export const reserveLegacyOrderStock = async (order) => {
  if (order.inventoryCommittedAt) return true;
  if (order.stockReservedAt && !order.stockReleasedAt && order.stockReservationExpiresAt > new Date()) return true;
  const reservation = await reserveStockForItems(order.items);
  if (!reservation.success) return false;
  order.stockReservedAt = new Date();
  order.stockReservationExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  order.stockReleasedAt = null;
  await order.save();
  return true;
};
