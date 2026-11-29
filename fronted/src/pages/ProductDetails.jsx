import { useParams, useNavigate } from "react-router-dom";
import { Heart, ShoppingCart, Star, Truck } from "lucide-react";
import { useProduct } from "../hooks/product/useProduct.js";
import { useAddcart } from "../hooks/cart/useCart.js";
import { useAuth } from "../hooks/auth/useAuth.js";
import useWishlist from "../hooks/wishlist/useWishlist.js";
import ProductImageGallery from "../components/ProductImageGallery.jsx";
import ProductReview from "../components/product/ProductReview.jsx";
import { toast } from "react-toastify";

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: product, isLoading, isError, error } = useProduct(id);
  const { mutate: addCart, isPending: isAddingToCart } = useAddcart();
  const { addWishlist, isAdding } = useWishlist();
  const handleBuyNow = () => { if (!user) return navigate("/login"); navigate("/checkout", { state: { buyNow: { productId: product._id, product, quantity: 1 } } }); };
  const handleAddToCart = () => { if (!user) return navigate("/login"); addCart({ productId: product._id, quantity: 1 }); };
  const handleWishlist = () => { if (!user) return navigate("/login"); addWishlist(product._id, { onSuccess: () => toast.success("Added to wishlist") }); };
  if (isLoading) return <div className="grid min-h-[60vh] place-items-center text-slate-500">Loading product...</div>;
  if (isError || !product) return <div className="mx-auto max-w-4xl p-10 text-center text-red-500">{error?.response?.data?.message || "Product not found"}</div>;
  const salePrice = product.discountPrice > 0 ? product.discountPrice : product.price;
  return <main className="min-h-screen bg-slate-50 px-4 py-8 dark:bg-slate-950"><div className="mx-auto max-w-6xl"><div className="grid gap-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-2 md:p-8"><ProductImageGallery images={product.images} productName={product.name}/><div className="flex flex-col"><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">{product.category?.name || "Featured product"}</p><h1 className="mt-3 text-3xl font-bold leading-tight text-slate-900 dark:text-white">{product.name}</h1><div className="mt-3 flex items-center gap-2"><Star size={17} fill="currentColor" className="text-amber-400"/><span className="text-sm font-semibold">{Number(product.ratings||0).toFixed(1)}</span><span className="text-xs text-slate-400">({product.reviewsCount||0} reviews)</span></div><p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">{product.description}</p><div className="mt-6 flex items-end gap-3">{product.discountPrice>0&&<span className="text-lg text-slate-400 line-through">₹{Number(product.price).toLocaleString("en-IN")}</span>}<span className="text-3xl font-extrabold text-slate-900 dark:text-white">₹{Number(salePrice).toLocaleString("en-IN")}</span>{product.discountPrice>0&&<span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">{Math.round((1-salePrice/product.price)*100)}% OFF</span>}</div><div className="mt-5 flex flex-wrap gap-3 text-xs"><span className={`rounded-full px-3 py-1.5 font-semibold ${product.stock>0?"bg-emerald-50 text-emerald-700":"bg-red-50 text-red-700"}`}>{product.stock>0?`${product.stock} in stock`:"Out of stock"}</span>{product.brand&&<span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">Brand: {product.brand}</span>}</div><div className="mt-auto pt-8"><div className="flex flex-wrap gap-3"><button onClick={handleAddToCart} disabled={isAddingToCart||product.stock<=0} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"><ShoppingCart size={18}/>{isAddingToCart?"Adding...":"Add to cart"}</button><button onClick={handleBuyNow} disabled={product.stock<=0} className="flex-1 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-slate-900">Buy now</button><button onClick={handleWishlist} disabled={isAdding} aria-label="Add to wishlist" className="rounded-xl border border-slate-200 px-4 text-slate-600 transition hover:border-rose-200 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300"><Heart size={20}/></button></div><div className="mt-4 flex items-center gap-2 text-xs text-slate-500"><Truck size={16}/> Secure checkout and order tracking</div></div></div></div><ProductReview productId={product._id}/></div></main>;
};

export default ProductDetail;
