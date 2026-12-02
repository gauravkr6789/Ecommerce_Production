import { sendOrderStatusEmail } from "../services/orderNotification.service.js";
import User from "../model/UserSchema.model.js";
import Product from "../model/productschema.model.js";
import Order from "../model/orderschema.model.js";
import Payment from "../model/paymentSchema.js";
import { releaseOrderStock } from "../utils/inventory/orderInventory.js";

export const getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: { $in: ["user", "delivery"] } });

    const totalProducts = await Product.countDocuments({ isActive: true });

    const totalOrders = await Order.countDocuments();

    const revenueResult = await Order.aggregate([
      {
        $match: {
          paymentStatus: "paid",
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: "$totalAmount",
          },
        },
      },
    ]);

    const totalRevenue = revenueResult[0]?.totalRevenue || 0;

    return res.status(200).json({
      success: true,
      message: "Dashboard stats fetched successfully",
      data: {
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
      data: null,
    });
  }
};

// Get All Users
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password -confirmPassword").sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      data: users,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
      data: null,
    });
  }
};

// Update User Role
export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!["user", "delivery"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid user role" });
    }

    const user = await User.findById(req.params.id).select("-password -resetPasswordToken -resetPasswordExpire -emailVerificationToken -emailVerificationExpires");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        data: null,
      });
    }

    if (role === "delivery" && (!user.isVerified || !user.isActive)) {
      return res.status(400).json({ success: false, message: "Only active, email-verified users can be assigned as delivery partners" });
    }
    if (role === "user") {
      const activeAssignment = await Order.exists({ deliveryPartner: user._id, deliveryStatus: { $in: ["assigned", "accepted", "picked-up", "out-for-delivery"] } });
      if (activeAssignment) return res.status(409).json({ success: false, message: "Complete or reassign active deliveries before changing this role" });
    }
    user.role = role;
    user.tokenVersion = (user.tokenVersion || 0) + 1;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Role updated successfully",
      data: user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
      data: null,
    });
  }
};

// Get All Orders
export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().select("-deliveryOTP -deliveryOTPExpiresAt -deliveryOTPAttempts").populate("user", "username email").populate("deliveryPartner", "username email phone").sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      message: "Orders fetched successfully",
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
      data: null,
    });
  }
};

// Update Order Status
export const updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;
    const allowedStatuses = ["pending", "placed", "confirmed", "processing", "cancelled"];
    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({ success: false, message: "Invalid order status" });
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Order not found", data: null });

    if (["delivered", "cancelled"].includes(order.orderStatus)) return res.status(409).json({ success: false, message: "This order is already closed" });
    if (["pending", "placed"].includes(orderStatus) && !["pending", "placed"].includes(order.orderStatus)) return res.status(409).json({ success: false, message: "Order status cannot be moved backwards" });
    if (["confirmed", "processing"].includes(orderStatus) && order.paymentStatus !== "paid") return res.status(400).json({ success: false, message: "Only paid orders can be confirmed or processed" });
    if (order.orderStatus === "processing" && orderStatus !== "processing" && orderStatus !== "cancelled") return res.status(409).json({ success: false, message: "Order status cannot be moved backwards" });
    if (orderStatus === "cancelled" && order.paymentStatus === "paid") return res.status(409).json({ success: false, message: "Request or process a refund before cancelling a paid order" });
    const previousStatus = order.orderStatus;
    order.orderStatus = orderStatus;
    if (orderStatus === "cancelled") { order.deliveryPartner = null; order.deliveryStatus = "unassigned"; order.cancelledAt = new Date(); }
    await order.save();
    if (orderStatus === "cancelled") {
      await releaseOrderStock(order);
      await Payment.updateMany({ order: order._id, status: { $in: ["created", "pending"] } }, { $set: { status: "failed", failureReason: "Order cancelled by admin" } });
    }
    if (previousStatus !== orderStatus) {
      const emailResult = await sendOrderStatusEmail(order, orderStatus);
      if (!emailResult.success) console.error("Order status email failed:", emailResult.message);
    }
    return res.status(200).json({ success: true, message: "Order status updated successfully", data: order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, data: null });
  }
};

// Get All Products

// Get All Active Products - Admin
export const getAllProductsAdmin = async (req, res) => {
  try {
    const products = await Product.find({
      isActive: true,
    })
      .populate("category", "name")
      .sort({
        createdAt: -1,
      });

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: products,
    });
  } catch (error) {
    console.error("Admin products fetch error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
      data: null,
    });
  }
};


// Monthly Sales
export const getMonthlySales = async (req, res) => {
  try {
    const sales = await Order.aggregate([
      {
        $match: {
          paymentStatus: "paid",
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },

          revenue: {
            $sum: "$totalAmount",
          },

          orders: {
            $sum: 1,
          },
        },
      },

      {
        $sort: {
          "_id.year": 1,
          "_id.month": 1,
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      message: "Monthly sales fetched successfully",
      data: sales,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
      data: null,
    });
  }
};

// Top Products
export const getTopProducts = async (req, res) => {
  try {
    const products = await Order.aggregate([
      { $match: { paymentStatus: "paid", orderStatus: { $ne: "cancelled" } } },
      { $unwind: "$items" },
      { $group: { _id: "$items.product", totalSold: { $sum: "$items.quantity" }, revenue: { $sum: "$items.subtotal" } } },
      { $sort: { totalSold: -1, revenue: -1 } },
      { $limit: 10 },
      { $lookup: { from: "products", localField: "_id", foreignField: "_id", as: "product" } },
      { $unwind: "$product" },
      { $project: { _id: "$product._id", name: "$product.name", images: "$product.images", price: "$product.price", soldCount: "$totalSold", revenue: 1 } },
    ]);
    return res.status(200).json({ success: true, message: "Top products fetched successfully", data: products });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to fetch top products", data: null });
  }
};

export const getDeliveryPartners = async (req, res) => {
  try {
    const partners = await User.find({
      role: "delivery",
      isActive: true,
      isVerified: true,
    }).select("username email phone avatar isActive");

    return res.status(200).json({
      success: true,
      message: "Delivery partners fetched successfully",
      totalPartners: partners.length,
      partners,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate("user", "username email")
      .populate("order", "totalAmount orderStatus paymentStatus")
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, message: "Payments fetched successfully", data: payments });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, data: null });
  }
};
