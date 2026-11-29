import User from "../model/UserSchema.model.js";
import { sendEmail } from "./email.services.js";
import { generateInvoiceBuffer } from "../utils/invoice/invoiceGererator.js";

const statusCopy = {
  confirmed: ["Your order is confirmed", "We have received your payment and confirmed your order."],
  assigned: ["Delivery partner assigned", "A delivery partner has been assigned to your order."],
  "picked-up": ["Your order has been picked up", "Your order has been picked up by the delivery partner."],
  "out-for-delivery": ["Your order is out for delivery", "Your order is on its way. Please keep your phone available."],
  delivered: ["Your order has been delivered", "Your order was successfully delivered. Thank you for shopping with us."],
  cancelled: ["Your order was cancelled", "Your order has been cancelled."],
  refunded: ["Your refund has been processed", "Your refund has been processed successfully."],
  "refund-requested": ["Refund request received", "We have received your refund request and it is awaiting review."],
  "payment-failed": ["Payment was not completed", "Your payment attempt failed. You can retry payment from your order page."],
};

export async function sendOrderStatusEmail(order, status, { invoice = false } = {}) {
  try {
    const [subject, message] = statusCopy[status] || [`Order update: ${status}`, `Your order status is now ${status}.`];
    const user = order.user?.email ? order.user : await User.findById(order.user).select("email username");
    if (!user?.email) return { success: false, message: "Customer email not found" };

    const attachments = [];
    if (invoice) {
      const plainOrder = order.toObject ? order.toObject() : order;
      const pdf = await generateInvoiceBuffer({ ...plainOrder, user });
      attachments.push({ filename: `invoice-${order._id}.pdf`, content: pdf, contentType: "application/pdf" });
    }

    const safeName = String(user.username || "Customer").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[char]);
    return await sendEmail({
      to: user.email,
      subject,
      html: `<div style="font-family:Arial,sans-serif"><h2>${subject}</h2><p>Hi ${safeName},</p><p>${message}</p><p><b>Order ID:</b> ${order._id}</p><p><b>Order total:</b> Rs. ${Number(order.totalAmount || 0).toFixed(2)}</p>${invoice ? "<p>Your invoice PDF is attached.</p>" : ""}</div>`,
      attachments,
    });
  } catch (error) {
    console.error("Order notification error:", error.message);
    return { success: false, message: error.message };
  }
}
