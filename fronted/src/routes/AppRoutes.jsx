import { Routes, Route } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import AdminLayout from "../layouts/AdminLayout.jsx";

import Home from "../pages/Home.jsx";
import Categories from "../pages/Categories.jsx";
import Profile from "../pages/Profile.jsx";
import AccountDashboard from "../pages/AccountDashboard.jsx";
import Products from "../pages/Products.jsx";
import ProductDetail from "../pages/ProductDetails.jsx";
import Wishlist from "../pages/Wishlist.jsx";
import Cart from "../pages/Cart.jsx";
import Checkout from "../pages/Checkout.jsx";
import PaymentSuccess from "../pages/PaymentSuccess.jsx";
import PaymentFailed from "../pages/PaymentFailed.jsx";
import OrdersPage from "../pages/Orders.jsx";
import OrderDetails from "../pages/OrderDetails.jsx";
import NotFound from "../pages/NotFound.jsx";
import Login from "../pages/auth/Login.jsx";
import Register from "../pages/auth/Register.jsx";
import VerifyEmail from "../pages/auth/VerifyEmail.jsx";
import ForgotPassword from "../pages/auth/ForgotPassword.jsx";
import ResetPassword from "../pages/auth/ResetPassword.jsx";
import GoogleCallback from "../pages/auth/GoogleCallback.jsx";
import AdminDashboard from "../pages/admin/Dashboard.jsx";
import AdminProducts from "../pages/admin/Products.jsx";
import AdminOrders from "../pages/admin/Orders.jsx";
import Customers from "../pages/admin/Customers.jsx";
import ProductForm from "../pages/admin/ProductForm.jsx";
import Coupons from "../pages/admin/Coupons.jsx";
import Payments from "../pages/admin/payment.jsx";
import Refunds from "../pages/admin/refund.jsx";
import Analytics from "../pages/admin/analytical.jsx";
import Settings from "../pages/admin/Setting.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";
import AdminRoute from "./AdminRoute.jsx";
import DeliveryRoute from "./DeliveryRoutes.jsx";
import DeliveryLayout from "../layouts/DeliveryLayout.jsx";
import DeliveryDashboard from "../pages/delivery/DeliveryDashboard.jsx";
import AssignedOrders from "../pages/delivery/AssignedOrders.jsx";
import CompletedOrders from "../pages/delivery/CompletedOrders.jsx";
import DeliveryOrderDetails from "../pages/delivery/DeliveryOrderDetails.jsx";
import DeliverySettings from "../pages/delivery/DeliverySettings.jsx";
import DeliveryManagement from "../pages/admin/delivery.jsx";
import AdminCategories from "../pages/admin/Categories.jsx";

const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/verify-email" element={<VerifyEmail />} />
    <Route path="/forgot-password" element={<ForgotPassword />} />
    <Route path="/reset-password/:token" element={<ResetPassword />} />
    <Route path="/auth/google/callback" element={<GoogleCallback />} />

    <Route element={<MainLayout />}>
      <Route path="/" element={<Home />} />
      <Route path="/products" element={<Products />} />
      <Route path="/categories" element={<Categories />} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/account" element={<ProtectedRoute><AccountDashboard /></ProtectedRoute>} />
      <Route path="/product/:id" element={<ProductDetail />} />
      <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
      <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
      <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
      <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
      <Route path="/orders/:id" element={<ProtectedRoute><OrderDetails /></ProtectedRoute>} />
      <Route path="/payment-success/:orderId" element={<ProtectedRoute><PaymentSuccess /></ProtectedRoute>} />
      <Route path="/payment-failed/:orderId" element={<ProtectedRoute><PaymentFailed /></ProtectedRoute>} />
    </Route>

    <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
      <Route index element={<AdminDashboard />} />
      <Route path="products" element={<AdminProducts />} />
      <Route path="categories" element={<AdminCategories />} />
      <Route path="products/create" element={<ProductForm />} />
      <Route path="products/edit/:id" element={<ProductForm />} />
      <Route path="orders" element={<AdminOrders />} />
      <Route path="customers" element={<Customers />} />
      <Route path="coupons" element={<Coupons />} />
      <Route path="payments" element={<Payments />} />
      <Route path="refunds" element={<Refunds />} />
      <Route path="delivery" element={<DeliveryManagement />} />
      <Route path="analytics" element={<Analytics />} />
      <Route path="settings" element={<Settings />} />
    </Route>

    <Route path="/delivery" element={<DeliveryRoute><DeliveryLayout /></DeliveryRoute>}>
      <Route index element={<DeliveryDashboard />} />
      <Route path="assigned" element={<AssignedOrders />} />
      <Route path="completed" element={<CompletedOrders />} />
      <Route path="orders/:id" element={<DeliveryOrderDetails />} />
      <Route path="settings" element={<DeliverySettings />} />
    </Route>

    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default AppRoutes;
