import axiosInstance from "./Axios.js";

export const getProductReviews = async (productId) => {
  const response = await axiosInstance.get(`/review/${productId}`);
  return response.data.data || [];
};

export const createProductReview = async (payload) => {
  const response = await axiosInstance.post("/review", payload);
  return response.data.data;
};

export const deleteProductReview = async (reviewId) => {
  const response = await axiosInstance.delete(`/review/${reviewId}`);
  return response.data;
};
