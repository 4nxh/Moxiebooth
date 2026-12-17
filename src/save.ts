import QRCode from "qrcode";
import { paperNames, renderStrip } from "./strips";
import { browserMediaUrl, isBrowserShot } from "./browserGallery";
import { hostedQR, createHostedShare, closeHostedShare } from "./hostedShare";

export type Shot = {
  id: string;
  enhanced: string | null;
  state: string;
  frames?: string[] | null;
  created?: number;
  temporary?: boolean;
};
const headers = { "X-Moxie": "local" };
const destroy = (key: string) => hostedQR ? closeHostedShare(key) :
  fetch("/api/share/" + key, {
    method: "DELETE",
    headers,
    keepalive: true,
  }).catch(() => {});
export function savePanel(
  host: HTMLElement,
  shot: Shot,
  shots: Shot[],
  paper: number,
  caption: string,
  date: string,
  back: () => void,
) {
  let closed = false,
    share = "",
    timer = 0,
    revision = 0,
    url = "",
    payload: Blob | undefined;
  host.innerHTML = `<div class="library exporter">
 <div class="proof"><img alt="Image to save"></div>
 <div class="tools">
 <div class="lib-head"><button class="exit" aria-label="Back to playback">‹</button> Save photo</div>
 <select class="kind" aria-label="Image layout"></select>
 <select class="source" aria-label="Photo version"></select>
 <select class="paper" aria-label="Strip frame"></select>
 <select class="format" aria-label="File format"><option value="jpg">JPEG · smaller file</option><option value="png">PNG · lossless</option></select>
 <div role="status" class="summary"></div>
 <a class="get">↓ Download</a>
 <button class="showQR">Show QR code</button>
 </div></div>`;
  const find = <T extends HTMLElement>(selector: string) =>
    host.querySelector<T>(selector)!;
  const kind = find<HTMLSelectElement>(".kind"),
    source = find<HTMLSelectElement>(".source"),
    style = find<HTMLSelectElement>(".paper"),
    format = find<HTMLSelectElement>(".format");
  const summary = find(".summary"),
    download = find<HTMLAnchorElement>(".get"),
    qr = find<HTMLButtonElement>(".showQR"),
    img = find<HTMLImageElement>("img");
  const poses = (shot.frames || [])
    .map((id) => shots.find((x) => x.id === id))
    .filter((x): x is Shot => !!x);
  kind.add(new Option(shot.frames ? "Saved print" : "Single photo", "saved"));
  poses.forEach((_, i) =>
    kind.add(new Option("Single photo · " + (i + 1), "pose" + i)),
  );
  if (!shot.frames || poses.length) {
    kind.add(new Option("Strip · repeat photo", "repeat"));
    if (poses.length > 1)
      kind.add(
        new Option(
          poses.length > 4
            ? "Strip · first 4 poses"
            : poses.length < 4
              ? "Strip · cycle poses"
              : "Strip · all poses",
          "poses",
        ),
      );
  }
  if (shot.enhanced || poses.some((x) => x.enhanced))
    source.add(new Option("Enhanced when ready", "enhanced"));
  source.add(new Option("Original", "original"));
  paperNames.forEach((name, i) => style.add(new Option(name, String(i))));
  style.selectedIndex = paper;
  function revoke() {
    if (share) void destroy(share);
    share = "";
    clearInterval(timer);
    host.querySelector(".qr-panel")?.remove();
  }
  function dispose() {
    closed = true;
    revision++;
    revoke();
    URL.revokeObjectURL(url);
    window.removeEventListener("pagehide", dispose);
  }
  function leave() {
    dispose();
    back();
  }
  window.addEventListener("pagehide", dispose);
  find(".exit").onclick = leave;
  async function refresh() {
    const seq = ++revision;
    const print = ["repeat", "poses"].includes(kind.value);
    const saved = kind.value === "saved" && !!shot.frames;
    const selected = kind.value.startsWith("pose")
      ? poses[Number(kind.value.slice(4))]
      : poses[0] || shot;
    const parts =
      kind.value === "poses" ? poses.slice(0, 4) : [saved ? shot : selected];
    style.hidden = !print;
    source.hidden = saved || !parts.some((x) => x.enhanced);
    qr.disabled = true;
    download.removeAttribute("href");
    payload = undefined;
    summary.textContent = "Preparing…";
    const ext = format.value;
    const blobs: Blob[] = [];
    const images: ImageBitmap[] = [];
    try {
      for (const part of parts) {
        const mediaId =
          (source.value === "enhanced" && part.enhanced) || part.id;
        const response = await fetch(
          browserMediaUrl(mediaId) || "/api/media/" + mediaId,
        );
        if (!response.ok) throw Error();
        const file = await response.blob();
        if (seq !== revision) return;
        blobs.push(file);
        images.push(await createImageBitmap(file));
      }
      const c = document.createElement("canvas");
      let width = images[0].width,
        height = images[0].height;
      if (print) {
        await renderStrip(
          c,
          Array.from({ length: 4 }, (_, i) => images[i % images.length]),
          style.selectedIndex,
          caption,
          date,
        );
        width = c.width;
        height = c.height;
      } else if (ext === "png") {
        c.width = width;
        c.height = height;
        c.getContext("2d")!.drawImage(images[0], 0, 0);
      }
      const file =
        !print && ext === "jpg"
          ? blobs[0]
          : await new Promise<Blob>((resolve, reject) =>
              c.toBlob(
                (b) => (b ? resolve(b) : reject()),
                ext === "png" ? "image/png" : "image/jpeg",
                0.97,
              ),
            );
      if (seq !== revision) return;
      URL.revokeObjectURL(url);
      payload = file;
      url = URL.createObjectURL(file);
      img.src = url;
      download.href = url;
      download.download =
        "Moxie-" +
        (print || saved ? "print-" : "") +
        shot.id.split(".")[0] +
        "." +
        ext;
      summary.textContent =
        width +
        " × " +
        height +
        " · " +
        (file.size / 1048576).toFixed(2) +
        " MB" + (shot.temporary ? " · Temporary: download now" : "");
      qr.disabled = !hostedQR && isBrowserShot(shot.id);
      qr.textContent = qr.disabled ? "QR needs local server" : hostedQR ? "QR · Share encrypted copy" : "Show QR code";
      qr.title = hostedQR ? "Upload only this encrypted photo for five minutes. Anyone with the complete link can open it." : "";
    } catch {
      if (seq === revision)
        summary.textContent = "Image unavailable. Try another photo.";
    } finally {
      images.forEach((i) => i.close());
    }
  }
  kind.onchange = style.onchange = format.onchange = source.onchange = refresh;
  qr.onclick = async () => {
    if (!payload || share) return;
    const form = new FormData();
    form.append("image", payload);
    const seq = ++revision;
    const panel = document.createElement("div");
    panel.className = "library qr-panel";
    panel.innerHTML = `<div class="proof"><canvas aria-label="Scan to open image"></canvas></div>
    <div class="tools"><div class="lib-head">Scan to open</div>
    <p>${hostedQR ? "Scan on any internet-connected phone. Only this encrypted photo is shared for five minutes. Anyone with the complete link can open it." : "Use your phone camera on the same trusted Wi-Fi. Open the link and hold the image to save it."}</p>
    <div class="expiry" role="status">Creating link…</div><button>Close link</button></div>`;
    host.append(panel);
    find(".exporter").inert = true;
    panel.querySelector("button")!.focus();
    const status = panel.querySelector<HTMLElement>(".expiry")!;
    panel.querySelector("button")!.onclick = () => {
      revision++;
      revoke();
      find(".exporter").inert = false;
      qr.focus();
    };
    try {
      const data = hostedQR ? await createHostedShare(payload) : await (async () => {
        const res = await fetch("/api/share", {
          method: "POST", headers, body: form,
        });
        const result = await res.json();
        if (!res.ok) throw Error(result.detail || "QR unavailable");
        return result;
      })();
      if (closed || seq !== revision) {
        void destroy(data.key);
        return;
      }
      share = data.key;
      await QRCode.toCanvas(panel.querySelector("canvas")!, data.url, {
        width: 600,
        margin: 4,
        errorCorrectionLevel: "M",
      });
      if (closed || seq !== revision) return;
      const expiry = Date.now() + data.seconds * 1000;
      const tick = () => {
        const left = Math.max(0, Math.ceil((expiry - Date.now()) / 1000));
        status.textContent = left
          ? (data.reduced ? "Smaller JPEG copy · " : "") + "Link closes in " +
            Math.floor(left / 60) +
            ":" +
            String(left % 60).padStart(2, "0")
          : "Link expired";
        if (!left) {
          clearInterval(timer);
          if (share) void destroy(share);
          share = "";
          panel.querySelector("canvas")!.hidden = true;
        }
      };
      tick();
      timer = window.setInterval(tick, 1000);
      panel.querySelector("button")!.focus();
    } catch (e) {
      status.textContent = e instanceof Error ? e.message : "QR unavailable";
    }
  };
  void refresh();
  return (k: string) => {
    const panel = host.querySelector(".qr-panel");
    if (panel) {
      if (["ok", "cancel", "camera", "play", "menu"].includes(k))
        panel.querySelector("button")!.click();
      return;
    }
    if (["cancel", "camera", "play", "menu"].includes(k)) leave();
    else if (k === "ok") download.click();
    else if (k === "wide") qr.click();
  };
}
