import express from "express";
import passport, { googleOAuthEnabled } from "../services/passport.js";
import {
  registerUser,
  loginUser,
  verifyEmail,
  resendVerificationEmail,
  logoutUser,
  forgotPassword,
  resetPassword,
  getAllUser,
  updateMyProfile
} from "../controller/user.controller.js";
import isAuthenticated from "../middleware/authmiddleware.js";
import isAdmin from "../middleware/adminMiddleware.js";
import { rateLimit } from "../middleware/rateLimit.middleware.js";
import { sendOtp, otpVerification } from "../utils/otp/otp.js";

const authRouter = express.Router();

// Auth routes
authRouter.post("/register", rateLimit({ name: "register", max: 5 }), registerUser);
authRouter.post("/login", rateLimit({ name: "login", max: 10 }), loginUser);
authRouter.post("/verify-email", rateLimit({ name: "verify-email", max: 10 }), verifyEmail);
authRouter.post("/resend-verification", rateLimit({ name: "resend-verification", max: 5 }), resendVerificationEmail);
authRouter.post("/send-otp", rateLimit({ name: "send-otp", max: 3 }), sendOtp);
authRouter.post("/verify-otp", rateLimit({ name: "verify-otp", max: 10 }), otpVerification);
authRouter.post("/logout", isAuthenticated, logoutUser);

// Password reset
authRouter.post("/forgot-password", rateLimit({ name: "forgot-password", max: 5 }), forgotPassword);
authRouter.post("/reset-password/:token", rateLimit({ name: "reset-password", max: 10 }), resetPassword);

// frtchind all users 

authRouter.get("/get-users",isAuthenticated,isAdmin,getAllUser)
// Protected route
authRouter.patch("/profile", isAuthenticated, updateMyProfile);
authRouter.get("/me", isAuthenticated, (req, res) => {
  res.json({
    success: true,
    message: "User fetched",
    data: {
      user: req.user,
    },
  });
});

// Google OAuth is optional; do not break backend startup when credentials are absent.
if (googleOAuthEnabled) {
  authRouter.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));
  authRouter.get("/google/callback", passport.authenticate("google", { session: false, failureRedirect: `${process.env.FRONTEND_URL || "http://localhost:5173"}/login` }), (req, res) => {
    const { token } = req.user;
    // A URL fragment is not sent in HTTP requests or Referer headers.
    res.redirect(`${process.env.FRONTEND_URL || "http://localhost:5173"}/auth/google/callback#token=${encodeURIComponent(token)}`);
  });
} else {
  authRouter.get("/google", (_req, res) => res.status(503).json({ success: false, message: "Google login is not configured" }));
  authRouter.get("/google/callback", (_req, res) => res.status(503).json({ success: false, message: "Google login is not configured" }));
}

export default authRouter;
