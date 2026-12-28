"use strict";

// =========================================================
//  Home — everything on the page comes from `config`,
//  which is saved in localStorage and edited from the UI.
// =========================================================

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const KEYS = {
  config: "home-config-v3",
  notes: "homepage-notes-v2",
  legacyNotes: "homepage-notes",
  history: "homepage-search-history",
  weatherCity: "homepage-weather-city",
  weatherCache: "homepage-weather-cache",
  // Old keys, read once for migration.
  oldTheme: "homepage-theme",
  oldShortcuts: "homepage-custom-shortcuts",
  oldFolders: "homepage-custom-folders",
  oldBg: "homepage-custom-bg"
};

const HISTORY_LIMIT = 12;
const WEATHER_TTL_MS = 20 * 60 * 1000;

// ===================== Themes =====================
// mode: which panel colors to use (dark/light). scene: animated layer.
// layout: where shortcuts go when "Theme's choice" is selected.
const THEMES = [
  {
    id: "lifedeath", label: "Life / Death", mode: "dark", scene: "lifedeath", layout: "dock",
    bg: "linear-gradient(155deg, #f7f7f5 0 50.4%, #020202 50.6% 100%)",
    vars: { "--fg": "#f5f5f2", "--muted": "rgba(245,245,242,.6)", "--surface": "rgba(8,9,11,.78)", "--surface-hover": "rgba(40,42,46,.9)", "--border": "rgba(255,255,255,.14)", "--accent": "#ffffff", "--accent-ink": "#111111", "--hero-fg": "#ffffff" }
  },
  {
    id: "midnight", label: "Midnight", mode: "dark", scene: "stars", layout: "center",
    bg: "radial-gradient(1100px 700px at 15% 0%, #1f2a4d 0%, transparent 60%), radial-gradient(900px 600px at 100% 100%, #2a1a40 0%, transparent 55%), #070a14",
    vars: { "--accent": "#7aa2ff", "--accent-ink": "#0b0f1a" }
  },
  {
    id: "paper", label: "Paper", mode: "light", scene: "none", layout: "center",
    bg: "radial-gradient(900px 600px at 50% 0%, #ffffff 0%, transparent 70%), #efebe3",
    vars: { "--fg": "#1d1d1b", "--muted": "rgba(29,29,27,.55)", "--surface": "rgba(255,255,255,.75)", "--surface-hover": "rgba(255,255,255,.95)", "--border": "rgba(0,0,0,.08)", "--accent": "#d9663b", "--accent-ink": "#ffffff", "--tile": "#ffffff", "--hero-fg": "#1d1d1b", "--hero-shadow": "none" }
  },
  {
    id: "aurora", label: "Aurora", mode: "dark", scene: "aurora", layout: "center",
    bg: "#0a0f1f",
    vars: { "--surface": "rgba(255,255,255,.1)", "--surface-hover": "rgba(255,255,255,.18)", "--border": "rgba(255,255,255,.18)", "--accent": "#8ef0c8", "--accent-ink": "#06281c" }
  },
  {
    id: "sunset", label: "Sunset", mode: "dark", scene: "none", layout: "center",
    bg: "linear-gradient(165deg, #ffb27a 0%, #f0727f 38%, #8c4a8f 70%, #3a2a5c 100%)",
    vars: { "--surface": "rgba(40,16,48,.35)", "--surface-hover": "rgba(40,16,48,.5)", "--border": "rgba(255,255,255,.22)", "--accent": "#ffd37a", "--accent-ink": "#3a1d0a" }
  },
  {
    id: "ocean", label: "Ocean", mode: "dark", scene: "none", layout: "center",
    bg: "radial-gradient(1000px 600px at 80% 0%, #1b6a7a 0%, transparent 60%), linear-gradient(180deg, #0f3b57 0%, #051a2b 100%)",
    vars: { "--surface": "rgba(4,24,38,.5)", "--accent": "#4fd1c5", "--accent-ink": "#032621" }
  },
  {
    id: "sakura", label: "Sakura", mode: "light", scene: "none", layout: "center",
    bg: "radial-gradient(800px 500px at 10% 10%, #fff 0%, transparent 60%), linear-gradient(160deg, #ffe4ec 0%, #f9cddd 50%, #e7d6ff 100%)",
    vars: { "--fg": "#3b1d2b", "--muted": "rgba(59,29,43,.55)", "--surface": "rgba(255,255,255,.6)", "--surface-hover": "rgba(255,255,255,.85)", "--border": "rgba(120,40,80,.12)", "--accent": "#e35d8f", "--accent-ink": "#ffffff", "--hero-fg": "#4a1f35", "--hero-shadow": "0 1px 12px rgba(255,255,255,.6)" }
  },
  {
    id: "forest", label: "Forest", mode: "dark", scene: "none", layout: "center",
    bg: "radial-gradient(900px 600px at 30% 0%, #2c4a36 0%, transparent 60%), linear-gradient(180deg, #13241a 0%, #08110c 100%)",
    vars: { "--surface": "rgba(10,22,15,.55)", "--accent": "#9bd17b", "--accent-ink": "#10200a" }
  },
  {
    id: "synthwave", label: "Synthwave", mode: "dark", scene: "synth", layout: "dock",
    bg: "linear-gradient(180deg, #12062a 0%, #2b0f4c 60%, #4a1060 100%)",
    vars: { "--surface": "rgba(30,8,50,.6)", "--border": "rgba(255,79,216,.3)", "--accent": "#ff4fd8", "--accent-ink": "#1a0420" }
  },
  {
    id: "terminal", label: "Terminal", mode: "dark", scene: "terminal", layout: "center",
    bg: "#020803",
    vars: { "--fg": "#9dff9d", "--muted": "rgba(157,255,157,.55)", "--surface": "rgba(0,20,6,.75)", "--surface-hover": "rgba(0,40,12,.85)", "--border": "rgba(57,255,106,.3)", "--accent": "#39ff6a", "--accent-ink": "#001a06", "--tile": "#06210d", "--tile-fg": "#9dff9d", "--hero-fg": "#9dff9d", "--hero-shadow": "0 0 14px rgba(57,255,106,.5)", "--font": "Consolas, 'Cascadia Mono', monospace", "--radius": "4px" }
  },
  {
    id: "frost", label: "Frost", mode: "dark", scene: "none", layout: "center",
    bg: "linear-gradient(180deg, #3b4252 0%, #2e3440 100%)",
    vars: { "--surface": "rgba(46,52,64,.7)", "--accent": "#88c0d0", "--accent-ink": "#1d2129", "--tile": "#eceff4" }
  },
  {
    id: "coffee", label: "Coffee", mode: "dark", scene: "none", layout: "center",
    bg: "radial-gradient(900px 600px at 50% 0%, #5a4033 0%, transparent 65%), #1f1712",
    vars: { "--surface": "rgba(40,28,22,.65)", "--accent": "#e0b07a", "--accent-ink": "#2a1a0d", "--tile": "#f5ebe0" }
  },
  {
    id: "oled", label: "OLED Black", mode: "dark", scene: "none", layout: "center",
    bg: "#000000",
    vars: { "--surface": "rgba(18,18,18,.9)", "--surface-hover": "#1e1e1e", "--border": "rgba(255,255,255,.08)", "--accent": "#ffffff", "--accent-ink": "#000000", "--hero-shadow": "none" }
  },
  {
    id: "albedo-dark", label: "Albedo", mode: "dark", scene: "none", layout: "dock", fx: "motes",
    bg: "center 30% / cover no-repeat url(\"assets/img/albedo-dark.jpg?v=3\"), #120e22",
    vars: { "--surface": "rgba(16,12,32,.62)", "--surface-hover": "rgba(44,34,78,.8)", "--border": "rgba(190,170,255,.2)", "--accent": "#e9dc5a", "--accent-ink": "#1a1530", "--hero-fg": "#f3efff", "--hero-shadow": "0 2px 16px rgba(10,6,24,.8)" }
  },
  {
    id: "albedo-wings", label: "Albedo · Wings", mode: "light", scene: "none", layout: "dock", fx: "feathers",
    bg: "right center / cover no-repeat url(\"assets/img/albedo-wings.jpg?v=3\"), #e9e4f0",
    vars: { "--fg": "#251c38", "--muted": "rgba(37,28,56,.58)", "--surface": "rgba(255,255,255,.62)", "--surface-hover": "rgba(255,255,255,.88)", "--border": "rgba(60,40,100,.14)", "--accent": "#5b3f99", "--accent-ink": "#ffffff", "--tile": "#ffffff", "--hero-fg": "#251c38", "--hero-shadow": "0 1px 12px rgba(255,255,255,.7)" }
  },
  {
    id: "shalltear", label: "Shalltear", mode: "dark", scene: "none", layout: "dock", fx: "embers",
    bg: "center 25% / cover no-repeat url(\"assets/img/shalltear.jpg?v=1\"), #1a0508",
    vars: { "--surface": "rgba(24,4,8,.62)", "--surface-hover": "rgba(70,12,22,.8)", "--border": "rgba(255,80,100,.22)", "--accent": "#ff3355", "--accent-ink": "#ffffff", "--hero-fg": "#fff0f2", "--hero-shadow": "0 2px 16px rgba(20,0,4,.85)" }
  },
  {
    id: "seasons", label: "Four Seasons", mode: "dark", scene: "none", layout: "dock", fx: "leaves",
    bg: "center / cover no-repeat url(\"assets/img/seasons.jpg?v=1\"), #1d2a2c",
    vars: { "--surface": "rgba(18,30,32,.55)", "--surface-hover": "rgba(40,62,64,.75)", "--border": "rgba(220,200,150,.22)", "--accent": "#d9b46a", "--accent-ink": "#1d1406", "--hero-fg": "#f4efe4", "--hero-shadow": "0 2px 14px rgba(10,18,20,.8)" }
  }
];

// ===================== Holiday themes =====================
// fx: which animation to build in #fxScene. when: shown on the theme card.
const HOLIDAY_THEMES = [
  {
    id: "christmas", label: "Christmas", emoji: "🎄", when: "1–30 Dec", fx: "christmas",
    greeting: "Priecīgus Ziemassvētkus! 🎄", mode: "dark", scene: "fx", layout: "center",
    bg: "radial-gradient(1000px 600px at 50% -10%, #2f6b45 0%, transparent 65%), radial-gradient(700px 500px at 100% 100%, #5a1420 0%, transparent 60%), #0a1a12",
    vars: { "--surface": "rgba(10,30,20,.55)", "--border": "rgba(255,255,255,.16)", "--accent": "#e63946", "--accent-ink": "#ffffff", "--tile": "#fffaf0" }
  },
  {
    id: "newyear", label: "New Year", emoji: "🎆", when: "31 Dec – 2 Jan", fx: "fireworks",
    greeting: "Laimīgu Jauno gadu! 🎆", mode: "dark", scene: "fx", layout: "center",
    bg: "radial-gradient(1000px 700px at 50% 120%, #1d2b64 0%, transparent 60%), #04060f",
    vars: { "--surface": "rgba(10,14,30,.6)", "--accent": "#ffd166", "--accent-ink": "#1a1200" }
  },
  {
    id: "cny", label: "Chinese New Year", emoji: "🏮", when: "Jan / Feb", fx: "cny",
    greeting: "新年快乐 · Happy Lunar New Year 🧧", mode: "dark", scene: "fx", layout: "center",
    bg: "radial-gradient(900px 600px at 50% 30%, #d4142f 0%, transparent 70%), radial-gradient(circle at 50% 50%, rgba(255,204,51,.08) 0 2px, transparent 3px) 0 0 / 34px 34px, #6b0012",
    vars: { "--surface": "rgba(90,0,12,.5)", "--border": "rgba(255,204,51,.3)", "--accent": "#ffcc33", "--accent-ink": "#5a0000", "--tile": "#fff4e0" }
  },
  {
    id: "valentine", label: "Valentine's Day", emoji: "💗", when: "13–14 Feb", fx: "hearts",
    greeting: "Happy Valentine's Day 💗", mode: "dark", scene: "fx", layout: "center",
    bg: "linear-gradient(160deg, #ff8fab 0%, #e2426f 50%, #8a1538 100%)",
    vars: { "--surface": "rgba(90,10,40,.35)", "--border": "rgba(255,255,255,.25)", "--accent": "#ffffff", "--accent-ink": "#c9184a" }
  },
  {
    id: "easter", label: "Lieldienas", emoji: "🥚", when: "Easter week", fx: "easter",
    greeting: "Priecīgas Lieldienas! 🐣", mode: "light", scene: "fx", layout: "center",
    bg: "radial-gradient(900px 500px at 50% 0%, #fffbe6 0%, transparent 70%), linear-gradient(170deg, #fff4c9 0%, #e6f6d6 55%, #d6ebff 100%)",
    vars: { "--fg": "#2f3a22", "--muted": "rgba(47,58,34,.55)", "--surface": "rgba(255,255,255,.65)", "--surface-hover": "rgba(255,255,255,.9)", "--border": "rgba(60,90,30,.15)", "--accent": "#6fa83a", "--accent-ink": "#ffffff", "--tile": "#ffffff", "--hero-fg": "#33421f", "--hero-shadow": "0 1px 12px rgba(255,255,255,.7)" }
  },
  {
    id: "jani", label: "Jāņi", emoji: "🌼", when: "20–25 Jun", fx: "jani",
    greeting: "Līgo, līgo! 🌼🔥", mode: "dark", scene: "fx", layout: "center",
    bg: "linear-gradient(180deg, #16213f 0%, #3c2f5e 40%, #a0527a 72%, #f09a5b 92%, #f7c66b 100%)",
    vars: { "--surface": "rgba(25,20,45,.5)", "--border": "rgba(255,230,160,.22)", "--accent": "#f5c542", "--accent-ink": "#2a1a00", "--tile": "#fffbea" }
  },
  {
    id: "halloween", label: "Halloween", emoji: "🎃", when: "24–31 Oct", fx: "halloween",
    greeting: "Happy Halloween 🎃", mode: "dark", scene: "fx", layout: "center",
    bg: "radial-gradient(700px 500px at 85% 12%, #4a2a6e 0%, transparent 60%), linear-gradient(180deg, #120a1f 0%, #1d0f2e 70%, #2a1212 100%)",
    vars: { "--surface": "rgba(20,10,30,.6)", "--border": "rgba(255,122,24,.25)", "--accent": "#ff7a18", "--accent-ink": "#1a0d00" }
  },
  {
    id: "latvia", label: "Latvija", emoji: "🕯️", when: "11–18 Nov", fx: "latvia",
    greeting: "Lai dzīvo Latvija!", mode: "dark", scene: "fx", layout: "center",
    bg: "radial-gradient(900px 600px at 50% 20%, #a3343e 0%, transparent 70%), linear-gradient(180deg, #5a141c 0%, #2e080d 100%)",
    vars: { "--surface": "rgba(50,8,14,.55)", "--border": "rgba(255,255,255,.18)", "--accent": "#f4f1ec", "--accent-ink": "#9e3039" }
  }
].map((theme) => ({ ...theme, holiday: true }));

THEMES.push(...HOLIDAY_THEMES);

const CNY_DATES = {
  2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3],
  2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8]
};

// Western Easter (used in Latvia), Anonymous Gregorian algorithm.
function easterDate(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

// Returns { id, key } for the holiday happening on `now`, or null.
function currentHoliday(now = new Date()) {
  const y = now.getFullYear();
  const today = new Date(y, now.getMonth(), now.getDate());
  const date = (m, d) => new Date(y, m - 1, d);
  const shift = (base, days) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  const between = (start, end) => today >= start && today <= end;

  if (between(date(12, 31), date(12, 31))) return { id: "newyear", key: `newyear-${y}` };
  if (between(date(1, 1), date(1, 2))) return { id: "newyear", key: `newyear-${y - 1}` };
  if (CNY_DATES[y]) {
    const start = date(...CNY_DATES[y]);
    if (between(shift(start, -2), shift(start, 7))) return { id: "cny", key: `cny-${y}` };
  }
  if (between(date(2, 13), date(2, 14))) return { id: "valentine", key: `valentine-${y}` };
  const easter = easterDate(y);
  if (between(shift(easter, -7), shift(easter, 1))) return { id: "easter", key: `easter-${y}` };
  if (between(date(6, 20), date(6, 25))) return { id: "jani", key: `jani-${y}` };
  if (between(date(10, 24), date(10, 31))) return { id: "halloween", key: `halloween-${y}` };
  if (between(date(11, 11), date(11, 18))) return { id: "latvia", key: `latvia-${y}` };
  if (between(date(12, 1), date(12, 30))) return { id: "christmas", key: `christmas-${y}` };
  return null;
}

// ===================== Holiday animations =====================
const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function spawn(parent, className, vars = {}, text = "") {
  const el = document.createElement("span");
  el.className = className;
  Object.entries(vars).forEach(([name, value]) => el.style.setProperty(name, value));
  if (text) el.textContent = text;
  parent.appendChild(el);
  return el;
}

function falling(parent, className, { size, dur, dx = rand(-60, 60), rot = rand(-180, 180) }, text) {
  return spawn(parent, `fx-fall ${className}`, {
    left: `${rand(0, 100)}%`, "--y": `${rand(0, 96)}%`, "--s": `${size}px`, "--dur": `${dur}s`,
    "--delay": `${-rand(0, dur)}s`, "--dx": `${dx}px`, "--rot": `${rot}deg`
  }, text);
}

function rising(parent, className, { size, dur, height = 110, left = rand(0, 100), dx = rand(-50, 50) }, text) {
  return spawn(parent, `fx-rise ${className}`, {
    left: `${left}%`, "--yb": `${rand(0, height * 0.8)}vh`, "--s": `${size}px`, "--dur": `${dur}s`,
    "--delay": `${-rand(0, dur)}s`, "--dx": `${dx}px`, "--h": `${-height}vh`
  }, text);
}

// A sagging string across the top with things hanging from it.
function garland(parent, count, makeItem) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "fx-wire");
  svg.setAttribute("viewBox", "0 0 100 70");
  svg.setAttribute("preserveAspectRatio", "none");
  const path = document.createElementNS(svgNS, "path");
  const points = [];
  const perSag = 7;
  for (let i = 0; i <= count; i += 1) {
    const x = (i / count) * 100;
    const y = 6 + 26 * Math.sin(Math.PI * ((i % perSag) / perSag));
    points.push(`${x.toFixed(2)},${y.toFixed(1)}`);
    if (i > 0 && i < count) makeItem({ x, y, i });
  }
  path.setAttribute("d", `M${points.join(" L")}`);
  svg.appendChild(path);
  parent.prepend(svg);
}

const FX = {
  christmas(el) {
    const colors = ["#ff4d4d", "#ffd23f", "#3ddc84", "#4dabff", "#ff7ae0"];
    garland(el, Math.max(14, Math.round(window.innerWidth / 55)), ({ x, y, i }) => {
      spawn(el, "fx-bulb", { left: `${x}%`, top: `${y + 1}px`, "--c": colors[i % colors.length], "--delay": `${-(i % 5) * 0.35}s` });
    });
    for (let i = 0; i < 90; i += 1) falling(el, "fx-snow", { size: rand(2, 6), dur: rand(8, 18), dx: rand(-80, 80) });
    for (let i = 0; i < 12; i += 1) falling(el, "fx-snowflake", { size: rand(14, 26), dur: rand(12, 22) }, "❄\uFE0E");
  },

  fireworks(el) {
    const colors = ["#ffd166", "#ef476f", "#06d6a0", "#4dabff", "#ff7ae0", "#ffffff"];
    for (let b = 0; b < 7; b += 1) {
      const burst = spawn(el, "fx-burst", {
        left: `${rand(10, 90)}%`, top: `${rand(8, 45)}%`, "--c": pick(colors),
        "--r": `${rand(70, 140)}px`, "--delay": `${-rand(0, 3.2)}s`, "--dur": `${rand(2.6, 3.6)}s`
      });
      for (let p = 0; p < 18; p += 1) spawn(burst, "fx-spark", { "--a": `${(360 / 18) * p}deg` });
    }
    for (let i = 0; i < 60; i += 1) {
      spawn(el, "star", { left: `${rand(0, 100)}%`, top: `${rand(0, 70)}%`, "--delay": `${-rand(0, 4)}s` });
    }
  },

  cny(el) {
    const count = Math.max(4, Math.round(window.innerWidth / 260));
    for (let i = 0; i < count; i += 1) {
      const lantern = spawn(el, "fx-lantern", {
        left: `${((i + 0.5) / count) * 100}%`, "--len": `${rand(30, 110)}px`,
        "--delay": `${-rand(0, 4)}s`, "--s": `${rand(42, 64)}px`
      });
      spawn(lantern, "fx-lantern-body", {}, "🏮");
    }
    for (let i = 0; i < 50; i += 1) falling(el, "fx-gold", { size: rand(2, 5), dur: rand(7, 14) });
    for (let i = 0; i < 6; i += 1) falling(el, "fx-glyph", { size: rand(22, 32), dur: rand(14, 24), rot: rand(-40, 40) }, "🧧");
  },

  hearts(el) {
    const glyphs = ["💗", "💖", "❤️", "💕", "🤍"];
    for (let i = 0; i < 26; i += 1) rising(el, "fx-glyph fx-heart", { size: rand(16, 36), dur: rand(9, 18) }, pick(glyphs));
  },

  easter(el) {
    const colors = ["#ffd6e0", "#ffe9a8", "#c8f0c0", "#c9e4ff", "#e2d4ff", "#ffc8a8", "#9c3b1b", "#b4532a"];
    for (let i = 0; i < 18; i += 1) {
      falling(el, "fx-egg", { size: rand(18, 30), dur: rand(14, 26), rot: rand(-60, 60) }).style.setProperty("--c", pick(colors));
    }
    for (let i = 0; i < 30; i += 1) falling(el, "fx-petal", { size: rand(6, 10), dur: rand(9, 16) });
    spawn(el, "fx-grass");
    ["🐣", "🌷", "🐥", "🌷", "🐣"].forEach((glyph, i) => {
      spawn(el, "fx-ground fx-glyph", { left: `${8 + i * 21 + rand(-3, 3)}%`, "--s": `${rand(28, 40)}px` }, glyph);
    });
  },

  jani(el) {
    const flowers = ["🌼", "🌿", "🌸", "🌿"];
    garland(el, Math.max(16, Math.round(window.innerWidth / 48)), ({ x, y, i }) => {
      spawn(el, "fx-wreath fx-glyph", { left: `${x}%`, top: `${y - 4}px`, "--s": `${i % 2 ? 18 : 24}px` }, flowers[i % flowers.length]);
    });
    spawn(el, "fx-fire");
    for (let i = 0; i < 55; i += 1) rising(el, "fx-ember", { size: rand(2, 4), dur: rand(3, 7), height: rand(35, 75), left: rand(38, 62), dx: rand(-90, 90) });
    for (let i = 0; i < 26; i += 1) {
      spawn(el, "fx-firefly", { left: `${rand(0, 100)}%`, top: `${rand(35, 95)}%`, "--dur": `${rand(6, 12)}s`, "--delay": `${-rand(0, 12)}s`, "--dx": `${rand(-80, 80)}px`, "--dy": `${rand(-60, 60)}px` });
    }
  },

  halloween(el) {
    spawn(el, "fx-moon");
    for (let i = 0; i < 9; i += 1) {
      spawn(el, "fx-bat fx-glyph", { top: `${rand(5, 55)}%`, "--x": `${rand(5, 85)}vw`, "--s": `${rand(18, 34)}px`, "--dur": `${rand(10, 20)}s`, "--delay": `${-rand(0, 20)}s` }, "🦇");
    }
    spawn(el, "fx-fog");
    [6, 18, 82, 93].forEach((left, i) => {
      spawn(el, "fx-ground fx-glyph fx-pumpkin", { left: `${left}%`, "--s": `${i % 2 ? 40 : 56}px`, "--delay": `${-i * 0.4}s` }, "🎃");
    });
    for (let i = 0; i < 40; i += 1) spawn(el, "star", { left: `${rand(0, 100)}%`, top: `${rand(0, 60)}%`, "--delay": `${-rand(0, 4)}s` });
  },

  latvia(el) {
    spawn(el, "fx-flag");
    const row = spawn(el, "fx-candles");
    const count = Math.max(8, Math.round(window.innerWidth / 110));
    for (let i = 0; i < count; i += 1) {
      const candle = spawn(row, "fx-candle", { "--h": `${rand(34, 70)}px`, "--delay": `${-rand(0, 1)}s` });
      spawn(candle, "fx-flame");
    }
  }
};

let builtFx = "";

function buildFx(kind) {
  const detailed = config.holidayStyle !== "simple" && window.HOLIDAY_ART && window.HOLIDAY_ART[kind];
  const key = kind ? `${kind}:${detailed ? "detailed" : "simple"}` : "";
  if (key === builtFx) return;
  const el = $("#fxScene");
  el.innerHTML = "";
  el.dataset.fx = kind || "";
  el.dataset.style = detailed ? "detailed" : "simple";
  builtFx = key;
  if (detailed) window.HOLIDAY_ART[kind](el);
  else if (kind && FX[kind]) FX[kind](el);
}

const ENGINES = {
  google: { label: "Google", url: "https://www.google.com/search?q=" },
  duckduckgo: { label: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
  brave: { label: "Brave Search", url: "https://search.brave.com/search?q=" },
  bing: { label: "Bing", url: "https://www.bing.com/search?q=" },
  startpage: { label: "Startpage", url: "https://www.startpage.com/do/search?q=" }
};

const WEATHER_CODES = {
  0: "☀️", 1: "🌤️", 2: "⛅", 3: "☁️", 45: "🌫️", 48: "🌫️",
  51: "🌦️", 53: "🌦️", 55: "🌧️", 56: "🌧️", 57: "🌧️",
  61: "🌧️", 63: "🌧️", 65: "🌧️", 66: "🌧️", 67: "🌧️",
  71: "🌨️", 73: "🌨️", 75: "❄️", 77: "❄️",
  80: "🌦️", 81: "🌧️", 82: "⛈️", 85: "🌨️", 86: "❄️",
  95: "⛈️", 96: "⛈️", 99: "⛈️"
};

// ===================== Helpers =====================
function uid() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.warn(`Could not read ${key}:`, error);
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Could not save ${key}:`, error);
    return false;
  }
}

function removeKey(key) {
  try { localStorage.removeItem(key); } catch (error) { /* ignore */ }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#039;" }[c]));
}

function looksLikeUrl(value) {
  return /^https?:\/\//i.test(value) || /^[\w-]+(\.[\w-]+)+(:\d+)?([/?#].*)?$/i.test(value) || /^localhost(:\d+)?/i.test(value);
}

// Returns a safe http(s) URL or "" (blocks javascript: and friends).
function safeUrl(value) {
  const clean = String(value || "").trim();
  if (!clean) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(clean) ? clean : `https://${clean}`;
  try {
    const url = new URL(withScheme);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch (error) {
    return "";
  }
}

function safeImageSrc(value) {
  const clean = String(value || "").trim();
  if (/^data:image\//i.test(clean)) return clean;
  if (/^assets\//.test(clean)) return clean;
  return safeUrl(clean);
}

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch (error) { return ""; }
}

function nameFromUrl(url) {
  const host = hostOf(url);
  if (!host) return "";
  const base = host.split(".").slice(-2, -1)[0] || host;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

function faviconFor(url) {
  const host = hostOf(url);
  return host ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128` : "";
}

function initials(name) {
  return (String(name || "?").trim().slice(0, 1) || "?").toUpperCase();
}

let toastTimer = 0;
function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}

// Shrinks an image file so it doesn't fill up browser storage.
function loadImageFile(file, maxSize, type = "image/png", quality = 0.9) {
  return new Promise((resolve, reject) => {
    if (!file) { resolve(""); return; }
    if (!file.type.startsWith("image/")) { reject(new Error("That file isn't an image.")); return; }
    if (file.size > 25 * 1024 * 1024) { reject(new Error("That image is too big (25 MB max).")); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that image."));
    reader.onload = () => {
      if (file.type === "image/svg+xml" || file.type === "image/gif") {
        if (file.size > 300 * 1024) { reject(new Error("SVG/GIF must be under 300 KB.")); return; }
        resolve(reader.result);
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error("Could not open that image."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL(type, quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// ===================== Config =====================
function link(name, url, icon) {
  return { id: uid(), type: "link", name, url, icon: icon || { kind: "auto", value: "" } };
}

function img(path) {
  return { kind: "url", value: path };
}

function defaultItems() {
  return [
    {
      id: uid(), type: "folder", name: "Google", icon: { kind: "auto", value: "" },
      links: [
        link("Google", "https://www.google.com/"),
        link("Gmail", "https://mail.google.com/", img("assets/img/gmail.png")),
        link("Drive", "https://drive.google.com/drive/my-drive", img("assets/img/google-drive.png")),
        link("Calendar", "https://calendar.google.com/"),
        link("Keep", "https://keep.google.com/"),
        link("YouTube", "https://www.youtube.com/", img("assets/img/youtube.png"))
      ]
    },
    {
      id: uid(), type: "folder", name: "Proton", icon: { kind: "auto", value: "" },
      links: [
        link("Mail", "https://mail.proton.me/"),
        link("Drive", "https://drive.proton.me/"),
        link("Calendar", "https://calendar.proton.me/"),
        link("Pass", "https://pass.proton.me/"),
        link("VPN", "https://account.proton.me/vpn"),
        link("Account", "https://account.proton.me/")
      ]
    },
    link("GitHub", "https://github.com/", img("assets/img/github.png")),
    link("ChatGPT", "https://chatgpt.com/", img("assets/img/chatgpt.png"))
  ];
}

function defaultConfig() {
  return {
    version: 3,
    theme: "lifedeath",
    shuffle: false,
    holidays: true,
    holidayStyle: "detailed",
    holidaySkip: "",
    motion: "auto",
    accent: "",
    bg: { image: "", dim: 0, blur: 0 },
    layout: "auto",
    tileSize: "m",
    show: { labels: true, clock: true, date: true, weather: true, search: true },
    clock24: true,
    engine: "google",
    newTab: true,
    units: "c",
    items: defaultItems()
  };
}

// Fills in any settings missing from an older/partial config.
function withDefaults(saved) {
  const base = defaultConfig();
  const config = { ...base, ...saved };
  config.bg = { ...base.bg, ...(saved.bg || {}) };
  config.show = { ...base.show, ...(saved.show || {}) };
  config.items = Array.isArray(saved.items) ? saved.items.filter(isValidItem) : base.items;
  if (!THEMES.some((t) => t.id === config.theme)) config.theme = base.theme;
  if (!ENGINES[config.engine]) config.engine = base.engine;
  config.version = 3;
  return config;
}

function isValidItem(item) {
  if (!item || typeof item !== "object" || !item.id) return false;
  if (item.type === "link") return Boolean(safeUrl(item.url));
  if (item.type === "folder") {
    item.links = Array.isArray(item.links) ? item.links.filter((l) => l && l.type === "link" && safeUrl(l.url)) : [];
    return true;
  }
  return false;
}

// Brings over shortcuts/folders/theme/background from the old version.
function migrateFromOldVersion() {
  const config = defaultConfig();
  const oldTheme = (() => { try { return localStorage.getItem(KEYS.oldTheme); } catch (e) { return null; } })();
  const themeMap = { "default": "lifedeath", "oled-friendly": "oled", "blue-night": "midnight", "aurora": "aurora", "terminal": "terminal" };
  if (oldTheme && themeMap[oldTheme]) config.theme = themeMap[oldTheme];

  const oldShortcuts = readJson(KEYS.oldShortcuts, []);
  if (Array.isArray(oldShortcuts)) {
    oldShortcuts.forEach((s) => {
      const url = s && safeUrl(s.url);
      if (!url) return;
      const icon = s.iconImage ? { kind: "upload", value: s.iconImage } : (s.iconText ? { kind: "text", value: String(s.iconText).slice(0, 3) } : { kind: "auto", value: "" });
      config.items.push(link(String(s.name || nameFromUrl(url)).slice(0, 30), url, icon));
    });
  }

  const oldFolders = readJson(KEYS.oldFolders, []);
  if (Array.isArray(oldFolders)) {
    oldFolders.forEach((f) => {
      if (!f || !f.name || !Array.isArray(f.links)) return;
      const links = f.links.map((l) => ({ url: safeUrl(l && l.url), label: l && l.label })).filter((l) => l.url).map((l) => link(String(l.label || nameFromUrl(l.url)).slice(0, 30), l.url));
      config.items.push({ id: uid(), type: "folder", name: String(f.name).slice(0, 30), icon: { kind: "auto", value: "" }, links });
    });
  }

  try {
    const oldBg = localStorage.getItem(KEYS.oldBg);
    if (oldBg) config.bg.image = oldBg;
  } catch (error) { /* ignore */ }

  return config;
}

function loadConfig() {
  const saved = readJson(KEYS.config, null);
  if (saved && saved.version === 3) return withDefaults(saved);
  const migrated = migrateFromOldVersion();
  writeJson(KEYS.config, migrated);
  return migrated;
}

let config = loadConfig();
let activeThemeId = config.theme;
let editing = false;

function save() {
  if (!writeJson(KEYS.config, config)) {
    toast("Browser storage is full. Use a smaller background or fewer uploaded icons.");
    return false;
  }
  return true;
}

// ===================== Item lookup =====================
// Returns { item, list, folder } where list is the array that holds it.
function findItem(id) {
  for (const item of config.items) {
    if (item.id === id) return { item, list: config.items, folder: null };
    if (item.type === "folder") {
      const child = item.links.find((l) => l.id === id);
      if (child) return { item: child, list: item.links, folder: item };
    }
  }
  return null;
}

function removeFromList(list, id) {
  const index = list.findIndex((x) => x.id === id);
  return index >= 0 ? list.splice(index, 1)[0] : null;
}

// ===================== Appearance =====================
function getTheme(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

// Which theme to show right now: holiday > random > chosen.
function resolveTheme() {
  const holiday = config.holidays ? currentHoliday() : null;
  if (holiday && config.holidaySkip !== holiday.key) return holiday.id;
  if (config.shuffle) return pickShuffledTheme();
  return config.theme;
}

function pickShuffledTheme() {
  const last = (() => { try { return localStorage.getItem("home-last-shuffle"); } catch (e) { return null; } })();
  const pool = THEMES.filter((t) => !t.holiday && t.id !== last);
  const choice = pool[Math.floor(Math.random() * pool.length)];
  try { localStorage.setItem("home-last-shuffle", choice.id); } catch (e) { /* ignore */ }
  return choice.id;
}

const appliedVars = new Set();

function applyAppearance() {
  const theme = getTheme(activeThemeId);
  const root = document.documentElement;
  const body = document.body;

  appliedVars.forEach((name) => root.style.removeProperty(name));
  appliedVars.clear();
  Object.entries(theme.vars).forEach(([name, value]) => {
    root.style.setProperty(name, value);
    appliedVars.add(name);
  });
  if (config.accent) {
    root.style.setProperty("--accent", config.accent);
    root.style.setProperty("--accent-ink", readableInk(config.accent));
    appliedVars.add("--accent");
    appliedVars.add("--accent-ink");
  }

  body.dataset.mode = theme.mode;
  body.dataset.scene = theme.scene;
  buildFx(theme.fx);
  const greeting = $("#greeting");
  greeting.textContent = theme.greeting || "";
  greeting.hidden = !theme.greeting;
  body.dataset.layout = config.layout === "auto" ? theme.layout : config.layout;
  body.dataset.tiles = config.tileSize;
  body.classList.toggle("force-motion", config.motion === "on");
  body.classList.toggle("no-motion", config.motion === "off");
  body.classList.toggle("no-labels", !config.show.labels);

  const bgEl = $("#bg");
  const image = safeImageSrc(config.bg.image);
  body.classList.toggle("has-custom-bg", Boolean(image));
  bgEl.style.background = image ? `center / cover no-repeat url("${image.replace(/"/g, "%22")}")` : theme.bg;
  root.style.setProperty("--dim", String((config.bg.dim || 0) / 100));
  root.style.setProperty("--blur", `${config.bg.blur || 0}px`);

  $("#clock").hidden = !config.show.clock;
  $("#date").hidden = !config.show.date;
  $("#searchForm").hidden = !config.show.search;
  $("#hero").hidden = !config.show.clock && !config.show.date && !config.show.weather;
  if (!config.show.weather) $("#weather").hidden = true;

  $("#searchInput").placeholder = `Search ${ENGINES[config.engine].label} or type a website`;
}

function readableInk(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#000000";
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? "#111111" : "#ffffff";
}

function buildScenes() {
  const petals = $("#pkgPetals");
  for (let i = 0; i < 36; i += 1) {
    const p = document.createElement("span");
    p.className = `pkg-petal ${i % 3 === 0 ? "light" : "dark"}`;
    p.style.left = `${(i * 37) % 100}%`;
    p.style.top = `${(i * 53 + 7) % 100}%`;
    p.style.animationDelay = `${-(i % 27)}s`;
    petals.appendChild(p);
  }
  const stars = $("#starsScene");
  for (let i = 0; i < 90; i += 1) {
    const s = document.createElement("span");
    s.className = "star";
    s.style.left = `${Math.random() * 100}%`;
    s.style.top = `${Math.random() * 100}%`;
    s.style.animationDelay = `${-Math.random() * 4}s`;
    s.style.opacity = String(0.2 + Math.random() * 0.6);
    if (Math.random() > 0.85) { s.style.width = "3px"; s.style.height = "3px"; }
    stars.appendChild(s);
  }
}

// ===================== Icons & tiles =====================
function fillIcon(el, item) {
  el.className = "tile-icon";
  el.innerHTML = "";
  const icon = item.icon || { kind: "auto", value: "" };

  if (item.type === "folder" && icon.kind === "auto") {
    el.classList.add("mini");
    item.links.slice(0, 4).forEach((child) => {
      const cell = document.createElement("span");
      appendIconContent(cell, child, true);
      el.appendChild(cell);
    });
    if (!item.links.length) {
      el.classList.remove("mini");
      el.textContent = "📁";
    }
    return;
  }
  appendIconContent(el, item, false);
}

function appendIconContent(el, item, small) {
  const icon = item.icon || { kind: "auto", value: "" };
  const fallback = () => { el.innerHTML = ""; el.textContent = initials(item.name); };

  if (icon.kind === "text" && icon.value) {
    el.textContent = icon.value;
    return;
  }

  let src = "";
  if ((icon.kind === "upload" || icon.kind === "url") && icon.value) src = safeImageSrc(icon.value);
  else if (item.type === "link") src = faviconFor(item.url);

  if (!src) { fallback(); return; }

  const image = document.createElement("img");
  image.alt = "";
  image.loading = "lazy";
  image.referrerPolicy = "no-referrer";
  image.src = src;
  image.addEventListener("error", fallback, { once: true });
  if (icon.kind === "auto" && item.type === "link") {
    // Google returns a tiny generic globe for unknown subdomains:
    // try the main domain's logo, then fall back to a letter.
    image.addEventListener("load", () => {
      if (image.naturalWidth > 16) return;
      const host = hostOf(item.url);
      const root = host.split(".").slice(-2).join(".");
      if (root && root !== host && !image.dataset.retried) {
        image.dataset.retried = "1";
        image.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(root)}&sz=128`;
      } else {
        fallback();
      }
    });
  }
  if (icon.kind === "upload" && !small) el.classList.add("full");
  el.appendChild(image);
}

function createTile(item, folderId) {
  const isLink = item.type === "link";
  const tile = document.createElement(isLink && !editing ? "a" : "button");
  tile.className = "tile";
  tile.dataset.id = item.id;
  if (folderId) tile.dataset.folder = folderId;
  tile.title = isLink ? `${item.name}\n${item.url}` : `${item.name} (${item.links.length})`;

  if (tile.tagName === "A") {
    tile.href = item.url;
    if (config.newTab) { tile.target = "_blank"; tile.rel = "noopener noreferrer"; }
  } else {
    tile.type = "button";
  }

  const icon = document.createElement("span");
  fillIcon(icon, item);
  const label = document.createElement("span");
  label.className = "tile-label";
  label.textContent = item.name;
  tile.append(icon, label);

  if (editing) {
    const del = document.createElement("span");
    del.className = "tile-del";
    del.setAttribute("role", "button");
    del.setAttribute("aria-label", `Delete ${item.name}`);
    del.textContent = "×";
    tile.appendChild(del);
    if (!folderId) tile.draggable = true;
  }
  return tile;
}

function createAddTile(folderId) {
  const tile = document.createElement("button");
  tile.type = "button";
  tile.className = "tile tile-add";
  tile.dataset.add = folderId || "home";
  tile.innerHTML = `<span class="tile-icon">+</span><span class="tile-label">${folderId ? "Add link" : "Add"}</span>`;
  return tile;
}

function renderTiles() {
  const tiles = $("#tiles");
  tiles.innerHTML = "";
  config.items.forEach((item) => tiles.appendChild(createTile(item, null)));
  if (editing || !config.items.length) tiles.appendChild(createAddTile(null));
  if (openFolderId) renderFolder();
}

function handleTileClick(event) {
  const target = event.target.closest(".tile");
  if (!target) return;

  if (target.dataset.add) {
    event.preventDefault();
    openEditor({ mode: "add", parent: target.dataset.add === "home" ? null : target.dataset.add });
    return;
  }

  const found = findItem(target.dataset.id);
  if (!found) return;

  if (event.target.closest(".tile-del")) {
    event.preventDefault();
    deleteItem(found);
    return;
  }

  if (editing) {
    event.preventDefault();
    openEditor({ mode: "edit", id: found.item.id });
    return;
  }

  if (found.item.type === "folder") {
    event.preventDefault();
    openFolder(found.item.id);
  }
}

function deleteItem(found) {
  const { item, list } = found;
  const what = item.type === "folder"
    ? `Delete the folder "${item.name}" and the ${item.links.length} link(s) inside it?`
    : `Delete "${item.name}"?`;
  if (!window.confirm(what)) return;
  removeFromList(list, item.id);
  if (item.id === openFolderId) closeFolder();
  save();
  renderTiles();
}

// ===================== Drag & drop (edit mode) =====================
let dragId = null;

function clearDropMarks() {
  $$(".drop-before, .drop-after, .drop-into").forEach((el) => el.classList.remove("drop-before", "drop-after", "drop-into"));
}

function dropPosition(tile, event) {
  const rect = tile.getBoundingClientRect();
  const dragged = findItem(dragId);
  const target = findItem(tile.dataset.id);
  const horizontal = (event.clientX - rect.left) / rect.width;
  if (target && target.item.type === "folder" && dragged && dragged.item.type === "link" && horizontal > 0.25 && horizontal < 0.75) {
    return "into";
  }
  return horizontal < 0.5 ? "before" : "after";
}

function setupDragAndDrop() {
  const tiles = $("#tiles");

  tiles.addEventListener("dragstart", (event) => {
    const tile = event.target.closest(".tile[data-id]");
    if (!editing || !tile) return;
    dragId = tile.dataset.id;
    tile.classList.add("dragging");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", dragId);
  });

  tiles.addEventListener("dragover", (event) => {
    if (!dragId) return;
    event.preventDefault();
    clearDropMarks();
    const tile = event.target.closest(".tile[data-id]");
    if (!tile || tile.dataset.id === dragId) return;
    tile.classList.add(`drop-${dropPosition(tile, event)}`);
  });

  tiles.addEventListener("drop", (event) => {
    if (!dragId) return;
    event.preventDefault();
    const tile = event.target.closest(".tile[data-id]");
    const moving = findItem(dragId);
    if (!moving) return;

    if (!tile) {
      if (event.target.closest(".tile-add") || event.target === tiles) {
        removeFromList(moving.list, dragId);
        config.items.push(moving.item);
      }
    } else if (tile.dataset.id !== dragId) {
      const position = dropPosition(tile, event);
      const target = findItem(tile.dataset.id);
      removeFromList(moving.list, dragId);
      if (position === "into") {
        target.item.links.push(moving.item);
        toast(`Moved "${moving.item.name}" into ${target.item.name}`);
      } else {
        const index = config.items.findIndex((x) => x.id === tile.dataset.id);
        config.items.splice(position === "before" ? index : index + 1, 0, moving.item);
      }
    }
    save();
    renderTiles();
  });

  tiles.addEventListener("dragend", () => {
    dragId = null;
    clearDropMarks();
    $$(".dragging").forEach((el) => el.classList.remove("dragging"));
  });
}

// ===================== Edit mode =====================
function setEditing(next) {
  editing = next;
  document.body.classList.toggle("editing", editing);
  $("#editToggle").setAttribute("aria-pressed", String(editing));
  $("#editBanner").hidden = !editing;
  renderTiles();
}

// ===================== Folder dialog =====================
let openFolderId = null;

function openFolder(id) {
  openFolderId = id;
  renderFolder();
  const dialog = $("#folderDialog");
  if (!dialog.open) dialog.showModal();
}

function renderFolder() {
  const found = findItem(openFolderId);
  if (!found || found.item.type !== "folder") { closeFolder(); return; }
  const folder = found.item;
  $("#folderTitle").textContent = folder.name;
  $("#folderEdit").hidden = !editing;
  const grid = $("#folderTiles");
  grid.innerHTML = "";
  folder.links.forEach((child) => grid.appendChild(createTile(child, folder.id)));
  if (editing || !folder.links.length) grid.appendChild(createAddTile(folder.id));
}

function closeFolder() {
  openFolderId = null;
  const dialog = $("#folderDialog");
  if (dialog.open) dialog.close();
}

// ===================== Add / edit dialog =====================
const editor = { mode: "add", id: null, type: "link", icon: { kind: "auto", value: "" } };

function setSegmented(groupEl, value) {
  $$("button", groupEl).forEach((b) => b.setAttribute("aria-checked", String(b.dataset.value === value)));
}

function fillParentSelect(selectedId) {
  const select = $("#edParent");
  select.innerHTML = "";
  const home = new Option("Home screen", "");
  select.appendChild(home);
  config.items.filter((x) => x.type === "folder").forEach((folder) => {
    select.appendChild(new Option(`Folder: ${folder.name}`, folder.id));
  });
  select.value = selectedId || "";
}

function openEditor({ mode, id = null, parent = null }) {
  editor.mode = mode;
  editor.id = id;
  $("#edError").textContent = "";
  $("#edIconFile").value = "";

  if (mode === "edit") {
    const found = findItem(id);
    if (!found) return;
    const item = found.item;
    editor.type = item.type;
    editor.icon = { ...(item.icon || { kind: "auto", value: "" }) };
    $("#edName").value = item.name;
    $("#edUrl").value = item.type === "link" ? item.url : "";
    fillParentSelect(found.folder ? found.folder.id : "");
    $("#editorTitle").textContent = item.type === "folder" ? "Edit folder" : "Edit shortcut";
  } else {
    editor.type = "link";
    editor.icon = { kind: "auto", value: "" };
    $("#edName").value = "";
    $("#edUrl").value = "";
    fillParentSelect(parent);
    $("#editorTitle").textContent = parent ? "Add link to folder" : "Add to home";
  }

  $("#edType").hidden = mode === "edit" || Boolean(parent);
  $("#edDelete").hidden = mode !== "edit";
  syncEditorFields();
  $("#editorDialog").showModal();
  (mode === "add" ? $("#edUrl") : $("#edName")).focus();
}

function syncEditorFields() {
  const isLink = editor.type === "link";
  setSegmented($("#edType"), editor.type);
  $("#edUrlField").hidden = !isLink;
  $("#edParentField").hidden = !isLink || !config.items.some((x) => x.type === "folder");
  $("#edName").placeholder = isLink ? "Example: Roblox" : "Example: Games";

  const kind = editor.icon.kind;
  setSegmented($("#edIconKind"), kind);
  $("#edIconHintAuto").textContent = isLink ? "Uses the website's own logo." : "Shows the first 4 links inside.";
  $("#edIconHintAuto").hidden = kind !== "auto";
  $("#edIconText").hidden = kind !== "text";
  $("#edIconUploadWrap").hidden = kind !== "upload";
  $("#edIconUrl").hidden = kind !== "url";
  if (kind === "text") $("#edIconText").value = editor.icon.value || "";
  if (kind === "url") $("#edIconUrl").value = /^data:/.test(editor.icon.value) ? "" : (editor.icon.value || "");
  $("#edIconUploadWrap span").textContent = kind === "upload" && editor.icon.value ? "Change image…" : "Choose image…";
  updatePreview();
}

function draftItem() {
  const url = safeUrl($("#edUrl").value);
  const name = $("#edName").value.trim() || nameFromUrl(url) || (editor.type === "folder" ? "Folder" : "");
  let links = [];
  if (editor.type === "folder") {
    const existing = editor.mode === "edit" ? findItem(editor.id) : null;
    links = existing ? existing.item.links : [];
  }
  return { type: editor.type, name, url, icon: editor.icon, links };
}

function updatePreview() {
  const preview = $("#edPreview");
  preview.innerHTML = "";
  const icon = document.createElement("span");
  fillIcon(icon, draftItem());
  preview.appendChild(icon);
}

async function handleEditorSave(event) {
  event.preventDefault();
  const error = $("#edError");
  error.textContent = "";
  const draft = draftItem();

  if (editor.type === "link") {
    if (!$("#edUrl").value.trim()) { error.textContent = "Type the website address."; return; }
    if (!draft.url) { error.textContent = "That website address doesn't look right."; return; }
  }
  if (!draft.name) { error.textContent = "Give it a name."; return; }
  if (editor.icon.kind === "text" && !editor.icon.value) editor.icon = { kind: "auto", value: "" };
  if (editor.icon.kind === "url" && !safeImageSrc(editor.icon.value)) { error.textContent = "The image link doesn't look right."; return; }
  if (editor.icon.kind === "upload" && !editor.icon.value) { error.textContent = "Choose an image, or pick another icon type."; return; }

  const parentId = editor.type === "link" ? $("#edParent").value : "";
  const targetList = parentId ? findItem(parentId).item.links : config.items;

  if (editor.mode === "add") {
    const item = editor.type === "folder"
      ? { id: uid(), type: "folder", name: draft.name, icon: { ...editor.icon }, links: [] }
      : { id: uid(), type: "link", name: draft.name, url: draft.url, icon: { ...editor.icon } };
    targetList.push(item);
  } else {
    const found = findItem(editor.id);
    if (!found) return;
    found.item.name = draft.name;
    found.item.icon = { ...editor.icon };
    if (found.item.type === "link") {
      found.item.url = draft.url;
      if (found.list !== targetList) {
        removeFromList(found.list, found.item.id);
        targetList.push(found.item);
      }
    }
  }

  if (!save()) return;
  $("#editorDialog").close();
  renderTiles();
}

function setupEditor() {
  $("#edType").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-value]");
    if (!button) return;
    editor.type = button.dataset.value;
    syncEditorFields();
  });

  $("#edIconKind").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-value]");
    if (!button) return;
    const kind = button.dataset.value;
    if (kind === editor.icon.kind) return;
    const keep = kind === "upload" && /^data:/.test(editor.icon.value) ? editor.icon.value : "";
    editor.icon = { kind, value: keep };
    syncEditorFields();
    if (kind === "upload" && !keep) $("#edIconFile").click();
    if (kind === "text") $("#edIconText").focus();
    if (kind === "url") $("#edIconUrl").focus();
  });

  $("#edIconText").addEventListener("input", (event) => {
    editor.icon.value = event.target.value.trim();
    updatePreview();
  });

  $("#edIconUrl").addEventListener("input", (event) => {
    editor.icon.value = event.target.value.trim();
    updatePreview();
  });

  $("#edIconFile").addEventListener("change", async (event) => {
    try {
      editor.icon = { kind: "upload", value: await loadImageFile(event.target.files[0], 160) };
      syncEditorFields();
    } catch (error) {
      $("#edError").textContent = error.message;
    }
  });

  $("#edUrl").addEventListener("input", updatePreview);
  $("#edName").addEventListener("input", updatePreview);
  $("#editorForm").addEventListener("submit", handleEditorSave);

  $("#edDelete").addEventListener("click", () => {
    const found = findItem(editor.id);
    if (!found) return;
    $("#editorDialog").close();
    deleteItem(found);
  });

  $("#folderEdit").addEventListener("click", () => {
    if (openFolderId) openEditor({ mode: "edit", id: openFolderId });
  });

  // Close buttons and click-outside for dialogs.
  $$(".dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target.closest("[data-close]") || event.target === dialog) dialog.close();
    });
  });
  $("#folderDialog").addEventListener("close", () => { openFolderId = null; });
}

// ===================== Settings drawer =====================
function renderThemeGrid() {
  const grid = $("#themeGrid");
  const holidayGrid = $("#holidayGrid");
  grid.innerHTML = "";
  holidayGrid.innerHTML = "";
  THEMES.forEach((theme) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "theme-card";
    card.setAttribute("aria-pressed", String(theme.id === activeThemeId));
    const thumb = document.createElement("span");
    thumb.className = "theme-thumb";
    thumb.style.background = theme.bg;
    if (theme.emoji) {
      const badge = document.createElement("b");
      badge.textContent = theme.emoji;
      thumb.appendChild(badge);
    }
    const dot = document.createElement("i");
    dot.style.background = theme.vars["--accent"];
    thumb.appendChild(dot);
    const label = document.createElement("span");
    label.textContent = theme.label;
    card.append(thumb, label);
    if (theme.when) {
      const when = document.createElement("small");
      when.textContent = theme.when;
      card.appendChild(when);
    }
    card.addEventListener("click", () => {
      config.theme = theme.id;
      config.shuffle = false;
      config.accent = "";
      // Picking something else during a holiday keeps it until the next holiday.
      const holiday = currentHoliday();
      config.holidaySkip = holiday && holiday.id !== theme.id ? holiday.key : "";
      activeThemeId = theme.id;
      save();
      applyAppearance();
      syncSettingsForm();
    });
    (theme.holiday ? holidayGrid : grid).appendChild(card);
  });
}

function renderHolidayHint() {
  const holiday = currentHoliday();
  const hint = $("#holidayNow");
  if (holiday && config.holidays && config.holidaySkip !== holiday.key) {
    hint.textContent = `Now showing: ${getTheme(holiday.id).label}. Pick another theme to turn it off until the next holiday.`;
  } else if (holiday && config.holidays) {
    hint.textContent = `It's ${getTheme(holiday.id).label} time, but you picked another theme. Click the ${getTheme(holiday.id).label} card to bring it back.`;
  } else {
    hint.textContent = "Christmas, New Year, Chinese New Year, Valentine's, Lieldienas, Jāņi, Halloween and 11–18 November turn on by themselves.";
  }
}

function syncSettingsForm() {
  renderThemeGrid();
  renderHolidayHint();
  $("#setHolidays").checked = config.holidays;
  $("#setShuffle").checked = config.shuffle;
  $("#setMotion").value = config.motion;
  $("#setHolidayStyle").value = config.holidayStyle === "simple" ? "simple" : "detailed";
  $("#setAccent").value = config.accent || getTheme(activeThemeId).vars["--accent"] || "#7aa2ff";
  $("#setBgUrl").value = /^data:/.test(config.bg.image) ? "" : config.bg.image;
  $("#setDim").value = config.bg.dim;
  $("#setBlur").value = config.bg.blur;
  $("#setLayout").value = config.layout;
  $("#setTileSize").value = config.tileSize;
  $("#setShowLabels").checked = config.show.labels;
  $("#setShowClock").checked = config.show.clock;
  $("#set24h").checked = config.clock24;
  $("#setShowDate").checked = config.show.date;
  $("#setShowWeather").checked = config.show.weather;
  $("#setShowSearch").checked = config.show.search;
  $("#setEngine").value = config.engine;
  $("#setNewTab").checked = config.newTab;
  $("#setUnits").value = config.units;
  const city = readJson(KEYS.weatherCity, null);
  $("#setCity").value = city && city.name ? city.name : "";
}

function setupSettings() {
  const engineSelect = $("#setEngine");
  Object.entries(ENGINES).forEach(([id, engine]) => engineSelect.appendChild(new Option(engine.label, id)));

  const update = (fn, { tiles = false } = {}) => {
    fn();
    save();
    applyAppearance();
    if (tiles) renderTiles();
  };

  $("#setHolidays").addEventListener("change", (e) => update(() => {
    config.holidays = e.target.checked;
    config.holidaySkip = "";
    activeThemeId = resolveTheme();
    renderThemeGrid();
    renderHolidayHint();
  }));
  $("#setMotion").addEventListener("change", (e) => update(() => { config.motion = e.target.value; }));
  $("#setHolidayStyle").addEventListener("change", (e) => update(() => { config.holidayStyle = e.target.value; }));
  $("#setShuffle").addEventListener("change", (e) => update(() => {
    config.shuffle = e.target.checked;
    if (config.shuffle) config.accent = "";
    activeThemeId = resolveTheme();
    renderThemeGrid();
  }));
  $("#setAccent").addEventListener("input", (e) => update(() => { config.accent = e.target.value; }));
  $("#setAccentReset").addEventListener("click", () => update(() => {
    config.accent = "";
    $("#setAccent").value = getTheme(activeThemeId).vars["--accent"];
  }));

  $("#setBgFile").addEventListener("change", async (e) => {
    try {
      const data = await loadImageFile(e.target.files[0], 2200, "image/jpeg", 0.82);
      const previous = config.bg.image;
      config.bg.image = data;
      if (!save()) { config.bg.image = previous; return; }
      applyAppearance();
      $("#setBgUrl").value = "";
    } catch (error) {
      toast(error.message);
    } finally {
      e.target.value = "";
    }
  });
  $("#setBgUrl").addEventListener("change", (e) => {
    const value = e.target.value.trim();
    if (value && !safeImageSrc(value)) { toast("That image link doesn't look right."); return; }
    update(() => { config.bg.image = value; });
  });
  $("#setBgRemove").addEventListener("click", () => update(() => { config.bg.image = ""; $("#setBgUrl").value = ""; }));
  $("#setDim").addEventListener("input", (e) => update(() => { config.bg.dim = Number(e.target.value); }));
  $("#setBlur").addEventListener("input", (e) => update(() => { config.bg.blur = Number(e.target.value); }));

  $("#setLayout").addEventListener("change", (e) => update(() => { config.layout = e.target.value; }));
  $("#setTileSize").addEventListener("change", (e) => update(() => { config.tileSize = e.target.value; }));
  $("#setShowLabels").addEventListener("change", (e) => update(() => { config.show.labels = e.target.checked; }));
  $("#setShowClock").addEventListener("change", (e) => update(() => { config.show.clock = e.target.checked; }));
  $("#set24h").addEventListener("change", (e) => update(() => { config.clock24 = e.target.checked; updateClock(); }));
  $("#setShowDate").addEventListener("change", (e) => update(() => { config.show.date = e.target.checked; }));
  $("#setShowWeather").addEventListener("change", (e) => update(() => { config.show.weather = e.target.checked; if (config.show.weather) loadWeather(); }));
  $("#setShowSearch").addEventListener("change", (e) => update(() => { config.show.search = e.target.checked; }));
  $("#setEngine").addEventListener("change", (e) => update(() => { config.engine = e.target.value; }));
  $("#setNewTab").addEventListener("change", (e) => update(() => { config.newTab = e.target.checked; }, { tiles: true }));
  $("#setUnits").addEventListener("change", (e) => update(() => { config.units = e.target.value; removeKey(KEYS.weatherCache); loadWeather(true); }));

  $("#setCity").addEventListener("change", handleCityChange);
  $("#setCity").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); handleCityChange(); } });
  $("#setCityLocate").addEventListener("click", () => {
    writeJson(KEYS.weatherCity, null);
    $("#setCity").value = "";
    $("#setCityError").textContent = "";
    removeKey(KEYS.weatherCache);
    loadWeather(true, true);
  });

  $("#setExport").addEventListener("click", exportBackup);
  $("#setImport").addEventListener("change", importBackup);
  $("#setReset").addEventListener("click", () => {
    if (!window.confirm("Reset all shortcuts, folders and settings to the defaults? Your notes are kept.")) return;
    config = defaultConfig();
    activeThemeId = resolveTheme();
    save();
    applyAppearance();
    renderTiles();
    syncSettingsForm();
    toast("Reset to default.");
  });
}

function exportBackup() {
  const data = { app: "home", version: 3, exportedAt: new Date().toISOString(), config, notes: readJson(KEYS.notes, null) };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `home-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function importBackup(event) {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || data.app !== "home" || !data.config) throw new Error("bad file");
      if (!window.confirm("Replace your current shortcuts and settings with this backup?")) return;
      config = withDefaults(data.config);
      if (data.notes && Array.isArray(data.notes.notes)) writeJson(KEYS.notes, data.notes);
      activeThemeId = resolveTheme();
      save();
      applyAppearance();
      renderTiles();
      syncSettingsForm();
      loadNotes();
      toast("Backup imported.");
    } catch (error) {
      toast("That file isn't a valid backup.");
    }
  };
  reader.readAsText(file);
}

// ===================== Drawers =====================
function openDrawer(id) {
  closeDrawers();
  const drawer = $(`#${id}`);
  drawer.hidden = false;
  $("#drawerBackdrop").hidden = false;
  const toggle = id === "settingsDrawer" ? $("#settingsToggle") : $("#notesToggle");
  toggle.setAttribute("aria-expanded", "true");
  if (id === "settingsDrawer") syncSettingsForm();
  if (id === "notesDrawer" && noteMode === "write") $("#notes").focus();
}

function closeDrawers() {
  $$(".drawer").forEach((d) => { d.hidden = true; });
  $("#drawerBackdrop").hidden = true;
  $("#settingsToggle").setAttribute("aria-expanded", "false");
  $("#notesToggle").setAttribute("aria-expanded", "false");
}

function toggleDrawer(id) {
  if ($(`#${id}`).hidden) openDrawer(id); else closeDrawers();
}

// ===================== Search =====================
let suggestions = [];
let activeSuggestion = -1;

function getHistory() {
  const history = readJson(KEYS.history, []);
  return Array.isArray(history) ? history.filter((x) => typeof x === "string") : [];
}

function saveHistory(query) {
  const lower = query.toLowerCase();
  writeJson(KEYS.history, [query, ...getHistory().filter((x) => x.toLowerCase() !== lower)].slice(0, HISTORY_LIMIT));
}

function searchTarget(query, engine = config.engine) {
  if (engine === "youtube") return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  if (looksLikeUrl(query)) return safeUrl(query) || `${ENGINES.google.url}${encodeURIComponent(query)}`;
  return `${ENGINES[engine].url}${encodeURIComponent(query)}`;
}

const ICON_SEARCH = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const ICON_HISTORY = '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>';
const ICON_LINK = '<svg viewBox="0 0 24 24"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>';
const ICON_STAR = '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.3.9-4.5 4.4 1 6.1-5.5-2.9L6.5 20l1-6.1L3 9.5l6.3-.9z"/></svg>';

function allLinks() {
  const out = [];
  config.items.forEach((item) => {
    if (item.type === "link") out.push(item);
    else item.links.forEach((l) => out.push(l));
  });
  return out;
}

function buildSuggestions(query) {
  const clean = query.trim();
  const history = getHistory();
  const engineLabel = ENGINES[config.engine].label;

  if (!clean) {
    return history.slice(0, 5).map((h) => ({ icon: ICON_HISTORY, title: h, detail: "Recent", value: h, target: searchTarget(h) }));
  }

  const lower = clean.toLowerCase();
  const list = [];
  list.push(looksLikeUrl(clean)
    ? { icon: ICON_LINK, title: `Open ${clean}`, detail: "Website", value: clean, target: searchTarget(clean) }
    : { icon: ICON_SEARCH, title: clean, detail: `Search ${engineLabel}`, value: clean, target: searchTarget(clean) });

  allLinks()
    .filter((l) => l.name.toLowerCase().includes(lower) || hostOf(l.url).includes(lower))
    .slice(0, 3)
    .forEach((l) => list.push({ icon: ICON_STAR, title: l.name, detail: hostOf(l.url), value: l.url, target: l.url, noHistory: true }));

  history
    .filter((h) => h.toLowerCase().includes(lower) && h.toLowerCase() !== lower)
    .slice(0, 3)
    .forEach((h) => list.push({ icon: ICON_HISTORY, title: h, detail: "Recent", value: h, target: searchTarget(h) }));

  list.push({ icon: ICON_SEARCH, title: clean, detail: "Search YouTube", value: clean, target: searchTarget(clean, "youtube") });
  return list.slice(0, 7);
}

function hideSuggestions() {
  $("#searchSuggestions").hidden = true;
  $("#searchInput").setAttribute("aria-expanded", "false");
  $("#searchInput").removeAttribute("aria-activedescendant");
  activeSuggestion = -1;
}

function renderSuggestions() {
  const box = $("#searchSuggestions");
  suggestions = buildSuggestions($("#searchInput").value);
  box.innerHTML = "";
  activeSuggestion = -1;
  if (!suggestions.length) { hideSuggestions(); return; }

  suggestions.forEach((s, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "suggestion";
    button.id = `sugg${index}`;
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", "false");
    button.innerHTML = `${s.icon}<span><span>${escapeHtml(s.title)}</span><small>${escapeHtml(s.detail)}</small></span>`;
    button.addEventListener("mousedown", (e) => e.preventDefault());
    button.addEventListener("click", () => runSuggestion(index));
    box.appendChild(button);
  });
  box.hidden = false;
  $("#searchInput").setAttribute("aria-expanded", "true");
}

function setActiveSuggestion(index) {
  activeSuggestion = index;
  $$(".suggestion").forEach((b, i) => {
    b.classList.toggle("active", i === index);
    b.setAttribute("aria-selected", String(i === index));
  });
  if (index >= 0) $("#searchInput").setAttribute("aria-activedescendant", `sugg${index}`);
  else $("#searchInput").removeAttribute("aria-activedescendant");
}

function go(target) {
  if (!target) return;
  hideSuggestions();
  if (config.newTab) window.open(target, "_blank", "noopener,noreferrer");
  else window.location.href = target;
}

function runSuggestion(index) {
  const s = suggestions[index];
  if (!s) return;
  if (!s.noHistory) saveHistory(s.value);
  $("#searchInput").value = s.noHistory ? "" : s.value;
  go(s.target);
}

function setupSearch() {
  const input = $("#searchInput");
  $("#searchForm").addEventListener("submit", (event) => {
    event.preventDefault();
    if (activeSuggestion >= 0) { runSuggestion(activeSuggestion); return; }
    const query = input.value.trim();
    if (!query) return;
    saveHistory(query);
    go(searchTarget(query));
  });
  input.addEventListener("input", renderSuggestions);
  input.addEventListener("focus", renderSuggestions);
  input.addEventListener("blur", () => setTimeout(hideSuggestions, 120));
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if ($("#searchSuggestions").hidden) renderSuggestions();
      setActiveSuggestion(Math.min(activeSuggestion + 1, suggestions.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestion(Math.max(activeSuggestion - 1, -1));
    } else if (event.key === "Escape") {
      if (!$("#searchSuggestions").hidden) { event.stopPropagation(); hideSuggestions(); } else input.blur();
    }
  });
}

// ===================== Clock =====================
function updateClock() {
  const now = new Date();
  const clock = $("#clock");
  clock.dateTime = now.toISOString();
  clock.textContent = new Intl.DateTimeFormat([], { hour: "2-digit", minute: "2-digit", hour12: !config.clock24 }).format(now);
  $("#date").textContent = new Intl.DateTimeFormat([], { weekday: "long", month: "long", day: "numeric" }).format(now);
}

// ===================== Weather (Open-Meteo, no key) =====================
async function geocodeCity(name) {
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`);
  if (!response.ok) throw new Error("City lookup failed.");
  const data = await response.json();
  const first = data && data.results && data.results[0];
  if (!first) throw new Error(`Couldn't find "${name}".`);
  return { name: first.name, lat: first.latitude, lon: first.longitude };
}

function browserLocate() {
  return Promise.race([
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) { reject(new Error("No geolocation")); return; }
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ name: "Your location", lat: p.coords.latitude, lon: p.coords.longitude }),
        reject,
        { timeout: 8000, maximumAge: 600000 }
      );
    }),
    new Promise((_, reject) => setTimeout(() => reject(new Error("Location timed out")), 9000))
  ]);
}

async function ipLocate() {
  const response = await fetch("https://ipwho.is/");
  if (!response.ok) throw new Error("IP lookup failed.");
  const data = await response.json();
  if (!data.success) throw new Error("IP lookup failed.");
  return { name: data.city || "Your area", lat: data.latitude, lon: data.longitude };
}

async function resolveLocation(askBrowser) {
  const manual = readJson(KEYS.weatherCity, null);
  if (manual && typeof manual.lat === "number") return manual;
  if (askBrowser) {
    try { return await browserLocate(); } catch (error) { /* fall back to IP */ }
  }
  try { return await ipLocate(); } catch (error) { return null; }
}

async function loadWeather(force = false, askBrowser = false) {
  const widget = $("#weather");
  if (!config.show.weather) { widget.hidden = true; return; }
  const manual = readJson(KEYS.weatherCity, null);
  const key = `${manual ? `${manual.lat},${manual.lon}` : "auto"}|${config.units}`;
  const cache = readJson(KEYS.weatherCache, null);

  const render = (data) => {
    $("#weatherIcon").textContent = WEATHER_CODES[data.code] || "🌤️";
    $("#weatherTemp").textContent = `${data.temp}°${config.units.toUpperCase()}`;
    widget.hidden = false;
  };

  if (!force && cache && cache.key === key && Date.now() - cache.fetchedAt < WEATHER_TTL_MS) {
    render(cache.data);
    return;
  }
  try {
    const location = await resolveLocation(askBrowser);
    if (!location) { widget.hidden = true; return; }
    const unit = config.units === "f" ? "fahrenheit" : "celsius";
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${location.lat}&longitude=${location.lon}&current=temperature_2m,weather_code&temperature_unit=${unit}`);
    if (!response.ok) throw new Error("Weather request failed.");
    const json = await response.json();
    const data = { temp: Math.round(json.current.temperature_2m), code: json.current.weather_code };
    writeJson(KEYS.weatherCache, { key, data, fetchedAt: Date.now() });
    render(data);
  } catch (error) {
    console.warn("Weather unavailable:", error);
    widget.hidden = true;
  }
}

async function handleCityChange() {
  const name = $("#setCity").value.trim();
  const errorEl = $("#setCityError");
  errorEl.textContent = "";
  removeKey(KEYS.weatherCache);
  if (!name) {
    writeJson(KEYS.weatherCity, null);
    loadWeather(true);
    return;
  }
  try {
    writeJson(KEYS.weatherCity, await geocodeCity(name));
    loadWeather(true);
  } catch (error) {
    errorEl.textContent = error.message;
  }
}

// ===================== Notes =====================
let noteMode = "write";

function getNotes() {
  const state = readJson(KEYS.notes, null);
  if (state && Array.isArray(state.notes) && state.notes.length) {
    if (!state.notes.some((n) => n.id === state.activeId)) state.activeId = state.notes[0].id;
    return state;
  }
  let legacy = "";
  try { legacy = localStorage.getItem(KEYS.legacyNotes) || ""; } catch (error) { /* ignore */ }
  const fresh = { notes: [{ id: "note-1", title: "Notes", content: legacy }], activeId: "note-1" };
  writeJson(KEYS.notes, fresh);
  removeKey(KEYS.legacyNotes);
  return fresh;
}

function activeNote(state) {
  return state.notes.find((n) => n.id === state.activeId) || state.notes[0];
}

function inlineMarkdown(raw) {
  let text = escapeHtml(raw);
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");
  return text;
}

function markdownLine(line) {
  if (!line.trim()) return "<br>";
  let m = line.match(/^#{1,3}\s+(.+)/);
  if (m) return `<div class="preview-heading">${inlineMarkdown(m[1])}</div>`;
  m = line.match(/^-\s+\[(x| )\]\s+(.+)/i);
  if (m) return `<label class="preview-check"><input type="checkbox" data-check${m[1].toLowerCase() === "x" ? " checked" : ""}><span>${inlineMarkdown(m[2])}</span></label>`;
  m = line.match(/^-\s+(.+)/);
  if (m) return `<ul><li>${inlineMarkdown(m[1])}</li></ul>`;
  return `<p>${inlineMarkdown(line)}</p>`;
}

function renderNotesPreview() {
  const note = activeNote(getNotes());
  const preview = $("#notesPreview");
  preview.innerHTML = note.content.trim() ? note.content.split(/\r?\n/).map(markdownLine).join("") : "<p>No notes yet.</p>";
  $$("[data-check]", preview).forEach((box, index) => {
    box.addEventListener("change", () => toggleCheckLine(index, box.checked));
  });
}

function toggleCheckLine(index, checked) {
  const state = getNotes();
  const note = activeNote(state);
  const lines = note.content.split(/\r?\n/);
  let seen = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (/^-\s+\[(x| )\]\s+/i.test(lines[i]) && ++seen === index) {
      lines[i] = lines[i].replace(/^-\s+\[(x| )\]/i, checked ? "- [x]" : "- [ ]");
      break;
    }
  }
  note.content = lines.join("\n");
  writeJson(KEYS.notes, state);
  $("#notes").value = note.content;
}

function renderNoteTabs() {
  const state = getNotes();
  const tabs = $("#noteTabs");
  tabs.innerHTML = "";
  state.notes.forEach((note) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = `note-tab${note.id === state.activeId ? " active" : ""}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(note.id === state.activeId));
    tab.textContent = note.title || "Untitled";
    tab.addEventListener("click", () => {
      const next = getNotes();
      next.activeId = note.id;
      writeJson(KEYS.notes, next);
      loadNotes();
    });
    tabs.appendChild(tab);
  });
}

function loadNotes() {
  renderNoteTabs();
  $("#notes").value = activeNote(getNotes()).content;
  if (noteMode === "preview") renderNotesPreview();
}

function setNoteMode(mode) {
  noteMode = mode;
  setSegmented($("#noteMode"), mode);
  $("#notes").hidden = mode === "preview";
  $("#notesPreview").hidden = mode !== "preview";
  if (mode === "preview") renderNotesPreview(); else $("#notes").focus();
}

function setupNotes() {
  loadNotes();
  $("#notes").addEventListener("input", (event) => {
    const state = getNotes();
    activeNote(state).content = event.target.value;
    writeJson(KEYS.notes, state);
  });
  $("#noteMode").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-value]");
    if (button) setNoteMode(button.dataset.value);
  });
  $("#noteAdd").addEventListener("click", () => {
    const state = getNotes();
    const id = `note-${Date.now()}`;
    state.notes.push({ id, title: `Note ${state.notes.length + 1}`, content: "" });
    state.activeId = id;
    writeJson(KEYS.notes, state);
    loadNotes();
    setNoteMode("write");
  });
  $("#noteRename").addEventListener("click", () => {
    const state = getNotes();
    const note = activeNote(state);
    const title = window.prompt("Rename note:", note.title || "");
    if (title === null || !title.trim()) return;
    note.title = title.trim().slice(0, 40);
    writeJson(KEYS.notes, state);
    renderNoteTabs();
  });
  $("#noteDelete").addEventListener("click", () => {
    const state = getNotes();
    if (state.notes.length <= 1) { toast("You need at least one note."); return; }
    const note = activeNote(state);
    if (!window.confirm(`Delete "${note.title || "this note"}"?`)) return;
    state.notes = state.notes.filter((n) => n.id !== note.id);
    state.activeId = state.notes[0].id;
    writeJson(KEYS.notes, state);
    loadNotes();
  });
}

// ===================== Keyboard =====================
function handleKeys(event) {
  if (event.key === "Escape") {
    if (document.querySelector("dialog[open]")) return; // dialogs close themselves
    if (!$("#settingsDrawer").hidden || !$("#notesDrawer").hidden) { closeDrawers(); return; }
    if (editing) setEditing(false);
    return;
  }
  const typing = event.target.matches("input, textarea, select") || event.target.isContentEditable;
  if (typing || event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]")) return;

  const key = event.key.toLowerCase();
  if (key === "/") { event.preventDefault(); if (config.show.search) $("#searchInput").focus(); }
  else if (key === "e") { event.preventDefault(); setEditing(!editing); }
  else if (key === "n") { event.preventDefault(); toggleDrawer("notesDrawer"); }
  else if (key === "s") { event.preventDefault(); toggleDrawer("settingsDrawer"); }
}

// ===================== Init =====================
function init() {
  activeThemeId = resolveTheme();
  buildScenes();
  applyAppearance();
  renderTiles();
  updateClock();
  setInterval(updateClock, 1000);
  loadWeather();

  setupSearch();
  setupEditor();
  setupSettings();
  setupNotes();
  setupDragAndDrop();

  $("#tiles").addEventListener("click", handleTileClick);
  $("#folderTiles").addEventListener("click", handleTileClick);
  $("#editToggle").addEventListener("click", () => setEditing(!editing));
  $("#editDone").addEventListener("click", () => setEditing(false));
  $("#settingsToggle").addEventListener("click", () => toggleDrawer("settingsDrawer"));
  $("#notesToggle").addEventListener("click", () => toggleDrawer("notesDrawer"));
  $("#drawerBackdrop").addEventListener("click", closeDrawers);
  $$("[data-drawer-close]").forEach((b) => b.addEventListener("click", closeDrawers));
  document.addEventListener("keydown", handleKeys);
}

init();
