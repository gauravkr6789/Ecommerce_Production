import bcrypt from "bcrypt";
import User from "../../model/UserSchema.model.js";
import OtpModel from "../../model/OtpSchema.model.js";
import { generateOtp } from "./generateOtp.js";
import { sendEmail } from "../../services/email.services.js";

export const sendOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email) return res.status(400).json({ success: false, message: "Email is required" });
    const user = await User.findOne({ email });
    if (!user) return res.status(200).json({ success: true, message: "If the account exists, an OTP will be sent" });
    const { otp, hashedOtp } = await generateOtp();
    await OtpModel.deleteMany({ user: user._id });
    await OtpModel.create({ user: user._id, otp: hashedOtp, expiresAt: new Date(Date.now() + 5 * 60 * 1000) });
    const result = await sendEmail({ to: user.email, subject: "Your OTP Code", html: `<p>Your OTP is: <b>${otp}</b>. It expires in 5 minutes.</p>` });
    if (!result.success) { await OtpModel.deleteMany({ user: user._id }); return res.status(502).json({ success: false, message: "Unable to send OTP email" }); }
    return res.status(200).json({ success: true, message: "OTP sent successfully" });
  } catch (error) {
    console.error("Send OTP error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to send OTP" });
  }
};

export const otpVerification = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const otp = String(req.body.otp || "");
    if (!email || !/^\d{6}$/.test(otp)) return res.status(400).json({ success: false, message: "Valid email and 6-digit OTP are required" });
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    const record = await OtpModel.findOne({ user: user._id }).sort({ createdAt: -1 });
    if (!record) return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    if (record.expiresAt <= new Date()) { await OtpModel.deleteMany({ user: user._id }); return res.status(400).json({ success: false, message: "OTP has expired" }); }
    if (record.attempts >= 5) { await OtpModel.deleteMany({ user: user._id }); return res.status(429).json({ success: false, message: "Maximum OTP attempts reached" }); }
    const valid = await bcrypt.compare(otp, record.otp);
    if (!valid) { record.attempts += 1; await record.save(); return res.status(400).json({ success: false, message: "Invalid OTP", remainingAttempts: Math.max(0, 5 - record.attempts) }); }
    await OtpModel.deleteMany({ user: user._id });
    return res.status(200).json({ success: true, message: "OTP verified successfully" });
  } catch (error) {
    console.error("OTP verification error:", error.message);
    return res.status(500).json({ success: false, message: "OTP verification failed" });
  }
};
