import "server-only";
import fs from "node:fs/promises";
import path from "node:path";

// Uploaded photos go to Vercel Blob in production and to public/uploads when running locally.

const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/** False on Vercel until a Blob store is connected to the project */
export const storageReady = () => useBlob() || !process.env.VERCEL;

/** Saves a file and returns its public URL */
export async function storeFile(name: string, data: Buffer, contentType: string) {
  if (useBlob()) {
    const { put } = await import("@vercel/blob");
    const res = await put(name, data, { access: "public", contentType, cacheControlMaxAge: 60 * 60 * 24 * 365 });
    return res.url;
  }
  const file = path.join(process.cwd(), "public", "uploads", name);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, data);
  return `/uploads/${name}`;
}

export async function removeFiles(urls: string[]) {
  const remote = urls.filter((u) => /^https?:\/\//.test(u));
  const local = urls.filter((u) => u.startsWith("/uploads/"));
  if (remote.length && useBlob()) {
    const { del } = await import("@vercel/blob");
    await del(remote);
  }
  await Promise.all(local.map((u) => fs.rm(path.join(process.cwd(), "public", u), { force: true })));
}
