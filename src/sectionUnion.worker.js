import { sectionUnion } from "./sectionUnion.js";
self.onmessage = ({ data }) => {
  try {
    const result = sectionUnion(data);
    self.postMessage(result, [result.vertices.buffer]);
  } catch {
    self.postMessage({ error: true });
  }
};
