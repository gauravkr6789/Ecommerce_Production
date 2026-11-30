

import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

// 1. SMTP Configuration
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT || 587),
  secure: String(process.env.EMAIL_SECURE).toLowerCase() === "true",

  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },

  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 20000,
});

// 2. Verify SMTP Connection
export async function verifyEmailConnection() {
  try {
    await transporter.verify();

    console.log("Brevo SMTP connection successful");

    return true;
  } catch (error) {
    console.error("SMTP connection failed:", error.message);

    return false;
  }
}

// 3. Reusable Email Service
export async function sendEmail({
  to,
  subject,
  html,
  text,
  attachments = [],
}) {
  try {
    // Validate email data
    if (!to || !subject || (!html && !text)) {
      throw new Error(
        "Email recipient, subject and content are required"
      );
    }

    // Validate SMTP configuration
    const requiredVariables = [
      "EMAIL_HOST",
      "EMAIL_USER",
      "EMAIL_PASS",
      "EMAIL_FROM",
    ];

    const missingVariables = requiredVariables.filter(
      (key) => !process.env[key]
    );

    if (missingVariables.length > 0) {
      throw new Error(
        `Missing email configuration: ${missingVariables.join(", ")}`
      );
    }

    // Validate attachments
    if (!Array.isArray(attachments)) {
      throw new Error("Attachments must be an array");
    }

    // Send Email
    const info = await transporter.sendMail({
      from: {
        name: process.env.EMAIL_FROM_NAME || "GAURAV ECOMSTORE",
        address: process.env.EMAIL_FROM,
      },

      to,
      subject,
      html,
      text: text || String(html || "").replace(/<[^>]*>/g, ""),

      attachments,

      envelope: {
        from: process.env.EMAIL_FROM,
        to: Array.isArray(to) ? to : [to],
      },
    });

    console.log(
      "Email sent successfully via Brevo SMTP:",
      info.messageId
    );

    return {
      success: true,
      message: "Email sent successfully",
      messageId: info.messageId,
    };

  } catch (error) {
    console.error(
      `Email sending failed for ${to}:`,
      error.message
    );

    return {
      success: false,
      message: error.message,
    };
  }
}
