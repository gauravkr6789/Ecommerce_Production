import axiosInstance from "./Axios.js";

export const getUserOrders = async (params = {}) => {
  const res = await axiosInstance.get("/orders/get-order", {
    params,
  });

  return res.data;
};

export const getOrderById = async (id) => {
  const res = await axiosInstance.get(`/orders/get-order/${id}`);

  return res.data;
};

export const requestOrderRefund = async ({ orderId, amount, reason }) => {
  const res = await axiosInstance.post(`/refund/request/${orderId}`, { amount, reason });
  return res.data;
};

export const getMyRefunds = async () => {
  const res = await axiosInstance.get("/refund/my-refunds");
  return res.data.refunds || [];
};

export const cancelUserOrder = async (id) => {
  const res = await axiosInstance.patch(`/orders/cancel/${id}`);
  return res.data;
};

export const getOrderTracking = async (id) => {
  const res = await axiosInstance.get(`/orders/tracking/${id}`);
  return res.data.tracking;
};
