import os, time, shutil, logging
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from threading import Lock
from fastapi import FastAPI, UploadFile, HTTPException, Request
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from sharing import router as sharing_router
import json
import re
from fastapi import Form

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(sharing_router)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=['127.0.0.1','localhost'])
folder = Path(os.environ.get('MOXIE_GALLERY', 'gallery'))
folder.mkdir(exist_ok=True)
worker = ThreadPoolExecutor(max_workers=1)
lock = Lock()

@app.middleware('http')
async def local(request: Request, next_handler):
    if request.headers.get('sec-fetch-site') in ('cross-site','same-site'):
        return Response(status_code=403)
    if request.method not in ('GET','HEAD') and request.headers.get('x-moxie') != 'local':
        return Response(status_code=403)
    response = await next_handler(request)
    response.headers['Cross-Origin-Resource-Policy'] = 'same-origin'
    response.headers['Cache-Control'] = 'no-store'
    return response

def item(path):
    enhanced = path.with_suffix('.enhanced.jpg')
    manifest = path.with_suffix('.strip.json')
    frames = json.loads(manifest.read_text()) if manifest.is_file() else None
    return dict(id=path.name, enhanced=enhanced.name if enhanced.exists() else None,
                frames=frames,
                state='failed' if path.with_suffix('.failed').exists() else
                'pending' if path.with_suffix('.pending').exists() else 'ready')

@app.get('/api/config')
def gift_config():
    return FileResponse("config.json", media_type="application/json")

@app.get('/api/gallery')
def gallery():
    return [item(p) for p in sorted(folder.iterdir(), reverse=True)
            if p.stem.isdigit() and p.suffix in ('.jpg','.mp4','.webm')]

def save(upload, ext):
    path = folder / (str(time.time_ns()) + ext)
    temp = path.with_suffix('.writing')
    with temp.open('wb') as out:
        shutil.copyfileobj(upload.file, out)
    temp.replace(path)
    return path

def develop(path):
    try:
        from enhance import restore
        result = restore(path.with_suffix('.clean'), path.with_suffix('.layer'))
        with lock:
            if path.exists():
                result.save(path.with_suffix('.result'), format='JPEG', quality=96, subsampling=0)
                path.with_suffix('.result').replace(path.with_suffix('.enhanced.jpg'))
    except Exception:
        logging.exception('Enhancement unavailable')
        with lock:
            if path.exists():
                path.with_suffix('.failed').touch()
    finally:
        for ext in ['.layer','.clean','.pending','.result']:
            path.with_suffix(ext).unlink(missing_ok=True)

@app.post('/enhance')
def photo(original: UploadFile, clean: UploadFile, layer: UploadFile):
    path = save(original, '.jpg')
    try:
        for file, ext in [(clean,'.clean'),(layer,'.layer')]:
            with path.with_suffix(ext).open('wb') as dest:
                shutil.copyfileobj(file.file, dest)
        path.with_suffix('.pending').touch()
        worker.submit(develop,path)
    except Exception:
        path.with_suffix('.failed').touch()
    with lock:
        counter = folder/'.count'
        count = int(counter.read_text()) + 1 if counter.exists() else 1
        counter.write_text(str(count))
    return dict(item(path), count=count)

@app.post('/api/video')
def movie(original: UploadFile):
    return item(save(original,'.mp4' if 'mp4' in original.content_type else '.webm'))

@app.post('/api/strip')
def strip(original: UploadFile, frames: list[str] = Form(default=[])):
    if len(frames)>6 or any(not re.fullmatch(r'[0-9]+\.jpg', name) or not (folder/name).is_file() for name in frames):
        raise HTTPException(400)
    path = save(original,'.jpg')
    path.with_suffix('.strip.json').write_text(json.dumps(frames))
    return item(path)

@app.get('/api/media/{name}')
def read(name:str):
    if not name.split('.')[0].isdigit() or name[len(name.split('.')[0]):] not in ['.jpg','.enhanced.jpg','.mp4','.webm']:
        raise HTTPException(404)
    path = folder/name
    if not path.is_file():
        raise HTTPException(404)
    return FileResponse(path)

@app.delete('/api/media/{name}')
def delete(name:str):
    with lock:
        path = folder/name
        if not name.partition('.')[0].isdigit() or name.partition('.')[2] not in ('jpg','mp4','webm'):
            raise HTTPException(404)
        for ext in [path.suffix,'.enhanced.jpg','.failed','.layer','.clean','.pending','.strip.json']:
            path.with_suffix(ext).unlink(missing_ok=True)

for pending in folder.glob('*.pending'):
    if pending.stem.isdigit():
        worker.submit(develop,pending.with_suffix('.jpg'))
if os.environ.get('MOXIE_GALLERY') == 'tests/gallery':
    @app.get('/api/testing')
    def testing():
        return True

if Path('dist').exists():
    app.mount('/',StaticFiles(directory='dist',html=True))

