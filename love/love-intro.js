// "I LOVE YOU" opening: an ASCII love letter that glows, then melts away to show the portrait.
(function () {
  const canvas = document.createElement("canvas");
  canvas.id = "love-intro";
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:10;pointer-events:none;background:#050505;";
  const ctx = canvas.getContext("2d");
  const FONT = "'Courier New', ui-monospace, Menlo, monospace";
  const SCRAMBLE = "!<>-_\\/[]{}=+*^?#%@$&01";
  const WORDS = "I LOVE YOU";
  const T_HOLD_END = 3.15, T_GONE = 4.0;
  let W = 0, H = 0, dpr = 1, glyphs = null, start = performance.now();

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Text -> grid of ascii cells, sampled from a hidden canvas.
  function buildText() {
    const w = 132, h = 26, off = document.createElement("canvas");
    off.width = w; off.height = h;
    const g = off.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 22px " + FONT;
    g.fillText(WORDS, w / 2, h / 2);
    const d = g.getImageData(0, 0, w, h).data;
    const cells = [];
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x++) {
      const v = d[(y * w + x) * 4] / 255;
      if (v > 0.22) cells.push({ c: x, r: y, v: v, n: 0 });
    }
    cells.sort((a, b) => a.c - b.c || a.r - b.r);
    cells.forEach((cell, i) => { cell.n = i; });
    return { w: w, h: h, cells: cells };
  }

  // Heart shape sampled into ascii rows.
  function buildHeart() {
    const cols = 33, rows = 15, cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = ((c + 0.5) / cols - 0.5) * 3.0;
      const y = -((r + 0.5) / rows - 0.5) * 2.6 + 0.15;
      const a = x * x + y * y - 1;
      if (a * a * a - x * x * y * y * y <= 0) {
        const edge = a * a * a - x * x * y * y * y > -0.35;
        cells.push({ c: c, r: r, edge: edge, n: 0 });
      }
    }
    cells.sort((a, b) => Math.abs(a.c - cols / 2) - Math.abs(b.c - cols / 2));
    cells.forEach((cell, i) => { cell.n = i; });
    return { cols: cols, rows: rows, cells: cells };
  }

  function draw(now) {
    const t = (now - start) / 1000;
    if (t > T_GONE) { canvas.remove(); return; }
    if (!glyphs) { resize(); glyphs = { text: buildText(), heart: buildHeart() }; }

    const fade = 1 - Math.max(0, Math.min(1, (t - T_HOLD_END) / (T_GONE - T_HOLD_END)));
    if (fade <= 0.01) { requestAnimationFrame(draw); return; }
    ctx.globalAlpha = fade;
    ctx.fillStyle = "#050505";
    ctx.clearRect(0, 0, W, H);
    ctx.fillRect(0, 0, W, H);
    const tText = glyphs.text, heart = glyphs.heart;
    const step = Math.min(W / (tText.w * 1.15), H / (tText.h * 9.5));
    const cw = step * 0.62, ch = step * 1.9;
    const ox = (W - tText.w * cw) / 2, oy = H * 0.30;

    ctx.font = "bold " + (ch * 0.95) + "px " + FONT;
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(255, 50, 110, 0.95)";
    ctx.shadowBlur = step * 1.2;
    const total = tText.cells.length || 1;
    for (let i = 0; i < total; i++) {
      const cell = tText.cells[i];
      const appear = 0.2 + (cell.n / total) * 1.2;
      if (t < appear) continue;
      let ch = cell.v > 0.62 ? "@" : cell.v > 0.4 ? "8" : "+";
      if (t - appear < 0.3) ch = SCRAMBLE[(Math.floor(t * 30 + cell.n * 7)) % SCRAMBLE.length];
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.4 - cell.c * 0.06);
      ctx.fillStyle = "hsl(" + (340 + pulse * 10) + ", 100%, " + (60 + 16 * pulse) + "%)";
      ctx.fillText(ch, ox + cell.c * cw, oy + cell.r * ch * 0.5);
    }

    const hw = Math.min(W / 60, H / 34);
    const hcw = hw * 0.62, hch = hw * 1.7;
    const hx = W / 2 - heart.cols * hcw / 2, hy = H * 0.52;
    const hTotal = heart.cells.length || 1;
    ctx.font = "bold " + (hch * 0.95) + "px " + FONT;
    for (let i = 0; i < hTotal; i++) {
      const cell = heart.cells[i];
      const appear = 1.35 + (cell.n / hTotal) * 0.95;
      if (t < appear) continue;
      let ch = cell.edge ? "~" : "@";
      if (t - appear < 0.25) ch = SCRAMBLE[(Math.floor(t * 30 + cell.n * 5)) % SCRAMBLE.length];
      const beat = 0.5 + 0.5 * Math.sin(t * 5.2);
      ctx.fillStyle = "hsl(" + (342 + beat * 8) + ", 100%, " + (58 + 18 * beat) + "%)";
      ctx.fillText(ch, hx + cell.c * hcw, hy + cell.r * hch * 0.5);
    }
    ctx.shadowBlur = 0;
    requestAnimationFrame(draw);
  }

  window.addEventListener("resize", function () { resize(); });
  document.body.appendChild(canvas);
  requestAnimationFrame(draw);

  window.addEventListener("keydown", function (e) {
    if (e.key === "r" || e.key === "R") {
      if (!canvas.isConnected) document.body.appendChild(canvas);
      start = performance.now();
    }
  });
})();
