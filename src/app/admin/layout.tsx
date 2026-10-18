import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Studio admin", template: "%s · Studio admin" }, robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="admin min-h-screen">{children}</div>;
}
