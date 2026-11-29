import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "../model/UserSchema.model.js";

const { MONGO_URL, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!MONGO_URL || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Missing MONGO_URL, ADMIN_NAME, ADMIN_EMAIL or ADMIN_PASSWORD in backend/.env");
  process.exit(1);
}
if (ADMIN_PASSWORD.length < 12) {
  console.error("ADMIN_PASSWORD must be at least 12 characters long");
  process.exit(1);
}
try {
  await mongoose.connect(MONGO_URL);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") throw new Error("This email already belongs to a non-admin account. Choose a dedicated admin email; existing accounts are never silently promoted by the seed script.");
    console.log("Admin account already exists; no changes made.");
  } else {
    const password = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await User.create({ username: ADMIN_NAME.trim(), email, password, role: "admin", isVerified: true, isActive: true });
    console.log(`Initial admin created: ${email}`);
  }
} catch (error) {
  console.error("Admin seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
