import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, trim: true },
  password: { type: String, select: false },
  isVerified: { type: Boolean, default: false, index: true },
  emailVerificationToken: { type: String, select: false },
  emailVerificationExpires: { type: Date, select: false },
  role: { type: String, enum: ["user", "admin", "delivery"], default: "user", index: true },
  isActive: { type: Boolean, default: true, index: true },
  tokenVersion: { type: Number, default: 0 },
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpire: { type: Date, select: false },
  googleId: { type: String, sparse: true, unique: true },
  avatar: { type: String, default: "" },
}, { timestamps: true });

export default mongoose.model("User", userSchema);
