import { sampleHair } from "./hair.js";
import { decode } from "./decode.js";
self.onmessage = ({ data }) => {
  try {
    if (data.vertices) {
      const result = sampleHair(data);
      self.postMessage(
        result,
        Object.values(result).map((a) => a.buffer),
      );
      return;
    }
    const result = decode(data);
    self.postMessage(result, [
      result.raw.buffer,
      ...(result.normals ?? []).map((a) => a.buffer),
    ]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
