import { Body, Container, Heading, Html, Text } from "@react-email/components";
import { styles } from "@/modules/commission/emails/parts";

type Props = { name: string; email: string; orderNumber: string | null; message: string };

export function ContactEmail({ name, email, orderNumber, message }: Props) {
  return (
    <Html lang="en">
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>Message from {name}</Heading>
          <Text style={styles.muted}>
            {email}
            {orderNumber ? ` · about ${orderNumber}` : ""}
          </Text>
          <Text style={{ ...styles.text, whiteSpace: "pre-line" }}>{message}</Text>
          <Text style={styles.muted}>Reply to this email to answer {name}.</Text>
        </Container>
      </Body>
    </Html>
  );
}
