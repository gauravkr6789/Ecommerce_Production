import axiosInstance from "./Axios.js";

export const getAdminDashboardStats = async () => (await axiosInstance.get("/admin/dashboard-stats")).data.data;
export const getAdminProducts = async () => (await axiosInstance.get("/admin/products")).data.data;
export const getAdminOrders = async () => (await axiosInstance.get("/admin/orders")).data.data;
export const updateAdminOrderStatus = async ({ id, orderStatus }) => (await axiosInstance.put(`/admin/orders/${id}/status`, { orderStatus })).data.data;
export const getAdminUsers = async () => (await axiosInstance.get("/admin/users")).data.data;
export const updateAdminUserRole = async ({ id, role }) => (await axiosInstance.put(`/admin/users/${id}/role`, { role })).data.data;
export const getAdminMonthlySales = async () => (await axiosInstance.get("/admin/monthly-sales")).data.data;
export const getAdminTopProducts = async () => (await axiosInstance.get("/admin/top-products")).data.data;
export const getAdminDeliveryPartners = async () => (await axiosInstance.get("/admin/delivery-partners")).data.partners || [];
