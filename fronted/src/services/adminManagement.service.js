import axiosInstance from "./Axios.js";

export const getAdminCoupons = async () => (await axiosInstance.get("/coupon/get-coupon")).data.coupons || [];
export const createAdminCoupon = async (payload) => (await axiosInstance.post("/coupon/create", payload)).data.coupon;
export const updateAdminCoupon = async ({ id, payload }) => (await axiosInstance.put(`/coupon/update/${id}`, payload)).data.coupon;
export const deleteAdminCoupon = async (id) => (await axiosInstance.delete(`/coupon/delete/${id}`)).data;
export const getAdminPayments = async () => (await axiosInstance.get("/admin/payments")).data.data || [];
export const getAdminRefunds = async () => (await axiosInstance.get("/refund/all-refunds")).data.refunds || [];
export const approveAdminRefund = async (id) => (await axiosInstance.patch(`/refund/approve/${id}`)).data;
export const rejectAdminRefund = async (id) => (await axiosInstance.patch(`/refund/reject/${id}`)).data;
