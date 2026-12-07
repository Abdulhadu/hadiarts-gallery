export type EmailMessage = { to: string; subject: string; html: string; text: string; replyTo?: string };
export type EmailConfig = { apiKey: string; from: string };

type Fetcher = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string },
) => Promise<Response>;

export async function sendEmail(message: EmailMessage, config: EmailConfig, fetcher: Fetcher = fetch): Promise<void> {
  const response = await fetcher("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: config.from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
    }),
  });
  if (!response.ok) throw new Error(`Resend returned ${response.status}`);
}
