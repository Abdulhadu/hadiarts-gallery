import { Column, Row, Section, Text } from "@react-email/components";
import { formatMoney } from "@/lib/money";
import type { OrderSummary } from "../order-types";

export const PRICE_PENDING = "Hadi will confirm the price";

export const styles = {
  body: { backgroundColor: "#f5f0e8", fontFamily: "Georgia, 'Times New Roman', serif", color: "#1f1b17" },
  container: { backgroundColor: "#fffdf9", padding: "32px", maxWidth: "560px" },
  heading: { fontSize: "24px", fontWeight: 400, margin: "0 0 12px" },
  text: { fontSize: "15px", lineHeight: "1.6", fontFamily: "Helvetica, Arial, sans-serif" },
  muted: { fontSize: "13px", color: "#6b625a", fontFamily: "Helvetica, Arial, sans-serif" },
  button: {
    backgroundColor: "#b5652b",
    color: "#ffffff",
    padding: "12px 20px",
    borderRadius: "2px",
    fontSize: "15px",
    fontFamily: "Helvetica, Arial, sans-serif",
    textDecoration: "none",
  },
};

export function money(cents: number | null): string {
  return cents === null ? "" : formatMoney(cents, "USD");
}

export function SummaryTable({ order }: { order: OrderSummary }) {
  return (
    <Section
      style={{ borderTop: "1px solid #e6ded2", borderBottom: "1px solid #e6ded2", padding: "8px 0", margin: "16px 0" }}
    >
      {order.lines.map((line) => (
        <Row key={line.label}>
          <Column style={styles.text}>{line.label}</Column>
          <Column style={{ ...styles.text, textAlign: "right" }}>{money(line.cents)}</Column>
        </Row>
      ))}
      <Row>
        <Column style={{ ...styles.text, fontWeight: 700 }}>Estimated total</Column>
        <Column style={{ ...styles.text, fontWeight: 700, textAlign: "right" }}>
          {order.totalCents === null ? PRICE_PENDING : money(order.totalCents)}
        </Column>
      </Row>
      <Text style={styles.muted}>Shipping is quoted with your invoice.</Text>
    </Section>
  );
}

export function summaryText(order: OrderSummary): string {
  const lines = order.lines.map((l) => `- ${l.label}${l.cents === null ? "" : `: ${money(l.cents)}`}`);
  const total = order.totalCents === null ? PRICE_PENDING : `Estimated total: ${money(order.totalCents)}`;
  return [`${order.typeLabel}, ${order.sizeLabel}`, ...lines, total, "Shipping is quoted with your invoice."].join(
    "\n",
  );
}
