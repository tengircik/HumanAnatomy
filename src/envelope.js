import { Data3DTexture, RedIntegerFormat, NearestFilter } from "three";
import { gunzipSync } from "fflate";

// Match tools/envelope.py. Keep eight adjacent X samples per byte on the GPU.
export async function envelope(sex) {
  const response = await fetch("./" + sex + "-envelope.bin");
  if (!response.ok) throw Error("Skin mask unavailable");
  const bits = gunzipSync(new Uint8Array(await response.arrayBuffer()));
  if (bits.length !== 48 * 640 * 144) throw Error("Invalid skin mask");
  const texture = new Data3DTexture(bits, 48, 640, 144);
  texture.format = RedIntegerFormat;
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  function contains(point) {
    const x = Math.floor((point.x + 0.576) / 0.003),
      y = Math.floor((point.y + 0.96) / 0.003),
      z = Math.floor((point.z + 0.24) / 0.003);
    return (
      x >= 0 &&
      x < 384 &&
      y >= 0 &&
      y < 640 &&
      z >= 0 &&
      z < 144 &&
      !!(bits[(z * 640 + y) * 48 + (x >> 3)] & (128 >> (x % 8)))
    );
  }
  return { texture, contains, active: { value: false } };
}
