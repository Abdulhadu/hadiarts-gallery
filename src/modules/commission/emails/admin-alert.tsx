import {
  Body,
  Button,
  Column,
  Container,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import { countryName } from "@/lib/countries";
import type { OrderSummary } from "../order-types";
import { styles, SummaryTable } from "./parts";

export type AlertPhoto = { thumb: string; full: string };

export function AdminAlert({
  order,
  photos,
  whatsappLink,
}: {
  order: OrderSummary;
  photos: AlertPhoto[];
  whatsappLink: string | null;
}) {
  return (
    <Html lang="en">
      <Preview>{`${order.typeLabel}, ${order.sizeLabel} from ${countryName(order.country)}`}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>New commission {order.number}</Heading>
          <Text style={styles.text}>
            {order.name} · {order.email}
            {order.whatsapp ? ` · +${order.whatsapp}` : ""} · {countryName(order.country)}
          </Text>
          {whatsappLink ? (
            <Section style={{ margin: "16px 0" }}>
              <Button href={whatsappLink} style={styles.button}>
                Reply on WhatsApp
              </Button>
            </Section>
          ) : null}
          <SummaryTable order={order} />
          {order.notes ? <Text style={styles.text}>Notes: {order.notes}</Text> : null}
          <Text style={styles.muted}>
            {photos.length} photo{photos.length === 1 ? "" : "s"}. Links are private and work only from this email.
          </Text>
          <Row>
            {photos.map((photo, i) => (
              <Column key={photo.full} style={{ padding: "4px" }}>
                <Link href={photo.full}>
                  <Img src={photo.thumb} alt={`Photo ${i + 1}`} width="120" style={{ borderRadius: "2px" }} />
                </Link>
              </Column>
            ))}
          </Row>
        </Container>
      </Body>
    </Html>
  );
}
