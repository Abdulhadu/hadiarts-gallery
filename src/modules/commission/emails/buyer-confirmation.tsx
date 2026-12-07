import { Body, Container, Heading, Html, Preview, Text } from "@react-email/components";
import type { OrderSummary } from "../order-types";
import { styles, SummaryTable } from "./parts";

export function BuyerConfirmation({ order }: { order: OrderSummary }) {
  return (
    <Html lang="en">
      <Preview>{`Hadi has your request ${order.number}`}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>Thank you, {order.name}</Heading>
          <Text style={styles.text}>
            Your commission request <strong>{order.number}</strong> has reached Hadi. Keep this number for any
            questions.
          </Text>
          <SummaryTable order={order} />
          {order.notes ? <Text style={styles.text}>Your notes: {order.notes}</Text> : null}
          <Text style={styles.text}>
            What happens next: Hadi looks at your photos and replies with the final price and a shipping quote. When you
            accept, you receive an invoice. Painting starts after payment, and you see a sketch before the paint goes
            on.
          </Text>
          <Text style={styles.muted}>Reply to this email to reach Hadi directly.</Text>
        </Container>
      </Body>
    </Html>
  );
}
