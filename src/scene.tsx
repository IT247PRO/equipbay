import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Machine, STATUS_META } from './data';

export type CameraPreset = 'overview' | 'gate' | 'service';

interface Props {
  machines: Machine[];
  selectedId: string | null;
  filter: string; // 'all' or status
  paused: boolean;
  preset: CameraPreset;
  presetNonce: number;
  onSelect: (id: string | null) => void;
}

const mat = (color: number, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.08 });
const DARK = 0x1f2937, GLASS = 0x164e63, TIRE = 0x111827;

function box(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(r: number, h: number, color: number, x = 0, y = 0, z = 0, axis: 'y' | 'z' | 'x' = 'y'): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), mat(color));
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  m.position.set(x, y, z); m.castShadow = true;
  return m;
}
function wheel(r: number, x: number, z: number): THREE.Mesh {
  return cyl(r, r * 0.7, TIRE, x, r, z, 'z');
}
function cab(w: number, h: number, d: number, x: number, y: number, color: number): THREE.Group {
  const g = new THREE.Group();
  g.add(box(w, h * 0.35, d, color, 0, -h * 0.32, 0));
  const glass = box(w * 0.92, h * 0.55, d * 0.92, GLASS, 0, h * 0.1, 0);
  (glass.material as THREE.MeshStandardMaterial).roughness = 0.15;
  g.add(glass);
  g.add(box(w * 1.04, h * 0.12, d * 1.04, color, 0, h * 0.45, 0));
  g.position.set(x, y, 0);
  return g;
}

function buildMachine(m: Machine): THREE.Group {
  const g = new THREE.Group();
  const c = m.color;
  switch (m.type) {
    case 'excavator': {
      g.add(box(3.4, 0.7, 0.8, DARK, 0, 0.35, 1.0), box(3.4, 0.7, 0.8, DARK, 0, 0.35, -1.0));
      g.add(box(2.6, 0.5, 2.2, c, -0.2, 0.95, 0));
      g.add(cab(1.5, 1.7, 1.5, -0.7, 2.0, c));
      g.add(box(1.2, 1.1, 1.9, c, -1.5, 1.75, 0)); // counterweight
      const boom = box(3.2, 0.45, 0.4, c, 1.9, 2.5, 0.35); boom.rotation.z = 0.55; g.add(boom);
      const arm = box(2.4, 0.35, 0.32, c, 3.6, 2.6, 0.35); arm.rotation.z = -0.9; g.add(arm);
      const bucket = box(0.9, 0.7, 1.1, DARK, 4.5, 0.8, 0.35); bucket.rotation.z = 0.5; g.add(bucket);
      break;
    }
    case 'skidsteer': {
      g.add(wheel(0.55, 1.1, 1.0), wheel(0.55, 1.1, -1.0), wheel(0.55, -1.1, 1.0), wheel(0.55, -1.1, -1.0));
      g.add(box(2.9, 1.0, 1.9, c, 0, 1.05, 0));
      g.add(cab(1.6, 1.6, 1.6, -0.3, 2.2, c));
      const armL = box(2.6, 0.3, 0.22, DARK, 0.5, 2.2, 1.05); armL.rotation.z = -0.25; g.add(armL);
      const armR = armL.clone(); armR.position.z = -1.05; g.add(armR);
      g.add(box(0.8, 0.7, 2.2, DARK, 2.1, 0.45, 0)); // bucket
      break;
    }
    case 'scissor': {
      g.add(box(2.6, 0.6, 1.5, c, 0, 0.65, 0));
      g.add(wheel(0.4, 1.0, 0.8), wheel(0.4, 1.0, -0.8), wheel(0.4, -1.0, 0.8), wheel(0.4, -1.0, -0.8));
      for (let i = 0; i < 3; i++) {
        const y = 1.35 + i * 0.85;
        const a = box(2.3, 0.16, 0.16, DARK, 0, y, 0.6); a.rotation.z = i % 2 ? -0.42 : 0.42; g.add(a);
        const b = box(2.3, 0.16, 0.16, DARK, 0, y, -0.6); b.rotation.z = i % 2 ? 0.42 : -0.42; g.add(b);
      }
      g.add(box(2.7, 0.18, 1.5, c, 0, 3.95, 0));
      g.add(box(2.7, 0.08, 0.08, DARK, 0, 4.85, 0.72), box(2.7, 0.08, 0.08, DARK, 0, 4.85, -0.72));
      g.add(box(0.08, 0.85, 0.08, DARK, 1.3, 4.45, 0.72), box(0.08, 0.85, 0.08, DARK, -1.3, 4.45, 0.72),
            box(0.08, 0.85, 0.08, DARK, 1.3, 4.45, -0.72), box(0.08, 0.85, 0.08, DARK, -1.3, 4.45, -0.72));
      break;
    }
    case 'boom': {
      g.add(box(3.2, 0.8, 2.0, c, 0, 0.9, 0));
      g.add(wheel(0.6, 1.3, 1.05), wheel(0.6, 1.3, -1.05), wheel(0.6, -1.3, 1.05), wheel(0.6, -1.3, -1.05));
      g.add(cyl(0.8, 0.8, DARK, -0.6, 1.7, 0));
      const boom = box(6.4, 0.42, 0.42, c, 1.6, 4.1, 0); boom.rotation.z = 0.62; g.add(boom);
      g.add(box(1.3, 0.9, 1.0, DARK, 4.15, 6.15, 0)); // basket
      break;
    }
    case 'telehandler': {
      g.add(wheel(0.7, 1.5, 1.1), wheel(0.7, 1.5, -1.1), wheel(0.7, -1.5, 1.1), wheel(0.7, -1.5, -1.1));
      g.add(box(4.2, 1.1, 2.1, c, 0, 1.25, 0));
      g.add(cab(1.7, 1.8, 1.7, -0.8, 2.6, c));
      const boom = box(5.2, 0.5, 0.55, DARK, 1.4, 3.1, -0.4); boom.rotation.z = 0.28; g.add(boom);
      g.add(box(0.15, 1.0, 1.8, DARK, 4.2, 2.2, -0.4)); // fork carriage
      g.add(box(1.4, 0.1, 0.18, DARK, 4.9, 1.75, 0.25), box(1.4, 0.1, 0.18, DARK, 4.9, 1.75, -1.05));
      break;
    }
    case 'trailer': {
      g.add(box(4.6, 1.15, 2.2, c, 0, 1.25, 0));
      g.add(box(4.8, 0.18, 2.35, DARK, 0, 1.9, 0));
      g.add(wheel(0.5, -0.9, 1.15), wheel(0.5, -0.9, -1.15), wheel(0.5, 0.35, 1.15), wheel(0.5, 0.35, -1.15));
      const tongue = box(1.8, 0.16, 0.16, DARK, 3.1, 0.55, 0); tongue.rotation.z = -0.12; g.add(tongue);
      break;
    }
    case 'generator': {
      g.add(box(3.4, 1.7, 1.7, c, 0, 1.25, 0));
      g.add(box(3.5, 0.16, 1.8, DARK, 0, 2.18, 0));
      for (let i = 0; i < 4; i++) g.add(box(0.5, 0.9, 0.06, DARK, -1.2 + i * 0.8, 1.25, 0.88));
      g.add(wheel(0.42, -1.1, 0.95), wheel(0.42, -1.1, -0.95), wheel(0.42, 1.1, 0.95), wheel(0.42, 1.1, -0.95));
      break;
    }
    case 'compressor': {
      g.add(box(3.0, 1.5, 1.6, c, 0, 1.15, 0));
      g.add(box(3.1, 0.14, 1.7, 0xe8632b, 0, 1.97, 0));
      g.add(cyl(0.16, 0.7, DARK, -1.1, 2.3, 0.4));
      g.add(wheel(0.42, -0.9, 0.9), wheel(0.42, -0.9, -0.9), wheel(0.42, 0.9, 0.9), wheel(0.42, 0.9, -0.9));
      const tongue = box(1.5, 0.14, 0.14, DARK, 2.2, 0.5, 0); tongue.rotation.z = -0.15; g.add(tongue);
      break;
    }
  }
  g.traverse((o) => { o.userData.machineId = m.id; });
  return g;
}

function buildTruck(): THREE.Group {
  const g = new THREE.Group();
  g.add(box(2.2, 1.9, 2.3, 0xf8fafc, 3.4, 1.55, 0)); // cab
  const glass = box(0.9, 0.85, 2.1, GLASS, 4.15, 1.95, 0); g.add(glass);
  g.add(box(7.6, 0.28, 2.5, DARK, -1.2, 1.05, 0)); // flatbed
  g.add(box(3.4, 1.5, 2.1, 0xe8632b, -2.6, 1.95, 0)); // load: mini excavator body block
  g.add(box(2.6, 0.6, 0.7, DARK, -2.6, 1.35, 0.85), box(2.6, 0.6, 0.7, DARK, -2.6, 1.35, -0.85));
  const boom = box(2.6, 0.35, 0.35, 0xe8632b, -0.7, 2.6, 0.3); boom.rotation.z = 0.5; g.add(boom);
  [[3.6, 1.15], [3.6, -1.15], [-3.4, 1.15], [-3.4, -1.15], [-1.9, 1.15], [-1.9, -1.15]].forEach(([x, z]) => g.add(wheel(0.55, x, z)));
  return g;
}

function buildForklift(): THREE.Group {
  const g = new THREE.Group();
  g.add(box(2.2, 1.0, 1.3, 0xf2b705, 0, 0.85, 0));
  g.add(wheel(0.42, 0.8, 0.7), wheel(0.42, 0.8, -0.7), wheel(0.34, -0.85, 0.65), wheel(0.34, -0.85, -0.65));
  g.add(box(0.1, 2.6, 0.12, DARK, 1.25, 1.7, 0.55), box(0.1, 2.6, 0.12, DARK, 1.25, 1.7, -0.55));
  g.add(box(1.1, 0.08, 0.16, DARK, 1.85, 0.35, 0.4), box(1.1, 0.08, 0.16, DARK, 1.85, 0.35, -0.4));
  g.add(box(1.1, 0.9, 1.1, 0xb45309, 1.9, 0.9, 0)); // pallet crate
  g.add(box(1.5, 0.1, 1.25, DARK, -0.15, 2.45, 0));
  return g;
}

function textSprite(text: string, bg: string): THREE.Sprite {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 72;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(28, 8, 200, 52, 14); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 34px "DM Sans", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 128, 36);
  const tex = new THREE.CanvasTexture(canvas);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(4.4, 1.24, 1);
  return sp;
}

export default function YardView({ machines, selectedId, filter, paused, preset, presetNonce, onSelect }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ machines, selectedId, filter, paused });
  stateRef.current = { machines, selectedId, filter, paused };
  const apiRef = useRef<{ setPreset: (p: CameraPreset) => void } | null>(null);

  useEffect(() => { apiRef.current?.setPreset(preset); }, [preset, presetNonce]);

  useEffect(() => {
    const mount = mountRef.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcfe4e6);
    scene.fog = new THREE.Fog(0xcfe4e6, 120, 240);

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 400);
    const camTarget = new THREE.Vector3(0, 0, 0);
    let theta = 0.62, phi = 0.88, radius = 64;
    let thetaGoal = theta, phiGoal = phi, radiusGoal = radius;
    const targetGoal = camTarget.clone();
    const applyCam = () => {
      camera.position.set(
        camTarget.x + radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi),
        camTarget.z + radius * Math.sin(phi) * Math.cos(theta),
      );
      camera.lookAt(camTarget);
    };
    apiRef.current = {
      setPreset: (p) => {
        if (p === 'overview') { thetaGoal = 0.62; phiGoal = 0.88; radiusGoal = 64; targetGoal.set(0, 0, 0); }
        if (p === 'gate') { thetaGoal = 1.35; phiGoal = 1.05; radiusGoal = 46; targetGoal.set(22, 0, 0); }
        if (p === 'service') { thetaGoal = -0.5; phiGoal = 1.0; radiusGoal = 44; targetGoal.set(-28, 0, 0); }
      },
    };

    scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x8a9a7b, 0.95));
    const sun = new THREE.DirectionalLight(0xffffff, 2.1);
    sun.position.set(45, 65, 30); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -60; sun.shadow.camera.right = 60;
    sun.shadow.camera.top = 50; sun.shadow.camera.bottom = -50;
    scene.add(sun);

    // Ground: grass, gravel yard, asphalt road loop
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), mat(0x7fae6d, 1));
    grass.rotation.x = -Math.PI / 2; grass.position.y = -0.05; grass.receiveShadow = true; scene.add(grass);
    const yard = box(78, 0.12, 46, 0xb8b2a4, 0, 0.0, 0); yard.material = mat(0xb8b2a4, 1); scene.add(yard);
    const roadMat = mat(0x3f4750, 0.95);
    const roadH1 = new THREE.Mesh(new THREE.BoxGeometry(72, 0.06, 6), roadMat); roadH1.position.set(0, 0.09, -6.5); roadH1.receiveShadow = true; scene.add(roadH1);
    const roadH2 = roadH1.clone(); roadH2.position.z = 6.5; scene.add(roadH2);
    const roadV1 = new THREE.Mesh(new THREE.BoxGeometry(6, 0.06, 19), roadMat); roadV1.position.set(-33, 0.09, 0); roadV1.receiveShadow = true; scene.add(roadV1);
    const roadV2 = roadV1.clone(); roadV2.position.x = 33; scene.add(roadV2);
    // road dashes
    for (let x = -30; x <= 30; x += 6) {
      scene.add(box(2.4, 0.03, 0.28, 0xfacc15, x, 0.14, -6.5), box(2.4, 0.03, 0.28, 0xfacc15, x, 0.14, 6.5));
    }
    // parking spot stripes
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
    stateRef.current.machines.forEach((m) => {
      if (m.status === 'service' || m.status === 'delivery') return;
      const s = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 5.6), stripeMat);
      s.rotation.x = -Math.PI / 2; s.position.set(m.x, 0.08, m.z); scene.add(s);
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 5.2), mat(0xb8b2a4, 1));
      inner.rotation.x = -Math.PI / 2; inner.position.set(m.x, 0.085, m.z); inner.receiveShadow = true; scene.add(inner);
    });

    // Office building (north-east corner) + sign
    const office = new THREE.Group();
    office.add(box(16, 5, 9, 0xf1f5f4, 0, 2.5, 0));
    office.add(box(17, 0.5, 10, 0x005e5d, 0, 5.2, 0));
    for (let i = 0; i < 4; i++) office.add(box(2.4, 2.2, 0.15, GLASS, -5.4 + i * 3.6, 2.6, 4.55));
    office.add(box(7, 1.5, 0.3, 0xe8632b, 0, 4.1, 4.6));
    office.position.set(22, 0, -18.5);
    scene.add(office);
    const sign = textSprite('EQUIPBAY', '#005E5D'); sign.position.set(22, 7.6, -18.5); sign.scale.set(9, 2.5, 1); scene.add(sign);

    // Service canopy (west)
    const canopy = new THREE.Group();
    canopy.add(box(10, 0.35, 17, 0x005e5d, 0, 6.2, 0));
    [[-4.4, -7.8], [4.4, -7.8], [-4.4, 7.8], [4.4, 7.8]].forEach(([x, z]) => canopy.add(cyl(0.18, 6.2, DARK, x, 3.1, z)));
    canopy.position.set(-31, 0, -1.5);
    scene.add(canopy);
    const svcSign = textSprite('SERVICE', '#DC2626'); svcSign.position.set(-31, 7.8, -1.5); scene.add(svcSign);

    // Gate posts east
    scene.add(box(0.5, 4.4, 0.5, 0x005e5d, 37.5, 2.2, -5), box(0.5, 4.4, 0.5, 0x005e5d, 37.5, 2.2, 5));
    const gateSign = textSprite('GATE', '#E8632B'); gateSign.position.set(37.5, 5.6, 0); scene.add(gateSign);

    // Fence perimeter (posts + top rail), gap at east gate
    const fenceMat = mat(0x6b7280, 0.6);
    const post = (x: number, z: number) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 8), fenceMat); p.position.set(x, 1.2, z); scene.add(p); };
    for (let x = -39; x <= 39; x += 3.9) { post(x, -23); post(x, 23); }
    for (let z = -23; z <= 23; z += 3.83) { post(-39, z); if (Math.abs(z) > 5.5) post(39, z); }
    const rail = (w: number, d: number, x: number, z: number) => { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), fenceMat); r.position.set(x, 2.35, z); scene.add(r); };
    rail(78, 0.07, 0, -23); rail(78, 0.07, 0, 23); rail(0.07, 46, -39, 0);
    rail(0.07, 17.5, 39, -14.25); rail(0.07, 17.5, 39, 14.25);

    // Light poles + a few trees
    [[-36, -20], [0, -20], [36, 20], [0, 20], [-36, 20]].forEach(([x, z]) => {
      scene.add(cyl(0.14, 9, DARK, x, 4.5, z));
      scene.add(box(1.6, 0.22, 0.5, 0xfde68a, x, 9.05, z));
    });
    [[-48, -30], [48, -28], [-50, 26], [52, 30], [10, -34], [-14, 34]].forEach(([x, z]) => {
      scene.add(cyl(0.3, 2.6, 0x7c4a21, x, 1.3, z));
      const crown = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 12), mat(0x4d8f3f, 1));
      crown.position.set(x, 4.6, z); crown.castShadow = true; scene.add(crown);
    });

    // Machine groups + status rings + labels + ghost outlines
    const machineGroups = new Map<string, THREE.Group>();
    const rings = new Map<string, THREE.Mesh>();
    const labels = new Map<string, THREE.Sprite>();
    const ghosts = new Map<string, THREE.LineSegments>();
    stateRef.current.machines.forEach((m) => {
      const g = buildMachine(m);
      g.position.set(m.x, 0.06, m.z); g.rotation.y = m.rotY;
      scene.add(g); machineGroups.set(m.id, g);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(3.1, 3.45, 40),
        new THREE.MeshBasicMaterial({ color: STATUS_META[m.status].ring, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2; ring.position.set(m.x, 0.12, m.z);
      scene.add(ring); rings.set(m.id, ring);
      const label = textSprite(m.id, STATUS_META[m.status].hex);
      label.position.set(m.x, 5.6, m.z);
      scene.add(label); labels.set(m.id, label);
      const ghost = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(5.4, 2.6, 3.2)),
        new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.65 }),
      );
      ghost.position.set(m.x, 1.35, m.z); ghost.rotation.y = m.rotY;
      scene.add(ghost); ghosts.set(m.id, ghost);
    });

    const truck = buildTruck(); scene.add(truck);
    const forklift = buildForklift(); scene.add(forklift);

    // Picking + orbit controls (custom, no extra deps)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false, moved = 0, lastX = 0, lastY = 0;
    const el = renderer.domElement;
    el.style.touchAction = 'none'; el.style.cursor = 'grab';
    const onDown = (e: PointerEvent) => { dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; el.setPointerCapture(e.pointerId); };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      moved += Math.abs(dx) + Math.abs(dy); lastX = e.clientX; lastY = e.clientY;
      thetaGoal -= dx * 0.005;
      phiGoal = THREE.MathUtils.clamp(phiGoal - dy * 0.004, 0.35, 1.35);
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      if (moved > 6) return;
      const rect = el.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const visible = [...machineGroups.values()].filter((g) => g.visible);
      const hits = raycaster.intersectObjects(visible, true);
      onSelect(hits.length ? (hits[0].object.userData.machineId as string) : null);
    };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); radiusGoal = THREE.MathUtils.clamp(radiusGoal + e.deltaY * 0.05, 28, 130); };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });

    const resize = () => {
      const w = mount.clientWidth || 800, h = mount.clientHeight || 500;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(mount);

    // Truck loop path (rounded rectangle on the road)
    const truckPos = (t: number) => {
      const per = 2 * (66 + 13); // straight lengths approx
      let d = (t * 7) % per;
      const seg = (len: number) => { const r = Math.min(d, len); d -= r; return r; };
      if (d < 66) return { x: -33 + seg(66), z: -6.5, rot: 0 };
      d -= 66; if (d < 13) return { x: 33, z: -6.5 + seg(13), rot: -Math.PI / 2 };
      d -= 13; if (d < 66) return { x: 33 - seg(66), z: 6.5, rot: Math.PI };
      d -= 66; return { x: -33, z: 6.5 - seg(13), rot: Math.PI / 2 };
    };

    let raf = 0; const clock = new THREE.Clock(); let simT = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const st = stateRef.current;
      if (!st.paused) simT += dt;
      const t = simT;

      // camera easing
      theta += (thetaGoal - theta) * 0.07; phi += (phiGoal - phi) * 0.07; radius += (radiusGoal - radius) * 0.07;
      camTarget.lerp(targetGoal, 0.07);
      applyCam();

      // truck + forklift
      const tp = truckPos(t);
      truck.position.set(tp.x, 0.12 + Math.sin(t * 9) * 0.015, tp.z);
      truck.rotation.y = -tp.rot;
      const ft = (t * 0.14) % 1;
      const fx = -20 + Math.sin(ft * Math.PI * 2) * 16;
      forklift.position.set(fx, 0.12, 6.5 + Math.cos(ft * Math.PI * 2) * 1.6);
      forklift.rotation.y = Math.cos(ft * Math.PI * 2) > 0 ? 0 : Math.PI;

      // machine visibility / rings / idle bob / selection pulse
      st.machines.forEach((m, i) => {
        const g = machineGroups.get(m.id)!;
        const ring = rings.get(m.id)!;
        const label = labels.get(m.id)!;
        const ghost = ghosts.get(m.id)!;
        const rented = m.status === 'rented';
        const dimmed = st.filter !== 'all' && st.filter !== m.status;
        g.visible = !rented;
        ghost.visible = rented;
        const opacity = dimmed ? 0.18 : 0.9;
        (ring.material as THREE.MeshBasicMaterial).opacity = opacity;
        (ring.material as THREE.MeshBasicMaterial).color.setHex(STATUS_META[m.status].ring);
        (label.material as THREE.SpriteMaterial).opacity = dimmed ? 0.25 : 1;
        g.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (mesh.isMesh) {
            const mm = mesh.material as THREE.MeshStandardMaterial;
            mm.transparent = dimmed; mm.opacity = dimmed ? 0.35 : 1;
          }
        });
        if (!rented) g.position.y = 0.06 + Math.sin(t * 1.6 + i * 1.3) * 0.02;
        const sel = st.selectedId === m.id;
        const s = sel ? 1 + Math.sin(t * 5) * 0.09 : 1;
        ring.scale.set(s, s, 1);
        label.position.y = 5.6 + Math.sin(t * 1.8 + i) * 0.12;
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('wheel', onWheel);
      renderer.dispose();
      mount.removeChild(el);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={mountRef} className="absolute inset-0" />;
}
