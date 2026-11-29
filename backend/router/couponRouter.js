import express from "express";
import {
  createCoupon,
  getCoupon,
  getCouponById,
  applyCoupon,
  updateCoupon,
  deleteCoupon,
  getCouponByCode,
} from "../controller/coupon.controller.js";
import isAuthenticated from "../middleware/authmiddleware.js";
import isAdmin from "../middleware/adminMiddleware.js";

const couponRouter = express.Router();

couponRouter.post("/create", isAuthenticated, isAdmin, createCoupon);
couponRouter.get(
  "/get-coupon/:couponId",
  isAuthenticated,
  isAdmin,
  getCouponById,
);
couponRouter.get("/get-coupon", isAuthenticated, isAdmin, getCoupon);
couponRouter.get("/code/:code", isAuthenticated, getCouponByCode);
couponRouter.post("/apply/:couponId", isAuthenticated, applyCoupon);
couponRouter.put("/update/:couponId", isAuthenticated, isAdmin, updateCoupon);
couponRouter.delete("/delete/:couponId", isAuthenticated, isAdmin, deleteCoupon);

export default couponRouter;
