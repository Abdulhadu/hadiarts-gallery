import { Body, Container, Heading, Html, Preview, Text } from "@react-email/components";
import { styles } from "@/modules/commission/emails/parts";

type Props = { name: string; invoiceNumber: string; total: string; methods: string[] };

export function InvoiceEmail({ name, invoiceNumber, total, methods }: Props) {
  return (
    <Html lang="en">
      <Preview>{`Invoice ${invoiceNumber}: ${total}`}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>Your invoice, {name}</Heading>
          <Text style={styles.text}>
            Thank you for confirming your painting. Your invoice <strong>{invoiceNumber}</strong> for{" "}
            <strong>{total}</strong> is attached as a PDF.
          </Text>
          <Text style={styles.text}>
            You can pay by {methods.join(" or ")}. The details are in the PDF. Please write {invoiceNumber} as the
            payment reference.
          </Text>
          <Text style={styles.text}>Hadi starts the painting when payment arrives, and sends you a sketch first.</Text>
          <Text style={styles.muted}>Reply to this email with any question.</Text>
        </Container>
      </Body>
    </Html>
  );
}
