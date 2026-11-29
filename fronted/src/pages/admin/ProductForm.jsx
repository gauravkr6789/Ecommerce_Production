import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ImagePlus, Save } from "lucide-react";
import { toast } from "react-toastify";
import { getProductById, createProduct, updateProduct } from "../../services/product.service.js";
import { getAllCategories } from "../../services/category.service.js";

const initialForm = { name: "", description: "", price: "", discountPrice: "", category: "", brand: "", stock: "" };
const ProductForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const categoryData = await getAllCategories();
        setCategories(Array.isArray(categoryData) ? categoryData : []);
        if (isEdit) {
          const product = await getProductById(id);
          setForm({ name: product.name || "", description: product.description || "", price: product.price ?? "", discountPrice: product.discountPrice ?? "", category: product.category?._id || product.category || "", brand: product.brand || "", stock: product.stock ?? "" });
          setExistingImages(product.images || []);
        }
      } catch (error) { toast.error(error.response?.data?.message || "Unable to load product form"); }
    };
    load();
  }, [id, isEdit]);

  const onChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const onSubmit = async (e) => {
    e.preventDefault();
    if (!isEdit && images.length === 0) return toast.error("Please select at least one product image");
    if (Number(form.discountPrice) >= Number(form.price) && Number(form.discountPrice) > 0) return toast.error("Discount price must be lower than price");
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    images.forEach((image) => body.append("images", image));
    setLoading(true);
    try {
      if (isEdit) await updateProduct({ id, productData: body });
      else await createProduct(body);
      toast.success(isEdit ? "Product updated successfully" : "Product created successfully");
      navigate("/admin/products");
    } catch (error) { toast.error(error.response?.data?.message || "Product could not be saved"); }
    finally { setLoading(false); }
  };

  const imageUrl = (image) => image?.url?.startsWith("http") ? image.url : `${import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") || ""}${image?.url || ""}`;
  return <section className="mx-auto max-w-4xl space-y-6">
    <button onClick={() => navigate("/admin/products")} className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-indigo-600"><ArrowLeft size={17}/> Back to products</button>
    <div><h1 className="text-2xl font-bold text-gray-900">{isEdit ? "Edit product" : "Add product"}</h1><p className="mt-1 text-sm text-gray-500">Enter product details. Your existing product API will handle saving.</p></div>
    <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="grid gap-5 sm:grid-cols-2">
        {[ ["name","Product name","text"], ["brand","Brand","text"], ["price","Price (₹)","number"], ["discountPrice","Discount price (₹)","number"], ["stock","Stock quantity","number"] ].map(([name,label,type]) => <label key={name} className="space-y-2 text-sm font-medium text-gray-700">{label}<input required={name !== "brand" && name !== "discountPrice"} min={type === "number" ? "0" : undefined} step={type === "number" ? "0.01" : undefined} type={type} name={name} value={form[name]} onChange={onChange} className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-indigo-500" /></label>)}
        <label className="space-y-2 text-sm font-medium text-gray-700">Category<select required name="category" value={form.category} onChange={onChange} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5"><option value="">Select category</option>{categories.map((cat) => <option key={cat._id} value={cat._id}>{cat.name}</option>)}</select></label>
      </div>
      <label className="block space-y-2 text-sm font-medium text-gray-700">Description<textarea required rows={5} name="description" value={form.description} onChange={onChange} className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-indigo-500" /></label>
      <div className="space-y-3"><p className="text-sm font-medium text-gray-700">Product images {isEdit && <span className="font-normal text-gray-400">(select new images to add/replace as supported by backend)</span>}</p>{existingImages.length > 0 && <div className="flex flex-wrap gap-3">{existingImages.map((img, i) => <img key={img.public_id || i} src={imageUrl(img)} alt="Product" className="h-20 w-20 rounded-lg border object-cover" />)}</div>}<label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 p-6 text-sm text-gray-500 hover:border-indigo-400"><ImagePlus size={20}/> Choose images (up to 2)<input type="file" accept="image/*" multiple onChange={(e) => setImages(Array.from(e.target.files || []).slice(0,2))} className="hidden" /></label>{images.length > 0 && <p className="text-xs text-gray-500">{images.map((file) => file.name).join(", ")}</p>}</div>
      <div className="flex justify-end gap-3"><button type="button" onClick={() => navigate("/admin/products")} className="rounded-lg border px-4 py-2.5 text-sm">Cancel</button><button disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"><Save size={17}/>{loading ? "Saving..." : isEdit ? "Update product" : "Create product"}</button></div>
    </form>
  </section>;
};
export default ProductForm;
