// The native recorder may drop frames. Normalize actual encoded timestamps,
// not just file metadata, and preserve the native capture if encoding fails.
export const VIDEO_FPS = 60;
export async function lockVideo60(original: Blob, progress: (percent: number) => void) {
  const { Input, ALL_FORMATS, BlobSource, BufferTarget, Output, Mp4OutputFormat,
    WebMOutputFormat, Conversion, EncodedPacketSink, Quality } = await import("mediabunny");
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(original) });
  try {
    const sourceVideo = await input.getPrimaryVideoTrack();
    const sourceAudio = await input.getPrimaryAudioTrack();
    if (!sourceVideo) throw Error("No video track");
    // Preserve the original container first, then try the other supported container.
    const containers = original.type.includes("mp4") ? ["mp4", "webm"] : ["webm", "mp4"];
    for (const ext of containers) {
      try {
        const target = new BufferTarget();
        const output = new Output({
          format: ext === "mp4" ? new Mp4OutputFormat() : new WebMOutputFormat(),
          target,
        });
        const conversion = await Conversion.init({
          input, output,
          video: {
            frameRate: VIDEO_FPS,
            codec: ext === "mp4" ? "avc" : "vp8",
            quality: new Quality({ bitrate: 6_000_000 }),
            forceTranscode: true,
          },
        });
        if (!conversion.isValid || conversion.discardedTracks.length)
          throw Error("Video or microphone track not supported by encoder");
        conversion.onProgress = (fraction) => progress(Math.round(fraction * 100));
        await conversion.execute();
        if (!target.buffer?.byteLength) throw Error("Empty output");
        const blob = new Blob([target.buffer], { type: "video/" + ext });
        const check = new Input({ formats: ALL_FORMATS, source: new BlobSource(blob) });
        try {
          const track = await check.getPrimaryVideoTrack();
          if (!track || (sourceAudio && !(await check.getPrimaryAudioTrack())))
            throw Error("Output missing video or audio");
          const timestamps: number[] = [];
          for await (const packet of new EncodedPacketSink(track).packets(undefined, undefined, { metadataOnly: true }))
            timestamps.push(packet.timestamp);
          timestamps.sort((a, b) => a - b);
          if (timestamps.length < 2) throw Error("Recording too short to verify frame rate");
          // WebM timestamps may be rounded to milliseconds. Allow 2ms of
          // quantization, but no missing frame slots or duplicate timestamps.
          const origin = timestamps[0];
          if (timestamps.some((t, i) => Math.abs(t - origin - i / VIDEO_FPS) > 0.002))
            throw Error("Output does not have continuous 60 FPS timestamps");
          const duration = await track.computeDuration();
          const sourceDuration = await sourceVideo.computeDuration();
          if (Math.abs(duration - sourceDuration) > 0.25)
            throw Error("Output duration differs from source");
          return blob;
        } finally { check.dispose(); }
      } catch (error) {
        console.warn("60 FPS export in " + ext + " failed", error);
      }
    }
    throw Error("60 FPS export unsupported");
  } finally { input.dispose(); }
}
