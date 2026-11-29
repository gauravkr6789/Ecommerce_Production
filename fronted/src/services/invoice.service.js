import axiosInstance from "./Axios.js";

export const downloadInvoice = async (orderId) => {
  const response = await axiosInstance.get(`/invoice/${orderId}`, { responseType: "blob" });
  const blobUrl = window.URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = `invoice-${orderId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
};
