import jwt from "jsonwebtoken";
import User from "../model/UserSchema.model.js";

const socketAuth = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("no token provided"));
    }

    const decode = jwt.verify(token, process.env.JWT_SECRET_KEY, { issuer: "ecommerce-api", audience: "ecommerce-client" });

    const user = await User.findById(decode.id).select("-password");

    if (!user) {
      return next(new Error("user not found"));
    }
    if ((decode.tokenVersion || 0) !== (user.tokenVersion || 0)) return next(new Error("Session expired"));
    if (!user.isVerified) return next(new Error("Email verification required"));

    if (!user.isActive) {
      return next(new Error("Account is inactive"));
    }

    socket.data.user = user;
    next();
  } catch (err) {
    next(new Error("Invalid or expired token"));
  }
};

export default socketAuth;
