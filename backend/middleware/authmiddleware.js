import jwt from "jsonwebtoken";
import User from "../model/UserSchema.model.js";

const isAuthenticated = async (req, res, next) => {
  try {
    const secret = process.env.JWT_SECRET_KEY;
    if (!secret) return res.status(500).json({ success: false, message: "Authentication is not configured" });

    const authHeader = req.headers.authorization || "";
    const [scheme, token] = authHeader.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ success: false, statusCode: 401, message: "Authentication token is required" });
    }

    let decoded;
    try { decoded = jwt.verify(token, secret, { issuer: "ecommerce-api", audience: "ecommerce-client" }); }
    catch { return res.status(401).json({ success: false, statusCode: 401, message: "Invalid or expired token" }); }

    const user = await User.findById(decoded.id).select("-password -resetPasswordToken -resetPasswordExpire -emailVerificationToken -emailVerificationExpires");
    if (!user) return res.status(401).json({ success: false, statusCode: 401, message: "Account no longer exists" });
    if ((decoded.tokenVersion || 0) !== (user.tokenVersion || 0)) return res.status(401).json({ success: false, statusCode: 401, message: "Session expired. Please sign in again." });
    if (!user.isActive) return res.status(403).json({ success: false, statusCode: 403, message: "Your account is disabled" });
    if (!user.isVerified) return res.status(403).json({ success: false, statusCode: 403, message: "Please verify your email before accessing this resource" });

    req.user = user;
    return next();
  } catch (error) {
    console.error("Authentication middleware error:", error.message);
    return res.status(500).json({ success: false, statusCode: 500, message: "Unable to authenticate request" });
  }
};

export default isAuthenticated;
