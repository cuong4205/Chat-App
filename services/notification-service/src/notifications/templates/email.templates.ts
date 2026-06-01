const BASE = (body: string, pre = '') =>
  `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <!--[if mso]>
    <noscript>
      <xml>
        <o:OfficeDocumentSettings>
          <o:PixelsPerInch>96</o:PixelsPerInch>
        </o:OfficeDocumentSettings>
      </xml>
    </noscript>
    <![endif]-->
    <style>
      body { margin: 0; padding: 0; background-color: #080810; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
      table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
      img { border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#080810;">
    ${pre ? `<div style="display:none;max-height:0px;overflow:hidden;mso-hide:all;">${pre}</div>` : ''}
    <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" style="background-color:#080810;">
      <tr>
        <td align="center" style="padding:40px 16px;">
          <!--[if mso]>
          <table align="center" border="0" cellspacing="0" cellpadding="0" width="520">
          <tr>
          <td align="center" valign="top" width="520">
          <![endif]-->
          <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" style="max-width:520px;background-color:#16162a;border-radius:16px;border:1px solid #2a2a4a;overflow:hidden;">
            <!-- Header Section -->
            <tr>
              <td bgcolor="#6366f1" style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:28px 32px;">
                <h1 style="margin:0;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:22px;font-weight:700;line-height:120%;">💬 Chat App</h1>
              </td>
            </tr>
            <!-- Body Section -->
            <tr>
              <td style="padding:32px;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:150%;">
                ${body}
              </td>
            </tr>
            <!-- Footer Section -->
            <tr>
              <td style="padding:20px 32px;border-top:1px solid #2a2a4a;color:#4a4a6a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:150%;">
                © ${new Date().getFullYear()} Chat App · Automated message
              </td>
            </tr>
          </table>
          <!--[if mso]>
          </td>
          </tr>
          </table>
          <![endif]-->
        </td>
      </tr>
    </table>
  </body>
</html>`;

// --- Configuration & Styles ---
const styles = {
  p: 'color: #94a3b8; font-size: 15px; line-height: 1.7; margin: 0 0 18px;',
  strong: 'color: #e2e8f0; font-weight: 600;',
  small: 'color: #4a4a6a; font-size: 13px; line-height: 1.6; margin: 16px 0 0;',
  btnWrapper: 'text-align: center; margin: 28px 0;',
  btnLink:
    'display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; text-decoration: none; padding: 13px 32px; border-radius: 10px; font-weight: 600; font-size: 15px;',
  quoteBlock:
    'background: #080810; border-left: 3px solid #6366f1; padding: 14px 18px; border-radius: 0 8px 8px 0; margin: 20px 0; color: #cbd5e1; font-style: italic;',
  urlText: 'color: #6366f1; word-break: break-all; font-size: 12px;',
};

// --- Helper Components ---
const B = (text: string): string => `<strong style="${styles.strong}">${text}</strong>`;

const BTN = (url: string, label: string): string =>
  `<p style="${styles.btnWrapper}"><a href="${url}" style="${styles.btnLink}">${label}</a></p>`;

const SML = (text: string): string => `<p style="${styles.small}">${text}</p>`;

const esc = (str: string): string =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// --- Email Templates ---

/**
 * Verification email sent to new users
 */
export function emailVerificationTemplate(username: string, url: string): string {
  return BASE(
    `
      <p style="${styles.p}">Hey ${B(username)} 👋</p>
      <p style="${styles.p}">Thanks for signing up! Verify your email to start chatting.</p>
      
      ${BTN(url, 'Verify Email Address')}
      
      ${SML(`Or copy: <span style="${styles.urlText}">${url}</span>`)}
      ${SML('Expires in 24 hours.')}
    `,
    `Verify your Chat App account`,
  );
}

/**
 * Notification for unread/offline messages
 */
export function newMessageTemplate(
  recipient: string,
  sender: string,
  preview: string,
  chatUrl: string,
): string {
  return BASE(
    `
      <p style="${styles.p}">Hey ${B(recipient)},</p>
      <p style="${styles.p}">${B(sender)} sent you a message:</p>
      
      <div style="${styles.quoteBlock}">${esc(preview)}</div>
      
      ${BTN(chatUrl, 'Open Conversation →')}
      
      ${SML('You received this because you were offline.')}
    `,
    `New message from ${sender}`,
  );
}

/**
 * Account password reset link
 */
export function passwordResetTemplate(username: string, url: string): string {
  return BASE(
    `
      <p style="${styles.p}">Hey ${B(username)},</p>
      <p style="${styles.p}">We received a password reset request.</p>
      
      ${BTN(url, 'Reset Password')}
      
      ${SML(`Or copy: <span style="${styles.urlText}">${url}</span>`)}
      ${SML(`⚠️ Expires in <strong style="${styles.strong}">1 hour</strong>. Ignore if you didn't request this.`)}
    `,
    `Reset your Chat App password`,
  );
}

/**
 * Welcome email after successful verification
 */
export function welcomeTemplate(username: string, appUrl: string): string {
  return BASE(
    `
      <p style="${styles.p}">Hey ${B(username)} 🎉</p>
      <p style="${styles.p}">Your email is verified. Start chatting!</p>
      
      ${BTN(appUrl, 'Open Chat App')}
    `,
    `Welcome to Chat App!`,
  );
}
