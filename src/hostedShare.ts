const headers = { "X-Moxie": "qr-v1" };
export const hostedQR = !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const MAX = 2_500_000;

function encode(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768)
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
async function fitPhoto(original: Blob) {
  if (original.size <= MAX) return original;
  const bitmap = await createImageBitmap(original);
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    let scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    for (let i = 0; i < 7; i++, scale *= 0.72) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => b ? resolve(b) : reject(Error("Cannot prepare QR copy")), "image/jpeg", 0.88),
      );
      if (blob.size <= MAX) return blob;
    }
    throw Error("Image too large for QR. Download it instead.");
  } finally { bitmap.close(); }
}

export async function createHostedShare(original: Blob) {
  if (!crypto.subtle) throw Error("QR sharing requires a secure HTTPS page.");
  const photo = await fitPhoto(original);
  const secret = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", secret, "AES-GCM", false, ["encrypt"]);
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, await photo.arrayBuffer());
  const response = await fetch("/api/qr-share", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ data: encode(new Uint8Array(cipher)), iv: encode(iv), mime: photo.type }),
    signal: AbortSignal.timeout(25000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.id || !data.revoke)
    throw Error(data.detail || "Hosted QR is unavailable. Download the image instead.");
  // The key is in the URL fragment. It is never sent to the server.
  const url = new URL("/share.html", location.origin);
  url.hash = data.id + "." + encode(secret);
  return { url: url.href, key: data.id + "." + data.revoke, seconds: data.seconds, reduced: photo !== original };
}

export function closeHostedShare(key: string) {
  const [id, revoke] = key.split(".");
  return fetch("/api/qr-share?id=" + encodeURIComponent(id), {
    method: "DELETE", headers: { ...headers, "X-Moxie-Revoke": revoke }, keepalive: true,
  }).catch(() => {});
}
