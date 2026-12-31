export function ndvi(red, nir) {
  return red < 0 || nir < 0 || red + nir === 0
    ? null
    : (nir - red) / (nir + red);
}
export function parseGrid(g) {
  const { width: w, height: h, metres: m } = g,
    n = w * h;
  if (
    ![w, h].every((k) => Number.isInteger(k) && k >= 1 && k <= 2048) ||
    n > 500000 ||
    !Number.isFinite(m) ||
    m <= 0 ||
    m > 10000
  )
    throw Error("Check grid size or metres per pixel.");
  for (const k of ["aRed", "aNir", "bRed", "bNir"]) {
    if (
      !Array.isArray(g[k]) ||
      g[k].length !== n ||
      !g[k].every(
        (x) => Number.isFinite(x) && (x === -1 || (x >= 0 && x <= 65535)),
      )
    )
      throw Error("Invalid band: " + k);
  }
  const a = g.aRed.map((v, i) => ndvi(v, g.aNir[i])),
    b = g.bRed.map((v, i) => ndvi(v, g.bNir[i]));
  return {
    w,
    h,
    m,
    a,
    b,
    diff: a.map((x, i) => (x === null || b[i] === null ? null : b[i] - x)),
  };
}
export function report(g, [x0, y0, x1, y1], limit) {
  let n = 0,
    a = 0,
    b = 0,
    drops = 0;
  const bins = Array(32).fill(0);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = y * g.w + x,
        d = g.diff[i];
      if (d === null) continue;
      n++;
      a += g.a[i];
      b += g.b[i];
      if (d <= -limit + 1e-12) drops++;
      bins[Math.min(31, Math.max(0, Math.floor((d + 1) * 16)))]++;
    }
  return {
    n,
    a: n ? a / n : null,
    b: n ? b / n : null,
    mean: n ? (b - a) / n : null,
    drops,
    ha: (drops * g.m * g.m) / 10000,
    bins,
  };
}
export function palette(t, change) {
  const ramp = change
    ? [
        [149, 47, 46],
        [235, 105, 60],
        [254, 188, 112],
        [214, 206, 170],
        [117, 190, 162],
        [28, 142, 133],
        [7, 82, 94],
      ]
    : [
        [100, 87, 120],
        [198, 145, 87],
        [234, 206, 138],
        [169, 193, 93],
        [76, 152, 90],
        [19, 99, 76],
        [6, 57, 52],
      ];
  const v = Math.max(
      0,
      Math.min(
        5.99999,
        change ? ((t + 0.45) / 0.9) * 6 : ((t + 0.2) / 1.1) * 6,
      ),
    ),
    i = Math.floor(v);
  return ramp[i].map((x, k) => Math.round(x + (v - i) * (ramp[i + 1][k] - x)));
}
