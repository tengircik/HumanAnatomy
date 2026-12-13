// A sparse distance field for illustrative epicardial shading.
// Use the original positions so the pattern moves with cardiac contraction.
export function coronaryField(meshes, isVessel) {
  const bins = new Map();
  const key = (x, y, z) => x + 256 * y + 65536 * z;
  for (const m of meshes.filter((m) => isVessel(m.userData))) {
    const p = m.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i] * 1000,
        y = p[i + 1] * 1000,
        z = p[i + 2] * 1000;
      const id = key(
        Math.floor(x / 10),
        Math.floor(y / 10),
        Math.floor(z / 10),
      );
      if (!bins.has(id)) bins.set(id, []);
      bins.get(id).push(x, y, z);
    }
  }
  return (x, y, z) => {
    const a = Math.floor(x / 10),
      b = Math.floor(y / 10),
      c = Math.floor(z / 10);
    let dist = 100;
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++)
        for (let k = c - 1; k <= c + 1; k++) {
          const points = bins.get(key(i, j, k));
          if (!points) continue;
          for (let t = 0; t < points.length; t += 3) {
            dist = Math.min(
              dist,
              (points[t] - x) ** 2 +
                (points[t + 1] - y) ** 2 +
                (points[t + 2] - z) ** 2,
            );
          }
        }
    return 1 - Math.sqrt(dist) / 10;
  };
}
