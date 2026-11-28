(() => {
  const nums = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const alpha = (c) => { const n = nums(c); return n.length < 3 ? 0 : n[3] ?? 1; };
  const lum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const name = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + [...e.classList].slice(0, 3).map((c) => "." + c).join("");
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
  const out = [];
  const scan = (doc, depth) => {
    const win = doc.defaultView;
    const vars = {};
    for (const el of [doc.documentElement, doc.body].filter(Boolean)) {
      const s = win.getComputedStyle(el);
      for (const p of s) if (p.startsWith("--")) { const v = s.getPropertyValue(p).trim(); if (/^(#|rgb|hsl|oklch|oklab|lab|color)/.test(v)) vars[p] = v; }
    }
    const bg = {}, text = {}, border = {}, shadow = {};
    for (const e of doc.querySelectorAll("body *")) {
      const s = win.getComputedStyle(e), r = e.getBoundingClientRect();
      if (r.width === 0 || s.display === "none" || s.visibility === "hidden") continue;
      const k = name(e);
      if (r.width * r.height >= 1500 && alpha(s.backgroundColor) > 0.3) bg[k + " " + s.backgroundColor] = (bg[k + " " + s.backgroundColor] || 0) + 1;
      if (r.width * r.height >= 1500 && s.backgroundImage !== "none" && /gradient/.test(s.backgroundImage)) bg[k + " " + s.backgroundImage.slice(0, 80)] = (bg[k + " " + s.backgroundImage.slice(0, 80)] || 0) + 1;
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const c = nums(s.color);
      if (own && c.length >= 3 && lum(c) < 0.45 && (c[3] ?? 1) > 0.3) text[k + " " + s.color] = (text[k + " " + s.color] || 0) + 1;
      for (const side of ["Top", "Right", "Bottom", "Left"]) {
        const bc = s["border" + side + "Color"];
        if (parseFloat(s["border" + side + "Width"]) > 0 && s["border" + side + "Style"] !== "none" && alpha(bc) > 0.25) border[k + " " + side + " " + bc] = (border[k + " " + side + " " + bc] || 0) + 1;
      }
      if (s.boxShadow !== "none" && /rgb\((?!0, 0, 0)/.test(s.boxShadow)) shadow[k + " " + s.boxShadow.slice(0, 80)] = 1;
    }
    out.push({
      url: doc.location.href.slice(0, 120),
      depth,
      root: win.getComputedStyle(doc.documentElement).backgroundColor,
      body: doc.body && win.getComputedStyle(doc.body).backgroundColor,
      colorVars: Object.entries(vars).slice(0, 150),
      opaqueBackgrounds: top(bg, 60),
      darkText: top(text, 40),
      opaqueBorders: top(border, 30),
      shadows: Object.keys(shadow).slice(0, 15),
    });
    for (const f of doc.querySelectorAll("iframe")) {
      try { if (f.contentDocument) scan(f.contentDocument, depth + 1); else out.push({ url: "cross-origin " + String(f.src).slice(0, 120), depth: depth + 1 }); }
      catch { out.push({ url: "cross-origin " + String(f.src).slice(0, 120), depth: depth + 1 }); }
    }
  };
  scan(document, 0);
  return JSON.stringify(out);
})()
