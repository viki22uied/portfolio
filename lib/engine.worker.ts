import { engine, type ToEngine, type View } from "@/lib/engine";

let tell: ((message: ToEngine) => void) | undefined;
self.onmessage = ({ data }: MessageEvent<ToEngine | { canvas: OffscreenCanvas; view: View }>) => {
  if (!("canvas" in data)) return tell?.(data);
  try { tell = engine(data.canvas, (message) => self.postMessage(message), data.view); }
  catch (error) { self.postMessage({ failed: String(error) }); }
};
