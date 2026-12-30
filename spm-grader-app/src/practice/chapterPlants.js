/** Every chapter's plant. Each one is a function of its growth (0 to 5) and
 * the time in seconds, and returns SVG on a 100 x 122 grid. Used through
 * Plant.tsx. */
const P = (g, a, b) => {
  const x = Math.min(1, Math.max(0, (g - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

const SP = (g, a, b) => {
  const x = Math.min(1, Math.max(0, (g - a) / (b - a))) - 1;
  return x <= -1 ? 0 : 1 + 2.9 * x ** 3 + 1.9 * x * x;
};

const {sin: sin, cos: cos, PI: PI, abs: abs, max: max, min: min, floor: floor} = Math, fr = x => x - floor(x), f1 = n => +n.toFixed(2);

const c = (x, y, r, f, e = "") => r > .05 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}" ${e}/>` : "";

const el = (x, y, a, b, f, e = "") => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(a)}" ry="${f1(b)}" fill="${f}" ${e}/>`;

const ph = (d, f, e = "") => `<path d="${d}" fill="${f}" ${e}/>`;

const ln = (d, s, w, e = "") => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;

const at = (x, y, s, h, r = 0) => s > .02 ? `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(r)}) scale(${f1(s)})">${h}</g>` : "";

const op = (o, h) => o > .02 ? `<g opacity="${f1(min(1, o))}">${h}</g>` : "";

const L1 = "#6fa075", L2 = "#4f8a63", L3 = "#8dbb80", CG = "#5f9a6b", CL = "#86bb8c", INK = "#2c3a45";

const RED = "#e4574f", ORG = "#f08a4b", YEL = "#f2bf2e", GRN = "#4fb36a", BLU = "#4a9bd6", PUR = "#8d74c4", PNK = "#e4688a", CRM = "#fff6d8", GLD = "#e0a93c";

const RB = [ "#e4574f", "#f0903a", "#f2c53d", "#66b56a", "#4a9bd6", "#5c6fcf", "#9a63c4" ];

const leaf = (x, y, r, rot, f = L1) => at(x, y, r / 10, `<path d="M0 0Q-6 -5 0 -11Q6 -5 0 0Z" fill="${f}"/><path d="M0 -1V-8" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>`, rot);

const pair = (y, s, r, f) => leaf(50, y, r * s, -20 - 42 * min(1, s), f) + leaf(50, y, r * s, 20 + 42 * min(1, s), f);

const grow = (d, p, s = L2, w = 3.4) => p > .01 ? ln(d, s, w, `pathLength="1" stroke-dasharray="${f1(p)} 2"`) : "";

const rep = (n, h, from = 0, step = 360 / n) => Array.from({
  length: n
}, (_, i) => `<g transform="rotate(${f1(from + i * step)})">${typeof h == "function" ? h(i) : h}</g>`).join("");

const map = (n, f) => Array.from({
  length: n
}, (_, i) => f(i)).join("");

const ring = (n, r, a, f, q = 0) => {
  let d = "";
  for (let i = 0; i < 72; i++) {
    const w = i * 5 * PI / 180, R = r + a * cos(n * w + q);
    d += (i ? "L" : "M") + f1(R * sin(w)) + " " + f1(-R * cos(w));
  }
  return ph(d + "Z", f);
};

const mix = (a, b, t) => "#" + [ 1, 3, 5 ].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");

const hexa = (r, f, e = "") => ph("M" + [ 0, 1, 2, 3, 4, 5 ].map(i => f1(r * sin(i * PI / 3)) + " " + f1(-r * cos(i * PI / 3))).join("L") + "Z", f, e);

const flo = (f, m = CRM) => rep(5, c(0, -4.6, 3.8, f)) + c(0, 0, 2.7, m);

const seed = g => {
  const s = 1 - P(g, .1, .7), h = 6 * sin(PI * P(g, 0, .35));
  return s > 0 ? el(50, 88 - h, 4.4 * s, 5.6 * s, "#e2b04a") : "";
};

const pot = f => el(50, 91, 17, 3, "#6f523a") + ph("M33 95H67L63 116H37Z", f) + ph("M56 95H67L63 116H54Z", "#000", 'fill-opacity=".08"') + `<rect x="30" y="91" width="40" height="7.5" rx="3" fill="${f}"/><rect x="30" y="91" width="40" height="7.5" rx="3" fill="#000" fill-opacity=".15"/>`;

const flower = (head, o = {}) => (g, t) => {
  const top = 84 - 9.4 * g, b = P(g, 1, 1.6) * (1 - P(g, 1.9, 2.4)), h = .48 * SP(g, 1.8, 2.7) + .52 * SP(g, 3.3, 4.6);
  return (o.stem ? o.stem(g, t, top) : grow(`M50 91V${f1(top)}`, 1)) + (o.bare ? "" : pair(80, SP(g, .3, 1.1), 15, L1) + pair(68, SP(g, 1.3, 2.2), 14, L2)) + (o.few ? "" : pair(57, SP(g, 2.3, 3.2), 11, L1)) + at(50, top + 2, b, ph("M0 -11Q8 -3 0 4Q-8 -3 0 -11Z", o.col || L3) + ph("M-5 0Q0 -5 5 0Q3 5 0 5Q-3 5 -5 0Z", L2)) + (h > .02 ? at(50, top - 3, h, head(t, g), (1 - min(1, h)) * -70) : "");
};

const puff = (a = L1, b = L2, d = L3) => t => c(-17, 4, 14, b) + c(17, 4, 14, b) + c(0, -12 + sin(t * 1.4) * .5, 17, a) + c(-10, -3, 14, a) + c(11, -3, 14, d) + c(0, 6, 12, a) + ln("M0 18Q-1 8 -10 -2M-1 12Q3 4 12 -3M-5 4Q-4 -4 -1 -13M-10 -2L-18 -3M12 -3L20 -1", "#8a6243", 1.8, 'stroke-opacity=".75"');

const twigs = (g, t) => {
  const WD = "#8a6243", b = [ [ -1, 74, 33, 62, 1.1 ], [ 1, 70, 68, 60, 1.4 ], [ -1, 67, 40, 55, 1.7 ], [ 1, 80, 63, 72, 1.9 ] ];
  return b.map(([s, y, X, Y, w], i) => grow(`M50 ${y}Q${50 + s * 8} ${y - 2} ${X} ${Y}`, P(g, w, w + 1.1), WD, i == 3 ? 1.8 : 2.6) + [ [ -34 ], [ 10 ], [ 52 ] ].map(([q], j) => j == 1 && i == 3 ? "" : leaf(X, Y, (i == 3 ? 7 : 9) * SP(g, w + .6 + j * .15, w + 1.5 + j * .15), s * 30 + q + sin(t * 1.7 + i + j) * 5, [ L3, L1, L2 ][(i + j) % 3])).join("")).join("");
};

const trunk0 = (g, t, h) => twigs(g, t) + ph(`M${f1(50 - 4.5 * h)} 91.5Q${f1(50 - 2.4 * h)} ${f1(91 - 12 * h)} ${f1(50 - 1.8 * h - .8)} ${f1(91 - 38 * h)}H${f1(50 + 1.8 * h + .8)}Q${f1(50 + 2.4 * h)} ${f1(91 - 12 * h)} ${f1(50 + 4.5 * h)} 91.5Z`, "#8a6243") + op((h - .7) * 3, ln("M49 86Q48.600 78 49.300 71M51.300 80Q51 74 51.200 68", "#6f4d33", 1));

const tree = (items, o = {}) => (g, t) => {
  const h = P(g, .1, 2), k = SP(g, .9, 3.4);
  return (o.trunk ? (o.twigs ? twigs(g, t) : "") + o.trunk(g, t, h) : trunk0(g, t, h)) + pair(82, P(g, .3, 1) * (1 - P(g, 1.6, 2.6)), 10, L1) + at(50, 46 + (1 - min(1, k)) * 7 + (1 - h) * 38, k, (o.crown || puff())(t, g)) + items.map(([x, y, s, f], i) => at(x, y, s * SP(g, 2 + i * .35, 3.1 + i * .35), typeof f == "function" ? f(t + i * .7, g) : f)).join("") + (o.extra ? o.extra(g, t) : "");
};

const cactus = (tips, o = {}) => (g, t) => {
  const h = P(g, .1, 2.6), b = SP(g, 1.3, 2.8);
  let s;
  if (o.body) s = o.body(g, t); else if (o.ball) s = at(50, 90, max(.12, SP(g, .1, 2.8)), el(0, -20, 22, 21, CG) + [ -13, -5, 5, 13 ].map(x => ln(`M${x * .6} -39Q${x * 1.7} -20 ${x * .6} -2`, CL, 1.5)).join("") + map(9, i => c(-14 + i % 3 * 14, -31 + floor(i / 3) * 11, .9, "#e6f2df"))); else s = ln(`M50 86V${f1(86 - 42 * h)}`, CG, 17 * max(.35, h)) + (b > .02 ? (o.arms || [ [ 1, 70, 14 ], [ -1, 62, 13 ] ]).map(([d, y, u]) => ln(`M${50 + 2 * d} ${y}H${f1(50 + 18 * d * b)}V${f1(y - u * b)}`, CG, 9 * min(1, b))).join("") : "") + op((h - .6) * 2.5, ln("M46 82V50M54 82V50", CL, 1.6));
  return s + tips.map(([x, y, k, f], i) => at(x, y, k * SP(g, 2 + i * .4, 3.2 + i * .4), typeof f == "function" ? f(t + i * .6, g) : f)).join("") + (o.extra ? o.extra(g, t) : "");
};

const apple = c(0, 0, 5.4, "#d9483f") + c(-1.8, -1.8, 1.4, "#f39a8d") + ln("M0 -5Q1 -8 3 -8.5", "#7a5436", 1.4);

const flame = t => at(0, 0, 1, ph("M0 0C-8 -5 -4 -10 -1 -17C6 -11 8 -5 0 0Z", "#e8603c") + ph("M0 0C-4 -3 -2 -6 0 -9C3 -6 4 -3 0 0Z", "#fbc04a"), sin(t * 7) * 5).replace("scale(1)", `scale(1 ${f1(1 + .13 * sin(t * 9))})`);

ph("M-7 0L-5.500 -9H5.500L7 0Z", GLD), c(0, -11, 2.4, "none", `stroke="${GLD}" stroke-width="1.8"`);

const water = c(-5, 3.6, 2.8, "#eef4f8", 'stroke="#b5c4cf" stroke-width=".8"') + c(5, 3.6, 2.8, "#eef4f8", 'stroke="#b5c4cf" stroke-width=".8"') + c(0, 0, 4.6, RED);

const drop = ph("M0 -9Q8 0 5 4.500A6 6 0 0 1 -5 4.500Q-8 0 0 -9Z", BLU) + ln("M-3 2Q-2.500 4.500 0 5", "#d6edfa", 1.4);

const phys5 = {
  Gravitation: tree([ [ 37, 44, 1, apple ], [ 60, 36, 1, apple ], [ 48, 54, 1, apple ] ], {
    extra: (g, t) => {
      const q = fr(t * .6), y = q < .55 ? 54 + 26 * (q / .55) ** 2 : 80 - 5 * abs(sin((q - .55) * 14)) * (1 - q) * 2;
      return op(P(g, 3.6, 4.2) * (q > .9 ? (1 - q) * 10 : 1), at(77, y, 1, apple, q * 90));
    }
  })
};

const bohr = t => rep(8, el(0, -20, 6, 8, "#c9b6ea")) + c(0, 0, 21, "#f3edfc") + [ 10, 17 ].map((r, k) => c(0, 0, r, "none", `stroke="${PUR}" stroke-width="1.500"`) + map(k ? 4 : 2, i => {
  const a = t * (k ? 1.1 : 1.9) + i * PI * 2 / (k ? 4 : 2);
  return c(r * cos(a), r * sin(a), 2.5, BLU);
})).join("") + c(-1.8, 1, 3, RED) + c(1.8, 1, 3, ORG) + c(0, -2, 3, RED);

const PT = [ [ 0, 0 ], [ 7, 0 ], [ 0, 1 ], [ 1, 1 ], [ 5, 1 ], [ 6, 1 ], [ 7, 1 ], [ 0, 2 ], [ 1, 2 ], [ 2, 2 ], [ 3, 2 ], [ 4, 2 ], [ 5, 2 ], [ 6, 2 ], [ 7, 2 ], [ 0, 3 ], [ 1, 3 ], [ 2, 3 ], [ 3, 3 ], [ 4, 3 ], [ 5, 3 ], [ 6, 3 ], [ 7, 3 ] ];

const chemistry = {
  "The Periodic Table of Elements": tree([], {
    crown: (t, g) => '<rect x="-31" y="-19" width="62" height="34" rx="7" fill="#4f8a63"/>' + PT.map(([x, y], i) => {
      const k = SP(g, 1.9 + i * .1, 2.6 + i * .1), hl = floor(t * 5) % PT.length == i ? 1.18 : 1;
      return at(-25.5 + x * 7.3, -13 + y * 7.5, k * hl, `<rect x="-3.200" y="-3.200" width="6.400" height="6.400" rx="1.400" fill="${x < 2 ? ORG : x < 5 ? YEL : x < 7 ? BLU : PUR}"/>`);
    }).join("")
  }),
  Polymer: cactus([], {
    body: (g, t) => {
      const pt = [ [ 50, 80 ], [ 41, 68 ], [ 52, 57 ], [ 42, 46 ], [ 54, 36 ], [ 45, 25 ], [ 57, 16 ] ];
      return pt.map(([x, y], i) => at(x + sin(t * 1.6 + i * .7) * i * .35, y, SP(g, .1 + i * .6, 1 + i * .6), el(0, 0, 8.5, 7.5, i % 2 ? "#83bfa6" : CG, `stroke="${L2}" stroke-width="1.600"`) + c(0, 0, 2.3, i % 2 ? YEL : PNK))).join("");
    }
  })
};

ln("M0 0V-13", "#c9b88a", 6.5), [ [ -2.4, -14 ], [ 2.4, -14 ], [ -2.4, 0 ], [ 2.4, 0 ] ].map(([x, y]) => c(x, y, 4, "#c9b88a")).join(""), ln("M0 0V-13", "#f7f0dd", 4.5), 
c(-2.4, -14, 3, "#f7f0dd"), c(2.4, -14, 3, "#f7f0dd"), c(-2.4, 0, 3, "#f7f0dd"), c(2.4, 0, 3, "#f7f0dd");

const virus = (f, t) => `<g transform="rotate(${f1(t * 40 % 360)})">` + rep(8, ln("M0 -5V-7.500", f, 1.5) + c(0, -8, 1.3, f)) + c(0, 0, 5, f) + "</g>" + c(-1.5, -1, 1, "#fff") + c(1.5, 1, 1, "#fff");

const bee = t => {
  const w = abs(sin(t * 22));
  return el(-1, -4, 2.5, 3.5 * w + 1, "#dff1fa", 'fill-opacity=".9"') + el(2.5, -4, 2.5, 3.5 * w + 1, "#dff1fa", 'fill-opacity=".9"') + el(0, 0, 5.5, 3.8, YEL) + ln("M-1.500 -3V3M1.800 -3V3", INK, 1.5) + c(-4.5, -.5, 1.7, INK);
};

const cellp = (x, y, k, s, t) => at(x, y, k, el(0, 0, 11 * s, 13 * s, "#83bfa6", `stroke="${L2}" stroke-width="2"`) + c(sin(t * 1.5 + x) * 1.2, cos(t * 1.2 + x), 4.4 * s, "#d9739a") + c(-1.2 * s, -1.2 * s, 1.3 * s, "#f5c3d4"));

const helix = (g, t, top) => {
  const H = 91 - top, n = 40, W = i => 10 * sin(i / n * H * .13 + t * 1.6), Y = i => 91 - i / n * H, path = s => map(n + 1, i => (i ? "L" : "M") + f1(50 + s * W(i)) + " " + f1(Y(i)));
  return map(13, i => {
    const k = 1.5 + i * 3;
    return ln(`M${f1(50 + W(k))} ${f1(Y(k))}H50`, [ PNK, YEL, BLU, GRN ][i % 4], 2.2) + ln(`M50 ${f1(Y(k))}H${f1(50 - W(k))}`, [ YEL, PNK, GRN, BLU ][i % 4], 2.2);
  }) + ln(path(-1), L3, 3.2) + ln(path(1), L2, 3.2);
};

const biology = {
  "Cell Biology and Organisation": cactus([], {
    body: (g, t) => at(50, 88, max(.1, SP(g, .1, 3)), el(0, -27, 27, 27, "#83bfa6", `stroke="${L2}" stroke-width="3"`) + el(0, -27, 22, 22, "#a9d6c1") + at(0, 0, SP(g, 1.8, 2.8), c(-4 + sin(t) * 1.5, -29 + cos(t * .8) * 1.5, 8.5, "#d9739a") + c(-5, -30, 3, "#a8456d")) + at(0, 0, SP(g, 2.5, 3.5), el(11 + sin(t * 1.2), -17, 6, 3.2, ORG) + ln("M7 -17L9 -15.500L11 -18.500L13 -15.500L15 -17", "#fff", 1)) + at(0, 0, SP(g, 3, 4), el(-12, -13 + sin(t), 5.5, 3, GRN) + el(10, -40 + cos(t), 5, 3, GRN)) + at(0, 0, SP(g, 3.5, 4.5), [ [ -15, -38 ], [ 3, -10 ], [ 17, -30 ], [ -18, -24 ] ].map(([x, y], i) => c(x + sin(t * 2 + i), y + cos(t * 2 + i), 1.6, YEL)).join("")))
  }),
  "Movement of Substances Across a Plasma Membrane": flower(t => rep(18, c(0, -23, 3, PNK) + c(0, -14.5, 2.7, ORG) + ln("M-1 -20V-17M1 -20V-17", GLD, 1)) + c(0, 0, 12, "#fff3dc") + map(7, i => {
    const q = .5 - .5 * cos(PI * fr(t * .25 + i / 7)), a = i * 2 * PI / 7 + .3;
    return c((30 - 25 * q) * sin(a), -(30 - 25 * q) * cos(a), 2.3, BLU);
  })),
  "Metabolism and Enzymes": flower(t => {
    const q = .5 - .5 * cos(t * 1.6), d = 20 * (1 - q);
    return rep(9, el(-3, -19, 5.5, 7.5, "#a8d5c2"), 50, 32) + ph("M2 0L20 -11A23 23 0 1 0 20 11Z", "#3f9d84") + c(-8, -9, 3, "#7cc4b0") + c(-11, 6, 2.2, "#7cc4b0") + ph(`M${f1(4 + d)} 0L${f1(19 + d)} -9V9Z`, ORG);
  }),
  "Cell Division": cactus([], {
    body: (g, t) => {
      const a = SP(g, .1, 1), b = SP(g, 1.2, 2.4), d = SP(g, 2.6, 3.8), f = SP(g, 3.8, 4.9);
      return cellp(50, 78, a, 1, t) + (b > .02 ? cellp(50 - 15 * b, 78 - 20 * b, b, 1, t) + cellp(50 + 15 * b, 78 - 20 * b, b, 1, t) : "") + (d > .02 ? cellp(35 - 13 * d, 58 - 20 * d, d * .86, 1, t) + cellp(35 + 6 * d, 58 - 23 * d, d * .86, 1, t) + cellp(65 - 6 * d, 58 - 23 * d, d * .86, 1, t) + cellp(65 + 13 * d, 58 - 20 * d, d * .86, 1, t) : "") + [ [ 22, 25 ], [ 41, 22 ], [ 59, 22 ], [ 78, 25 ] ].map(([x, y]) => at(x, y, f, flo(YEL), sin(t + x) * 20)).join("");
    }
  }),
  "Human Immunity": cactus([], {
    ball: 1,
    extra: (g, t) => map(7, i => {
      const a = -78 + i * 26, k = SP(g, 2 + i * .15, 3 + i * .15);
      return `<g transform="translate(50 70) rotate(${a})">` + at(0, -20, k, ln("M0 0V-7M0 -7L-4 -12M0 -7L4 -12", BLU, 2.6)) + "</g>";
    }) + op(P(g, 3.4, 4.2), [ [ 20, 40, 0 ], [ 78, 34, 2 ], [ 48, 16, 4 ] ].map(([x, y, o]) => {
      const k = abs(sin(t * 1.5 + o));
      return at(50 + (x - 50) * (.86 + .2 * k), 52 + (y - 52) * (.86 + .2 * k), .9, virus(RED, t + o));
    }).join(""))
  }),
  "Coordination and Response in Humans": tree([], {
    trunk: (g, t) => {
      const s = [ P(g, .1, 1.3), P(g, 1.2, 2.5), P(g, 2.2, 3.6) ], cl = "#d8b25a";
      const E = [ [ "M50 91V56", 0 ], [ "M50 56L31 42", 1 ], [ "M50 56L69 42", 1 ], [ "M50 56V34", 1 ], [ "M31 42L17 40", 2 ], [ "M31 42L26 26", 2 ], [ "M50 34L40 18", 2 ], [ "M50 34L60 18", 2 ], [ "M69 42L74 26", 2 ], [ "M69 42L83 40", 2 ] ];
      const w = [ 4.5, 3.4, 2.5 ];
      const N = [ [ 17, 40 ], [ 26, 26 ], [ 40, 18 ], [ 60, 18 ], [ 74, 26 ], [ 83, 40 ] ];
      return E.map(([d, i]) => grow(d, s[i], cl, w[i])).join("") + at(50, 56, SP(g, 1, 2), c(0, 0, 8, cl) + c(0, 0, 3.5, "#8a5a2b")) + N.map(([x, y], i) => at(x, y, SP(g, 3 + i * .15, 4 + i * .15) * (1 + .3 * max(0, sin(t * 4 - i))), c(0, 0, 3.6, PUR))).join("") + op(P(g, 2.6, 3.4), N.map(([x, y], i) => {
        const q = fr(t * .8 + i * .17), m = i < 2 ? [ 31, 42 ] : i < 4 ? [ 50, 34 ] : [ 69, 42 ], [a, b, k] = q < .4 ? [ [ 50, 91 ], [ 50, 56 ], q / .4 ] : q < .7 ? [ [ 50, 56 ], m, (q - .4) / .3 ] : [ m, [ x, y ], (q - .7) / .3 ];
        return c(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 2, "#fff", `stroke="${BLU}" stroke-width="1.500"`);
      }).join(""));
    },
    crown: () => ""
  }),
  "Organisation of Plant Tissues and Growth": tree([], {
    crown: (t, g) => c(0, -2, 29, L2) + [ 25, 20, 15, 10, 5 ].map((r, i) => {
      const k = SP(g, 3.8 - i * .45, 4.8 - i * .45);
      return c(0, -2, r * k * (1 + .03 * sin(t * 2 + i)), i % 2 ? "#c99a64" : "#e9cd9f");
    }).join("")
  }),
  "Leaf Structure and Function": flower(t => ph("M0 16C-27 6 -22 -18 0 -33C22 -18 27 6 0 16Z", L3) + ph("M0 16C27 6 22 -18 0 -33Z", L1) + ln("M0 18V-26M0 7L-13 -1M0 7L13 -1M0 -4L-13 -13M0 -4L13 -13M0 -15L-7 -21M0 -15L7 -21", "#e6f2df", 1.5) + [ [ -9, -8 ], [ 9, -8 ], [ -8, 6 ], [ 8, 6 ], [ 0, -10 ] ].map(([x, y], i) => {
    const o = .4 + 1.7 * (.5 + .5 * sin(t * 1.8 + i * .5));
    return el(x, y, 3.4, 4.2, L2) + el(x, y, o, 3, "#173a26");
  }).join("")),
  "Transport in Plants": tree([ [ 38, 42, .7, flo("#fff", YEL) ], [ 61, 36, .7, flo("#fff", YEL) ], [ 52, 55, .7, flo("#fff", YEL) ] ], {
    twigs: 1,
    trunk: (g, t, h) => ln(`M50 89V${f1(91 - 36 * h)}`, "#8a6243", 7 + 9 * h) + op((h - .5) * 2, ln("M46 89V58", "#dff1fa", 4) + ln("M54 89V58", "#fbe6bd", 4) + map(4, i => c(46, 89 - 31 * fr(t * .5 + i / 4), 1.7, BLU) + c(54, 58 + 31 * fr(t * .5 + i / 4), 1.7, ORG)))
  }),
  "Response in Plants": (() => {
    const f = flower(t => rep(13, el(0, -14, 4.4, 8.5, "#f0b429")) + c(0, 0, 9, "#7a4f2a") + c(-2, -2, 4, "#94653a"), {
      few: 1,
      stem: (g, t, top) => ""
    });
    return (g, t) => {
      const a = sin(t * .8) * P(g, 2.6, 3.6), k = P(g, 1.5, 2.8);
      return op(k, at(50 + 36 * a, 14 + 10 * a * a, .9, rep(8, ln("M0 -9V-12", YEL, 2), t * 30 % 360) + c(0, 0, 6.5, YEL))) + (g > .1 ? ln(`M50 91Q50 ${f1(84 - 6 * g)} ${f1(50 + 12 * a)} ${f1(88 - 7 * g)}`, L2, 3.4) : "") + f(g, t).replace(/<g transform="translate\(50 [\d.]+\) rotate\([-\d.]+\) scale\([\d.]+\)"><g transform="rotate\(0\)"><ellipse/, m => m.replace("translate(50 ", `translate(${f1(50 + 12 * a)} `).replace(/ [\d.]+\) rotate/, ` ${f1(88 - 7 * g)}) rotate`));
    };
  })(),
  "Sexual Reproduction in Flowering Plants": flower(t => rep(6, ph("M0 -3C-11 -10 -9 -25 0 -27C9 -25 11 -10 0 -3Z", PNK)) + rep(6, ln("M0 0V-10", "#f8dc8a", 1.5) + c(0, -11, 2, YEL), 30) + ln("M0 0V-7", L3, 2.6) + c(0, -8, 2.6, L3) + at(24 * sin(t * 1.1), -15 + 9 * sin(t * 2.2), 1.15, bee(t)) + map(3, i => c(24 * sin(t * 1.1 - .2 - i * .14), -10 + 9 * sin(t * 2.2 - .4 - i * .28), 1.1, YEL))),
  "Adaptations of Plants in Different Habitats": cactus([ [ 50, 42, 1, flo(PNK) ], [ 68, 54, .7, flo(YEL) ], [ 32, 48, .7, flo(YEL) ] ], {
    extra: (g, t) => op(P(g, 2.4, 3.2), map(10, i => ln(i % 2 ? `M58.500 ${50 + i * 3.3}L62 ${48 + i * 3.3}` : `M41.500 ${53 + i * 3.3}L38 ${51 + i * 3.3}`, "#f2ead0", 1.2))) + op(P(g, 3, 4), at(80, 18, 1, rep(8, ln("M0 -10V-13", YEL, 2.2), t * 25 % 360) + c(0, 0, 7.5, YEL)) + ln(`M14 ${f1(40 + sin(t * 2))}q4 -5 0 -10t0 -10`, ORG, 1.8, 'stroke-opacity=".6"'))
  }),
  Biodiversity: flower(t => rep(8, i => at(0, -6, 1 + .07 * sin(t * 2.5 + i), [ el(0, -11, 5.5, 10, RED), ph("M0 0C-10 -8 -7 -19 0 -21C7 -19 10 -8 0 0Z", PUR), ph("M0 0L-6 -12L0 -21L6 -12Z", YEL), c(-3, -9, 4, BLU) + c(3, -9, 4, BLU) + c(0, -15, 4.5, BLU) + ln("M0 0V-9", BLU, 3), el(0, -11, 6, 9.5, ORG) + c(-2, -13, 1.3, INK) + c(2, -9, 1.3, INK) + c(-1, -6, 1.1, INK), ph("M0 0C-9 -6 -9 -16 -5 -20L0 -15L5 -20C9 -16 9 -6 0 0Z", PNK), ph("M0 0Q-6 -4 -4 -8Q-9 -12 -4 -15Q-4 -21 0 -21Q4 -21 4 -15Q9 -12 4 -8Q6 -4 0 0Z", GRN), el(0, -11, 4, 10.5, "#3f9d84") + ln("M0 -3V-18", "#a8e0cd", 1.5) ][i])) + c(0, 0, 7, CRM, `stroke="${GLD}" stroke-width="2"`)),
  Ecosystem: tree([ [ 62, 37, 1.15, t => `<g transform="translate(0 ${f1(-abs(sin(t * 3)) * 2)})">` + el(0, 0, 6.5, 5, BLU) + c(-5, -4, 3.8, BLU) + ph("M-8.500 -4L-12 -2.800L-8.500 -2Z", ORG) + c(-6, -4.8, .9, INK) + ph("M5 -1L12 -4L10 2Z", "#3478a8") + el(1, 0, 3.6, 2.4, "#8cc4ea") + "</g>" ], [ 35, 47, 1, t => map(5, i => c(-8 + i * 4, -abs(sin(t * 3 - i * .7)) * 2.5, 2.7, i % 2 ? L3 : YEL)) + c(-8.5, -1 - abs(sin(t * 3)) * 2.5, .8, INK) ] ], {
    extra: (g, t) => [ [ 36, 90, 1 ], [ 63, 90, .8 ] ].map(([x, y, k], i) => at(x, y, k * SP(g, 3 + i * .5, 4 + i * .5), ln("M0 0V-5", "#fbeedd", 3) + ph("M-6 -5A6 6 0 0 1 6 -5Z", RED) + c(-2, -7.5, 1, "#fff") + c(2, -6.8, 1, "#fff"))).join("")
  }),
  "Environmental Sustainability": tree([], {
    crown: t => {
      const q = fr(t * .09) * 112;
      return `<clipPath id="eC"><circle cx="0" cy="-3" r="27"/></clipPath>` + c(0, -3, 27, "#5aaee0") + `<g clip-path="url(#eC)">` + [ 0, -112 ].map(o => `<g transform="translate(${f1(q + o)} 0)">` + ph("M-20 -24Q-6 -28 -4 -18Q-2 -10 -10 -8Q-12 2 -18 -4Q-28 -10 -20 -24Z", GRN) + ph("M-12 4Q-2 2 -3 11Q-6 22 -11 20Q-16 12 -12 4Z", GRN) + ph("M20 -22Q34 -28 44 -18Q46 -8 36 -6Q34 6 28 14Q20 8 22 -4Q14 -10 20 -22Z", GRN) + ph("M50 6Q62 2 62 12Q54 18 50 6Z", GRN) + "</g>").join("") + "</g>" + ph("M9 -28.500A27 27 0 0 1 9 22.500A34 34 0 0 0 9 -28.500Z", "#000", 'fill-opacity=".1"');
    }
  }),
  Inheritance: flower(t => ph("M-29 4Q0 -21 29 -4Q16 24 -8 19Q-24 15 -29 4Z", L2) + ph("M-25 4Q0 -14 25 -2Q13 18 -7 14Q-20 11 -25 4Z", "#b5dba3") + map(4, i => c(-15 + i * 10, 3.5 - abs(sin(t * 2.5 - i * .7)) * 3 - (i == 1 || i == 2 ? 1 : 0), 5.2, i == 2 ? YEL : GRN) + c(-16.5 + i * 10, 2 - abs(sin(t * 2.5 - i * .7)) * 3 - (i == 1 || i == 2 ? 1 : 0), 1.4, "#fff", 'fill-opacity=".6"')) + ln("M29 -4Q34 -6 33 -12", L2, 2)),
  Variation: cactus([ [ 50, 40, 1.25, t => at(0, 0, 1, rep(8, el(0, -6, 2.2, 4.5, RED)) + c(0, 0, 3, CRM), t * 20 % 360) ], [ 68, 52, 1, t => at(0, 0, 1 + .08 * sin(t * 3), flo(PUR)) ], [ 32, 45, .8, t => at(0, 0, 1, rep(5, ph("M0 0L-3.500 -6L0 -11L3.500 -6Z", YEL)) + c(0, 0, 2.5, ORG), sin(t * 2) * 20) ], [ 42, 62, .6, t => flo("#fff", YEL) ], [ 58, 74, .7, t => rep(3, el(0, -5, 4, 5, BLU), t * 15 % 360) + c(0, 0, 2.5, CRM) ] ]),
  "Genetic Technology": flower(t => rep(6, i => el(0, -13, 6, 9, i % 3 ? PNK : BLU)) + c(0, 0, 6.5, CRM) + rep(4, i => c(0, -3.5, 1.6, [ PNK, YEL, BLU, GRN ][i]), t * 50 % 360), {
    stem: helix,
    few: 1,
    bare: 1
  })
};

const maths = {
  "Permutation and Combination": flower(t => {
    const n = 6, s = floor(t * .9), q = P(fr(t * .9), .1, .8), pos = [ 0, 1, 2, 3, 4, 5 ];
    for (let i = 0; i < s % 30; i++) {
      const a = i % n, b = (i * 2 + 3) % n;
      if (a != b) [pos[a], pos[b]] = [ pos[b], pos[a] ];
    }
    const a = s % 30 % n, b = (s % 30 * 2 + 3) % n, ang = pos.map(p => p * 60);
    if (a != b) {
      const A = ang[a], B = ang[b];
      ang[a] = A + (B - A) * q;
      ang[b] = B + (A - B) * q;
    }
    return ang.map((d, i) => `<g transform="rotate(${f1(d)})">` + el(0, -16, 7.5, 10.5, [ RED, ORG, YEL, GRN, BLU, PUR ][i]) + "</g>").join("") + c(0, 0, 7, CRM, `stroke="${GLD}" stroke-width="2"`);
  }),
  "Trigonometric Functions": flower(t => {
    const q = t * 2;
    return rep(20, i => {
      const s = sin(i / 20 * 4 * PI - q);
      return ln(`M0 -13V${f1(-20 - 5.5 * s)}`, mix("#4a9bd6", "#e4688a", .5 + .5 * s), 4);
    }) + c(0, 0, 12.5, "#fff", `stroke="${INK}" stroke-width="1.500"`) + ph(`M0 0H${f1(11 * cos(q / 2))}V${f1(-11 * sin(q / 2))}Z`, YEL, 'fill-opacity=".6"') + ln(`M0 0L${f1(11 * cos(q / 2))} ${f1(-11 * sin(q / 2))}`, RED, 2) + c(11 * cos(q / 2), -11 * sin(q / 2), 2.3, RED);
  })
};

const pts = (f, p, s, w, e = "", n = 70) => p > .01 ? ln(map(n + 1, i => {
  const [x, y] = f(i / n * p);
  return (i ? "L" : "M") + f1(x) + " " + f1(y);
}), s, w, e) : "";

const phys6 = {
  Measurement: (g, t) => {
    const h = 54 * P(g, .1, 3), k = SP(g, 1.6, 2.6), y = 66 + 11 * sin(t * 1.1);
    return (h > 1 ? `<rect x="43" y="${f1(91 - h)}" width="14" height="${f1(h)}" rx="1.500" fill="#f3cf7a"/><rect x="53.500" y="${f1(91 - h)}" width="3.500" height="${f1(h)}" fill="#000" fill-opacity=".07"/>` : "") + map(20, i => 87 - i * 2.6 > 91 - h ? ln(`M43.500 ${f1(87 - i * 2.6)}H${i % 5 ? 47 : 50.5}`, INK, .9) : "") + at(50, y, k, `<rect x="-10" y="-5" width="20" height="10" rx="3" fill="${L2}"/><rect x="-4" y="-2.600" width="8" height="5.200" rx="1.200" fill="#e6f2df"/>` + leaf(9, -1, 17, 72, L1) + leaf(-9, -1, 17, -72, L1)) + leaf(43, 84, 13 * SP(g, .5, 1.3), -70, L3) + leaf(57, 84, 13 * SP(g, .7, 1.5), 70, L3) + at(50, 32, SP(g, 2.7, 4.4), rep(12, c(0, -19, 5, YEL)) + c(0, 0, 20, YEL) + c(0, 0, 15.5, "#fffaf0") + rep(12, ln("M0 -14V-11.500", INK, 1.3)) + `<g transform="rotate(${f1(-sin(t * 1.1) * 95)})">` + ln("M0 3V-10", RED, 2.2) + "</g>" + c(0, 0, 2.4, INK));
  },
  "Force and Motion I": (g, t) => {
    const f = p => {
      if (p < .25) {
        const q = p * 4;
        return [ 50 + 14 * (1 - (1 - q) ** 2), 91 - 28 * q ];
      }
      if (p < .75) {
        const a = (p - .25) * 4 * PI;
        return [ 49 + 15 * cos(a), 63 - 15 * sin(a) ];
      }
      const q = (p - .75) * 4;
      return [ 64 - 14 * q * q, 63 - 30 * q ];
    }, p = P(g, .1, 3.2), q = fr(t * .3), u = q * q * (3 - 2 * q), [x, y] = f(u), [a, b] = f(min(1, u + .01)), sp = t * 170;
    return pts(f, p, L2, 3.8) + [ [ .08, -70, .5 ], [ .2, 75, 1 ], [ .5, -75, 1.9 ], [ .85, 72, 2.7 ] ].map(([z, r, s]) => {
      const [lx, ly] = f(z);
      return leaf(lx, ly, 14 * SP(g, s, s + .9), r + sin(t * 5 + z * 9) * 6, z > .4 ? L3 : L1);
    }).join("") + at(50, 31, SP(g, 3, 4.5), `<g transform="rotate(${f1(sp % 360)})">` + rep(6, ph("M0 0C-3 -13 5 -24 16 -20C13 -13 8 -7 0 0Z", ORG) + ph("M0 0C5 -9 10 -15 16 -20C13 -13 8 -7 0 0Z", "#d96a30")) + "</g>" + c(0, 0, 4, "#fbe08a")) + op(P(g, 3.2, 3.8), at(x, y, 1, ph("M-5 1A5 5 0 0 1 5 1Z", RED) + c(5, -.5, 2, INK) + c(-1.5, -1.5, .9, INK) + c(1.7, -1, .8, INK) + ln("M-8 -1H-12M-8 -4H-11", "#9aa79a", 1.1), Math.atan2(b - y, a - x) * 180 / PI));
  },
  Pressure: (g, t) => {
    const h = 40 * P(g, .2, 2.4), s = sin(t * 1.5) * P(g, 3.2, 4), top = 84 - h, yl = 84 - h * .62 + 8 * s, yr = 84 - h * .62 - 3.2 * s, G = "#e9f6f3";
    if (h < 1) return "";
    const gl = `M27 ${f1(top)}V84H77V${f1(top)}H57V74H36V${f1(top)}Z`;
    return ln("M50 91V84", L2, 6) + ph(h > 12 ? gl : `M27 ${f1(top)}H77V84H27Z`, G) + (h > 12 ? ph(`M27 ${f1(min(74, yl))}H36V74H57V${f1(min(74, yr))}H77V84H27Z`, BLU) + map(5, i => c(60 + i * 3.4, 82 - fr(t * .4 + i * .23) * max(4, 82 - yr - 4), 1, "#fff", 'fill-opacity=".7"')) : "") + ln(h > 12 ? `M27 ${f1(top)}V84H77V${f1(top)}M36 ${f1(top)}V74H57V${f1(top)}` : `M27 ${f1(top)}V84H77V${f1(top)}`, L2, 2.6) + leaf(27, 72, 13 * SP(g, 1.2, 2.1), -68, L1) + leaf(77, 70, 14 * SP(g, 1.5, 2.4), 68, L1) + leaf(27, 58, 10 * SP(g, 2.1, 3), -60, L3) + leaf(77, 56, 11 * SP(g, 2.3, 3.2), 60, L3) + (h > 24 ? `<rect x="28.300" y="${f1(yl - 4)}" width="6.400" height="4" rx="1" fill="#8a949c"/>` + ln(`M31.500 ${f1(yl - 4)}V${f1(yl - 20 * P(g, 2.4, 3.2))}`, L2, 2.6) + at(31.5, yl - 21, .85 * SP(g, 2.8, 3.8), flo(PNK)) + op(max(0, s), ph(`M31.500 ${f1(yl - 31)}l-4.500 -5h3v-6h3v6h3z`, RED)) + `<rect x="58.300" y="${f1(yr - 4)}" width="17.400" height="4" rx="1" fill="#8a949c"/>` + ln(`M67 ${f1(yr - 4)}V${f1(yr - 22 * P(g, 2.4, 3.2))}`, L2, 3.4) + at(67, yr - 27, SP(g, 3, 4.4), rep(10, el(0, -12, 4.5, 7, PUR)) + c(0, 0, 7.5, YEL)) : "");
  },
  Electromagnetism: (g, t) => {
    const m = P(g, .2, 1.4), p = P(g, .8, 3.2), n = 6;
    let back = "", front = "";
    for (let i = 0; i < n; i++) {
      const q = P(p, i / n, (i + 1) / n), y = 85 - i * 7.5;
      front += grow(`M38 ${y}Q50 ${y + 5} 62 ${y - 4}`, q, L2, 3.6);
      back += q > 0 ? ln(`M62 ${y - 4}Q50 ${y - 9} 38 ${y - 7.5}`, L3, 2.4, `opacity="${f1(q)}"`) : "";
    }
    const D = `stroke-dasharray="6 3.500" stroke-dashoffset="${f1(-t * 11)}"`, lp = (s, w, i) => {
      const k = P(g, 2.3 + i * .5, 3.6 + i * .5);
      return op(k, `<g transform="translate(50 60) scale(${f1(s * k)} ${f1(.5 + .5 * k)})">` + ph(`M4 -25C${w * .6} ${-46 - i * 2} ${w} -30 ${w} 0C${w} 26 ${w * .6} 34 6 24C${w * .55} 22 ${w - 9} 14 ${w - 9} 0C${w - 9} -20 ${w * .5} -34 4 -25Z`, i ? L3 : L1, 'fill-opacity=".75"') + ln(`M4 -26C${w * .6} ${-44 - i * 2} ${w - 4} -28 ${w - 4} 0C${w - 4} 22 ${w * .6} 30 6 24`, "#fff", 1.5, D) + "</g>");
    };
    return [ 1, 0 ].map(i => lp(1, i ? 42 : 28, i) + lp(-1, i ? 42 : 28, i)).join("") + back + (m > 0 ? `<g transform="translate(50 91) scale(1 ${f1(m)})"><rect x="-7" y="-58" width="14" height="29" rx="2" fill="${RED}"/><rect x="-7" y="-29" width="14" height="30" fill="${BLU}"/></g>` : "") + front + at(50, 20, SP(g, 3.3, 4.7), rep(8, el(0, -13, 4.5, 6, GLD)) + c(0, 0, 12, "#fffaf0", `stroke="${INK}" stroke-width="1.800"`) + `<g transform="rotate(${f1(35 * sin(t * 2) * (.4 + .6 * abs(cos(t * .5))))})">` + ph("M-3 0L0 -9.500L3 0Z", RED) + ph("M-3 0L0 9.500L3 0Z", BLU) + "</g>");
  },
  "Nuclear Physics": (g, t) => {
    const N = [ [ 50, 70 ], [ 33, 54 ], [ 67, 54 ], [ 23, 36 ], [ 42, 36 ], [ 58, 36 ], [ 77, 36 ] ], par = [ -1, 0, 0, 1, 1, 2, 2 ], lv = [ 0, 1, 1, 2, 2, 2, 2 ], S = [ .8, 1.7, 2.7 ], tip = [ [ 15, 20 ], [ 27, 17 ], [ 37, 18 ], [ 46, 16 ], [ 54, 16 ], [ 63, 18 ], [ 73, 17 ], [ 85, 20 ] ], wv = fr(t * .35) * 4.5, nuc = (x, y, k, i) => at(x + sin(t * 17 + i) * .5, y + cos(t * 21 + i) * .5, k, c(-2.6, 1.6, 4, RED) + c(2.8, 1.4, 4, BLU) + c(0, -2.8, 4, ORG));
    return grow("M50 91V70", P(g, .1, 1), L2, 4.5) + leaf(50, 83, 12 * SP(g, .4, 1.2), -64) + leaf(50, 83, 12 * SP(g, .5, 1.3), 64) + N.map(([x, y], i) => i ? grow(`M${N[par[i]].join(" ")}L${x} ${y}`, P(g, S[lv[i] - 1] + .3, S[lv[i]] + .2), L2, 4 - lv[i] * .6) : "").join("") + tip.map(([x, y], i) => grow(`M${N[3 + (i >> 1)].join(" ")}L${x} ${y}`, P(g, 3.1, 4), L2, 2.2) + at(x, y, SP(g, 3.6 + i * .05, 4.5 + i * .05), flo(YEL, ORG), t * 30)).join("") + [ [ 1, -60 ], [ 2, 60 ] ].map(([i, r]) => leaf((N[0][0] + N[i][0]) / 2, (N[0][1] + N[i][1]) / 2, 9 * SP(g, 1.8, 2.7), r, L3)).join("") + N.map(([x, y], i) => nuc(x, y, (1.3 - lv[i] * .15) * SP(g, S[lv[i]], S[lv[i]] + .9) * (1 + .35 * max(0, 1 - abs(wv - lv[i] - .3) * 2.5)), i)).join("") + op(P(g, 4, 4.6), N.map(([x, y], i) => {
      const q = wv - lv[i] - .3;
      return q > 0 && q < 1 ? rep(3, c(0, -6 - 15 * q, 1.6, YEL, `fill-opacity="${f1(1 - q)}" stroke="${ORG}" stroke-width=".7"`), i * 40).replace(/^/, `<g transform="translate(${x} ${y})">`) + "</g>" : "";
    }).join(""));
  },
  "Quantum Physics": (g, t) => {
    const Y = [ 83, 67, 56, 48.5, 43.5 ], seq = [ 0, 2, 1, 3, 0, 4, 2 ], T = t * .8, i = floor(T) % 7, a = seq[i], b = seq[(i + 1) % 7], q = P(fr(T), .55, .75), y = Y[a] + (Y[b] - Y[a]) * q, e = fr(T), down = b < a;
    return Y.map((yy, i) => {
      const s = .3 + i * .55, k = SP(g, s, s + .9), w = 26 - i * 2.5;
      return k > .02 ? ln(`M50 ${i ? Y[i - 1] - 3 : 91}V${f1(yy + 3)}`, L2, 2.6, 'stroke-dasharray=".1 4.300"') + leaf(50, yy, w * k, -86, i % 2 ? L3 : L1) + leaf(50, yy, w * k, 86, i % 2 ? L3 : L1) + ln(`M${f1(50 - 6 * k)} ${yy}H${f1(50 + 6 * k)}`, PUR, 3) : "";
    }).join("") + op(P(g, 3, 3.6), c(50, y - 3.5, 6, YEL, 'fill-opacity=".35"') + c(50, y - 3.5, 3.3, YEL, 'stroke="#c98a14" stroke-width=".9"') + (down && e > .62 ? `<g transform="translate(${f1(58 + (e - .62) * 50)} ${f1((Y[a] + Y[b]) / 2)})" opacity="${f1((1 - e) * 2.6)}">` + ln("M0 0q2.500 -7 5 0t5 0t5 0", RED, 2) + "</g>" : "")) + at(50, 24, SP(g, 3, 4.5), rep(9, el(0, -17, 4.5, 6, "#c9b6ea")) + c(0, 0, 17, "#5a4a9c") + map(3, i => {
      const r = 4 + i * 5 + fr(t * .7) * 5;
      return r < 17 ? ln(`M0 ${f1(-r)}A${f1(r)} ${f1(r)} 0 0 0 0 ${f1(r)}`, "#cbbcf5", 2) : "";
    }) + map(7, i => {
      const q = fr(t * .35 + i / 7), a = (i * 41 % 160 + 10) * PI / 180;
      return c(16 * q * sin(a), -16 * q * cos(a), 1.8, "#ffd84d", `fill-opacity="${f1(1.2 - q)}"`);
    }) + c(0, 0, 3.6, "#ffd84d"));
  }
};

const get = (l, n) => l[n], SPN = (a, h) => `<g transform="rotate(${f1(a % 360)})">${h}</g>`;

const tube = (g, t, top, f, lv) => {
  const H = 91 - top, l = (H - 4) * lv;
  return ln(`M50 89V${f1(top + 3)}`, "#b9d3dc", 11) + ln(`M50 89V${f1(top + 3)}`, "#f4fafb", 8) + ln(`M50 88V${f1(88 - l)}`, f, 5) + ln(`M47.500 86V${f1(top + 5)}`, "#fff", 1.2, 'stroke-opacity=".7"');
};

const twist = (a, b, k = 1) => (g, t, top) => {
  const H = 91 - top, f = s => u => [ 50 + s * 6 * sin(u * H * .16 + t * k) * min(1, u * 6), 91 - H * u ];
  return pts(f(-1), 1, b, 3.6) + pts(f(1), 1, a, 3.6);
};

const up = (f, n = 4, dir = 1) => (g, t, top) => {
  const H = 89 - top;
  return ln(`M50 91V${f1(top)}`, L2, 7) + ln(`M50 90V${f1(top + 1)}`, "#dcefdc", 3.6) + (H > 8 ? map(n, i => {
    const q = fr(t * .35 + i / n);
    return at(50, dir > 0 ? 89 - H * q : top + H * q, 1, typeof f == "function" ? f(i) : c(0, 0, 1.9, f));
  }) : "");
};

const pairAt = (g, a, b) => pair(80, SP(g, .3, 1.1), 15, a) + pair(66, SP(g, 1.3, 2.2), 14, b);

const P2 = (stem, head, o = {}) => flower(head, {
  stem: stem,
  few: 1,
  ...o
});

const swap = (l, o) => ({
  ...l,
  ...o
});

const W2 = (g, t) => {
  const f = s => p => [ 50 + s * 11 * sin(p * 4 * PI - t * 2) * min(1, p * 5), 91 - 67 * p ], F = f(1), G = f(-1);
  return pts(G, P(g, 1.6, 4), "#86c2dc", 3) + pts(F, P(g, .1, 3.2), "#3f97b5", 3.6) + [ [ .125, .8, 1 ], [ .375, 1.5, -1 ], [ .625, 2.3, 1 ], [ .125, 2.5, -1 ], [ .375, 2.9, 1 ], [ .625, 3.3, -1 ] ].map(([p, s, d], i) => {
    const [x, y] = (i % 2 ? i < 3 ? F : G : i < 3 ? F : G)(p);
    return leaf(x, y, 11 * SP(g, s, s + .9), d * (68 + 10 * cos(p * 4 * PI - t * 2)), i < 3 ? "#4fa7a0" : "#8fcfc6");
  }).join("") + at(50, 22, SP(g, 3.4, 4.8), SPN(sin(t) * 14, ring(9, 14.5 + .8 * sin(t * 2), 1.6, "#a9d8ee") + ring(9, 9.5 + .8 * sin(t * 2 - 1), 1.3, "#5fb0dc") + c(0, 0, 4, "#e9f7fd")));
};

P2((g, t, top) => {
  const lv = min(1, .12 + .88 * P(g, .4, 4.6)) * (.97 + .03 * sin(t * 2));
  return tube(g, t, top, RED, lv) + map(8, i => {
    const y = 78 - i * 5;
    return y > top + 5 ? ln(`M56.500 ${y}H59.500`, INK, 1.2) : "";
  }) + pair(82, SP(g, .4, 1.2), 15, L1) + pair(66, SP(g, 1.5, 2.4), 14, L2) + c(50, 87, 7.5, RED) + c(47.5, 84.5, 1.8, "#fff", 'fill-opacity=".6"');
}, t => rep(8, at(0, -3, 1, flame(t)), 0).replaceAll("", "") + c(0, 0, 7, "#fbe08a"), {
  bare: 1
});

const heatHead = t => rep(9, i => {
  const k = 1 + .12 * sin(t * 6 + i * 2);
  return `<g transform="scale(1 ${f1(k)})">` + ph("M0 -4C-9 -12 -3 -17 -2 -25C5 -19 8 -11 0 -4Z", "#e8603c") + ph("M0 -4C-5 -9 -2 -13 0 -17C4 -12 5 -8 0 -4Z", "#f6a63a") + "</g>";
}) + c(0, 0, 7, "#fbe08a");

const lightStem = (g, t, top) => {
  const k = P(g, .2, 1.8), m = (91 + top) / 2, D = `stroke-dasharray="5 4" stroke-dashoffset="${f1(-t * 12)}"`, w = 13 * k, d = s => `M50 90L${f1(50 + s * w)} ${f1(m)}L50 ${f1(top)}`;
  return ph(`M50 90L${f1(50 - w)} ${f1(m)}L50 ${f1(top)}L${f1(50 + w)} ${f1(m)}Z`, "#ffe98a", 'fill-opacity=".4"') + [ -1, 0, 1 ].map(s => ln(d(s), YEL, 2.4) + ln(d(s), "#fff", 1, D)).join("") + at(50, m, SP(g, 1, 2.2), el(0, 0, 20, 5.5, "#cfe6f2", 'stroke="#8fb9cf" stroke-width="1.800"') + ln("M-12 -1.500Q-6 -3.300 2 -3.300", "#fff", 1.5)) + pair(86, SP(g, .4, 1.3), 14, L1);
};

const pulley = (g, t) => {
  const h = P(g, .1, 1.8), w = (P(g, 1, 2.4), SP(g, 1.8, 2.8)), r = P(g, 2.3, 3.3), q = t * .9, s = (sin(q) + .25 * sin(q * 2)) * 10 * P(g, 3.8, 4.5), y1 = 62 + s, y2 = 62 - s;
  return ln(`M50 91V${f1(91 - 55 * h)}`, L2, 4.2) + pair(83, SP(g, .3, 1.1), 15, L1) + pair(72, SP(g, 1.2, 2.1), 12, L2) + (r > 0 ? ln(`M34 32V${f1(32 + (y1 - 32) * r)}M66 32V${f1(32 + (y2 - 32) * r)}`, "#b98a52", 2) : "") + at(50, 32, w, rep(12, el(0, -17.5, 4.5, 6, GLD)) + c(0, 0, 16, "#8a6243") + c(0, 0, 12.5, "#f3dfb4") + SPN(-s * 3.6, rep(6, ln("M0 -3V-11", "#8a6243", 2.2))) + c(0, 0, 3.6, "#8a6243")) + at(34, y1 + 6, SP(g, 2.9, 3.9) * 1.25, apple, sin(t * 2) * 4) + at(66, y2 + 6, SP(g, 3.2, 4.2) * 1.25, apple, -sin(t * 2) * 4) + op(P(g, 4, 4.7), [ [ 24, y1 + 6, -s ], [ 76, y2 + 6, s ] ].map(([x, y, v]) => abs(v) > 1 ? at(x, y, .55, ph("M-6 0H6L0 -11Z", v > 0 ? BLU : RED), v > 0 ? 0 : 180) : "").join(""));
};

const elec2 = (g, t) => {
  const o = P(g, 3.6, 4.2), k = P(g, .1, 2.6);
  return `<g transform="translate(0 -7)">` + grow("M50 98V88", P(g, .1, .4), L2, 5) + grow("M50 88H36Q26 88 26 78V52Q26 42 36 42H50", k, L2, 4.4) + grow("M50 88H64Q74 88 74 78V52Q74 42 64 42H50", k, L2, 4.4) + leaf(26, 72, 13 * SP(g, 1, 1.9), -68, L1) + leaf(74, 72, 13 * SP(g, 1.2, 2.1), 68, L1) + leaf(26, 56, 11 * SP(g, 1.7, 2.6), -60, L3) + leaf(74, 56, 11 * SP(g, 1.9, 2.8), 60, L3) + op(o, map(9, i => {
    const q = fr(t * .22 + i / 9) * 152, p = q < 24 ? [ 50 - q, 88 ] : q < 70 ? [ 26, 88 - (q - 24) ] : q < 118 ? [ 26 + (q - 70), 42 ] : [ 74, 42 + (q - 118) ];
    return q < 152 && p[0] > 40 && p[0] < 60 && p[1] > 80 ? "" : c(p[0], p[1], 2.1, "#fff27a", 'stroke="#d99a1c" stroke-width=".7"');
  })) + at(50, 88, SP(g, 2, 3), '<rect x="-15" y="-7" width="30" height="14" rx="3" fill="#3d4b57"/><rect x="4" y="-7" width="11" height="14" rx="3" fill="#e39a3b"/><rect x="15" y="-3" width="3" height="6" rx="1" fill="#8a949c"/>' + ln("M-10 0H-5M7 0H12M9.500 -2.500V2.500", "#fff", 1.8)) + at(50, 42, .92 * SP(g, 2.7, 4.2), rep(9, i => ph("M-4 -14L0 -22L4 -14Z", YEL, `fill-opacity="${f1(.35 + .65 * o * (.75 + .25 * sin(t * 6 + i * 2)))}"`), 0).replace(/^/, `<g transform="translate(0 -14)">`) + c(0, 0, 17, "#ffe27a", `fill-opacity="${f1(o * (.4 + .15 * sin(t * 5)))}"`) + c(0, 0, 12.5, o > .5 ? "#ffd84d" : "#eef2f4", 'stroke="#d99a1c" stroke-width="1.500"') + ln("M-4 9L-3 -1L-1 3L1 -1L3 3L4 9", o > .5 ? "#c9600f" : "#9aa5ab", 1.5) + '</g><rect x="-6" y="-4" width="12" height="8" rx="2" fill="#8a949c"/>' + ln("M-6 0H6", "#6c767d", 1.2)) + "</g>";
};

const npn = (g, t) => {
  const o = P(g, 3.7, 4.3), k = SP(g, 1.2, 2.4), puls = .5 + .5 * sin(t * 1.6), on = o * (puls > .35 ? 1 : 0), Cc = [ [ 62, 22 ], [ 62, 45 ], [ 46, 54 ] ], Em = [ [ 46, 64 ], [ 62, 74 ], [ 62, 80 ], [ 50, 84 ], [ 50, 91 ] ];
  const al = (a, u) => {
    const l = a.slice(1).map((b, i) => Math.hypot(b[0] - a[i][0], b[1] - a[i][1]));
    let z = u * l.reduce((x, y) => x + y), i = 0;
    while (i < l.length - 1 && z > l[i]) z -= l[i++];
    z /= l[i];
    return [ a[i][0] + (a[i + 1][0] - a[i][0]) * z, a[i][1] + (a[i + 1][1] - a[i][1]) * z ];
  }, D = a => "M" + a.map(p => p.join(" ")).join("L");
  return grow(D([ ...Em ].reverse()), P(g, .1, 1.5), L2, 3.8) + leaf(50, 88, 12 * SP(g, .3, 1.1), -68, L1) + leaf(56, 82, 11 * SP(g, .5, 1.3), 64, L1) + at(52, 59, k, c(0, 0, 19, "#eef6ea", `stroke="${L2}" stroke-width="2.600"`)) + op(k, ln(D(Em.slice(0, 3)), L2, 3.8) + ph("M57 71.200L49.500 70.700L53.700 64.200Z", ORG)) + grow(D([ ...Cc ].reverse()), P(g, 1.9, 3), L2, 3.8) + grow("M46 59H16", P(g, 2, 3), L2, 3.2) + op(P(g, 1.7, 2.3), ln("M46 48V70", INK, 4.2)) + leaf(26, 59, 11 * SP(g, 2.6, 3.4), -30, L3) + leaf(62, 36, 11 * SP(g, 2.7, 3.5), 66, L1) + at(15, 59, SP(g, 2.7, 3.7) * (1 + .12 * puls), flo(BLU)) + op(on, c(20 + 26 * fr(t * 1.2), 59, 1.9, BLU, 'stroke="#fff" stroke-width=".7"') + map(5, i => {
    const [x, y] = al([ ...Cc, ...Em.slice(0, 4) ], fr(t * .55 + i / 5));
    return c(x, y, 2.3, "#fff27a", 'stroke="#d99a1c" stroke-width=".7"');
  })) + at(62, 23, 1.9 * SP(g, 2.9, 4.3), c(0, -6, 11, RED, `fill-opacity="${f1(.3 * on)}"`) + ph("M-5 0V-6A5 5 0 0 1 5 -6V0Z", RED, `fill-opacity="${on ? 1 : .5}"`) + `<rect x="-6.500" y="-1.500" width="13" height="3" rx="1.200" fill="${RED}"/>` + ln("M-2 -7.500Q-1.500 -9 0 -9.200", "#fff", 1.3));
};

const q6 = get(phys6, "Quantum Physics"), quantum2 = (g, t) => {
  q6(min(g, 2.99), t);
  const k = SP(g, 3, 4.5);
  const Yq = [ 83, 67, 56, 48.5, 43.5 ], seq = [ 0, 2, 1, 3, 0, 4, 2 ], T = t * .8, i = floor(T) % 7, q = P(fr(T), .55, .75), yy = Yq[seq[i]] + (Yq[seq[(i + 1) % 7]] - Yq[seq[i]]) * q;
  return q6(min(g, 2.99), t) + (g > 3 ? leaf(50, 43.5, 16, -86, L1) + leaf(50, 43.5, 16, 86, L1) : "") + op(P(g, 3, 3.6), c(50, yy - 3.5, 6, YEL, 'fill-opacity=".35"') + c(50, yy - 3.5, 3.3, YEL, 'stroke="#c98a14" stroke-width=".9"')) + at(50, 25, k * .95, rep(6, el(0, -11, 5, 8, "#b79be0"), t * 12 % 360) + [ 0, 60, 120 ].map((a, j) => `<g transform="rotate(${a})">` + el(0, 0, 24, 8, "none", 'stroke="#6c55b0" stroke-width="1.800"') + c(24 * cos(t * 2.2 + j * 2.1), 8 * sin(t * 2.2 + j * 2.1), 2.9, BLU) + "</g>").join("") + c(0, 0, 5 + .4 * sin(t * 4), "#ffd84d"));
};

get(phys5, "Light and Optics");

const L5head = t => rep(7, i => {
  const k = max(0, cos(t * 2.2 - i / 7 * 2 * PI));
  return el(0, -15 - 2 * k, 6.4, 10.5 + 1.6 * k, RB[i]);
}) + c(0, 0, 7.5, "#fff", 'stroke="#dfe6ea" stroke-width="1.500"');

const physics = swap(phys6, {
  Gravitation: get(phys5, "Gravitation"),
  Heat: flower(heatHead, {
    bare: 1,
    few: 1,
    stem: (g, t, top) => {
      const lv = min(1, .12 + .88 * P(g, .4, 4.6)) * (.97 + .03 * sin(t * 2));
      return pair(80, SP(g, .4, 1.2), 17, L1) + pair(63, SP(g, 1.5, 2.4), 16, L2) + tube(g, t, top, RED, lv) + map(8, i => {
        const y = 77 - i * 5;
        return y > top + 6 ? ln(`M52.500 ${y}H54.500`, INK, 1) : "";
      }) + (g > .3 ? c(50, 87, 7 * P(g, .2, .8), RED) + c(47.5, 84.5, 1.8, "#fff", 'fill-opacity=".6"') : "");
    }
  }),
  Waves: W2,
  "Light and Optics": flower(L5head, {
    bare: 1,
    few: 1,
    stem: lightStem
  }),
  "Force and Motion II": pulley,
  Electricity: elec2,
  Electronics: npn,
  "Quantum Physics": quantum2
});

const nodes = (N, E, g, t, w = 3.6) => E.map(([a, b, s, dbl]) => {
  const p = P(g, s, s + .8);
  if (p <= 0) return "";
  const [x, y] = N[a], [X1, Y1] = N[b], dx = (X1 - x) * p, dy = (Y1 - y) * p, L = Math.hypot(dx, dy) || 1, ox = -dy / L * 2.6, oy = dx / L * 2.6;
  return dbl ? ln(`M${f1(x + ox)} ${f1(y + oy)}l${f1(dx)} ${f1(dy)}M${f1(x - ox)} ${f1(y - oy)}l${f1(dx)} ${f1(dy)}`, L2, 2.4) : ln(`M${x} ${y}l${f1(dx)} ${f1(dy)}`, L2, w);
}).join("") + N.map(([x, y, r, f, s], i) => r ? at(x + sin(t * 2 + i) * .6, y + cos(t * 2.3 + i) * .6, SP(g, s, s + .9), c(0, 0, r, f, f == "#eef2f4" ? 'stroke="#b9c4ca" stroke-width="1.200"' : "") + c(-r * .3, -r * .3, r * .28, "#fff", 'fill-opacity=".5"')) : "").join("");

const H_ = "#eef2f4", C_ = "#4b5560";

const flaskHead = t => ph("M-5 -22H5V-8L17 12Q18 18 12 18H-12Q-18 18 -17 12L-5 -8Z", "#f4fafb", 'stroke="#8b9bb0" stroke-width="2.200"') + ph(`M-11 3Q-5 ${f1(3 + sin(t * 3) * 2.4)} 0 3T11 3L15 12Q16 16 12 16H-12Q-16 16 -15 12Z`, GRN) + ln("M-7 -22H7", "#8b9bb0", 3) + map(5, i => {
  const q = fr(t * .55 + i / 5);
  return c(-6 + i * 3 + sin(q * 8) * 1.5, 13 - 36 * q, 1.3 + i % 2, q > .45 ? "#bfe6c4" : "#d5f2d8", `fill-opacity="${f1(1 - q * .7)}"`);
});

const micelle = t => rep(12, i => ln(`M0 -9Q${f1(2.5 * sin(t * 3 + i))} -13 0 -17`, GLD, 1.8) + c(0, -20, 3.7, i % 2 ? BLU : "#7cc0ea")) + c(0, 0, 9.5 + .5 * sin(t * 2), YEL) + c(-3, -3, 2.3, "#fff", 'fill-opacity=".6"');

const watch = t => c(0, -21, 3, "#8a949c") + rep(10, el(0, -17, 5, 7, "#9fd3e6"), 18) + c(0, 0, 16.5, "#fff", `stroke="${INK}" stroke-width="2.600"`) + rep(12, ln("M0 -13V-11", INK, 1.2)) + SPN(t * 140, ph("M0 0V-12A12 12 0 0 0 -8.500 -8.500Z", ORG, 'fill-opacity=".35"') + ln("M0 2V-11", RED, 2)) + c(0, 0, 2, INK);

const scale = (g, t) => {
  const h = P(g, .1, 1.9), b = SP(g, 1.5, 2.7), a = sin(t * 1.4) * 5 * (1 - P(g, 4, 4.8) * .6), R = a * PI / 180, X0 = 27 * b, pan = (s, k, h2) => {
    const x = 50 + s * X0 * cos(R), y = 36 + s * X0 * sin(R);
    return ln(`M${f1(x)} ${f1(y)}L${f1(x - 11 * b)} ${f1(y + 20 * b)}M${f1(x)} ${f1(y)}L${f1(x + 11 * b)} ${f1(y + 20 * b)}`, "#b98a52", 1.3) + at(x, y + 20 * b, b, h2 + ph("M-14 0H14Q11 7 0 7Q-11 7 -14 0Z", GLD));
  };
  const hh = c(-2.8, 0, 2.8, H_, 'stroke="#b5c4cf" stroke-width=".8"') + c(2.8, 0, 2.8, H_, 'stroke="#b5c4cf" stroke-width=".8"'), oo = c(-3, 0, 3.7, RED) + c(3, 0, 3.7, RED);
  const k1 = SP(g, 2.5, 3.3), k2 = SP(g, 3.1, 4);
  return ln(`M50 91V${f1(91 - 55 * h)}`, L2, 4.2) + pair(82, SP(g, .3, 1.1), 15, L1) + pair(69, SP(g, 1.2, 2.1), 13, L2) + (b > .02 ? `<g transform="rotate(${f1(a)} 50 36)">` + ln(`M${f1(50 - X0)} 36H${f1(50 + X0)}`, L2, 3.8) + "</g>" + pan(-1, 1, at(-6, -3, k1, hh) + at(6, -3, k1, hh) + at(0, -9, k1, oo)) + pan(1, 1, at(-6, -3.5, k2, water) + at(6, -3.5, k2, water)) : "") + at(50, 29, SP(g, 3, 4.3) * 1.5, flo(PUR));
};

const cell2 = (g, t) => {
  const h = P(g, .1, 2.2), w = P(g, 2, 3.2), o = P(g, 3.7, 4.4), y = 91 - 46 * h;
  return ln(`M37 90V${f1(y)}`, "#8fa0ae", 7) + ln(`M63 90V${f1(y)}`, "#d98149", 7) + [ [ 37, 78, -68, .6 ], [ 63, 76, 68, .8 ], [ 37, 62, -62, 1.5 ], [ 63, 60, 62, 1.7 ] ].map(([x, yy, r, s], i) => leaf(x + (x < 50 ? -2 : 2), yy, 14 * SP(g, s, s + .9), r, i < 2 ? L1 : L3)).join("") + at(37, 54, SP(g, 2, 2.9), ln("M-2 0H2", "#fff", 1.8)) + at(63, 54, SP(g, 2, 2.9), ln("M-2 0H2M0 -2V2", "#fff", 1.8)) + grow("M37 45V34Q37 26 45 26H50", w, L2, 2.6) + grow("M63 45V34Q63 26 55 26H50", w, L2, 2.6) + op(o, map(5, i => {
    const q = fr(t * .45 + i / 5) * 46, p = q < 15 ? [ 37, 45 - q ] : q < 31 ? [ 37 + (q - 15) * 1.625, 29 ] : [ 63, 30 + q - 31 ];
    return c(p[0], q >= 15 && q < 31 ? 26 : p[1], 2.3, YEL, 'stroke="#c98a14" stroke-width=".7"');
  })) + at(50, 22, SP(g, 2.9, 4.3), rep(9, el(0, -14, 4.5, 7, "#f6cf5a", `fill-opacity="${f1(.4 + .6 * o)}"`)) + c(0, 0, 9.5, o > .5 ? "#ffe27a" : H_, 'stroke="#d99a1c" stroke-width="1.300"') + ln("M-3 3L-1.500 -3L0 1L1.500 -3L3 3", "#c9600f", 1.3));
};

const chain = (g, t) => {
  const Cn = [ [ 50, 82 ], [ 41, 70 ], [ 56, 60 ], [ 43, 49 ], [ 56, 38 ] ];
  const N = [ [ 50, 92, 0 ], ...Cn.map(([x, y], i) => [ x, y, 5.2, C_, .3 + i * .6 ]), ...[ [ 28, 75 ], [ 34, 61 ], [ 70, 64 ], [ 69, 53 ], [ 29, 53 ], [ 34, 40 ] ].map(([x, y], i) => [ x, y, 3.6, H_, 1.2 + i * .45 ]), [ 63, 25, 7, RED, 3.2 ], [ 75, 18, 4, H_, 3.8 ] ];
  return nodes(N, [ [ 0, 1, .1 ], [ 1, 2, .6 ], [ 2, 3, 1.1 ], [ 3, 4, 1.7 ], [ 4, 5, 2.2 ], [ 2, 6, 1 ], [ 2, 7, 1.4 ], [ 3, 8, 1.9 ], [ 3, 9, 2.3 ], [ 4, 10, 2.7 ], [ 4, 11, 3.1 ], [ 5, 12, 2.8 ], [ 12, 13, 3.5 ] ], g, t) + leaf(50, 87, 12 * SP(g, .4, 1.2), 64, L1) + leaf(56, 38, 12 * SP(g, 3, 3.9), 80, L3);
};

const bondP = (g, t) => nodes([ [ 50, 92, 0 ], [ 50, 66, 8.5, C_, .8 ], [ 30, 56, 7, RED, 1.7 ], [ 70, 56, 7, RED, 2.1 ], [ 50, 42, 8, C_, 2.5 ], [ 33, 29, 5.8, H_, 3.2 ], [ 67, 29, 5.8, H_, 3.5 ], [ 50, 20, 5.8, H_, 3.9 ] ], [ [ 0, 1, .1 ], [ 1, 2, 1.2, 1 ], [ 1, 3, 1.6 ], [ 1, 4, 2 ], [ 4, 5, 2.8 ], [ 4, 6, 3.1 ], [ 4, 7, 3.5 ] ], g, t, 4) + pair(83, SP(g, .3, 1.2), 15, L1) + op(P(g, 4, 4.7), map(3, i => {
  const a = t * 3 + i * 2.1;
  return c([ 30, 70, 50 ][i] + 10 * cos(a), [ 56, 56, 20 ][i] + 10 * sin(a), 1.8, YEL);
}));

const PH = [ "#e4574f", "#f0903a", "#f2c53d", "#8dbb6a", "#4fa86f", "#4a9bd6", "#5c6fcf", "#9a63c4" ];

const phStem = (g, t, top) => {
  const a = pairAt(g, L1, L2);
  return a + PH.map((f, i) => {
    const y = 91 - i * 6.8, h = min(6.8, y - top);
    return h > 0 ? `<rect x="46" y="${f1(y - h)}" width="8" height="${f1(h + .4)}" fill="${f}"/>` : "";
  }).join("") + (g > 3.5 ? ph(`M56 ${f1(66 + 20 * sin(t))}l6 -3.500v7z`, INK) : "");
};

const states = (g, t, top) => {
  const S = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) S.push([ 44 + k * 6, 88 - r * 5.2, 0 ]);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) S.push([ 45.5 + k * 8 + r % 2 * 2, 66 - r * 5.6, 1 ]);
  S.push([ 42, 48, 2 ], [ 56, 44, 2 ], [ 48, 39, 2 ]);
  return S.map(([x, y, m], i) => y > top - 2 ? c(x + sin(t * [ 1, 2.2, 1.7 ][m] + i * 2) * [ .3, 1.5, 4 ][m], y + cos(t * [ 1.3, 2, 1.5 ][m] + i * 3) * [ .3, 1.2, 2.5 ][m], 2.5, [ PUR, BLU, "#7cc0ea" ][m]) : "").join("") + leaf(41, 84, 13 * SP(g, .5, 1.3), -70, L1) + leaf(59, 84, 13 * SP(g, .6, 1.4), 70, L1) + leaf(43, 64, 11 * SP(g, 1.7, 2.5), -62, L3) + leaf(59, 64, 11 * SP(g, 1.8, 2.6), 62, L3);
};

const chem3 = chemistry;

const chem = swap(chem3, {
  "Introduction to Chemistry": flower(flaskHead, {
    few: 1,
    bare: 1,
    stem: (g, t, top) => pairAt(g, L1, L2) + tube(g, t, top, GRN, .9) + map(4, i => {
      const q = fr(t * .4 + i / 4);
      return c(50 + sin(i * 2 + t) * 1.2, 88 - (86 - top) * q, 1.1, "#d5f2d8");
    })
  }),
  "Matter and the Atomic Structure": flower(bohr, {
    few: 1,
    bare: 1,
    stem: states
  }),
  "The Mole Concept": scale,
  "Chemical Bond": bondP,
  "Acid, Base and Salt": flower((t, g) => [ [ 0, 0 ], [ -9, 2 ], [ 9, 2 ], [ -5, -8 ], [ 5, -8 ], [ -16, 7 ], [ 16, 7 ], [ 0, 9 ], [ -8, 11 ], [ 8, 11 ], [ 0, -15 ], [ -13, -6 ], [ 13, -6 ] ].map(([x, y]) => {
    const k = min(1, max(0, .5 + x / 26 + sin(t * 1.2) * .75));
    return at(x * 1.15, y * 1.15, 1.1, rep(4, c(0, -3, 3, mix("#e4574f", "#3f7fd0", k))) + c(0, 0, 1.4, "#fff"));
  }).join(""), {
    few: 1,
    bare: 1,
    stem: phStem
  }),
  "Rate of Reaction": flower(watch, {
    few: 1,
    bare: 1,
    stem: (g, t, top) => pairAt(g, L1, L2) + tube(g, t, top, "#8fd0ea", .95) + map(8, i => {
      const q = fr(t * (.25 + g * .12) + i / 8);
      return c(50 + sin(i * 3 + q * 8) * 1.6, 88 - (86 - top) * q, .9 + i % 3 * .4, "#fff");
    })
  }),
  "Manufactured Substances in Industry": flower(t => rep(8, i => {
    const k = max(0, cos(t * 2 - i * PI / 4));
    return ph("M0 -4L-7 -15L0 -27L7 -15Z", i % 2 ? "#9fd3e6" : "#b9a7e4") + ph("M0 -4L-7 -15L0 -27Z", "#fff", `fill-opacity="${f1(.2 + .6 * k)}"`);
  }) + hexa(7, "#fff4c9", `stroke="${GLD}" stroke-width="1.500"`), {
    few: 1,
    bare: 1,
    stem: (g, t, top) => pairAt(g, L1, L2) + map(9, i => {
      const y = 91 - i * 6;
      return y - 6 > top - 4 ? at(50, y - 3, 1, [ hexa(4.2, "#9fd3e6", 'stroke="#6aa9c4" stroke-width=".8"'), '<rect x="-4" y="-2.800" width="8" height="5.600" rx="1" fill="#a9b4bc"/>' + ln("M-3 -1.500H1", "#fff", 1), '<rect x="-4" y="-2.800" width="8" height="5.600" rx="1" fill="#d9825a"/>' ][i % 3]) : "";
    })
  }),
  "Redox Equilibrium": cell2,
  "Carbon Compounds": chain,
  Thermochemistry: flower(t => rep(5, ph("M0 -4C-9 -12 -3 -17 -2 -26C5 -19 8 -11 0 -4Z", "#e8603c") + ph("M0 -4C-5 -9 -2 -13 0 -17C4 -12 5 -8 0 -4Z", "#fbc04a"), 198 + sin(t * 5) * 4, 36) + rep(5, ln("M0 -6V-25M0 -14L-4.500 -18M0 -14L4.500 -18M0 -20L-3 -23M0 -20L3 -23", "#6db7de", 2.2), 18, 36) + ph("M0 -8A8 8 0 0 0 0 8Z", "#f6a63a") + ph("M0 -8A8 8 0 0 1 0 8Z", "#cfe9f8"), {
    few: 1,
    bare: 1,
    stem: (g, t, top) => pairAt(g, L1, L2) + twist("#e8603c", "#6db7de", 1.5)(g, t, top)
  }),
  "Consumer and Industrial Chemistry": flower(micelle, {
    few: 1,
    bare: 1,
    stem: (g, t, top) => {
      const cp = f => ph("M-7 -3.500H0V3.500H-7A3.500 3.500 0 0 1 -7 -3.500Z", f) + ph("M0 -3.500H7A3.500 3.500 0 0 1 7 3.500H0Z", "#fff", 'stroke="#d3dadd" stroke-width=".7"');
      return ln(`M50 91V${f1(top)}`, L2, 3.4) + [ [ 62, 81, -28, RED, .4 ], [ 38, 81, 208, YEL, .6 ], [ 61, 65, -34, BLU, 1.5 ], [ 39, 65, 214, PNK, 1.7 ] ].map(([x, y, r, f, s]) => at(x, y, 1.15 * SP(g, s, s + .9), cp(f), r + sin(t * 2 + x) * 5)).join("") + op(P(g, 3.5, 4.3), map(4, i => {
        const q = fr(t * .18 + i / 4);
        return c(20 + i * 20 + sin(t + i) * 3, 72 - 60 * q, 3 + i % 3, "#dff1fa", `fill-opacity="${f1(.7 * (1 - q))}" stroke="${PUR}" stroke-width=".8" stroke-opacity="${f1(1 - q)}"`);
      }));
    }
  })
});

const bio3 = biology;

const lens = (g, t) => {
  const h = P(g, .1, 2);
  return ln(`M50 90V${f1(90 - 34 * h)}`, "#7a5436", 8) + ln(`M48 88V${f1(90 - 32 * h)}`, "#a87a52", 2) + pair(82, SP(g, .5, 1.4), 17, L1) + pair(68, SP(g, 1.4, 2.3), 15, L2) + at(50, 36, SP(g, 2, 3.6), rep(12, el(0, -23, 5, 7, "#a8d5c2")) + c(0, 0, 20, "#eaf6fb", `stroke="${INK}" stroke-width="3.400"`) + leaf(0, 12, 24 + 4 * sin(t * 1.5), sin(t) * 12, GRN) + ln("M-12 -7Q-10 -13 -4 -14.500", "#fff", 2.8));
};

const bilayer = (g, t, top) => leaf(43, 82, 14 * SP(g, .4, 1.2), -68, L1) + leaf(57, 82, 14 * SP(g, .5, 1.3), 68, L1) + leaf(43, 64, 12 * SP(g, 1.6, 2.5), -62, L3) + leaf(57, 64, 12 * SP(g, 1.7, 2.6), 62, L3) + map(11, i => {
  const y = 88 - i * 4.9;
  return y > top ? ln(`M44 ${f1(y)}h5M56 ${f1(y)}h-5`, GLD, 1.3) + c(43, y, 2.4, PNK) + c(57, y, 2.4, PNK) : "";
});

const chromo = (g, t, top) => {
  const n = 5;
  return pairAt(g, L1, L2) + map(n, i => {
    const k = SP(g, .2 + i * .5, 1.1 + i * .5);
    return at(50, 85 - i * 10.5, k, ln("M-4 -4.500L0 0L-4 4.500M4 -4.500L0 0L4 4.500", i % 2 ? BLU : PNK, 3.4) + c(0, 0, 1.7, "#fff"), sin(t * 2 + i) * 7);
  });
};

const bioH = n => get(bio3, n);

const S2 = (n, stem) => (g, t) => stem(g, t, 84 - 9.4 * g) + HEAD(bioH(n), g, t);

const HEAD = (x, g, t) => {
  const full = x(g, t), top = 84 - 9.4 * g, m = `<g transform="translate(50 ${f1(top - 3)})`, i = full.lastIndexOf(m);
  return i < 0 ? at(50, top + 2, P(g, 1, 1.6) * (1 - P(g, 1.9, 2.4)), ph("M0 -11Q8 -3 0 4Q-8 -3 0 -11Z", L3)) : full.slice(i);
};

const bio = swap(bio3, {
  "Introduction to Biology and Laboratory Rules": lens,
  "Movement of Substances Across a Plasma Membrane": S2("Movement of Substances Across a Plasma Membrane", (g, t, top) => bilayer(g, t, top) + op(P(g, 2.5, 3.2), map(4, i => {
    const q = fr(t * .3 + i / 4), y = 82 - i * 12;
    return y > top + 2 ? c(30 + 40 * q, y, 2.2, BLU) : "";
  }))),
  "Chemical Composition in a Cell": tree([ [ 36, 43, 1, t => at(0, sin(t * 2), 1, drop) ], [ 63, 38, 1, t => at(0, 0, 1, hexa(7, YEL, 'stroke="#c98a14" stroke-width="1.500"'), t * 25 % 360) ], [ 49, 56, 1, t => map(4, i => c(-9 + i * 6, sin(t * 3 + i) * 2.5, 3.5, [ RED, PUR, ORG, PNK ][i])) ] ], {
    twigs: 1,
    trunk: (g, t, h) => map(8, i => i / 8 < h ? c(50 + 3.5 * sin(i * 1.4 + t * 1.5), 88 - i * 4.7, 3.7, [ RED, PUR, ORG, PNK ][i % 4]) : "")
  }),
  "Metabolism and Enzymes": S2("Metabolism and Enzymes", up(i => ph("M-2.500 -2L2.500 0L-2.500 2Z", ORG), 4)),
  "Leaf Structure and Function": S2("Leaf Structure and Function", (g, t, top) => ln(`M50 91V${f1(top)}`, L2, 4.2) + pair(84, SP(g, .4, 1.3), 13, L1)),
  "Sexual Reproduction in Flowering Plants": S2("Sexual Reproduction in Flowering Plants", (g, t, top) => pair(82, SP(g, .3, 1.1), 15, L1) + up(YEL, 3, -1)(g, t, top) + at(50, 66, SP(g, 1.8, 2.9), el(0, 0, 9, 11, L3, `stroke="${L2}" stroke-width="2"`) + c(-2.5, -3, 2.5, CRM) + c(2.5, 0, 2.5, CRM) + c(-1.5, 4, 2.5, CRM))),
  Biodiversity: S2("Biodiversity", (g, t, top) => ln(`M50 91V${f1(top)}`, L2, 3.4) + [ [ 84, -68, PUR, 17, .4 ], [ 82, 66, GRN, 14, .6 ], [ 72, -60, ORG, 11, 1.2 ], [ 70, 68, "#3f9d84", 18, 1.5 ], [ 59, -64, YEL, 14, 2.1 ], [ 57, 60, RED, 10, 2.4 ] ].map(([y, r, f, z, s]) => leaf(50, y, z * SP(g, s, s + .9), r + sin(t * 2 + y) * 4, f)).join("")),
  Inheritance: S2("Inheritance", chromo)
});

const mat3 = maths, matH = n => get(mat3, n);

const S3 = (n, stem) => (g, t) => stem(g, t, 84 - 9.4 * g) + HEAD(matH(n), g, t);

const diff = (g, t) => {
  const f = u => [ 50 + 17 * sin(u * 2 * PI) * min(1, u * 7), 91 - 55 * u ], p = P(g, .1, 2.8), u = .5 + .36 * sin(t * .8), [x, y] = f(u), [a, b] = f(u + .01), r = Math.atan2(b - y, a - x) * 180 / PI;
  return pts(f, p, L2, 4.2) + [ [ .12, 70, .5 ], [ .3, 60, 1.2 ], [ .62, -70, 2 ], [ .84, -58, 2.6 ] ].map(([z, q, s], i) => {
    const [X1, Y1] = f(z);
    return leaf(X1, Y1, 14 * SP(g, s, s + .9), q, i % 2 ? L3 : L1);
  }).join("") + op(P(g, 2.7, 3.3), at(x, y, 1, ln("M-21 0H21", RED, 2.8), r) + c(x, y, 3.6, "#fff", `stroke="${RED}" stroke-width="2.200"`)) + at(50, 31, SP(g, 3, 4.5), rep(10, el(0, -14, 4.5, 8, "#7cc0ea")) + c(0, 0, 8, YEL) + ln("M-4 4Q0 -9 4 4", INK, 1.6) + ln("M-5 -4H5", RED, 1.6));
};

const mat = swap(mat3, {
  Differentiation: diff,
  "Trigonometric Functions": S3("Trigonometric Functions", (g, t, top) => {
    const f = u => [ 50 + 10 * sin(u * 4 * PI - t * 2) * min(1, u * 5) * min(1, (1.02 - u) * 5), 91 - (91 - top) * u ];
    return pts(f, 1, L2, 4) + [ [ .2, .5, 1 ], [ .45, 1.5, -1 ], [ .7, 2.5, 1 ] ].map(([u, s, d]) => {
      const [x, y] = f(u);
      return leaf(x, y, 14 * SP(g, s, s + .9), d * 66, d > 0 ? L1 : L3);
    }).join("");
  })
});

const along = (f, L, g, t, z = 13) => L.map(([u, r, s, k = 1], i) => {
  const [x, y] = f(u);
  return leaf(x, y, z * k * SP(g, s, s + .9), r + sin(t * 1.8 + i) * 4, [ L1, L3, L2 ][i % 3]);
}).join("");

const daisy = (f, m = YEL, n = 10, r = 1) => rep(n, el(0, -13 * r, 4.3 * r, 8 * r, f)) + c(0, 0, 7.5 * r, m);

const bell = f => ph("M0 -2C-7 -1 -6 7 -8 11Q-4 9 -2.500 12Q0 9 2.500 12Q4 9 8 11C6 7 7 -1 0 -2Z", f) + c(0, 12, 1.6, YEL);

const stemF = (b = 0, q = 0) => t => u => [ 50 + b * sin(u * PI) + q * sin(u * 2 * PI) + sin(t * 1.3) * u * 1.2, 91 - 56 * u ];

const heartV = (g, t) => {
  const p = P(g, .1, 2.6), f = u => u < .55 ? [ 50 - 10 * sin(u / .55 * PI / 2), 91 - 66 * u / .55 * .86 ] : [ 40 + 44 * ((u - .55) / .45), 34.2 - 17 * sin((u - .55) / .45 * PI * .72) + 7 * ((u - .55) / .45) ], b = (() => {
    const q = fr(t * .9);
    return q < .14 ? sin(q / .14 * PI) * .14 : q > .24 && q < .36 ? sin((q - .24) / .12 * PI) * .08 : 0;
  })();
  return pts(f, p, L2, 3.4) + along(f, [ [ .12, -68, .4, 1.2 ], [ .16, 66, .6, 1.2 ], [ .3, -62, 1.3, 1.1 ], [ .38, 60, 1.7 ], [ .52, -50, 2.2, .8 ] ], g, t) + [ .64, .75, .86, .97 ].map((u, i) => {
    const [x, y] = f(u), k = SP(g, 2.5 + i * .45, 3.5 + i * .45);
    return k > .02 ? ln(`M${f1(x)} ${f1(y)}v${f1(5 * k)}`, L2, 1.5) + at(x, y + 4 * k, k * (1.25 - i * .15) * (1 + b), ph("M0 15C-13 6 -11 -3 -5 -2.500C-2 -2.500 0 0 0 1.500C0 0 2 -2.500 5 -2.500C11 -3 13 6 0 15Z", PNK) + ph("M0 15l-2.500 3.500Q0 21 2.500 18.500Z", "#fff", 'stroke="#f3bccb" stroke-width=".7"') + ln("M-6 1Q-7.500 3 -6 6", "#fff", 1.3, 'stroke-opacity=".6"'), sin(t * 1.5 + i) * 7) : "";
  }).join("");
};

const lungT = (g, t) => {
  const h = P(g, .1, 1.8), s = 1 + .06 * sin(t * 1.6), k = SP(g, 1.3, 3.4), br = P(g, 2, 3.4);
  return ln(`M50 91V${f1(91 - 57 * h)}`, "#8a6243", 3 + 2.5 * h) + pair(82, SP(g, .3, 1.1) * (1 - P(g, 2, 3)), 10, L1) + [ -1, 1 ].map(d => at(50 + d * 3, 50, k, `<g transform="scale(${f1(d * s)} ${f1(s)})">` + c(12, -13, 9.5, L2) + c(18, -3, 11, L1) + c(20, 9, 11, L2) + c(11, 12, 9, L1) + c(11, 0, 9, L3) + ln("M-2 -10Q8 -10 13 0M13 0L21 -3M13 0L16 10M8 -8L15 -13", "#8a6243", 2.2, `pathLength="1" stroke-dasharray="${f1(br)} 2"`) + [ [ 13, -17 ], [ 25, -4 ], [ 22, 14 ], [ 10, 17 ] ].map(([x, y]) => leaf(x, y, 6, x * 2, L3)).join("") + "</g>")).join("") + op(P(g, 3.6, 4.4), map(6, i => {
    const q = fr(t * .255 + i / 6);
    return c(50 + (i % 2 ? 1 : -1) * q * 5 * (i % 3), 30 - 22 * q, 1.6 + q, "#cfe9f8", `fill-opacity="${f1(1 - q)}" stroke="${BLU}" stroke-width=".5" stroke-opacity="${f1(1 - q)}"`);
  }));
};

const beanP = (g, t) => {
  const h = P(g, .1, 2), bean = ph("M3 -15C16 -19 20 12 5 15C-3 16 -1 7 2 3C4 0 4 -3 2 -6C-1 -10 -3 -13 3 -15Z", L3) + ph("M10 -13C19 -6 17 10 8 14C13 4 13 -5 10 -13Z", L1) + ln("M4 -11Q11 -4 5 11", "#eef7e6", 1.4);
  return ln(`M50 91V${f1(91 - 54 * h)}`, L2, 3.4) + pair(83, SP(g, .3, 1.1), 14, L1) + (h > .8 ? ln("M50 62Q56 60 60 54M50 62Q44 60 40 54", L2, 2.4, `opacity="${f1((h - .8) * 5)}"`) : "") + at(59, 50, 1.25 * SP(g, 1.6, 3), bean, -4 + sin(t * 1.4) * 3) + `<g transform="translate(41 50) scale(-1 1)">` + at(0, 0, 1.25 * SP(g, 1.6, 3), bean, -4 + sin(t * 1.4) * 3) + "</g>" + op(P(g, 3.2, 4), [ -1, 1 ].map(d => {
    const q = fr(t * .5 + (d > 0 ? .5 : 0));
    return at(50 + d * 17, 69 + 17 * q * q, .42 * (1 - q * .3), drop);
  }).join("")) + at(50, 33, SP(g, 3, 4.4), daisy("#b9a3e3", YEL, 10, .95));
};

const bamboo = (g, t) => {
  const n = 6, w = i => sin(t * 1.5) * i * i * .22;
  let h = "";
  for (let i = 0; i < n; i++) {
    const k = P(g, .1 + i * .42, .7 + i * .42);
    if (k <= 0) continue;
    const y = 91 - i * 9.3, x0 = 50 + w(i), x1 = 50 + w(i + 1);
    h += ln(`M${f1(x0)} ${f1(y)}L${f1(x0 + (x1 - x0) * k)} ${f1(y - 8 * k)}`, i % 2 ? L1 : "#7bb07e", 7) + ln(`M${f1(x0 - 3.5)} ${f1(y)}H${f1(x0 + 3.5)}`, L2, 2.2);
  }
  const arm = (i, d, s) => {
    const k = SP(g, s, s + .9), q = SP(g, s + .7, s + 1.6), b = d * (-48 + 28 * sin(t * 2.6 + (d > 0 ? 1.2 : 0)));
    return `<g transform="translate(${f1(50 + w(i) + d * 3)} ${f1(91 - i * 9.3)}) rotate(${d * 68}) scale(${f1(k)})">` + ln("M0 0V-14", "#7bb07e", 4) + c(0, -14.5, 2.8, L2) + `<g transform="translate(0 -15) rotate(${f1(b)}) scale(${f1(q)})">` + ln("M0 0V-12", L1, 3.4) + leaf(0, -11, 12, -28, L3) + leaf(0, -11, 13, 8, L1) + leaf(0, -10, 11, 42, L2) + "</g></g>";
  };
  return arm(3, -1, 1.5) + arm(3, 1, 1.7) + h + leaf(47, 84, 12 * SP(g, .5, 1.3), -66, L1) + leaf(53, 84, 12 * SP(g, .6, 1.4), 66, L1) + [ [ -34, 12 ], [ -8, 16 ], [ 20, 15 ], [ 46, 11 ] ].map(([r, z], i) => leaf(50 + w(6), 36, z * 1.25 * SP(g, 2.7 + i * .25, 3.6 + i * .25), r + sin(t * 2 + i) * 5, [ L3, L1, L2, L3 ][i])).join("") + at(50 + w(6), 34, SP(g, 3.5, 4.6) * .95, flo(YEL, ORG));
};

const gutV = (g, t) => {
  const f = u => [ 50 + 15 * sin(u * 4 * PI) * min(1, u * 6) * min(1, (1.04 - u) * 5), 90 - 53 * u ], p = P(g, .1, 2.8), F = [ RED, ORG, YEL, PUR ];
  return pts(f, p, L2, 6) + pts(f, p, "#a9d49b", 3) + along(f, [ [ .09, 70, .5, 1.1 ], [ .13, -70, .7, 1.1 ], [ .37, -78, 1.5 ], [ .62, 78, 2.2 ], [ .86, -70, 2.7, .9 ] ], g, t) + op(P(g, 2.7, 3.3), map(5, i => {
    const q = fr(t * .13 + i / 5), [x, y] = f(1 - q);
    return c(x, y, 3.4 - 2.2 * q, F[i % 4]);
  })) + at(50, 33, SP(g, 3, 4.5), rep(6, ph("M0 -3C-10 -10 -8 -22 0 -24C8 -22 10 -10 0 -3Z", "#f3a05f")) + c(0, 0, 8, "#fbe3a4") + map(4, i => c(4 * cos(t * 2 + i * 1.57), 4 * sin(t * 2 + i * 1.57), 1.7, F[i])));
};

const nest = (g, t) => {
  const f = stemF(4)(t);
  return pts(f, P(g, .1, 2.2), L2, 3.6) + along(f, [ [ .14, -68, .4, 1.25 ], [ .18, 68, .6, 1.25 ], [ .42, -64, 1.4, 1.05 ], [ .47, 62, 1.7, 1.05 ] ], g, t) + at(50, 32, SP(g, 2.6, 4.3), rep(8, ph("M0 -4C-12 -12 -10 -25 0 -27C10 -25 12 -12 0 -4Z", "#f3a9bd"), 0) + rep(8, ph("M0 -4C-8 -9 -7 -18 0 -20C7 -18 8 -9 0 -4Z", "#f9cbd8"), 22.5) + c(0, 0, 11.5, "#fff3e2") + (() => {
    const k = .55 + .45 * (.5 - .5 * cos(t * .9));
    return el(0, 7, 4.5, 3, "#b98a52") + ln(`M0 5V${f1(5 - 9 * k)}`, L2, 2) + at(0, 5 - 8 * k, k, leaf(0, 0, 8, -48, GRN) + leaf(0, 0, 8, 48, GRN));
  })());
};

const pitcher = (g, t) => {
  const f = stemF(-3)(t), k = SP(g, 2, 3.8), lid = 8 + 7 * sin(t * 1.2);
  const J = (s, d, sg) => at(0, 0, 1, ph("M-9 -8C-11 4 -9 20 0 24C9 20 11 4 9 -8Z", d) + ph("M2 -8C5 4 4 18 0 24C9 20 11 4 9 -8Z", "#000", 'fill-opacity=".07"') + el(0, -8, 10, 3.6, "#f3c4a9", 'stroke="#e58a6b" stroke-width="1.800"') + el(0, -7.8, 6.5, 1.9, "#5c7f52") + ln("M-4 2V12M0 4V16M4 2V11", "#e9b08f", 1.2) + `<g transform="translate(-9 -9) rotate(${f1(-lid)})">` + ph("M0 0C3 -11 17 -12 20 -3Q10 1 0 0Z", L1) + "</g>");
  return pts(f, P(g, .1, 2), L2, 3.4) + along(f, [ [ .13, -68, .4, 1.25 ], [ .17, 68, .6, 1.25 ], [ .4, -60, 1.3 ] ], g, t) + ln("M50 60Q64 60 70 46", L2, 2.2, `opacity="${f1(P(g, 1.5, 2.3))}"`) + at(47, 37, k * 1.25, J(1, "#9cc98a")) + at(73, 50, SP(g, 2.8, 4) * .72, J(1, "#b5d79c")) + op(P(g, 3.5, 4.2), map(3, i => {
    const q = fr(t * .3 + i / 3);
    return c(50 + sin(i * 2) * 2, 90 - 24 * q, 1.9, [ RED, YEL, BLU ][i], `fill-opacity="${f1(1 - q * .7)}"`);
  }) + at(60 + 14 * sin(t * 1.3), 14 + 5 * sin(t * 2.6), .9, el(-2, -3, 3, 2, "#dff1fa", 'stroke="#a9c4d2" stroke-width=".5"') + el(2, -3, 3, 2, "#dff1fa", 'stroke="#a9c4d2" stroke-width=".5"') + el(0, 0, 3.2, 2.4, INK)));
};

const mito = t => rep(12, i => ph("M-4 -15Q0 -30 4 -15Z", YEL, `fill-opacity="${f1(.45 + .55 * max(0, sin(t * 4 - i * 1.05)))}"`)) + el(0, 0, 20, 14, L1) + el(0, 0, 16.5, 10.8, "#eaf5e0") + ln("M-10.500 -5.500V3M-5 6.500V-3M0 -8V3M5 6.500V-3M10.500 -5.500V3", L1, 3);

const cloud = (x, y, k) => at(x, y, k, c(-7, 1, 5, "#d6e6f0") + c(0, -2.5, 6.5, "#d6e6f0") + c(7, 1, 5, "#d6e6f0") + '<rect x="-11" y="0" width="22" height="6" rx="3" fill="#d6e6f0"/>' + ln("M-8 5.500H8", "#b4cddd", 1.3));

const oldEarth = get(bio, "Environmental Sustainability");

const earth = (g, t) => {
  const o = P(g, 3, 3.9), C = map(3, i => {
    const a = t * .45 + i * 2.09;
    return cos(a) < 0 ? cloud(50 + 40 * sin(a), 32 + i * 11, .72) : "";
  }), F = map(3, i => {
    const a = t * .45 + i * 2.09;
    return cos(a) >= 0 ? cloud(50 + 40 * sin(a), 32 + i * 11, .95) : "";
  });
  return op(o, C) + oldEarth(g, t) + op(o, F);
};

const bio4 = swap(bio, {
  "Cellular Respiration": flower(mito, {
    few: 1,
    bare: 1,
    stem: (g, t, top) => pairAt(g, L1, L2) + up(i => hexa(2.6, "#fff", 'stroke="#c98a14" stroke-width="1.100"'), 4)(g, t, top)
  }),
  "Respiratory Systems in Humans and Animals": lungT,
  "Nutrition and the Human Digestive System": gutV,
  "Transport in Humans and Animals": heartV,
  "Homeostasis and the Human Urinary System": beanP,
  "Support and Movement in Humans and Animals": bamboo,
  "Sexual Reproduction, Development and Growth in Humans and Animals": nest,
  "Nutrition in Plants": pitcher,
  "Environmental Sustainability": earth
});

const fnP = (g, t) => {
  const f = stemF()(t), Q = [ [ .12, .62, .5 ], [ .32, .52, 1.2 ], [ .52, .42, 1.9 ], [ .7, .32, 2.6 ] ];
  return pts(f, P(g, .1, 2.6), L2, 3.6) + Q.map(([u, k, s], i) => {
    const [x, y] = f(u), q = fr(t * .35 + i * .25);
    return leaf(x, y, 17 * k * SP(g, s, s + .8), -64, L3) + leaf(x, y, 34 * k * SP(g, s + .5, s + 1.4), 62, L1) + op(P(g, 3.6, 4.2), q < .35 ? c(x - 14 * k * (1 - q / .35), y - 7 * k * (1 - q / .35), 1.9, YEL) : q < .8 ? c(x + 25 * k * (q - .35) / .45, y - 13 * k * (q - .35) / .45, 1.9 + 1.6 * (q - .35) / .45, ORG) : "");
  }).join("") + at(...f(1.03), SP(g, 3, 4.5) * .95, daisy("#7cc0ea"));
};

const quadP = (g, t) => {
  const f = stemF()(t), W = [ [ 13, 20 ], [ 24, 29 ], [ 33, 24 ] ], sw = sin(t * 1.3);
  return pts(u => f(u * .68), P(g, .1, 1.7), L2, 4) + along(f, [ [ .1, -70, .4, 1.3 ], [ .13, 70, .6, 1.3 ], [ .32, -64, 1.2 ], [ .36, 64, 1.4 ] ], g, t) + W.flatMap(([w, h], j) => [ -1, 1 ].map(s => {
    const p = P(g, 1.5 + j * .35, 3.1 + j * .35), F = u => [ 50 + s * w * u * 1.05 + sw, 54 - 4 * h * (u / 1.05) * (1 - u / 2.1) * .9 + u * u * u * 0 + (u > 1 ? 0 : 0) + (j == 0 ? 6 * u * u : 14 * u * u) + sw * u * s * .8 ];
    return pts(F, p, [ L1, L2, L3 ][j], 2.6) + [ .35, .62, .85 ].map((u, i) => {
      const [x, y] = F(u);
      return u < p ? leaf(x, y, 7.5 * SP(g, 2 + j * .3 + i * .2, 3 + j * .3 + i * .2), s * (i % 2 ? 30 : 150), [ L3, L1, L2 ][(i + j) % 3]) : "";
    }).join("") + at(...F(1), SP(g, 3 + j * .25, 4.2 + j * .25) * .85, bell([ PNK, ORG, YEL ][j]), sin(t * 1.6 + j + s) * 9);
  })).join("");
};

const sysP = (g, t) => {
  const s = sin(t * 1.1) * .8, A = u => [ 34 + 32 * u + s * u, 91 - 70 * u ], B = u => [ 66 - 30 * sin(u * PI * .92) + s * u, 91 - 70 * u ], r = (lo, hi) => {
    for (let i = 0; i < 24; i++) {
      const m = (lo + hi) / 2;
      (A(lo)[0] - B(lo)[0]) * (A(m)[0] - B(m)[0]) <= 0 ? hi = m : lo = m;
    }
    return lo;
  }, u1 = r(.05, .55), u2 = r(.55, .995);
  return ph("M42 91Q50 86 58 91Z", "#6f523a") + pts(A, P(g, .1, 2.9), L2, 3.6) + pts(B, P(g, .3, 3.1), L3, 3.6) + along(A, [ [ .1, -62, .5, 1.05 ], [ .5, 70, 1.7, .95 ], [ .68, -70, 2.2, .9 ] ], g, t) + along(B, [ [ .08, 66, .6, 1.05 ], [ .42, -76, 1.6, 1 ], [ .66, -60, 2.3, .9 ], [ .93, 64, 2.8, .8 ] ], g, t) + at(...A(u1), SP(g, 2.3, 3.5) * .6 * (1 + .04 * sin(t * 3)), daisy("#b9a3e3", YEL)) + at(...A(u2), SP(g, 3, 4.5) * .8 * (1 + .04 * sin(t * 3 + 1)), daisy(ORG, YEL));
};

const indP = (g, t) => {
  let h = "";
  const bl = [];
  const br = (x, y, a, l, d, s, o) => {
    const p = P(g, s, s + 1.2), r = (a + sin(t * 1.2 + d + o) * 1.5 * d) * PI / 180;
    if (p <= 0) return;
    const X = x + l * sin(r) * p, Y = y - l * cos(r) * p, mx = (x + X) / 2 + o * l * .12 * cos(r), my = (y + Y) / 2 + o * l * .12 * sin(r);
    h += ln(`M${f1(x)} ${f1(y)}Q${f1(mx)} ${f1(my)} ${f1(X)} ${f1(Y)}`, d < 2 ? "#8a6243" : "#7d8a4f", 6 - d * 1.5) + (d ? leaf(mx, my, 10 * SP(g, s + .5, s + 1.4), a - 55, L3) + leaf(mx, my, 10 * SP(g, s + .6, s + 1.5), a + 55, L1) : "");
    if (d < 3) {
      const w = [ 42, 27, 19 ][d];
      br(X, Y, a - w, l * .74, d + 1, s + .9, -1);
      br(X, Y, a + w, l * .74, d + 1, s + .9, 1);
    } else bl.push([ X, Y, a ]);
  };
  br(50, 91, 0, 27, 0, .1, .6);
  return h + bl.map(([x, y, a], i) => [ -50, 0, 50 ].map((q, j) => leaf(x, y, 11 * SP(g, 3.3, 4.2), a + q + sin(t * 2 + i + j) * 5, [ L2, L1, L3 ][j])).join("") + at(x, y, SP(g, 3.7 + i * .06, 4.7 + i * .03) * .62, flo("#f3a9bd", YEL))).join("");
};

const fernP = (g, t) => {
  const N = 8, f = stemF(0, 2.5)(t);
  let u = .07, k = 1, h = pts(f, P(g, .1, 3.2), L2, 3.4);
  for (let i = 0; i < N; i++) {
    const [x, y] = f(u), s = .3 + i * .34, q = 26 * k * SP(g, s, s + 1), w = sin(t * 1.7 - i * .5) * 4;
    h += leaf(x, y, q, -66 + w, i % 2 ? L1 : L3) + leaf(x, y, q, 66 - w, i % 2 ? L1 : L3);
    u += .2 * k;
    k *= .8;
  }
  return h + at(...f(1.01), SP(g, 3.2, 4.6) * .72, daisy(PNK));
};

const linP = (g, t) => {
  const p = P(g, .1, 2.6), b = 26 * (1 - P(g, 2.5, 3.9)) + (3.5 + 3.5 * sin(t * 1.2)) * P(g, 3.9, 4.3) * .8, f = u => [ 36 + 34 * u + b * sin(u * PI) * .85, 91 - 64 * u + b * sin(u * PI) * .55 ];
  return ln("M50 92Q44 90 36 91", L2, 3.6) + pts(f, p, L2, 3.8) + along(f, [ [ .08, -68, .5, 1.15 ], [ .22, 72, 1, 1.05 ], [ .42, -50, 1.7, 1.05 ], [ .6, 80, 2.2, .95 ], [ .78, -46, 2.6, .85 ] ], g, t) + [ .15, .33, .51, .69 ].map((u, i) => at(...f(u), SP(g, 2.2 + i * .3, 3.2 + i * .3) * .68, flo("#f3c25a", ORG))).join("") + at(...f(1), SP(g, 3.1, 4.5) * .95, daisy(RED));
};

const trel = (g, t) => {
  const k = P(g, .1, 2.2), V = [ [ 50, 91 ], [ 38, 76 ], [ 62, 64 ], [ 38, 52 ], [ 50, 40 ], [ 74, 28 ] ], W = "#c79a66", yT = 91 - 73 * k;
  const f = u => {
    const z = u * 5, i = min(4, floor(z)), q = z - i, s = q * q * (3 - 2 * q);
    return [ V[i][0] + (V[i + 1][0] - V[i][0]) * s, V[i][1] + (V[i + 1][1] - V[i][1]) * q ];
  };
  return [ 26, 38, 50, 62, 74 ].map(x => ln(`M${50 + (x - 50) * (.75 + .25 * k)} 90L${x} ${f1(yT)}`, W, 2)).join("") + [ 28, 40, 52, 64, 76 ].map((y, i) => y > yT ? ln(`M22 ${y}H78`, W, 2) : "").join("") + pts(f, P(g, 1, 3.3), L2, 3.4) + along(f, [ [ .1, -60, 1.2 ], [ .26, 64, 1.6 ], [ .3, -40, 1.8, .9 ], [ .5, -70, 2.2 ], [ .55, 50, 2.4, .9 ], [ .72, 70, 2.8, .9 ], [ .88, -50, 3.1, .9 ] ], g, t, 14) + V.slice(1).map(([x, y], i) => at(x, y, SP(g, 1.9 + i * .48, 2.9 + i * .48) * (i == 4 ? 1.25 : .95) * (1 + .12 * max(0, sin(t * 2.5 - i * 1.2))), flo([ PNK, "#b9a3e3", PNK, "#b9a3e3", ORG ][i], YEL))).join("");
};

const arrL = (x, y, r, k, f) => at(x, y, k, ln("M0 0V-7", L2, 1.8) + ph("M0 -26L9 -9Q8 -5 10 -1Q4 -4 0 -7Q-4 -4 -10 -1Q-8 -5 -9 -9Z", f) + ln("M0 -7V-20", "#fff", 1, 'stroke-opacity=".45"'), r);

const vecP = (g, t) => {
  const f = stemF(-7, 5)(t), w = sin(t * 1.6) * 3;
  return pts(f, P(g, .1, 2.6), L2, 3.6) + [ [ .1, -62, .4, .95 ], [ .14, 58, .7, .95 ], [ .36, -48, 1.3, .85 ], [ .42, 66, 1.7, .85 ], [ .66, -60, 2.3, .72 ], [ .7, 48, 2.7, .72 ] ].map(([u, r, s, k], i) => arrL(...f(u), r + w * (i % 2 ? 1 : -1), k * SP(g, s, s + .9), i % 2 ? L1 : L3)).join("") + at(...f(1.02), SP(g, 3, 4.5), rep(3, ph("M0 -3C-11 -9 -9 -20 0 -26C9 -20 11 -9 0 -3Z", "#c4b2ea")) + rep(3, at(0, -6, .62, ph("M-6 0H6L0 -13Z", ORG))) + c(0, 0, 5.5, YEL) + map(6, i => c(3 * cos(i), 3 * sin(i), .8, "#c98a14")));
};

const triP = (g, t) => {
  const f = stemF(3)(t), tri = (r, k, F, a) => at(0, 0, k, ph("M0 -4L-14 -21Q0 -29 14 -21Z", F, 'stroke-linejoin="round"') + ph("M0 -4L-14 -21Q-8 -25 0 -25.500Z", "#fff", 'fill-opacity=".25"'), r), TL = (x, y, r, k, F) => at(x, y, k, ph("M0 0L-8 -17L10 -15Z", F, `stroke="${F}" stroke-width="2.500" stroke-linejoin="round"`) + ln("M0 -1L1 -14", "#fff", 1, 'stroke-opacity=".5"'), r);
  const a = floor(t * .9) % 3;
  return pts(f, P(g, .1, 2.3), L2, 3.6) + [ [ .12, -66, .4, 1, L1 ], [ .17, 62, .7, 1.05, L3 ], [ .4, -58, 1.4, .85, L3 ], [ .46, 60, 1.8, .85, L1 ] ].map(([u, r, s, k, F], i) => TL(...f(u), r + sin(t * 1.7 + i) * 4, k * SP(g, s, s + .9), F)).join("") + at(...f(1.02), SP(g, 2.8, 4.4), [ 0, 120, 240 ].map((r, i) => tri(r, 1.06, PUR, 0)).join("") + [ 60, 180, 300 ].map((r, i) => `<g transform="rotate(${r})">` + ph("M0 0L-6 -10A11.500 11.500 0 0 1 6 -10Z", [ RED, YEL, BLU ][i], `fill-opacity="${a == i ? 1 : .6}"`) + "</g>").join("") + c(0, 0, 4, CRM));
};

const idxP = (g, t) => [ [ 29, 24, .1, RED ], [ 42, 36, .6, ORG ], [ 56, 49, 1.1, YEL ], [ 70, 64, 1.6, PNK ] ].map(([x, H, s, f], i) => {
  const h = H * P(g, s, s + 2.3), X = x + sin(t * 1.4 + i * .8) * h * .03, q = 50 + (x - 50) * .62;
  return ln(`M${f1(q)} 91Q${f1((q + x) / 2)} ${f1(91 - h * .4)} ${f1(X)} ${f1(91 - h)}`, i % 2 ? L1 : L2, 3) + [ .3, .6 ].map((u, j) => j && H < 30 ? "" : leaf(q + (X - q) * u, 91 - h * u, (9 + i) * SP(g, s + .7 + j * .5, s + 1.6 + j * .5), j % 2 ? -60 : 60, j % 2 ? L3 : L1) + (H > 40 ? leaf(q + (X - q) * u, 91 - h * u - 3, (8 + i) * SP(g, s + .9 + j * .5, s + 1.8 + j * .5), j % 2 ? 58 : -60, L3) : "")).join("") + at(X, 91 - h, SP(g, s + 1.6, s + 2.8) * (.5 + i * .09), daisy(f, i == 2 ? "#fff" : YEL, 9));
}).join("");

const fan = (R, F, E, a, n) => {
  const w = a / 2 * PI / 180;
  return ph(`M0 0L${f1(-R * sin(w))} ${f1(-R * cos(w))}` + map(n, i => {
    const A = (-a / 2 + a * (i + .5) / n) * PI / 180, B = (-a / 2 + a * (i + 1) / n) * PI / 180;
    return `Q${f1(R * 1.14 * sin(A))} ${f1(-R * 1.14 * cos(A))} ${f1(R * sin(B))} ${f1(-R * cos(B))}`;
  }) + "Z", F) + map(n + 1, i => {
    const A = (-a / 2 + a * i / n) * PI / 180;
    return ln(`M0 0L${f1(R * .94 * sin(A))} ${f1(-R * .94 * cos(A))}`, E, .9);
  });
};

const fanP = (g, t) => {
  const f = stemF(-3)(t);
  return pts(f, P(g, .1, 2), L2, 3.6) + [ [ .2, -52, .7, 17 ], [ .27, 54, 1, 18 ], [ .48, -50, 1.7, 15 ], [ .54, 52, 2, 15 ] ].map(([u, r, s, R], i) => {
    const [x, y] = f(u);
    return ln(`M${f1(x)} ${f1(y)}`, L2, 1) + at(x, y, SP(g, s, s + 1), fan(R * 1.25, i % 2 ? L1 : L3, L2, 42 + 10 * sin(t * .9 + i), 5), r);
  }).join("") + at(f(.8)[0], f(.8)[1], SP(g, 2.6, 4.3), (() => {
    const a = 60 + 88 * (.5 - .5 * cos(t * .8)), w = a / 2 * PI / 180;
    return fan(33, "#e7c34f", "#c98a14", a, 9) + ln(`M${f1(-11 * sin(w))} ${f1(-11 * cos(w))}A11 11 0 0 1 ${f1(11 * sin(w))} ${f1(-11 * cos(w))}`, RED, 2.2) + c(0, 0, 2.6, L2);
  })());
};

const intP = (g, t) => {
  const F = u => [ 20 + 60 * u, 86 - 56 * sin(u * PI) ** .8 * (.8 + .35 * u) ], f = u => u < .12 ? [ 50 - (30 - 0) * (u / .12) * .9, 91 - 4 * (u / .12) ] : F((u - .12) / .88 * .94 + .02), n = 11;
  return map(n, i => {
    const u = (i + 1) / (n + 1), [x, y] = F(u), k = SP(g, 1.6 + i * .2, 2.6 + i * .2), H = (87 - y - 5) * k * (1 + .02 * sin(t * 2 - i * .6)), b = 50 + (x - 50) * .92, s = sin(t * 1.5 - i * .5) * 1.5;
    return k > .02 ? ph(`M${f1(b - 2.6)} 91Q${f1(x - 2.6)} ${f1(91 - H * .6)} ${f1(x + s)} ${f1(91 - H)}Q${f1(x + 2.6)} ${f1(91 - H * .6)} ${f1(b + 2.6)} 91Z`, mix("#8dbb80", "#e7c34f", i / n)) : "";
  }) + pts(f, P(g, .1, 2.8), L2, 3.6) + [ [ .25, -60, 1.2 ], [ .4, -30, 1.7 ], [ .68, 40, 2.3 ], [ .84, 70, 2.7 ] ].map(([u, r, s], i) => {
    const [x, y] = f(u);
    return leaf(x, y, 11 * SP(g, s, s + .9), r + sin(t * 2 + i) * 4, i % 2 ? L3 : L1);
  }).join("") + at(...F(.56), SP(g, 3, 4.5) * .92, daisy("#7cc0ea")) + at(...F(.96), SP(g, 3.4, 4.5) * .6, flo("#7cc0ea"));
};

const permH = t => HEADonly(matH("Permutation and Combination"), t), HEADonly = (x, t) => {
  const s = HEAD(x, 5, t);
  return s.replace(/translate\(50 [\d.]+\)/, "translate(0 0)");
};

const permP = (g, t) => {
  const f = stemF(5, -2)(t);
  return pts(f, P(g, .1, 2.6), L2, 3.6) + along(f, [ [ .12, -68, .4, 1.25 ], [ .16, 68, .6, 1.25 ], [ .38, -62, 1.3, 1.1 ], [ .44, 62, 1.6, 1.1 ], [ .66, -58, 2.2, .85 ] ], g, t) + at(...f(1.02), SP(g, 2.9, 4.5), permH(t));
};

const dand = (g, t) => {
  const f = stemF(-5)(t), [x, y] = f(1.02), sd = k => ln("M0 0V-9", "#9aa79a", .9) + rep(7, ln("M0 -9L0 -13.500", "#c3cfc4", .9), 0, 0).slice(0, 0) + [ -50, -25, 0, 25, 50 ].map(a => `<g transform="translate(0 -9) rotate(${a})">` + ln("M0 0V-5", "#b9c9bd", 1) + "</g>").join("") + el(0, 0, 1, 1.9, "#8a6243");
  return pts(f, P(g, .1, 2.6), L2, 3.2) + [ [ -78, 24, .4 ], [ 78, 24, .6 ], [ -50, 20, 1 ], [ 50, 21, 1.3 ], [ -24, 14, 1.7 ] ].map(([r, z, s], i) => at(50, 90, SP(g, s, s + .9) * z / 20, ph("M0 0L-4 -5L-2.500 -6L-5 -11L-2.500 -12L-3 -18L0 -22L3 -18L2.500 -12L5 -11L2.500 -6L4 -5Z", i % 2 ? L1 : L3), r + sin(t * 1.5 + i) * 3)).join("") + at(x, y, SP(g, 2.7, 4.3), c(0, 0, 19, "#eef4ee", 'fill-opacity=".55"') + rep(18, `<g transform="translate(0 -5)">` + sd() + "</g>", 0) + rep(9, `<g transform="translate(0 -1) scale(.8)">` + sd() + "</g>", 10) + c(0, 0, 4, "#a9b98d")) + op(P(g, 4, 4.7), map(6, i => {
    const q = fr(t * .13 + i / 6), a = i * 73 % 100 / 100;
    return at(x + (a * 2 - 1) * 42 * q + sin(t * 1.5 + i) * 3, y - 8 + (i % 2 ? -22 : 30) * q * (a + .4) + q * 10, .85 * (1 - q * .3), op((1 - q) * 2.5, sd()), (a * 2 - 1) * 50 + sin(t * 2 + i) * 14);
  }));
};

const lpP = (g, t) => {
  const k = SP(g, 1, 3.2), V = [ [ -28, 17 ], [ -28, -7 ], [ -9, -26 ], [ 18, -17 ], [ 27, 17 ] ], q = .5 + .5 * sin(t);
  const L = [];
  for (let y = -20; y < 16; y += 6) for (let x = -24; x < 24; x += 7) {
    const X = x + (floor(y / 6) % 2 ? 3.5 : 0);
    if ((y > -7 || X > -28 + (-7 - y) * 1) && y > -24 && X < 18 + (y + 17) * .26 && (y > -26 + (X + 9) * .33 + 2 || X < -9)) L.push([ X, y ]);
  }
  return ln(`M50 91Q48 ${f1(91 - 14 * P(g, .1, 1.6))} 50 ${f1(91 - 30 * P(g, .1, 1.6))}`, "#8a6243", 3 + 3 * P(g, .1, 2)) + [ [ -1, 76, 34, 63 ], [ 1, 79, 65, 64 ] ].map(([s, y, X, Y], i) => grow(`M50 ${y}Q${50 + s * 9} ${y - 4} ${X} ${Y}`, P(g, 1 + i * .2, 2.2 + i * .2), "#8a6243", 2.6)).join("") + leaf(43, 72, 9 * SP(g, 1.6, 2.5), -60, L1) + leaf(59, 74, 9 * SP(g, 1.7, 2.6), 60, L3) + at(50, 46, k, ph("M" + V.map(v => v.join(" ")).join("L") + "Z", L2, `stroke="${L2}" stroke-width="7" stroke-linejoin="round"`) + L.map(([x, y], i) => leaf(x, y + 4, 9, sin(t * 1.5 + i) * 8 + (i % 3 - 1) * 30, i % 3 ? L1 : L3)).join("") + op(P(g, 3.4, 4.2), ln(`M${f1(-30 + q * 20)} ${f1(-2 - q * 14)}l34 ${f1(22 - q * 2)}`, "#fff", 1.8, 'stroke-dasharray="3 3.500"'))) + [ [ -28, 17 ], [ -28, -7 ], [ -9, -26 ], [ 27, 17 ] ].map(([x, y], i) => at(50 + x, 46 + y, SP(g, 2.5 + i * .25, 3.5 + i * .25) * .62, flo("#f3a9bd", YEL))).join("") + at(68, 29, SP(g, 3.3, 4.6) * (1 + .05 * sin(t * 3)), daisy(ORG));
};

const kinP = (g, t) => {
  const f = stemF(-6, 5)(t), q = fr(t * .2), z = 4 * q * (1 - q), v = 1 - 2 * q, u = .1 + .72 * z, [x, y] = f(u), [a, b] = f(u + .02), r = Math.atan2(b - y, a - x) * 180 / PI;
  return pts(f, P(g, .1, 2.6), L2, 3.8) + along(f, [ [ .1, -70, .4, 1.3 ], [ .14, 70, .6, 1.3 ], [ .34, -60, 1.3, 1.15 ], [ .5, 66, 1.8, 1.05 ], [ .7, -56, 2.3, .9 ] ], g, t) + at(...f(1.03), SP(g, 2.9, 4.5), daisy("#b9a3e3", YEL, 12, 1.12)) + op(P(g, 2.7, 3.4), `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(r)}) scale(${v >= 0 ? 1.25 : -1.25} 1.250)"><g transform="translate(0 -1.500)">` + ph("M-5.500 1A5.500 5.500 0 0 1 5.500 1Z", RED) + c(5.5, -.5, 2.2, INK) + c(-1.8, -1.7, 1, INK) + c(1.8, -1.2, .9, INK) + (abs(v) > .25 ? ln(`M-8 -.5h${f1(-6 * abs(v))}M-8 -3.500h${f1(-4 * abs(v))}`, "#9aa79a", 1.1) : "") + "</g></g>");
};

const mat4 = swap(mat, {
  Functions: fnP,
  "Quadratic Functions": quadP,
  "Systems of Equations": sysP,
  "Indices, Surds and Logarithms": indP,
  Progressions: fernP,
  "Linear Law": linP,
  "Coordinate Geometry": trel,
  Vectors: vecP,
  "Solution of Triangles": triP,
  "Index Numbers": idxP,
  "Circular Measure": fanP,
  Integration: intP,
  "Permutation and Combination": permP,
  "Probability Distribution": dand,
  "Linear Programming": lpP,
  "Kinematics of Linear Motion": kinP
});

const draw = ({b: b, col: col}, pc, g, t = 0, w = 0, q = 0) => {
  const s = sin(t * 1.3) * 1.1 * min(1, g / 3) + w * sin(w * 14) * 3.5;
  return `<g transform="translate(50 116) scale(${f1(1 + .07 * w)} ${f1(1 - .09 * w)}) translate(-50 -116)"><g transform="rotate(${f1(s)} 50 91)">${g > .1 ? b(g, t) : ""}${seed(g)}</g>${pot(pc)}</g>` + (q > 0 && q < 1 ? map(16, i => {
    const a = i * PI / 8, r = 14 + 34 * (1 - (1 - q) ** 3) * (i % 2 ? 1 : .75);
    return at(50 + r * sin(a), 38 - r * cos(a) + 14 * q * q, (1 - q) * (i % 2 ? .9 : 1.2), i % 2 ? c(0, 0, 2.6, YEL) : ph("M0 -5Q4 0 0 5Q-4 0 0 -5Z", col), a * 180 / PI + q * 200);
  }) : "");
};

const fit = (k, b) => (g, t) => at(50 - 50 * k, 91 - 91 * k, k, b(g, t));

export const PLANTS = {
  fizik: {
    measurement: {
      b: physics["Measurement"],
      col: "#f2bf2e"
    },
    "force-motion-1": {
      b: fit(.94, physics["Force and Motion I"]),
      col: "#f08a4b"
    },
    gravitation: {
      b: physics["Gravitation"],
      col: "#d9483f"
    },
    heat: {
      b: physics["Heat"],
      col: "#e8603c"
    },
    waves: {
      b: physics["Waves"],
      col: "#4a9bd6"
    },
    "light-optics": {
      b: physics["Light and Optics"],
      col: "#4a9bd6"
    },
    "force-motion-2": {
      b: physics["Force and Motion II"],
      col: "#e0a93c"
    },
    pressure: {
      b: physics["Pressure"],
      col: "#8d74c4"
    },
    electricity: {
      b: physics["Electricity"],
      col: "#f2bf2e"
    },
    electromagnetism: {
      b: physics["Electromagnetism"],
      col: "#e4574f"
    },
    electronics: {
      b: fit(.9, physics["Electronics"]),
      col: "#e4574f"
    },
    "nuclear-physics": {
      b: physics["Nuclear Physics"],
      col: "#f2bf2e"
    },
    "quantum-physics": {
      b: physics["Quantum Physics"],
      col: "#8d74c4"
    }
  },
  kimia: {
    "intro-chemistry": {
      b: chem["Introduction to Chemistry"],
      col: "#4fb36a"
    },
    "matter-atomic-structure": {
      b: chem["Matter and the Atomic Structure"],
      col: "#8d74c4"
    },
    "mole-concept": {
      b: chem["The Mole Concept"],
      col: "#e4574f"
    },
    "periodic-table": {
      b: chem["The Periodic Table of Elements"],
      col: "#f08a4b"
    },
    "chemical-bond": {
      b: chem["Chemical Bond"],
      col: "#4a9bd6"
    },
    "acid-base-salt": {
      b: chem["Acid, Base and Salt"],
      col: "#e4574f"
    },
    "rate-of-reaction": {
      b: chem["Rate of Reaction"],
      col: "#f08a4b"
    },
    "manufactured-substances": {
      b: chem["Manufactured Substances in Industry"],
      col: "#9fd3e6"
    },
    "redox-equilibrium": {
      b: chem["Redox Equilibrium"],
      col: "#f2bf2e"
    },
    "carbon-compounds": {
      b: chem["Carbon Compounds"],
      col: "#2c3a45"
    },
    thermochemistry: {
      b: chem["Thermochemistry"],
      col: "#e8603c"
    },
    polymers: {
      b: chem["Polymer"],
      col: "#e4688a"
    },
    "consumer-industrial-chemistry": {
      b: chem["Consumer and Industrial Chemistry"],
      col: "#f2bf2e"
    }
  },
  biologi: {
    "intro-biology": {
      b: bio4["Introduction to Biology and Laboratory Rules"],
      col: "#4fb36a"
    },
    "cell-biology": {
      b: bio4["Cell Biology and Organisation"],
      col: "#d9739a"
    },
    "membrane-transport": {
      b: bio4["Movement of Substances Across a Plasma Membrane"],
      col: "#e4688a"
    },
    "chemical-composition": {
      b: bio4["Chemical Composition in a Cell"],
      col: "#f2bf2e"
    },
    "metabolism-enzymes": {
      b: bio4["Metabolism and Enzymes"],
      col: "#f08a4b"
    },
    "cell-division": {
      b: bio4["Cell Division"],
      col: "#f2bf2e"
    },
    "cellular-respiration": {
      b: bio4["Cellular Respiration"],
      col: "#f2bf2e"
    },
    "respiratory-system": {
      b: bio4["Respiratory Systems in Humans and Animals"],
      col: "#6fa075"
    },
    "digestive-system": {
      b: bio4["Nutrition and the Human Digestive System"],
      col: "#f08a4b"
    },
    "transport-humans-animals": {
      b: bio4["Transport in Humans and Animals"],
      col: "#e4688a"
    },
    immunity: {
      b: bio4["Human Immunity"],
      col: "#4a9bd6"
    },
    "coordination-response": {
      b: bio4["Coordination and Response in Humans"],
      col: "#8d74c4"
    },
    homeostasis: {
      b: bio4["Homeostasis and the Human Urinary System"],
      col: "#8dbb80"
    },
    "support-movement": {
      b: bio4["Support and Movement in Humans and Animals"],
      col: "#f2bf2e"
    },
    "human-reproduction": {
      b: bio4["Sexual Reproduction, Development and Growth in Humans and Animals"],
      col: "#e4688a"
    },
    "plant-tissues-growth": {
      b: bio4["Organisation of Plant Tissues and Growth"],
      col: "#c99a64"
    },
    "leaf-structure": {
      b: bio4["Leaf Structure and Function"],
      col: "#8dbb80"
    },
    "plant-nutrition": {
      b: bio4["Nutrition in Plants"],
      col: "#e58a6b"
    },
    "plant-transport": {
      b: bio4["Transport in Plants"],
      col: "#4a9bd6"
    },
    "plant-responses": {
      b: bio4["Response in Plants"],
      col: "#f0b429"
    },
    "plant-reproduction": {
      b: bio4["Sexual Reproduction in Flowering Plants"],
      col: "#e4688a"
    },
    "plant-adaptation": {
      b: bio4["Adaptations of Plants in Different Habitats"],
      col: "#f2bf2e"
    },
    biodiversity: {
      b: bio4["Biodiversity"],
      col: "#8d74c4"
    },
    ecosystem: {
      b: bio4["Ecosystem"],
      col: "#4a9bd6"
    },
    "environmental-sustainability": {
      b: bio4["Environmental Sustainability"],
      col: "#5aaee0"
    },
    inheritance: {
      b: bio4["Inheritance"],
      col: "#4fb36a"
    },
    variation: {
      b: bio4["Variation"],
      col: "#8d74c4"
    },
    "genetic-technology": {
      b: bio4["Genetic Technology"],
      col: "#e4688a"
    }
  },
  "matematik-tambahan": {
    functions: {
      b: mat4["Functions"],
      col: "#4a9bd6"
    },
    "quadratic-functions": {
      b: mat4["Quadratic Functions"],
      col: "#f08a4b"
    },
    "systems-of-equations": {
      b: mat4["Systems of Equations"],
      col: "#f08a4b"
    },
    "indices-surds-logarithms": {
      b: mat4["Indices, Surds and Logarithms"],
      col: "#8dbb80"
    },
    progressions: {
      b: mat4["Progressions"],
      col: "#e4688a"
    },
    "linear-law": {
      b: mat4["Linear Law"],
      col: "#e4574f"
    },
    "coordinate-geometry": {
      b: mat4["Coordinate Geometry"],
      col: "#e4688a"
    },
    vectors: {
      b: mat4["Vectors"],
      col: "#f08a4b"
    },
    "solution-of-triangles": {
      b: mat4["Solution of Triangles"],
      col: "#8d74c4"
    },
    "index-numbers": {
      b: mat4["Index Numbers"],
      col: "#e4688a"
    },
    "circular-measure": {
      b: mat4["Circular Measure"],
      col: "#e7c34f"
    },
    differentiation: {
      b: mat4["Differentiation"],
      col: "#e4574f"
    },
    integration: {
      b: mat4["Integration"],
      col: "#7cc0ea"
    },
    "permutations-combinations": {
      b: mat4["Permutation and Combination"],
      col: "#8d74c4"
    },
    "probability-distributions": {
      b: mat4["Probability Distribution"],
      col: "#c3cfc4"
    },
    "trigonometric-functions": {
      b: mat4["Trigonometric Functions"],
      col: "#4a9bd6"
    },
    "linear-programming": {
      b: mat4["Linear Programming"],
      col: "#f08a4b"
    },
    "kinematics-linear-motion": {
      b: mat4["Kinematics of Linear Motion"],
      col: "#f2bf2e"
    }
  }
};

export const POTS = {
  fizik: "#5f97c9",
  kimia: "#9676b8",
  biologi: "#4f9d86",
  "matematik-tambahan": "#d9a53c"
};

export { draw as drawPlant };
