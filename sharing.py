"""One ephemeral, read-only image link. No gallery routes on the LAN socket."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import ip_address, ip_network
import secrets
import socket
from threading import Lock, Thread, Timer
import time

from fastapi import APIRouter, HTTPException, UploadFile
from PIL import Image
from io import BytesIO

router = APIRouter()
TTL = 300
PRIVATE = tuple(map(ip_network, ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")))
guard = Lock()
active = None


def local_ip():
    # A UDP connect selects the route without sending a packet.
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        sock.connect(("192.0.2.1", 9))
        ip = sock.getsockname()[0]
    if not any(ip_address(ip) in block for block in PRIVATE):
        raise OSError("No private IPv4 route")
    return ip


class ImageHandler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def setup(self):
        super().setup()
        self.connection.settimeout(10)

    def do_GET(self):
        server = self.server
        if (time.monotonic() >= server.expires or
                self.headers.get("Host") != server.host or
                not secrets.compare_digest(self.path.encode(), server.link.encode())):
            self.send_error(404)
            return
        data = server.payload
        self.send_response(200)
        self.send_header("Content-Type", server.mime)
        self.send_header("Content-Disposition", f'inline; filename="Moxie.{server.ext}"')
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
        self.end_headers()
        if self.command == "GET":
            self.wfile.write(data)

    do_HEAD = do_GET


def close_locked():
    global active
    if active is not None:
        active.timer.cancel()
        active.expires = 0
        active.shutdown()
        active.server_close()
        active.payload = b""
        active = None


@router.delete("/api/share/{key}")
def revoke(key: str):
    with guard:
        if active is not None and active.key == key:
            close_locked()
    return {"closed": True}


@router.post("/api/share")
def publish(image: UploadFile):
    global active
    data = image.file.read(64 * 1024 * 1024 + 1)
    if len(data) > 64 * 1024 * 1024:
        raise HTTPException(413, "Image too large for QR. Try JPEG.")
    try:
        with Image.open(BytesIO(data), formats=["JPEG", "PNG"]) as opened:
            ext = "jpg" if opened.format == "JPEG" else "png"
            opened.verify()
    except (ValueError, SyntaxError, OSError, Image.DecompressionBombError):
        raise HTTPException(400, "Invalid image")
    with guard:
        close_locked()
        try:
            ip = local_ip()
            server = ThreadingHTTPServer((ip, 0), ImageHandler)
        except OSError:
            raise HTTPException(503, "Connect to a trusted local Wi-Fi network and retry.")
        server.key = secrets.token_urlsafe(24)
        server.link = f"/{server.key}/Moxie.{ext}"
        server.host = f"{ip}:{server.server_port}"
        server.ext = ext
        server.mime = "image/jpeg" if ext == "jpg" else "image/png"
        server.payload = data
        server.expires = time.monotonic() + TTL
        server.timer = Timer(TTL, revoke, args=(server.key,))
        server.timer.daemon = True
        active = server
        Thread(target=server.serve_forever, args=(0.1,), daemon=True).start()
        server.timer.start()
        return {"url": f"http://{server.host}{server.link}", "key": server.key, "seconds": TTL}
