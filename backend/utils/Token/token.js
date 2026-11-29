import jwt from "jsonwebtoken";

const generateToken = (user) => {
  const secret = process.env.JWT_SECRET_KEY;
  if (!secret) throw new Error("JWT_SECRET_KEY is not configured");
  return jwt.sign(
    { id: user._id, email: user.email, tokenVersion: user.tokenVersion || 0 },
    secret,
    { expiresIn: "1d", issuer: "ecommerce-api", audience: "ecommerce-client" },
  );
};

export default generateToken;
