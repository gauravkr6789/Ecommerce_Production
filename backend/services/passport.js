import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import User from "../model/UserSchema.model.js";
import generateToken from "../utils/Token/token.js";

export const googleOAuthEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.BASE_URL);

if (googleOAuthEnabled) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: `${process.env.BASE_URL.replace(/\/+$/, "")}/api/auth/google/callback`,
  }, async (_accessToken, _refreshToken, profile, done) => {
    try {
      const emailRecord = profile.emails?.find((item) => item.verified === true) || profile.emails?.[0];
      const email = emailRecord?.value?.trim().toLowerCase();
      if (!email || emailRecord?.verified === false) return done(new Error("Google account must provide a verified email address"));
      const avatar = profile.photos?.[0]?.value || "";
      let user = await User.findOne({ $or: [{ email }, { googleId: profile.id }] });
      const displayName = String(profile.displayName || email.split("@")[0]).trim().slice(0, 60);
      if (!user) {
        user = await User.create({ username: displayName, email, googleId: profile.id, avatar, role: "user", isVerified: true, isActive: true });
      } else {
        user.googleId = profile.id;
        user.isVerified = true;
        user.avatar = avatar;
        if (displayName) user.username = displayName;
        await user.save();
      }
      if (!user.isActive) return done(new Error("This account is disabled"));
      return done(null, { user, token: generateToken(user) });
    } catch (error) {
      console.error("Google OAuth error:", error.message);
      return done(error);
    }
  }));
} else {
  console.info("Google OAuth disabled: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and BASE_URL are required");
}

export default passport;
