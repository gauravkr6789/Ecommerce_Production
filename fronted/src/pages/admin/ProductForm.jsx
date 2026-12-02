
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ImagePlus, Save, X } from "lucide-react";
import { toast } from "react-toastify";

import {
  getProductById,
  createProduct,
  updateProduct,
} from "../../services/product.service.js";

import { getAllCategories } from "../../services/category.service.js";

const initialForm = {
  name: "",
  description: "",
  price: "",
  discountPrice: "",
  category: "",
  brand: "",
  stock: "",
};

const MAX_IMAGES = 2;

const ProductForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const isEdit = Boolean(id);

  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState([]);

  // Newly selected image files
  const [images, setImages] = useState([]);

  // Existing Cloudinary images
  const [existingImages, setExistingImages] = useState([]);

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(isEdit);

  useEffect(() => {
    const load = async () => {
      try {
        const categoryData = await getAllCategories();

        setCategories(
          Array.isArray(categoryData) ? categoryData : []
        );

        if (isEdit) {
          const product = await getProductById(id);

          setForm({
            name: product.name || "",
            description: product.description || "",
            price: product.price ?? "",
            discountPrice: product.discountPrice ?? "",
            category:
              product.category?._id ||
              product.category ||
              "",
            brand: product.brand || "",
            stock: product.stock ?? "",
          });

          setExistingImages(
            Array.isArray(product.images)
              ? product.images
              : []
          );
        }
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            "Unable to load product form"
        );
      } finally {
        setPageLoading(false);
      }
    };

    load();
  }, [id, isEdit]);

  const onChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Display Cloudinary URL directly
  const imageUrl = (image) => {
    if (!image) return "";

    if (typeof image === "string") {
      return image;
    }

    return image.url || "";
  };

  // Remove an existing Cloudinary image from the retained list
  const removeExistingImage = (index) => {
    setExistingImages((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // Remove a newly selected image
  const removeNewImage = (index) => {
    setImages((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // Select new images
  const onImageChange = (e) => {
    const selectedFiles = Array.from(
      e.target.files || []
    );

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    const validFiles = selectedFiles.filter((file) => {
      if (!allowedTypes.includes(file.type)) {
        toast.error(`${file.name}: Invalid image format`);
        return false;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name}: Maximum image size is 5MB`);
        return false;
      }

      return true;
    });

    const remainingSlots =
      MAX_IMAGES - existingImages.length;

    if (remainingSlots <= 0) {
      toast.error("Maximum 2 product images allowed");
      e.target.value = "";
      return;
    }

    const availableSlots =
      remainingSlots - images.length;

    if (availableSlots <= 0) {
      toast.error("Maximum 2 product images allowed");
      e.target.value = "";
      return;
    }

    const newFiles = validFiles.slice(0, availableSlots);

    if (validFiles.length > availableSlots) {
      toast.warning(
        `Only ${availableSlots} more image(s) can be selected`
      );
    }

    setImages((prev) => [...prev, ...newFiles]);

    // Allow selecting the same file again
    e.target.value = "";
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    const totalImages =
      existingImages.length + images.length;

    if (totalImages === 0) {
      toast.error("Please select at least one product image");
      return;
    }

    if (totalImages > MAX_IMAGES) {
      toast.error("Maximum 2 product images allowed");
      return;
    }

    if (
      Number(form.discountPrice) >= Number(form.price) &&
      Number(form.discountPrice) > 0
    ) {
      toast.error(
        "Discount price must be lower than price"
      );
      return;
    }

    const body = new FormData();

    // Append product fields
    Object.entries(form).forEach(([key, value]) => {
      body.append(key, value);
    });

    // Append new image files
    images.forEach((image) => {
      body.append("images", image);
    });

    // Send retained Cloudinary images during update
    if (isEdit) {
      body.append(
        "existingImages",
        JSON.stringify(existingImages)
      );
    }

    setLoading(true);

    try {
      if (isEdit) {
        await updateProduct({
          id,
          productData: body,
        });
      } else {
        await createProduct(body);
      }

      toast.success(
        isEdit
          ? "Product updated successfully"
          : "Product created successfully"
      );

      navigate("/admin/products");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Product could not be saved"
      );
    } finally {
      setLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="py-10 text-center text-gray-500">
        Loading product...
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6">

      <button
        type="button"
        onClick={() => navigate("/admin/products")}
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-indigo-600"
      >
        <ArrowLeft size={17} />
        Back to products
      </button>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {isEdit ? "Edit product" : "Add product"}
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Enter product details and manage product images.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        encType="multipart/form-data"
        className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7"
      >

        {/* Product details */}
        <div className="grid gap-5 sm:grid-cols-2">

          {[
            ["name", "Product name", "text"],
            ["brand", "Brand", "text"],
            ["price", "Price (₹)", "number"],
            ["discountPrice", "Discount price (₹)", "number"],
            ["stock", "Stock quantity", "number"],
          ].map(([name, label, type]) => (
            <label
              key={name}
              className="space-y-2 text-sm font-medium text-gray-700"
            >
              {label}

              <input
                required={
                  name !== "brand" &&
                  name !== "discountPrice"
                }
                min={type === "number" ? "0" : undefined}
                step={
                  type === "number" ? "0.01" : undefined
                }
                type={type}
                name={name}
                value={form[name]}
                onChange={onChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-indigo-500"
              />
            </label>
          ))}

          <label className="space-y-2 text-sm font-medium text-gray-700">
            Category

            <select
              required
              name="category"
              value={form.category}
              onChange={onChange}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5"
            >
              <option value="">
                Select category
              </option>

              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Description */}
        <label className="block space-y-2 text-sm font-medium text-gray-700">
          Description

          <textarea
            required
            rows={5}
            name="description"
            value={form.description}
            onChange={onChange}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-indigo-500"
          />
        </label>

        {/* Product images */}
        <div className="space-y-4">

          <div>
            <p className="text-sm font-medium text-gray-700">
              Product images
            </p>

            <p className="text-xs text-gray-500">
              Maximum 2 images. JPG, PNG, WEBP, AVIF. Max 5MB each.
            </p>
          </div>

          {/* Existing images */}
          {existingImages.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium text-gray-600">
                Existing images
              </p>

              <div className="flex flex-wrap gap-3">
                {existingImages.map((img, index) => (
                  <div
                    key={img.public_id || index}
                    className="relative"
                  >
                    <img
                      src={imageUrl(img)}
                      alt="Existing product"
                      className="h-24 w-24 rounded-lg border object-cover"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        removeExistingImage(index)
                      }
                      className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1 text-white"
                      title="Remove image"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New image previews */}
          {images.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium text-gray-600">
                New images
              </p>

              <div className="flex flex-wrap gap-3">
                {images.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className="relative"
                  >
                    <img
                      src={URL.createObjectURL(file)}
                      alt={file.name}
                      className="h-24 w-24 rounded-lg border object-cover"
                    />

                    <button
                      type="button"
                      onClick={() => removeNewImage(index)}
                      className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1 text-white"
                      title="Remove image"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* File selection */}
          {existingImages.length + images.length < MAX_IMAGES && (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 p-6 text-sm text-gray-500 hover:border-indigo-400">

              <ImagePlus size={20} />

              Choose images (
              {MAX_IMAGES - existingImages.length - images.length}
              {" "}remaining)

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                onChange={onImageChange}
                className="hidden"
              />
            </label>
          )}

          <p className="text-xs text-gray-500">
            {existingImages.length + images.length} / {MAX_IMAGES} images selected
          </p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">

          <button
            type="button"
            onClick={() => navigate("/admin/products")}
            className="rounded-lg border px-4 py-2.5 text-sm"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save size={17} />

            {loading
              ? "Saving..."
              : isEdit
                ? "Update product"
                : "Create product"}
          </button>

        </div>
      </form>
    </section>
  );
};

export default ProductForm;

