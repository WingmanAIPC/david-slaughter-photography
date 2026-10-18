import { Document, Image, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { money, startingAt, unitLabel, type Pricing } from "../pricing";
import type { Business } from "../seed";

export type PdfImage = { data: Buffer; format: "jpg" };

const INK = "#0b0b0c";
const PAPER = "#efede8";
const MUTED = "#76746f";
const ACCENT = "#2f3dff";

const s = StyleSheet.create({
  page: { backgroundColor: PAPER, color: INK, fontFamily: "Helvetica", fontSize: 10, padding: 0 },
  dark: { backgroundColor: INK, color: "#f2f0eb" },
  label: { fontSize: 7.5, letterSpacing: 2.2, textTransform: "uppercase", color: MUTED },
  h1: { fontFamily: "Helvetica-Bold", fontSize: 54, letterSpacing: -1.5, textTransform: "uppercase", lineHeight: 0.92 },
  h2: { fontFamily: "Helvetica-Bold", fontSize: 26, letterSpacing: -0.6, textTransform: "uppercase", lineHeight: 1 },
  h3: { fontFamily: "Helvetica-Bold", fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase" },
  body: { fontSize: 10.5, lineHeight: 1.55, color: "#2a2a2a" },
  rule: { height: 1, backgroundColor: "#d9d6cf", marginVertical: 14 },
});

export type BrochureImages = {
  cover: PdfImage;
  portrait: PdfImage;
  categories: { title: string; line: string; from: number | null; image: PdfImage }[];
  strip: PdfImage[];
};

export function BrochureDoc({ pricing, business, images, siteUrl }: { pricing: Pricing; business: Business; images: BrochureImages; siteUrl: string }) {
  return (
    <Document title="David Slaughter Photography — Brochure" author="David Slaughter">
      {/* Cover */}
      <Page size="LETTER" style={[s.page, s.dark]}>
        <Image src={images.cover} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 330, backgroundColor: INK, opacity: 0.82 }} />
        <View style={{ position: "absolute", top: 36, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={[s.label, { color: "#f2f0eb" }]}>Images · Moments · Stories</Text>
          <Text style={[s.label, { color: "#f2f0eb" }]}>{new Date().getFullYear()} Brochure</Text>
        </View>
        <View style={{ position: "absolute", left: 40, right: 40, bottom: 48 }}>
          <Text style={[s.label, { color: "#b9b6af", marginBottom: 14 }]}>Photographer · Cincinnati, Ohio</Text>
          <Text style={[s.h1, { color: "#f2f0eb", fontSize: 64 }]}>David</Text>
          <Text style={[s.h1, { color: "#f2f0eb", fontSize: 64 }]}>Slaughter</Text>
          <View style={{ flexDirection: "row", marginTop: 22, gap: 26 }}>
            {["Sports & Athletics", "Weddings", "Events & Brands", "Portraits", "Music & Theater"].map((t) => (
              <Text key={t} style={[s.label, { color: "#f2f0eb" }]}>
                {t}
              </Text>
            ))}
          </View>
        </View>
      </Page>

      {/* About */}
      <Page size="LETTER" style={[s.page, { padding: 40 }]}>
        <Text style={s.label}>01 — Hello</Text>
        <View style={{ flexDirection: "row", marginTop: 22, gap: 28 }}>
          <Image src={images.portrait} style={{ width: 230, height: 300, objectFit: "cover" }} />
          <View style={{ flex: 1 }}>
            <Text style={s.h2}>I am David.</Text>
            <Text style={[s.body, { marginTop: 16 }]}>
              A professional photographer based in Cincinnati, Ohio, capturing life’s most compelling moments — athletes defining their
              season, schools celebrating their community, couples beginning their marriage and events bringing people together.
            </Text>
            <Text style={[s.body, { marginTop: 10 }]}>
              My specialties are sports, weddings, events and portraits, with a portfolio that spans music, theater, schools and mission
              work around the world. Beyond the images, I put exceptional customer service and flexibility first — every client’s needs
              are different.
            </Text>
            <Text style={[s.body, { marginTop: 10 }]}>Available for local and destination projects. Member of the Professional Photographers of America.</Text>
          </View>
        </View>
        <View style={s.rule} />
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
          {[
            ["3,000+", "Students"],
            ["1,000+", "Events"],
            ["400+", "Weddings"],
            ["14 yrs", "Mission photography"],
          ].map(([n, l]) => (
            <View key={l}>
              <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 30, letterSpacing: -1 }}>{n}</Text>
              <Text style={[s.label, { marginTop: 4 }]}>{l}</Text>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: 6, marginTop: 34 }}>
          {images.strip.map((img, i) => (
            <Image key={i} src={img} style={{ flex: 1, height: 150, objectFit: "cover" }} />
          ))}
        </View>
        <Text style={[s.body, { marginTop: 22, fontFamily: "Helvetica-Oblique", fontSize: 13, color: INK }]}>
          “It felt like you knew exactly where to be.”
        </Text>
        <Text style={[s.label, { marginTop: 6 }]}>— A couple, after their wedding</Text>
      </Page>

      {/* What I shoot */}
      <Page size="LETTER" style={[s.page, { padding: 40 }]}>
        <Text style={s.label}>02 — What I shoot</Text>
        <Text style={[s.h2, { marginTop: 12, marginBottom: 20 }]}>Choose your experience</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
          {images.categories.map((c) => (
            <View key={c.title} style={{ width: 257, marginBottom: 6 }}>
              <Image src={c.image} style={{ width: 257, height: 150, objectFit: "cover" }} />
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
                <Text style={s.h3}>{c.title}</Text>
                {c.from !== null && <Text style={[s.label, { color: INK }]}>from {money(c.from)}</Text>}
              </View>
              <Text style={[s.body, { fontSize: 9.5, marginTop: 3, color: MUTED }]}>{c.line}</Text>
            </View>
          ))}
        </View>
      </Page>

      {/* Pricing */}
      <Page size="LETTER" style={[s.page, { padding: 40 }]}>
        <Text style={s.label}>03 — Investment</Text>
        <Text style={[s.h2, { marginTop: 12, marginBottom: 6 }]}>Starting prices</Text>
        <Text style={[s.body, { color: MUTED, marginBottom: 12 }]}>{pricing.disclaimer}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 18 }}>
          {pricing.services.map((svc) => (
            <View key={svc.key} style={{ width: 256, marginBottom: 6 }} wrap={false}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1.2, borderBottomColor: INK, paddingBottom: 5 }}>
                <Text style={s.h3}>{svc.label}</Text>
                <Text style={[s.label, { color: INK }]}>from {money(startingAt(svc))}</Text>
              </View>
              {svc.packages.map((p) => (
                <View key={p.key} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 4.5, borderBottomWidth: 0.5, borderBottomColor: "#d9d6cf" }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 9.5 }}>{p.label}</Text>
                    <Text style={{ fontSize: 8, color: MUTED, marginTop: 1 }}>{p.description}</Text>
                  </View>
                  <Text style={{ fontSize: 9.5 }}>
                    {money(p.price)}
                    {p.unit !== "flat" ? ` /${unitLabel[p.unit]}` : ""}
                  </Text>
                </View>
              ))}
              {svc.addons.length > 0 && (
                <Text style={{ fontSize: 8, color: MUTED, marginTop: 5, lineHeight: 1.4 }}>
                  Add-ons: {svc.addons.map((a) => `${a.label} ${a.price ? money(a.price) : "(free)"}${a.unit === "hour" ? "/hr" : a.unit === "each" ? " ea" : ""}`).join(" · ")}
                </Text>
              )}
            </View>
          ))}
        </View>
        <Text style={{ fontSize: 8.5, color: MUTED, marginTop: 8 }}>
          A {pricing.depositPercent}% deposit reserves your date. Travel: {pricing.travel.map((t) => `${t.label} ${t.price === null ? "quoted" : t.price === 0 ? "included" : money(t.price)}`).join(" · ")}.
        </Text>
      </Page>

      {/* Process + contact */}
      <Page size="LETTER" style={[s.page, s.dark, { padding: 40 }]}>
        <Text style={[s.label, { color: "#8d8b86" }]}>04 — How it works</Text>
        <View style={{ marginTop: 24 }}>
          {[
            ["Inquire", "Send a request or build an instant estimate on the website. You’ll hear back within one business day."],
            ["Plan", "We talk through your date, timeline, people and must-have moments. You receive a clear quote."],
            ["Reserve", "Sign and pay a deposit online to lock in your date. Invoices can be paid by card in seconds."],
            ["Shoot day", "A calm, prepared presence — I adapt to your timeline, not the other way around."],
            ["Delivery", "A professionally edited online gallery for viewing, sharing, downloading and ordering prints."],
          ].map(([t, d], i) => (
            <View key={t} style={{ flexDirection: "row", paddingVertical: 14, borderTopWidth: 0.6, borderTopColor: "#3a3a3a" }}>
              <Text style={{ width: 50, fontSize: 9, color: "#8d8b86" }}>0{i + 1}</Text>
              <Text style={[s.h3, { width: 120, color: "#f2f0eb" }]}>{t}</Text>
              <Text style={{ flex: 1, fontSize: 10, lineHeight: 1.5, color: "#c9c6bf" }}>{d}</Text>
            </View>
          ))}
        </View>
        <View style={{ position: "absolute", left: 40, right: 40, bottom: 48 }}>
          <Text style={[s.h1, { color: "#f2f0eb", fontSize: 46 }]}>Let’s tell</Text>
          <Text style={[s.h1, { color: "#f2f0eb", fontSize: 46 }]}>your story.</Text>
          <View style={{ flexDirection: "row", gap: 30, marginTop: 24 }}>
            <View>
              <Text style={[s.label, { color: "#8d8b86" }]}>Book</Text>
              <Link src={business.honeybook} style={{ color: "#f2f0eb", fontSize: 11, marginTop: 4, textDecoration: "none" }}>
                Check availability ›
              </Link>
            </View>
            <View>
              <Text style={[s.label, { color: "#8d8b86" }]}>Email</Text>
              <Text style={{ color: "#f2f0eb", fontSize: 11, marginTop: 4 }}>{business.email}</Text>
            </View>
            <View>
              <Text style={[s.label, { color: "#8d8b86" }]}>Instagram</Text>
              <Text style={{ color: "#f2f0eb", fontSize: 11, marginTop: 4 }}>{business.instagram}</Text>
            </View>
            <View>
              <Text style={[s.label, { color: "#8d8b86" }]}>Web</Text>
              <Link src={siteUrl} style={{ color: ACCENT, fontSize: 11, marginTop: 4, textDecoration: "none" }}>
                {siteUrl.replace(/^https?:\/\//, "")}
              </Link>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
