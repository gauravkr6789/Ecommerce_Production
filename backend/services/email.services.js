
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

// Create SMTP transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT || 587),
  secure: String(process.env.EMAIL_SECURE).toLowerCase() === "true",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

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
    if (
      !process.env.EMAIL_HOST ||
      !process.env.EMAIL_USER ||
      !process.env.EMAIL_PASS ||
      !process.env.EMAIL_FROM
    ) {
      throw new Error("SMTP email settings are incomplete");
    }

    // Send email using SMTP
    const info = await transporter.sendMail({
      from: {
        name: process.env.EMAIL_FROM_NAME || "GAURAV__ECOMSTORE",
        address: process.env.EMAIL_FROM,
      },
      to,
      subject,
      html,
      text: text || String(html || "").replace(/<[^>]+>/g, ""),
      attachments,
      envelope: {
        from: process.env.EMAIL_FROM,
        to,
      },
    });

    console.log("Email sent successfully via SMTP:", info.messageId);

    return {
      success: true,
      message: "Email sent via SMTP",
      data: info,
    };

  } catch (err) {
    console.error(
      `❌ Failed to send email to ${to}:`,
      err.message
    );

    return {
      success: false,
      message: err.message,
    };
  }
}


