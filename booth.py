from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageFilter, ImageEnhance

ROOT = Path(__file__).parent / 'web'


def enhance(data):
    with Image.open(BytesIO(data), formats=['JPEG']) as frame:
        if frame.size != (1280, 720):
            raise ValueError('Unexpected frame dimensions')
        enlarged = frame.convert('RGB').resize((2560, 1440), Image.Resampling.LANCZOS)
    result = ImageEnhance.Contrast(enlarged).enhance(1.025)
    result = result.filter(ImageFilter.UnsharpMask(radius=1.6, percent=65, threshold=4))
    output = BytesIO()
    result.save(output, 'JPEG', quality=95, subsampling=0)
    return output.getvalue()


class Booth(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_POST(self):
        if self.path != '/enhance' or self.headers.get('Content-Type') != 'image/jpeg':
            return self.send_error(400)
        try:
            size = int(self.headers.get('Content-Length', 0))
            if not 0 < size <= 5000000:
                return self.send_error(413)
            data = enhance(self.rfile.read(size))
        except (ValueError, OSError, Image.DecompressionBombError):
            return self.send_error(400)
        self.send_response(200)
        self.send_header('Content-Type', 'image/jpeg')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)


if __name__ == '__main__':
    print('Moxie Booth at http://127.0.0.1:8765', flush=True)
    ThreadingHTTPServer(('127.0.0.1', 8765), Booth).serve_forever()
