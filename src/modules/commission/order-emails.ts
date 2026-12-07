import { render } from "@react-email/render";
import { createElement } from "react";
import { signedPrivateImageUrl, type CloudinaryConfig } from "@/lib/cloudinary";
import type { EmailMessage } from "@/lib/email";
import { whatsappLink } from "@/lib/whatsapp";
import { AdminAlert } from "./emails/admin-alert";
import { BuyerConfirmation } from "./emails/buyer-confirmation";
import { summaryText } from "./emails/parts";
import type { OrderNotifier, OrderSummary } from "./order-types";

type Deps = {
  send: (message: EmailMessage) => Promise<void>;
  adminEmail: string;
  cloud: CloudinaryConfig;
  siteUrl: string;
  whatsappNumber: string;
};

function buyerChat(order: OrderSummary): string | null {
  if (!order.whatsapp) return null;
  return whatsappLink(
    order.whatsapp,
    `Hello ${order.name}, this is Hadi from HadiArts Gallery about your request ${order.number}.\n\n${summaryText(order)}`,
  );
}

export function createEmailNotifier(deps: Deps): OrderNotifier {
  return {
    async orderReceived(order) {
      const photos = order.photoIds.map((id) => ({
        thumb: signedPrivateImageUrl(deps.cloud, id, 240),
        full: signedPrivateImageUrl(deps.cloud, id, 1600),
      }));
      const chat = buyerChat(order);
      const [buyerHtml, alertHtml] = await Promise.all([
        render(createElement(BuyerConfirmation, { order })),
        render(createElement(AdminAlert, { order, photos, whatsappLink: chat })),
      ]);
      const messages: EmailMessage[] = [
        {
          to: order.email,
          replyTo: deps.adminEmail,
          subject: `Your commission request ${order.number}`,
          html: buyerHtml,
          text: `Thank you, ${order.name}.\n\nYour request ${order.number} has reached Hadi.\n\n${summaryText(order)}\n\nHadi replies with the final price and a shipping quote.\nWhatsApp: https://wa.me/${deps.whatsappNumber}\n${deps.siteUrl}`,
        },
        {
          to: deps.adminEmail,
          replyTo: order.email,
          subject: `New commission ${order.number}: ${order.typeLabel}, ${order.sizeLabel}`,
          html: alertHtml,
          text: `${order.name} <${order.email}>\n\n${summaryText(order)}\n\n${order.notes ?? ""}\n\n${photos.map((p) => p.full).join("\n")}${chat ? `\n\nWhatsApp: ${chat}` : ""}`,
        },
      ];
      const results = await Promise.allSettled(messages.map((message) => deps.send(message)));
      const failed = results.filter((r) => r.status === "rejected").length;
      if (failed) throw new Error(`${failed} of ${messages.length} order emails failed`);
    },
  };
}
