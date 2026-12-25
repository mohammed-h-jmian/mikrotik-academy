// مجسمات الأجهزة. الواجهة الأمامية لكل جهاز باتجاه z+، وقاعدته على y=0.
import { THREE, COLORS, WIRE_COLORS, add, box, cable, cylinder, glow, instances, label, mat, metal, plug, ports, roundedBox, screen, struts, waves } from './kit.js';

const range = (count, fn) => Array.from({ length: count }, (_, i) => fn(i));
const group = () => new THREE.Group();

export function router({ cables = true, name = 'R1' } = {}) {
  const g = group();
  add(g, roundedBox(8, 1.9, 5, 0.4), mat(COLORS.white), [0, 1.25, 0]);
  add(g, box(7.4, 1.35, 0.12), mat(COLORS.black), [0, 1.2, 2.5]);
  const jacks = range(5, i => [-1.9 + i * 1.12, 1.12, 2.6]);
  ports(g, jacks);
  add(g, cylinder(0.24, 0.24, 0.2), mat(COLORS.dark), [-3.15, 1.12, 2.6], [Math.PI / 2, 0, 0]);
  instances(g, box(3.4, 0.03, 0.12), mat(0xbcc8c8), range(9, i => [1.4, 2.21, -1.7 + i * 0.36]));
  instances(g, box(0.18, 0.06, 0.18), glow(0x3be477), range(5, i => [-3.2 + i * 0.4, 2.2, 1.9]));
  label(g, name, 2.4, 1, [-2.1, 2.225, 0.6], [-Math.PI / 2, 0, 0]);
  label(g, 'RouterOS', 2.6, 0.55, [-2.1, 2.225, -0.5], [-Math.PI / 2, 0, 0]);
  range(4, i => add(g, cylinder(0.3, 0.3, 0.3), mat(COLORS.black), [i % 2 ? 3.2 : -3.2, 0.15, i < 2 ? 1.8 : -1.8]));
  if (cables) {
    plug(g, jacks[0], COLORS.orange, [-3.4, 0.15, 7]);
    plug(g, jacks[1], COLORS.blue, [-0.6, 0.15, 7]);
    plug(g, jacks[3], COLORS.green, [2.6, 0.15, 7]);
  }
  return g;
}

export function homeRouter() {
  const g = group();
  add(g, roundedBox(7.4, 1.1, 4.4, 0.35), mat(0x232d31), [0, 0.8, 0]);
  add(g, roundedBox(5.4, 0.12, 2.6, 0.05), mat(0x2f3c41), [0, 1.36, 0]);
  range(4, i => {
    const x = -3 + i * 2, tilt = (i - 1.5) * -0.1;
    add(g, cylinder(0.17, 0.2, 0.7), mat(COLORS.dark), [x, 1.2, -2.1]);
    add(g, roundedBox(0.46, 4.4, 0.24, 0.12), mat(0x1a2225), [x - tilt * 2.2, 3.6, -2.2], [0, 0, tilt]);
  });
  instances(g, box(0.24, 0.05, 0.12), glow(0x39ff14), range(5, i => [-1.2 + i * 0.6, 1.38, 1.6]));
  ports(g, range(5, i => [-1.6 + i * 0.95, 0.78, 2.24]), 0.72);
  waves(g, [0, 5.4, -2], { rotation: [-Math.PI / 2, 0, 0], distance: 3.6, size: 3 });
  return g;
}

export function switch24({ cables = 8 } = {}) {
  const g = group();
  add(g, roundedBox(13.4, 1.7, 5, 0.14), mat(0xe4eaea), [0, 1.05, 0]);
  add(g, box(12.9, 1.4, 0.1), mat(COLORS.black), [0, 1.05, 2.5]);
  const columns = range(12, i => -5.7 + i * 0.72 + Math.floor(i / 6) * 0.25);
  const top = columns.map(x => [x, 1.4, 2.6]), bottom = columns.map(x => [x, 0.72, 2.6]);
  ports(g, [...top, ...bottom], 0.6);
  instances(g, box(0.78, 0.5, 0.2), metal(0xc3cdd0), range(4, i => [4 + (i % 2) * 1, i < 2 ? 1.4 : 0.72, 2.58]));
  instances(g, box(0.6, 0.34, 0.06), mat(COLORS.dark), range(4, i => [4 + (i % 2) * 1, i < 2 ? 1.4 : 0.72, 2.69]));
  add(g, box(1, 1.7, 0.14), metal(), [-7.1, 1.05, 2.4]);
  add(g, box(1, 1.7, 0.14), metal(), [7.1, 1.05, 2.4]);
  label(g, '24 PORT SWITCH', 5, 0.7, [0, 1.92, 0.6], [-Math.PI / 2, 0, 0]);
  range(cables, i => plug(g, bottom[(i * 5) % 12], WIRE_COLORS[i % 4], [bottom[(i * 5) % 12][0] * 1.15, 0.15, 6.5 + (i % 3) * 0.5]));
  return g;
}

export function accessPoint({ animated = true } = {}) {
  const g = group();
  add(g, cylinder(1.5, 2, 0.35), metal(), [0, 0.18, 0]);
  add(g, cylinder(0.2, 0.2, 2.6), metal(), [0, 1.4, -0.3]);
  const head = group();
  const profile = [[0, 0.95], [1.4, 0.88], [2.5, 0.62], [3.05, 0.25], [3.1, 0], [2.9, -0.2], [0, -0.2]].map(p => new THREE.Vector2(...p));
  add(head, new THREE.LatheGeometry(profile, 56), mat(COLORS.white, { side: THREE.DoubleSide }));
  add(head, new THREE.TorusGeometry(1.05, 0.06, 10, 56), glow(0x39ff14), [0, 0.92, 0], [Math.PI / 2, 0, 0]);
  head.position.set(0, 4, 0);
  head.rotation.x = 1.05;
  g.add(head);
  if (animated) waves(head, [0, 1, 0], { rotation: [-Math.PI / 2, 0, 0], distance: 5, size: 3 });
  return g;
}

/** عاكس بشكل قطع مكافئ وحواف مستديرة، مثل أطباق الربط الخارجية. */
function reflector(width, height, depth) {
  const rings = 14, segments = 56, positions = [], indices = [];
  const edge = angle => 1 / Math.pow(Math.abs(Math.cos(angle)) ** 3.4 + Math.abs(Math.sin(angle)) ** 3.4, 1 / 3.4);
  for (let r = 0; r <= rings; r++) {
    for (let s = 0; s <= segments; s++) {
      const angle = s / segments * Math.PI * 2, k = r / rings;
      positions.push(Math.cos(angle) * edge(angle) * k * width, Math.sin(angle) * edge(angle) * k * height, depth * k * k);
      if (r < rings && s < segments) {
        const a = r * (segments + 1) + s, b = a + segments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const rim = new THREE.CatmullRomCurve3(range(segments, s => {
    const angle = s / segments * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angle) * edge(angle) * width, Math.sin(angle) * edge(angle) * height, depth);
  }), true);
  return { geometry, rim: new THREE.TubeGeometry(rim, 96, 0.07, 8, true) };
}

export function dishHead({ animated = true } = {}) {
  const g = group(), plastic = mat(COLORS.white, { side: THREE.DoubleSide, roughness: 0.42 });
  const { geometry, rim } = reflector(3.3, 2.7, 1.1);
  add(g, geometry, plastic);
  add(g, rim, mat(0xdde4e4));
  add(g, cylinder(0.24, 0.34, 2.8), mat(0xe6ecec), [0, 0, 1.4], [Math.PI / 2, 0, 0]);
  add(g, roundedBox(0.95, 1.35, 0.9, 0.25), plastic, [0, 0, 3]);
  add(g, roundedBox(0.62, 0.9, 0.16, 0.1), mat(0xc9d4d5), [0, 0, 3.5]);
  add(g, box(0.09, 0.09, 0.05), glow(0x39ff14), [0, -0.25, 3.6]);
  add(g, box(1.1, 1.5, 0.7), metal(), [0, 0, -0.35]);
  if (animated) waves(g, [0, 0, 3.8], { distance: 9, size: 1.5, count: 5 });
  return g;
}

export function liteBeam() {
  const g = group();
  add(g, cylinder(1.9, 2.3, 0.4), metal(), [0, 0.2, -0.9]);
  add(g, cylinder(0.32, 0.32, 9.4), metal(0xaab6b9), [0, 4.8, -0.9]);
  const head = dishHead();
  head.position.set(0, 6.2, 0);
  head.rotation.x = -0.06;
  g.add(head);
  cable(g, [[0, 5.7, -0.4], [0.5, 4.9, -0.7], [0.42, 3, -0.55], [0.42, 0.7, -0.55], [1.8, 0.15, 0.6]], COLORS.black, 0.09);
  return g;
}

function sector() {
  const g = group();
  add(g, roundedBox(1.15, 5, 0.7, 0.3), mat(COLORS.white), [0, 0, 0.35]);
  add(g, box(0.4, 0.3, 0.9), metal(), [0, 1.5, -0.3]);
  add(g, box(0.4, 0.3, 0.9), metal(), [0, -1.5, -0.3]);
  return g;
}

export function tower({ height = 16, dish = true, sectors = true, animated = true } = {}) {
  const g = group(), levels = 7, steel = metal(0xa8b3b6);
  const corner = (level, i) => {
    const half = 1.9 - 1.15 * level / levels, sign = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4];
    return [sign[0] * half, height * level / levels, sign[1] * half];
  };
  const legs = [], braces = [];
  for (let level = 0; level < levels; level++) {
    for (let i = 0; i < 4; i++) {
      legs.push([corner(level, i), corner(level + 1, i)]);
      braces.push([corner(level + 1, i), corner(level + 1, i + 1)], [corner(level, i), corner(level + 1, i + 1)]);
    }
  }
  struts(g, legs, 0.13, steel);
  struts(g, braces, 0.06, steel);
  add(g, box(5, 0.4, 5), mat(0x9aa5a5, { roughness: 0.9 }), [0, 0.1, 0]);
  add(g, cylinder(0.12, 0.12, 2.6), steel, [0, height + 1.2, 0]);
  add(g, new THREE.SphereGeometry(0.26, 16, 12), glow(0xff4530, 2.6), [0, height + 2.6, 0]);
  if (sectors) range(3, i => {
    const angle = i * Math.PI * 2 / 3 + 0.4, panel = sector();
    panel.position.set(Math.sin(angle) * 1.3, height - 1.8, Math.cos(angle) * 1.3);
    panel.rotation.y = angle;
    panel.scale.setScalar(0.85);
    g.add(panel);
  });
  if (dish) {
    const head = dishHead({ animated });
    head.position.set(0, height * 0.56, 1.7);
    head.scale.setScalar(0.72);
    g.add(head);
  }
  return g;
}

export function server() {
  const g = group();
  add(g, roundedBox(9.4, 1.9, 6.4, 0.12), mat(0x39464a), [0, 1.05, 0]);
  add(g, box(9, 1.6, 0.1), mat(COLORS.dark), [0, 1.05, 3.2]);
  const bays = range(8, i => [-3.3 + (i % 4) * 1.75, i < 4 ? 1.42 : 0.68, 3.28]);
  instances(g, box(1.6, 0.6, 0.14), metal(0x77858a), bays);
  instances(g, box(1, 0.08, 0.05), mat(COLORS.dark), bays.map(([x, y, z]) => [x, y, z + 0.08]));
  instances(g, box(0.1, 0.1, 0.05), glow(0x3be477), bays.map(([x, y, z]) => [x + 0.66, y + 0.16, z + 0.08]));
  add(g, cylinder(0.2, 0.2, 0.14), glow(0x39ff14), [3.8, 1.4, 3.26], [Math.PI / 2, 0, 0]);
  return g;
}

export function rack() {
  const g = group(), black = mat(0x252f33), height = 13;
  range(4, i => add(g, box(0.35, height, 0.35), black, [i % 2 ? 3.7 : -3.7, height / 2, i < 2 ? 2.4 : -2.4]));
  add(g, box(7.8, 0.35, 5.2), black, [0, 0.18, 0]);
  add(g, box(7.8, 0.35, 5.2), black, [0, height, 0]);
  add(g, box(7.2, height, 0.1), mat(0x182023), [0, height / 2, -2.4]);
  const face = (y, h, color) => add(g, box(7, h, 4.2), mat(color), [0, y, 0.1]);
  // من الأعلى: لوحة توصيل، ثم سويتشان، ثم راوتر، ثم سيرفرات، ثم بطارية
  face(12, 0.9, 0x5e6c70);
  ports(g, range(12, i => [-3 + i * 0.545, 12, 2.25]), 0.44);
  [10.7, 9.4].forEach(y => { face(y, 0.95, 0xdfe6e6); ports(g, range(12, i => [-3 + i * 0.545, y, 2.25]), 0.44); });
  face(8.1, 0.95, COLORS.white);
  ports(g, range(8, i => [-2.6 + i * 0.6, 8.1, 2.25]), 0.46);
  [6.7, 5.2, 3.7].forEach(y => {
    face(y, 1.25, 0x3b484c);
    instances(g, box(1.45, 0.9, 0.1), metal(0x76848a), range(4, i => [-2.5 + i * 1.65, y, 2.24]));
    instances(g, box(0.12, 0.12, 0.06), glow(0x3be477), range(4, i => [-1.95 + i * 1.65, y + 0.28, 2.31]));
  });
  face(1.6, 2.1, 0x1d2528);
  add(g, box(2, 0.8, 0.06), glow(0x39ff14, 0.8), [0, 1.8, 2.24]);
  range(8, i => {
    const x = -2.75 + i * 0.72, from = i % 2 ? 10.7 : 9.4;
    cable(g, [[x, 12, 2.4], [x + 0.1, 11.4, 3 + (i % 3) * 0.2], [x, from, 2.4]], WIRE_COLORS[i % 4], 0.07);
  });
  return g;
}

export function rj45() {
  const g = group();
  const clear = mat(0xd9eef2, { transparent: true, opacity: 0.34, roughness: 0.12, depthWrite: false });
  const colors = [COLORS.orange, COLORS.orange, COLORS.green, COLORS.blue, COLORS.blue, COLORS.green, COLORS.brown, COLORS.brown];
  colors.forEach((color, i) => {
    const x = -1.4 + i * 0.4, striped = [0, 2, 4, 6].includes(i);
    cable(g, [[x, 2.35, -2.4], [x, 2.35, 0.4], [x * 0.55, 2.15, 2.2], [x * 0.3, 2, 3.6]], striped ? 0xffffff : color, 0.15);
    if (striped) range(9, k => add(g, new THREE.TorusGeometry(0.152, 0.045, 6, 16), mat(color), [x, 2.35, -2.2 + k * 0.32]));
    add(g, box(0.16, 0.5, 1.1), metal(COLORS.gold), [x, 2.72, -2.1]);
  });
  const body = add(g, roundedBox(3.7, 2.2, 5.4, 0.16), clear, [0, 1.9, 0]);
  body.castShadow = false;
  add(g, box(1.2, 0.16, 3.6), mat(0xd9eef2, { transparent: true, opacity: 0.6 }), [0, 0.5, 0.5], [0.12, 0, 0]);
  cable(g, [[0, 2, 2.9], [0, 2, 5], [0.2, 1.5, 7], [1.2, 0.8, 9.5]], 0x7d8b90, 0.85);
  return g;
}

export function sfp() {
  const g = group();
  add(g, roundedBox(2.4, 1.6, 7, 0.1), metal(0xc2cccf), [0, 1.5, -0.6]);
  add(g, box(2.2, 0.08, 3), mat(COLORS.white), [0, 2.33, -1.2]);
  label(g, 'SFP 1.25G', 2, 0.6, [0, 2.38, -1.2], [-Math.PI / 2, 0, 0]);
  add(g, box(2.2, 1.4, 0.9), mat(COLORS.black), [0, 1.5, 3]);
  range(2, i => {
    const x = i ? 0.52 : -0.52;
    add(g, box(0.75, 0.85, 1.4), mat(COLORS.blue), [x, 1.5, 3.9]);
    add(g, cylinder(0.2, 0.28, 0.9), mat(COLORS.white), [x, 1.5, 4.9], [Math.PI / 2, 0, 0]);
    cable(g, [[x, 1.5, 5.2], [x, 1.5, 6.4], [x * 1.6, 0.9, 8], [x * 3, 0.3, 10]], 0xf2c230, 0.15);
  });
  add(g, box(2.3, 0.14, 0.14), metal(COLORS.blue), [0, 0.65, 3.6]);
  return g;
}

/* ---------- أشياء مساعدة لمشاهد العالم ---------- */

export function laptop(draw = drawBrowser) {
  const g = group();
  add(g, roundedBox(6.4, 0.32, 4.2, 0.12), metal(0xb9c3c6), [0, 0.2, 0]);
  instances(g, box(0.38, 0.05, 0.34), mat(COLORS.black), range(48, i => [-2.6 + (i % 12) * 0.47, 0.38, -1.2 + Math.floor(i / 12) * 0.45]));
  const lid = group();
  add(lid, roundedBox(6.4, 4.2, 0.2, 0.14), metal(0xb9c3c6), [0, 2.1, 0]);
  screen(lid, 6, 3.75, draw, [0, 2.1, 0.12]);
  lid.position.set(0, 0.3, -2);
  lid.rotation.x = -0.24;
  g.add(lid);
  return g;
}

export function phone() {
  const g = group();
  add(g, roundedBox(2, 4, 0.24, 0.3), mat(COLORS.black), [0, 2.1, 0], [-0.2, 0, 0]);
  screen(g, 1.75, 3.6, (ctx, w, h) => {
    ctx.fillStyle = '#06200a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#39ff14'; ctx.lineWidth = 26; ctx.lineCap = 'round';
    [70, 130, 190].forEach(r => { ctx.beginPath(); ctx.arc(w / 2, h * 0.55, r, -Math.PI * 0.75, -Math.PI * 0.25); ctx.stroke(); });
    ctx.fillStyle = '#ffb000'; ctx.beginPath(); ctx.arc(w / 2, h * 0.55, 24, 0, 7); ctx.fill();
  }, [0, 2.13, 0.14], [-0.2, 0, 0]);
  return g;
}

export function monitor(draw = drawChart) {
  const g = group();
  add(g, roundedBox(5, 3.2, 0.26, 0.12), mat(COLORS.black), [0, 3, 0]);
  screen(g, 4.7, 2.9, draw, [0, 3, 0.15]);
  add(g, box(0.4, 1.4, 0.3), metal(), [0, 0.9, -0.1]);
  add(g, roundedBox(2, 0.18, 1.4, 0.06), metal(), [0, 0.1, 0]);
  return g;
}

export function house(color = 0xe9dcc6, roof = 0xb55a3a) {
  const g = group();
  add(g, box(3, 2.4, 2.8), mat(color, { roughness: 0.85 }), [0, 1.2, 0]);
  add(g, new THREE.ConeGeometry(2.55, 1.6, 4), mat(roof, { roughness: 0.8 }), [0, 3.2, 0], [0, Math.PI / 4, 0]);
  add(g, box(0.7, 1.3, 0.08), mat(0x5b4031), [0.7, 0.65, 1.42]);
  add(g, box(0.8, 0.8, 0.08), glow(0xffd98a, 0.9), [-0.7, 1.4, 1.42]);
  return g;
}

export function brickWall(width = 15, height = 7, gate = 3.4) {
  const g = group(), rows = 9, h = height / rows, w = 1.5, bricks = [];
  for (let row = 0; row < rows; row++) {
    for (let x = -width / 2; x <= width / 2; x += w) {
      const px = x + (row % 2 ? w / 2 : 0);
      if (Math.abs(px) > gate / 2 + 0.55 || row * h > 4.6) bricks.push([px, row * h + h / 2, 0]);
    }
  }
  const mesh = instances(g, box(w - 0.09, h - 0.09, 1.3), mat(0xffffff, { roughness: 0.9 }), bricks), color = new THREE.Color();
  bricks.forEach((_, i) => mesh.setColorAt(i, color.setHSL(0.035, 0.5, 0.36 + (i * 7 % 10) * 0.014)));
  mesh.castShadow = true;
  add(g, box(gate + 1.4, 0.5, 1.7), metal(), [0, 4.9, 0]);
  add(g, box(1, 0.25, 0.1), glow(0x3be477), [0, 4.9, 0.9]);
  return g;
}

export function drawBrowser(ctx, w, h) {
  ctx.fillStyle = '#04100a'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#0f3d15'; ctx.fillRect(0, 0, w, h * 0.14);
  ctx.fillStyle = '#39ff14'; ctx.fillRect(w * 0.16, h * 0.035, w * 0.68, h * 0.07);
  ctx.fillStyle = '#ffb000'; ctx.fillRect(w * 0.07, h * 0.24, w * 0.4, h * 0.42);
  ctx.fillStyle = '#4f9a45';
  [0.26, 0.36, 0.46, 0.56, 0.76, 0.86].forEach(y => ctx.fillRect(w * (y > 0.7 ? 0.07 : 0.53), h * y, w * (y > 0.7 ? 0.86 : 0.38), h * 0.045));
}

export function drawTerminal(ctx, w, h) {
  ctx.fillStyle = '#030805'; ctx.fillRect(0, 0, w, h);
  ctx.font = `${h * 0.085}px Consolas, monospace`; ctx.textBaseline = 'top';
  [['[admin@R1] >', '#39ff14'], ['/ip address print', '#ffb000'], ['192.168.88.1/24  bridge', '#e4f6df'], ['/ping 1.1.1.1', '#ffb000'], ['reply  time=12ms', '#7ddc6c'], ['reply  time=11ms', '#7ddc6c']]
    .forEach(([text, color], i) => { ctx.fillStyle = color; ctx.fillText(text, w * 0.05, h * (0.07 + i * 0.145)); });
}

export function drawChart(ctx, w, h) {
  ctx.fillStyle = '#030805'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#174a1c'; ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, h * i / 5); ctx.lineTo(w, h * i / 5); ctx.stroke(); }
  [['#39ff14', 0], ['#ffb000', 2]].forEach(([color, shift]) => {
    ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.beginPath();
    for (let x = 0; x <= w; x += 8) ctx.lineTo(x, h * (0.55 + shift * 0.05) + Math.sin(x / 47 + shift) * h * 0.16 + Math.sin(x / 19 + shift) * h * 0.07);
    ctx.stroke();
  });
}
