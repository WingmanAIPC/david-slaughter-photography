import "server-only";

export type DnsRecord = { record: string; name: string; type: string; value: string; ttl?: string; priority?: number; status: string };
export type DomainStatus =
  | { state: "none" }
  | { state: "restricted"; domain: string }
  | { state: "error"; domain: string; message: string }
  | { state: "ok"; domain: string; id: string; status: string; records: DnsRecord[] };

async function api<T>(path: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(`https://api.resend.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
  return { ok: res.ok, status: res.status, data: (await res.json().catch(() => ({}))) as T };
}

/** Status + DNS records for the sending domain, read live from Resend */
export async function domainStatus(): Promise<DomainStatus> {
  const domain = process.env.RESEND_EMAIL_DOMAIN;
  if (!process.env.RESEND_API_KEY || !domain) return { state: "none" };
  const list = await api<{ data?: { id: string; name: string }[]; name?: string; message?: string }>("/domains");
  if (list.status === 401) return { state: "restricted", domain }; // sending-only key
  if (!list.ok) return { state: "error", domain, message: list.data.message ?? `Resend ${list.status}` };
  const match = list.data.data?.find((d) => d.name === domain);
  if (!match) return { state: "error", domain, message: `${domain} isn't set up in Resend yet` };
  const one = await api<{ id: string; status: string; records: DnsRecord[] }>(`/domains/${match.id}`);
  if (!one.ok) return { state: "error", domain, message: `Resend ${one.status}` };
  return { state: "ok", domain, id: one.data.id, status: one.data.status, records: one.data.records ?? [] };
}

/** Asks Resend to re-check the DNS records (verification runs asynchronously) */
export async function verifyDomain(id: string) {
  await api(`/domains/${id}/verify`, { method: "POST" });
}
