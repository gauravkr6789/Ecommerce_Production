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
import { getAssetUrl } from "../../utils/getAssetUrl.js";

const MAX_PRODUCT_IMAGES = 2;
const initialForm = {
  name: "",
  description: "",
  price: "",
  discountPrice: "",
  category: "",
  brand: "",
  stock: "",
};

const ProductForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingProduct, setLoadingProduct] = useState(isEdit);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const categoryData = await getAllCategories();
        if (isMounted) {
          setCategories(Array.isArray(categoryData) ? categoryData : []);
        }

        if (isEdit) {
          const product = await getProductById(id);
          if (!isMounted) return;

          setForm({
            name: product.name || "",
            description: product.description || "",
            price: product.price ?? "",
            discountPrice: product.discountPrice ?? "",
            category: product.category?._id || product.category || "",
            brand: product.brand || "",
            stock: product.stock ?? "",
          });
          setExistingImages(Array.isArray(product.images) ? product.images : []);
        }
      } catch (error) {
        if (isMounted) {
          toast.error(error.response?.data?.message || "Unable to load product form");
        }
      } finally {
        if (isMounted) setLoadingProduct(false);
      }
    };

    load();
    return () => {
      isMounted = false;
    };
  }, [id, isEdit]);

  useEffect(() => {
    const previews = images.map((file) => URL.createObjectURL(file));
    setImagePreviews(previews);

    return () => previews.forEach((preview) => URL.revokeObjectURL(preview));
  }, [images]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const onSelectImages = (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    const availableSlots = MAX_PRODUCT_IMAGES - existingImages.length;
    const acceptedFiles = selectedFiles.slice(0, Math.max(availableSlots, 0));

    if (selectedFiles.length > acceptedFiles.length) {
      toast.info(`You can upload up to ${MAX_PRODUCT_IMAGES} product images in total.`);
    }

    setImages(acceptedFiles);
    // Allow selecting the same file again after removing it.
    event.target.value = "";
  };

  const removeExistingImage = (publicId) => {
    setExistingImages((previous) =>
      previous.filter((image) => image.public_id !== publicId)
    );
  };

  const removeNewImage = (indexToRemove) => {
    setImages((previous) => previous.filter((_, index) => index !== indexToRemove));
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (existingImages.length + images.length === 0) {
      toast.error("Please keep or select at least one product image");
      return;
    }

    if (existingImages.length + images.length > MAX_PRODUCT_IMAGES) {
      toast.error(`A product can have a maximum of ${MAX_PRODUCT_IMAGES} images`);
      return;
    }

    if (
      Number(form.discountPrice) >= Number(form.price) &&
      Number(form.discountPrice) > 0
    ) {
      toast.error("Discount price must be lower than price");
      return;
    }

    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    images.forEach((image) => body.append("images", image));

    // The backend validates these IDs against the images currently on this product.
    // Sending the retained images also lets admins remove old Cloudinary assets.
    if (isEdit) {
      body.append("existingImages", JSON.stringify(existingImages));
    }

    setLoading(true);
    try {
      if (isEdit) {
        await updateProduct({ id, productData: body });
      } else {
        await createProduct(body);
      }

      toast.success(isEdit ? "Product updated successfully" : "Product created successfully");
      navigate("/admin/products");
    } catch (error) {
      toast.error(error.response?.data?.message || "Product could not be saved");
    } finally {
      setLoading(false);
    }
  };

  const totalImages = existingImages.length + images.length;

  if (loadingProduct) {
    return <section className="mx-auto max-w-4xl rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">Loading product...</section>;
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <button
        type="button"
        onClick={() => navigate("/admin/products")}
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-indigo-600"
      >
        <ArrowLeft size={17} /> Back to products
      </button>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {isEdit ? "Edit product" : "Add product"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Enter product details and manage its Cloudinary images.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          {[
            ["name", "Product name", "text"],
            ["brand", "Brand", "text"],
            ["price", "Price (₹)", "number"],
            ["discountPrice", "Discount price (₹)", "number"],
            ["stock", "Stock quantity", "number"],
          ].map(([name, label, type]) => (
            <label key={name} className="space-y-2 text-sm font-medium text-gray-700">
              {label}
              <input
                required={name !== "brand" && name !== "discountPrice"}
                min={type === "number" ? "0" : undefined}
                step={type === "number" ? "0.01" : undefined}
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
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        </div>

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

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-gray-700">Product images</p>
            <span className="text-xs text-gray-500">
              {totalImages}/{MAX_PRODUCT_IMAGES} images selected
            </span>
          </div>

          {existingImages.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-gray-500">Current Cloudinary images</p>
              <div className="flex flex-wrap gap-3">
                {existingImages.map((image, index) => (
                  <div key={image.public_id || index} className="relative">
                    <img
                      src={getAssetUrl(image)}
                      alt={`Product ${index + 1}`}
                      className="h-24 w-24 rounded-lg border border-gray-200 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(image.public_id)}
                      aria-label={`Remove current image ${index + 1}`}
                      className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1 text-white shadow hover:bg-red-700"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {images.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-gray-500">New images to upload</p>
              <div className="flex flex-wrap gap-3">
                {imagePreviews.map((preview, index) => (
                  <div key={`${images[index]?.name}-${index}`} className="relative">
                    <img
                      src={preview}
                      alt={images[index]?.name || `New product image ${index + 1}`}
                      className="h-24 w-24 rounded-lg border border-gray-200 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeNewImage(index)}
                      aria-label={`Remove new image ${index + 1}`}
                      className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1 text-white shadow hover:bg-red-700"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {totalImages < MAX_PRODUCT_IMAGES && (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 p-6 text-sm text-gray-500 hover:border-indigo-400">
              <ImagePlus size={20} /> Choose images (JPG, PNG, WEBP, AVIF)
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
                multiple
                onChange={onSelectImages}
                className="hidden"
              />
            </label>
          )}
          <p className="text-xs text-gray-500">
            Maximum 2 images per product. Images are uploaded to Cloudinary through your backend.
          </p>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate("/admin/products")}
            className="rounded-lg border px-4 py-2.5 text-sm"
          >
            Cancel
          </button>
          <button
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save size={17} />
            {loading ? "Saving..." : isEdit ? "Update product" : "Create product"}
          </button>
        </div>
      </form>
    </section>
  );
};

export default ProductForm;
