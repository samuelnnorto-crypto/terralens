import { $, save, notice } from "./ui.js";
import { parseGrid, report, palette } from "./core.js";
const canvas = $("#raster"),
  ctx = canvas.getContext("2d");
const original = await (await fetch("landsat.json")).json(),
  source = $("#source").textContent;
let grid,
  extent,
  layer = "diff",
  anchor,
  custom = false;
function setup(data, local = false) {
  grid = parseGrid(data);
  custom = local;
  const { w, h, m } = grid;
  canvas.width = w;
  canvas.height = h;
  $("#title").textContent = local
    ? "Local comparison"
    : "Cold Springs, Colorado";
  $("#meta").textContent = local
    ? "Imported scene · " + w + " × " + h
    : "Landsat 8  /  07 → 23 July 2016";
  $("#cell").textContent = m + " m / px";
  $("#source").textContent = local
    ? "Local grid · User-supplied alignment and mask"
    : source;
  $("#limit").value = 20;
  $("#cut").value = 50;
  layer = "diff";
  full();
  paint();
}
function paint() {
  const d = layer === "diff",
    swipe = layer === "swipe";
  const { w, h } = grid,
    im = ctx.createImageData(w, h);
  const cut = +$("#cut").value;
  $("#swipe").style.display = swipe ? "flex" : "none";
  $("#divider").style.display = swipe ? "block" : "none";
  $("#divider").style.left = cut + "%";
  for (let i = 0; i < grid.diff.length; i++) {
    const x = i % w,
      y = Math.floor(i / w);
    const v = grid[swipe ? (x < (w * cut) / 100 ? "a" : "b") : layer][i];
    const color =
      v === null ? ((x + y) % 4 ? [39, 57, 63] : [52, 72, 78]) : palette(v, d);
    im.data.set([...color, 255], 4 * i);
  }
  ctx.putImageData(im, 0, 0);
  $("#lo").textContent = d ? "−0.45" : "−0.20";
  $("#hi").textContent = d ? "+0.45" : "+0.90";
  $("#colors").style.background =
    "linear-gradient(to right," +
    Array.from(
      { length: 7 },
      (_, i) =>
        "rgb(" + palette(d ? i * 0.15 - 0.45 : (i * 1.1) / 6 - 0.2, d) + ")",
    ).join(",") +
    ")";
  document
    .querySelectorAll("#tabs button")
    .forEach((b) => b.setAttribute("aria-pressed", b.dataset.layer === layer));
}
const fmt = (x) => (x === null ? "—" : x.toFixed(3));
function stats() {
  const [x, y, X, Y] = extent,
    lim = +$("#limit").value / 100;
  const { n, a, b, mean, drops, ha, bins } = report(grid, extent, lim);
  $("#scope").textContent =
    X -
    x +
    1 +
    " × " +
    (Y - y + 1) +
    " pixels · " +
    n.toLocaleString("en-US") +
    " valid pairs";
  $("#stats").innerHTML = [
    ["Before NDVI", fmt(a)],
    ["After NDVI", fmt(b)],
    ["Mean change", fmt(mean)],
    ["Coverage", ((100 * n) / ((X - x + 1) * (Y - y + 1))).toFixed(1) + "%"],
  ]
    .map(([k, v]) => "<div><small>" + k + "</small><b>" + v + "</b></div>")
    .join("");
  $("#hist").innerHTML = bins
    .map(
      (v, i) =>
        '<span title="' +
        v +
        ' pixels" style="height:' +
        (100 * v) / Math.max(1, ...bins) +
        "%;background:rgb(" +
        palette((i + 0.5) / 16 - 1, true) +
        ')"></span>',
    )
    .join("");
  $("#level").textContent = lim.toFixed(2);
  $("#flagged").textContent = n
    ? drops.toLocaleString("en-US") +
      " flagged pixels · " +
      ha.toFixed(2) +
      " ha"
    : "No valid pairs in selection";
  $("#csv").disabled = !n;
}
function full() {
  extent = [0, 0, grid.w - 1, grid.h - 1];
  anchor = null;
  $("#box").style.display = "none";
  $("#marker").style.display = "none";
  $("#readout").textContent = "Drag to select an area · Click to sample";
  stats();
}
function point(e) {
  const r = canvas.getBoundingClientRect();
  return [
    [e.clientX - r.left, r.width, grid.w],
    [e.clientY - r.top, r.height, grid.h],
  ].map(([a, b, c]) => Math.max(0, Math.min(c - 1, Math.floor((a / b) * c))));
}
function inspect(e) {
  const [x, y] = point(e),
    i = y * grid.w + x;
  const coord = custom
    ? "Pixel " + x + ", " + y
    : 455670 + x * 30 + " E " + (4428450 - y * 30) + " N";
  $("#readout").textContent =
    coord +
    " · " +
    fmt(grid.a[i]) +
    " → " +
    fmt(grid.b[i]) +
    " · Δ " +
    fmt(grid.diff[i]);
  if (!anchor) return;
  const [u, v] = anchor;
  extent = [Math.min(u, x), Math.min(v, y), Math.max(u, x), Math.max(v, y)];
  const [l, t, r, b] = extent;
  const single = l === r && t === b;
  $("#box").style.display = single ? "none" : "block";
  $("#marker").style.display = single ? "block" : "none";
  Object.assign($("#marker").style, {
    left: ((x + 0.5) / grid.w) * 100 + "%",
    top: ((y + 0.5) / grid.h) * 100 + "%",
  });
  Object.assign($("#box").style, {
    left: (l / grid.w) * 100 + "%",
    top: (t / grid.h) * 100 + "%",
    width: ((r - l + 1) / grid.w) * 100 + "%",
    height: ((b - t + 1) / grid.h) * 100 + "%",
  });
  stats();
}
canvas.onpointerdown = (e) => {
  anchor = point(e);
  canvas.setPointerCapture(e.pointerId);
  inspect(e);
};
canvas.onpointermove = inspect;
canvas.onlostpointercapture = () => (anchor = null);
$("#tabs").onclick = (e) => {
  if (e.target.dataset.layer) {
    layer = e.target.dataset.layer;
    paint();
  }
};
$("#cut").oninput = paint;
$("#limit").oninput = stats;
$("#full").onclick = full;
$("#reset").onclick = () => setup(original);
$("#csv").onclick = () => {
  const [x0, y0, x1, y1] = extent,
    lim = +$("#limit").value / 100;
  const lines = ["col,row,cell_m,before,after,ndvi_delta,threshold,drop_flag"];
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = y * grid.w + x,
        d = grid.diff[i];
      if (d !== null)
        lines.push(
          [
            x,
            y,
            grid.m,
            grid.a[i],
            grid.b[i],
            d,
            lim,
            +(d <= -lim + 1e-12),
          ].join(","),
        );
    }
  save("ndvi-region.csv", lines.join("\r\n"), "text/csv");
};
$("#image").onclick = () =>
  canvas.toBlob((blob) => save("ndvi-" + layer + ".png", blob, "image/png"));
$("#import").onclick = () => {
  $("#error").textContent = "";
  $("#file").value = "";
  $("dialog").showModal();
};
$("#close").onclick = () => $("dialog").close();
$("#sample").onclick = () =>
  save("bands.json", JSON.stringify(original), "application/json");
$("#file").onchange = async (e) => {
  try {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 32000000) throw Error("Use a JSON file under 32 MB.");
    setup(JSON.parse(await f.text()), true);
    $("dialog").close();
    notice("Local grid loaded");
  } catch (err) {
    $("#error").textContent =
      "Could not load grid. " + err.message.slice(0, 100);
  }
};
setup(original);
