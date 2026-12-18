/** The reset email's subject and bodies. The link goes in exactly as the server built it, escaped only for HTML. */
export function resetEmail(resetUrl: string): { subject: string; text: string; html: string } {
  const href = escapeHtml(resetUrl);
  return {
    subject: "Reset your Creators.app password",
    text: `Someone asked to reset the password for this Creators.app account.\n\nSet a new password here, within the next hour:\n${resetUrl}\n\nIf it wasn't you, ignore this email and your password stays the same.`,
    html: `<p>Someone asked to reset the password for this Creators.app account.</p><p><a href="${href}">Set a new password</a> within the next hour.</p><p>If it wasn't you, ignore this email and your password stays the same.</p>`,
  };
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
