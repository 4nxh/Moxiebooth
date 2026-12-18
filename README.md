<h1 align="center">
  <img src="public/moxie-emblem.png" alt="Moxie Booth — metallic red wordmark" width="300">
</h1>
<p align="center"><strong>A little digital camera for everyday memories.</strong></p>
<p align="center">
  A Japanese retro-inspired photobooth for your browser.<br>
  Live camera effects, video, collectible photo strips and a private gallery.
</p>

<p align="center">
  <strong>Live app:</strong> <a href="https://moxiebooth.vercel.app">moxiebooth.vercel.app</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-TypeScript-20232a?style=flat-square&logo=react&logoColor=61DAFB" alt="React and TypeScript">
  <img src="https://img.shields.io/badge/Vite-Frontend-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Storage-IndexedDB-555555?style=flat-square" alt="IndexedDB">
  <img src="https://img.shields.io/badge/Hosting-Vercel-000000?style=flat-square&logo=vercel" alt="Vercel">
</p>

<p align="center">
  <a href="#getting-started">Getting started</a> ·
  <a href="#features">Features</a> ·
  <a href="#deploy-on-vercel">Deployment</a> ·
  <a href="#privacy-and-storage">Privacy</a>
</p>

<p align="center">
  <img src="previews/front.png" alt="Moxie Booth's silver compact camera interface with live viewfinder and physical-style controls" width="900">
  <br><sub>MB–01 · The camera interface, captured from the application in demo mode.</sub>
</p>

## About

Moxie Booth brings the experience of a compact digital camera into the browser. Its interface is inspired by early digital cameras, Japanese photo booths and analog film: a silver camera body, tactile controls, shutter sounds, a small LCD and a library of photographic effects.

Use your webcam to take a full-resolution still, record a short video with live effects, or create a multi-pose photo strip. Review your captures in the camera's playback mode, customize a print, and download the finished result. Everything is designed to feel like using a camera rather than navigating a conventional web dashboard.

Moxie Booth can run entirely in the browser for everyday capture and playback. An optional local Python service adds model-based image restoration, a filesystem gallery and temporary QR sharing on a trusted local network.

## Features

| Capture | Create | Keep |
| :--- | :--- | :--- |
| Full-resolution filtered photographs | 63 live effects, including 10 face lenses | Private IndexedDB gallery on hosted sites |
| 60 FPS CFR video export (supported encoders); MP4 or WebM | Vintage film, grain, light leaks and playful overlays | JPEG, PNG and native video downloads |
| Microphone audio, with silent-video fallback | 1,266 frame variants and multi-pose layouts | Playback, browsing, zoom and deletion |
| Self-timer, mirror, mobile front/rear switch, smooth hold-to-zoom (1–5×) and date stamp | Custom paper colors and strip captions | Optional local AI enhancement and QR sharing |

### Inside the booth

<table>
  <tr>
    <td width="50%"><img src="previews/more-effects.png" alt="In-app effect selection screen"><br><strong>Find your look</strong><br><sub>Browse live color grades and camera effects.</sub></td>
    <td width="50%"><img src="previews/library.png" alt="In-app frame library with layout and paper options"><br><strong>Make it a keepsake</strong><br><sub>Choose frames, layouts, themes and paper colors.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="previews/movie.png" alt="Moxie Booth recording a video using a simulated camera"><br><strong>Capture movement</strong><br><sub>Record filtered video directly from the viewfinder.</sub></td>
    <td width="50%"><img src="previews/export.png" alt="In-app photo export panel"><br><strong>Save your memories</strong><br><sub>Export an individual photo or a finished print.</sub></td>
  </tr>
</table>

<p align="center">
  <img src="previews/templates.png" alt="Photo strip template selection within Moxie Booth" width="800">
  <br><sub>Photo strips and print styles.</sub>
</p>

<sub>All interface images above are existing application screenshots from the project's preview collection, not promotional UI renders. Some screenshots use the built-in AI-generated demo photograph; others use a simulated webcam. They illustrate the interface, not real-world camera quality.</sub>

## Getting started

### Browser-only mode

Requires Node.js 22.12+ (or a newer version supported by the project's Vite release), npm, and a modern browser with camera access. No Python installation is needed for ordinary capture, playback and downloads.

```bash
git clone https://github.com/4nxh/Moxiebooth.git
cd Moxiebooth
npm ci
npm run dev
```

Open the URL printed by Vite. Allow camera access when prompted. Allow microphone access if you want audio in your recordings.

To test without a webcam, append `?demo` to the application URL. The first visit includes an interactive controls tutorial.

### Full local mode

Use this mode for the optional Python AI enhancement pipeline, local filesystem storage, face tracking assets and local-network QR sharing.

Install Node.js and [uv](https://docs.astral.sh/uv/getting-started/installation/), then run from the project directory:

```bash
npm ci
npm run setup
npm start
```

Open [http://127.0.0.1:8765](http://127.0.0.1:8765/). Setup creates a Python 3.12 virtual environment, installs dependencies and downloads the required model weights. Allow several GB of disk space and an internet connection for initial setup. GPU support depends on the operating system and installed drivers.

## Using Moxie Booth

1. Open the camera and grant permission, or use demo mode. On phones and tablets, tap the FRONT / REAR camera-switch button above the LCD. The rear camera starts unmirrored; front and rear mirror settings are remembered independently during the session. Switching is disabled while capturing or recording.
2. Pick an effect with the left/right controls or open the effect browser.
3. Release the shutter to take a photograph. Switch to movie mode to start and stop video recording.
4. Choose a frame or strip layout before capturing if you want a multi-pose print.
5. Open playback and select a capture. Use Save / QR for photographs or Save for video.

<details>
<summary><strong>Keyboard shortcuts</strong></summary>

| Key | Action |
| --- | --- |
| Space | Hold for focus; release to capture a photo or start/stop video |
| C | Switch photo/movie mode or return to camera |
| P | Open playback |
| Left / Right | Browse effects or captures |
| W / T buttons, − / + | Zoom; thumbnails or magnification in playback |
| M | Menu; cancel an active strip after the current step |
| D | Change display information |
| B | Browse the effects library |
| A | Open the AR lens page |
| S or ↑ | Choose a strip layout |
| L | Open the frame library |
| Q | Open photo export |
| Enter | Confirm or play/pause; hold to compare enhanced and original photos |
| F or Delete | Flash toggle or delete in playback |
| Escape | Cancel / return where supported |

</details>

<details>
<summary><strong>Personalize the experience</strong></summary>

On startup, the LCD powers on with the original metallic red Moxie Booth emblem, then pixel-dissolves into the existing welcome dedication. The animation respects reduced-motion preferences. Edit [config.json](config.json) to customize the opening dedication, date stamp, default strip caption and the surprise shown after the tenth individual photograph. Rebuild/redeploy for hosted changes; refresh for local server configuration changes. Each strip pose counts as one photograph. Videos and assembled prints do not count.

</details>

## Desktop camera adjustments

The circular controls to the left of the LCD appear on desktop/laptop landscape layouts (not on phones or tablets). Flash enables a full-white browser viewport immediately after the countdown and briefly illuminates the subject before the shutter captures the camera feed. It is off by default on desktop; it does not control hardware flash or change system brightness. EV +/− adjusts digital exposure in 1/3-stop increments from −2 to +2 EV. Tint and Warmth open sliders for green–magenta and cool–warm color balance, with individual reset buttons. Adjustments affect the preview, photos, video and strips; they combine with the selected film grade and are applied before AR overlays. The original mobile controls remain unchanged.

## AR face lenses

Open BS → **AR LENSES** (or press A on a keyboard). Choose Puppy, Bunny, Coquette, Sakura crown, Retro shades, Soft beauty, Alien eyes, Kiss marks or Kawaii stars. The original Cat ears remains in the first effects page. Masks follow up to two faces, move with head roll and camera zoom, and are composited into photos, videos and strips. Puppy reacts to mouth opening. Soft beauty uses localized feathered smoothing and makeup; Alien eyes magnifies the eye regions. Both front and rear cameras are supported.

MediaPipe Face Landmarker runs in the browser. The build copies its installed WASM runtime and downloads the pinned official model, verifies its SHA-256 checksum and serves it from the same origin. The model loads lazily; the first lens can take longer to start. Inference is throttled based on device speed, while the camera renderer continues updating independently. No face frames or landmarks are uploaded by the lens engine. These are custom 2D AR effects, not Snap Camera Kit or 3D masks.

## How it works

```mermaid
flowchart TD
    A[Webcam and microphone] --> B[Canvas and WebGL effects]
    B --> C[Photo or strip encoder]
    B --> D[MediaRecorder]
    C --> E{Storage mode}
    D --> E
    E -->|Hosted browser| F[IndexedDB]
    E -->|Local Python service| G[Filesystem gallery]
    G --> H[Optional AI enhancement]
    F --> I[Playback and export]
    G --> I
    H --> I
```

| Layer | Technology |
| --- | --- |
| Interface | React, TypeScript, CSS, Vite |
| Camera and effects | MediaDevices, Canvas 2D, WebGL2 |
| Video | MediaRecorder, canvas capture stream, microphone tracks |
| Browser storage | IndexedDB, Blob objects and object URLs |
| AR face tracking | MediaPipe Face Landmarker, Canvas 2D, WebGL |
| Local backend | FastAPI, Uvicorn, Python |
| Optional restoration | Real-ESRGAN, GFPGAN, Spandrel, PyTorch |
| Browser integration tests | Playwright |

The camera requests high-resolution stills and a 60 FPS-capable input. Recording temporarily requests a lower-resolution camera stream (up to 1280 × 720 or 720 × 1280) and renders at up to 60 FPS. At save time, Mediabunny normalizes video to constant 60 FPS and verifies encoded frame timestamps, preserving microphone audio when present. Browsers without compatible encoders save the original recording with an explicit notice instead of silently claiming 60 FPS. Repeated frames fill missed time slots; they cannot recover motion that a slow camera or device did not capture. Export may take longer than before, especially on mobile. Actual resolution and performance depend on the device. On the local backend, the original is saved before asynchronous enhancement; a failed enhancement leaves the original available.

## Deploy on Vercel

Import the repository into Vercel and select the **Vite** framework preset. Use the following static build settings. The media-storage improvement branch also includes a matching `vercel.json`.

| Setting | Value |
| --- | --- |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Framework | Vite |

Do not run the Python setup or `npm start` as the Vercel build command. Hosted deployments use browser storage when the local Python service is unavailable. The media-storage improvement branch makes this browser-only mode explicit and bypasses local API calls entirely.

### Hosted vs. local

| Capability | Vercel / static hosting | Local full setup |
| --- | :---: | :---: |
| Photos, video, strips | Yes | Yes |
| Playback and downloads | Yes | Yes |
| Persistent gallery | IndexedDB | Local files, with browser fallback |
| Real-ESRGAN / GFPGAN | No | Yes |
| QR sharing | Yes, after Redis setup (HTTPS) | Yes (trusted local Wi-Fi) |
| Face-tracked AR lenses | Yes, browser-based | Yes |

## Hosted QR sharing (Vercel)

Connect an **Upstash Redis** database from the Vercel Marketplace to the Moxie Booth project. Select the free plan if it suits your usage. The integration supplies `KV_REST_API_URL` and `KV_REST_API_TOKEN`; manual configuration can instead use `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Enable them for the intended deployment environment and redeploy. Never expose the token with a VITE_ prefix or commit it to GitHub.

Open playback → Save / QR → QR · Share encrypted copy. Scan from any internet-connected phone, then download the image. The selected photo is encrypted in the browser with AES-GCM; the decryption key remains in the QR URL fragment and is not sent to the storage API. The encrypted record expires automatically after five minutes. Close link attempts immediate revocation. Already downloaded copies cannot be revoked. Images above 2.5 MB are reduced to a smaller JPEG for sharing only; the original download is unchanged. Sharing is rate-limited and subject to provider quotas. For a public deployment, configure additional Vercel firewall rate limits if available.

The original trusted Wi-Fi QR feature still works in full local mode. Hosted QR requires HTTPS and the temporary Redis service; ordinary capture and downloads do not.

Run `node --test tests/qr-hosted.mjs` for the API lifecycle test (mocked Redis).

## Privacy and storage

Hosted captures are stored in the current browser on the current device. Nothing is uploaded automatically. Only when you explicitly choose hosted QR sharing is an encrypted copy of the selected image uploaded to temporary storage. Different browsers, preview URLs and production domains have separate galleries.

Browser storage can be cleared or evicted. The media-storage improvement branch adds temporary capture recovery when persistent storage is unavailable. In that case, download the capture before closing or refreshing. Download important captures regardless of storage mode.

Full local mode stores files in `gallery/` by default. QR sharing temporarily exposes only the selected image through a separate local-network server over unencrypted HTTP. Use it only on a trusted network; close the link when finished. Links expire after five minutes.

## Development

```bash
npm run build        # Type-check and build the production frontend
node tests/browser.mjs # Hosted-mode photo/video persistence and export tests
```

The browser test requires a built `dist/` directory and Edge, or a Chromium binary selected via `CHROME_PATH`.

For the full local integration suite, start the isolated test server in one terminal and run tests in another:

```bash
npm run test-server
# In a second terminal:
npm test
```

The test server uses `tests/gallery` and port 8769, independent of the normal gallery.

<details>
<summary><strong>Project structure</strong></summary>

```text
Moxiebooth/
├── src/
│   ├── main.tsx          # Camera interface
│   ├── control.ts       # Capture, recording and playback
│   ├── render.ts        # Live rendering
│   ├── effects.ts       # Visual effects
│   ├── browserGallery.ts # IndexedDB storage
│   ├── save.ts          # Photo export
│   ├── strips.ts        # Strip rendering
│   └── printLibrary.ts  # Frame and layout library
├── public/              # Static assets
├── previews/            # Application screenshots
├── tests/               # Browser integration tests
├── server.py            # Optional local API
├── enhance.py           # Optional restoration pipeline
├── sharing.py           # Temporary local QR sharing
└── package.json         # Build and development scripts
```

</details>

## Credits

Moxie Booth uses open-source browser and machine-learning libraries, including React, Vite, MediaPipe, PyTorch, Real-ESRGAN and GFPGAN.

The [Stillroom v0.9.0 release](https://github.com/jzc9307/Stillroom/releases/tag/v0.9.0) provided names, numerical settings for 36 presets, layout dimensions and frame catalog data. Moxie renders its own effects and artwork for 1,266 frame variants. Results differ from Stillroom. Its application code and illustrations remain with their author under the [Stillroom license](https://github.com/jzc9307/Stillroom/blob/main/LICENSE.txt).

The bundled [demo photograph](public/demo.png) was generated as a sample camera feed and is not a real photograph of the application's users.

---

<p align="center"><strong>MOXIE BOOTH · MB–01</strong><br><sub>Capture the moment. Keep it yours.</sub></p>
