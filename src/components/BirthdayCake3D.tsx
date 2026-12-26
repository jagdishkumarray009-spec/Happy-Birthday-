import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import confetti from 'canvas-confetti';
import { RotateCcw, Sparkles } from 'lucide-react';
import {
  INITIAL_CAKE_STATE,
  blowCandles,
  cutCake,
  relightAndResetCake,
  type CakeState,
} from '../utils/birthdayLogic';
import { audioEngine } from '../utils/audioEngine';
import {
  createCakeSliceInteriorTexture,
  createCandleStripeTexture,
  createFrostingBumpTexture,
  createMarbleTexture,
  createNameTopperTexture,
  createStrawberryTexture,
} from '../utils/threeTextures';
import {
  createFrameScheduler,
  createRadialGlowTexture,
  detectSoftwareGl,
  disposeObject3D,
} from '../utils/threeUtils';

interface SmokeParticle {
  mesh: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  active: boolean;
}

interface CandleRef {
  flameGroup: THREE.Group;
  halo: THREE.Sprite;
  baseY: number;
  x: number;
  z: number;
  phase: number;
}

function createStrawberryGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.02),
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.088, 0.045),
    new THREE.Vector2(0.112, 0.11),
    new THREE.Vector2(0.102, 0.175),
    new THREE.Vector2(0.068, 0.225),
    new THREE.Vector2(0.022, 0.252),
    new THREE.Vector2(0.0, 0.258),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

function createFlameGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.028, 0.025),
    new THREE.Vector2(0.036, 0.065),
    new THREE.Vector2(0.026, 0.115),
    new THREE.Vector2(0.011, 0.155),
    new THREE.Vector2(0.0, 0.18),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function createCreamSwirlGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.09, 0.005),
    new THREE.Vector2(0.095, 0.032),
    new THREE.Vector2(0.072, 0.068),
    new THREE.Vector2(0.052, 0.102),
    new THREE.Vector2(0.024, 0.132),
    new THREE.Vector2(0.0, 0.148),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function createPedestalGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.08, 0.0),
    new THREE.Vector2(1.06, 0.08),
    new THREE.Vector2(0.92, 0.14),
    new THREE.Vector2(0.62, 0.22),
    new THREE.Vector2(0.38, 0.36),
    new THREE.Vector2(0.29, 0.56),
    new THREE.Vector2(0.34, 0.78),
    new THREE.Vector2(0.56, 0.92),
    new THREE.Vector2(1.98, 1.0),
    new THREE.Vector2(2.08, 1.05),
    new THREE.Vector2(2.06, 1.13),
    new THREE.Vector2(0.0, 1.13),
  ];
  return new THREE.LatheGeometry(pts, 48);
}

function buildStrawberryGroup(
  berryGeo: THREE.BufferGeometry,
  berryMat: THREE.Material,
  leafMat: THREE.Material,
  stemMat: THREE.Material,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const berry = new THREE.Mesh(berryGeo, berryMat);
  berry.rotation.x = Math.PI;
  berry.position.y = 0.22;
  berry.castShadow = true;
  g.add(berry);

  // Leafy crown
  const leafGeo = new THREE.ConeGeometry(0.042, 0.11, 5);
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(Math.cos(angle) * 0.048, 0.215, Math.sin(angle) * 0.048);
    leaf.rotation.z = Math.PI / 2.2;
    leaf.rotation.y = -angle;
    g.add(leaf);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.06, 6), stemMat);
  stem.position.y = 0.24;
  g.add(stem);

  g.scale.setScalar(scale);
  return g;
}

export function BirthdayCake3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [cakeState, setCakeState] = useState<CakeState>(INITIAL_CAKE_STATE);
  const stateRef = useRef<CakeState>(INITIAL_CAKE_STATE);
  const cutAnimTimeRef = useRef(0);

  useEffect(() => {
    stateRef.current = cakeState;
  }, [cakeState]);

  const handleBlowCandles = () => {
    if (!stateRef.current.candlesLit) return;
    setCakeState((prev) => blowCandles(prev));
    audioEngine.playBlowCandles();
    confetti({
      particleCount: 45,
      spread: 70,
      origin: { y: 0.42 },
      colors: ['#fff7dc', '#f9d690', '#f9a8d4', '#e9d5ff'],
    });
  };

  const handleCutCake = () => {
    if (stateRef.current.isCut) return;
    cutAnimTimeRef.current = 0;
    setCakeState((prev) => cutCake(prev));
    audioEngine.playCakeCut();

    // Multi-burst confetti celebration
    confetti({
      particleCount: 120,
      spread: 95,
      origin: { y: 0.54 },
      colors: ['#f472b6', '#f9d690', '#c084fc', '#ffffff', '#fb7185'],
    });
    window.setTimeout(() => {
      confetti({
        particleCount: 70,
        angle: 60,
        spread: 60,
        origin: { x: 0.12, y: 0.6 },
        colors: ['#f9d690', '#f472b6', '#fff5e4'],
      });
      confetti({
        particleCount: 70,
        angle: 120,
        spread: 60,
        origin: { x: 0.88, y: 0.6 },
        colors: ['#c084fc', '#f472b6', '#f9d690'],
      });
    }, 240);
  };

  const handleResetCake = () => {
    cutAnimTimeRef.current = 0;
    setCakeState(relightAndResetCake());
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = mount.clientWidth || 720;
    const height = mount.clientHeight || 500;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 50);
    camera.position.set(0, 3.85, 9.8);
    camera.lookAt(0, 2.38, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Warm/cool balanced studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf6e6ff, 0x3b1236, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff0d6, 2.25);
    keyLight.position.set(5.2, 7.8, 5.4);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      const d = 4.2;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf0b8ff, 0.9);
    fillLight.position.set(-5.0, 4.0, 2.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xff94ca, 1.25);
    rimLight.position.set(-2.5, 4.6, -5.2);
    scene.add(rimLight);

    const candleLight = new THREE.PointLight(0xffba5c, 2.4, 9, 2);
    candleLight.position.set(0, 4.15, 0);
    scene.add(candleLight);

    // Textures & Materials
    const frostingBump = createFrostingBumpTexture();
    const spongeTex = createCakeSliceInteriorTexture(maxAniso);
    const marbleTex = createMarbleTexture(maxAniso);
    const candleTex = createCandleStripeTexture(maxAniso);
    const strawberryTex = createStrawberryTexture(maxAniso);
    const topperTex = createNameTopperTexture('ARCHNA', maxAniso);

    const pinkFrostingMat = new THREE.MeshPhysicalMaterial({
      color: 0xec86b0,
      roughness: 0.58,
      metalness: 0.02,
      bumpMap: frostingBump,
      bumpScale: 0.018,
      clearcoat: 0.16,
      clearcoatRoughness: 0.5,
    });

    const whiteFrostingMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbf0f4,
      roughness: 0.54,
      metalness: 0.02,
      bumpMap: frostingBump,
      bumpScale: 0.014,
      clearcoat: 0.2,
      clearcoatRoughness: 0.42,
    });

    const deepPinkDripMat = new THREE.MeshPhysicalMaterial({
      color: 0xe85a98,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.82,
      clearcoatRoughness: 0.14,
    });

    const creamDripMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff5f0,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    });

    const spongeInteriorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: spongeTex,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf7cf74,
      metalness: 0.92,
      roughness: 0.18,
    });

    const marbleMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: marbleTex,
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    });

    const berryMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: strawberryTex,
      roughness: 0.3,
      metalness: 0.04,
      clearcoat: 0.6,
      clearcoatRoughness: 0.22,
    });

    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x2d8a4e,
      roughness: 0.62,
      metalness: 0.02,
    });

    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x3b6e2f,
      roughness: 0.78,
    });

    const candleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: candleTex,
      roughness: 0.44,
      metalness: 0.04,
    });

    // Root Cake Group
    const cakeRoot = new THREE.Group();
    scene.add(cakeRoot);

    // Contact shadow grounded at y=0
    const shadowTex = createRadialGlowTexture(
      'rgba(8, 2, 16, 0.68)',
      'rgba(18, 4, 28, 0.26)',
      'rgba(0, 0, 0, 0)',
      128,
    );
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 5.2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.006;
    scene.add(contactShadow);

    // 1. Marble & Gold Pedestal Stand
    const pedestal = new THREE.Mesh(createPedestalGeometry(), marbleMat);
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    cakeRoot.add(pedestal);

    const standGoldRim = new THREE.Mesh(new THREE.TorusGeometry(2.07, 0.036, 12, 64), goldMat);
    standGoldRim.rotation.x = Math.PI / 2;
    standGoldRim.position.y = 1.1;
    cakeRoot.add(standGoldRim);

    const standFootRim = new THREE.Mesh(new THREE.TorusGeometry(1.07, 0.025, 10, 48), goldMat);
    standFootRim.rotation.x = Math.PI / 2;
    standFootRim.position.y = 0.03;
    cakeRoot.add(standFootRim);

    // Cake dimensions
    const plateY = 1.13;
    const t1R = 1.62;
    const t1H = 0.88;
    const t2R = 1.2;
    const t2H = 0.78;
    const t3R = 0.82;
    const t3H = 0.66;

    // Wedge slice angular span (centered facing front-right at angle +0.35 rad)
    const sliceAngle = 0.78; // ~45 deg slice
    const sliceCenter = 0.42;
    const sliceStart = sliceCenter - sliceAngle / 2;
    const mainStart = sliceStart + sliceAngle;
    const mainLength = Math.PI * 2 - sliceAngle;

    // 2. Bottom Tier (split into main cake body + removable slice!)
    const bottomTierBody = new THREE.Mesh(
      new THREE.CylinderGeometry(t1R, t1R, t1H, 48, 1, false, mainStart, mainLength),
      pinkFrostingMat,
    );
    bottomTierBody.position.y = plateY + t1H / 2;
    bottomTierBody.castShadow = true;
    bottomTierBody.receiveShadow = true;
    cakeRoot.add(bottomTierBody);

    // Sponge interior caps on the main body cut seam
    const cutCapGeo = new THREE.PlaneGeometry(t1R, t1H);
    const capA = new THREE.Mesh(cutCapGeo, spongeInteriorMat);
    capA.position.set(
      Math.sin(sliceStart) * (t1R / 2),
      plateY + t1H / 2,
      Math.cos(sliceStart) * (t1R / 2),
    );
    capA.rotation.y = sliceStart - Math.PI / 2;
    cakeRoot.add(capA);

    const capB = new THREE.Mesh(cutCapGeo, spongeInteriorMat);
    capB.position.set(
      Math.sin(sliceStart + sliceAngle) * (t1R / 2),
      plateY + t1H / 2,
      Math.cos(sliceStart + sliceAngle) * (t1R / 2),
    );
    capB.rotation.y = sliceStart + sliceAngle + Math.PI / 2;
    cakeRoot.add(capB);

    // Removable Slice Group (slides outward when "Cut the Cake" is pressed)
    const sliceGroup = new THREE.Group();
    cakeRoot.add(sliceGroup);

    const sliceWedge = new THREE.Mesh(
      new THREE.CylinderGeometry(t1R, t1R, t1H, 16, 1, false, sliceStart, sliceAngle),
      pinkFrostingMat,
    );
    sliceWedge.position.y = plateY + t1H / 2;
    sliceWedge.castShadow = true;
    sliceWedge.receiveShadow = true;
    sliceGroup.add(sliceWedge);

    const sliceCapA = new THREE.Mesh(cutCapGeo, spongeInteriorMat);
    sliceCapA.position.set(
      Math.sin(sliceStart) * (t1R / 2),
      plateY + t1H / 2,
      Math.cos(sliceStart) * (t1R / 2),
    );
    sliceCapA.rotation.y = sliceStart + Math.PI / 2;
    sliceGroup.add(sliceCapA);

    const sliceCapB = new THREE.Mesh(cutCapGeo, spongeInteriorMat);
    sliceCapB.position.set(
      Math.sin(sliceStart + sliceAngle) * (t1R / 2),
      plateY + t1H / 2,
      Math.cos(sliceStart + sliceAngle) * (t1R / 2),
    );
    sliceCapB.rotation.y = sliceStart + sliceAngle - Math.PI / 2;
    sliceGroup.add(sliceCapB);

    // Helper for placing pearls & drips around tiers (skipping slice seam on tier 1)
    const pearlGeo = new THREE.SphereGeometry(0.052, 10, 10);
    const pearlMatGold = new THREE.MeshStandardMaterial({
      color: 0xf9d884,
      metalness: 0.9,
      roughness: 0.16,
    });
    const smallPearlGeo = new THREE.SphereGeometry(0.042, 10, 10);

    const addPearlBorder = (
      parent: THREE.Object3D,
      radius: number,
      y: number,
      count: number,
      useGold: boolean,
      skipSliceWedge = false,
      onlySliceWedge = false,
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const inSlice = angle >= sliceStart && angle <= sliceStart + sliceAngle;
        if (skipSliceWedge && inSlice) continue;
        if (onlySliceWedge && !inSlice) continue;
        const pearl = new THREE.Mesh(
          useGold ? pearlGeo : smallPearlGeo,
          useGold ? pearlMatGold : whiteFrostingMat,
        );
        pearl.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
        parent.add(pearl);
      }
    };

    const addFrostingDrips = (
      parent: THREE.Object3D,
      radius: number,
      topY: number,
      count: number,
      mat: THREE.Material,
      skipSliceWedge = false,
      onlySliceWedge = false,
    ) => {
      const dripBulbGeo = new THREE.SphereGeometry(0.058, 10, 10);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const inSlice = angle >= sliceStart && angle <= sliceStart + sliceAngle;
        if (skipSliceWedge && inSlice) continue;
        if (onlySliceWedge && !inSlice) continue;
        const len = 0.14 + ((i * 37) % 10) * 0.028;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, len, 8), mat);
        col.position.set(
          Math.sin(angle) * (radius + 0.015),
          topY - len / 2,
          Math.cos(angle) * (radius + 0.015),
        );
        parent.add(col);
        const bulb = new THREE.Mesh(dripBulbGeo, mat);
        bulb.position.set(
          Math.sin(angle) * (radius + 0.015),
          topY - len,
          Math.cos(angle) * (radius + 0.015),
        );
        parent.add(bulb);
      }
    };

    // Tier 1 pearls & smooth ganache collar + drips
    addPearlBorder(cakeRoot, t1R + 0.025, plateY + 0.05, 44, true, true, false);
    addPearlBorder(sliceGroup, t1R + 0.025, plateY + 0.05, 44, true, false, true);
    const t1Collar = new THREE.Mesh(
      new THREE.TorusGeometry(t1R - 0.01, 0.058, 12, 56, mainLength),
      creamDripMat,
    );
    t1Collar.rotation.x = Math.PI / 2;
    t1Collar.rotation.z = mainStart - Math.PI / 2;
    t1Collar.position.y = plateY + t1H - 0.015;
    cakeRoot.add(t1Collar);
    addFrostingDrips(cakeRoot, t1R, plateY + t1H - 0.02, 26, creamDripMat, true, false);
    addFrostingDrips(sliceGroup, t1R, plateY + t1H - 0.02, 26, creamDripMat, false, true);

    // 3. Middle Tier (White Buttercream + Glossy Pink Ganache Collar & Drips + Gold Trim)
    const t2BaseY = plateY + t1H;
    const midTier = new THREE.Mesh(
      new THREE.CylinderGeometry(t2R, t2R, t2H, 48),
      whiteFrostingMat,
    );
    midTier.position.y = t2BaseY + t2H / 2;
    midTier.castShadow = true;
    midTier.receiveShadow = true;
    cakeRoot.add(midTier);

    const midGoldBand = new THREE.Mesh(new THREE.TorusGeometry(t2R + 0.015, 0.022, 10, 56), goldMat);
    midGoldBand.rotation.x = Math.PI / 2;
    midGoldBand.position.y = t2BaseY + 0.035;
    cakeRoot.add(midGoldBand);

    const t2Collar = new THREE.Mesh(
      new THREE.TorusGeometry(t2R - 0.01, 0.052, 12, 52),
      deepPinkDripMat,
    );
    t2Collar.rotation.x = Math.PI / 2;
    t2Collar.position.y = t2BaseY + t2H - 0.012;
    cakeRoot.add(t2Collar);
    addFrostingDrips(cakeRoot, t2R, t2BaseY + t2H - 0.02, 22, deepPinkDripMat);
    addPearlBorder(cakeRoot, t2R + 0.025, t2BaseY + 0.095, 34, false);

    // Cream rosettes & strawberries on Tier 1 ledge
    const swirlGeo = createCreamSwirlGeometry();
    const berryGeo = createStrawberryGeometry();

    const ledge1R = 1.42;
    const ledge1Count = 12;
    for (let i = 0; i < ledge1Count; i++) {
      const angle = (i / ledge1Count) * Math.PI * 2;
      const inSlice = angle >= sliceStart && angle <= sliceStart + sliceAngle;
      const targetParent = inSlice ? sliceGroup : cakeRoot;
      const rosette = new THREE.Mesh(swirlGeo, whiteFrostingMat);
      rosette.position.set(Math.sin(angle) * ledge1R, t2BaseY, Math.cos(angle) * ledge1R);
      targetParent.add(rosette);

      if (i % 2 === 0) {
        const strawberry = buildStrawberryGroup(berryGeo, berryMat, leafMat, stemMat, 0.72);
        strawberry.position.set(
          Math.sin(angle + 0.25) * ledge1R,
          t2BaseY - 0.01,
          Math.cos(angle + 0.25) * ledge1R,
        );
        strawberry.rotation.z = Math.sin(angle) * 0.28;
        targetParent.add(strawberry);
      }
    }

    // 4. Top Tier (Rose-Pink Buttercream + Gold Filigree + Cream Drips)
    const t3BaseY = t2BaseY + t2H;
    const topTier = new THREE.Mesh(
      new THREE.CylinderGeometry(t3R, t3R, t3H, 40),
      pinkFrostingMat,
    );
    topTier.position.y = t3BaseY + t3H / 2;
    topTier.castShadow = true;
    topTier.receiveShadow = true;
    cakeRoot.add(topTier);

    const topGoldRing = new THREE.Mesh(new THREE.TorusGeometry(t3R + 0.014, 0.02, 10, 48), goldMat);
    topGoldRing.rotation.x = Math.PI / 2;
    topGoldRing.position.y = t3BaseY + 0.03;
    cakeRoot.add(topGoldRing);

    addFrostingDrips(cakeRoot, t3R, t3BaseY + t3H - 0.015, 16, creamDripMat);
    addPearlBorder(cakeRoot, t3R + 0.025, t3BaseY + 0.08, 24, true);

    // Cream rosettes & strawberries on Tier 2 ledge
    const ledge2R = 1.01;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.2;
      const strawberry = buildStrawberryGroup(berryGeo, berryMat, leafMat, stemMat, 0.62);
      strawberry.position.set(
        Math.sin(angle) * ledge2R,
        t3BaseY - 0.01,
        Math.cos(angle) * ledge2R,
      );
      strawberry.rotation.x = Math.cos(angle) * 0.25;
      cakeRoot.add(strawberry);
    }

    // 5. Top Tier Crown: Strawberries, Cream Rosettes, & Gold ARCHNA Topper
    const cakeTopY = t3BaseY + t3H;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const rosette = new THREE.Mesh(swirlGeo, whiteFrostingMat);
      rosette.scale.setScalar(0.88);
      rosette.position.set(Math.sin(angle) * 0.66, cakeTopY, Math.cos(angle) * 0.66);
      cakeRoot.add(rosette);
    }

    // Gold "ARCHNA" Topper rising cleanly above the candles
    const topperGroup = new THREE.Group();
    topperGroup.position.set(0, cakeTopY, -0.34);
    cakeRoot.add(topperGroup);

    const stickGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.96, 8);
    const stickL = new THREE.Mesh(stickGeo, goldMat);
    stickL.position.set(-0.36, 0.48, 0);
    const stickR = new THREE.Mesh(stickGeo, goldMat);
    stickR.position.set(0.36, 0.48, 0);
    topperGroup.add(stickL, stickR);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.68, 0.52),
      new THREE.MeshBasicMaterial({
        map: topperTex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: true,
      }),
    );
    plaque.position.set(0, 1.06, 0.02);
    plaque.renderOrder = 10;
    topperGroup.add(plaque);

    // 6. Glowing Birthday Candles with Multi-layer Animated Flames & Smoke Wisps
    const flameGeo = createFlameGeometry();
    const outerFlameMat = new THREE.MeshBasicMaterial({
      color: 0xffa62b,
      transparent: true,
      opacity: 0.92,
    });
    const innerFlameMat = new THREE.MeshBasicMaterial({
      color: 0xfffce0,
      transparent: true,
      opacity: 0.98,
    });
    const wickMat = new THREE.MeshStandardMaterial({ color: 0x2a1b18, roughness: 0.9 });
    const haloTex = createRadialGlowTexture(
      'rgba(255, 232, 160, 0.85)',
      'rgba(255, 168, 60, 0.35)',
      'rgba(255, 120, 40, 0)',
      64,
    );
    const smokeTex = createRadialGlowTexture(
      'rgba(235, 224, 240, 0.45)',
      'rgba(210, 198, 220, 0.2)',
      'rgba(200, 190, 210, 0)',
      64,
    );

    const candleRefs: CandleRef[] = [];
    const candlePositions: [number, number, number][] = [
      [0, cakeTopY, 0.08],
      [-0.24, cakeTopY, 0.24],
      [0.24, cakeTopY, 0.24],
      [-0.4, cakeTopY, 0.02],
      [0.4, cakeTopY, 0.02],
      [-0.18, cakeTopY, -0.06],
      [0.18, cakeTopY, -0.06],
    ];

    candlePositions.forEach(([cx, cy, cz], idx) => {
      const candleH = idx === 0 ? 0.56 : 0.44 + (idx % 2) * 0.06;
      const candleBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.04, candleH, 12),
        candleMat,
      );
      candleBody.position.set(cx, cy + candleH / 2, cz);
      candleBody.castShadow = true;
      cakeRoot.add(candleBody);

      const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 6), wickMat);
      wick.position.set(cx, cy + candleH + 0.025, cz);
      cakeRoot.add(wick);

      const flameGroup = new THREE.Group();
      flameGroup.position.set(cx, cy + candleH + 0.04, cz);
      cakeRoot.add(flameGroup);

      const outerFlame = new THREE.Mesh(flameGeo, outerFlameMat);
      flameGroup.add(outerFlame);

      const innerFlame = new THREE.Mesh(flameGeo, innerFlameMat);
      innerFlame.scale.set(0.55, 0.62, 0.55);
      innerFlame.position.y = 0.015;
      flameGroup.add(innerFlame);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: haloTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.78,
        }),
      );
      halo.position.set(cx, cy + candleH + 0.14, cz);
      halo.scale.set(0.36, 0.36, 1);
      cakeRoot.add(halo);

      candleRefs.push({
        flameGroup,
        halo,
        baseY: cy + candleH + 0.06,
        x: cx,
        z: cz,
        phase: idx * 1.15,
      });
    });

    // Smoke puffs (triggered when candles are blown out)
    const smokeParticles: SmokeParticle[] = [];
    for (let i = 0; i < 21; i++) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: smokeTex,
          transparent: true,
          depthWrite: false,
          opacity: 0,
        }),
      );
      sprite.visible = false;
      cakeRoot.add(sprite);
      smokeParticles.push({
        mesh: sprite,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1.8,
        active: false,
      });
    }

    const triggerSmoke = () => {
      smokeParticles.forEach((sp, i) => {
        const ref = candleRefs[i % candleRefs.length];
        sp.mesh.position.set(ref.x, ref.baseY + 0.04, ref.z);
        sp.vx = (Math.random() - 0.5) * 0.18;
        sp.vy = 0.38 + Math.random() * 0.35;
        sp.vz = (Math.random() - 0.5) * 0.18;
        sp.life = 0;
        sp.maxLife = 1.4 + Math.random() * 1.0;
        sp.active = true;
        sp.mesh.visible = true;
        sp.mesh.scale.setScalar(0.14);
      });
    };

    // 7. Golden Cake Knife (animates down smoothly during cut!)
    const knifeGroup = new THREE.Group();
    knifeGroup.visible = false;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.24, 1.35),
      new THREE.MeshStandardMaterial({
        color: 0xf7e7c4,
        metalness: 0.96,
        roughness: 0.14,
      }),
    );
    blade.position.z = 0.3;
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.068, 0.65, 12),
      goldMat,
    );
    handle.rotation.x = Math.PI / 2;
    handle.position.z = 1.25;
    knifeGroup.add(blade, handle);
    knifeGroup.rotation.y = sliceStart;
    cakeRoot.add(knifeGroup);

    // Interactive Drag Rotation
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let targetYaw = -0.3;
    let currentYaw = -0.3;
    let targetPitch = 0.08;
    let currentPitch = 0.08;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetYaw += dx * 0.01;
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.004, -0.22, 0.42);
    };
    const onPointerUp = () => {
      isDragging = false;
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!mount) return;
      const nw = mount.clientWidth || width;
      const nh = mount.clientHeight || height;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const scheduler = createFrameScheduler(renderer, isSoftwareGl);
    const clock = new THREE.Clock();
    let elapsed = 0;
    let flameScale = 1;
    let sliceProgress = 0;
    let prevLit = stateRef.current.candlesLit;

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.06);
      elapsed += dt;

      const cur = stateRef.current;
      if (prevLit && !cur.candlesLit) {
        triggerSmoke();
      }
      prevLit = cur.candlesLit;

      // Gentle auto-rotation unless dragging or showing cut slice angle
      if (!isDragging && !cur.isCut) {
        targetYaw += 0.24 * dt;
      } else if (!isDragging && cur.isCut) {
        // Gently orient slice toward viewer to admire interior sponge layers
        const idealSliceYaw = -sliceCenter + 0.12;
        const deltaAngle = Math.atan2(
          Math.sin(idealSliceYaw - targetYaw),
          Math.cos(idealSliceYaw - targetYaw),
        );
        targetYaw += deltaAngle * Math.min(1, dt * 1.4);
      }

      currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 6.5, dt);
      currentPitch = THREE.MathUtils.damp(currentPitch, targetPitch, 6.5, dt);

      cakeRoot.rotation.y = currentYaw;
      cakeRoot.rotation.x = currentPitch;

      // Candle flame flicker & smooth crisp extinguish
      const flameTarget = cur.candlesLit ? 1 : 0;
      flameScale = THREE.MathUtils.damp(flameScale, flameTarget, 10.5, dt);

      let flickerSum = 0;
      for (const c of candleRefs) {
        const flick = 1 + Math.sin(elapsed * 13 + c.phase) * 0.1 + Math.cos(elapsed * 19 + c.phase) * 0.06;
        flickerSum += flick;
        const s = flameScale * flick;
        c.flameGroup.visible = flameScale > 0.02;
        c.flameGroup.scale.set(
          Math.max(0.01, s),
          Math.max(0.01, flameScale * (0.95 + Math.sin(elapsed * 16 + c.phase) * 0.14)),
          Math.max(0.01, s),
        );
        c.flameGroup.rotation.z = Math.sin(elapsed * 11 + c.phase) * 0.11;
        c.halo.material.opacity = flameScale * 0.78;
        c.halo.scale.setScalar(0.32 + flameScale * 0.12 * flick);
      }
      candleLight.intensity = flameScale * (2.2 + (flickerSum / candleRefs.length - 1) * 2.5);

      // Update smoke wisps
      for (const sp of smokeParticles) {
        if (!sp.active) continue;
        sp.life += dt;
        const t = sp.life / sp.maxLife;
        if (t >= 1) {
          sp.active = false;
          sp.mesh.visible = false;
          continue;
        }
        sp.mesh.position.x += (sp.vx + Math.sin(elapsed * 4 + sp.life * 6) * 0.04) * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        const s = 0.16 + t * 0.48;
        sp.mesh.scale.setScalar(s);
        sp.mesh.material.opacity = (1 - t) * 0.48;
      }

      // Cake cutting animation & slice slide-out
      if (cur.isCut) {
        cutAnimTimeRef.current += dt;
        const kt = cutAnimTimeRef.current;
        if (kt < 1.2) {
          knifeGroup.visible = true;
          const down = Math.min(1, kt / 0.55);
          const up = kt > 0.65 ? (kt - 0.65) / 0.55 : 0;
          const cutDepth = Math.sin(down * Math.PI * 0.5) * (1 - up);
          knifeGroup.position.set(
            Math.sin(sliceStart) * 1.12,
            plateY + t1H + 0.65 - cutDepth * 0.72,
            Math.cos(sliceStart) * 1.12,
          );
        } else {
          knifeGroup.visible = false;
        }

        const slideTarget = kt > 0.45 ? 1 : 0;
        sliceProgress = THREE.MathUtils.damp(sliceProgress, slideTarget, 4.2, dt);
      } else {
        knifeGroup.visible = false;
        sliceProgress = THREE.MathUtils.damp(sliceProgress, 0, 5.5, dt);
      }

      const slideDist = sliceProgress * 0.72;
      sliceGroup.position.set(
        Math.sin(sliceCenter) * slideDist,
        sliceProgress * 0.04,
        Math.cos(sliceCenter) * slideDist,
      );

      renderer.render(scene, camera);
      scheduler.schedule(tick);
    };

    tick();

    return () => {
      scheduler.cancel();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      disposeObject3D(scene);
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      id="cake"
      className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24"
      data-testid="cake-section"
    >
      <div className="text-center max-w-2xl mx-auto mb-6">
        <p className="text-xs sm:text-sm font-medium tracking-[0.18em] text-[#f6d58e] mb-3">
          Interactive 3D Centerpiece
        </p>
        <h2 className="font-display text-3xl sm:text-5xl font-semibold luxury-gradient-text leading-tight [text-wrap:balance] mb-3">
          Your Birthday Cake
        </h2>
        <p className="text-sm sm:text-base text-[#e3cfe5] leading-relaxed">
          Drag the cake to admire every layer in 3D, blow out the glowing candles, and cut yourself the first celebratory slice.
        </p>
      </div>

      {/* Dedicated unobstructed 3D viewport */}
      <div className="relative w-full mx-auto max-w-4xl">
        <div
          ref={mountRef}
          data-testid="cake-canvas-container"
          data-candles-lit={cakeState.candlesLit ? 'true' : 'false'}
          data-is-cut={cakeState.isCut ? 'true' : 'false'}
          className="relative w-full h-[380px] sm:h-[480px] md:h-[520px] select-none"
          style={{ touchAction: 'pan-y' }}
          aria-label="Interactive 3D three-layer birthday cake with strawberries, cream, golden details, and glowing candles"
        />

        {/* Wish message reveal */}
        {cakeState.wishShown && (
          <div
            className="mt-2 mb-5 text-center animate-fade-up"
            data-testid="make-a-wish-banner"
          >
            <p className="inline-flex items-center gap-2 font-display italic text-2xl sm:text-3xl font-semibold text-[#ffe8a8] gold-glow-text">
              <Sparkles className="w-5 h-5 text-[#f6d58e]" aria-hidden="true" />
              <span>Make a Wish! ✨</span>
              <Sparkles className="w-5 h-5 text-[#f6d58e]" aria-hidden="true" />
            </p>
          </div>
        )}

        {/* Unified horizontal control bar directly beneath the 3D cake */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={handleBlowCandles}
            disabled={!cakeState.candlesLit}
            className="h-12 px-6 rounded-xl font-semibold text-sm sm:text-base btn-gold flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-55 disabled:cursor-default"
          >
            <span>Blow the Candles 🕯️</span>
          </button>

          <button
            type="button"
            onClick={handleCutCake}
            disabled={cakeState.isCut}
            className="h-12 px-6 rounded-xl font-semibold text-sm sm:text-base text-white btn-luxury flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-55 disabled:cursor-default"
          >
            <span>Cut the Cake 🎂</span>
          </button>

          {(!cakeState.candlesLit || cakeState.isCut) && (
            <button
              type="button"
              onClick={handleResetCake}
              className="h-12 px-5 rounded-xl font-medium text-sm btn-ghost-luxury flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#f6d58e]" aria-hidden="true" />
              <span>Relight & Reset</span>
            </button>
          )}
        </div>

        <p className="mt-3 text-center text-xs text-[#cbb0cf]">
          Tip: Drag across the cake to rotate 360°
        </p>
      </div>
    </section>
  );
}
