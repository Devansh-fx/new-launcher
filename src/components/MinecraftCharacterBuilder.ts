import * as THREE from 'three';
import { createSteelSwordTexture, generateMcSkinCanvas } from '../utils/mcSkinTexture';
import type { CharacterModelType } from '../types/steel';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  sword?: THREE.Mesh;
  cape?: THREE.Group;
  leftWing?: THREE.Group;
  rightWing?: THREE.Group;
  halo?: THREE.Group;
  companion?: THREE.Group;
  auraPoints?: THREE.Points;
  auraBase?: Float32Array;
  phaseOffset: number;
  nameplateOffsetY: number;
  setOuterLayers: (visible: boolean) => void;
  dispose: () => void;
}

/**
 * Remaps BoxGeometry UVs to an exact Minecraft Java 64x64 (or 64x32) skin box region.
 * Three.js BoxGeometry face order: +x (right/outer), -x (left/inner), +y (top), -y (bottom), +z (front), -z (back).
 */
function createMcUvBox(
  w: number,
  h: number,
  d: number,
  tx: number,
  ty: number,
  pixelSize: number,
  texW = 64,
  texH = 64
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w * pixelSize, h * pixelSize, d * pixelSize);
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;

  const setFace = (faceIdx: number, x: number, y: number, fw: number, fh: number) => {
    // Flip Y for canvas top-left origin
    const u0 = x / texW;
    const u1 = (x + fw) / texW;
    const v1 = 1 - y / texH;
    const v0 = 1 - (y + fh) / texH;
    const base = faceIdx * 4;
    uv.setXY(base + 0, u0, v1);
    uv.setXY(base + 1, u1, v1);
    uv.setXY(base + 2, u0, v0);
    uv.setXY(base + 3, u1, v0);
  };

  // Standard Mojang box unfolding layout:
  // Top:    (tx+d,     ty,   w, d)
  // Bottom: (tx+d+w,   ty,   w, d)
  // Right:  (tx,       ty+d, d, h) -> Three.js -X (character's right side facing viewer)
  // Front:  (tx+d,     ty+d, w, h) -> +Z
  // Left:   (tx+d+w,   ty+d, d, h) -> Three.js +X
  // Back:   (tx+d+w+d, ty+d, w, h) -> -Z
  setFace(0, tx + d + w, ty + d, d, h); // +X
  setFace(1, tx, ty + d, d, h); // -X
  setFace(2, tx + d, ty, w, d); // +Y
  setFace(3, tx + d + w, ty, w, d); // -Y
  setFace(4, tx + d, ty + d, w, h); // +Z (front)
  setFace(5, tx + d + w + d, ty + d, w, h); // -Z (back)

  uv.needsUpdate = true;
  return geo;
}

function makePixelTexture(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  w: number,
  h: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
}

function makeTexturedCape(primary: string, secondary: string, style: 'steel' | 'inferno' | 'obsidian'): THREE.CanvasTexture {
  return makePixelTexture((ctx, w, h) => {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical weave shading
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if ((x + y) % 3 === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.035)';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    // Metallic bevel border
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 0, w, 1);
    ctx.fillRect(0, h - 1, w, 1);
    ctx.fillRect(0, 0, 1, h);
    ctx.fillRect(w - 1, 0, 1, h);

    if (style === 'inferno') {
      // Layered flame silhouette rising from hem
      ctx.fillStyle = '#FF7924';
      ctx.fillRect(1, 12, 8, 3);
      ctx.fillRect(2, 10, 2, 2);
      ctx.fillRect(6, 9, 2, 3);
      ctx.fillRect(4, 11, 2, 1);
      ctx.fillStyle = '#FFC266';
      ctx.fillRect(2, 13, 6, 2);
      ctx.fillRect(4, 12, 2, 1);
    } else if (style === 'steel') {
      // Sharp geometric S emblem
      ctx.fillStyle = '#C7CDD6';
      ctx.fillRect(3, 3, 4, 1);
      ctx.fillRect(3, 4, 1, 2);
      ctx.fillRect(3, 6, 4, 1);
      ctx.fillStyle = secondary;
      ctx.fillRect(2, 7, 6, 1);
      ctx.fillStyle = '#828894';
      ctx.fillRect(3, 8, 4, 1);
      ctx.fillRect(6, 9, 1, 2);
      ctx.fillRect(3, 11, 4, 1);
    } else {
      // Obsidian diamond crest
      ctx.fillStyle = secondary;
      ctx.fillRect(4, 5, 2, 1);
      ctx.fillRect(3, 6, 4, 1);
      ctx.fillRect(2, 7, 6, 1);
      ctx.fillRect(3, 8, 4, 1);
      ctx.fillRect(4, 9, 2, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(4, 6, 1, 1);
    }
  }, 10, 16);
}

function makeWingTexture(primary: string, secondary: string): THREE.CanvasTexture {
  const tex = makePixelTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Keep all drawn pixels strictly inside [1..14, 1..14] to guarantee a clean 1px transparent border on every edge
    ctx.fillStyle = primary;
    ctx.fillRect(1, 3, 12, 2);
    ctx.fillRect(9, 4, 4, 2);
    ctx.fillRect(11, 5, 3, 2);
    // Tapered metallic feathers
    const feathers = [
      [1, 5, 3, 6],
      [4, 5, 3, 8],
      [7, 5, 3, 9],
      [10, 6, 2, 7],
      [12, 7, 2, 4],
    ];
    feathers.forEach(([fx, fy, fw, fh], i) => {
      ctx.fillStyle = i % 2 === 0 ? primary : '#22262E';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = secondary;
      ctx.fillRect(fx, fy + fh - 1, fw, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(fx, fy, 1, fh - 1);
    });
    // Sleek leading edge highlight
    ctx.fillStyle = secondary;
    ctx.fillRect(1, 2, 10, 1);
  }, 16, 16);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function buildMinecraftCharacter(options: {
  skinPresetId: string;
  skinType: CharacterModelType;
  equippedCosmeticIds: string[];
  colorOverrides?: Record<string, { primary: string; secondary: string }>;
  scale?: number;
  phaseOffset?: number;
  customSkinDataUrl?: string;
  showOuterLayers?: boolean;
}): CharacterRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const s = options.scale ?? 1;
  const u = 0.125 * s; // 1 Minecraft pixel
  const isSlim = options.skinType === 'slim';
  const armW = isSlim ? 3 : 4;

  // Generate real 64x64 Minecraft skin canvas texture
  const skinCanvas = generateMcSkinCanvas(options.skinPresetId, isSlim);
  const skinTex = track(new THREE.CanvasTexture(skinCanvas));
  skinTex.colorSpace = THREE.SRGBColorSpace;
  skinTex.magFilter = THREE.NearestFilter;
  skinTex.minFilter = THREE.NearestFilter;
  skinTex.generateMipmaps = false;

  const baseMat = track(
    new THREE.MeshStandardMaterial({
      map: skinTex,
      roughness: 0.82,
      metalness: 0.04,
      alphaTest: 0.5,
    })
  );

  const overlayMat = track(
    new THREE.MeshStandardMaterial({
      map: skinTex,
      roughness: 0.78,
      metalness: 0.06,
      transparent: true,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
    })
  );

  // Support uploaded custom 64x64 or 64x32 PNG Minecraft skin!
  if (options.customSkinDataUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0);
      if (img.height === 32) {
        // Mirror right leg/arm to left for legacy 64x32 skins
        ctx.drawImage(img, 0, 16, 16, 16, 16, 48, 16, 16);
        ctx.drawImage(img, 40, 16, 16, 16, 32, 48, 16, 16);
        // Clear flat opaque legacy hat fill (e.g., Notch's solid black hat layer)
        const hatData = ctx.getImageData(40, 8, 8, 8).data;
        let hasAlpha = false;
        let allSame = true;
        for (let i = 0; i < hatData.length; i += 4) {
          if (hatData[i + 3] < 250) {
            hasAlpha = true;
            break;
          }
          if (
            i > 0 &&
            (hatData[i] !== hatData[0] || hatData[i + 1] !== hatData[1] || hatData[i + 2] !== hatData[2])
          ) {
            allSame = false;
          }
        }
        if (!hasAlpha && allSame) {
          ctx.clearRect(32, 0, 32, 16);
        }
      }
      skinTex.image = c;
      skinTex.needsUpdate = true;
    };
    img.src = options.customSkinDataUrl;
  }

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Soft realistic contact shadow grounded under boots
  const shadowTex = track(
    makePixelTexture((ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(0,0,0,0.62)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }, 48, 48)
  );
  const shadowDisc = new THREE.Mesh(
    track(new THREE.CircleGeometry(7.2 * u, 28)),
    track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }))
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  root.add(shadowDisc);

  // 1. LEGS (pivot at hip Y = 12px)
  const rightLeg = new THREE.Group();
  rightLeg.position.set(-2 * u, 12 * u, 0);
  const rLegMesh = new THREE.Mesh(track(createMcUvBox(4, 12, 4, 0, 16, u)), baseMat);
  rLegMesh.position.y = -6 * u;
  rLegMesh.castShadow = true;
  const rPantsMesh = new THREE.Mesh(track(createMcUvBox(4, 12, 4, 0, 32, u * 1.045)), overlayMat);
  rPantsMesh.position.y = -6 * u;
  rightLeg.add(rLegMesh, rPantsMesh);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(2 * u, 12 * u, 0);
  const lLegMesh = new THREE.Mesh(track(createMcUvBox(4, 12, 4, 16, 48, u)), baseMat);
  lLegMesh.position.y = -6 * u;
  lLegMesh.castShadow = true;
  const lPantsMesh = new THREE.Mesh(track(createMcUvBox(4, 12, 4, 0, 48, u * 1.045)), overlayMat);
  lPantsMesh.position.y = -6 * u;
  leftLeg.add(lLegMesh, lPantsMesh);
  bodyPivot.add(leftLeg, rightLeg);

  // 2. TORSO (Y = 12..24px)
  const torsoMesh = new THREE.Mesh(track(createMcUvBox(8, 12, 4, 16, 16, u)), baseMat);
  torsoMesh.position.set(0, 18 * u, 0);
  torsoMesh.castShadow = true;
  const jacketMesh = new THREE.Mesh(track(createMcUvBox(8, 12, 4, 16, 32, u * 1.045)), overlayMat);
  jacketMesh.position.set(0, 18 * u, 0);
  bodyPivot.add(torsoMesh, jacketMesh);

  // 3. ARMS (pivot at shoulder Y = 22px)
  const armPivotX = (4 + armW / 2) * u;
  const rightArm = new THREE.Group();
  rightArm.position.set(-armPivotX, 22 * u, 0);
  const rArmMesh = new THREE.Mesh(track(createMcUvBox(armW, 12, 4, 40, 16, u)), baseMat);
  rArmMesh.position.y = -4 * u;
  rArmMesh.castShadow = true;
  const rSleeveMesh = new THREE.Mesh(track(createMcUvBox(armW, 12, 4, 40, 32, u * 1.05)), overlayMat);
  rSleeveMesh.position.y = -4 * u;
  rightArm.add(rArmMesh, rSleeveMesh);

  const leftArm = new THREE.Group();
  leftArm.position.set(armPivotX, 22 * u, 0);
  const lArmMesh = new THREE.Mesh(track(createMcUvBox(armW, 12, 4, 32, 48, u)), baseMat);
  lArmMesh.position.y = -4 * u;
  lArmMesh.castShadow = true;
  const lSleeveMesh = new THREE.Mesh(track(createMcUvBox(armW, 12, 4, 48, 48, u * 1.05)), overlayMat);
  lSleeveMesh.position.y = -4 * u;
  leftArm.add(lArmMesh, lSleeveMesh);
  bodyPivot.add(leftArm, rightArm);

  // Optional pixel sword for 'sword' stance
  const swordTex = track(new THREE.CanvasTexture(createSteelSwordTexture('#FF7818')));
  swordTex.colorSpace = THREE.SRGBColorSpace;
  swordTex.magFilter = THREE.NearestFilter;
  swordTex.minFilter = THREE.NearestFilter;
  const swordMat = track(
    new THREE.MeshBasicMaterial({ map: swordTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })
  );
  const sword = new THREE.Mesh(track(new THREE.PlaneGeometry(14.5 * u, 14.5 * u)), swordMat);
  sword.position.set(-1.1 * u, -8.5 * u, 6.2 * u);
  sword.rotation.set(0.08, Math.PI / 2 - 0.92, 0.42);
  sword.visible = false;
  rightArm.add(sword);

  // 4. HEAD (pivot at neck Y = 24px)
  const head = new THREE.Group();
  head.position.set(0, 24 * u, 0);
  const headMesh = new THREE.Mesh(track(createMcUvBox(8, 8, 8, 0, 0, u)), baseMat);
  headMesh.position.y = 4 * u;
  headMesh.castShadow = true;
  const hatMesh = new THREE.Mesh(track(createMcUvBox(8, 8, 8, 32, 0, u * 1.08)), overlayMat);
  hatMesh.position.y = 4 * u;
  head.add(headMesh, hatMesh);
  bodyPivot.add(head);

  const outerLayerMeshes = [hatMesh, jacketMesh, lSleeveMesh, rSleeveMesh, lPantsMesh, rPantsMesh];
  const initialOuter = options.showOuterLayers !== false;
  outerLayerMeshes.forEach((m) => {
    m.visible = initialOuter;
  });

  // COSMETICS (High-craft textured Minecraft-style geometry)
  const equipped = new Set(options.equippedCosmeticIds);
  const getColor = (id: string, defP: string, defS: string) => ({
    primary: options.colorOverrides?.[id]?.primary || defP,
    secondary: options.colorOverrides?.[id]?.secondary || defS,
  });

  // Cape
  let cape: THREE.Group | undefined;
  const capeId = ['animated-steel-cape', 'inferno-cape', 'founder-cape', 'void-cape', 'obsidian-cape'].find((id) =>
    equipped.has(id)
  );
  if (capeId) {
    const isInferno = capeId === 'inferno-cape';
    const isSteel = capeId === 'animated-steel-cape' || capeId === 'founder-cape';
    const col = getColor(
      capeId,
      isInferno ? '#1B110D' : '#111319',
      capeId === 'founder-cape' ? '#FFB45C' : '#FF7924'
    );
    const capeTex = track(makeTexturedCape(col.primary, col.secondary, isInferno ? 'inferno' : isSteel ? 'steel' : 'obsidian'));
    cape = new THREE.Group();
    cape.position.set(0, 23.6 * u, -2.25 * u);
    const capeMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.6 * u, 15.6 * u, 0.55 * u)),
      track(new THREE.MeshStandardMaterial({ map: capeTex, roughness: 0.52, metalness: 0.35 }))
    );
    capeMesh.position.set(0, -7.8 * u, -0.28 * u);
    capeMesh.castShadow = true;
    cape.add(capeMesh);
    cape.rotation.x = 0.14;
    bodyPivot.add(cape);
  }

  // Textured Articulated Wings
  let leftWing: THREE.Group | undefined;
  let rightWing: THREE.Group | undefined;
  const wingId = ['titanium-wings', 'inferno-wings', 'phantom-wings', 'dragon-wings'].find((id) => equipped.has(id));
  if (wingId) {
    const defaults: Record<string, [string, string]> = {
      'titanium-wings': ['#A6AFBC', '#FF7924'],
      'inferno-wings': ['#231915', '#FF7924'],
      'phantom-wings': ['#2B3348', '#60A5FA'],
      'dragon-wings': ['#181B22', '#C7CDD6'],
    };
    const col = getColor(wingId, defaults[wingId][0], defaults[wingId][1]);
    const wTex = track(makeWingTexture(col.primary, col.secondary));
    const wMat = track(
      new THREE.MeshStandardMaterial({
        map: wTex,
        transparent: true,
        alphaTest: 0.4,
        side: THREE.DoubleSide,
        roughness: 0.35,
        metalness: 0.65,
      })
    );
    const wGeo = track(new THREE.PlaneGeometry(15.5 * u, 14 * u));

    const buildWing = (side: 1 | -1) => {
      const g = new THREE.Group();
      g.position.set(side * 1.0 * u, 21.8 * u, -2.95 * u);
      const plane = new THREE.Mesh(wGeo, wMat);
      plane.position.set(side * 7.4 * u, 1.2 * u, 0);
      if (side === -1) plane.scale.x = -1;
      g.add(plane);
      return g;
    };
    leftWing = buildWing(-1);
    rightWing = buildWing(1);
    bodyPivot.add(leftWing, rightWing);
  }

  // Steel Crown
  if (equipped.has('steel-crown')) {
    const col = getColor('steel-crown', '#C7CDD6', '#FF7924');
    const cMat = track(new THREE.MeshStandardMaterial({ color: col.primary, roughness: 0.25, metalness: 0.88 }));
    const aMat = track(
      new THREE.MeshStandardMaterial({
        color: col.secondary,
        emissive: col.secondary,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      })
    );
    const crown = new THREE.Group();
    crown.position.y = 8.45 * u;
    crown.add(new THREE.Mesh(track(new THREE.BoxGeometry(8.9 * u, 1.0 * u, 8.9 * u)), cMat));
    [
      [-3.5, -3.5],
      [0, -3.8],
      [3.5, -3.5],
      [-3.5, 3.5],
      [0, 3.8],
      [3.5, 3.5],
    ].forEach(([px, pz], idx) => {
      const spike = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.1 * u, (idx === 4 || idx === 1 ? 2.1 : 1.5) * u, 1.1 * u)),
        idx === 4 ? aMat : cMat
      );
      spike.position.set(px * u, 1.1 * u, pz * u);
      crown.add(spike);
    });
    head.add(crown);
  }

  // Cyber Halo
  let halo: THREE.Group | undefined;
  if (equipped.has('cyber-halo')) {
    const col = getColor('cyber-halo', '#C7CDD6', '#FF7924');
    halo = new THREE.Group();
    halo.position.y = 11.4 * u;
    const rMat = track(
      new THREE.MeshStandardMaterial({
        color: col.secondary,
        emissive: col.secondary,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      })
    );
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(4.2 * u, 0.34 * u, 8, 28)), rMat);
    ring.rotation.x = Math.PI / 2;
    halo.add(ring);
    head.add(halo);
  }

  // Samurai / Phantom Mask
  if (equipped.has('samurai-mask') || equipped.has('phantom-mask')) {
    const id = equipped.has('samurai-mask') ? 'samurai-mask' : 'phantom-mask';
    const col = getColor(id, '#17191D', '#FF7924');
    const mMat = track(new THREE.MeshStandardMaterial({ color: col.primary, roughness: 0.38, metalness: 0.72 }));
    const aMat = track(
      new THREE.MeshStandardMaterial({ color: col.secondary, emissive: col.secondary, emissiveIntensity: 0.65 })
    );
    const mask = new THREE.Mesh(track(new THREE.BoxGeometry(8.8 * u, 2.8 * u, 0.9 * u)), mMat);
    mask.position.set(0, 1.9 * u, 4.35 * u);
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(6.8 * u, 0.45 * u, 1.0 * u)), aMat);
    trim.position.set(0, 2.5 * u, 4.4 * u);
    head.add(mask, trim);
  }

  // Shoulder Dragon / Floating Companion
  let companion: THREE.Group | undefined;
  if (equipped.has('shoulder-dragon') || equipped.has('steel-dragon') || equipped.has('floating-companion')) {
    const cid = equipped.has('shoulder-dragon') ? 'shoulder-dragon' : equipped.has('floating-companion') ? 'floating-companion' : 'steel-dragon';
    const col = getColor(cid, '#5C6470', '#FF7924');
    companion = new THREE.Group();
    companion.position.set(8.6 * u, 28 * u, 0.8 * u);
    const bMat = track(new THREE.MeshStandardMaterial({ color: col.primary, roughness: 0.32, metalness: 0.8 }));
    const eMat = track(
      new THREE.MeshStandardMaterial({ color: col.secondary, emissive: col.secondary, emissiveIntensity: 0.9 })
    );
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(2.4 * u, 1.8 * u, 3.8 * u)), bMat);
    const hd = new THREE.Mesh(track(new THREE.BoxGeometry(2.0 * u, 1.6 * u, 2.2 * u)), bMat);
    hd.position.set(0, 0.9 * u, 2.4 * u);
    const eye = new THREE.Mesh(track(new THREE.BoxGeometry(0.45 * u, 0.35 * u, 0.35 * u)), eMat);
    eye.position.set(-0.55 * u, 1.05 * u, 3.45 * u);
    const eyeR = eye.clone();
    eyeR.position.x = 0.55 * u;
    const wl = new THREE.Mesh(track(new THREE.BoxGeometry(3.4 * u, 0.25 * u, 1.8 * u)), eMat);
    wl.position.set(-2.5 * u, 0.8 * u, -0.2 * u);
    const wr = wl.clone();
    wr.position.x = 2.5 * u;
    companion.add(body, hd, eye, eyeR, wl, wr);
    root.add(companion);
  }

  // Animated Aura Particles
  let auraPoints: THREE.Points | undefined;
  let auraBase: Float32Array | undefined;
  if (equipped.has('animated-auras') || equipped.has('frost-aura')) {
    const col = getColor('animated-auras', '#FF9A52', '#C7CDD6');
    const count = 22;
    const pos = new Float32Array(count * 3);
    auraBase = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = (5.8 + (i % 4) * 1.1) * u;
      const y = ((i * 1.8) % 26) * u;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * r;
      auraBase[i * 3] = a;
      auraBase[i * 3 + 1] = r;
      auraBase[i * 3 + 2] = y;
    }
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = track(
      new THREE.PointsMaterial({
        color: col.primary,
        size: 0.9 * u,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    auraPoints = new THREE.Points(geo, mat);
    root.add(auraPoints);
  }

  const nameplateOffsetY =
    (equipped.has('cyber-halo') ? 14.5 : equipped.has('steel-crown') ? 13.0 : 10.6) * u;

  return {
    root,
    bodyPivot,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    sword,
    cape,
    leftWing,
    rightWing,
    halo,
    companion,
    auraPoints,
    auraBase,
    phaseOffset: options.phaseOffset ?? 0,
    nameplateOffsetY,
    setOuterLayers: (visible: boolean) => {
      outerLayerMeshes.forEach((m) => {
        m.visible = visible;
      });
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
