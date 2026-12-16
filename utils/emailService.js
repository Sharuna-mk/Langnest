const nodemailer = require('nodemailer')

const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
})

const sendPasswordResetEmail = async (toEmail, resetToken) => {
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173'
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`

    await transporter.sendMail({
        from: `"LangNest" <${process.env.EMAIL_USER}>`,
        to: toEmail,
        subject: 'Reset your LangNest password',
        html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
</head>
<body style="margin:0;padding:0;background-color:#0d1117;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0d1117;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="480" cellpadding="0" cellspacing="0" style="background-color:#161b22;border-radius:12px;border:1px solid #30363d;overflow:hidden;">

          <!-- header -->
          <tr>
            <td style="padding:32px 40px 24px;border-bottom:1px solid #21262d;">
              <p style="margin:0;font-size:20px;font-weight:600;color:#ffffff;letter-spacing:-0.3px;">LangNest</p>
            </td>
          </tr>

          <!-- body -->
          <tr>
            <td style="padding:32px 40px;">
              <h2 style="margin:0 0 12px;font-size:18px;font-weight:600;color:#ffffff;">Reset your password</h2>
              <p style="margin:0 0 24px;font-size:14px;color:#8b949e;line-height:1.6;">
                We received a request to reset the password for your LangNest account.
                Click the button below to choose a new password. This link expires in <strong style="color:#c9d1d9;">10 minutes</strong>.
              </p>

              <a href="${resetUrl}"
                 style="display:inline-block;background-color:#238636;color:#ffffff;font-size:14px;font-weight:600;
                        text-decoration:none;padding:10px 24px;border-radius:8px;letter-spacing:0.2px;">
                Reset password
              </a>

              <p style="margin:24px 0 0;font-size:12px;color:#6e7681;line-height:1.6;">
                If the button doesn't work, copy and paste this link into your browser:<br/>
                <span style="color:#58a6ff;word-break:break-all;">${resetUrl}</span>
              </p>

              <hr style="border:none;border-top:1px solid #21262d;margin:28px 0;"/>

              <p style="margin:0;font-size:12px;color:#6e7681;line-height:1.6;">
                If you didn't request a password reset, you can safely ignore this email —
                your password will not be changed.
              </p>
            </td>
          </tr>

          <!-- footer -->
          <tr>
            <td style="padding:20px 40px;background-color:#0d1117;border-top:1px solid #21262d;">
              <p style="margin:0;font-size:12px;color:#484f58;text-align:center;">
                &copy; 2025 LangNest. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
        `,
    })
}

module.exports = { sendPasswordResetEmail }
