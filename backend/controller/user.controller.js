import User from "../model/UserSchema.model.js";
import bcrypt from "bcrypt";
import generateToken from "../utils/Token/token.js";
import crypto from "crypto";
import { sendEmail } from "../services/email.services.js";

export const registerUser = async (req, res) => {
  try {
    const { username, email, phone, password, confirmPassword } = req.body;
    if (!username?.trim() || !email?.trim() || !phone?.trim() || !password || !confirmPassword) {
      return res.status(400).json({ success: false, message: "Username, email, phone, password and confirm password are required" });
    }
    if (username.trim().length < 2 || username.trim().length > 60) {
      return res.status(400).json({ success: false, message: "Username must be between 2 and 60 characters" });
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      return res.status(400).json({ success: false, message: "Phone number must contain exactly 10 digits" });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match" });
    }
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,128}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({ success: false, message: "Password must contain 8-128 characters, uppercase, lowercase, number and special character" });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address" });
    }
    const existingUser = await User.findOne({ email: normalizedEmail }).select("+password");
    if (existingUser) {
      if (!existingUser.isVerified && existingUser.password) {
        return res.status(409).json({ success: false, code: "EMAIL_ALREADY_REGISTERED_UNVERIFIED", message: "This email is already registered but not verified. Please request a new verification email." });
      }
      return res.status(409).json({ success: false, message: "An account with this email already exists" });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const hashedVerificationToken = crypto.createHash("sha256").update(verificationToken).digest("hex");
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      username: username.trim(), email: normalizedEmail, phone: phone.trim(),
      password: hashedPassword, role: "user", isVerified: false,
      emailVerificationToken: hashedVerificationToken,
      emailVerificationExpires: new Date(Date.now() + 15 * 60 * 1000),
    });

    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
    const verificationUrl = `${frontendUrl}/verify-email?token=${verificationToken}`;
    const emailResult = await sendEmail({
      to: user.email,
      subject: "Verify your email address",
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto"><h2>Verify your email</h2><p>Hello ${user.username.replace(/[&<>"']/g, "")},</p><p>Click below to verify your email address. This link expires in 15 minutes.</p><p><a href="${verificationUrl}" style="display:inline-block;padding:12px 20px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:8px">Verify Email</a></p><p>If you did not create this account, you can ignore this email.</p></div>`,
    });
    if (!emailResult.success) {
      await User.findByIdAndDelete(user._id);
      return res.status(502).json({ success: false, message: "Could not send verification email. Please check email service configuration and try again." });
    }
    return res.status(201).json({ success: true, message: "Registration successful. Please verify your email before logging in." });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ success: false, message: "An account with this email already exists" });
    console.error("Register user error:", error.message);
    return res.status(500).json({ success: false, message: "Registration failed due to a server error" });
  }
};

export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token || typeof token !== "string") return res.status(400).json({ success: false, message: "Verification token is missing" });
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({ emailVerificationToken: hashedToken, emailVerificationExpires: { $gt: new Date() } }).select("+emailVerificationToken +emailVerificationExpires");
    if (!user) return res.status(400).json({ success: false, message: "Verification link is invalid or expired. Request a new one." });
    user.isVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();
    return res.status(200).json({ success: true, message: "Email verified successfully. You can now log in." });
  } catch (error) {
    console.error("Verify email error:", error);
    return res.status(500).json({ success: false, message: "Email verification failed" });
  }
};

export const resendVerificationEmail = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email) return res.status(400).json({ success: false, message: "Email is required" });
    const user = await User.findOne({ email }).select("+emailVerificationToken +emailVerificationExpires");
    if (!user || user.isVerified) return res.status(200).json({ success: true, message: "If the account needs verification, a new email will be sent." });
    const verificationToken = crypto.randomBytes(32).toString("hex");
    user.emailVerificationToken = crypto.createHash("sha256").update(verificationToken).digest("hex");
    user.emailVerificationExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();
    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
    const verificationUrl = `${frontendUrl}/verify-email?token=${verificationToken}`;
    const result = await sendEmail({ to: user.email, subject: "Verify your email address", html: `<p>Click <a href="${verificationUrl}">here to verify your email</a>. This link expires in 15 minutes.</p>` });
    if (!result.success) {
      user.emailVerificationToken = undefined;
      user.emailVerificationExpires = undefined;
      await user.save();
      return res.status(502).json({ success: false, message: "Unable to send verification email" });
    }
    return res.status(200).json({ success: true, message: "A new verification email has been sent" });
  } catch (error) {
    console.error("Resend verification error:", error);
    return res.status(500).json({ success: false, message: "Could not resend verification email" });
  }
};

export const loginUser = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const { password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: "Email and password are required" });
    const user = await User.findOne({ email }).select("+password");
    if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }
    if (!user.isVerified) return res.status(403).json({ success: false, code: "EMAIL_NOT_VERIFIED", message: "Please verify your email before logging in." });
    if (!user.isActive) return res.status(403).json({ success: false, message: "Your account is disabled. Contact support." });
    const token = generateToken(user);
    return res.status(200).json({ success: true, statusCode: 200, message: "Login successful", data: { token, user: { _id: user._id, id: user._id, username: user.username, email: user.email, phone: user.phone, role: user.role, avatar: user.avatar, isVerified: user.isVerified, isActive: user.isActive } }, error: null });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: "Login failed due to a server error" });
  }
};

export const logoutUser = async (req, res) => {
  try {
    await User.updateOne({ _id: req.user._id, tokenVersion: req.user.tokenVersion || 0 }, { $inc: { tokenVersion: 1 } });
  } catch (error) {
    console.error("Logout token invalidation failed:", error.message);
    return res.status(500).json({ success: false, message: "Unable to securely end this session" });
  }
  return res.status(200).json({
    success: true,
    statusCode: 200,
    message: "Logout successful",
    data: null,
    error: null,
  });
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        statusCode: 400,
        message: "Email is required",
        data: null,
        error: "Missing email",
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+resetPasswordToken +resetPasswordExpire");

    // Security: Don't reveal if email exists
    if (!user) {
      return res.status(200).json({
        success: true,
        statusCode: 200,
        message: "If this email exists, a reset link has been sent",
        data: null,
        error: null,
      });
    }

    // Generate token
    const resetToken = crypto.randomBytes(32).toString("hex");

    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 min

    await user.save({ validateBeforeSave: false });

    // 🔗 Direct link to frontend reset page
    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
    const resetUrl = `${frontendUrl}/reset-password/${resetToken}`;

    const html = `
      <h3>Password Reset Request</h3>
      <p>Click the link below to reset your password:</p>
      <a href="${resetUrl}" target="_blank">Reset Password</a>
      <p>This link will expire in 10 minutes.</p>
    `;

    const emailResponse = await sendEmail({
      to: user.email,
      subject: "Password Reset",
      html,
    });

    if (!emailResponse.success) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });

      console.error("Password reset email could not be delivered");
      return res.status(200).json({
        success: true, statusCode: 200,
        message: "If this email exists, a reset link has been sent",
        data: null, error: null,
      });
    }

    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Reset link sent to your email. Click it to reset password.",
      data: null,
      error: null,
    });
  } catch (error) {
    console.error("Forgot password error:", error.message);
    return res.status(200).json({ success: true, statusCode: 200, message: "If this email exists, a reset link has been sent", data: null, error: null });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    const { token } = req.params;

    if (!password) {
      return res.status(400).json({ success: false, message: "Password is required" });
    }
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,128}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({ success: false, message: "Password must contain 8-128 characters, uppercase, lowercase, number and special character" });
    }

    // Hash token to match DB
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    }).select("+resetPasswordToken +resetPasswordExpire");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    user.password = hashedPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();

    // Notify the account owner after a successful password change.
    const safeUsername = String(user.username || "Customer").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[char]);
    const confirmationEmail = await sendEmail({
      to: user.email,
      subject: "Your password was changed",
      html: `<div style="font-family:Arial,sans-serif"><h2>Password changed successfully</h2><p>Hello ${safeUsername},</p><p>Your account password was changed successfully. If you did not make this change, please contact support immediately.</p></div>`,
      text: "Your account password was changed successfully. If you did not make this change, please contact support immediately.",
    });
    if (!confirmationEmail.success) console.error("Password change notification failed:", confirmationEmail.message);

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error while resetting password",
      error: error.message,
    });
  }
};

export const getAllUser = async (req, res) => {
  try {
    const fetchUser = await User.find().select("-password -resetPasswordToken -resetPasswordExpire -emailVerificationToken -emailVerificationExpires");
    const totalUsers = await User.countDocuments();

    if (!fetchUser) {
      return res.status(404).json({
        status: 404,
        message: "user not found",
        success: false,
      });
    }

    return res.status(200).json({
      status: 200,
      message: "fetching all users.....",
      success: true,
      data: fetchUser,
      totalUserCount: totalUsers,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error while fetching all users",
      error: error.message,
    });
  }
};


export const updateMyProfile = async (req, res) => {
  try {
    const username = typeof req.body.username === "string" ? req.body.username.trim() : undefined;
    const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : undefined;
    if (username !== undefined && (username.length < 2 || username.length > 60)) {
      return res.status(400).json({ success: false, message: "Name must be between 2 and 60 characters" });
    }
    if (phone !== undefined && phone && !/^\+?[0-9\s-]{8,15}$/.test(phone)) {
      return res.status(400).json({ success: false, message: "Enter a valid phone number" });
    }
    const updates = {};
    if (username !== undefined) updates.username = username;
    if (phone !== undefined) updates.phone = phone;
    if (!Object.keys(updates).length) return res.status(400).json({ success: false, message: "No profile changes supplied" });
    const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true, runValidators: true })
      .select("username email phone role avatar isVerified isActive createdAt");
    return res.status(200).json({ success: true, message: "Profile updated successfully", data: { user } });
  } catch (error) {
    console.error("Update profile error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to update profile" });
  }
};
