// User adjustments are applied after the chosen color grade, before AR overlays.
export type AdjustmentKey = "exposure" | "tint" | "warmth";
export type Adjustments = Record<AdjustmentKey, number>;
export const adjustments: Adjustments = { exposure: 0, tint: 0, warmth: 0 };
export const adjusted = () => Object.values(adjustments).some(value => value !== 0);
export function setColorAdjustment(key: AdjustmentKey, value: number) {
  if (!Number.isFinite(value)) return;
  const limit = key === "exposure" ? 6 : 100;
  adjustments[key] = Math.max(-limit, Math.min(limit, Math.round(value)));
}
export function colorGains() {
  const exposure = Math.pow(2, adjustments.exposure / 3);
  const warmth = adjustments.warmth / 100, tint = adjustments.tint / 100;
  return [exposure * (1 + .24 * warmth + .12 * tint),
    exposure * (1 - .18 * tint),
    exposure * (1 - .24 * warmth + .12 * tint)] as const;
}
// Only used when WebGL is unavailable. The normal GPU path is a uniform.
export function adjustCanvas(c: CanvasRenderingContext2D) {
  if (!adjusted()) return;
  const [r,g,b] = colorGains();
  const image = c.getImageData(0,0,c.canvas.width,c.canvas.height), d = image.data;
  for (let i=0;i<d.length;i+=4) { d[i]*=r; d[i+1]*=g; d[i+2]*=b; }
  c.putImageData(image,0,0);
}
