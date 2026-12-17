const status = document.getElementById("status");
const photo = document.getElementById("photo");
const download = document.getElementById("download");
let objectUrl;
function decode(s) {
  const raw = atob(s.replaceAll("-", "+").replaceAll("_", "/").padEnd(Math.ceil(s.length / 4) * 4, "="));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
async function openPhoto() {
  const [id, secret] = location.hash.slice(1).split(".");
  if (!/^[A-Za-z0-9_-]{32}$/.test(id || "") || !/^[A-Za-z0-9_-]{43}$/.test(secret || ""))
    throw Error("This link is incomplete or invalid.");
  if (!crypto.subtle) throw Error("Open this link in a secure browser.");
  const res = await fetch("/api/qr-share?id=" + encodeURIComponent(id), {
    headers: { "X-Moxie": "qr-v1" }, cache: "no-store", signal: AbortSignal.timeout(20000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(data.detail || "The link is unavailable.");
  if (!["image/jpeg", "image/png"].includes(data.mime)) throw Error("Unsupported image.");
  const key = await crypto.subtle.importKey("raw", decode(secret), "AES-GCM", false, ["decrypt"]);
  const bytes = await crypto.subtle.decrypt({ name: "AES-GCM", iv: decode(data.iv) }, key, decode(data.data));
  objectUrl = URL.createObjectURL(new Blob([bytes], { type: data.mime }));
  photo.src = objectUrl;
  photo.hidden = false;
  download.href = objectUrl;
  download.download = data.mime === "image/png" ? "Moxie.png" : "Moxie.jpg";
  download.hidden = false;
  status.textContent = "Ready to save. On phones you can also press and hold the image.";
}
openPhoto().catch(error => {
  status.textContent = error.name === "OperationError" ? "This link could not decrypt the photo." : (error.message || "Unable to open the photo.");
});
window.addEventListener("pagehide", event => { if (!event.persisted && objectUrl) URL.revokeObjectURL(objectUrl); });
