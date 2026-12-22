/** Tall jointed puppets in front of layered dusk scenery, drawn entirely in flat vector shapes. */
import type { Vec2 } from "../geometry.ts";
import { FONT } from "../overlay.ts";
import { PALETTE as P } from "../scene.ts";
import { HEIGHT, WIDTH } from "../timing.ts";
import { BAKER, KID, MAYOR, type Player } from "./moment.ts";
import { outlined, random, tint, type Paint, type Trace } from "./paint.ts";
import { puff } from "./set.ts";

const INK = "#2b1a1c";
const GROUND = 1290;

const polygon = (points: readonly Vec2[]): Trace => (p) => { points.forEach(([x, y]) => p.lineTo(x, y)); p.closePath(); };
const fill = (g: Paint, trace: Trace, color: string | CanvasGradient) => { const p = new Path2D(); trace(p); g.fillStyle = color; g.fill(p); };
const shape = (g: Paint, trace: Trace, color: string, shade: Vec2 = [-0.028, 0.012]) => outlined(g, trace, color, { ink: INK, line: 0.009, shade });

const adult = (g: Paint, { look, expression: e, headTilt }: Player, x: number, y: number, size: number, headScale: number, arms: readonly [readonly [Vec2, Vec2], readonly [Vec2, Vec2]]) => {
  g.save();
  g.translate(x, y);
  fill(g, (p) => p.ellipse(-0.06 * size, 4, 0.3 * size, 0.032 * size, 0, 0, 7), "rgba(43,16,48,0.42)");
  g.scale(size, -size);
  g.lineJoin = g.lineCap = "round";
  const sleeve = look.headwear === "chef" ? "#fbeed8" : look.top;
  const limb = (from: Vec2, elbow: Vec2, hand: Vec2) => {
    const piece = (a: Vec2, b: Vec2, wa: number, wb: number) => {
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      shape(g, (p) => { p.moveTo(a[0] + c * wa, a[1] + s * wa); p.lineTo(b[0] + c * wb, b[1] + s * wb); p.arc(b[0], b[1], wb, angle, angle - Math.PI, true); p.lineTo(a[0] - c * wa, a[1] - s * wa); p.arc(a[0], a[1], wa, angle - Math.PI, angle - 2 * Math.PI, true); p.closePath(); }, sleeve, [-0.018, 0.01]);
    };
    piece(from, elbow, 0.05, 0.042);
    piece(elbow, hand, 0.043, 0.032);
    shape(g, (p) => p.ellipse(hand[0], hand[1], 0.041, 0.038, 0, 0, 7), look.skin, [-0.014, 0.01]);
  };
  for (const s of [-1, 1] as const) {
    shape(g, polygon([[s * 0.012, 0.5], [s * 0.135, 0.5], [s * 0.128, 0.26], [s * 0.118, 0.05], [s * 0.045, 0.05], [s * 0.03, 0.28]]), look.legs);
    shape(g, (p) => { p.moveTo(s * 0.035, 0.07); p.lineTo(s * 0.128, 0.07); p.quadraticCurveTo(s * 0.2, 0.05, s * 0.2, 0.005); p.lineTo(s * 0.035, 0.005); p.closePath(); }, "#3a2426");
  }
  const hem = look.headwear === "topHat" ? 0.36 : look.headwear === "chef" ? 0.4 : 0.47;
  shape(g, (p) => { p.moveTo(-0.075, 0.985); p.quadraticCurveTo(-0.17, 0.97, -0.178, 0.9); p.lineTo(-0.142, 0.64); p.lineTo(-0.168, hem); p.lineTo(0.168, hem); p.lineTo(0.142, 0.64); p.lineTo(0.178, 0.9); p.quadraticCurveTo(0.17, 0.97, 0.075, 0.985); p.closePath(); }, sleeve, [-0.045, 0.012]);
  g.strokeStyle = INK;
  g.lineWidth = 0.007;
  if (look.headwear === "chef") {
    shape(g, polygon([[-0.118, 0.72], [0.118, 0.72], [0.15, 0.31], [-0.15, 0.31]]), look.accent, [-0.045, 0.01]);
    fill(g, polygon([[-0.146, 0.735], [0.146, 0.735], [0.144, 0.695], [-0.144, 0.695]]), tint(look.accent, -0.28));
    for (const by of [0.9, 0.84, 0.78]) for (const s of [-1, 1]) fill(g, (p) => p.ellipse(s * 0.038, by, 0.0095, 0.0095, 0, 0, 7), INK);
    shape(g, polygon([[-0.085, 0.99], [0.085, 0.99], [0.03, 0.925], [0.045, 0.88], [-0.01, 0.905]]), P.heroTrim, [-0.02, 0.008]);
  } else if (look.headwear === "topHat") {
    shape(g, polygon([[-0.055, 0.985], [0.055, 0.985], [0.018, 0.66], [-0.018, 0.66]]), "#fbeed8", [-0.02, 0]);
    shape(g, polygon([[-0.012, 0.965], [0.012, 0.965], [0.021, 0.8], [0, 0.765], [-0.021, 0.8]]), P.heroTrim, [-0.01, 0]);
    for (const s of [-1, 1]) shape(g, polygon([[s * 0.055, 0.985], [s * 0.125, 0.9], [s * 0.088, 0.86], [s * 0.02, 0.67]]), tint(look.top, 0.16), [-0.012, 0]);
    g.strokeStyle = P.butter;
    g.lineWidth = 0.013;
    g.beginPath(); g.moveTo(-0.135, 0.68); g.quadraticCurveTo(-0.05, 0.6, 0.02, 0.66); g.stroke();
  } else {
    for (const by of [0.86, 0.75, 0.64]) fill(g, polygon([[-0.158, by], [0.158, by], [0.152, by - 0.042], [-0.152, by - 0.042]]), look.accent);
    shape(g, polygon([[-0.13, 0.975], [-0.09, 0.985], [0.165, 0.56], [0.12, 0.55]]), "#8a5236", [-0.01, 0]);
    shape(g, (p) => p.roundRect(0.07, 0.4, 0.17, 0.15, 0.02), "#a5673f", [-0.02, 0.01]);
  }
  shape(g, polygon([[-0.04, 1.03], [0.04, 1.03], [0.045, 0.965], [0, 0.945], [-0.045, 0.965]]), tint(look.skin, -0.16));

  g.save();
  g.translate(0, 1.0);
  g.rotate(headTilt);
  g.scale(headScale, headScale);
  const f = (trace: Trace, color: string, shade?: Vec2) => outlined(g, trace, color, { ink: INK, line: 0.009 / Math.sqrt(headScale), shade: shade ?? [-0.016, 0.006] });
  for (const s of [-1, 1] as const) f((p) => p.ellipse(s * 0.093, 0.1, 0.018, 0.027, 0, 0, 7), tint(look.skin, -0.06));
  f((p) => { p.moveTo(-0.088, 0.17); p.lineTo(-0.09, 0.085); p.quadraticCurveTo(-0.082, 0.028, -0.032, 0.002); p.quadraticCurveTo(0, -0.008, 0.032, 0.002); p.quadraticCurveTo(0.082, 0.028, 0.09, 0.085); p.lineTo(0.088, 0.17); p.quadraticCurveTo(0, 0.235, -0.088, 0.17); p.closePath(); }, look.skin, [-0.026, 0.004]);
  fill(g, (p) => { p.moveTo(0.004, 0.105); p.lineTo(-0.017, 0.066); p.lineTo(0.008, 0.063); p.closePath(); }, tint(look.skin, -0.32));
  for (const s of [-1, 1] as const) {
    const cx = s * 0.041;
    const open = 0.021 * e.eyeOpen;
    f((p) => { p.moveTo(cx - 0.026, 0.112); p.quadraticCurveTo(cx, 0.112 + open * 1.9, cx + 0.026, 0.112); p.quadraticCurveTo(cx, 0.112 - open * 1.5, cx - 0.026, 0.112); }, "#fffaf0", [0, 0]);
    fill(g, (p) => p.ellipse(cx + e.gaze[0] * 0.01, 0.113 + e.gaze[1] * 0.004, 0.0088, 0.0115, 0, 0, 7), INK);
    fill(g, (p) => p.ellipse(cx + e.gaze[0] * 0.01 + 0.003, 0.117 + e.gaze[1] * 0.004, 0.003, 0.003, 0, 0, 7), "#ffffff");
    const by = 0.145 + e.browRaise * 0.009;
    const inner = e.mouth === "worried" ? 0.011 : -0.001;
    g.strokeStyle = tint(look.hair, -0.35);
    g.lineWidth = 0.0145;
    g.beginPath(); g.moveTo(cx - s * 0.024, by + inner); g.quadraticCurveTo(cx, by + 0.009, cx + s * 0.029, by - inner); g.stroke();
    fill(g, (p) => p.ellipse(s * 0.062, 0.063, 0.016, 0.01, 0, 0, 7), "rgba(226,84,74,0.32)");
  }
  if (e.mouth === "round" || e.mouthOpen > 0.05) {
    const [rx, ry] = e.mouth === "round" ? [0.015, 0.019] : [0.021, 0.014];
    f((p) => p.ellipse(0, 0.034, rx, ry, 0, 0, 7), "#571628", [0, 0]);
    fill(g, (p) => p.ellipse(0, 0.034 - ry * 0.55, rx * 0.65, ry * 0.32, 0, 0, 7), P.coral);
  } else {
    g.strokeStyle = INK;
    g.lineWidth = 0.006;
    g.beginPath(); g.moveTo(-0.025, 0.029); g.quadraticCurveTo(0, 0.048, 0.025, 0.029); g.stroke();
  }
  if (look.headwear !== "spikes") {
    const w = look.headwear === "chef" ? 0.052 : 0.04;
    f((p) => { p.moveTo(0, 0.062); p.quadraticCurveTo(w * 0.7, 0.066, w, 0.042); p.quadraticCurveTo(w * 1.12, 0.034, w * 1.2, 0.018); p.quadraticCurveTo(w * 0.95, 0.03, w * 0.6, 0.046); p.quadraticCurveTo(0.008, 0.045, 0, 0.055); p.quadraticCurveTo(-0.008, 0.045, -w * 0.6, 0.043); p.quadraticCurveTo(-w * 0.95, 0.03, -w * 1.2, 0.018); p.quadraticCurveTo(-w * 1.12, 0.034, -w, 0.042); p.quadraticCurveTo(-w * 0.7, 0.066, 0, 0.062); }, look.hair, [-0.004, 0]);
  }
  g.translate(0, look.headwear === "spikes" ? 0 : 0.014);
  if (look.headwear === "chef") {
    for (const s of [-1, 1] as const) f(polygon([[s * 0.091, 0.17], [s * 0.098, 0.125], [s * 0.078, 0.128], [s * 0.076, 0.17]]), look.hair);
    f((p) => { p.moveTo(-0.078, 0.18); p.lineTo(-0.085, 0.24); p.bezierCurveTo(-0.16, 0.24, -0.15, 0.335, -0.075, 0.315); p.bezierCurveTo(-0.05, 0.37, 0.05, 0.37, 0.075, 0.315); p.bezierCurveTo(0.15, 0.335, 0.16, 0.24, 0.085, 0.24); p.lineTo(0.078, 0.18); p.closePath(); }, "#fff4df", [-0.036, 0.01]);
    f((p) => p.roundRect(-0.095, 0.162, 0.19, 0.036, 0.008), "#f3dfc2", [-0.036, 0]);
  } else if (look.headwear === "topHat") {
    for (const s of [-1, 1] as const) f(polygon([[s * 0.093, 0.17], [s * 0.1, 0.1], [s * 0.076, 0.112], [s * 0.074, 0.17]]), look.hair);
    f(polygon([[-0.074, 0.18], [-0.084, 0.325], [0.084, 0.325], [0.074, 0.18]]), "#33264f", [-0.036, 0]);
    fill(g, polygon([[-0.075, 0.19], [-0.077, 0.222], [0.077, 0.222], [0.075, 0.19]]), P.butter);
    f((p) => p.ellipse(0, 0.178, 0.135, 0.017, 0, 0, 7), "#33264f", [-0.036, 0]);
  } else {
    f(polygon([[-0.099, 0.1], [-0.11, 0.17], [-0.085, 0.215], [-0.075, 0.262], [-0.038, 0.232], [-0.004, 0.278], [0.03, 0.234], [0.078, 0.258], [0.084, 0.21], [0.112, 0.165], [0.099, 0.1], [0.08, 0.15], [0.042, 0.165], [0.022, 0.15], [-0.008, 0.168], [-0.036, 0.15], [-0.076, 0.156]]), look.hair, [-0.02, 0]);
  }
  g.restore();
  arms.forEach(([elbow, hand], i) => limb([(i ? 1 : -1) * 0.145, 0.915], elbow, hand));
  g.restore();
};

const lit = (g: Paint, x: number, y: number, w: number, h: number) => {
  fill(g, (p) => p.rect(x - w / 2 - 8, y - 8, w + 16, h + 16), "#4a2740");
  fill(g, (p) => p.rect(x - w / 2, y, w, h), "#ffce6b");
  fill(g, (p) => p.rect(x - w / 2, y, w, h * 0.4), "#ffe39a");
  fill(g, (p) => { p.rect(x - 3, y, 6, h); p.rect(x - w / 2, y + h * 0.45, w, 6); }, "#4a2740");
  const glow = g.createRadialGradient(x, y + h / 2, 0, x, y + h / 2, w * 1.9);
  glow.addColorStop(0, "rgba(255,196,96,0.38)");
  glow.addColorStop(1, "rgba(255,196,96,0)");
  g.fillStyle = glow;
  g.fillRect(x - w * 2, y - w * 2, w * 4, h + w * 4);
};

const shopfront = (g: Paint, x: number, w: number, h: number, wall: string, name: string, shadeRight: boolean) => {
  const top = GROUND - h;
  fill(g, (p) => p.rect(x, top, w, h), wall);
  fill(g, (p) => p.rect(shadeRight ? x + w * 0.72 : x, top, w * 0.28, h), "rgba(50,18,62,0.3)");
  g.strokeStyle = "rgba(50,18,62,0.24)";
  g.lineWidth = 3;
  for (let y = top + 34; y < GROUND; y += 34) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }
  fill(g, (p) => { p.rect(x - 14, top - 26, w + 28, 34); p.rect(x + 14, top - 70, w - 28, 46); }, tint(wall, -0.42));
  for (const at of [0.28, 0.72]) lit(g, x + w * at, top + 70, w * 0.2, 118);
  fill(g, (p) => p.rect(x + w * 0.08, top + 246, w * 0.84, 62), "#2f1b36");
  g.fillStyle = "#ffd98a";
  g.font = `46px "${FONT}"`;
  g.textAlign = "center";
  g.fillText(name, x + w / 2, top + 293);
  fill(g, (p) => { p.moveTo(x - 20, top + 372); p.lineTo(x + 6, top + 318); p.lineTo(x + w - 6, top + 318); p.lineTo(x + w + 20, top + 372); }, tint(wall, -0.55));
  lit(g, x + w * 0.32, top + 402, w * 0.34, 130);
  fill(g, (p) => p.rect(x + w * 0.62, top + 398, w * 0.22, GROUND - top - 398), "#4a2740");
};

const tag = (g: Paint, x: number, y: number, turn: number, title: string, subtitle: string) => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.font = `54px "${FONT}"`;
  const w = Math.max(g.measureText(title).width, 210) + 60;
  g.shadowColor = "rgba(30,8,40,0.45)";
  g.shadowBlur = 18;
  g.shadowOffsetY = 9;
  fill(g, (p) => p.roundRect(-w / 2, -66, w, 132, 20), "#fffaf0");
  g.shadowColor = "transparent";
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.beginPath(); g.roundRect(-w / 2, -66, w, 132, 20); g.stroke();
  g.textAlign = "center";
  g.fillStyle = INK;
  g.fillText(title, 0, 2);
  g.font = `34px "${FONT}"`;
  g.fillStyle = P.heroTrim;
  g.fillText(subtitle, 0, 44);
  g.restore();
};

export const flatStorybook = (g: Paint) => {
  const next = random(5);
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  for (const [at, color] of [[0, "#35265e"], [0.42, "#a84a74"], [0.72, "#ee8257"], [1, "#ffc873"]] as const) sky.addColorStop(at, color);
  g.fillStyle = sky;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 60; i++) fill(g, (p) => p.arc(next() * WIDTH, next() * 420, 1 + next() * 2.4, 0, 7), `rgba(255,240,214,${0.25 + next() * 0.6})`);
  const sun: Vec2 = [560, 560];
  const bloom = g.createRadialGradient(...sun, 90, ...sun, 760);
  bloom.addColorStop(0, "rgba(255,226,150,0.85)");
  bloom.addColorStop(0.35, "rgba(255,170,98,0.36)");
  bloom.addColorStop(1, "rgba(255,150,90,0)");
  g.fillStyle = bloom;
  g.fillRect(0, 0, WIDTH, GROUND);
  fill(g, (p) => p.arc(...sun, 215, 0, 7), "#ffe6a6");
  puff(g, 160, 330, 110, "#e8879a", "#8d4478", 2);
  puff(g, 960, 250, 130, "#d8748f", "#7c3b72", 6);
  puff(g, 905, 610, 74, "#ffb27f", "#c75f74", 7);
  const ridge = (base: number, height: number, seed: number, color: string) => fill(g, (p) => { p.moveTo(-10, GROUND); for (let x = -10; x <= WIDTH + 60; x += 60) p.lineTo(x, base - height * (0.5 + 0.5 * Math.sin(x * 0.006 + seed)) - (Math.sin(x * 0.021 + seed * 3) + 1) * height * 0.16); p.lineTo(WIDTH + 60, GROUND); }, color);
  ridge(1010, 210, 1, "#a7506f");
  ridge(1120, 170, 4.2, "#7d3f69");

  const [cx, wide, tall] = [560, 610, 500];
  const roofline = GROUND - tall;
  fill(g, (p) => p.rect(cx - wide / 2, roofline, wide, tall), "#d98a62");
  fill(g, (p) => p.rect(cx - wide / 2, roofline, wide * 0.2, tall), "rgba(50,18,62,0.3)");
  fill(g, polygon([[cx - wide / 2 - 46, roofline], [cx + wide / 2 + 46, roofline], [cx, roofline - 250]]), "#4c2f6e");
  fill(g, polygon([[cx - wide / 2 - 46, roofline], [cx - 90, roofline], [cx, roofline - 250]]), "#3a2359");
  fill(g, polygon([[cx - 196, roofline - 16], [cx + 196, roofline - 16], [cx, roofline - 190]]), "#e6a070");
  fill(g, (p) => p.arc(cx, roofline - 72, 58, 0, 7), "#4a2740");
  fill(g, (p) => p.arc(cx, roofline - 72, 48, 0, 7), "#fff0c9");
  g.strokeStyle = "#4a2740";
  g.lineCap = "round";
  g.lineWidth = 8;
  g.beginPath(); g.moveTo(cx, roofline - 106); g.lineTo(cx, roofline - 72); g.lineTo(cx + 24, roofline - 72); g.stroke();
  fill(g, (p) => p.rect(cx - wide / 2 - 46, roofline - 6, wide + 92, 34), "#f3c797");
  for (const x of [cx - 232, cx + 232]) lit(g, x, roofline + 120, 74, 190);
  fill(g, (p) => p.rect(cx - 122, roofline + 190, 244, tall - 190), "#5a2f4a");
  fill(g, (p) => { p.rect(cx - 106, roofline + 206, 100, tall); p.rect(cx + 6, roofline + 206, 100, tall); }, "#2f6f74");
  for (const x of [-292, -152, 152, 292]) { fill(g, (p) => p.rect(cx + x - 19, roofline + 28, 38, tall - 28), "#f3c797"); fill(g, (p) => p.rect(cx + x - 19, roofline + 28, 13, tall - 28), "#c98768"); }
  fill(g, (p) => p.roundRect(cx - 175, roofline + 56, 350, 76, 8), "#2f1b36");
  g.fillStyle = "#ffd98a";
  g.font = `60px "${FONT}"`;
  g.textAlign = "center";
  g.fillText("TOWN HALL", cx, roofline + 115);
  shopfront(g, -120, 330, 640, "#b9564f", "BAKERY", false);
  shopfront(g, 888, 330, 580, "#7a5a9a", "BOOKS", true);

  const dirt = g.createLinearGradient(0, GROUND, 0, HEIGHT);
  dirt.addColorStop(0, "#d98458");
  dirt.addColorStop(0.35, "#a95752");
  dirt.addColorStop(1, "#4d2748");
  g.fillStyle = dirt;
  g.fillRect(0, GROUND, WIDTH, HEIGHT);
  fill(g, (p) => p.rect(-10, GROUND, WIDTH + 20, 14), "#7b3f58");
  for (let i = 0; i < 90; i++) {
    const y = GROUND + 26 + next() ** 1.3 * 580;
    const depth = (y - GROUND) / 600;
    const w = 40 + depth * 130;
    fill(g, (p) => p.roundRect(next() * (WIDTH + 100) - 50 - w / 2, y, w, 7 + depth * 26, 12), next() > 0.5 ? "rgba(255,206,146,0.17)" : "rgba(62,20,66,0.2)");
  }
  g.strokeStyle = "#2f1b36";
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(-10, 815); g.quadraticCurveTo(540, 1010, 1090, 800); g.stroke();
  const flags = [P.coral, P.butter, P.teal, "#fff0c9", P.violet];
  for (let i = 0; i < 13; i++) { const k = (i + 0.5) / 13; const [x, y] = [-10 + 1100 * k, (1 - k) ** 2 * 815 + 2 * k * (1 - k) * 1010 + k * k * 800]; fill(g, polygon([[x - 24, y], [x + 24, y], [x, y + 56]]), flags[i % 5]!); }

  adult(g, MAYOR, 850, 1420, 590, 2, [[[-0.25, 0.77], [-0.12, 0.63]], [[0.25, 0.77], [0.12, 0.63]]]);
  adult(g, { ...BAKER, headTilt: 0.04 }, 385, 1700, 860, 2.35, [[[-0.32, 0.86], [-0.25, 1.09]], [[0.32, 0.86], [0.25, 1.09]]]);
  adult(g, { ...KID, headTilt: 0.13 }, 860, 1770, 590, 1.5, [[[-0.27, 0.86], [-0.19, 1.04]], [[0.22, 0.74], [0.17, 0.55]]]);
  tag(g, 800, 270, 0.05, "THE BAKER", "heard one secret");

  for (let i = 0; i < 90; i++) fill(g, (p) => p.arc(next() * WIDTH, 420 + next() * 1300, 1.5 + next() * 3.5, 0, 7), `rgba(255,222,160,${0.12 + next() * 0.4})`);
  const edge = g.createRadialGradient(WIDTH / 2, HEIGHT * 0.47, 620, WIDTH / 2, HEIGHT * 0.47, 1250);
  edge.addColorStop(0, "rgba(28,8,40,0)");
  edge.addColorStop(1, "rgba(28,8,40,0.6)");
  g.fillStyle = edge;
  g.fillRect(0, 0, WIDTH, HEIGHT);
};
