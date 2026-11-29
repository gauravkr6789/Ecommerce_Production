import mongoose from "mongoose";
import Coupon from "../model/couponSchema.model.js";
import Cart from "../model/cartSchema.js";
import calculateDiscountPrice from "../utils/discount/calculateDiscount.js";
import { validateCoupon } from "../utils/validateCoupon/validateCoupon.js";
export const createCoupon = async (req, res) => {
  try {
    const {
      code,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      usageLimit,
      perUserLimit,
      startDate,
      expiryDate,
    } = req.body;

    if (typeof code !== "string" || !code.trim() || !["percentage", "fixed"].includes(discountType) || discountValue === undefined) {
      return res.status(400).json({
        success: false,
        statusCode: 400,
        message: "Required coupon fields are missing",
        error: "Validation error",
        coupon: null,
      });
    }

    if (code.trim().length < 6 || code.trim().length > 32) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: "code length must be 6 length",
      });
    }

    const findCoupon = await Coupon.findOne({
      code: code.trim().toUpperCase(),
    });

    if (findCoupon) {
      return res.status(400).json({
        success: false,
        statusCode: 400,
        message: "This coupon already exists",
        error: "Duplicate coupon",
        coupon: null,
      });
    }

    const parsedValue = Number(discountValue);
    if (!Number.isFinite(parsedValue) || parsedValue <= 0 || (discountType === "percentage" && parsedValue > 100)) {
      return res.status(400).json({ success: false, message: "Discount value is invalid" });
    }
    const parsedMinOrder = Number(minOrderAmount || 0);
    const parsedMaxDiscount = maxDiscount == null || maxDiscount === "" ? null : Number(maxDiscount);
    const parsedUsageLimit = usageLimit == null || usageLimit === "" ? null : Number(usageLimit);
    const parsedPerUserLimit = perUserLimit == null || perUserLimit === "" ? 1 : Number(perUserLimit);
    if (!Number.isFinite(parsedMinOrder) || parsedMinOrder < 0 || (parsedMaxDiscount !== null && (!Number.isFinite(parsedMaxDiscount) || parsedMaxDiscount < 0)) || (parsedUsageLimit !== null && (!Number.isInteger(parsedUsageLimit) || parsedUsageLimit < 1)) || !Number.isInteger(parsedPerUserLimit) || parsedPerUserLimit < 1) return res.status(400).json({ success: false, message: "Coupon limits are invalid" });
    const expiresAt = expiryDate ? new Date(expiryDate) : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const startsAt = startDate ? new Date(startDate) : new Date();
    if (Number.isNaN(expiresAt.getTime()) || Number.isNaN(startsAt.getTime()) || expiresAt <= startsAt) {
      return res.status(400).json({ success: false, message: "Coupon expiry must be after its start date" });
    }

    const newCoupon = await Coupon.create({
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: parsedValue,
      minOrderAmount: parsedMinOrder,
      maxDiscount: parsedMaxDiscount,
      startDate: startsAt,
      expiryDate: expiresAt,
      usageLimit: parsedUsageLimit,
      perUserLimit: parsedPerUserLimit,
    });

    return res.status(201).json({
      success: true,
      statusCode: 201,
      message: "Coupon created successfully",
      error: null,
      coupon: newCoupon,
    });
  } catch (err) {
    if (err?.code === 11000) return res.status(409).json({ success: false, message: "This coupon code already exists" });
    console.error("Create coupon error:", err.message);
    return res.status(500).json({ success: false, statusCode: 500, message: "Server error", error: "Coupon could not be created", coupon: null });
  }
};

export const getCouponById = async (req, res) => {
  try {
    const { couponId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(couponId)) return res.status(400).json({ success: false, message: "Invalid coupon ID" });

    const coupon = await Coupon.findById(couponId);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: "coupon not found",
      });
    }

    return res.status(200).json({
      success: true,
      status: 200,
      message: "coupon fetched successfully",
      coupon,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      status: 500,
      message: "coupon fetch error",
      error: err.message,
    });
  }
};

export const getCoupon = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      status: 200,
      message: "coupons fetched successfully",
      coupons,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      status: 500,
      message: "coupons fetch error",
      error: err.message,
    });
  }
};

export const updateCoupon = async (req, res) => {
  try {
    const { couponId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(couponId)) return res.status(400).json({ success: false, message: "Invalid coupon ID" });

    const {
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      startDate,
      expiryDate,
      usageLimit,
      isActive,
    } = req.body;

    const coupon = await Coupon.findById(couponId);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: "coupon not found",
      });
    }

    if (discountType !== undefined) {
      if (!["percentage", "fixed"].includes(discountType)) return res.status(400).json({ success: false, message: "Invalid discount type" });
      coupon.discountType = discountType;
    }

    if (discountValue !== undefined) {
      const value = Number(discountValue);
      if (!Number.isFinite(value) || value <= 0 || ((discountType || coupon.discountType) === "percentage" && value > 100)) return res.status(400).json({ success: false, message: "Invalid discount value" });
      coupon.discountValue = value;
    }

    if (minOrderAmount !== undefined) {
      const value = Number(minOrderAmount);
      if (!Number.isFinite(value) || value < 0) return res.status(400).json({ success: false, message: "Invalid minimum order amount" });
      coupon.minOrderAmount = value;
    }

    if (maxDiscount !== undefined) {
      const value = maxDiscount === null || maxDiscount === "" ? null : Number(maxDiscount);
      if (value !== null && (!Number.isFinite(value) || value < 0)) return res.status(400).json({ success: false, message: "Invalid maximum discount" });
      coupon.maxDiscount = value;
    }

    if (startDate !== undefined) {
      coupon.startDate = startDate;
    }

    if (expiryDate !== undefined) {
      coupon.expiryDate = expiryDate;
    }

    if (usageLimit !== undefined) {
      const value = usageLimit === null || usageLimit === "" ? null : Number(usageLimit);
      if (value !== null && (!Number.isInteger(value) || value < 1)) return res.status(400).json({ success: false, message: "Usage limit must be a positive whole number" });
      coupon.usageLimit = value;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") return res.status(400).json({ success: false, message: "isActive must be a boolean" });
      coupon.isActive = isActive;
    }

    if (coupon.startDate && coupon.expiryDate && coupon.expiryDate <= coupon.startDate) return res.status(400).json({ success: false, message: "Coupon expiry must be after start date" });
    await coupon.save();

    return res.status(200).json({
      success: true,
      status: 200,
      message: "coupon updated successfully",
      coupon,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      status: 500,
      message: "coupon update error",
      error: err.message,
    });
  }
};

export const applyCoupon = async (req, res) => {
  try {
    const { code } = req.body;
    const { couponId } = req.params;
    const userId = req.user._id;

    // Coupon validation
    const result = await validateCoupon({
      couponId,
      code,
      userId,
    });

    if (!result.valid) {
      return res.status(result.status).json({
        success: false,
        status: result.status,
        message: result.message,
      });
    }

    const coupon = result.coupon;

    // Find cart
    const cart = await Cart.findOne({ user: userId }).populate("items.product", "price discountPrice isActive");

    if (!cart || !cart.items.length) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: "cart not found",
      });
    }

    // Calculate subtotal
    let subtotal = 0;

    for (let itemIdx = 0; itemIdx < cart.items.length; itemIdx++) {
      const item = cart.items[itemIdx];

      const product = item.product;
      if (!product || !product.isActive) continue;
      const unitPrice = product.discountPrice > 0 ? product.discountPrice : product.price;
      subtotal += unitPrice * item.quantity;
    }

    if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
      return res.status(400).json({ success: false, message: `Minimum order amount is ₹${coupon.minOrderAmount}` });
    }

    // Calculate discount using current product prices from the database.
    const discountPrice = Math.min(subtotal, calculateDiscountPrice(subtotal, coupon));

    const totalAmount = subtotal - discountPrice;

    return res.status(200).json({
      success: true,
      status: 200,
      message: "coupon applied successfully",
      discountPrice,
      subtotal,
      totalAmount,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      status: 500,
      message: "coupon apply error",
      error: err.message,
    });
  }
};

export const deleteCoupon = async (req, res) => {
  try {
    const { couponId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(couponId)) return res.status(400).json({ success: false, message: "Invalid coupon ID" });

    const coupon = await Coupon.findByIdAndDelete(couponId);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: "coupon not found",
      });
    }

    return res.status(200).json({
      success: true,
      status: 200,
      message: "coupon deleted successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      status: 500,
      message: "coupon deletion error",
      error: err.message,
    });
  }
};

export const getCouponByCode = async (req, res) => {
  try {
    const { code } = req.params;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: "Coupon code is required",
      });
    }

    const coupon = await Coupon.findOne({
      code: code.trim().toUpperCase(),
      isActive: true,
      startDate: { $lte: new Date() },
      expiryDate: { $gt: new Date() },
    });

    if (!coupon || (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit)) {
      return res.status(404).json({
        success: false,
        message: "Invalid coupon code",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Coupon found",
      coupon,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
