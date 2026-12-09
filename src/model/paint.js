import * as THREE from 'three';
import { M } from './styles.js';
// Materiales y texturas pintadas por código: carrocería, suciedad, dorsal, pizza, matrícula.
export function mats(color, number, pattern) {
  if (!M.ready) {
    M.alu = new THREE.MeshStandardMaterial({ color: '#a7b0ba', metalness: 0.85, roughness: 0.32 });
    M.carbon = new THREE.MeshStandardMaterial({ color: '#1d1f22', metalness: 0.3, roughness: 0.45 });
    M.plastic = new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.7 });
    M.chrome = new THREE.MeshStandardMaterial({ color: '#e8ecef', metalness: 1, roughness: 0.15 });
    M.shock = new THREE.MeshStandardMaterial({ color: '#c8102e', metalness: 0.8, roughness: 0.25 }); // aluminio anodizado
    M.spring = new THREE.MeshStandardMaterial({ color: '#ffd400', metalness: 0.5, roughness: 0.35 });
    M.tire = new THREE.MeshStandardMaterial({ color: '#161616', roughness: 0.92, flatShading: true });
    M.rim = new THREE.MeshStandardMaterial({ color: '#f1f1f1', metalness: 0.2, roughness: 0.35 });
    M.lens = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.6 });
    M.arch = new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: 0.8 });
    M.disc = new THREE.MeshStandardMaterial({ color: '#8a8f96', metalness: 0.9, roughness: 0.35 });
    M.caliper = new THREE.MeshStandardMaterial({ color: '#d32f2f', metalness: 0.4, roughness: 0.4 });
    M.head = new THREE.MeshStandardMaterial({ color: '#fffbe6', emissive: '#fff2b0', emissiveIntensity: 1.3 });
    M.helmet = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25, metalness: 0.1 });
    M.wheel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.15, flatShading: true });
    M.glass = new THREE.MeshPhysicalMaterial({ color: '#0e1621', metalness: 0.2, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05 });
    M.ready = true;
  }
  const paint = new THREE.MeshPhysicalMaterial({
    map: bodyTexture(color, number, pattern), roughness: 0.28, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08,
  });
  addDirt(paint);
  return paint;
}

// Barro en la carrocería: manchas que crecen desde abajo según uDirt (0 limpio … 1 embarrado).
// uRoot pasa los vértices a coordenadas del coche para que las manchas no "naden" al moverse.
function addDirt(m) {
  const dirt = { value: 0 }, root = { value: new THREE.Matrix4() };
  m.userData.dirt = dirt; m.userData.root = root;
  m.customProgramCacheKey = () => 'paint-dirt';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDirt = dirt; sh.uniforms.uRoot = root;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uRoot; varying vec3 vDirtP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDirtP = (uRoot * modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uDirt; varying vec3 vDirtP;
float dHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dHash(i), dHash(i + vec3(1, 0, 0)), f.x), mix(dHash(i + vec3(0, 1, 0)), dHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(dHash(i + vec3(0, 0, 1)), dHash(i + vec3(1, 0, 1)), f.x), mix(dHash(i + vec3(0, 1, 1)), dHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float dM = 0.0;
if (uDirt > 0.002) {
  float n = dNoise(vDirtP * 6.0) * 0.55 + dNoise(vDirtP * 17.0) * 0.3 + dNoise(vDirtP * 45.0) * 0.15;
  float low = clamp(0.55 - vDirtP.y * 2.4, 0.0, 1.0);
  float th = 1.0 - uDirt * (0.6 + low * 0.9);
  dM = smoothstep(th, th + 0.06, n) * min(1.0, uDirt * 2.0);
  vec3 mud = mix(vec3(0.13, 0.085, 0.05), vec3(0.24, 0.17, 0.1), dNoise(vDirtP * 60.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, mud, dM);
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.8, dM);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= 1.0 - dM;');
  };
}

// Pintura con franjas y dorsal (proyección cenital)
function bodyTexture(color, number, pattern = 'stripes') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, 512, 256);
  if (pattern === 'stripes') {
    x.fillStyle = '#ffffff';
    x.fillRect(0, 96, 512, 16); x.fillRect(0, 144, 512, 16);
    x.fillStyle = '#111111';
    x.fillRect(0, 112, 512, 32);
  } else if (pattern === 'rally') {
    x.fillStyle = '#ffffff';
    x.beginPath(); x.moveTo(150, 0); x.lineTo(230, 0); x.lineTo(330, 256); x.lineTo(250, 256); x.fill();
    x.fillStyle = '#111';
    for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) x.fillRect(i * 32, 112 + j * 16, 32, 16);
  } else if (pattern === 'flames') {
    const grd = x.createLinearGradient(512, 0, 330, 0);
    grd.addColorStop(0, '#ffeb3b'); grd.addColorStop(0.5, '#ff6f00'); grd.addColorStop(1, '#ff6f0000');
    x.fillStyle = grd;
    for (let i = 0; i < 9; i++) {
      const y = i * 30 + 5;
      x.beginPath(); x.moveTo(512, y); x.quadraticCurveTo(420, y + 8, 330 + (i % 3) * 30, y + 15); x.quadraticCurveTo(420, y + 22, 512, y + 30); x.fill();
    }
  } else if (pattern === 'dots') {
    x.fillStyle = '#ffffff';
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(30 + i * 56 + (j % 2) * 28, 26 + j * 52, 13, 0, Math.PI * 2); x.fill(); }
  } else if (pattern === 'carbon') { // capó de carbono y franja lateral
    x.fillStyle = '#16181b'; x.fillRect(330, 0, 182, 256);
    x.fillStyle = '#2a2d31';
    for (let i = 330; i < 512; i += 8) for (let j = 0; j < 256; j += 8) if (((i + j) / 8) % 2 < 1) x.fillRect(i, j, 4, 4);
    x.fillStyle = '#ffffffcc'; x.fillRect(0, 10, 330, 6); x.fillRect(0, 240, 330, 6);
  } else if (pattern === 'livery') { // decoración de patrocinadores inventados
    const cols = ['#ffffff', '#111111', '#ff3d00'];
    x.fillStyle = cols[0]; x.beginPath(); x.moveTo(0, 0); x.lineTo(180, 0); x.lineTo(80, 256); x.lineTo(0, 256); x.fill();
    x.fillStyle = cols[2]; x.beginPath(); x.moveTo(180, 0); x.lineTo(215, 0); x.lineTo(115, 256); x.lineTo(80, 256); x.fill();
    x.save(); x.translate(250, 128); x.rotate(-Math.PI / 2);
    x.fillStyle = '#111'; x.font = 'bold italic 34px sans-serif'; x.textAlign = 'center'; x.fillText('SLIDE·K', 0, -40);
    x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.fillText('RB DRIFT', 0, 40); x.restore();
  } else if (pattern === 'yellow') { // dos franjas amarillas de punta a punta
    x.fillStyle = '#ffd400'; x.fillRect(0, 92, 512, 26); x.fillRect(0, 138, 512, 26);
  } else if (pattern === 'twotone') { // dos tonos: techo claro y capó oscuro
    x.fillStyle = '#f5f5f5'; x.fillRect(120, 30, 230, 196);
    x.fillStyle = '#111111'; x.fillRect(360, 0, 152, 256);
  } else if (pattern === 'pizza') {
    x.fillStyle = '#ffffff'; x.fillRect(0, 20, 512, 26); x.fillRect(0, 210, 512, 26);
    x.fillStyle = '#2e7d32'; x.fillRect(0, 46, 512, 10); x.fillRect(0, 200, 512, 10);
  }
  if (pattern === 'street') { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; } // COC-30: pintura lisa
  // dorsal en el capó (hacia +Z = derecha de la textura)
  x.fillStyle = '#ffffff';
  x.beginPath(); x.arc(400, 128, 34, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#111'; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.save(); x.translate(400, 128); x.rotate(-Math.PI / 2); x.fillText(number, 0, 2); x.restore();
  // detalles
  x.fillStyle = '#00000033';
  for (let i = 0; i < 4; i++) x.fillRect(40 + i * 18, 20, 8, 216);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const decalCache = new Map();
export function decalMat(number) {
  if (decalCache.has(number)) return decalCache.get(number);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(64, 54, 40, 0, Math.PI * 2); x.fill();
  x.lineWidth = 6; x.strokeStyle = '#111'; x.stroke();
  x.fillStyle = '#111'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(number, 64, 58);
  x.fillStyle = '#ffd400'; x.fillRect(14, 102, 100, 20);
  x.fillStyle = '#111'; x.font = 'bold 16px sans-serif'; x.fillText('RE-BACK', 64, 113);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
  decalCache.set(number, m);
  return m;
}

let pizzaM = null;
export function pizzaMat() {
  if (pizzaM) return pizzaM;
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = '#d32f2f'; x.fillRect(0, 0, 256, 96);
  x.fillStyle = '#fff'; x.font = 'italic bold 52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('PIZZA', 128, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  pizzaM = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.4 });
  return pizzaM;
}

const plateCache = new Map();
export function plateMat(n) {
  if (plateCache.has(n)) return plateCache.get(n);
  const c = document.createElement('canvas'); c.width = 256; c.height = 76;
  const x = c.getContext('2d');
  x.fillStyle = '#f5f5f5'; x.fillRect(0, 0, 256, 76);
  x.fillStyle = '#1e40af'; x.fillRect(0, 0, 34, 76);
  x.strokeStyle = '#222'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 72);
  x.fillStyle = '#111'; x.font = 'bold 46px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(`RB ${n}${n}${n} RC`, 145, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
  plateCache.set(n, m);
  return m;
}
