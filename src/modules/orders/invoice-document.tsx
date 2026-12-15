import { Document, Font, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { InvoiceData } from "./invoice";

Font.registerHyphenationCallback((word) => [word]);

const SIENNA = "#9c5824";
const INK = "#1f1b17";
const MUTED = "#6b625a";

const s = StyleSheet.create({
  page: { padding: 48, fontSize: 10, fontFamily: "Helvetica", color: INK, lineHeight: 1.45 },
  brand: { fontSize: 20, fontFamily: "Times-Roman", lineHeight: 1.2 },
  tag: { fontSize: 7, letterSpacing: 3, color: SIENNA, marginTop: 4, lineHeight: 1.2 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  title: { fontSize: 22, fontFamily: "Times-Roman", textAlign: "right", lineHeight: 1.2, marginBottom: 6 },
  muted: { color: MUTED },
  block: { marginTop: 28 },
  label: { fontSize: 8, color: MUTED, marginBottom: 4 },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#d9d0c3", paddingVertical: 8 },
  cell: { flex: 1, paddingRight: 12 },
  amount: { width: 90, textAlign: "right" },
  total: { flexDirection: "row", paddingTop: 10 },
  totalText: { flex: 1, fontFamily: "Helvetica-Bold" },
  totalAmount: { width: 90, textAlign: "right", fontFamily: "Helvetica-Bold", fontSize: 12 },
  methods: { flexDirection: "column", gap: 8, marginTop: 6 },
  method: { flexDirection: "row", gap: 16, padding: 12, backgroundColor: "#f5f0e8" },
  methodLines: { flex: 1 },
  methodTitle: { fontFamily: "Helvetica-Bold", width: 150 },
  footer: { position: "absolute", bottom: 36, left: 48, right: 48, fontSize: 8, color: MUTED, textAlign: "center" },
});

export function InvoiceDocument({ data }: { data: InvoiceData }) {
  return (
    <Document title={`Invoice ${data.number}`} author="HadiArts Gallery">
      <Page size="A4" style={s.page}>
        <View style={s.head}>
          <View>
            <Text style={s.brand}>HadiArts</Text>
            <Text style={s.tag}>GALLERY</Text>
            <Text style={[s.muted, { marginTop: 8 }]}>Hand-painted in Pakistan, shipped worldwide</Text>
          </View>
          <View>
            <Text style={s.title}>Invoice</Text>
            <Text style={{ textAlign: "right" }}>{data.number}</Text>
            <Text style={[s.muted, { textAlign: "right" }]}>{data.issuedOn}</Text>
          </View>
        </View>

        <View style={s.block}>
          <Text style={s.label}>BILL TO</Text>
          {data.billTo.map((line, i) => (
            <Text key={i}>{line}</Text>
          ))}
        </View>

        <View style={s.block}>
          {data.lines.map((line) => (
            <View key={line.label} style={s.row} wrap={false}>
              <Text style={s.cell}>{line.label}</Text>
              <Text style={s.amount}>{line.amount}</Text>
            </View>
          ))}
          <View style={s.total}>
            <Text style={s.totalText}>Total due</Text>
            <Text style={s.totalAmount}>{data.total}</Text>
          </View>
        </View>

        <View style={s.block} wrap={false}>
          <Text style={s.label}>HOW TO PAY</Text>
          <View style={s.methods}>
            {data.payment.map((method) => (
              <View key={method.title} style={s.method}>
                <Text style={s.methodTitle}>{method.title}</Text>
                <View style={s.methodLines}>
                  {method.lines.map((line) => (
                    <Text key={line}>{line}</Text>
                  ))}
                </View>
              </View>
            ))}
          </View>
          <Text style={{ marginTop: 10 }}>{data.reference}</Text>
          <Text style={[s.muted, { marginTop: 4 }]}>
            Painting starts when payment arrives. You approve a sketch before the paint goes on.
          </Text>
        </View>

        <Text style={s.footer} fixed>
          HadiArts Gallery · Reply to the invoice email with any question
        </Text>
      </Page>
    </Document>
  );
}
