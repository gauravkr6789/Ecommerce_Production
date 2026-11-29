import Category from "../model/categoryschema.model.js";
import Product from "../model/productschema.model.js";
import mongoose from "mongoose";
import slugify from "slugify";

// =========================
// Add Category
// =========================
export const addCategory = async (req, res) => {
  try {
    const { name, parent } = req.body;
    const normalizedName = typeof name === "string" ? name.trim() : "";

    if (!normalizedName || normalizedName.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    const alreadyExists = await Category.findOne({ name: { $regex: `^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });

    if (alreadyExists) {
      return res.status(409).json({
        success: false,
        message: "Category already exists",
      });
    }

    if (parent) {
      if (!mongoose.Types.ObjectId.isValid(parent) || !(await Category.exists({ _id: parent }))) return res.status(400).json({ success: false, message: "Invalid parent category" });
    }
    const category = await Category.create({
      name: normalizedName,
      slug: `${slugify(normalizedName, {
        lower: true,
        strict: true,
      })}-${Date.now()}`,
      parent: parent || null,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });

  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ success: false, message: "Category already exists" });
    console.error("Create category error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to create category" });
  }
};

// =========================
// Get All Categories
// =========================
export const getAllCategory = async (req, res) => {
  try {

    const categories = await Category.find({ isActive: true })
      .populate("parent", "name slug")
      .sort({
        createdAt: -1,
      });

    return res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      total: categories.length,
      data: categories,
    });

  } catch (error) {

    return res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

// =========================
// Get Category By Id
// =========================
export const getCategoryById = async (req, res) => {
  try {

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid category ID" });
    const category = await Category.findOne({ _id: req.params.id, isActive: true })
      .populate("parent", "name slug");

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Category fetched successfully",
      data: category,
    });

  } catch (error) {

    return res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

// =========================
// Update Category
// =========================
export const updateCategory = async (req, res) => {
  try {

    const { name, parent } = req.body;
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid category ID" });
    if (name !== undefined && (typeof name !== "string" || !name.trim() || name.trim().length > 80)) return res.status(400).json({ success: false, message: "Category name must be between 1 and 80 characters" });
    if (parent && (!mongoose.Types.ObjectId.isValid(parent) || parent === req.params.id || !(await Category.exists({ _id: parent })))) return res.status(400).json({ success: false, message: "Invalid parent category" });
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    if (name) {
      const escapedName = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const duplicate = await Category.findOne({ _id: { $ne: category._id }, name: { $regex: `^${escapedName}$`, $options: "i" } });
      if (duplicate) return res.status(409).json({ success: false, message: "Category already exists" });
      category.name = name.trim();
      category.slug = `${slugify(name.trim(), { lower: true, strict: true })}-${Date.now()}`;
    }

    if (parent !== undefined) {
      category.parent = parent || null;
    }

    await category.save();

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });

  } catch (error) {

    return res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

// =========================
// Delete Category
// =========================
export const deleteCategory = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid category ID" });
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const linkedProducts = await Product.exists({ category: category._id });
    if (linkedProducts) return res.status(409).json({ success: false, message: "This category is used by products. Reassign those products before deleting it." });
    await category.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });

  } catch (error) {

    return res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};