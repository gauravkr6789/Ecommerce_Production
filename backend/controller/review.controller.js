import Review from "../model/reviewSchema.js";
import Product from "../model/productschema.model.js";
import Order from "../model/orderschema.model.js";
import mongoose from "mongoose";

const updateProductRating = async (productId) => {
  const reviews = await Review.find({
    product: productId,
  });

  const reviewsCount = reviews.length;

  const ratings =
    reviewsCount === 0
      ? 0
      : (
          reviews.reduce((acc, review) => acc + review.rating, 0) / reviewsCount
        ).toFixed(1);

  await Product.findByIdAndUpdate(productId, {
    ratings: Number(ratings),
    reviewsCount,
  });
};

// Create Review

export const createReview = async (req, res) => {
  try {
    const { productId, rating, comment } = req.body;
    if (!mongoose.Types.ObjectId.isValid(productId)) return res.status(400).json({ success: false, message: "Invalid product ID" });
    if (!Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5 || typeof comment !== "string" || comment.trim().length < 3 || comment.trim().length > 1500) {
      return res.status(400).json({ success: false, message: "Provide a rating from 1 to 5 and a review between 3 and 1500 characters" });
    }
    const purchased = await Order.exists({ user: req.user._id, paymentStatus: "paid", orderStatus: "delivered", "items.product": productId });
    if (!purchased) return res.status(403).json({ success: false, message: "You can review a product after its paid order is delivered" });

    const existingReview = await Review.findOne({
      user: req.user._id,
      product: productId,
    });

    if (existingReview) {
      return res.status(409).json({
        success: false,
        message: "You already reviewed this product",
        data: null,
      });
    }

    const review = await Review.create({
      user: req.user._id,
      product: productId,
      rating: Number(rating),
      comment: comment.trim(),
    });

    await updateProductRating(productId);

    return res.status(201).json({
      success: true,
      message: "Review added successfully",
      data: review,
    });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ success: false, message: "You already reviewed this product" });
    console.error("Create review error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to create review", data: null });
  }
};

// Get Product Reviews

export const getProductReviews = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.productId)) return res.status(400).json({ success: false, message: "Invalid product ID" });
    const reviews = await Review.find({
      product: req.params.productId,
    })
      .populate("user", "username avatar")
      .sort({
        createdAt: -1,
      });

    return res.status(200).json({
      success: true,
      message: "Reviews fetched successfully",
      data: reviews,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
      data: null,
    });
  }
};

// Delete Review

export const deleteReview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid review ID" });
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
        data: null,
      });
    }

    const isOwner = review.user.toString() === req.user._id.toString();

    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized",
        data: null,
      });
    }

    const productId = review.product;

    await review.deleteOne();

    await updateProductRating(productId);

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully",
      data: null,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
      data: null,
    });
  }
};
