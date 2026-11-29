import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

const useApi = false
// Create SMTP transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT || 587),
  secure: String(process.env.EMAIL_SECURE).toLowerCase() === "true",
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});



export async function sendEmail({
  to,
  subject,
  html,
  text,
  attachments = [],
}) {
  try {
    if (!to || !subject || (!html && !text)) {
      throw new Error("Email recipient, subject and content are required");
    }

    if (useApi) {
      // Brevo API payload
      const emailPayload = {
        sender: {
          name: process.env.EMAIL_FROM_NAME || "GAURAV__ECOMSTORE",
          email: process.env.EMAIL_FROM,
        },
        to: [{ email: to }],
        subject,
        textContent: text || String(html || "").replace(/<[^>]+>/g, ""),
      };

      if (html) {
        emailPayload.htmlContent = html;
      }

      // Add attachment only if available
      if (attachments.length > 0) {
        emailPayload.attachment = attachments.map((file) => ({
          name: file.filename,
          content: file.content.toString("base64"),
        }));
      }

      const res = await fetch(
        "https://api.brevo.com/v3/smtp/email",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "api-key": process.env.BREVO_API_KEY,
          },
          body: JSON.stringify(emailPayload),
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Brevo API Error: ${errText}`);
      }

      const result = await res.json();

      console.log("Email sent successfully via Brevo:", result.messageId);

      return {
        success: true,
        message: "Email sent via Brevo API",
        data: result,
      };
    }

    // SMTP fallback
    if (
      !process.env.EMAIL_HOST ||
      !process.env.EMAIL_USER ||
      !process.env.EMAIL_PASS ||
      !process.env.EMAIL_FROM
    ) {
      throw new Error("SMTP email settings are incomplete");
    }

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

