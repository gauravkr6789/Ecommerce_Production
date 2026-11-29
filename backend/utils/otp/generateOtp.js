import bcrypt from "bcrypt";
import { randomInt } from "crypto";

export const generateOtp = async (digits = 6) => {
  const length = Math.min(Math.max(Number(digits) || 6, 4), 8);
  const otp = Array.from({ length }, () => randomInt(0, 10)).join("");
  const hashedOtp = await bcrypt.hash(otp, 10);
  return { otp, hashedOtp };
};
