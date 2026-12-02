import "dotenv/config";
import express from "express";
import path from "path";
import cors from "cors";
import session from "express-session";
import http from "http";
import { fileURLToPath } from "url";
import connectDb from "./Database/dbConfig.js";
import passport from "./services/passport.js";
import initializeSocket from "./socket/socket.js";
import { releaseExpiredOrderReservations } from "./utils/inventory/orderInventory.js";


import authRouter from "./router/userrouter.js";
import productRouter from "./router/productRouter.js";
import cartRouter from "./router/cartRouter.js";
import orderRouter from "./router/orderRouter.js";
import paymentRouter from "./router/paymentRouter.js";
import categoryRouter from "./router/categoryRouter.js";
import webhookRouter from "./router/webhookRouter.js";
import couponRouter from "./router/couponRouter.js";
import Adminrouter from "./router/adminRouter.js";
import Reviewrouter from "./router/reviewRouter.js";
import wishlistrouter from "./router/wishlist.router.js";
import Addressrouter from "./router/address.router.js";
import invoiceRouter from "./router/invoice.router.js";
import deliveryRouter from "./router/delivery.router.js";
import refundRouter from "./router/refund.router.js";
import { verifyEmailConnection } from "./services/email.services.js"



const app = express();
const server = http.createServer(app);
const io = initializeSocket(server);
app.set("io", io);
app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY === "true" ? 1 : false);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendOrigin = process.env.FRONTEND_URL?.replace(/\/+$/, "");
const allowedOrigins = new Set(["http://localhost:5173", "http://127.0.0.1:5173", frontendOrigin].filter(Boolean));

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS"));
  },
  credentials: true,
}));

// Razorpay requires the exact raw request body for webhook signature verification.
app.use("/api/webhook", webhookRouter);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.use(session({
  secret: process.env.SESSION_SECRET || process.env.JWT_SECRET_KEY || "session-secret-not-used-until-configured",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 24 * 60 * 60 * 1000 },
}));

verifyEmailConnection();
app.use(passport.initialize());
app.use(passport.session());
app.use("/uploads", express.static(path.join(__dirname, "public", "uploads"), { maxAge: process.env.NODE_ENV === "production" ? "1d" : 0, index: false }));

app.get("/api/health", (_req, res) => res.status(200).json({ success: true, status: "ok", timestamp: new Date().toISOString() }));
app.use("/api/auth", authRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/products", productRouter);
app.use("/api/carts", cartRouter);
app.use("/api/orders", orderRouter);
app.use("/api/payment", paymentRouter);
app.use("/api/coupon", couponRouter);
app.use("/api/admin", Adminrouter);
app.use("/api/review", Reviewrouter);
app.use("/api/wishlist", wishlistrouter);
app.use("/api/address", Addressrouter);
app.use("/api/invoice", invoiceRouter);
app.use("/api/delivery", deliveryRouter);
app.use("/api/refund", refundRouter);


app.use((_req, res) => res.status(404).json({ success: false, message: "API endpoint not found" }));
app.use((error, _req, res, _next) => {

  if (error.message === "Origin is not allowed by CORS") return res.status(403).json({ success: false, message: "Origin is not allowed" });
  if (error.code === "LIMIT_FILE_SIZE") return res.status(413).json({ success: false, message: "Uploaded image exceeds the 5 MB limit" });
  if (error.code?.startsWith("LIMIT_")) return res.status(400).json({ success: false, message: "Invalid file upload" });
  if (error.message?.startsWith("Only JPG")) return res.status(400).json({ success: false, message: error.message });
  const status = error.status === 413 ? 413 : 500;
  return res.status(status).json({ success: false, message: status === 413 ? "Request payload is too large" : "Internal server error" });
});

console.log('cloud-name:', process.env.CLOUDINARY_CLOUD_NAME)
console.log('api-key:', process.env.CLOUDINARY_API_KEY)
console.log('cloud-apisecret:', process.env.CLOUDINARY_API_SECRET)


const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET_KEY || process.env.JWT_SECRET_KEY.length < 32) throw new Error("JWT_SECRET_KEY must be configured with at least 32 characters");
    if (!process.env.MONGO_URL) throw new Error("MONGO_URL is not configured");
    await connectDb();
    const reservationCleanup = setInterval(() => {
      releaseExpiredOrderReservations().catch((error) => console.error("Inventory reservation cleanup failed:", error.message));
    }, 60 * 1000);
    reservationCleanup.unref();
    const PORT = Number(process.env.PORT || 3500);
    server.listen(PORT, () => console.log(`API server listening on port ${PORT}`));
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exitCode = 1;
  }
};

startServer();
