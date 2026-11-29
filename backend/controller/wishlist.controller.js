import mongoose from "mongoose";
import Wishlist from "../model/wishlist.model.js";
import Product from "../model/productschema.model.js";

export const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body;
    if (!mongoose.Types.ObjectId.isValid(productId)) return res.status(400).json({ success: false, message: "Invalid product ID" });
    const product = await Product.findOne({ _id: productId, isActive: true }).select("_id");
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) wishlist = await Wishlist.create({ user: req.user._id, products: [product._id] });
    else {
      if (wishlist.products.some(item => item.toString() === productId)) return res.status(409).json({ success: false, message: "Product already in wishlist" });
      wishlist.products.push(product._id);
      await wishlist.save();
    }
    return res.status(200).json({ success: true, message: "Product added to wishlist", data: wishlist });
  } catch (error) {
    if (error.code === 11000) return res.status(200).json({ success: true, message: "Wishlist already exists", data: await Wishlist.findOne({ user: req.user._id }) });
    console.error("Add wishlist error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to update wishlist" });
  }
};

export const getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id }).populate({ path: "products", match: { isActive: true }, populate: { path: "category", select: "name" } });
    return res.status(200).json({ success: true, message: "Wishlist fetched successfully", data: wishlist?.products || [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to fetch wishlist" });
  }
};

export const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) return res.status(400).json({ success: false, message: "Invalid product ID" });
    const wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) return res.status(404).json({ success: false, message: "Wishlist not found" });
    const initialCount = wishlist.products.length;
    wishlist.products = wishlist.products.filter(item => item.toString() !== productId);
    if (wishlist.products.length === initialCount) return res.status(404).json({ success: false, message: "Product not found in wishlist" });
    await wishlist.save();
    return res.status(200).json({ success: true, message: "Product removed from wishlist", data: wishlist });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to remove wishlist item" });
  }
};

export const clearWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) return res.status(200).json({ success: true, message: "Wishlist is already empty", data: [] });
    wishlist.products = [];
    await wishlist.save();
    return res.status(200).json({ success: true, message: "Wishlist cleared successfully", data: [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to clear wishlist" });
  }
};
