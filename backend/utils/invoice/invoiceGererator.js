import PDFDocument from "pdfkit";
import Order from "../../model/orderschema.model.js";

export const generateInvoiceBuffer = (order) =>
  new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 48, size: "A4" });
      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const customer = order.user || {};
      const address = order.shippingAddress || {};
      const invoiceNo = `INV-${String(order._id).slice(-10).toUpperCase()}`;
      doc.fontSize(22).fillColor("#111827").text("INVOICE", { align: "right" });
      doc.moveDown();
      doc.fontSize(10).fillColor("#4B5563")
        .text("E-commerce Store")
        .text("Payment receipt / standard commercial invoice");
      doc.moveDown();
      doc.fontSize(11).fillColor("#111827")
        .text(`Invoice No: ${invoiceNo}`)
        .text(`Order ID: ${order._id}`)
        .text(`Invoice Date: ${new Date(order.paidAt || order.createdAt || Date.now()).toLocaleDateString("en-IN")}`)
        .text(`Payment Status: ${order.paymentStatus || "pending"}`);
      doc.moveDown();
      doc.fontSize(13).text("Bill To");
      doc.fontSize(10).text(customer.username || address.fullName || "Customer")
        .text(customer.email || "")
        .text(address.phone || "")
        .text([address.address, address.city, address.state, address.pincode].filter(Boolean).join(", "));
      doc.moveDown();
      doc.fontSize(12).text("Order Items");
      doc.moveDown(0.5);
      order.items.forEach((item, index) => {
        const name = item.name || item.product?.name || "Product";
        doc.fontSize(10).fillColor("#111827")
          .text(`${index + 1}. ${name}    Qty: ${item.quantity}    Unit: Rs. ${Number(item.price || 0).toFixed(2)}    Total: Rs. ${Number(item.subtotal ?? item.price * item.quantity ?? 0).toFixed(2)}`);
      });
      doc.moveDown();
      doc.fontSize(10).text(`Subtotal: Rs. ${Number(order.subtotal || 0).toFixed(2)}`);
      doc.text(`Discount: Rs. ${Number(order.discount || 0).toFixed(2)}`);
      doc.fontSize(13).fillColor("#111827").text(`Grand Total: Rs. ${Number(order.totalAmount || 0).toFixed(2)}`);
      doc.moveDown(2);
      doc.fontSize(9).fillColor("#6B7280")
        .text("This is a system-generated payment invoice. It is not a GST tax invoice.", { align: "center" })
        .text("Thank you for shopping with us!", { align: "center" });
      doc.end();
    } catch (error) { reject(error); }
  });

export const downloadInvoice = async (req, res) => {
  try {
    if (!/^[a-fA-F0-9]{24}$/.test(String(req.params.id))) return res.status(400).json({ success: false, message: "Invalid order ID" });
    const order = await Order.findById(req.params.id).populate("user", "username email");
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    const isAdmin = req.user?.role === "admin";
    if (!isAdmin && order.user?._id?.toString() !== req.user?._id?.toString()) {
      return res.status(403).json({ success: false, message: "You cannot access this invoice" });
    }
    if (!["paid", "refunded"].includes(order.paymentStatus)) {
      return res.status(400).json({ success: false, message: "Invoice is available after successful payment" });
    }
    const pdf = await generateInvoiceBuffer(order);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Length", pdf.length);
    res.setHeader("Content-Disposition", `attachment; filename="invoice-${order._id}.pdf"`);
    return res.send(pdf);
  } catch (error) {
    console.error("Invoice generation error:", error);
    return res.status(500).json({ success: false, message: "Unable to generate invoice" });
  }
};
