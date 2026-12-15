
import nodemailer from 'nodemailer';

export const sendMail = async (to: string, subject: string, html: string) => {
  console.log(`Attempting to send email to ${to} with subject "${subject}"...`);

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      // debug: true, // Uncomment for debug output
      // logger: true // Uncomment for debug output
    });

    const mailOptions = {
      from: process.env.EMAIL_USER, // sender address
      to,
      subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent successfully: %s", info.messageId);
    return info;
  } catch (error) {
    console.error("Error sending email:", error);
    throw error;
  }
};

// Helper functions that use the main sendMail function

export async function sendApprovalEmail(to: string, name: string, date: string, time: string, cancelLink: string) {
  const html = `
    <h2>Appointment Successful! 🎉</h2>
    <p>Hello <strong>${name}</strong>,</p>
    <p>Good news! Your appointment has been officially approved.</p>
    <p><strong>Date:</strong> ${date}</p>
    <p><strong>Time:</strong> ${time}</p>
    <p>We look forward to seeing you!</p>
    <hr />
    <p><small>If you need to cancel, you can do so <a href="${cancelLink}">here</a>.</small></p>
  `;
  return sendMail(to, "Your Appointment is Confirmed! ✅", html);
}



export async function sendRequestReceivedEmail(to: string, name: string, date: string, time: string, cancelLink: string) {
  const html = `
    <h2>Appointment Registration Successful 📅</h2>
    <p>Hello <strong>${name}</strong>,</p>
    <p>We have successfully received your request for: ${date} at ${time}.</p>
    <p>Status: <strong>PENDING APPROVAL</strong></p>
    <p>To cancel request: <a href="${cancelLink}">Click here</a></p>
  `;
  return sendMail(to, "Appointment Registration Successful 📅", html);
}


export async function sendCancellationEmail(to: string, name: string, date: string, time: string, isByUser: boolean) {
  const subject = isByUser ? "Appointment Cancelled ❌" : "Appointment Cancelled by Admin ❌";
  const reason = isByUser ? "You cancelled this appointment." : "Admin cancelled this appointment.";

  const html = `
    <h2>${subject}</h2>
    <p>Hello <strong>${name}</strong>,</p>
    <p>${reason}</p>
    <p>Date: ${date}</p>
    <p>Time: ${time}</p>
  `;
  return sendMail(to, subject, html);
}


export async function sendRejectionEmail(to: string, name: string, date: string, time: string) {
  const html = `
    <h2>Appointment Rejected ❌</h2>
    <p>Hello <strong>${name}</strong>,</p>
    <p>Unfortunately, your appointment request for <strong>${date} at ${time}</strong> has been declined.</p>
    <p>Please try selecting another time slot.</p>
  `;
  return sendMail(to, "Appointment Request Declined ❌", html);
}

export async function sendAdminNotificationEmail(adminEmail: string, applicantName: string, applicantEmail: string, date: string, time: string, reason: string) {
  const html = `
    <h2>New Appointment Request 📅</h2>
    <p>You have a new booking request!</p>
    <ul>
      <li><strong>Name:</strong> ${applicantName}</li>
      <li><strong>Email:</strong> ${applicantEmail}</li>
      <li><strong>Date:</strong> ${date}</li>
      <li><strong>Time:</strong> ${time}</li>
      <li><strong>Reason:</strong> ${reason || 'N/A'}</li>
    </ul>
    <p>Go to your <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/admin">Admin Dashboard</a> to approve or reject.</p>
  `;
  return sendMail(adminEmail, "New Appointment Request 🔔", html);
}

export async function sendPasswordResetOtpEmail(to: string, name: string, otp: string) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="margin-top: 0; color: #0f172a;">Password Reset OTP</h2>
      <p>Hello <strong>${name}</strong>,</p>
      <p>We received a request to reset your account password. Use the OTP below to continue:</p>
      <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; padding: 16px; margin: 20px 0; background: #f1f5f9; border-radius: 8px; color: #4f46e5;">
        ${otp}
      </div>
      <p>This OTP is valid for <strong>10 minutes</strong>. If you did not request a password reset, you can safely ignore this email.</p>
    </div>
  `;
  return sendMail(to, "Your Password Reset OTP 🔐", html);
}


