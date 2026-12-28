// =========================================================
//  Detailed holiday scenery (Settings → Holiday look → Detailed).
//  Each function draws into the #fxScene layer. The simple
//  versions live in FX inside app.js.
// =========================================================
(() => {
  "use strict";

  const R = (min, max) => min + Math.random() * (max - min);
  const RI = (min, max) => Math.floor(R(min, max + 1));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const f = (n) => Math.round(n * 10) / 10;

  // ---------- DOM helpers ----------
  function node(parent, className, vars = {}, html = "") {
    const el = document.createElement("div");
    el.className = className;
    Object.entries(vars).forEach(([name, value]) => el.style.setProperty(name, value));
    if (html) el.innerHTML = html;
    parent.appendChild(el);
    return el;
  }

  function svgLayer(parent, className, viewBox, inner, aspect = "xMidYMax slice") {
    parent.insertAdjacentHTML("beforeend",
      `<svg class="${className}" viewBox="${viewBox}" preserveAspectRatio="${aspect}" aria-hidden="true">${inner}</svg>`);
    return parent.lastElementChild;
  }

  function fall(parent, className, { size, dur, dx = R(-60, 60), rot = R(-180, 180) }, html = "") {
    return node(parent, `fx-fall ${className}`, {
      left: `${R(0, 100)}%`, "--y": `${R(0, 96)}%`, "--s": `${size}px`, "--dur": `${dur}s`,
      "--delay": `${-R(0, dur)}s`, "--dx": `${dx}px`, "--rot": `${rot}deg`
    }, html);
  }

  function rise(parent, className, { size, dur, height = 110, left = R(0, 100), dx = R(-50, 50) }, html = "") {
    return node(parent, `fx-rise ${className}`, {
      left: `${left}%`, "--yb": `${R(0, height * 0.8)}vh`, "--s": `${size}px`, "--dur": `${dur}s`,
      "--delay": `${-R(0, dur)}s`, "--dx": `${dx}px`, "--h": `${-height}vh`
    }, html);
  }

  function stars(parent, count, maxTop) {
    for (let i = 0; i < count; i += 1) {
      node(parent, "star", { left: `${R(0, 100)}%`, top: `${R(0, maxTop)}%`, "--delay": `${-R(0, 4)}s` });
    }
  }

  // A sagging wire across the top with things hanging from it.
  function wire(parent, count, hang) {
    const points = [];
    for (let i = 0; i <= count; i += 1) {
      const x = (i / count) * 100;
      const y = 6 + 26 * Math.sin(Math.PI * ((i % 7) / 7));
      points.push(`${f(x)},${f(y)}`);
      if (i > 0 && i < count) hang(x, y, i);
    }
    svgLayer(parent, "fx-wire", "0 0 100 70", `<path d="M${points.join(" L")}"/>`, "none");
  }

  // ---------- Shape helpers ----------
  function starPath(cx, cy, outer, inner, points = 5) {
    let d = "";
    for (let i = 0; i < points * 2; i += 1) {
      const r = i % 2 ? inner : outer;
      const a = -Math.PI / 2 + (i * Math.PI) / points;
      d += `${i ? "L" : "M"}${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
    }
    return `${d}Z`;
  }

  function bezier(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
    ];
  }

  function daisy(x, y, r, petal = "#ffffff", center = "#ffcc33") {
    let s = "";
    for (let i = 0; i < 8; i += 1) {
      s += `<ellipse cx="${f(x)}" cy="${f(y - r * 0.6)}" rx="${f(r * 0.28)}" ry="${f(r * 0.6)}" fill="${petal}" transform="rotate(${i * 45} ${f(x)} ${f(y)})"/>`;
    }
    return `${s}<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.35)}" fill="${center}"/>`;
  }

  // ===================== Christmas =====================
  function pine(x, base, h, fill, snow) {
    const tiers = [[0, 0.42, 0.17], [0.22, 0.7, 0.25], [0.45, 0.95, 0.33]];
    let s = `<rect x="${f(x - h * 0.04)}" y="${f(base - h * 0.08)}" width="${f(h * 0.08)}" height="${f(h * 0.08)}" fill="#2a1c14"/>`;
    tiers.forEach(([a, b, w]) => {
      const ay = base - h + a * h, by = base - h + b * h, hw = w * h;
      s += `<polygon points="${f(x)},${f(ay)} ${f(x - hw)},${f(by)} ${f(x + hw)},${f(by)}" fill="${fill}"/>`;
      if (snow) {
        const cy = ay + (by - ay) * 0.4, cw = hw * 0.4;
        s += `<polygon points="${f(x)},${f(ay)} ${f(x - cw)},${f(cy)} ${f(x - cw * 0.4)},${f(cy - 3)} ${f(x)},${f(cy + 2)} ${f(x + cw * 0.5)},${f(cy - 2)} ${f(x + cw)},${f(cy)}" fill="${snow}"/>`;
      }
    });
    return s;
  }

  function present(x, base, w, h, color, ribbon) {
    return `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" rx="2" fill="${color}"/>
      <rect x="${x + w / 2 - 3}" y="${base - h}" width="6" height="${h}" fill="${ribbon}"/>
      <rect x="${x}" y="${base - h * 0.62}" width="${w}" height="5" fill="${ribbon}"/>
      <path d="M${x + w / 2} ${base - h} q -10 -12 -14 -2 q 6 4 14 2 q 10 -12 14 -2 q -6 4 -14 2" fill="none" stroke="${ribbon}" stroke-width="3"/>`;
  }

  function christmasTree(x, base, h) {
    const tiers = [[0, 0.34, 0.15], [0.18, 0.56, 0.23], [0.38, 0.78, 0.31], [0.58, 0.94, 0.39]];
    let s = `<rect x="${f(x - h * 0.045)}" y="${f(base - h * 0.08)}" width="${f(h * 0.09)}" height="${f(h * 0.08)}" fill="#4a2c1a"/>`;
    const shapes = tiers.map(([a, b, w]) => {
      const ay = base - h + a * h, by = base - h + b * h, hw = w * h;
      s += `<path d="M${f(x)} ${f(ay)} Q ${f(x - hw * 0.45)} ${f(by - (by - ay) * 0.35)} ${f(x - hw)} ${f(by)} Q ${f(x)} ${f(by + 12)} ${f(x + hw)} ${f(by)} Q ${f(x + hw * 0.45)} ${f(by - (by - ay) * 0.35)} ${f(x)} ${f(ay)}Z" fill="url(#xTree)"/>`;
      return [ay, by, hw];
    });
    shapes.forEach(([ay, by, hw]) => {
      s += `<path d="M${f(x - hw * 0.6)} ${f(ay + (by - ay) * 0.5)} Q ${f(x)} ${f(by + 6)} ${f(x + hw * 0.85)} ${f(by - 10)}" fill="none" stroke="#f5c542" stroke-width="2.5" opacity=".85"/>`;
    });
    const colors = ["#e63946", "#f5c542", "#4dabff", "#ff7ae0", "#ffffff"];
    for (let i = 0; i < 30; i += 1) {
      const [ay, by, hw] = pick(shapes);
      const t = R(0.3, 0.95);
      const y = ay + (by - ay) * t;
      const half = hw * t * 0.82;
      const ox = x + R(-half, half);
      const r = R(4, 7);
      s += `<g class="d-ornament" style="--delay:${-R(0, 3).toFixed(1)}s"><circle cx="${f(ox)}" cy="${f(y)}" r="${f(r)}" fill="${pick(colors)}"/><circle cx="${f(ox - r * 0.3)}" cy="${f(y - r * 0.3)}" r="${f(r * 0.3)}" fill="#fff" opacity=".7"/></g>`;
    }
    s += `<circle cx="${x}" cy="${f(base - h - 4)}" r="34" fill="url(#xGlow)"/>`;
    s += `<path class="d-treestar" d="${starPath(x, base - h - 4, 20, 8.5)}" fill="#ffd84d"/>`;
    s += present(x - 78, base, 46, 34, "#e63946", "#f5c542") + present(x + 36, base, 40, 30, "#4dabff", "#ffffff") + present(x - 22, base + 4, 32, 24, "#7b2cbf", "#f5c542");
    return s;
  }

  function cottage(x, y) {
    let smoke = "";
    for (let i = 0; i < 4; i += 1) smoke += `<circle class="d-smoke" cx="${x + 46}" cy="${y - 150}" r="${7 + i * 2}" fill="#cfd8e3" style="--delay:${-i * 1.25}s"/>`;
    return `<circle cx="${x}" cy="${y - 40}" r="130" fill="url(#xGlow)"/>
      <rect x="${x + 38}" y="${y - 138}" width="16" height="42" fill="#3a2a22"/>
      <rect x="${x + 35}" y="${y - 142}" width="22" height="7" fill="#eef4f9"/>${smoke}
      <rect x="${x - 70}" y="${y - 82}" width="140" height="82" fill="#5a3726"/>
      <polygon points="${x - 88},${y - 80} ${x},${y - 142} ${x + 88},${y - 80}" fill="#2e1e17"/>
      <polygon points="${x - 94},${y - 78} ${x},${y - 148} ${x + 94},${y - 78} ${x + 84},${y - 72} ${x},${y - 134} ${x - 84},${y - 72}" fill="#f2f6fa"/>
      <rect class="d-window" x="${x - 55}" y="${y - 62}" width="30" height="26" fill="#ffcf73"/>
      <rect class="d-window" x="${x + 25}" y="${y - 62}" width="30" height="26" fill="#ffcf73" style="animation-delay:-1.3s"/>
      <path d="M${x - 40} ${y - 62}v26M${x - 55} ${y - 49}h30M${x + 40} ${y - 62}v26M${x + 25} ${y - 49}h30" stroke="#5a3726" stroke-width="3"/>
      <rect x="${x - 14}" y="${y - 44}" width="28" height="44" fill="#3a2117"/>
      <circle cx="${x}" cy="${y - 30}" r="8" fill="none" stroke="#2f7a4a" stroke-width="4"/>
      <circle cx="${x}" cy="${y - 23}" r="2.5" fill="#e63946"/>
      <rect x="${x - 74}" y="${y - 4}" width="148" height="8" rx="4" fill="#f2f6fa"/>`;
  }

  function snowman(x, base) {
    return `<ellipse cx="${x}" cy="${base + 4}" rx="48" ry="8" fill="#9fb3c8" opacity=".5"/>
      <circle cx="${x}" cy="${base - 32}" r="36" fill="#f7fbff" stroke="#d4e1ee" stroke-width="2"/>
      <circle cx="${x}" cy="${base - 88}" r="26" fill="#f7fbff" stroke="#d4e1ee" stroke-width="2"/>
      <circle cx="${x}" cy="${base - 130}" r="19" fill="#f7fbff" stroke="#d4e1ee" stroke-width="2"/>
      <path d="M${x - 24} ${base - 92} L${x - 64} ${base - 118} M${x - 50} ${base - 109} l-6 -12 M${x + 24} ${base - 92} L${x + 64} ${base - 120} M${x + 52} ${base - 112} l8 -10" stroke="#5a3a22" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${x - 6}" cy="${base - 134}" r="2.6" fill="#222"/><circle cx="${x + 6}" cy="${base - 134}" r="2.6" fill="#222"/>
      <polygon points="${x},${base - 128} ${x + 20},${base - 125} ${x},${base - 122}" fill="#ff8c1a"/>
      <circle cx="${x - 7}" cy="${base - 119}" r="1.6" fill="#222"/><circle cx="${x}" cy="${base - 117}" r="1.6" fill="#222"/><circle cx="${x + 7}" cy="${base - 119}" r="1.6" fill="#222"/>
      <rect x="${x - 25}" y="${base - 114}" width="50" height="10" rx="5" fill="#e63946"/>
      <rect x="${x + 8}" y="${base - 110}" width="10" height="28" rx="3" fill="#c92a37" transform="rotate(12 ${x + 13} ${base - 110})"/>
      <circle cx="${x}" cy="${base - 94}" r="2.8" fill="#222"/><circle cx="${x}" cy="${base - 80}" r="2.8" fill="#222"/><circle cx="${x}" cy="${base - 46}" r="2.8" fill="#222"/>
      <rect x="${x - 25}" y="${base - 150}" width="50" height="6" fill="#1b1b1b"/>
      <rect x="${x - 16}" y="${base - 176}" width="32" height="28" fill="#1b1b1b"/>
      <rect x="${x - 16}" y="${base - 156}" width="32" height="5" fill="#e63946"/>`;
  }

  function christmasLights(el) {
    const colors = ["#ff4d4d", "#ffd23f", "#3ddc84", "#4dabff", "#ff7ae0"];
    wire(el, Math.max(14, Math.round(window.innerWidth / 55)), (x, y, i) => {
      node(el, "fx-bulb", { left: `${x}%`, top: `${y + 1}px`, "--c": colors[i % colors.length], "--delay": `${-(i % 5) * 0.35}s` });
    });
  }

  function christmas(el) {
    stars(el, 70, 50);
    node(el, "d-moon");
    christmasLights(el);
    let far = "", mid = "";
    for (let i = 0; i < 36; i += 1) far += pine(R(0, 1600), R(182, 206), R(34, 62), "#1e3a33", "#cfe0ea");
    for (let i = 0; i < 12; i += 1) {
      const x = pick([R(20, 600), R(880, 1060), R(1300, 1590)]);
      mid += pine(x, R(240, 258), R(80, 120), "#15291f", "#e9f1f7");
    }
    svgLayer(el, "d-ground", "0 0 1600 400", `
      <defs>
        <linearGradient id="xSnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f8fc"/><stop offset="1" stop-color="#c3d2e2"/></linearGradient>
        <linearGradient id="xTree" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f7a4a"/><stop offset="1" stop-color="#123d26"/></linearGradient>
        <radialGradient id="xGlow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      </defs>
      <path d="M0 215 Q 220 150 440 195 T 880 175 T 1320 190 T 1600 165 V400 H0Z" fill="#6e88a3" opacity=".6"/>
      ${far}
      <path d="M0 262 Q 320 205 660 252 T 1240 238 T 1600 252 V400 H0Z" fill="#a9bed2"/>
      ${mid}
      ${cottage(1180, 250)}
      <path d="M0 322 Q 400 282 800 312 T 1600 302 V400 H0Z" fill="url(#xSnow)"/>
      ${christmasTree(290, 338, 270)}
      ${snowman(1430, 336)}`);
    for (let i = 0; i < 60; i += 1) fall(el, "fx-snow", { size: R(1.5, 3), dur: R(14, 24), dx: R(-40, 40) });
    for (let i = 0; i < 45; i += 1) fall(el, "fx-snow", { size: R(3, 5), dur: R(9, 15), dx: R(-70, 70) });
    for (let i = 0; i < 14; i += 1) fall(el, "fx-snow d-near", { size: R(7, 11), dur: R(6, 10), dx: R(-90, 90) });
  }

  // ===================== New Year =====================
  function skyline() {
    let s = "";
    let x = -10;
    while (x < 1610) {
      const w = R(40, 110), h = R(60, 210), y = 300 - h;
      const shade = pick(["#0b1233", "#0e1640", "#0a0f2b"]);
      s += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${shade}"/>`;
      if (Math.random() < 0.25) s += `<polygon points="${f(x)},${f(y)} ${f(x + w / 2)},${f(y - R(14, 40))} ${f(x + w)},${f(y)}" fill="${shade}"/>`;
      for (let wy = y + 10; wy < 286; wy += 17) {
        for (let wx = x + 7; wx < x + w - 9; wx += 13) {
          if (Math.random() < 0.3) {
            const twinkle = Math.random() < 0.12 ? ` class="d-twinkle" style="--delay:${-R(0, 4).toFixed(1)}s"` : "";
            s += `<rect${twinkle} x="${f(wx)}" y="${f(wy)}" width="6" height="9" fill="${Math.random() < 0.8 ? "#ffd98a" : "#9fd3ff"}"/>`;
          }
        }
      }
      x += w + R(2, 10);
    }
    s += `<rect x="1176" y="40" width="8" height="260" fill="#0b1233"/><ellipse cx="1180" cy="118" rx="20" ry="10" fill="#0b1233"/><rect x="1179" y="8" width="2" height="34" fill="#0b1233"/><circle class="d-beacon" cx="1180" cy="8" r="3.5" fill="#ff3b3b"/>`;
    return s;
  }

  function fireworks(el) {
    stars(el, 80, 55);
    const colors = ["#ffd166", "#ef476f", "#06d6a0", "#4dabff", "#ff7ae0", "#ffffff", "#ffa94d"];
    for (let i = 0; i < 8; i += 1) {
      const top = R(8, 40), dur = R(3.4, 4.8);
      const fw = node(el, "d-fw", {
        left: `${R(8, 92)}%`, top: `${top}%`, "--c": pick(colors), "--c2": pick(colors),
        "--r": `${R(90, 170)}px`, "--dur": `${dur}s`, "--delay": `${-R(0, dur)}s`, "--launch": `${100 - top}vh`
      });
      node(fw, "d-fwtrail");
      node(fw, "d-fwflash");
      for (let p = 0; p < 28; p += 1) node(fw, "d-fwspark", { "--a": `${(p * 360) / 28 + R(-4, 4)}deg`, "--k": R(0.75, 1).toFixed(2) });
      for (let p = 0; p < 14; p += 1) node(fw, "d-fwspark inner", { "--a": `${(p * 360) / 14}deg`, "--k": "0.5" });
    }
    let shimmer = "";
    for (let i = 0; i < 22; i += 1) {
      shimmer += `<rect class="d-shimmer" x="${f(R(0, 1560))}" y="${f(R(306, 396))}" width="${f(R(20, 90))}" height="1.6" fill="#ffd98a" opacity=".45" style="--delay:${-R(0, 3).toFixed(1)}s"/>`;
    }
    svgLayer(el, "d-ground", "0 0 1600 400", `
      <defs>
        <linearGradient id="nyWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141d4d"/><stop offset="1" stop-color="#03050d"/></linearGradient>
        <clipPath id="nyClip"><rect x="0" y="300" width="1600" height="100"/></clipPath>
      </defs>
      <g id="nyCity">${skyline()}</g>
      <rect x="0" y="300" width="1600" height="100" fill="url(#nyWater)"/>
      <g clip-path="url(#nyClip)" opacity=".28"><use href="#nyCity" transform="translate(0 600) scale(1 -1)"/></g>
      ${shimmer}`);
    for (let i = 0; i < 40; i += 1) fall(el, "fx-gold", { size: R(2, 4), dur: R(8, 14) });
  }

  // ===================== Chinese New Year =====================
  function plumBranch() {
    let s = `<g fill="none" stroke="#3a1d12" stroke-linecap="round">
      <path d="M-10 430 C 60 360 90 300 170 260 S 300 180 360 120" stroke-width="12"/>
      <path d="M170 262 C 200 230 230 230 270 236" stroke-width="6"/>
      <path d="M262 198 C 252 150 270 110 300 80" stroke-width="6"/>
      <path d="M92 330 C 62 290 72 250 40 210" stroke-width="7"/>
      <path d="M330 142 C 380 142 420 122 452 90" stroke-width="5"/>
      <path d="M120 300 C 140 280 160 290 190 300" stroke-width="4"/>
    </g>`;
    const spots = [[360, 120], [300, 80], [270, 236], [452, 90], [40, 210], [205, 245], [322, 146], [120, 302], [232, 206], [410, 114], [62, 262], [290, 118], [190, 300], [150, 282]];
    spots.forEach(([x, y]) => {
      const r = R(11, 17);
      const color = pick(["#ffd1dc", "#ffb3c6", "#ffffff", "#ff8fab"]);
      for (let i = 0; i < 5; i += 1) {
        const a = (i * 72 - 90) * (Math.PI / 180);
        s += `<circle cx="${f(x + Math.cos(a) * r * 0.55)}" cy="${f(y + Math.sin(a) * r * 0.55)}" r="${f(r * 0.5)}" fill="${color}"/>`;
      }
      s += `<circle cx="${x}" cy="${y}" r="${f(r * 0.28)}" fill="#f5c542"/>`;
    });
    [[350, 104], [215, 228], [100, 240], [440, 100], [250, 176]].forEach(([x, y]) => {
      s += `<circle cx="${x}" cy="${y}" r="4.5" fill="#e0457b"/>`;
    });
    return s;
  }

  const CLOUD_SVG = `<svg viewBox="0 0 200 80" aria-hidden="true"><g fill="none" stroke="#ffcc33" stroke-width="3" stroke-linecap="round">
    <path d="M20 62 Q 0 60 8 44 Q 14 30 32 36 Q 40 14 66 22 Q 84 6 106 22 Q 130 12 140 34 Q 168 28 172 48 Q 196 52 184 64 Z"/>
    <path d="M60 48 q 10 -14 24 -4 q -10 4 -6 12"/><path d="M118 46 q 12 -12 24 0 q -8 2 -4 10"/></g></svg>`;

  function cny(el) {
    const count = Math.max(4, Math.round(window.innerWidth / 280));
    for (let i = 0; i < count; i += 1) {
      node(el, "d-lantern", {
        left: `${((i + 0.5) / count) * 100}%`, "--len": `${R(24, 120)}px`, "--s": `${R(58, 86)}px`, "--delay": `${-R(0, 4)}s`
      }, '<div class="d-lcap"></div><div class="d-lbody"><span>福</span></div><div class="d-lcap"></div><div class="d-ltassel"></div>');
    }
    const crackers = (side) => {
      let html = "";
      for (let i = 0; i < 11; i += 1) html += `<i style="--o:${i % 2 ? 6 : -6}px;--rr:${i % 2 ? 12 : -12}deg"></i>`;
      node(el, `d-crackers ${side}`, {}, html);
    };
    crackers("left");
    crackers("right");
    for (let i = 0; i < 3; i += 1) {
      node(el, "d-goldcloud", { "--x": `${R(0, 80)}vw`, top: `${R(18, 55)}%`, "--s": R(0.8, 1.4).toFixed(2), "--dur": `${R(60, 90)}s`, "--delay": `${-R(0, 90)}s` }, CLOUD_SVG);
    }
    svgLayer(el, "d-corner bl", "0 0 520 420", plumBranch(), "xMinYMax meet");
    svgLayer(el, "d-corner br", "0 0 520 420", plumBranch(), "xMinYMax meet");
    for (let i = 0; i < 40; i += 1) fall(el, "fx-gold", { size: R(2, 5), dur: R(7, 14) });
    for (let i = 0; i < 16; i += 1) fall(el, "fx-petal", { size: R(6, 10), dur: R(10, 18) });
    for (let i = 0; i < 4; i += 1) fall(el, "fx-glyph", { size: R(22, 30), dur: R(14, 24), rot: R(-40, 40) }, "🧧");
  }

  // ===================== Valentine's =====================
  function hearts(el) {
    for (let i = 0; i < 22; i += 1) {
      node(el, "d-bokeh", {
        left: `${R(0, 100)}%`, top: `${R(0, 100)}%`, "--s": `${R(40, 170)}px`,
        "--dur": `${R(14, 26)}s`, "--delay": `${-R(0, 26)}s`, "--dx": `${R(-80, 80)}px`, "--dy": `${R(-60, 60)}px`
      });
    }
    const colors = ["#ff4d6d", "#ff8fab", "#ffffff", "#c9184a", "#ffb3c6"];
    wire(el, Math.max(14, Math.round(window.innerWidth / 60)), (x, y, i) => {
      node(el, "d-hangheart", { left: `${x}%`, top: `${y + 2}px`, "--hc": colors[i % colors.length], "--s": "14px", "--delay": `${-i * 0.3}s` }, '<div class="d-heart"></div>');
    });
    for (let i = 0; i < 26; i += 1) {
      const size = R(14, 42);
      rise(el, `d-heartwrap${size < 20 ? " d-far" : ""}`, { size, dur: R(10, 20) },
        `<div class="d-sway" style="--sd:${R(2.5, 4.5).toFixed(1)}s"><div class="d-heart" style="--hc:${pick(colors)}"></div></div>`);
    }
    for (let i = 0; i < 18; i += 1) {
      fall(el, "d-petalwrap", { size: R(12, 20), dur: R(10, 18) }, `<div class="d-rosepetal" style="--td:${R(2, 4).toFixed(1)}s"></div>`);
    }
  }

  // ===================== Lieldienas (Easter) =====================
  function egg(x, y, s) {
    const fill = pick(["url(#eStripe)", "url(#eDots)", "url(#eZig)", "url(#eOnion)", "url(#eOnion)", "url(#ePink)"]);
    let leaf = "";
    if (fill === "url(#eOnion)") {
      leaf = `<path d="M${f(x)} ${f(y + s * 0.5)} C ${f(x - s * 0.5)} ${f(y)} ${f(x - s * 0.2)} ${f(y - s * 0.6)} ${f(x)} ${f(y - s * 0.7)} C ${f(x + s * 0.2)} ${f(y - s * 0.6)} ${f(x + s * 0.5)} ${f(y)} ${f(x)} ${f(y + s * 0.5)}Z" fill="#f6e3c8" opacity=".65"/>
        <path d="M${f(x)} ${f(y + s * 0.5)} V ${f(y - s * 0.6)}" stroke="#8a3a17" stroke-width="1.2"/>`;
    }
    return `<g transform="rotate(${f(R(-18, 18))} ${f(x)} ${f(y)})">
      <ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s * 0.74)}" ry="${f(s)}" fill="${fill}"/>${leaf}
      <ellipse cx="${f(x - s * 0.25)}" cy="${f(y - s * 0.4)}" rx="${f(s * 0.18)}" ry="${f(s * 0.28)}" fill="#fff" opacity=".45"/></g>`;
  }

  function tulip(x, y) {
    const color = pick(["#ff5d73", "#ffcc33", "#ff8fab", "#ff7a3d"]);
    return `<path d="M${f(x)} ${f(y)} Q ${f(x + 3)} ${f(y - 18)} ${f(x)} ${f(y - 34)}" stroke="#3f8f2e" stroke-width="2.5" fill="none"/>
      <path d="M${f(x)} ${f(y - 8)} q -12 -8 -10 -22 q 8 6 10 18" fill="#4fa53a"/>
      <path d="M${f(x - 8)} ${f(y - 46)} L ${f(x - 8)} ${f(y - 34)} Q ${f(x)} ${f(y - 26)} ${f(x + 8)} ${f(y - 34)} L ${f(x + 8)} ${f(y - 46)} L ${f(x + 4)} ${f(y - 40)} L ${f(x)} ${f(y - 48)} L ${f(x - 4)} ${f(y - 40)} Z" fill="${color}"/>`;
  }

  function pussyWillow() {
    const stems = [
      [[1590, 410], [1560, 300], [1540, 200], [1500, 90]],
      [[1580, 410], [1530, 320], [1480, 260], [1430, 170]],
      [[1600, 400], [1605, 300], [1592, 220], [1570, 120]]
    ];
    let s = "";
    stems.forEach(([p0, p1, p2, p3]) => {
      s += `<path d="M${p0} C ${p1} ${p2} ${p3}" stroke="#6b3e26" stroke-width="3" fill="none"/>`;
      for (let t = 0.18; t < 1; t += 0.09) {
        const [x, y] = bezier(p0, p1, p2, p3, t);
        const [x2, y2] = bezier(p0, p1, p2, p3, Math.min(1, t + 0.01));
        const angle = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI + 90;
        const side = Math.round(t * 20) % 2 ? 1 : -1;
        const bx = x + side * 5, by = y;
        s += `<g transform="rotate(${f(angle + side * 25)} ${f(bx)} ${f(by)})"><ellipse cx="${f(bx)}" cy="${f(by)}" rx="5.5" ry="9" fill="#efece6" stroke="#cdc6b9" stroke-width="1"/><ellipse cx="${f(bx)}" cy="${f(by + 7)}" rx="3" ry="3" fill="#7a4a2e"/></g>`;
      }
    });
    return s;
  }

  function birchWithSwing() {
    let s = `<path d="M212 340 C 216 250 222 160 228 60 L 240 60 C 240 160 244 250 250 340 Z" fill="#f4f1ea" stroke="#d9d4c8" stroke-width="1.5"/>`;
    for (let i = 0; i < 16; i += 1) {
      const y = R(70, 330);
      const left = 212 + ((340 - y) / 280) * 16;
      s += `<path d="M${f(left + R(0, 8))} ${f(y)} h ${f(R(6, 14))}" stroke="#2b2b2b" stroke-width="${f(R(2, 4))}" stroke-linecap="round"/>`;
    }
    s += `<g stroke="#3b3b3b" fill="none" stroke-linecap="round">
      <path d="M236 140 C 280 130 330 122 400 112" stroke-width="5"/>
      <path d="M232 100 C 200 80 180 70 150 50" stroke-width="4"/>
      <path d="M238 182 C 270 176 300 180 330 192" stroke-width="3"/></g>`;
    for (let i = 0; i < 46; i += 1) {
      s += `<circle cx="${f(R(110, 430))}" cy="${f(R(18, 120))}" r="${f(R(14, 30))}" fill="${pick(["#b6e07a", "#9bd160", "#cbeaa0", "#86c24f"])}" opacity=".85"/>`;
    }
    s += `<g class="d-swing" style="transform-origin:355px 117px">
      <line x1="332" y1="120" x2="336" y2="246" stroke="#8a6a44" stroke-width="2.5"/>
      <line x1="378" y1="114" x2="374" y2="246" stroke="#8a6a44" stroke-width="2.5"/>
      <rect x="322" y="244" width="66" height="9" rx="3" fill="#a0522d"/></g>`;
    return s;
  }

  function easter(el) {
    node(el, "d-sun");
    for (let i = 0; i < 4; i += 1) {
      node(el, "d-cloud", { "--x": `${R(0, 80)}vw`, top: `${R(6, 28)}%`, "--s": R(0.7, 1.3).toFixed(2), "--dur": `${R(70, 120)}s`, "--delay": `${-R(0, 120)}s` });
    }
    let flowers = "";
    for (let i = 0; i < 30; i += 1) {
      const x = R(0, 1600), y = R(345, 396);
      flowers += Math.random() < 0.6 ? daisy(x, y, R(5, 8)) : tulip(x, y);
    }
    let eggs = "";
    [520, 585, 650, 960, 1030, 1095, 1240, 1310].forEach((x) => { eggs += egg(x + R(-12, 12), R(352, 372), R(13, 17)); });
    let blades = "";
    for (let x = 0; x < 1600; x += 9) {
      const h = R(10, 24), lean = R(-6, 6);
      blades += `<path d="M${f(x)} 334 l ${f(lean)} ${f(-h)} l 3 ${f(h)} Z" fill="#5ea842"/>`;
    }
    svgLayer(el, "d-ground", "0 0 1600 400", `
      <defs>
        <linearGradient id="eNear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fc15e"/><stop offset="1" stop-color="#5a9e3e"/></linearGradient>
        <pattern id="eStripe" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#ffd6e0"/><rect width="10" height="4" fill="#ff8fab"/></pattern>
        <pattern id="eDots" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#c9e4ff"/><circle cx="4.5" cy="4.5" r="2" fill="#5b9be6"/></pattern>
        <pattern id="eZig" width="12" height="8" patternUnits="userSpaceOnUse"><rect width="12" height="8" fill="#ffe9a8"/><path d="M0 6 L3 2 L6 6 L9 2 L12 6" stroke="#f2a93b" stroke-width="1.6" fill="none"/></pattern>
        <pattern id="ePink" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#e2d4ff"/><path d="M0 8 L8 0" stroke="#a685e8" stroke-width="1.5"/></pattern>
        <radialGradient id="eOnion" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#c2622f"/><stop offset="1" stop-color="#6e2a10"/></radialGradient>
      </defs>
      <path d="M0 250 Q 260 190 560 232 T 1120 214 T 1600 236 V400 H0Z" fill="#cdeab0"/>
      <path d="M0 296 Q 360 250 760 284 T 1600 276 V400 H0Z" fill="#a6d684"/>
      ${birchWithSwing()}
      <path d="M0 338 Q 420 316 820 334 T 1600 330 V400 H0Z" fill="url(#eNear)"/>
      ${blades}${eggs}${flowers}<g transform="translate(-90 0)">${pussyWillow()}</g>`);
    const wings = ["#ffb3c6", "#ffd84d", "#9ad0ff", "#c9a8ff", "#ffffff", "#ff9e5e"];
    for (let i = 0; i < 7; i += 1) {
      node(el, "d-butterfly", {
        left: `${R(5, 95)}%`, top: `${R(18, 72)}%`, "--c": pick(wings),
        "--dur": `${R(8, 14)}s`, "--delay": `${-R(0, 14)}s`, "--dx": `${R(-160, 160)}px`, "--dy": `${R(-90, 90)}px`
      }, "<i></i><i></i>");
    }
    for (let i = 0; i < 14; i += 1) fall(el, "fx-petal", { size: R(6, 10), dur: R(10, 18) });
  }

  // ===================== Jāņi =====================
  function treeline(base, minH, maxH, fill, id = "") {
    let d = `M0 400 L0 ${base}`;
    let x = 0;
    while (x < 1610) {
      const w = R(14, 26), h = R(minH, maxH);
      d += ` L${f(x)} ${f(base - h * 0.3)} L${f(x + w * 0.5)} ${f(base - h)} L${f(x + w)} ${f(base - h * 0.3)}`;
      x += w * R(0.55, 0.9);
    }
    return `<path${id ? ` id="${id}"` : ""} d="${d} L1610 ${base} L1610 400 Z" fill="${fill}"/>`;
  }

  function flame(cx, base, w, h) {
    return `M${cx} ${base} C ${cx - w} ${base - h * 0.15} ${cx - w * 0.7} ${base - h * 0.6} ${cx - w * 0.15} ${base - h * 0.85}
      C ${cx - w * 0.2} ${base - h * 0.6} ${cx} ${base - h * 0.65} ${cx} ${base - h}
      C ${cx + w * 0.3} ${base - h * 0.65} ${cx + w * 0.95} ${base - h * 0.45} ${cx + w * 0.6} ${base - h * 0.12}
      C ${cx + w * 0.45} ${base - h * 0.02} ${cx + w * 0.2} ${base} ${cx} ${base} Z`;
  }

  function fern(x0, y0) {
    let s = "";
    const fronds = [[-150, -190], [-70, -230], [10, -250], [90, -220], [160, -170]];
    fronds.forEach(([dx, dy]) => {
      const x1 = x0 + dx, y1 = y0 + dy;
      const cx = x0 + dx * 0.2, cy = y0 + dy * 0.75;
      s += `<path d="M${x0} ${y0} Q ${f(cx)} ${f(cy)} ${f(x1)} ${f(y1)}" stroke="#1d3426" stroke-width="3" fill="none"/>`;
      const n = 11;
      for (let i = 1; i <= n; i += 1) {
        const t = i / (n + 1);
        const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
        const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
        const tx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx);
        const ty = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy);
        const angle = (Math.atan2(ty, tx) * 180) / Math.PI;
        const len = 30 * (1 - t * 0.75);
        [-1, 1].forEach((side) => {
          s += `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(len / 2)}" ry="${f(len * 0.2)}" fill="#1d3426" transform="rotate(${f(angle + side * 70)} ${f(px)} ${f(py)}) translate(${f(len / 2)} 0)"/>`;
        });
      }
    });
    const fx = x0 + 10, fy = y0 - 250;
    let sparkles = "";
    for (let i = 0; i < 10; i += 1) {
      sparkles += `<circle class="d-sparkle" cx="${f(fx + R(-60, 60))}" cy="${f(fy + R(-60, 50))}" r="${f(R(1.5, 3))}" fill="#fff6c4" style="--delay:${-R(0, 2).toFixed(1)}s"/>`;
    }
    return `${s}<circle cx="${fx}" cy="${fy}" r="60" fill="url(#jMagic)"/>
      <path class="d-fernflower" d="${starPath(fx, fy, 22, 8, 8)}" fill="#fff6c4"/>
      <circle cx="${fx}" cy="${fy}" r="6" fill="#ffffff"/>${sparkles}`;
  }

  function oakGarland() {
    const leaf = "M0 0 C -6 -6 -10 -4 -8 -12 C -14 -14 -12 -20 -6 -20 C -10 -28 -4 -32 0 -36 C 4 -32 10 -28 6 -20 C 12 -20 14 -14 8 -12 C 10 -4 6 -6 0 0Z";
    let s = "";
    const y = (x) => 22 + 54 * Math.sin(Math.PI * ((x % 400) / 400));
    for (let x = 0, i = 0; x <= 1610; x += 20, i += 1) {
      const angle = (i % 2 ? 140 : 220) + R(-15, 15);
      s += `<g transform="translate(${f(x)} ${f(y(x))}) rotate(${f(angle)}) scale(1.15)"><path d="${leaf}" fill="${pick(["#3f7a2e", "#4f8f37", "#2f6424"])}"/></g>`;
      if (i % 3 === 1) {
        const fx = x + R(-4, 4), fy = y(x) + R(4, 12);
        const kind = RI(0, 2);
        if (kind === 0) s += daisy(fx, fy, 9);
        else if (kind === 1) s += `<path d="${starPath(fx, fy, 9, 4, 8)}" fill="#3f6fd8"/><circle cx="${f(fx)}" cy="${f(fy)}" r="2.5" fill="#1d3a8a"/>`;
        else s += daisy(fx, fy, 7, "#ffcc33", "#c27a00");
      }
    }
    return s;
  }

  function jani(el) {
    stars(el, 25, 22);
    svgLayer(el, "d-topgarland", "0 0 1600 140", oakGarland(), "xMidYMin slice");
    let reflectionLines = "";
    for (let i = 0; i < 10; i += 1) {
      const w = R(40, 100) * (1 - i * 0.07);
      reflectionLines += `<rect class="d-shimmer" x="${f(1050 - w / 2)}" y="${242 + i * 6}" width="${f(w)}" height="2" fill="#ffe2a8" opacity=".6" style="--delay:${-R(0, 2).toFixed(1)}s"/>`;
    }
    let blades = "";
    for (let x = 0; x < 1600; x += 7) {
      const h = R(8, 24), lean = R(-6, 6);
      blades += `<path d="M${f(x)} 294 l ${f(lean)} ${f(-h)} l 2.5 ${f(h)} Z" fill="#1a1329"/>`;
    }
    let embers = "";
    for (let i = 0; i < 34; i += 1) {
      embers += `<circle class="d-ember" cx="${f(520 + R(-24, 24))}" cy="${f(R(270, 300))}" r="${f(R(1.2, 2.8))}" fill="#ffbb55" style="--dx:${f(R(-80, 80))}px;--h:${f(-R(120, 260))}px;--dur:${R(2.5, 5).toFixed(1)}s;--delay:${-R(0, 5).toFixed(1)}s"/>`;
    }
    svgLayer(el, "d-ground", "0 0 1600 400", `
      <defs>
        <linearGradient id="jLake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3a86c"/><stop offset=".5" stop-color="#a0527a"/><stop offset="1" stop-color="#3c2f5e"/></linearGradient>
        <radialGradient id="jFire"><stop offset="0" stop-color="#ffb347" stop-opacity=".7"/><stop offset=".5" stop-color="#ff6a1f" stop-opacity=".25"/><stop offset="1" stop-color="#ff6a1f" stop-opacity="0"/></radialGradient>
        <radialGradient id="jMagic"><stop offset="0" stop-color="#fff6c4" stop-opacity=".9"/><stop offset=".4" stop-color="#ffd84d" stop-opacity=".35"/><stop offset="1" stop-color="#ffd84d" stop-opacity="0"/></radialGradient>
        <radialGradient id="jSun"><stop offset="0" stop-color="#fff4cc"/><stop offset=".6" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffb36b" stop-opacity="0"/></radialGradient>
        <clipPath id="jClip"><rect x="0" y="236" width="1600" height="64"/></clipPath>
      </defs>
      <circle cx="1050" cy="232" r="110" fill="url(#jSun)" opacity=".9"/>
      <circle cx="1050" cy="232" r="42" fill="#fff0c2"/>
      <g id="jForest">${treeline(226, 24, 56, "#3a2d55")}${treeline(238, 40, 92, "#22193a")}</g>
      <rect x="0" y="236" width="1600" height="64" fill="url(#jLake)"/>
      <g clip-path="url(#jClip)" opacity=".35"><use href="#jForest" transform="translate(0 476) scale(1 -1)"/></g>
      ${reflectionLines}
      <path d="M0 292 Q 300 284 600 294 T 1200 288 T 1600 296 V400 H0Z" fill="#1a1329"/>
      ${blades}
      <circle class="d-fireglow" cx="520" cy="320" r="190" fill="url(#jFire)"/>
      <g fill="#3b2416">
        <rect x="462" y="330" width="116" height="13" rx="6" transform="rotate(-16 520 336)"/>
        <rect x="462" y="330" width="116" height="13" rx="6" transform="rotate(16 520 336)"/>
        <path d="M486 346 L516 262 L524 262 L500 346Z"/><path d="M554 346 L524 262 L516 262 L540 346Z"/>
      </g>
      <path class="d-flame" d="${flame(520, 346, 58, 130)}" fill="#ff4b1f"/>
      <path class="d-flame f2" d="${flame(522, 346, 42, 100)}" fill="#ff9a2e"/>
      <path class="d-flame f3" d="${flame(520, 346, 24, 64)}" fill="#ffe27a"/>
      ${embers}
      ${fern(120, 400)}`);
    for (let i = 0; i < 26; i += 1) {
      node(el, "fx-firefly", {
        left: `${R(0, 100)}%`, top: `${R(35, 95)}%`, "--dur": `${R(6, 12)}s`,
        "--delay": `${-R(0, 12)}s`, "--dx": `${R(-80, 80)}px`, "--dy": `${R(-60, 60)}px`
      });
    }
  }

  // ===================== Halloween =====================
  function bareTree(x, base, h) {
    const branch = (bx, by, len, angle, width, depth) => {
      if (depth === 0 || len < 6) return "";
      const x2 = bx + len * Math.cos(angle), y2 = by + len * Math.sin(angle);
      let s = `<path d="M${f(bx)} ${f(by)} Q ${f((bx + x2) / 2 + R(-8, 8))} ${f((by + y2) / 2 + R(-8, 8))} ${f(x2)} ${f(y2)}" stroke="#0a0612" stroke-width="${f(width)}" fill="none" stroke-linecap="round"/>`;
      const children = depth > 3 ? 2 : RI(2, 3);
      for (let i = 0; i < children; i += 1) s += branch(x2, y2, len * R(0.62, 0.78), angle + R(-0.7, 0.7), width * 0.66, depth - 1);
      return s;
    };
    return branch(x, base, h * 0.35, -Math.PI / 2 + R(-0.08, 0.08), h * 0.06, 6);
  }

  function hauntedHouse() {
    return `<g fill="#0c0717">
        <rect x="1260" y="110" width="140" height="80"/>
        <polygon points="1250,112 1330,58 1410,112"/>
        <rect x="1235" y="70" width="40" height="120"/>
        <polygon points="1228,72 1255,6 1282,72"/>
        <rect x="1385" y="95" width="36" height="95"/>
        <polygon points="1380,97 1403,42 1426,97"/>
        <polygon points="1352,80 1366,76 1372,40 1357,43"/>
        <rect x="1302" y="158" width="56" height="32"/>
      </g>
      <g fill="#ffb347">
        <rect class="d-hwindow" x="1248" y="88" width="14" height="20"/>
        <rect class="d-hwindow" x="1248" y="128" width="14" height="20" style="animation-delay:-1.2s"/>
        <rect class="d-hwindow" x="1284" y="128" width="22" height="18" style="animation-delay:-2s"/>
        <rect class="d-hwindow" x="1352" y="128" width="22" height="18" style="animation-delay:-.6s"/>
        <rect class="d-hwindow" x="1395" y="118" width="14" height="18" style="animation-delay:-2.6s"/>
        <circle class="d-hwindow" cx="1330" cy="92" r="9" style="animation-delay:-1.7s"/>
        <rect x="1322" y="166" width="16" height="24" opacity=".6"/>
      </g>`;
  }

  function tombstones() {
    let s = "";
    [[420, 0], [500, -6], [578, 5], [660, -3]].forEach(([x, tilt], i) => {
      const base = 342;
      if (i === 2) {
        s += `<g transform="rotate(${tilt} ${x} ${base})" fill="#2b2338" stroke="#3e3352" stroke-width="2"><rect x="${x - 5}" y="${base - 58}" width="10" height="58"/><rect x="${x - 20}" y="${base - 46}" width="40" height="10"/></g>`;
      } else {
        s += `<g transform="rotate(${tilt} ${x} ${base})"><path d="M${x - 20} ${base} V ${base - 40} Q ${x - 20} ${base - 62} ${x} ${base - 62} Q ${x + 20} ${base - 62} ${x + 20} ${base - 40} V ${base} Z" fill="#2b2338" stroke="#3e3352" stroke-width="2"/>
          <text x="${x}" y="${base - 32}" text-anchor="middle" font-size="11" font-family="Georgia, serif" fill="#544a6e">RIP</text></g>`;
      }
    });
    let fence = `<g stroke="#1b1326" stroke-width="3"><line x1="760" y1="${314}" x2="1060" y2="${314}"/><line x1="760" y1="${332}" x2="1060" y2="${332}"/>`;
    for (let x = 764; x <= 1060; x += 16) fence += `<line x1="${x}" y1="346" x2="${x}" y2="304"/><polygon points="${x - 4},305 ${x},296 ${x + 4},305" fill="#1b1326" stroke="none"/>`;
    return s + fence + "</g>";
  }

  function pumpkin(x, base, r) {
    const cy = base - r * 0.88;
    return `<circle class="d-pglow" cx="${x}" cy="${f(cy)}" r="${f(r * 2.6)}" fill="url(#hGlow)"/>
      <ellipse cx="${f(x - r * 0.55)}" cy="${f(cy)}" rx="${f(r * 0.72)}" ry="${f(r * 0.86)}" fill="url(#hPump)"/>
      <ellipse cx="${f(x + r * 0.55)}" cy="${f(cy)}" rx="${f(r * 0.72)}" ry="${f(r * 0.86)}" fill="url(#hPump)"/>
      <ellipse cx="${x}" cy="${f(cy)}" rx="${f(r * 0.78)}" ry="${f(r * 0.9)}" fill="url(#hPump)"/>
      <path d="M${f(x - r * 0.3)} ${f(cy - r * 0.8)} Q ${f(x - r * 0.45)} ${f(cy)} ${f(x - r * 0.3)} ${f(cy + r * 0.8)} M${f(x + r * 0.3)} ${f(cy - r * 0.8)} Q ${f(x + r * 0.45)} ${f(cy)} ${f(x + r * 0.3)} ${f(cy + r * 0.8)}" stroke="#a34300" stroke-width="1.5" fill="none" opacity=".6"/>
      <path d="M${f(x - 3)} ${f(cy - r * 0.86)} q 2 -12 10 -14 l 2 4 q -6 2 -6 10 Z" fill="#4a5d23"/>
      <g class="d-carve" fill="#ffd35c">
        <polygon points="${f(x - r * 0.5)},${f(cy - r * 0.1)} ${f(x - r * 0.14)},${f(cy - r * 0.1)} ${f(x - r * 0.32)},${f(cy - r * 0.42)}"/>
        <polygon points="${f(x + r * 0.14)},${f(cy - r * 0.1)} ${f(x + r * 0.5)},${f(cy - r * 0.1)} ${f(x + r * 0.32)},${f(cy - r * 0.42)}"/>
        <path d="M${f(x - r * 0.55)} ${f(cy + r * 0.18)} L ${f(x - r * 0.35)} ${f(cy + r * 0.32)} L ${f(x - r * 0.18)} ${f(cy + r * 0.2)} L ${f(x)} ${f(cy + r * 0.36)} L ${f(x + r * 0.18)} ${f(cy + r * 0.2)} L ${f(x + r * 0.35)} ${f(cy + r * 0.32)} L ${f(x + r * 0.55)} ${f(cy + r * 0.18)} Q ${f(x)} ${f(cy + r * 0.75)} ${f(x - r * 0.55)} ${f(cy + r * 0.18)} Z"/>
      </g>`;
  }

  const BAT_SVG = `<svg viewBox="0 0 64 32" aria-hidden="true">
    <g class="d-wing"><path d="M32 16 C 24 6 14 4 2 8 C 8 12 8 16 6 20 C 12 17 16 20 18 24 C 22 19 27 20 32 18Z"/></g>
    <g class="d-wing"><path d="M32 16 C 40 6 50 4 62 8 C 56 12 56 16 58 20 C 52 17 48 20 46 24 C 42 19 37 20 32 18Z"/></g>
    <ellipse cx="32" cy="17" rx="4" ry="6"/><path d="M29 11 l1 -4 l2 3 l2 -3 l1 4Z"/></svg>`;

  const GHOST_SVG = `<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 2 C 12 2 6 18 6 34 V 64 l 8 -6 l 8 6 l 8 -6 l 8 6 l 8 -6 l 8 6 V 34 C 54 18 48 2 30 2Z" fill="#f4f0ff"/>
    <ellipse cx="22" cy="28" rx="4" ry="6" fill="#1a1028"/><ellipse cx="38" cy="28" rx="4" ry="6" fill="#1a1028"/><ellipse cx="30" cy="42" rx="5" ry="4" fill="#1a1028"/></svg>`;

  const SPIDER_SVG = `<svg viewBox="0 0 40 34" aria-hidden="true"><g stroke="#0a0610" stroke-width="2" fill="none" stroke-linecap="round">
    <path d="M16 14 L6 6 L2 12 M16 17 L4 16 L1 22 M17 20 L7 26 L5 32 M18 22 L12 30"/>
    <path d="M24 14 L34 6 L38 12 M24 17 L36 16 L39 22 M23 20 L33 26 L35 32 M22 22 L28 30"/></g>
    <circle cx="20" cy="12" r="6" fill="#0a0610"/><ellipse cx="20" cy="22" rx="8" ry="9" fill="#0a0610"/>
    <circle cx="18" cy="11" r="1.4" fill="#ff3b3b"/><circle cx="22" cy="11" r="1.4" fill="#ff3b3b"/></svg>`;

  function halloween(el) {
    stars(el, 50, 50);
    node(el, "d-hmoon");
    for (let i = 0; i < 3; i += 1) {
      node(el, "d-nightcloud", { "--x": `${R(0, 80)}vw`, top: `${R(5, 22)}%`, "--s": R(0.8, 1.4).toFixed(2), "--dur": `${R(40, 70)}s`, "--delay": `${-R(0, 70)}s` });
    }
    svgLayer(el, "d-ground", "0 0 1600 400", `
      <defs>
        <radialGradient id="hPump" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffa63d"/><stop offset="1" stop-color="#c24f00"/></radialGradient>
        <radialGradient id="hGlow"><stop offset="0" stop-color="#ff9a2e" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient>
      </defs>
      <path d="M0 300 Q 300 262 600 280 T 1100 232 Q 1300 160 1600 196 V400 H0Z" fill="#1c1030"/>
      ${hauntedHouse()}
      ${bareTree(130, 345, 280)}
      ${bareTree(1530, 300, 180)}
      <path d="M0 330 Q 400 302 800 326 T 1600 318 V400 H0Z" fill="#0b0614"/>
      ${tombstones()}
      ${pumpkin(300, 366, 30)}${pumpkin(220, 374, 19)}${pumpkin(1150, 356, 24)}${pumpkin(1225, 364, 36)}`);
    node(el, "d-ghost", {}, GHOST_SVG);
    node(el, "d-spider", { left: `${R(16, 30)}%`, "--len": `${R(80, 170)}px` }, SPIDER_SVG);
    for (let i = 0; i < 10; i += 1) {
      node(el, "d-batfly", {
        top: `${R(6, 50)}%`, "--x": `${R(5, 85)}vw`, "--s": `${R(26, 54)}px`,
        "--dur": `${R(10, 22)}s`, "--delay": `${-R(0, 22)}s`
      }, BAT_SVG);
    }
    node(el, "d-fogband");
    node(el, "d-fogband b2");
  }

  // ===================== Latvija (11–18 Nov) =====================
  function oldTown() {
    let s = "";
    let x = -10;
    while (x < 1610) {
      const w = R(40, 78), h = R(40, 95), y = 300 - h;
      s += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/><polygon points="${f(x)},${f(y)} ${f(x + w / 2)},${f(y - R(16, 36))} ${f(x + w)},${f(y)}"/>`;
      for (let wy = y + 12; wy < 290; wy += 20) {
        for (let wx = x + 8; wx < x + w - 10; wx += 15) {
          if (Math.random() < 0.28) s += `<rect x="${f(wx)}" y="${f(wy)}" width="6" height="9" fill="#ffcf7a" opacity=".8"/>`;
        }
      }
      x += w + R(0, 6);
    }
    // Church towers and a TV tower.
    s += `<rect x="742" y="120" width="36" height="180"/><rect x="748" y="92" width="24" height="30"/><ellipse cx="760" cy="92" rx="14" ry="8"/><polygon points="754,90 760,10 766,90"/>
      <rect x="540" y="150" width="40" height="150"/><ellipse cx="560" cy="150" rx="22" ry="12"/><polygon points="554,146 560,86 566,146"/>
      <rect x="972" y="134" width="20" height="166"/><polygon points="968,136 982,52 996,136"/>
      <rect x="1396" y="64" width="8" height="236"/><path d="M1380 300 L1400 160 L1420 300" fill="none" stroke="#1a0509" stroke-width="4"/>
      <ellipse cx="1400" cy="140" rx="18" ry="8"/><ellipse cx="1400" cy="100" rx="12" ry="6"/><rect x="1399" y="30" width="2" height="36"/>`;
    return s;
  }

  const RIBBON_SVG = `<svg viewBox="0 0 60 92" aria-hidden="true" fill="none" stroke-linecap="butt">
    <path d="M30 52 L14 88 M30 52 L46 88" stroke="#9e3039" stroke-width="14"/>
    <path d="M30 52 L14 88 M30 52 L46 88" stroke="#f4f1ec" stroke-width="4"/>
    <path d="M30 52 C 6 36 12 6 30 8 C 48 6 54 36 30 52" stroke="#9e3039" stroke-width="14"/>
    <path d="M30 52 C 6 36 12 6 30 8 C 48 6 54 36 30 52" stroke="#f4f1ec" stroke-width="4"/></svg>`;

  function latvia(el) {
    stars(el, 40, 45);
    let cloth = "";
    for (let i = 0; i < 28; i += 1) cloth += `<i style="--i:${i}"></i>`;
    node(el, "d-flagwrap", {}, `<div class="d-pole"></div><div class="d-flagcloth">${cloth}</div>`);
    node(el, "d-lentite", {}, RIBBON_SVG);
    let candles = "";
    for (let x = 30; x < 1580; x += R(36, 52)) {
      const h = R(14, 26), delay = -R(0, 1).toFixed(2);
      candles += `<circle cx="${f(x)}" cy="${f(300 - h - 6)}" r="16" fill="url(#lvGlow)"/>
        <rect x="${f(x - 3.5)}" y="${f(300 - h)}" width="7" height="${f(h)}" rx="1.5" fill="#f3ede2"/>
        <ellipse class="d-cflame" cx="${f(x)}" cy="${f(300 - h - 6)}" rx="3.2" ry="6.5" fill="url(#lvFlame)" style="--delay:${delay}s"/>
        <ellipse class="d-creflect" cx="${f(x)}" cy="${f(R(322, 330))}" rx="3" ry="11" fill="#ffb347" opacity=".35" style="--delay:${delay}s"/>`;
    }
    svgLayer(el, "d-ground", "0 0 1600 400", `
      <defs>
        <linearGradient id="lvWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a0e16"/><stop offset="1" stop-color="#12040a"/></linearGradient>
        <radialGradient id="lvFlame" cx=".5" cy=".7" r=".7"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffc340"/><stop offset="1" stop-color="#ff7a1a"/></radialGradient>
        <radialGradient id="lvGlow"><stop offset="0" stop-color="#ffb347" stop-opacity=".5"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
        <clipPath id="lvClip"><rect x="0" y="312" width="1600" height="88"/></clipPath>
      </defs>
      <g id="lvCity" fill="#1a0509">${oldTown()}</g>
      <rect x="0" y="300" width="1600" height="12" fill="#2e0c12"/>
      <rect x="0" y="312" width="1600" height="88" fill="url(#lvWater)"/>
      <g clip-path="url(#lvClip)" opacity=".25"><use href="#lvCity" transform="translate(0 624) scale(1 -1)"/></g>
      ${candles}`);
    for (let i = 0; i < 26; i += 1) fall(el, "fx-snow", { size: R(2, 4), dur: R(12, 22), dx: R(-30, 30) });
  }

  // ===================== Picture themes (Albedo) =====================
  const FEATHER_SVG = (color, vein) => `<svg viewBox="0 0 20 60" aria-hidden="true">
    <path d="M10 2 C 18 12 19 30 14 46 C 12 52 11 56 10 58 C 9 56 8 52 6 46 C 1 30 2 12 10 2Z" fill="${color}"/>
    <path d="M10 6 V 59" stroke="${vein}" stroke-width="1"/>
    <path d="M10 18 l5 -4 M10 26 l6 -4 M10 34 l5 -4 M10 22 l-5 -4 M10 30 l-6 -4 M10 38 l-5 -4" stroke="${vein}" stroke-width=".6" opacity=".6"/></svg>`;

  function feathers(el) {
    for (let i = 0; i < 22; i += 1) {
      const dark = Math.random() < 0.55;
      const size = R(16, 34);
      fall(el, `d-feather${size < 22 ? " d-far" : ""}`, { size, dur: R(12, 22), dx: R(-160, 160) },
        `<div class="d-flutter" style="--fd:${R(2.5, 4.5).toFixed(1)}s">${dark ? FEATHER_SVG("#2a2236", "#6a5a82") : FEATHER_SVG("#f7f4fb", "#b9aecb")}</div>`);
    }
    for (let i = 0; i < 26; i += 1) {
      node(el, "d-mote", {
        left: `${R(45, 100)}%`, top: `${R(10, 95)}%`, "--s": `${R(2, 4)}px`, "--c": pick(["#ffffff", "#d8ccff", "#fff3c4"]),
        "--dur": `${R(8, 16)}s`, "--delay": `${-R(0, 16)}s`, "--dx": `${R(-60, 60)}px`, "--dy": `${R(-80, 20)}px`
      });
    }
  }

  function motes(el) {
    for (let i = 0; i < 46; i += 1) {
      node(el, "d-mote", {
        left: `${R(0, 100)}%`, top: `${R(0, 100)}%`, "--s": `${R(2, 5)}px`, "--c": pick(["#b7a6ff", "#8f7cff", "#e9dc5a", "#ffffff"]),
        "--dur": `${R(9, 18)}s`, "--delay": `${-R(0, 18)}s`, "--dx": `${R(-90, 90)}px`, "--dy": `${R(-120, 40)}px`
      });
    }
    node(el, "d-vignette");
  }

  function embers(el) {
    for (let i = 0; i < 40; i += 1) {
      rise(el, "d-emberdot", { size: R(2, 5), dur: R(8, 16), dx: R(-120, 120) });
    }
    for (let i = 0; i < 18; i += 1) {
      node(el, "d-mote", {
        left: `${R(0, 100)}%`, top: `${R(0, 100)}%`, "--s": `${R(2, 4)}px`, "--c": pick(["#ff9a4d", "#ff3355", "#ffd27a"]),
        "--dur": `${R(9, 18)}s`, "--delay": `${-R(0, 18)}s`, "--dx": `${R(-80, 80)}px`, "--dy": `${R(-100, 40)}px`
      });
    }
    node(el, "d-vignette red");
  }

  function leaves(el) {
    const colors = ["#c2381f", "#e0622d", "#a12a1a", "#f0a35a", "#e8b7c4"];
    for (let i = 0; i < 26; i += 1) {
      const size = R(8, 16);
      fall(el, `d-leafwrap${size < 11 ? " d-far" : ""}`, { size, dur: R(12, 22), dx: R(-200, 60) },
        `<div class="d-leaf" style="--lc:${pick(colors)};--td:${R(2, 4).toFixed(1)}s"></div>`);
    }
  }

  window.HOLIDAY_ART = { christmas, fireworks, cny, hearts, easter, jani, halloween, latvia, feathers, motes, embers, leaves };
})();
