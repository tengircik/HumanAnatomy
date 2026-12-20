import { sampleHair } from "./hair.js";
import DecodeWorker from "./decode.worker.js?worker&inline";
import { decode } from "./decode.js";

// Share two lanes across both specimens. Queue URLs, not compressed payloads.
const lanes = Array.from({ length: 2 }, () => ({
  tail: Promise.resolve(),
  pending: 0,
}));
function unpack(lane, job) {
  if (!lane.worker) {
    try {
      lane.worker = new DecodeWorker();
    } catch {
      return job.vertices ? sampleHair(job) : decode(job);
    }
  }
  const worker = lane.worker;
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) =>
      data.error ? reject(Error(data.error)) : resolve(data);
    worker.onerror = worker.onmessageerror = () => {
      worker.terminate();
      lane.worker = null;
      reject(Error("Atlas worker unavailable"));
    };
    worker.postMessage(
      job,
      job.vertices ? [job.vertices.buffer, job.idx.buffer] : [job.data],
    );
  }).finally(() => {
    worker.onmessage = worker.onerror = worker.onmessageerror = null;
  });
}

function schedule(run) {
  const lane = lanes.reduce((a, b) => (a.pending <= b.pending ? a : b));
  lane.pending++;

  const result = lane.tail
    .then(() => run(lane))
    .finally(() => {
      lane.pending--;
    });
  lane.tail = result.then(
    () => {},
    () => {},
  );
  return result;
}

export function loadAtlas(sex, key, count) {
  const name = sex + "-" + key;
  return schedule(async (lane) => {
    const start = performance.now();
    const response = await fetch("./" + name + ".bin");
    if (!response.ok) throw Error(name);
    const data = await response.arrayBuffer();
    const fetched = performance.now();
    const spatial =
      data.byteLength > 500000 &&
      !["overview", "arms", "regions"].includes(key);
    const output = await unpack(lane, {
      data,
      spatial,
      mask: key === "envelope",
      count,
    });
    const metric = "atlas:decode:" + name;
    performance.clearMeasures(metric);
    performance.measure(metric, {
      start: fetched,
      detail: {
        fetchMs: fetched - start,
        worker: !!lane.worker,
        bytes: output.raw.byteLength,
      },
    });
    return output;
  });
}

export function loadHair(geometry, eyes, sex, styled) {
  return schedule(async (lane) => {
    const start = performance.now();
    // Transfer only copies of this surface. The live buffer also holds other meshes.
    const result = await unpack(lane, {
      vertices: geometry.attributes.position.array.slice(),
      idx: geometry.index.array.slice(),
      eyes: { x: eyes.x, y: eyes.y, z: eyes.z },
      male: sex === "m",
    });
    const metric = "atlas:hair:" + sex + (styled ? "-styled" : "");
    performance.clearMeasures(metric);
    performance.measure(metric, {
      start,
      detail: { worker: !!lane.worker, segments: result.indices.length / 2 },
    });
    return result;
  });
}
