import CouponUsage from "../../model/couponUsageSchema.js";
import Coupon from "../../model/couponSchema.model.js";

export const recordCouponUsageForOrder = async (order) => {
  if (!order?.coupon || !order?.user) return;
  try {
    await CouponUsage.create({ coupon: order.coupon, user: order.user, order: order._id, discountAmount: Number(order.discount || 0) });
    await Coupon.updateOne({ _id: order.coupon }, { $inc: { usedCount: 1 } });
  } catch (error) {
    // A duplicate means this payment/order was already counted.
    if (error?.code !== 11000) throw error;
  }
};
