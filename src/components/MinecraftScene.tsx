import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildMinecraftCharacter, type CharacterRig } from './MinecraftCharacterBuilder';
import type { CharacterAnimation, CharacterModelType, SceneEnvironment } from '../types/steel';

export interface SceneCharacterSpec {
  id: string;
  username: string;
  skinPresetId: string;
  skinType: CharacterModelType;
  equippedCosmeticIds: string[];
  customSkinDataUrl?: string;
}

interface MinecraftSceneProps {
  environment: SceneEnvironment;
  customPanoramaUrl?: string;
  timeOfDay: number;
  ambientParticles: boolean;
  lowPerformanceMode: boolean;
  animationsEnabled: boolean;
  animationMode: CharacterAnimation;
  showFriends: boolean;
  primaryCharacter: SceneCharacterSpec;
  friends?: SceneCharacterSpec[];
  colorOverrides?: Record<string, { primary: string; secondary: string }>;
  singleMode?: boolean;
  showOuterLayers?: boolean;
  showNameplate?: boolean;
  paused?: boolean;
  launcherFpsLimit?: 30 | 60 | 0;
  staticEnvironment?: boolean;
  cameraViewRequest?: { view: 'front' | 'back' | 'reset'; nonce: number };
  captureHandleRef?: { current: (() => string | null) | null };
  className?: string;
}

export const ENVIRONMENT_META: Record<
  SceneEnvironment,
  {
    label: string;
    backdropUrl?: string;
    gradient: string;
    keyColor: string;
    rimColor: string;
    hemiTop: string;
    hemiBot: string;
    particleColor: string;
    particleMode: 'embers' | 'petals' | 'snow' | 'void' | 'none';
  }
> = {
  'steel-fortress': {
    label: 'Steel Fortress',
    backdropUrl: '/src/assets/images/env_steel_fortress_1798023982799.jpg',
    gradient: 'linear-gradient(180deg, #161923 0%, #0A0B0F 100%)',
    keyColor: '#FFD6A5',
    rimColor: '#FF7924',
    hemiTop: '#B0BAC8',
    hemiBot: '#1A1C22',
    particleColor: '#FF9F5A',
    particleMode: 'embers',
  },
  'cherry-grove': {
    label: 'Cherry Grove',
    backdropUrl: '/src/assets/images/env_cherry_grove_1798023982956.jpg',
    gradient: 'linear-gradient(180deg, #5F4C60 0%, #241F28 100%)',
    keyColor: '#FFE8D1',
    rimColor: '#F9A8D4',
    hemiTop: '#FDE6EF',
    hemiBot: '#463A32',
    particleColor: '#FBCFE8',
    particleMode: 'petals',
  },
  'ocean-sunset': {
    label: 'Ocean Sunset',
    backdropUrl: '/src/assets/images/env_ocean_sunset_1798023983416.jpg',
    gradient: 'linear-gradient(180deg, #3A2A2D 0%, #0F141E 100%)',
    keyColor: '#FFBE76',
    rimColor: '#FF7924',
    hemiTop: '#FED7AA',
    hemiBot: '#1E293B',
    particleColor: '#FDBA74',
    particleMode: 'embers',
  },
  'medieval-village': {
    label: 'Medieval Village',
    gradient: 'radial-gradient(ellipse at 50% 25%, #2B394D 0%, #10141C 62%, #08090B 100%)',
    keyColor: '#FFE4C4',
    rimColor: '#FF9B45',
    hemiTop: '#CBD5E1',
    hemiBot: '#292D36',
    particleColor: '#FCD34D',
    particleMode: 'embers',
  },
  'overworld-forest': {
    label: 'Overworld Forest',
    gradient: 'radial-gradient(ellipse at 50% 22%, #294A38 0%, #101E17 58%, #070B09 100%)',
    keyColor: '#FFF3D1',
    rimColor: '#36D399',
    hemiTop: '#BBF7D0',
    hemiBot: '#1B2A1E',
    particleColor: '#A7F3D0',
    particleMode: 'petals',
  },
  'desert-temple': {
    label: 'Desert Temple',
    gradient: 'radial-gradient(ellipse at 50% 26%, #6B4E2E 0%, #261C12 60%, #0C0906 100%)',
    keyColor: '#FFE0A3',
    rimColor: '#FF7818',
    hemiTop: '#FDE68A',
    hemiBot: '#3A2818',
    particleColor: '#FCD34D',
    particleMode: 'embers',
  },
  'the-end': {
    label: 'The End',
    gradient: 'radial-gradient(ellipse at 50% 35%, #25193B 0%, #0F0B19 58%, #07050A 100%)',
    keyColor: '#E9D5FF',
    rimColor: '#A855F7',
    hemiTop: '#D8B4FE',
    hemiBot: '#1C1628',
    particleColor: '#E9D5FF',
    particleMode: 'void',
  },
  'nether-fortress': {
    label: 'Nether Fortress',
    gradient: 'radial-gradient(ellipse at 50% 45%, #4F1A14 0%, #200B0A 62%, #0B0606 100%)',
    keyColor: '#FDBA74',
    rimColor: '#FF5E1A',
    hemiTop: '#FCA5A5',
    hemiBot: '#2B0D0B',
    particleColor: '#FF7924',
    particleMode: 'embers',
  },
  'snowy-mountains': {
    label: 'Snowy Mountains',
    gradient: 'radial-gradient(ellipse at 50% 20%, #3E5A78 0%, #182536 60%, #0B1018 100%)',
    keyColor: '#E0F2FE',
    rimColor: '#7DD3FC',
    hemiTop: '#F0F9FF',
    hemiBot: '#334155',
    particleColor: '#F8FAFC',
    particleMode: 'snow',
  },
  'dark-forest': {
    label: 'Dark Forest',
    gradient: 'radial-gradient(ellipse at 50% 25%, #1E2F26 0%, #0E1512 60%, #070908 100%)',
    keyColor: '#D9F99D',
    rimColor: '#4ADE80',
    hemiTop: '#BBF7D0',
    hemiBot: '#141E18',
    particleColor: '#BEF264',
    particleMode: 'void',
  },
  'ancient-city': {
    label: 'Ancient City',
    gradient: 'radial-gradient(ellipse at 50% 40%, #122B33 0%, #0A141A 60%, #06090C 100%)',
    keyColor: '#99F6E4',
    rimColor: '#2DD4BF',
    hemiTop: '#5EEAD4',
    hemiBot: '#0F172A',
    particleColor: '#5EEAD4',
    particleMode: 'void',
  },
};

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function MinecraftScene({
  environment,
  customPanoramaUrl,
  timeOfDay,
  ambientParticles,
  lowPerformanceMode,
  animationsEnabled,
  animationMode,
  showFriends,
  primaryCharacter,
  friends = [],
  colorOverrides,
  singleMode = false,
  showOuterLayers = true,
  showNameplate = false,
  paused = false,
  launcherFpsLimit = 0,
  staticEnvironment = false,
  cameraViewRequest,
  captureHandleRef,
  className = '',
}: MinecraftSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const nameplateRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);

  const meta = ENVIRONMENT_META[environment] || ENVIRONMENT_META['steel-fortress'];
  const activeBackdrop = customPanoramaUrl || meta.backdropUrl;

  const propsRef = useRef({
    environment,
    timeOfDay,
    ambientParticles,
    animationsEnabled,
    animationMode,
    showFriends,
    primaryCharacter,
    friends,
    colorOverrides,
    singleMode,
    showOuterLayers,
    paused,
    launcherFpsLimit,
    staticEnvironment,
  });
  propsRef.current = {
    environment,
    timeOfDay,
    ambientParticles,
    animationsEnabled,
    animationMode,
    showFriends,
    primaryCharacter,
    friends,
    colorOverrides,
    singleMode,
    showOuterLayers,
    paused,
    launcherFpsLimit,
    staticEnvironment,
  };

  const rebuildCharsRef = useRef<(() => void) | null>(null);
  const updateLightingRef = useRef<(() => void) | null>(null);
  const toggleOuterLayersRef = useRef<((v: boolean) => void) | null>(null);
  const cameraPresetRef = useRef<((view: 'front' | 'back' | 'reset') => void) | null>(null);

  const charKey = JSON.stringify({
    p: primaryCharacter,
    f: showFriends && !singleMode ? friends.slice(0, 2) : [],
    c: colorOverrides,
    s: singleMode,
  });

  useEffect(() => {
    rebuildCharsRef.current?.();
  }, [charKey]);

  useEffect(() => {
    toggleOuterLayersRef.current?.(showOuterLayers);
  }, [showOuterLayers]);

  useEffect(() => {
    if (cameraViewRequest) {
      cameraPresetRef.current?.(cameraViewRequest.view);
    }
  }, [cameraViewRequest?.nonce]);

  useEffect(() => {
    updateLightingRef.current?.();
  }, [environment, timeOfDay]);

  useEffect(() => {
    if (lowPerformanceMode) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);
    const baseZ = (isSingle: boolean, aspect: number) =>
      (isSingle ? 12.2 : 12.8) + Math.max(0, (1.15 - aspect) * 6.5);
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    camera.position.set(0, singleMode ? 2.85 : 2.82, baseZ(singleMode, width / height));

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true, // Transparent canvas composites seamlessly over cinematic shader backdrop!
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'minecraft-3d-canvas');

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight('#CBD5E1', '#181C24', 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFE4C4', 2.25);
    keyLight.position.set(5, 9, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#FF7924', 1.15);
    rimLight.position.set(-6, 5, -6);
    scene.add(rimLight);

    const charsGroup = new THREE.Group();
    scene.add(charsGroup);

    let activeRigs: CharacterRig[] = [];

    const updateLighting = () => {
      const { environment: env, timeOfDay: tod } = propsRef.current;
      const m = ENVIRONMENT_META[env] || ENVIRONMENT_META['steel-fortress'];
      const dayFactor = Math.max(0.25, Math.sin(((tod - 5) / 14) * Math.PI));
      hemiLight.color.set(m.hemiTop);
      hemiLight.groundColor.set(m.hemiBot);
      hemiLight.intensity = 0.62 + dayFactor * 0.45;
      keyLight.color.set(m.keyColor);
      keyLight.intensity = 1.1 + dayFactor * 0.95;
      rimLight.color.set(m.rimColor);
      rimLight.intensity = 0.95 + (1 - dayFactor) * 0.65;
    };

    const buildCharacters = () => {
      activeRigs.forEach((r) => r.dispose());
      activeRigs = [];
      while (charsGroup.children.length > 0) charsGroup.remove(charsGroup.children[0]);

      const { primaryCharacter: primary, friends: frList, showFriends: showFr, colorOverrides: ov, singleMode: isSingle } =
        propsRef.current;

      const mainRig = buildMinecraftCharacter({
        skinPresetId: primary.skinPresetId,
        skinType: primary.skinType,
        equippedCosmeticIds: primary.equippedCosmeticIds,
        colorOverrides: ov,
        customSkinDataUrl: primary.customSkinDataUrl,
        showOuterLayers: propsRef.current.showOuterLayers,
        scale: isSingle ? 1.05 : 0.98,
        phaseOffset: 0,
      });
      mainRig.root.position.set(0, -0.25, 0.25);
      charsGroup.add(mainRig.root);
      activeRigs.push(mainRig);

      if (showFr && !isSingle && frList.length > 0) {
        const slots = [
          { x: -2.45, z: -0.95, ry: 0.28, scale: 0.9 },
          { x: 2.45, z: -0.95, ry: -0.28, scale: 0.9 },
        ];
        frList.slice(0, 2).forEach((fr, idx) => {
          const rig = buildMinecraftCharacter({
            skinPresetId: fr.skinPresetId,
            skinType: fr.skinType,
            equippedCosmeticIds: fr.equippedCosmeticIds,
            showOuterLayers: propsRef.current.showOuterLayers,
            scale: slots[idx].scale,
            phaseOffset: (idx + 1) * 1.7,
          });
          rig.root.position.set(slots[idx].x, -0.1, slots[idx].z);
          rig.root.rotation.y = slots[idx].ry;
          charsGroup.add(rig.root);
          activeRigs.push(rig);
        });
      }
    };

    rebuildCharsRef.current = buildCharacters;
    updateLightingRef.current = updateLighting;
    toggleOuterLayersRef.current = (visible: boolean) => {
      activeRigs.forEach((rig) => rig.setOuterLayers(visible));
    };

    updateLighting();
    buildCharacters();

    if (!isSoftwareGl) renderer.compile(scene, camera);

    let isDragging = false;
    let lastX = 0;
    let targetYaw = 0.22;
    let currentYaw = 0.22;
    let parallaxX = 0;
    let parallaxY = 0;

    cameraPresetRef.current = (view) => {
      if (view === 'front') targetYaw = 0.0;
      else if (view === 'back') targetYaw = Math.PI;
      else {
        targetYaw = 0.22;
        const aspect = Math.max(container.clientWidth, 320) / Math.max(container.clientHeight, 260);
        camera.position.z = baseZ(propsRef.current.singleMode, aspect);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      parallaxX = nx;
      parallaxY = ny;
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      targetYaw += dx * 0.0085;
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (propsRef.current.singleMode) {
        camera.position.z = THREE.MathUtils.clamp(camera.position.z + e.deltaY * 0.004, 6.2, 16.5);
      }
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });

    const nameplateVec = new THREE.Vector3();
    const updateNameplate = () => {
      const primaryRig = activeRigs[0];
      const npEl = nameplateRef.current;
      if (!primaryRig || !npEl || !container) return;
      primaryRig.head.updateWorldMatrix(true, false);
      nameplateVec.set(0, primaryRig.nameplateOffsetY, 0);
      primaryRig.head.localToWorld(nameplateVec);
      nameplateVec.project(camera);
      const cw = container.clientWidth || 1;
      const ch = container.clientHeight || 1;
      const sx = Math.max(48, Math.min(cw - 48, (nameplateVec.x * 0.5 + 0.5) * cw));
      const sy = (-nameplateVec.y * 0.5 + 0.5) * ch;
      const clampedY = Math.max(82, Math.min(ch - 140, sy));
      npEl.style.left = `${sx.toFixed(1)}px`;
      npEl.style.top = `${clampedY.toFixed(1)}px`;
      npEl.style.opacity = '1';
    };

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 260);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.position.z = baseZ(propsRef.current.singleMode, aspect);
      camera.lookAt(0, propsRef.current.singleMode ? 2.08 : 1.98, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
      updateNameplate();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    if (captureHandleRef) {
      captureHandleRef.current = () => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      };
    }

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTime = performance.now();

    function applyPose(rig: CharacterRig, t: number, mode: CharacterAnimation, active: boolean, dt: number) {
      const ph = rig.phaseOffset;
      const breath = active ? Math.sin(t * 2.0 + ph) : 0;

      let goalBodyY = Math.max(0, breath * 0.025);
      let goalHeadY = active ? Math.sin(t * 0.75 + ph) * 0.14 : 0;
      let goalHeadX = active ? Math.sin(t * 1.1 + ph) * 0.04 : 0;
      let goalLArmX = breath * 0.05;
      let goalRArmX = -breath * 0.05;
      let goalRArmZ = 0.04 + (active ? Math.abs(breath) * 0.02 : 0);
      let goalLArmZ = -0.04 - (active ? Math.abs(breath) * 0.02 : 0);
      let goalLLegX = 0.02;
      let goalRLegX = -0.02;
      let showSword = false;

      if (mode === 'walk' && active) {
        const w = Math.sin(t * 5.2 + ph) * 0.52;
        goalLLegX = w;
        goalRLegX = -w;
        goalLArmX = -w * 0.75;
        goalRArmX = w * 0.75;
      } else if (mode === 'run' && active) {
        const w = Math.sin(t * 9.0 + ph) * 0.85;
        goalLLegX = w;
        goalRLegX = -w;
        goalLArmX = -w * 0.95;
        goalRArmX = w * 0.95;
        goalBodyY = Math.abs(Math.sin(t * 9.0 + ph)) * 0.09;
      } else if (mode === 'sneak' && ph === 0) {
        goalBodyY = -0.26;
        goalHeadX = 0.14;
        goalLLegX = -0.32;
        goalRLegX = 0.24;
        goalLArmX = 0.28;
        goalRArmX = 0.28;
      } else if (mode === 'wave' && active && ph === 0) {
        goalRArmX = -2.45;
        goalRArmZ = 0.25 + Math.sin(t * 8.2) * 0.26;
      } else if (mode === 'sit' && ph === 0) {
        goalBodyY = -0.58;
        goalLLegX = -1.35;
        goalRLegX = -1.35;
        goalLArmX = -0.25;
        goalRArmX = -0.25;
      } else if (mode === 'dance' && active && ph === 0) {
        goalBodyY = Math.abs(Math.sin(t * 6.5)) * 0.14;
        goalLArmX = -1.7 + Math.sin(t * 6.5) * 0.65;
        goalRArmX = -1.7 - Math.sin(t * 6.5) * 0.65;
        goalHeadY = Math.sin(t * 3.2) * 0.28;
        goalLLegX = Math.sin(t * 6.5) * 0.25;
        goalRLegX = -Math.sin(t * 6.5) * 0.25;
      } else if (mode === 'sword' && ph === 0) {
        showSword = true;
        goalRArmX = -0.78 + Math.sin(t * 2.2) * 0.06;
        goalRArmZ = 0.14;
        goalLArmX = 0.18;
      } else if (mode === 'inspect' && active && ph === 0) {
        goalHeadY = Math.sin(t * 1.4) * 0.35;
        goalHeadX = 0.08;
      }

      const k = 10;
      rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, goalBodyY, k, dt);
      rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, goalHeadY, k, dt);
      rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, goalHeadX, k, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, goalLArmX, k, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, goalRArmX, k, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, goalLArmZ, k, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, goalRArmZ, k, dt);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, goalLLegX, k, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, goalRLegX, k, dt);

      if (rig.sword) rig.sword.visible = showSword;
      if (rig.cape) rig.cape.rotation.x = 0.14 + (active ? Math.abs(Math.sin(t * 1.8 + ph)) * 0.16 : 0);
      if (rig.leftWing && rig.rightWing) {
        const flap = active ? Math.sin(t * 2.2 + ph) * 0.16 : 0.04;
        rig.leftWing.rotation.y = 0.48 + flap;
        rig.rightWing.rotation.y = -0.48 - flap;
      }
      if (rig.halo) {
        rig.halo.rotation.y = active ? t * 0.85 + ph : 0;
      }
      if (rig.companion) {
        rig.companion.position.y = (28 + (active ? Math.sin(t * 2.8 + ph) * 1.6 : 0)) * 0.125;
        rig.companion.rotation.y = active ? Math.sin(t * 1.2) * 0.3 : 0;
      }
      if (rig.auraPoints && rig.auraBase && active) {
        const attr = rig.auraPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < attr.count; i++) {
          const a = rig.auraBase[i * 3] + t * 0.65;
          const r = rig.auraBase[i * 3 + 1];
          const y0 = rig.auraBase[i * 3 + 2];
          arr[i * 3] = Math.cos(a) * r;
          arr[i * 3 + 1] = (y0 + t * 0.7) % 3.2;
          arr[i * 3 + 2] = Math.sin(a) * r;
        }
        attr.needsUpdate = true;
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        if (gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    let lastRenderAt = 0;

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const fpsCap = propsRef.current.launcherFpsLimit || 0;
      const minIntervalMs = fpsCap > 0 ? 1000 / fpsCap : 0;

      if (!document.hidden && (minIntervalMs === 0 || now - lastRenderAt >= minIntervalMs)) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        lastRenderAt = now;

        const isAnim = propsRef.current.animationsEnabled && !propsRef.current.paused;
        if (isAnim) elapsed += dt;
        currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw + (propsRef.current.staticEnvironment ? 0 : parallaxX * 0.08), 5, dt);
        charsGroup.rotation.y = currentYaw;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, propsRef.current.staticEnvironment ? 0 : parallaxX * 0.28, 3, dt);
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          (propsRef.current.singleMode ? 2.85 : 2.82) - (propsRef.current.staticEnvironment ? 0 : parallaxY * 0.14),
          3,
          dt
        );
        camera.lookAt(0, propsRef.current.singleMode ? 2.08 : 1.98, 0);

        if (bgRef.current && isAnim && !propsRef.current.staticEnvironment) {
          bgRef.current.style.transform = `scale(1.05) translate3d(${-parallaxX * 10}px, ${-parallaxY * 6}px, 0)`;
        } else if (bgRef.current && propsRef.current.staticEnvironment) {
          bgRef.current.style.transform = 'scale(1.0)';
        }

        activeRigs.forEach((rig) => applyPose(rig, elapsed, propsRef.current.animationMode, isAnim, dt));
        renderer.render(scene, camera);
        updateNameplate();
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('webglcontextlost', handleLost);
      dom.removeEventListener('webglcontextrestored', handleRestored);
      activeRigs.forEach((r) => r.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (captureHandleRef) captureHandleRef.current = null;
    };
  }, [lowPerformanceMode, singleMode]);

  // Daylight atmospheric brightness curve
  const dayBright = 0.58 + Math.max(0, Math.sin(((timeOfDay - 5) / 14) * Math.PI)) * 0.42;

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#08090B] ${className}`}>
      {/* Full-Bleed Cinematic Shader Backdrop with Mouse Parallax */}
      <div
        ref={bgRef}
        className="absolute inset-0 transition-opacity duration-500 will-change-transform"
        style={{
          backgroundImage: activeBackdrop ? `url(${activeBackdrop})` : meta.gradient,
          backgroundSize: 'cover',
          backgroundPosition: 'center 58%',
          filter: activeBackdrop ? `brightness(${dayBright.toFixed(2)}) saturate(1.04)` : undefined,
          transform: 'scale(1.05)',
        }}
      />

      {/* Subtle atmospheric vignette so player character reads heroically */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(8,9,11,0.06) 0%, rgba(8,9,11,0.52) 72%, rgba(8,9,11,0.88) 100%)',
        }}
      />

      {/* Lightweight CSS Ambient Biome Particles */}
      {ambientParticles && animationsEnabled && !staticEnvironment && meta.particleMode !== 'none' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {Array.from({ length: 16 }).map((_, i) => (
            <span
              key={i}
              className="absolute rounded-[1px]"
              style={{
                width: meta.particleMode === 'petals' ? '5px' : '3px',
                height: meta.particleMode === 'petals' ? '4px' : '3px',
                backgroundColor: meta.particleColor,
                opacity: 0.45 + (i % 3) * 0.14,
                left: `${(i * 19 + 7) % 94}%`,
                top: meta.particleMode === 'snow' || meta.particleMode === 'petals' ? '-4%' : `${20 + ((i * 23) % 72)}%`,
                animation:
                  meta.particleMode === 'snow' || meta.particleMode === 'petals'
                    ? `snowFall ${8 + (i % 5) * 2}s linear ${i * -0.7}s infinite`
                    : `subtleDrift ${4 + (i % 4)}s ease-in-out ${i * -0.5}s infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* 3D Minecraft Player Layer */}
      {!lowPerformanceMode && !contextLost && <div ref={mountRef} className="relative z-10 w-full h-full" />}

      {/* Authentic Minecraft Pixel-Font Floating Nameplate (3D-projected above crown/halo) */}
      {showNameplate && primaryCharacter?.username && (
        <div
          ref={nameplateRef}
          className="pointer-events-none absolute left-1/2 top-[10%] z-[15] -translate-x-1/2 -translate-y-full select-none transition-opacity duration-200"
          style={{ opacity: lowPerformanceMode ? 1 : 0 }}
        >
          <div className="border border-white/12 bg-[#08090B]/70 px-2.5 py-0.5 text-[11px] font-mc text-[#F5F6F8] shadow-md">
            {primaryCharacter.username}
          </div>
        </div>
      )}
    </div>
  );
}
