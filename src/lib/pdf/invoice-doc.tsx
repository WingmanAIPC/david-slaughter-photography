import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { money, type LineItem } from "../pricing";
import type { Invoice, Payment } from "../repo";
import type { Business } from "../seed";

const INK = "#0b0b0c";
const MUTED = "#76746f";
const LINE = "#dedbd4";

const s = StyleSheet.create({
  page: { padding: 48, fontFamily: "Helvetica", fontSize: 10, color: INK },
  label: { fontSize: 7.5, letterSpacing: 1.8, textTransform: "uppercase", color: MUTED },
  bold: { fontFamily: "Helvetica-Bold" },
  row: { flexDirection: "row" },
  cell: { paddingVertical: 9, borderBottomWidth: 0.6, borderBottomColor: LINE },
});

function fmt(iso: string | null) {
  if (!iso) return "On receipt";
  return new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function InvoiceDoc({
  invoice,
  items,
  payments,
  business,
  payUrl,
}: {
  invoice: Invoice;
  items: LineItem[];
  payments: Payment[];
  business: Business;
  payUrl: string;
}) {
  const isQuote = invoice.kind === "quote";
  const due = Math.max(0, invoice.total - invoice.amount_paid);
  const stamp = invoice.status === "paid" ? "PAID" : invoice.status === "void" ? "VOID" : null;

  return (
    <Document title={`${isQuote ? "Quote" : "Invoice"} ${invoice.number}`} author={business.name}>
      <Page size="LETTER" style={s.page}>
        <View style={[s.row, { justifyContent: "space-between", alignItems: "flex-start" }]}>
          <View>
            <Text style={[s.bold, { fontSize: 15, letterSpacing: 4, textTransform: "uppercase" }]}>David Slaughter</Text>
            <Text style={[s.label, { marginTop: 4 }]}>Photography Network</Text>
            <Text style={{ marginTop: 14, color: MUTED, lineHeight: 1.5 }}>
              {[business.address, business.email, business.phone].filter(Boolean).join("\n")}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={[s.bold, { fontSize: 30, letterSpacing: -0.8, textTransform: "uppercase" }]}>{isQuote ? "Quote" : "Invoice"}</Text>
            <Text style={{ marginTop: 4, fontSize: 11 }}>{invoice.number}</Text>
            {stamp && (
              <Text
                style={[
                  s.bold,
                  {
                    marginTop: 10,
                    fontSize: 12,
                    letterSpacing: 3,
                    paddingVertical: 4,
                    paddingHorizontal: 10,
                    borderWidth: 1.5,
                    borderColor: stamp === "PAID" ? "#0f8a4f" : MUTED,
                    color: stamp === "PAID" ? "#0f8a4f" : MUTED,
                  },
                ]}
              >
                {stamp}
              </Text>
            )}
          </View>
        </View>

        <View style={[s.row, { marginTop: 36, gap: 40 }]}>
          <View style={{ flex: 1.4 }}>
            <Text style={s.label}>Billed to</Text>
            <Text style={[s.bold, { marginTop: 6, fontSize: 11 }]}>{invoice.client_name}</Text>
            {invoice.client_org ? <Text style={{ marginTop: 2 }}>{invoice.client_org}</Text> : null}
            <Text style={{ marginTop: 2, color: MUTED }}>{invoice.client_email}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>Issued</Text>
            <Text style={{ marginTop: 6 }}>{fmt(invoice.issue_date)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>{isQuote ? "Valid until" : "Due"}</Text>
            <Text style={{ marginTop: 6 }}>{fmt(invoice.due_date)}</Text>
          </View>
          <View style={{ flex: 1, alignItems: "flex-end" }}>
            <Text style={s.label}>{isQuote ? "Total" : "Amount due"}</Text>
            <Text style={[s.bold, { marginTop: 6, fontSize: 14 }]}>{money(isQuote ? invoice.total : due, { cents: true })}</Text>
          </View>
        </View>

        <View style={{ marginTop: 34 }}>
          <View style={[s.row, { borderBottomWidth: 1.2, borderBottomColor: INK, paddingBottom: 6 }]}>
            <Text style={[s.label, { flex: 1, color: INK }]}>Description</Text>
            <Text style={[s.label, { width: 50, textAlign: "right", color: INK }]}>Qty</Text>
            <Text style={[s.label, { width: 80, textAlign: "right", color: INK }]}>Rate</Text>
            <Text style={[s.label, { width: 90, textAlign: "right", color: INK }]}>Amount</Text>
          </View>
          {items.map((i, idx) => (
            <View key={idx} style={s.row} wrap={false}>
              <Text style={[s.cell, { flex: 1, paddingRight: 10 }]}>{i.description}</Text>
              <Text style={[s.cell, { width: 50, textAlign: "right" }]}>{i.quantity}</Text>
              <Text style={[s.cell, { width: 80, textAlign: "right" }]}>{money(i.unitPrice, { cents: true })}</Text>
              <Text style={[s.cell, { width: 90, textAlign: "right" }]}>{money(i.amount, { cents: true })}</Text>
            </View>
          ))}
        </View>

        <View style={{ alignSelf: "flex-end", width: 240, marginTop: 14 }}>
          {[
            ["Subtotal", money(invoice.subtotal, { cents: true })],
            ...(invoice.discount ? [["Discount", "-" + money(invoice.discount, { cents: true })]] : []),
            ...(invoice.tax ? [[`Tax (${invoice.tax_rate}%)`, money(invoice.tax, { cents: true })]] : []),
          ].map(([l, v]) => (
            <View key={l} style={[s.row, { justifyContent: "space-between", paddingVertical: 4 }]}>
              <Text style={{ color: MUTED }}>{l}</Text>
              <Text>{v}</Text>
            </View>
          ))}
          <View style={[s.row, { justifyContent: "space-between", paddingVertical: 8, borderTopWidth: 1.2, borderTopColor: INK, marginTop: 4 }]}>
            <Text style={s.bold}>Total</Text>
            <Text style={[s.bold, { fontSize: 12 }]}>{money(invoice.total, { cents: true })}</Text>
          </View>
          {payments.map((p) => (
            <View key={p.id} style={[s.row, { justifyContent: "space-between", paddingVertical: 3 }]}>
              <Text style={{ color: MUTED }}>
                Paid {new Date(p.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · {p.method}
              </Text>
              <Text style={{ color: MUTED }}>-{money(p.amount, { cents: true })}</Text>
            </View>
          ))}
          {!isQuote && (
            <View style={[s.row, { justifyContent: "space-between", paddingVertical: 8, borderTopWidth: 0.6, borderTopColor: LINE, marginTop: 4 }]}>
              <Text style={s.bold}>Balance due</Text>
              <Text style={[s.bold, { fontSize: 12 }]}>{money(due, { cents: true })}</Text>
            </View>
          )}
          {invoice.deposit_percent > 0 && invoice.amount_paid === 0 && !isQuote && (
            <Text style={{ color: MUTED, fontSize: 8.5, marginTop: 4 }}>
              A {invoice.deposit_percent}% deposit ({money(Math.round((invoice.total * invoice.deposit_percent) / 100), { cents: true })}) reserves
              your date.
            </Text>
          )}
        </View>

        {invoice.notes ? (
          <View style={{ marginTop: 30 }}>
            <Text style={s.label}>Notes</Text>
            <Text style={{ marginTop: 6, lineHeight: 1.5, color: "#333" }}>{invoice.notes}</Text>
          </View>
        ) : null}

        <View style={{ position: "absolute", left: 48, right: 48, bottom: 40, borderTopWidth: 0.6, borderTopColor: LINE, paddingTop: 12 }}>
          {due > 0 && invoice.status !== "void" && !isQuote ? (
            <Text style={{ fontSize: 9 }}>
              Pay online:{" "}
              <Link src={payUrl} style={{ color: "#2f3dff", textDecoration: "none" }}>
                {payUrl}
              </Link>
            </Text>
          ) : null}
          <Text style={{ fontSize: 8.5, color: MUTED, marginTop: 4 }}>{business.invoiceFooter}</Text>
        </View>
      </Page>
    </Document>
  );
}
