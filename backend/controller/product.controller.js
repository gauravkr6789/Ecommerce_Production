
import mongoose from "mongoose";
import Category from "../model/categoryschema.model.js"
import Product from "../model/productschema.model.js";

import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "../services/cloudinary.fileupload.js"

// ==========================================
// Helper 1: Upload images to Cloudinary
// ==========================================

const uploadImages = async (files) => {
  const uploadedImages = [];

  try {
    for (const file of files) {
      const result = await uploadToCloudinary(file.buffer);

      uploadedImages.push({
        url: result.secure_url,
        public_id: result.public_id,
      });
    }

    return uploadedImages;
  } catch (error) {
    // Cleanup partially uploaded images
    await Promise.allSettled(
      uploadedImages.map((image) =>
        deleteFromCloudinary(image.public_id)
      )
    );

    throw error;
  }
};

// ==========================================
// Helper 2: Delete Cloudinary images
// ==========================================

const cleanupImages = async (images) => {
  const cloudinaryImages = images.filter(
    (image) =>
      image?.public_id &&
      image?.url?.includes("res.cloudinary.com")
  );

  const results = await Promise.allSettled(
    cloudinaryImages.map((image) =>
      deleteFromCloudinary(image.public_id)
    )
  );

  results.forEach((result) => {
    if (result.status === "rejected") {
      console.error(
        "Cloudinary image deletion failed:",
        result.reason
      );
    }
  });
};

// ==========================================
// Helper 3: Parse existing images
// ==========================================

const parseExistingImages = (value) => {
  if (value === undefined) return undefined;

  const parsed =
    typeof value === "string"
      ? JSON.parse(value)
      : value;

  if (!Array.isArray(parsed)) {
    throw new Error("existingImages must be an array");
  }

  return parsed;
};

// ==========================================
// ADD PRODUCT - Admin
// ==========================================

export const addProduct = async (req, res) => {
  let uploadedImages = [];

  try {
    const {
      name,
      slug,
      description,
      price,
      discountPrice,
      category,
      brand,
      stock,
    } = req.body;

    const uploadedFiles = Array.isArray(req.files)
      ? req.files
      : [];

    // Required fields validation
    if (
      !name ||
      !description ||
      price === undefined ||
      !category
    ) {
      return res.status(400).json({
        message: "Required product fields are missing",
        status: "fail",
        success: false,
      });
    }

    if (!uploadedFiles.length) {
      return res.status(400).json({
        message: "At least one product image is required",
        status: "fail",
        success: false,
      });
    }

    // Price and stock validation
    const parsedPrice = Number(price);

    const parsedDiscountPrice =
      discountPrice === undefined || discountPrice === ""
        ? 0
        : Number(discountPrice);

    const parsedStock = Number(stock);

    if (
      !Number.isFinite(parsedPrice) ||
      !Number.isInteger(parsedStock) ||
      !Number.isFinite(parsedDiscountPrice) ||
      parsedPrice < 0 ||
      parsedStock < 0 ||
      parsedDiscountPrice < 0
    ) {
      return res.status(400).json({
        message: "Invalid price, discount price or stock",
        status: "fail",
        success: false,
      });
    }

    if (
      parsedDiscountPrice > 0 &&
      parsedDiscountPrice >= parsedPrice
    ) {
      return res.status(400).json({
        message: "Discount price must be lower than original price",
        status: "fail",
        success: false,
      });
    }

    // Category validation
    if (!mongoose.Types.ObjectId.isValid(category)) {
      return res.status(400).json({
        message: "Invalid category ID",
        success: false,
      });
    }

    const categoryExists = await Category.findById(category);

    if (!categoryExists) {
      return res.status(400).json({
        message: "Category not found",
        success: false,
      });
    }

    // Generate slug
    const normalizedSlug =
      (slug && String(slug).trim()) ||
      String(name)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    // Upload images to Cloudinary
    uploadedImages = await uploadImages(uploadedFiles);

    // Save product in MongoDB
    const product = await Product.create({
      name,
      slug: normalizedSlug,
      description,
      price: parsedPrice,
      discountPrice: parsedDiscountPrice,
      images: uploadedImages,
      category,
      brand,
      stock: parsedStock,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      message: "Product created successfully",
      status: "success",
      success: true,
      product,
    });

  } catch (error) {
    // Remove uploaded images if database operation fails
    await cleanupImages(uploadedImages);

    if (error?.code === 11000) {
      return res.status(409).json({
        message: "Product name or slug already exists",
        success: false,
      });
    }

    console.error("Create product error:", error);

    return res.status(500).json({
      message: "Unable to create product",
      status: "error",
      success: false,
    });
  }
};

// ==========================================
// GET ALL ACTIVE PRODUCTS
// ==========================================

export const getAllProduct = async (req, res) => {
  try {
    const page = Math.max(
      parseInt(req.query.page) || 1,
      1
    );

    const limit = Math.min(
      Math.max(parseInt(req.query.limit) || 10, 1),
      50
    );

    const skip = (page - 1) * limit;

    const filter = {
      isActive: true,
    };

    // Sorting options
    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      rating: { ratings: -1, reviewsCount: -1 },
      stock: { stock: -1 },
      name_asc: { name: 1 },
      name_desc: { name: -1 },
    };

    const sortBy =
      sortOptions[req.query.sort] || sortOptions.newest;

    // Category filter
    if (req.query.category) {
      if (
        !mongoose.Types.ObjectId.isValid(req.query.category)
      ) {
        return res.status(400).json({
          message: "Invalid category ID",
          status: "fail",
          success: false,
        });
      }

      filter.category = req.query.category;
    }

    // Search filter
    if (req.query.search) {
      const search = String(req.query.search)
        .slice(0, 80)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        {
          name: {
            $regex: search,
            $options: "i",
          },
        },
        {
          brand: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    const [products, totalProducts] = await Promise.all([
      Product.find(filter)
        .populate("category", "name slug")
        .sort(sortBy)
        .skip(skip)
        .limit(limit)
        .lean(),

      Product.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalProducts / limit);

    return res.status(200).json({
      message: "Products fetched successfully",
      status: "success",
      success: true,

      products,

      pagination: {
        currentPage: page,
        totalPages,
        totalProducts,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });

  } catch (error) {
    console.error("Get products error:", error);

    return res.status(500).json({
      message: error.message,
      status: "error",
      success: false,
    });
  }
};

// ==========================================
// GET SINGLE PRODUCT
// ==========================================

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid product ID",
        status: "fail",
        success: false,
      });
    }

    const product = await Product.findOne({
      _id: id,
      isActive: true,
    }).populate("category", "name slug");

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
        status: "fail",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Product fetched successfully",
      status: "success",
      success: true,
      product,
    });

  } catch (error) {
    console.error("Get product error:", error);

    return res.status(500).json({
      message: error.message,
      status: "error",
      success: false,
    });
  }
};

// ==========================================
// UPDATE PRODUCT - Admin
// ==========================================

export const updateProduct = async (req, res) => {
  let uploadedImages = [];

  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid product ID",
        status: "fail",
        success: false,
      });
    }

    const currentProduct = await Product.findById(id);

    if (!currentProduct) {
      return res.status(404).json({
        message: "Product not found",
        success: false,
      });
    }

    // Keep a snapshot of old images before updating
    const oldImages = currentProduct.images.map((image) => ({
      url: image.url,
      public_id: image.public_id,
    }));

    // Allowed fields
    const allowedFields = [
      "name",
      "slug",
      "description",
      "price",
      "discountPrice",
      "category",
      "brand",
      "stock",
      "isActive",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    // Validate price
    const nextPrice =
      updates.price === undefined
        ? currentProduct.price
        : Number(updates.price);

    const nextDiscountPrice =
      updates.discountPrice === undefined
        ? currentProduct.discountPrice
        : Number(updates.discountPrice);

    const nextStock =
      updates.stock === undefined
        ? currentProduct.stock
        : Number(updates.stock);

    if (!Number.isFinite(nextPrice) || nextPrice < 0) {
      return res.status(400).json({
        message: "Price must be a valid non-negative number",
        success: false,
      });
    }

    if (
      !Number.isFinite(nextDiscountPrice) ||
      nextDiscountPrice < 0 ||
      (nextDiscountPrice > 0 &&
        nextDiscountPrice >= nextPrice)
    ) {
      return res.status(400).json({
        message: "Discount price must be lower than original price",
        success: false,
      });
    }

    if (!Number.isInteger(nextStock) || nextStock < 0) {
      return res.status(400).json({
        message: "Stock must be a non-negative whole number",
        success: false,
      });
    }

    // Category validation
    if (updates.category !== undefined) {
      if (
        !mongoose.Types.ObjectId.isValid(updates.category) ||
        !(await Category.exists({ _id: updates.category }))
      ) {
        return res.status(400).json({
          message: "Invalid category ID",
          success: false,
        });
      }
    }

    // Parse existing images
    let existingImages;

    try {
      existingImages = parseExistingImages(
        req.body.existingImages
      );
    } catch (error) {
      return res.status(400).json({
        message: "Invalid existingImages format",
        status: "fail",
        success: false,
      });
    }

    // Validate that existing images belong to this product
    if (existingImages !== undefined) {
      const currentImageMap = new Map(
        oldImages.map((image) => [
          image.public_id,
          image.url,
        ])
      );

      const validImages = existingImages.every(
        (image) =>
          image &&
          typeof image.public_id === "string" &&
          typeof image.url === "string" &&
          currentImageMap.get(image.public_id) === image.url
      );

      const uniqueIds = new Set(
        existingImages.map((image) => image.public_id)
      );

      if (
        !validImages ||
        uniqueIds.size !== existingImages.length
      ) {
        return res.status(400).json({
          message: "Invalid existing product images",
          success: false,
        });
      }
    }

    // Get new uploaded files
    const uploadedFiles = Array.isArray(req.files)
      ? req.files
      : [];

    // Determine images to retain
    const retainedImages =
      existingImages !== undefined
        ? existingImages
        : oldImages;

    // Check final image count before uploading
    if (
      existingImages !== undefined ||
      uploadedFiles.length > 0
    ) {
      if (
        retainedImages.length + uploadedFiles.length === 0
      ) {
        return res.status(400).json({
          message: "At least one product image is required",
          success: false,
        });
      }

      if (
        retainedImages.length + uploadedFiles.length > 2
      ) {
        return res.status(400).json({
          message: "Maximum 2 product images are allowed",
          success: false,
        });
      }
    }

    // Upload new images to Cloudinary
    uploadedImages = await uploadImages(uploadedFiles);

    // Prepare final images
    const finalImages = [
      ...retainedImages,
      ...uploadedImages,
    ];

    if (
      existingImages !== undefined ||
      uploadedFiles.length > 0
    ) {
      updates.images = finalImages;
    }

    // Update MongoDB document
    Object.assign(currentProduct, updates);

    await currentProduct.save();

    // Find removed images
    if (updates.images) {
      const retainedIds = new Set(
        finalImages.map((image) => image.public_id)
      );

      const removedImages = oldImages.filter(
        (image) => !retainedIds.has(image.public_id)
      );

      // Delete removed images only after DB save succeeds
      await cleanupImages(removedImages);
    }

    return res.status(200).json({
      message: "Product updated successfully",
      status: "success",
      success: true,
      product: currentProduct,
    });

  } catch (error) {
    // If update fails, remove newly uploaded images
    await cleanupImages(uploadedImages);

    console.error("UPDATE PRODUCT ERROR:", error);

    if (error?.code === 11000) {
      return res.status(409).json({
        message: "Product name or slug already exists",
        success: false,
      });
    }

    return res.status(500).json({
      message: "Unable to update product",
      status: "error",
      success: false,
    });
  }
};

// ==========================================
// SOFT DELETE PRODUCT - Admin
// ==========================================

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid product ID",
        status: "fail",
        success: false,
      });
    }

    const product = await Product.findByIdAndUpdate(
      id,
      {
        isActive: false,
      },
      {
        new: true,
      }
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
        status: "fail",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Product deleted successfully",
      status: "success",
      success: true,
    });

  } catch (error) {
    console.error("Delete product error:", error);

    return res.status(500).json({
      message: error.message,
      status: "error",
      success: false,
    });
  }
};
