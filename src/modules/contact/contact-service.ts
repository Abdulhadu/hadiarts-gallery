import { render } from "@react-email/render";
import { createElement } from "react";
import { z } from "@/lib/zod";
import type { EmailMessage } from "@/lib/email";
import { AppError, withErrorHandling, type Result } from "@/lib/errors";
import { ContactEmail } from "./contact-email";

type Deps = {
  adminEmail: string;
  verify: (token: string) => Promise<boolean>;
  send: (message: EmailMessage) => Promise<void>;
};

const contactInput = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.email("Enter a valid email").max(254),
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === "" || /^HA-\d{4}-\d{4,}$/.test(v), "Order numbers look like HA-2026-0001")
    .optional(),
  message: z.string().trim().min(10, "Write a little more so Hadi can help").max(3000, "Keep it under 3000 characters"),
  turnstile: z.string().max(4096),
});

export function createContactService(deps: Deps) {
  return {
    submit(raw: unknown): Promise<Result<true>> {
      return withErrorHandling("contact.submit", async () => {
        const token =
          typeof (raw as { turnstile?: unknown })?.turnstile === "string"
            ? (raw as { turnstile: string }).turnstile
            : "";
        if (!(await deps.verify(token)))
          throw new AppError("VALIDATION", "The security check did not pass. Please try again.");
        const parsed = contactInput.safeParse(raw);
        if (!parsed.success)
          throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Check the form", parsed.error.issues);
        const { name, email, message } = parsed.data;
        const orderNumber = parsed.data.orderNumber || null;
        const html = await render(createElement(ContactEmail, { name, email, orderNumber, message }));
        try {
          await deps.send({
            to: deps.adminEmail,
            replyTo: email,
            subject: `Website message from ${name}${orderNumber ? ` about ${orderNumber}` : ""}`,
            html,
            text: `${name} <${email}>${orderNumber ? ` about ${orderNumber}` : ""}\n\n${message}`,
          });
        } catch {
          throw new AppError(
            "UPSTREAM",
            "Your message could not be sent right now. Please message Hadi on WhatsApp instead.",
          );
        }
        return true as const;
      });
    },
  };
}
