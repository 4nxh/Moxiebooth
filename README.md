# Moxie Booth · MB–01

A silver digital camera for two. Everything runs on the computer that opens the booth. A deployed copy without the local server saves captures in that browser instead.

![Camera with two tracked faces](previews/cat.png)

## Run on this computer

From the project directory, run `npm start`. Open [Moxie Booth](http://127.0.0.1:8765/) in Edge or Chrome. The command builds the React app and serves it with FastAPI on the same loopback port. Stop with Ctrl+C. The first opening plays a short dedication. If audio autoplay is blocked, the chime can wait for the first press.

**Personalize before giving it to her.** Edit [config.json](config.json) and refresh the page. HER_NAME appears after “For”. MY_MESSAGE is typed on the LCD. SPECIAL_DATE overrides today’s date on the photo and strip when enabled. Use a short value like 2026.12.18, or leave it blank for the current date. STRIP_MESSAGE is the default caption. TENTH_MESSAGE appears after the tenth individual photo. Each pose counts once. Videos and the assembled print add none. Deleting a picture does not reset the counter.

To rehearse without changing the gift counter, use `npm run test-server` and open [the separate demo](http://127.0.0.1:8769/?demo). The regular gallery and test gallery have independent counters.

## Camera tutorial

The guide opens automatically on first use in each browser. Choose Next or Back, or use the arrow keys. Skip or Escape closes it at any step. To replay, open MENU, select Camera tutorial and press SET.

## Controls

| Key | Camera | Action |
| --- | --- | --- |
| Space | Top shutter | Hold for focus, release for photo or start/stop video. Physical focus depends on camera hardware and browser support. |
| C | Red camera | Toggle photo/movie or return from playback |
| P | Playback | Open the latest capture |
| − / + | W / T | Zoom from 1× to 4×. In playback use W for thumbnails, T for magnification |
| M | MENU | Open or close settings. Also cancels an active strip after the current step |
| D | DISP | Full, minimal or hidden live indicators |
| B | BS | Browse 54 effects in six pages with W / T |
| S or ↑ | Strips | Select paper with left and right, then press SET |
| L | Frame library | Search frames and choose a layout |
| Q | Save / QR | Open export options in photo playback |
| Arrows | Dial | Browse effects and captures or navigate settings |
| Enter | SET | Confirm, toggle a setting or play/pause. Hold on an enhanced photo to see the original |
| F / Delete | Flash / trash | Toggle flash. In playback press SET to delete both versions or F to cancel |

The camera stays front-facing. Press left or right to cycle effects and see their names in the viewfinder.

![Effects](previews/grades.png)

**Strips** — Press ↑ to select a four-shot design, including seven supplied templates. Open Frame library for ten more layouts with one to six poses. Use MENU to edit the caption or disable strip mode. Release the shutter to start. Each pose has a three-second countdown. Left and right switch effects between poses. The print uses filtered originals and each individual photo is enhanced separately.

![Strip designs](previews/templates.png)

The [Stillroom v0.9.0 release](https://github.com/jzc9307/Stillroom/releases/tag/v0.9.0) provided names, numerical settings for 36 presets, layout dimensions and frame catalog data. Moxie renders its own effects and artwork for 1,266 frame variants. Results differ from Stillroom. Its application code and illustrations remain with the author under the [Stillroom license](https://github.com/jzc9307/Stillroom/blob/main/LICENSE.txt).

## Download or scan

Open playback with P. Choose a photo or strip and press Save / QR. Pick the saved print, a single pose or a four-shot strip. Older prints without pose records can be saved as a whole. To use an enhancement that finishes while the panel is open, reopen it from playback. Choose JPEG or PNG and press Download. PNG preserves the decoded pixels of a JPEG without restoring lost detail.

![Save options](previews/export.png)

For a phone, choose Show QR code and scan with the phone camera on the same trusted Wi-Fi. Tap the link, then press and hold the image to save. Anyone with the link and network access can open that image over unencrypted HTTP until you press Close link or five minutes pass. No upload to a cloud service is involved. A firewall or guest Wi-Fi isolation can block access. Use Download if the phone cannot connect.

## Deploy on Vercel

Import this repository as a Vite project. Use `npm ci` for installation, `npm run build` for the build, and `dist` as the output directory (provided in vercel.json). Do not run Python setup or npm start on Vercel.

On non-loopback domains, the app uses IndexedDB directly and never sends media to the local API. Captures are private to the current browser and origin; a Vercel preview URL has a separate gallery from the production URL. If storage is full or blocked, a capture is retained in the current tab so it can be downloaded before closing or refreshing. Browser data can be cleared or evicted, so download important media.

Python AI enhancement and local-network QR sharing remain available with npm start on the local computer only. The optional face-tracking model and WASM assets are generated by local setup; without these assets the cat effect is unavailable on static deployments.

For a hosted-mode regression check, build and run `npm run test:browser` (requires Edge or CHROME_PATH pointing to a Chromium installation).

## Setup on another computer

Install Node 22.12+ and uv. For Python users, `python -m pip install uv` is another way to install uv. Use an internet connection for setup. Allow several GB of disk space for PyTorch, libraries and model files.

```sh
npm ci
npm run setup
npm start
```

Setup creates .envcam with Python 3.12. It selects CUDA 12.8 wheels when nvidia-smi is present, CPU wheels on other Windows/Linux machines and native PyTorch on macOS. Update the NVIDIA driver if needed. [weights.py](weights.py) copies the local MediaPipe runtime and downloads the models once from their publishers. [hashes.json](hashes.json) pins their SHA-256 digests. Repeat setup if a model is missing.

## Files and privacy

- With the local server, the app saves full-size filtered JPEG originals, .enhanced.jpg copies, printed strips and MP4 or WebM videos in [gallery](gallery/). Without it, such as on a deployed static link, captures are saved in IndexedDB in the current browser on the current device. They remain available in playback after refresh, but clearing site data deletes them and they do not sync to another browser or device. AI enhancement and QR sharing still need the local server. The gallery listens on 127.0.0.1. QR sharing temporarily serves only the selected export on a separate local network port. The files are ordinary local files. Keep the folder outside cloud sync if you want it to stay exclusively on this device.
- The camera requests high-resolution video. Live rendering targets 30 fps at 1280 pixels wide, reducing shader resolution under load. Stills use the negotiated source dimensions. A denied camera switches to the sample. Reload with permission to retry. The microphone is requested for recording only. Denial produces silent video. Stop recording before closing the tab.
- [src/render.ts](src/render.ts) combines WebGL2 color processing and a transparent layer with grain, scanlines, date and artwork. [src/cat.ts](src/cat.ts) tracks up to two faces locally. Enable WebGL2 for the full effect set.
- [server.py](server.py) saves the original first. POST /enhance also accepts a clean filtered frame and an overlay. A single worker runs [enhance.py](enhance.py) using Spandrel, tiled Real-ESRGAN x4v3 downsampled to 2×, facexlib alignment, GFPGAN v1.4 at 50% blend, mild sharpening and overlay compositing. CUDA, MPS or CPU is selected at runtime. The first job includes model loading. A failed job leaves the original available. Restarting resumes pending jobs. Video bypasses AI.
- With the test server running, run `npm test` in another terminal. Tests use Edge, simulated devices and tests/gallery. They exercise capture, comparison, deletion, MP4/WebM playback, denied permissions, strip assembly, the surprise, camera layout, the frame library and exports. The QR test temporarily shares a demo photo over the local network and checks revocation.

## Demo asset

The built-in image generator created [the sample](public/demo.png) with this prompt.

> Landscape 16:9 full bleed photograph for a photo booth camera sample. Candid webcam perspective of a very cute young adult couple in their mid 20s, East Asian woman with black bob bangs, tiny red hair clip and ivory knit sweater at left, man with tousled black hair and a navy crewneck at right. Cheeks together, she is winking and smiling, he is laughing with eyes crinkled looking at her. Heads fully in frame, centrally grouped with room on both sides and headroom. Waist-up. Charming lived-in Japanese apartment with leafy plants and records on wood shelves, window with sheer curtains and late afternoon sun from left, a glowing orange globe lamp on right. Warm cream and muted greens, soft hazy vintage Japanese analog film photography, joyful, intimate, natural skin texture. No text, no UI, no borders, no devices visible.





