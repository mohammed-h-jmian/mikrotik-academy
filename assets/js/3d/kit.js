// أدوات مشتركة لبناء المجسمات: مواد وأشكال ومنافذ وكوابل.
import * as THREE from '../vendor/three.module.min.js';

export { THREE };

export const COLORS = {
  white: 0xf1f4f3, black: 0x1c2427, steel: 0x8d9ba0, dark: 0x0d1214, gold: 0xd9a63a,
  orange: 0xf28a2e, green: 0x3fa35b, blue: 0x2c74d6, brown: 0x8a5a3b, teal: 0x0b4f55
};
export const WIRE_COLORS = [COLORS.orange, COLORS.blue, COLORS.green, COLORS.brown];

const materials = new Map();

export function mat(color, options = {}) {
  const key = color + JSON.stringify(options);
  if (!materials.has(key)) {
    materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05, ...options }));
  }
  return materials.get(key);
}

export const metal = (color = COLORS.steel) => mat(color, { metalness: 0.65, roughness: 0.38 });
export const glow = (color, strength = 1.8) => mat(color, { emissive: color, emissiveIntensity: strength });

export function add(parent, geometry, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cylinder = (top, bottom, height, segments = 28) => new THREE.CylinderGeometry(top, bottom, height, segments);

/** صندوق بحواف ناعمة، مثل علبة جهاز بلاستيكية. */
export function roundedBox(w, h, d, radius = 0.25) {
  const bevel = Math.min(radius * 0.45, d / 4, h / 4);
  const x = w / 2, y = h / 2, r = Math.min(radius, x, y);
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 6
  });
  return geometry.center();
}

/** نسخ كثيرة من نفس الشكل برسمة واحدة، وهذا ما يبقي المشهد سريعًا. */
export function instances(parent, geometry, material, positions) {
  const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
  const matrix = new THREE.Matrix4();
  positions.forEach((p, i) => mesh.setMatrixAt(i, matrix.makeTranslation(...p)));
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  parent.add(mesh);
  return mesh;
}

/** أعمدة رفيعة بين أزواج من النقاط، لهيكل البرج. */
export function struts(parent, pairs, radius, material) {
  const mesh = new THREE.InstancedMesh(cylinder(radius, radius, 1, 6), material, pairs.length);
  const helper = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  pairs.forEach(([from, to], i) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), direction = b.clone().sub(a);
    helper.position.copy(a).add(b).multiplyScalar(0.5);
    helper.scale.set(1, direction.length(), 1);
    helper.quaternion.setFromUnitVectors(up, direction.normalize());
    helper.updateMatrix();
    mesh.setMatrixAt(i, helper.matrix);
  });
  mesh.castShadow = true;
  mesh.computeBoundingSphere();
  parent.add(mesh);
  return mesh;
}

export function cable(parent, points, color, radius = 0.13) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return add(parent, new THREE.TubeGeometry(curve, points.length * 10, radius, 8), mat(color, { roughness: 0.42 }));
}

/** صف منافذ RJ45 مواجهة للأمام. */
export function ports(parent, positions, size = 0.9) {
  const at = (dx, dy, dz) => positions.map(([x, y, z]) => [x + dx * size, y + dy * size, z + dz * size]);
  instances(parent, box(size, size * 0.86, size * 0.16), metal(0xb3bfc2), positions);
  instances(parent, box(size * 0.76, size * 0.6, size * 0.06), mat(COLORS.dark), at(0, -0.02, 0.08));
  instances(parent, box(size * 0.52, size * 0.1, size * 0.07), metal(COLORS.gold), at(0, 0.2, 0.085));
  instances(parent, box(size * 0.18, size * 0.1, size * 0.08), glow(0x3be477), at(-0.32, 0.53, 0));
  instances(parent, box(size * 0.18, size * 0.1, size * 0.08), glow(0xffa726), at(0.32, 0.53, 0));
}

/** رأس كابل داخل منفذ مع كابل ينزل إلى الأرض أو إلى نقطة محددة. */
export function plug(parent, [x, y, z], color, end = [x, 0.15, z + 4]) {
  add(parent, box(0.62, 0.48, 0.8), mat(0xdfeaec, { roughness: 0.2 }), [x, y, z + 0.4]);
  cable(parent, [[x, y, z + 0.7], [x, y - 0.05, z + 1.5], [(x + end[0]) / 2, (y + end[1]) / 2 - 0.1, (z + 2 + end[2]) / 2], end], color);
}

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function label(parent, text, width, height, position, rotation = [0, 0, 0], color = '#33474b') {
  const texture = canvasTexture(512, Math.round(512 * height / width), (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.font = `700 ${h * 0.7}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2, w * 0.96);
  });
  const mesh = add(parent, new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.6 }), position, rotation);
  mesh.castShadow = false;
  return mesh;
}

export function screen(parent, width, height, draw, position, rotation = [0, 0, 0]) {
  const texture = canvasTexture(512, Math.round(512 * height / width), draw);
  const material = new THREE.MeshStandardMaterial({ map: texture, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.75, roughness: 0.3 });
  return add(parent, new THREE.PlaneGeometry(width, height), material, position, rotation);
}

/** حلقات موجات لاسلكية تخرج باتجاه محور z المحلي. */
export function waves(parent, position, { rotation = [0, 0, 0], color = 0x39ff14, distance = 7, size = 2.4, count = 4 } = {}) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.rotation.set(...rotation);
  const rings = Array.from({ length: count }, () => {
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 40), material);
    group.add(ring);
    return ring;
  });
  group.userData.tick = time => rings.forEach((ring, i) => {
    const k = (time * 0.35 + i / count) % 1;
    ring.position.z = k * distance;
    ring.scale.setScalar(0.35 + k * size);
    ring.material.opacity = Math.sin(k * Math.PI) * 0.8;
  });
  group.userData.tick(0.3);
  parent.add(group);
  return group;
}

/** يجمع دوال الحركة من كل المجسم. */
export function collectTicks(root) {
  const ticks = [];
  root.traverse(node => node.userData.tick && ticks.push(node.userData.tick));
  return ticks;
}
