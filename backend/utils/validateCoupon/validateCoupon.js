import Coupon from "../../model/couponSchema.model.js";
import CouponUsage from "../../model/couponUsageSchema.js";
import mongoose from "mongoose";

export const validateCoupon = async ({ couponId, code, userId }) => {
  if (!couponId || !code || !userId) return { valid: false, status: 400, message: "Coupon code and account are required" };
  if (!mongoose.Types.ObjectId.isValid(couponId)) return { valid: false, status: 400, message: "Invalid coupon" };
  const coupon = await Coupon.findById(couponId);
  if (!coupon || coupon.code !== String(code).trim().toUpperCase()) return { valid: false, status: 404, message: "Invalid coupon code" };
  const now = new Date();
  if (!coupon.isActive) return { valid: false, status: 400, message: "Coupon is inactive" };
  if (coupon.startDate && coupon.startDate > now) return { valid: false, status: 400, message: "Coupon is not active yet" };
  if (coupon.expiryDate && coupon.expiryDate <= now) return { valid: false, status: 400, message: "Coupon has expired" };
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) return { valid: false, status: 400, message: "Coupon usage limit reached" };
  const userUsage = await CouponUsage.countDocuments({ coupon: coupon._id, user: userId });
  if (coupon.perUserLimit != null && userUsage >= coupon.perUserLimit) return { valid: false, status: 400, message: "You have already used this coupon the maximum number of times" };
  return { valid: true, status: 200, coupon };
};
