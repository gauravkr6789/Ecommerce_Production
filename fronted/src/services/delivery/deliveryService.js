import axiosInstance from "../Axios.js";

export const getAssignedDeliveryOrders = async () => {
  const { data } = await axiosInstance.get("/delivery/assigned-orders");
  return data.orders || [];
};
export const getCompletedDeliveryOrders = async () => {
  const { data } = await axiosInstance.get("/delivery/history");
  return data.orders || [];
};
export const updateDeliveryAction = async ({ orderId, action }) => {
  const { data } = await axiosInstance.patch(`/delivery/${action}/${orderId}`);
  return data;
};
export const sendDeliveryOtp = async (orderId) => {
  const { data } = await axiosInstance.post(`/delivery/send-otp/${orderId}`);
  return data;
};
export const verifyDeliveryOtp = async ({ orderId, otp }) => {
  const { data } = await axiosInstance.post(`/delivery/verify-otp/${orderId}`, { otp });
  return data;
};
export const getDeliveryPartners = async () => {
  const { data } = await axiosInstance.get("/admin/delivery-partners");
  return data.partners || [];
};
export const assignDeliveryPartner = async ({ orderId, deliveryPartnerId }) => {
  const { data } = await axiosInstance.post("/delivery/assign", { orderId, deliveryPartnerId });
  return data;
};
