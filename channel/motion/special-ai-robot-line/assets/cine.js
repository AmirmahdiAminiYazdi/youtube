// special-ai-robot-line: cinematic 3D miniature world (1080x1920), Brainmaxx floating-slab look.
// A viewer stops outside a closed shop; 300 AI robots queue around the block and bid for the spot.
// Featured robots are stylized characters with name tags, no real logos. Pure function of time t (hf-seek).
// Post pipeline and sanitize pass from the special-smart-glasses engine.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { FXAAPass } from "three/addons/postprocessing/FXAAPass.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const W = 1080, H = 1920;
const TEAL = "#19C3B1", WHITE = "#F4F1EA", ORANGE = "#FF7A3D", NAVY = "#0B1B33";

// ---------------- math ----------------
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, u) => a + (b - a) * u;
const sm = (x) => x * x * (3 - 2 * x);
const eOut = (x) => 1 - Math.pow(1 - x, 3);
const eInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eBack = (x) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const bump = (t, a, len) => { const u = (t - a) / len; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u); };
const pop = (t, a, d = 0.35) => (t < a ? 0 : eBack(seg(t, a, a + d)));          // 0 -> overshoot -> 1
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
const V3 = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const col = (hex) => new THREE.Color(hex);
// ---------------- renderer / scene ----------------
const cv = document.getElementById("world");
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(col("#0a1830"), 0.012);
const camera = new THREE.PerspectiveCamera(32, W / H, 0.03, 160);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const backMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uTop: { value: col("#06101f") }, uHor: { value: col("#0d2a45") }, uBot: { value: col("#040a16") }, uGlowDir: { value: V3(0, -0.3, -1).normalize() }, uGlow: { value: col("#0e5560") } },
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 uTop,uHor,uBot,uGlow,uGlowDir; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float h = d.y;
      vec3 c = mix(uHor, uTop, smoothstep(-0.05, 0.6, h)); c = mix(c, uBot, smoothstep(-0.05, -0.5, h));
      c += uGlow * pow(max(dot(d, uGlowDir), 0.0), 3.0) * 0.7; gl_FragColor = vec4(c, 1.0); }`,
});
const backdrop = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 24), backMat);
backdrop.renderOrder = -10; scene.add(backdrop);


// ---------------- story times (take 1 word times, channel/voiceover/special-ai-robot-line.words.json) ----------------
const T = {
  tie: 0.64, shop: 2.08, three: 2.88, robots: 4.16, behind: 5.04,
  one: 6.16, chat: 7.44, leans: 8.4, ten: 9.44, spot: 10.52,
  nobody: 11.36, sign: 13.56, sheet: 14.64,
  gemini: 15.52, shoves: 16.04, two200: 17.09, million1: 18.64, tokens: 19.2,
  claude: 20.22, calm: 21.2, twoM: 22.29, leave: 23.92, nine: 24.4,
  sora: 25.12, veo: 25.6, kling: 26.16, filming: 26.88, famous: 28.24, move: 28.96,
  grok: 30.0, crashes: 30.4, twenty: 31.28, rocket: 32.96,
  ask: 33.96, inside: 34.32, three2: 35.44, dead: 36.96, silent: 37.36,
  note: 38.56, slides: 38.88, dont: 40.56, spot2: 41.48,
  sub: 42.3, so: 46.48, fighting: 47.6, o1: 48.8, o2: 50.72, o3: 53.52, comment: 56.64,
};

// ---------------- lights ----------------
const key = new THREE.DirectionalLight(0xfff0e0, 2.4); key.position.set(-6, 11, 8);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 34 });
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0x19c3b1, 2.4); rim.position.set(6, 4, -9); scene.add(rim);
const fill = new THREE.DirectionalLight(0xa9c0ff, 0.7); fill.position.set(7, 3, 7); scene.add(fill);
const shopGlow = new THREE.PointLight(0xffc070, 0, 7, 1.4); shopGlow.position.set(0, 0.5, 1.1); scene.add(shopGlow);
const flashL = new THREE.PointLight(0xffffff, 0, 5, 1.5); scene.add(flashL);

const world = new THREE.Group(); scene.add(world);
// ---------------- textures and helpers ----------------
function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let FONT = "BrandOutfitC";
function labelTex(text, opts = {}) {
  const fs = opts.fs || 120, pad = 40, c = document.createElement("canvas"), g = c.getContext("2d");
  g.font = `700 ${fs}px ${FONT}`; const w = Math.ceil(g.measureText(text).width) + pad * 2; c.width = w; c.height = fs + pad * 2;
  g.font = `700 ${fs}px ${FONT}`; g.textBaseline = "middle"; g.lineJoin = "round";
  if (opts.bg) { g.fillStyle = opts.bg; const r = c.height / 2 - 8; g.beginPath(); g.roundRect(8, 8, w - 16, c.height - 16, r); g.fill(); }
  g.lineWidth = fs * 0.16; g.strokeStyle = opts.stroke || "rgba(6,14,28,0.92)"; if (!opts.noStroke) g.strokeText(text, pad, c.height / 2 + fs * 0.04);
  g.fillStyle = opts.fill || WHITE; g.fillText(text, pad, c.height / 2 + fs * 0.04);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, aspect: w / c.height };
}
function rod(a, b, r, m, segs = 10) {
  const d = b.clone().sub(a), len = d.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, segs), m);
  mesh.position.copy(a).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
  return mesh;
}
function roundRect(w, h, r) { const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
const shadowAll = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

// ---------------- materials ----------------
const M = {
  navy: new THREE.MeshPhysicalMaterial({ color: col("#16294a"), roughness: 0.45, metalness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
  white: new THREE.MeshPhysicalMaterial({ color: col("#ECE8DF"), roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
  teal: new THREE.MeshPhysicalMaterial({ color: col("#4fd6c4"), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15 }),
  tealDeep: new THREE.MeshPhysicalMaterial({ color: col("#1aa596"), roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 }),
  orange: new THREE.MeshPhysicalMaterial({ color: col(ORANGE), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }),
  dark: new THREE.MeshPhysicalMaterial({ color: col("#141a26"), roughness: 0.28, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
  frame: new THREE.MeshPhysicalMaterial({ color: col("#11151d"), roughness: 0.22, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
  steel: new THREE.MeshStandardMaterial({ color: col("#c0c8d2"), roughness: 0.25, metalness: 1 }),
  paper: new THREE.MeshStandardMaterial({ color: col("#f6f2e8"), roughness: 0.85, map: (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 336; const g = c.getContext("2d");
    g.fillStyle = "#f6f2e8"; g.fillRect(0, 0, 256, 336); g.fillStyle = "#1c335a"; g.fillRect(0, 0, 256, 46);
    g.fillStyle = "#19C3B1"; g.fillRect(16, 14, 90, 18); for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(28,51,90,0.55)"; g.fillRect(22, 74 + i * 26, 150 + ((i * 37) % 60), 7); }
    g.strokeStyle = "#d8282a"; g.lineWidth = 7; g.beginPath(); g.ellipse(190, 290, 44, 28, -0.1, 0, 6.3); g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })() }),
  glass: new THREE.MeshPhysicalMaterial({ color: col("#dff8f4"), roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.22, depthWrite: false }),
  glowTeal: new THREE.MeshBasicMaterial({ color: col(TEAL).multiplyScalar(2.2), transparent: true, depthWrite: false, toneMapped: false }),
  glowWhite: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.6, 2.5), transparent: true, depthWrite: false, toneMapped: false }),
  glowOrange: new THREE.MeshBasicMaterial({ color: col(ORANGE).multiplyScalar(2.0), transparent: true, depthWrite: false, toneMapped: false }),
};

M.skin = new THREE.MeshPhysicalMaterial({ color: col("#e9b48a"), roughness: 0.55, clearcoat: 0.3 });
M.road = new THREE.MeshPhysicalMaterial({ color: col("#1a2c4c"), roughness: 0.6, clearcoat: 0.4 });
M.walk = new THREE.MeshPhysicalMaterial({ color: col("#34507a"), roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.3 });
M.brick = new THREE.MeshPhysicalMaterial({ color: col("#e9e2d2"), roughness: 0.5, clearcoat: 0.5 });
M.cash = new THREE.MeshStandardMaterial({ color: col("#5bd38a"), roughness: 0.6 });
M.gold = new THREE.MeshStandardMaterial({ color: col("#ffc44d"), roughness: 0.25, metalness: 0.8 });
M.red = new THREE.MeshPhysicalMaterial({ color: col("#e0453a"), roughness: 0.3, clearcoat: 1 });
M.blackGloss = new THREE.MeshPhysicalMaterial({ color: col("#0d0f14"), roughness: 0.2, metalness: 0.3, clearcoat: 1 });

// ---------------- the slab: one city block ----------------
const SL = 4.4, SLT = 0.42;
const BX0 = -2.3, BX1 = 2.3, BZ0 = -2.9, BZ1 = 0.55;     // the building footprint; shop front at z = BZ1
{
  const slab = new THREE.Mesh(new RoundedBoxGeometry(SL * 2, SLT, SL * 2, 4, 0.14), M.road); slab.position.y = -SLT / 2; slab.receiveShadow = true; world.add(slab);
  // sidewalk ring (raised) around the building
  const walk = new THREE.Mesh(new RoundedBoxGeometry(BX1 - BX0 + 2.6, 0.06, BZ1 - BZ0 + 2.6, 3, 0.05), M.walk);
  walk.position.set((BX0 + BX1) / 2, 0.03, (BZ0 + BZ1) / 2); walk.receiveShadow = true; world.add(walk);
  const tiles = canvasTex(1024, 1024, (g, w) => { g.fillStyle = "#3a5784"; g.fillRect(0, 0, w, w); g.strokeStyle = "rgba(25,195,177,0.25)"; g.lineWidth = 3;
    for (let i = 0; i <= 24; i++) { const p = (i / 24) * w; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, w); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); } });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  const wt = new THREE.Mesh(new THREE.PlaneGeometry(BX1 - BX0 + 2.5, BZ1 - BZ0 + 2.5), new THREE.MeshPhysicalMaterial({ map: tiles, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3 }));
  wt.rotation.x = -Math.PI / 2; wt.position.set((BX0 + BX1) / 2, 0.062, (BZ0 + BZ1) / 2); wt.receiveShadow = true; world.add(wt);
  // glowing edge lines (Brainmaxx floating-slab look)
  const E = SL - 0.07, y = 0.03; const c = [[-E, -E], [E, -E], [E, E], [-E, E]];
  for (let i = 0; i < 4; i++) { const [x0, z0] = c[i], [x1, z1] = c[(i + 1) % 4]; world.add(rod(V3(x0, y, z0), V3(x1, y, z1), 0.03, M.glowTeal, 6)); world.add(rod(V3(x0 * 1.02, -SLT + 0.04, z0 * 1.02), V3(x1 * 1.02, -SLT + 0.04, z1 * 1.02), 0.022, M.glowTeal, 6)); }
  // road dashes
  for (let i = -7; i <= 7; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.01, 0.06), M.glowWhite.clone()); d.material.opacity = 0.35; d.position.set(i * 0.6, 0.005, 3.85); world.add(d); }
}
const poolTex = canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(25,195,177,0.55)"); gr.addColorStop(0.45, "rgba(20,110,120,0.2)"); gr.addColorStop(1, "rgba(10,25,50,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
const pool = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
pool.rotation.x = -Math.PI / 2; pool.position.y = -1.3; world.add(pool);

// ---------------- the building and the shop ----------------
const BH = 2.9;
const winTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#e9e2d2"; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const x = 30 + k * 120, y = 40 + r * 170; g.fillStyle = "#1c335a"; g.fillRect(x, y, 86, 120); g.fillStyle = "rgba(25,195,177,0.35)"; g.fillRect(x + 6, y + 6, 74, 52); g.fillStyle = "#c9c1ae"; g.fillRect(x - 6, y + 120, 98, 12); } });
{
  const b = new THREE.Mesh(new RoundedBoxGeometry(BX1 - BX0, BH, BZ1 - BZ0, 4, 0.08), [M.brick, M.brick, M.brick, M.brick, M.brick, M.brick]);
  b.position.set((BX0 + BX1) / 2, BH / 2 + 0.06, (BZ0 + BZ1) / 2); world.add(b);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(BX1 - BX0 + 0.16, 0.14, BZ1 - BZ0 + 0.16, 3, 0.05), M.navy); roof.position.set(b.position.x, BH + 0.12, b.position.z); world.add(roof);
  // upper windows on the front and sides
  const wf = new THREE.Mesh(new THREE.PlaneGeometry(BX1 - BX0 - 0.2, 0.55), new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.6 }));
  wf.position.set(0, 2.6, BZ1 + 0.005); world.add(wf);
  for (const sx of [-1, 1]) { const ws = wf.clone(); ws.scale.x = (BZ1 - BZ0 - 0.2) / (BX1 - BX0 - 0.2); ws.rotation.y = sx * Math.PI / 2; ws.position.set(sx * (BX1 + 0.005), 2.6, (BZ0 + BZ1) / 2); world.add(ws); }
  // awning stripes
  shadowAll(world);
}
// rolling shutter (corrugated canvas texture, lifts in the finale)
const SHW = 1.9, SHH = 1.62, SHY0 = 0.06;
const shutterTex = canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 32; i++) { const y = (i / 32) * h; const gr = g.createLinearGradient(0, y, 0, y + h / 32);
  gr.addColorStop(0, "#c8d0da"); gr.addColorStop(0.5, "#eef2f6"); gr.addColorStop(1, "#8e99a8"); g.fillStyle = gr; g.fillRect(0, y, w, h / 32 + 1); } });
const shutter = new THREE.Mesh(new THREE.PlaneGeometry(SHW, SHH), new THREE.MeshStandardMaterial({ map: shutterTex, roughness: 0.35, metalness: 0.7 }));
shutter.position.set(0, SHY0 + SHH / 2, BZ1 + 0.03); shutter.castShadow = true; world.add(shutter);
const shutterBox = new THREE.Mesh(new RoundedBoxGeometry(SHW + 0.16, 0.18, 0.16, 3, 0.05), M.dark); shutterBox.position.set(0, SHY0 + SHH + 0.09, BZ1 + 0.06); world.add(shutterBox);
// light from inside (behind the shutter): a hot emissive plane seen through the gap
const insideMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.8), toneMapped: false, transparent: true, opacity: 0 });
const inside = new THREE.Mesh(new THREE.PlaneGeometry(SHW - 0.04, SHH), insideMat); inside.position.set(0, SHY0 + SHH / 2, BZ1 + 0.012); world.add(inside);
let closedTag = null, noteMesh = null, nameTags = [], qBubble = null, clockFaceTex = null;
// covered sign above the shop: a board under a waving sheet
const signBoard = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.42, 0.1, 3, 0.04), M.navy); signBoard.position.set(0, 2.12, BZ1 + 0.06);  world.add(signBoard);
const sheetGeo = new THREE.PlaneGeometry(2.1, 0.62, 24, 8);
const sheetBase = sheetGeo.attributes.position.array.slice();
const sheet = new THREE.Mesh(sheetGeo, new THREE.MeshPhysicalMaterial({ color: col("#f0c75e"), roughness: 0.9, sheen: 1, sheenColor: col("#ffffff"), side: THREE.DoubleSide }));
sheet.position.set(0, 2.12, BZ1 + 0.17); sheet.castShadow = true; world.add(sheet);
// wall clock beside the shop ("opens at nine")
const clock = new THREE.Group(); clock.position.set(1.55, 1.45, BZ1 + 0.06); world.add(clock);
{ const rimC = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 12, 40), M.orange); clock.add(rimC);
  const back = new THREE.Mesh(new THREE.CircleGeometry(0.25, 40), new THREE.MeshBasicMaterial({ color: col("#F4F1EA") })); back.position.z = -0.01; back.name = "face"; clock.add(back); }
const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.13, 0.01), M.dark); hourHand.geometry.translate(0, 0.06, 0); hourHand.position.z = 0.01; clock.add(hourHand);
const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.2, 0.01), M.dark); minHand.geometry.translate(0, 0.09, 0); minHand.position.z = 0.02; clock.add(minHand);

// ---------------- the queue path: from the viewer, along the front, around the whole block ----------------
const PATH = [V3(-0.15, 0, 1.55), V3(3.35, 0, 1.55), V3(3.35, 0, -3.95), V3(-3.35, 0, -3.95), V3(-3.35, 0, 1.55), V3(-1.25, 0, 1.55)];
const PLEN = []; let PTOT = 0; for (let i = 0; i < PATH.length - 1; i++) { const l = PATH[i].distanceTo(PATH[i + 1]); PLEN.push(l); PTOT += l; }
function pathAt(s, out) { let i = 0; s = Math.max(0, Math.min(PTOT - 1e-4, s)); while (i < PLEN.length - 1 && s > PLEN[i]) { s -= PLEN[i]; i++; }
  out.copy(PATH[i]).lerp(PATH[i + 1], s / PLEN[i]); return Math.atan2(PATH[i + 1].x - PATH[i].x, PATH[i + 1].z - PATH[i].z); }

// ---------------- the viewer ("you"): toy figure ----------------
const you = new THREE.Group(); world.add(you); you.position.copy(PATH[0]);
const youBody = new THREE.Group(); you.add(youBody);
const youHead = new THREE.Group(); youHead.position.y = 0.86; youBody.add(youHead);
{
  const hood = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.2, 6, 16), M.teal); hood.position.y = 0.56; youBody.add(hood);
  const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.07, 0.04, 2, 0.02), M.tealDeep); pocket.position.set(0, 0.5, 0.15); youBody.add(pocket);
  for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 4, 10), M.navy); leg.position.set(sx * 0.075, 0.2, 0); leg.name = "leg"; you.add(leg);
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.07, 0.2, 2, 0.03), M.white); shoe.position.set(sx * 0.075, 0.07, 0.03); you.add(shoe); }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 18), M.skin); youHead.add(head);
  const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.white); beanie.position.y = 0.02; youHead.add(beanie);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 24), M.white); cuff.rotation.x = Math.PI / 2; cuff.position.y = 0.03; youHead.add(cuff);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), M.orange); pom.position.y = 0.18; youHead.add(pom);
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), M.dark); e.position.set(sx * 0.05, -0.01, 0.135); youHead.add(e); }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 12, Math.PI), M.dark); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.06, 0.14); youHead.add(mouth);
}
const youArms = [];
for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.17, 0.7, 0); youBody.add(p);
  const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 4, 10), M.teal); a.position.y = -0.13; p.add(a);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), M.skin); h.position.y = -0.27; p.add(h); youArms.push(p); }
shadowAll(you);

// ---------------- robots ----------------
// screen-face textures (shared by all bots); kinds: dot, happy, calm, star, x, dead, cam
const faceCache = {};
function faceTex(kind, eyeCol = "#6ffbea") {
  const id = kind + eyeCol; if (faceCache[id]) return faceCache[id];
  const t = canvasTex(256, 180, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#151b26"); gr.addColorStop(1, "#06080d"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = eyeCol; g.fillStyle = eyeCol; g.lineCap = "round"; g.shadowColor = eyeCol; g.shadowBlur = 14; g.lineWidth = 9;
    const ex = [w * 0.33, w * 0.67], ey = h * 0.45;
    for (const x of ex) {
      if (kind === "dot") { g.beginPath(); g.arc(x, ey, 17, 0, 7); g.fill(); }
      else if (kind === "happy") { g.beginPath(); g.arc(x, ey + 10, 18, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      else if (kind === "calm") { g.beginPath(); g.arc(x, ey - 6, 18, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
      else if (kind === "star") { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 9 : 24; g.lineTo(x + Math.cos(a) * r, ey + Math.sin(a) * r); } g.closePath(); g.fill(); }
      else if (kind === "angry") { g.beginPath(); g.moveTo(x - 20, ey - 12 + (x < w / 2 ? -6 : 6)); g.lineTo(x + 20, ey - 12 + (x < w / 2 ? 6 : -6)); g.stroke(); g.beginPath(); g.arc(x, ey + 8, 11, 0, 7); g.fill(); }
      else if (kind === "dead") { g.globalAlpha = 0.35; g.beginPath(); g.moveTo(x - 18, ey); g.lineTo(x + 18, ey); g.stroke(); g.globalAlpha = 1; }
    }
    if (kind === "happy" || kind === "star") { g.beginPath(); g.arc(w / 2, h * 0.62, 22, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
    if (kind === "calm") { g.beginPath(); g.arc(w / 2, h * 0.6, 16, Math.PI * 0.25, Math.PI * 0.75); g.stroke(); }
  });
  faceCache[id] = t; return t;
}
// queue crowd: 300 small instanced robots, three abreast, along the path
const NQ = 300, QSTART = 1.35, QGAP = 0.215;
const qBody = new THREE.InstancedMesh(new RoundedBoxGeometry(0.26, 0.26, 0.2, 3, 0.07), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: 0.8 }), NQ);
const qHead = new THREE.InstancedMesh(new RoundedBoxGeometry(0.3, 0.22, 0.22, 3, 0.07), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.9 }), NQ);
const qFaceMat = new THREE.MeshBasicMaterial({ map: null, toneMapped: false, color: new THREE.Color(1.3, 1.3, 1.3) });
const qFace = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.15), qFaceMat, NQ);
const qLeg = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.06, 0.1, 4, 8), M.dark, NQ);
for (const m of [qBody, qHead, qLeg]) { m.castShadow = true; m.receiveShadow = true; }
world.add(qBody, qHead, qFace, qLeg);
const Q_COLS = ["#19C3B1", "#F4F1EA", "#FF7A3D", "#4f7cff", "#9b6bff", "#2b3e63", "#e9d35b", "#5bd38a"];
const qInfo = [];
for (let i = 0; i < NQ; i++) {
  const row = Math.floor(i / 3), lane = (i % 3) - 1;
  const s = QSTART + row * 0.218 + hash(i * 2.3) * 0.05;
  qInfo.push({ s, lane: lane * 0.27 + (hash(i * 4.1) - 0.5) * 0.05, sc: 0.68 + hash(i * 1.7) * 0.22, ph: hash(i * 6.1) * 6.28 });
  qBody.setColorAt(i, col(Q_COLS[Math.floor(hash(i * 9.3) * Q_COLS.length)]));
  qHead.setColorAt(i, col(Q_COLS[Math.floor(hash(i * 3.9 + 1) * Q_COLS.length)]));
}

// featured AI robots: stylized characters (no logos), each with a floating name tag
function makeBot(o) {
  const g = new THREE.Group(); g.userData = o;
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.38, 0.32, 4, 0.1), o.bodyM); body.position.y = 0.42; g.add(body);
  const belly = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.09, 0.03, 2, 0.03), o.accM || M.teal); belly.position.set(0, 0.44, 0.165); g.add(belly);
  for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.12, 4, 10), M.dark); leg.position.set(sx * 0.1, 0.15, 0); g.add(leg);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.07, 0.19, 2, 0.03), o.bodyM); foot.position.set(sx * 0.1, 0.04, 0.03); g.add(foot); }
  const head = new THREE.Group(); head.position.y = 0.84; g.add(head); g.userData.head = head;
  const armsB = [];
  for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.27, 0.56, 0); g.add(p);
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.17, 4, 10), o.accM || M.teal); a.position.y = -0.12; p.add(a);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), o.handM || M.white); h.position.y = -0.26; p.add(h); armsB.push(p); }
  g.userData.arms = armsB;
  o.buildHead(head);
  shadowAll(g); world.add(g); return g;
}
function screenFace(head, w, h, z, kind, eye) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: faceTex(kind, eye), toneMapped: false, color: new THREE.Color(1.3, 1.3, 1.3) })); m.position.z = z; head.add(m); return m; }
const BOT = {};
// "ChatGPT": a dark speech-bubble head
BOT.gpt = makeBot({ name: "ChatGPT", tag: "#10a37f", bodyM: M.white, accM: new THREE.MeshPhysicalMaterial({ color: col("#10a37f"), roughness: 0.3, clearcoat: 1 }),
  buildHead(h) { const b = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.42, 0.34, 5, 0.17), M.blackGloss); h.add(b);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 12), M.blackGloss); tail.position.set(-0.17, -0.24, 0.05); tail.rotation.z = -0.5; h.add(tail);
    h.userData.face = screenFace(h, 0.42, 0.28, 0.175, "dot", "#7dffd0"); } });
// "Gemini": a four-point sparkle head in blue and violet
const sparkleShape = (() => { const s = new THREE.Shape(); const R = 0.3, r = 0.075; for (let k = 0; k < 8; k++) { const a = Math.PI / 2 + (k * Math.PI) / 4, rr = k % 2 ? r : R; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; k ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); return s; })();
BOT.gem = makeBot({ name: "Gemini", tag: "#6f8bff", bodyM: new THREE.MeshPhysicalMaterial({ color: col("#dfe6ff"), roughness: 0.35, clearcoat: 1 }), accM: new THREE.MeshPhysicalMaterial({ color: col("#6f8bff"), roughness: 0.3, clearcoat: 1 }),
  buildHead(h) { const st = new THREE.Mesh(new THREE.ExtrudeGeometry(sparkleShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3 }),
      new THREE.MeshPhysicalMaterial({ color: col("#6f6bff"), roughness: 0.2, clearcoat: 1, emissive: col("#3a2a9a"), emissiveIntensity: 0.4 })); st.position.z = -0.1; h.add(st);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.13, 28), new THREE.MeshBasicMaterial({ map: faceTex("star", "#bfe0ff"), toneMapped: false, color: new THREE.Color(1.3, 1.3, 1.3) })); disc.position.z = 0.105; h.add(disc); h.userData.face = disc; } });
// "Claude": a warm terracotta round head, calm face
BOT.cla = makeBot({ name: "Claude", tag: "#d97757", bodyM: new THREE.MeshPhysicalMaterial({ color: col("#f3e7da"), roughness: 0.4, clearcoat: 0.8 }), accM: new THREE.MeshPhysicalMaterial({ color: col("#d97757"), roughness: 0.3, clearcoat: 1 }),
  buildHead(h) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.27, 32, 24), new THREE.MeshPhysicalMaterial({ color: col("#d97757"), roughness: 0.35, clearcoat: 1 })); b.scale.set(1.1, 0.95, 0.9); h.add(b);
    h.userData.face = screenFace(h, 0.36, 0.25, 0.235, "calm", "#ffe2c8"); } });
// video bots: camera heads with a lens (three colours)
function camHead(colr, eye) { return (h) => { const b = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.34, 0.34, 4, 0.08), new THREE.MeshPhysicalMaterial({ color: col(colr), roughness: 0.3, clearcoat: 1 })); h.add(b);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 28), M.blackGloss); lens.rotation.x = Math.PI / 2; lens.position.z = 0.22; h.add(lens);
  const glassL = new THREE.Mesh(new THREE.CircleGeometry(0.09, 28), new THREE.MeshPhysicalMaterial({ color: col("#2a6cff"), roughness: 0.05, metalness: 0.4, clearcoat: 1, emissive: col(eye), emissiveIntensity: 0.6 })); glassL.position.z = 0.292; h.add(glassL);
  const rec = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.3, 0.25), toneMapped: false })); rec.position.set(0.17, 0.12, 0.17); h.add(rec); h.userData.rec = rec;
  const hood = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.08, 0.14, 2, 0.03), M.dark); hood.position.set(-0.08, 0.2, 0); h.add(hood); }; }
BOT.sora = makeBot({ name: "Sora", tag: "#F4F1EA", bodyM: M.white, accM: M.dark, buildHead: camHead("#f4f1ea", "#7fb2ff") });
BOT.veo = makeBot({ name: "Veo", tag: "#4f7cff", bodyM: new THREE.MeshPhysicalMaterial({ color: col("#dfe6ff"), roughness: 0.35, clearcoat: 1 }), accM: new THREE.MeshPhysicalMaterial({ color: col("#4f7cff"), roughness: 0.3, clearcoat: 1 }), buildHead: camHead("#4f7cff", "#c7d6ff") });
BOT.kling = makeBot({ name: "Kling", tag: "#5bd38a", bodyM: new THREE.MeshPhysicalMaterial({ color: col("#e2f7e9"), roughness: 0.35, clearcoat: 1 }), accM: new THREE.MeshPhysicalMaterial({ color: col("#2fb46a"), roughness: 0.3, clearcoat: 1 }), buildHead: camHead("#2fb46a", "#d6ffe5") });
// "Grok": black, red visor slit, jet boots
BOT.grok = makeBot({ name: "Grok", tag: "#ff5a4f", bodyM: M.blackGloss, accM: M.dark, handM: M.dark,
  buildHead(h) { const b = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.38, 0.36, 4, 0.12), M.blackGloss); h.add(b);
    const visor = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.08, 0.02, 2, 0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.5, 0.35), toneMapped: false })); visor.position.set(0, 0.02, 0.185); h.add(visor); h.userData.face = null;
    const ant = rod(V3(0.12, 0.18, 0), V3(0.18, 0.36, 0), 0.012, M.steel); h.add(ant); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), M.glowOrange); tip.position.set(0.18, 0.37, 0); h.add(tip); } });
const flames = [];
for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 14), M.glowOrange.clone()); f.rotation.x = Math.PI; f.position.set(sx * 0.1, -0.2, 0.03); BOT.grok.add(f); flames.push(f); }
// props: cash stack (ChatGPT), briefcase (Claude), rocket (Grok), token coins handled by particles
const cash = new THREE.Group(); { for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.1), M.cash); c.position.y = k * 0.038; c.rotation.y = (hash(k) - 0.5) * 0.3; cash.add(c); }
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.105), M.white); band.position.y = 0.06; cash.add(band); } world.add(cash);
const brief = new THREE.Group(); { const b = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.24, 0.09, 3, 0.03), new THREE.MeshPhysicalMaterial({ color: col("#5a3a26"), roughness: 0.4, clearcoat: 0.6 })); brief.add(b);
  const hnd = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 16, Math.PI), M.gold); hnd.position.y = 0.12; brief.add(hnd);
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.095), M.gold); l.position.set(sx * 0.1, 0.08, 0); brief.add(l); } } world.add(brief);
const rocket = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.1, 24), M.white); b.position.y = 0.75; rocket.add(b);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 24), M.red); nose.position.y = 1.5; rocket.add(nose);
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), M.glowTeal); win.position.set(0, 1.0, 0.205); rocket.add(win);
  for (let k = 0; k < 3; k++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.22), M.red); const a = k * 2.094; fin.position.set(Math.sin(a) * 0.22, 0.32, Math.cos(a) * 0.22); fin.rotation.y = a; rocket.add(fin); }
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 16), M.glowOrange.clone()); fl.rotation.x = Math.PI; fl.position.y = 0.0; fl.name = "fl"; rocket.add(fl); } world.add(rocket); shadowAll(rocket);
// the note that slides out under the shutter
const noteG = new THREE.Group(); world.add(noteG);
// featured stations (path positions, near the front of the line)
const _p = new THREE.Vector3();
// ---------------- particles ----------------
const PSV = `attribute float aSize; attribute vec4 aCol; varying vec4 vCol; uniform float uScale;
  void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * uScale / max(0.05, -mv.z); vCol = aCol; gl_Position = projectionMatrix * mv; }`;
const PSF = `varying vec4 vCol; uniform float uSoft; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(clamp(1.0 - d, 0.0, 1.0), uSoft); gl_FragColor = vec4(vCol.rgb, vCol.a * a); }`;
class PSys {
  constructor(n, additive, soft) {
    this.n = n; const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.size = new Float32Array(n); this.colr = new Float32Array(n * 4);
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("aSize", new THREE.BufferAttribute(this.size, 1)); g.setAttribute("aCol", new THREE.BufferAttribute(this.colr, 4));
    this.mat = new THREE.ShaderMaterial({ vertexShader: PSV, fragmentShader: PSF, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uScale: { value: 1000 }, uSoft: { value: soft } } });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; scene.add(this.pts); this.k = 0;
  }
  begin() { this.k = 0; this.mat.uniforms.uScale.value = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))); }
  push(x, y, z, s, r, g, b, a) { if (this.k >= this.n) return; const k = this.k++; this.pos.set([x, y, z], k * 3); this.size[k] = s; this.colr.set([r, g, b, a], k * 4); }
  end() { for (let k = this.k; k < this.n; k++) this.size[k] = 0; const at = this.pts.geometry.attributes; at.position.needsUpdate = at.aSize.needsUpdate = at.aCol.needsUpdate = true; }
}
const ADD = new PSys(2600, true, 1.6);
const _o = new THREE.Vector3();
function emit(t, o) {
  if (t < o.t0 || t > o.t1 + o.life) return;
  for (let k = 0; k < o.n; k++) {
    const b = o.t0 + ((k + hash(o.seed + k * 1.7) * 0.95) / o.n) * (o.t1 - o.t0), age = t - b;
    if (age < 0 || age > o.life) continue;
    const u = age / o.life, h1 = hash(o.seed + k * 3.1) - 0.5, h2 = hash(o.seed + k * 5.3) - 0.5, h3 = hash(o.seed + k * 7.9) - 0.5, h4 = hash(o.seed + k * 9.7);
    const org = typeof o.org === "function" ? o.org(b, k) : o.org;
    const d = o.drag ? (1 - Math.exp(-o.drag * age)) / o.drag : age;
    _o.set(org.x + (o.vel[0] + h1 * o.spr[0]) * d, org.y + (o.vel[1] + h2 * o.spr[1]) * d + 0.5 * (o.g || 0) * age * age, org.z + (o.vel[2] + h3 * o.spr[2]) * d);
    world.localToWorld(_o);
    const a = o.a * Math.pow(1 - u, o.pw || 1.5) * Math.min(1, age / 0.05);
    if (a <= 0.002) continue;
    const c = o.col(u, h4), sz = lerp(o.s0, o.s1, u) * (0.6 + 0.8 * h4);
    ADD.push(_o.x, _o.y, _o.z, sz, c[0] * a, c[1] * a, c[2] * a, 1);
  }
}
const cTeal = () => [0.25, 1.6, 1.45], cWhite = () => [1.7, 1.8, 1.9], cGold = (u) => [2.2, lerp(1.5, 0.8, u), 0.4];

// ---------------- shots ----------------
// keys: [t, pos, target, fov, aperture]; a shot may instead have fn(t) -> [pos, target, fov, ap]
const HUMAN = V3(-0.15, 0, 1.55);
const SHOTS = [
  { t1: 2.6, hand: 0.012, keys: [[0, [1.3, 1.9, 6.3], [0.0, 1.15, 0.9], 45, 0.0008], [2.6, [1.1, 1.8, 5.7], [0.0, 1.1, 0.9], 45, 0.0008]] },
  { t1: 5.9, hand: 0.01, keys: [[2.6, [1.6, 2.0, 6.0], [0.0, 0.8, 0.8], 45, 0.0006], [4.3, [1.6, 10.5, 12.0], [0.0, 0.0, -1.1], 41, 0.0003], [5.9, [1.3, 12.0, 13.0], [0.0, 0.0, -1.2], 41, 0.0003]] },
  { t1: 11.2, hand: 0.008, keys: [[5.9, [-0.3, 1.55, 5.6], [0.2, 0.85, 1.55], 42, 0.001], [11.2, [-0.15, 1.45, 5.0], [0.2, 0.85, 1.55], 42, 0.0012]] },
  { t1: 15.3, hand: 0.01, keys: [[11.2, [0.5, 2.1, 5.5], [0.0, 2.0, 0.6], 42, 0.0008], [15.3, [0.35, 2.15, 4.8], [0.0, 2.05, 0.6], 42, 0.0008]] },
  { t1: 20.1, hand: 0.012, keys: [[15.3, [3.3, 1.7, 5.1], [0.4, 0.78, 1.65], 42, 0.001], [20.1, [3.0, 1.6, 4.7], [0.4, 0.78, 1.65], 42, 0.001]] },
  { t1: 25.0, hand: 0.01, keys: [[20.1, [1.9, 1.75, 5.45], [-0.35, 0.78, 1.75], 42, 0.001], [25.0, [1.6, 1.6, 5.0], [-0.35, 0.78, 1.75], 42, 0.0012]] },
  { t1: 29.8, hand: 0.008, fn: (t) => { const u = eInOut(seg(t, 25.0, 29.8)), a = lerp(0.5, -0.6, u), r = lerp(4.6, 4.1, u);
      return [[HUMAN.x + Math.sin(a) * r, 1.9, HUMAN.z + Math.cos(a) * r], [HUMAN.x, 0.6, HUMAN.z], 42, 0.0008]; } },
  { t1: 33.7, hand: 0.012, keys: [[29.8, [-1.9, 0.75, 5.6], [0.95, 1.05, 2.5], 42, 0.0006], [33.7, [-1.6, 0.8, 5.2], [0.95, 1.0, 2.5], 42, 0.0006]] },
  { t1: 35.3, hand: 0.008, keys: [[33.7, [0.9, 1.4, 4.3], [-0.15, 1.0, 1.55], 40, 0.0012], [35.3, [0.75, 1.35, 3.9], [-0.15, 1.0, 1.55], 40, 0.0012]] },
  { t1: 38.2, hand: 0.006, keys: [[35.3, [0.3, 13.0, 6.6], [0.0, 0.0, -1.1], 42, 0.0002], [38.2, [0.1, 15.0, 3.6], [0.0, 0.0, -1.15], 42, 0.0002]] },
  { t1: 42.2, hand: 0.006, keys: [[38.2, [0.45, 3.0, 2.75], [0.0, 0.1, 0.95], 40, 0.0006], [42.2, [0.42, 2.92, 2.68], [0.0, 0.1, 0.95], 40, 0.0006]] },
  { t1: 46.4, hand: 0.01, keys: [[42.2, [2.8, 3.8, 7.2], [0.0, 0.7, 0.5], 40, 0.0005], [46.4, [2.2, 3.3, 6.2], [0.0, 0.7, 0.5], 40, 0.0005]] },
  { t1: 99, hand: 0.008, keys: [[46.4, [0.3, 4.4, 6.4], [0.0, 0.5, 0.6], 42, 0.0005], [57.0, [0.2, 3.3, 4.6], [0.0, 0.45, 0.6], 42, 0.0006]] },
];
const WHIPS = SHOTS.slice(0, -1).map((s, i) => ({ t: s.t1, amt: i % 2 ? -0.6 : 0.6 }));
const IMPACTS = [[T.ten, 0.015], [T.shoves, 0.04], [T.twoM, 0.02], [T.crashes, 0.07], [T.rocket, 0.03], [T.dont, 0.02], [T.o1, 0.015]];
function shotAt(t) { for (let i = 0; i < SHOTS.length; i++) if (t < SHOTS[i].t1) return i; return SHOTS.length - 1; }
const _cp = new THREE.Vector3(), _ct = new THREE.Vector3();
function cameraFor(t) {
  const S = SHOTS[shotAt(t)]; let fov, ap;
  if (S.fn) { const r = S.fn(t); _cp.set(...r[0]); _ct.set(...r[1]); fov = r[2]; ap = r[3]; }
  else { const K = S.keys; let a = K[0], b = K[K.length - 1], u = 0;
    if (t <= K[0][0]) b = a; else if (t >= b[0]) a = b; else for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { a = K[i]; b = K[i + 1]; u = eInOut((t - a[0]) / (b[0] - a[0])); break; }
    _cp.set(lerp(a[1][0], b[1][0], u), lerp(a[1][1], b[1][1], u), lerp(a[1][2], b[1][2], u));
    _ct.set(lerp(a[2][0], b[2][0], u), lerp(a[2][1], b[2][1], u), lerp(a[2][2], b[2][2], u)); fov = lerp(a[3], b[3], u); ap = lerp(a[4] || 0, b[4] || 0, u); }
  let shake = 0; for (const [ti, amp] of IMPACTS) if (t >= ti) shake += amp * Math.exp(-(t - ti) * 9) * Math.sin((t - ti) * 70);
  _cp.x += (Math.sin(t * 1.3) * 0.6 + Math.sin(t * 2.9 + 1) * 0.4) * S.hand + shake;
  _cp.y += (Math.sin(t * 1.7 + 2) * 0.6 + Math.sin(t * 3.7) * 0.4) * S.hand + shake * 0.7;
  return { fov, ap };
}

// ---------------- post ----------------
const rt0 = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 0 });
rt0.depthTexture = new THREE.DepthTexture(W, H); rt0.depthTexture.type = THREE.UnsignedIntType;
const composer = new EffectComposer(renderer, rt0);
composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
class DofPass extends ShaderPass { render(r, w, rd, dt, m) { this.uniforms.tDepth.value = rd.depthTexture; super.render(r, w, rd, dt, m); } }
const bokeh = new DofPass({
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uNear: { value: 0.03 }, uFar: { value: 160 }, focus: { value: 5 }, aperture: { value: 0.004 }, uRes: { value: new THREE.Vector2(W, H) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform float uNear, uFar, focus, aperture; uniform vec2 uRes; varying vec2 vUv;
    float vz(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
    float coc(vec2 uv){ return clamp(abs(vz(uv) - focus) * aperture * 1080.0, 0.0, 12.0); }
    void main(){
      float c0 = coc(vUv); vec4 acc = texture2D(tDiffuse, vUv); float ws = 1.0;
      if (c0 > 0.6) { for (int i = 0; i < 12; i++) { float fi = float(i) + 0.5; float a = fi * 2.39996; float r = sqrt(fi / 12.0) * c0;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r / uRes; float cs = coc(uv); float w = clamp(cs / (c0 * 0.5), 0.0, 1.0); acc += texture2D(tDiffuse, uv) * w; ws += w; } }
      gl_FragColor = acc / ws; }`,
});
bokeh.uniforms = bokeh.material.uniforms;
composer.addPass(bokeh);
// sanitize: Inf/NaN pixels in the half-float buffer would spread through the bloom mip chain as black frames
composer.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      if (!(c.r == c.r) || !(c.g == c.g) || !(c.b == c.b) || c.r > 6e4 || c.g > 6e4 || c.b > 6e4) c = vec4(0.0, 0.0, 0.0, 1.0);
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 24.0), 1.0); }`,
}));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.55, 0.42, 1.25); composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uFrame: { value: 0 }, uBlur: { value: 0 }, uFlash: { value: 0 }, uPov: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uFrame, uBlur, uFlash, uPov; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec4 c = vec4(0.0);
      if (abs(uBlur) > 0.001) { for (int i = 0; i < 16; i++) { float o = (float(i) / 15.0 - 0.5) * uBlur; c += texture2D(tDiffuse, vUv + vec2(0.0, o)); } c /= 16.0; }
      else c = texture2D(tDiffuse, vUv);
      vec2 q = vUv - 0.5; q.y *= 1.3;
      c.rgb *= mix(0.62, 1.0, smoothstep(0.95, 0.28, length(q)));
      c.rgb = mix(c.rgb, vec3(dot(c.rgb, vec3(0.3,0.59,0.11))) * vec3(0.75, 1.15, 1.1), uPov * 0.35); c.rgb *= 1.0 - uPov * 0.62;
      c.rgb += (h(vUv * vec2(1080.0, 1920.0) + uFrame * 7.13) - 0.5) * 0.024;
      c.rgb += uFlash * vec3(0.07, 0.2, 0.2);
      gl_FragColor = c; }`,
});
composer.addPass(grade);
composer.addPass(new OutputPass());
const fxaa = new FXAAPass(); fxaa.setSize(W, H); composer.addPass(fxaa);

// ---------------- per frame ----------------
const LOOP = 58.45;
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _f = new THREE.Vector3();
function face2cam(m) { m.quaternion.copy(camera.quaternion); }
function faceY(obj, x, z) { obj.rotation.y = Math.atan2(x - obj.position.x, z - obj.position.z); }
function arc(a, b, u, h, out) { out.copy(a).lerp(b, u); out.y += Math.sin(Math.PI * u) * h; return out; }
function setFace(bot, kind) { const f = bot.userData.head.userData.face; if (!f) return; const eye = { gpt: "#7dffd0", gem: "#bfe0ff", cla: "#ffe2c8" }[bot.userData.key] || "#6ffbea"; f.material.map = faceTex(kind, eye); }
for (const k of Object.keys(BOT)) BOT[k].userData.key = k;
const deadK = (t) => seg(t, T.dead - 0.1, T.dead + 0.1) * (1 - seg(t, 42.0, 42.4));

function renderAt(tIn) {
  const t = tIn >= LOOP ? 0 : tIn;
  const { fov, ap } = cameraFor(t);
  camera.fov = fov; camera.position.copy(_cp); camera.lookAt(_ct); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  bokeh.uniforms.focus.value = camera.position.distanceTo(_ct); bokeh.uniforms.aperture.value = ap;
  world.position.y = Math.sin(t * 0.9) * 0.03; world.updateMatrixWorld(true);
  ADD.begin();
  const dk = deadK(t);

  // --- you: tie the shoe, stand, turn to each bidder ---
  const crouch = 1 - seg(t, 2.25, 2.75);
  youBody.position.y = -0.22 * crouch; youBody.rotation.x = 0.55 * crouch;
  youArms[0].rotation.x = -1.2 * crouch + Math.sin(t * 14) * 0.15 * crouch; youArms[1].rotation.x = -1.1 * crouch - Math.sin(t * 14) * 0.15 * crouch;
  let yr = Math.PI;                                                        // facing the shutter
  if (t > 6.0 && t < 15.3) yr = lerp(Math.PI, Math.PI / 2, seg(t, 6.0, 6.5) * (1 - seg(t, 11.2, 11.6)));   // turns to ChatGPT, then back to the sign
  if (t >= 15.3 && t < 20.1) yr = lerp(Math.PI, Math.PI / 2 + 0.2, seg(t, 15.6, 16.2));
  if (t >= 20.1 && t < 25.0) yr = lerp(Math.PI / 2 + 0.2, -0.6, seg(t, 20.2, 20.9));
  if (t >= 25.0 && t < 29.8) yr = -0.6 + Math.sin(t * 2.2) * 0.5;
  if (t >= 29.8 && t < 33.7) yr = lerp(0.2, 0.75, seg(t, 30.3, 30.6));
  if (t >= 33.7 && t < 38.2) yr = lerp(0.75, 0.35, seg(t, 33.7, 34.2));
  if (t >= 38.2) yr = Math.PI;
  you.rotation.y = yr;
  youHead.rotation.x = -0.15 * seg(t, 34.0, 34.4) * (1 - seg(t, 37.0, 37.4)) + 0.35 * seg(t, 38.6, 39.0) * (1 - seg(t, 41.6, 42.0));   // looks down at the note
  youHead.rotation.z = Math.sin(t * 1.3) * 0.04;
  if (t > 2.75) { youArms[0].rotation.x = Math.sin(t * 2.1) * 0.08; youArms[1].rotation.x = -Math.sin(t * 2.1) * 0.08;
    if (t > T.inside - 0.4 && t < 35.4) youArms[1].rotation.z = 0.9 * bump(t, T.inside - 0.4, 1.8) ; else youArms[1].rotation.z = 0; }

  // --- the crowd: 300 robots drop into the line in a wave ---
  for (let i = 0; i < NQ; i++) {
    const q = qInfo[i]; const h = pathAt(q.s, _v); const ry = h + Math.PI;
    _v.x += Math.cos(h) * q.lane; _v.z += -Math.sin(h) * q.lane;
    const ta = 3.0 + (q.s / PTOT) * 2.0, k = t < ta ? 0 : eBack(seg(t, ta, ta + 0.35));
    const drop = (1 - seg(t, ta, ta + 0.3)) * 1.2;
    const sc = Math.max(0.0001, k * q.sc);
    const bob = Math.abs(Math.sin(t * 3.0 + q.ph)) * 0.025 * (1 - dk);
    const shuffle = (t > T.leave && t < 33.7) ? Math.sin(t * 9 + q.ph) * 0.02 : 0;        // restless, checking the clock
    _q.setFromEuler(_e.set(0, ry + shuffle * 4, 0));
    _s.set(sc, sc, sc);
    _m4.compose(_f.set(_v.x, (0.1 + drop) * 1 + bob * 0, _v.z), _q, _s); qLeg.setMatrixAt(i, _m4);
    _m4.compose(_f.set(_v.x, (0.3 * q.sc + drop + bob), _v.z), _q, _s); qBody.setMatrixAt(i, _m4);
    const hy = 0.56 * q.sc + drop + bob;
    _q.setFromEuler(_e.set(0.45 * dk, ry + Math.sin(t * 0.8 + q.ph) * 0.15 * (1 - dk), 0, "YXZ"));
    _m4.compose(_f.set(_v.x, hy, _v.z), _q, _s); qHead.setMatrixAt(i, _m4);
    const fw = 0.113 * sc; _f.set(_v.x + Math.sin(ry) * fw, hy - 0.02 * dk * sc, _v.z + Math.cos(ry) * fw);
    _m4.compose(_f, _q, _s); qFace.setMatrixAt(i, _m4);
  }
  for (const m of [qLeg, qBody, qHead, qFace]) m.instanceMatrix.needsUpdate = true;
  qFaceMat.map = faceTex(dk > 0.5 ? "dead" : (t > T.so ? "happy" : "dot")); qFaceMat.color.setScalar(lerp(1.3, 0.5, dk));

  // --- ChatGPT: right behind you, leans in with ten grand ---
  { const b = BOT.gpt; const base = V3(0.5, 0, 1.55); b.position.copy(base); { const k = t < 3.0 ? 0 : eBack(seg(t, 3.0, 3.35)); b.scale.setScalar(Math.max(0.0001, k)); b.visible = k > 0.001; b.position.y += (1 - seg(t, 3.0, 3.3)) * 1.2; }
    const knock = seg(t, T.shoves, T.shoves + 0.35);
    b.position.x += knock * 0.45; b.position.z += knock * 0.15; b.rotation.z = -bump(t, T.shoves, 0.6) * 0.5;
    b.position.y += bump(t, T.shoves, 0.45) * 0.18;
    faceY(b, HUMAN.x, HUMAN.z);
    const lean = bump(t, T.leans - 0.1, 2.6) ;
    b.rotation.x = lean * 0.28; b.userData.head.rotation.z = lean * 0.15;
    b.userData.arms[0].rotation.x = -1.2 * seg(t, T.ten - 0.3, T.ten) * (1 - seg(t, 15.2, 15.6));
    setFace(b, dk > 0.5 ? "dead" : (t > T.shoves && t < T.shoves + 1.2 ? "angry" : (t > T.ten - 0.2 && t < 12 ? "happy" : "dot"))); }
  // cash in ChatGPT's hand
  { const k = pop(t, T.ten, 0.35) * (1 - seg(t, 15.2, 15.5)); cash.visible = k > 0.01; cash.scale.setScalar(Math.max(0.001, k * 1.3));
    BOT.gpt.userData.arms[0].children[1].getWorldPosition(_v); world.worldToLocal(_v); cash.position.copy(_v); cash.position.y += 0.03; cash.rotation.y = BOT.gpt.rotation.y; }
  // --- Gemini: shoves to the front ---
  { const b = BOT.gem; const A = V3(2.9, 0, 1.5), B = V3(0.32, 0, 1.72);
    const u = seg(t, T.gemini - 0.1, T.shoves + 0.15); arc(A, B, eOut(u), 0.7, b.position);
    b.visible = t > T.gemini - 0.6; if (!b.visible) b.position.y = -5;
    if (u < 1) b.rotation.y = -Math.PI / 2 + Math.sin(u * 25) * 0.1; else faceY(b, HUMAN.x, HUMAN.z);
    b.userData.head.rotation.z = Math.sin(t * 5) * 0.08 * seg(t, T.two200, T.two200 + 0.3);
    b.userData.arms[1].rotation.x = -2.4 * bump(t, T.million1 - 0.2, 1.4); b.userData.arms[0].rotation.x = -1.0 * bump(t, T.two200 - 0.1, 0.9);
    setFace(b, dk > 0.5 ? "dead" : "star");
    emit(t, { t0: T.million1, t1: T.million1 + 0.7, n: 70, life: 1.1, org: V3(0.32, 1.25, 1.78), vel: [0, 1.4, 0.4], spr: [2.0, 1.2, 1.4], g: -3.5, drag: 1.4, s0: 0.07, s1: 0.03, col: cGold, a: 1, seed: 11 }); }
  // --- Claude: steps up, calm, with a briefcase ---
  { const b = BOT.cla; const A = V3(-1.9, 0, 2.35), B = V3(-0.55, 0, 2.0);
    const u = sm(seg(t, T.claude - 0.2, T.calm + 0.1)); b.position.copy(A).lerp(B, u); b.position.y = Math.abs(Math.sin(u * Math.PI * 4)) * 0.04 * (u < 1 ? 1 : 0);
    b.visible = t > T.claude - 0.3; if (!b.visible) b.position.y = -5;
    if (u < 1) faceY(b, B.x + 1, B.z - 0.3); else faceY(b, HUMAN.x, HUMAN.z);
    b.userData.arms[0].rotation.x = -1.0 * seg(t, T.twoM - 0.3, T.twoM) ;
    b.userData.head.rotation.z = Math.sin(t * 1.2) * 0.05; setFace(b, dk > 0.5 ? "dead" : "calm"); }
  { const k = pop(t, T.twoM, 0.4); brief.visible = k > 0.01 && t > T.claude; brief.scale.setScalar(Math.max(0.001, k * 1.1));
    BOT.cla.userData.arms[0].children[1].getWorldPosition(_v); world.worldToLocal(_v); brief.position.copy(_v); brief.position.y -= 0.02; brief.rotation.y = BOT.cla.rotation.y;
    if (t > T.twoM + 0.4 && t < T.twoM + 1.2) emit(t, { t0: T.twoM, t1: T.twoM + 0.1, n: 30, life: 0.7, org: brief.position, vel: [0, 0.5, 0], spr: [1.2, 1, 1.2], drag: 3, s0: 0.05, s1: 0, col: cGold, a: 0.9, seed: 21 }); }
  // --- video bots: fly in and circle you, filming ---
  const VB = [[BOT.sora, T.sora, 0], [BOT.veo, T.veo, 2.094], [BOT.kling, T.kling, 4.188]];
  for (const [b, ti, ph] of VB) {
    const k = seg(t, ti - 0.35, ti + 0.15); b.visible = t > ti - 0.4;
    const ang = ph + (t - 25) * 0.9, r = 0.8;
    const orbit = V3(HUMAN.x + Math.sin(ang) * r, 0.22 + Math.sin(t * 3 + ph) * 0.04, HUMAN.z + Math.cos(ang) * r);
    const fromP = V3(orbit.x, 4.5, orbit.z); b.position.copy(fromP).lerp(orbit, eOut(k)); if (!b.visible) b.position.y = -5;
    faceY(b, HUMAN.x, HUMAN.z); b.scale.setScalar(0.85);
    if (t > 29.3) { const up = seg(t, 29.3, 29.9); b.position.y += up * up * 6; b.visible = b.visible && up < 1; }
    const rec = b.userData.head.userData.rec; rec.visible = t > ti && Math.floor(t * 3) % 2 === 0 && dk < 0.5;
    if (t > T.filming && t < 30) { const fl = Math.max(bump(t, T.filming + ph * 0.1, 0.12), bump(t, T.famous + ph * 0.08, 0.12), bump(t, T.move + ph * 0.06, 0.12)); if (fl > 0.6 && ph === 0) { flashL.position.copy(b.position).add(world.position); flashL.position.y += 1.0; } }
  }
  flashL.intensity = 4 * Math.max(bump(t, T.filming, 0.14), bump(t, T.filming + 0.2, 0.14), bump(t, T.famous, 0.14), bump(t, T.famous + 0.22, 0.14), bump(t, T.move, 0.14));
  if (flashL.intensity > 0) flashL.position.set(HUMAN.x + 0.6, 1.4, HUMAN.z + 0.9);
  // --- Grok: crashes in from the sky, then a rocket ---
  { const b = BOT.grok; const land = V3(0.85, 0, 2.3);
    const u = seg(t, T.grok - 0.45, T.crashes); b.visible = t > T.grok - 0.5;
    b.position.set(land.x, lerp(5.0, 0, u * u), land.z); if (!b.visible) b.position.y = -6;
    const squash = bump(t, T.crashes, 0.3); b.scale.set(1 + squash * 0.2, 1 - squash * 0.25, 1 + squash * 0.2);
    faceY(b, HUMAN.x, HUMAN.z); b.userData.arms[1].rotation.x = -2.6 * bump(t, T.twenty - 0.2, 1.6); b.userData.arms[0].rotation.x = -1.5 * seg(t, T.rocket - 0.2, T.rocket + 0.1);
    for (const f of flames) { const on = (u > 0 && u < 1) ? 1 : bump(t, T.crashes, 0.25); f.visible = on > 0.02; f.scale.set(1, (0.6 + 0.4 * Math.sin(t * 40)) * on + 0.001, 1); }
    b.userData.head.children[1].material.color.setRGB(lerp(3.2, 0.5, dk), lerp(0.5, 0.1, dk), lerp(0.35, 0.08, dk));
    emit(t, { t0: T.crashes, t1: T.crashes + 0.08, n: 90, life: 0.9, org: V3(land.x, 0.05, land.z), vel: [0, 0.6, 0], spr: [3.2, 0.8, 3.2], g: -1.2, drag: 2.4, s0: 0.09, s1: 0.02, col: () => [1.4, 1.5, 1.7], a: 0.6, seed: 41 });
    emit(t, { t0: T.crashes, t1: T.crashes + 0.05, n: 40, life: 0.5, org: V3(land.x, 0.1, land.z), vel: [0, 1.6, 0], spr: [3, 1, 3], g: -4, drag: 1.5, s0: 0.05, s1: 0, col: cGold, a: 1, seed: 43 }); }
  { const k = pop(t, T.rocket - 0.15, 0.5); rocket.visible = k > 0.01; rocket.scale.setScalar(Math.max(0.001, k * 0.85)); rocket.position.set(1.75, 0.06 + bump(t, T.rocket, 0.9) * 0.15, 3.1);
    const fl = rocket.getObjectByName("fl"); fl.scale.set(1, 0.5 + 0.5 * Math.abs(Math.sin(t * 30)), 1); fl.visible = t < 33.7 + 0.3 && t > T.rocket;
    if (t > T.rocket && t < 34) emit(t, { t0: T.rocket, t1: 33.8, n: 60, life: 0.8, org: V3(1.75, 0.1, 3.1), vel: [0, -0.2, 0], spr: [1.6, 0.4, 1.6], drag: 2, s0: 0.12, s1: 0.04, col: () => [1.2, 1.25, 1.35], a: 0.35, seed: 47 }); }

  // --- the shop: sheet waves, the clock ticks toward nine ---
  { const a = sheetGeo.attributes.position.array; const wind = 0.03 + 0.05 * bump(t, T.sheet - 0.3, 1.0);
    for (let i = 0; i < a.length; i += 3) { const x = sheetBase[i], y = sheetBase[i + 1]; const hang = (0.31 - y) / 0.62;
      a[i + 2] = sheetBase[i + 2] + Math.sin(x * 4 + t * 3.2) * wind * hang + Math.sin(x * 9 - t * 5) * 0.012 * hang; a[i + 1] = y - Math.abs(Math.sin(x * 2.4 + t)) * 0.02 * hang; }
    sheetGeo.attributes.position.needsUpdate = true; sheetGeo.computeVertexNormals(); }
  { const mins = 45 + t * 0.25; minHand.rotation.z = -(mins / 60) * Math.PI * 2; hourHand.rotation.z = -((8 + mins / 60) / 12) * Math.PI * 2;
    clock.scale.setScalar(1 + bump(t, T.nine - 0.1, 0.5) * 0.25); }
  // closed tag swings
  if (closedTag) closedTag.rotation.z = Math.sin(t * 1.7) * 0.06;
  // the question bubble over you
  if (qBubble) { const k = pop(t, T.ask, 0.35) * (1 - seg(t, 35.2, 35.5)); qBubble.visible = k > 0.01; qBubble.scale.setScalar(Math.max(0.001, k));
    qBubble.position.set(HUMAN.x + 0.05, 1.3 + Math.sin(t * 3) * 0.02, HUMAN.z); face2cam(qBubble); }
  // the note slides out under the shutter, then rises to the camera
  if (noteMesh) { const s1 = sm(seg(t, T.slides, T.slides + 0.7)), s2 = eOut(seg(t, 40.1, 40.7));
    noteG.visible = t > T.note && t < 42.25;
    noteG.position.set(0, lerp(0.075, 0.2, s2), lerp(BZ1 - 0.05, BZ1 + 0.42, s1) + s2 * 0.08);
    noteG.rotation.set(lerp(-Math.PI / 2, -Math.PI / 2 + 0.5, s2), 0, lerp(0.15, 0, s1));
    noteG.scale.setScalar(lerp(0.9, 1.25, s2)); }
  // finale: the shutter lifts a crack and light pours out
  { const g = sm(seg(t, T.so, T.so + 1.2)) * 0.2 + sm(seg(t, T.o3, T.o3 + 1.0)) * 0.07;
    shutter.position.y = SHY0 + SHH / 2 + g; insideMat.opacity = clamp01(g * 8); shopGlow.intensity = g * 5;
    shopGlow.color.setRGB(1, 0.78, 0.45);
    if (g > 0.01) for (let i = 0; i < 40; i++) { const u = (t * 0.25 + hash(i * 3.7)) % 1; _o.set((hash(i * 1.3) - 0.5) * SHW, SHY0 + u * 0.4, BZ1 + 0.05 + u * 1.2); world.localToWorld(_o);
      const a = Math.sin(Math.PI * u) * clamp01(g * 6); ADD.push(_o.x, _o.y, _o.z, 0.05, 2.2 * a, 1.6 * a, 0.7 * a, 1); } }
  // name tags above the featured bots (only in their beats)
  for (const nt of nameTags) { const b = nt.bot; const on = t > nt.t0 && t < nt.t1 ? pop(t, nt.t0, 0.35) * (1 - seg(t, nt.t1 - 0.2, nt.t1)) : 0;
    nt.mesh.visible = on > 0.01 && b.visible; b.updateWorldMatrix(true, false); b.userData.head.getWorldPosition(_v); world.worldToLocal(_v);
    nt.mesh.position.set(_v.x, _v.y + (nt.dy || 0.5), _v.z); nt.mesh.scale.setScalar(Math.max(0.001, on)); face2cam(nt.mesh); }

  // ambient motes
  for (let i = 0; i < 80; i++) { _o.set((hash(i * 1.1) - 0.5) * 11, -1 + hash(i * 2.2) * 6 + Math.sin(t * 0.3 + i) * 0.2, (hash(i * 3.3) - 0.5) * 11); const a = 0.22 * (0.5 + 0.5 * Math.sin(t * 0.7 + i * 2)); ADD.push(_o.x, _o.y, _o.z, 0.03, 0.5 * a, 0.9 * a, 1.0 * a, 1); }
  ADD.end();

  // dead-silent beat: the whole world dims a touch
  renderer.toneMappingExposure = 1.05 - 0.28 * dk;
  let blur = 0; for (const w of WHIPS) blur += w.amt * bump(t, w.t - 0.12, 0.26) * 0.06;
  grade.uniforms.uBlur.value = blur;
  grade.uniforms.uFlash.value = bump(t, T.ten, 0.3) * 0.06 + bump(t, T.two200, 0.3) * 0.06 + bump(t, T.twoM, 0.35) * 0.08 + bump(t, T.crashes, 0.4) * 0.14 + bump(t, T.twenty, 0.3) * 0.08 + bump(t, T.dont, 0.4) * 0.03;
  grade.uniforms.uFrame.value = Math.round(tIn * 30);
  grade.uniforms.uPov.value = 0;
  composer.render();
}

// ---------------- boot ----------------
(async function boot() {
  try { const ff = new FontFace(FONT, "url(assets/fonts/Outfit-Bold.ttf)"); await ff.load(); document.fonts.add(ff); }
  catch (e) { console.error("font failed", e); FONT = "sans-serif"; }
  for (const k of Object.keys(faceCache)) delete faceCache[k];
  for (const k of Object.keys(BOT)) { const f = BOT[k].userData.head.userData.face; if (f) f.material.map = faceTex(k === "cla" ? "calm" : k === "gem" ? "star" : "dot"); }
  // CLOSED tag on the shutter
  { const a = labelTex("CLOSED", { fs: 110, fill: "#ffffff", bg: "#d8282a", stroke: "rgba(0,0,0,0)" });
    closedTag = new THREE.Mesh(new THREE.PlaneGeometry(0.5 * a.aspect * 0.5, 0.5 * 0.5), new THREE.MeshStandardMaterial({ map: a.t, transparent: true, roughness: 0.6 }));
    closedTag.geometry.translate(0, -0.12, 0); closedTag.position.set(0.45, 1.45, BZ1 + 0.045); world.add(closedTag); }
  // name tags
  const tags = [[BOT.gpt, 6.1, 11.2], [BOT.gem, T.gemini, 20.1], [BOT.cla, T.claude, 25.0], [BOT.sora, T.sora, 29.8], [BOT.veo, T.veo, 29.8], [BOT.kling, T.kling, 29.8], [BOT.grok, T.grok + 0.1, 33.7]];
  for (const [b, t0, t1] of tags) { const o = b.userData; const a = labelTex(o.name, { fs: 96, fill: "#0B1B33", bg: o.tag, stroke: "rgba(0,0,0,0)" });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.17 * a.aspect, 0.17), new THREE.MeshBasicMaterial({ map: a.t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
    m.renderOrder = 20; world.add(m); nameTags.push({ bot: b, mesh: m, t0, t1, dy: 0.42 }); }
  // "?" bubble
  { const a = labelTex("?", { fs: 150, fill: "#0B1B33", bg: "#F4F1EA", stroke: "rgba(0,0,0,0)" });
    qBubble = new THREE.Mesh(new THREE.PlaneGeometry(0.32 * a.aspect, 0.32), new THREE.MeshBasicMaterial({ map: a.t, transparent: true, depthWrite: false, toneMapped: false })); world.add(qBubble); }
  // the note
  { const tx = canvasTex(720, 520, (g, w, h) => { g.fillStyle = "#f7f3e9"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(60,90,140,0.25)"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
      g.fillStyle = "#16294a"; g.textAlign = "center"; g.font = `700 112px ${FONT}`; g.fillText("DON'T SELL", w / 2, 210); g.fillText("YOUR SPOT.", w / 2, 340);
      g.strokeStyle = "#d8282a"; g.lineWidth = 12; g.beginPath(); g.moveTo(150, 385); g.quadraticCurveTo(w / 2, 410, w - 150, 380); g.stroke(); });
    noteMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.33), new THREE.MeshStandardMaterial({ map: tx, color: new THREE.Color(0.6, 0.6, 0.58), roughness: 0.9, side: THREE.DoubleSide })); noteMesh.castShadow = true; noteG.add(noteMesh); }
  // sign under the sheet (never shown: the sheet stays on)
  window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
  window.__cineRender = renderAt;
  window.__cine = { composer, renderer, scene, camera };
  renderAt(0);
  window.__worldReady && window.__worldReady();
})();
