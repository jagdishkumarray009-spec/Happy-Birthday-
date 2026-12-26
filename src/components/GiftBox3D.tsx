import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createGiftWrapTexture } from '../utils/threeTextures';
import {
  createFrameScheduler,
  createRadialGlowTexture,
  detectSoftwareGl,
  disposeObject3D,
} from '../utils/threeUtils';

interface GiftBox3DProps {
  isOpen: boolean;
  size?: 'compact' | 'large';
  onInteract?: () => void;
  testId?: string;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  active: boolean;
  life: number;
}

function createHeartGeometry(scale = 0.08): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.8 * scale);
  s.bezierCurveTo(1.1 * scale, -0.1 * scale, 1.3 * scale, 0.9 * scale, 0.55 * scale, 1.0 * scale);
  s.bezierCurveTo(0.2 * scale, 1.05 * scale, 0, 0.72 * scale, 0, 0.55 * scale);
  s.bezierCurveTo(0, 0.72 * scale, -0.2 * scale, 1.05 * scale, -0.55 * scale, 1.0 * scale);
  s.bezierCurveTo(-1.3 * scale, 0.9 * scale, -1.1 * scale, -0.1 * scale, 0, -0.8 * scale);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.25 * scale,
    bevelEnabled: true,
    bevelThickness: 0.09 * scale,
    bevelSize: 0.08 * scale,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

function buildBowLoopGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.32, 0.36, 0.14),
    new THREE.Vector3(0.68, 0.28, 0),
    new THREE.Vector3(0.56, 0.02, -0.14),
    new THREE.Vector3(0, 0, 0),
  ]);
  return new THREE.TubeGeometry(curve, 20, 0.085, 8, false);
}

export function GiftBox3D({
  isOpen,
  size = 'large',
  onInteract,
  testId = 'gift-box-3d',
}: GiftBox3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const isOpenRef = useRef(isOpen);
  const onInteractRef = useRef(onInteract);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    onInteractRef.current = onInteract;
  }, [onInteract]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = mount.clientWidth || (size === 'compact' ? 280 : 480);
    const height = mount.clientHeight || (size === 'compact' ? 240 : 400);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, size === 'compact' ? 2.25 : 2.65, size === 'compact' ? 5.65 : 6.45);
    camera.lookAt(0, size === 'compact' ? 0.78 : 1.02, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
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

    // Studio warm/cool 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf3d8ff, 0x2b0b38, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe9cc, 2.35);
    keyLight.position.set(4.5, 6.2, 4.8);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      const d = 3.6;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff80c8, 1.35);
    rimLight.position.set(-4.2, 3.2, -3.6);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0xffd27a, 0.6, 8, 2);
    coreLight.position.set(0, 1.05, 0);
    scene.add(coreLight);

    // Materials
    const wrapTex = createGiftWrapTexture(maxAniso);
    const boxMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: wrapTex,
      roughness: 0.42,
      metalness: 0.14,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
    });

    const goldRibbonMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7cf74,
      metalness: 0.88,
      roughness: 0.2,
      clearcoat: 0.6,
      clearcoatRoughness: 0.18,
    });

    const velvetInnerMat = new THREE.MeshStandardMaterial({
      color: 0x3b0c3d,
      roughness: 0.92,
      metalness: 0.05,
    });

    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xffdf8d,
      metalness: 0.92,
      roughness: 0.16,
    });

    const giftRoot = new THREE.Group();
    scene.add(giftRoot);

    // Soft radial contact shadow
    const shadowTex = createRadialGlowTexture(
      'rgba(10, 2, 18, 0.62)',
      'rgba(18, 4, 28, 0.26)',
      'rgba(0, 0, 0, 0)',
      128,
    );
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.8),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.008;
    scene.add(contactShadow);

    // Golden aura halo behind box
    const auraTex = createRadialGlowTexture(
      'rgba(255, 224, 150, 0.62)',
      'rgba(244, 114, 182, 0.26)',
      'rgba(0, 0, 0, 0)',
      256,
    );
    const auraSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: auraTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.65,
      }),
    );
    auraSprite.scale.set(4.8, 4.4, 1);
    auraSprite.position.set(0, 1.05, -0.6);
    scene.add(auraSprite);

    // 1. Hollow base body walls (so golden interior shines out when opened)
    const bodyW = 1.72;
    const bodyH = 1.32;
    const wallT = 0.08;
    const baseGroup = new THREE.Group();
    giftRoot.add(baseGroup);

    const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(bodyW, wallT, bodyW), boxMaterial);
    floorMesh.position.y = wallT / 2;
    floorMesh.castShadow = true;
    floorMesh.receiveShadow = true;
    baseGroup.add(floorMesh);

    const wallSpecs: [number, number, number, number, number, number][] = [
      [bodyW, bodyH, wallT, 0, bodyH / 2, bodyW / 2 - wallT / 2],
      [bodyW, bodyH, wallT, 0, bodyH / 2, -bodyW / 2 + wallT / 2],
      [wallT, bodyH, bodyW - wallT * 2, bodyW / 2 - wallT / 2, bodyH / 2, 0],
      [wallT, bodyH, bodyW - wallT * 2, -bodyW / 2 + wallT / 2, bodyH / 2, 0],
    ];
    for (const [w, h, d, x, y, z] of wallSpecs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMaterial);
      wall.position.set(x, y, z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      baseGroup.add(wall);
    }

    // Inner velvet liner floor
    const liner = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW - wallT * 2.1, 0.04, bodyW - wallT * 2.1),
      velvetInnerMat,
    );
    liner.position.y = wallT + 0.02;
    baseGroup.add(liner);

    // Golden radiant core orb rising inside the box when opened
    const coreOrbMat = new THREE.MeshBasicMaterial({
      color: 0xffe9a8,
      transparent: true,
      opacity: 0.2,
    });
    const coreOrb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 20), coreOrbMat);
    coreOrb.position.set(0, 0.68, 0);
    baseGroup.add(coreOrb);

    // Gold base trim plinth
    const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.07, 0.09, bodyW + 0.07), goldTrimMat);
    baseTrim.position.y = 0.045;
    baseGroup.add(baseTrim);

    // Crossed gold ribbons on base body
    const bandW = 0.26;
    const ribbonZ = new THREE.Mesh(
      new THREE.BoxGeometry(bandW, bodyH + 0.02, bodyW + 0.03),
      goldRibbonMat,
    );
    ribbonZ.position.y = bodyH / 2 + 0.01;
    baseGroup.add(ribbonZ);

    const ribbonX = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW + 0.03, bodyH + 0.02, bandW),
      goldRibbonMat,
    );
    ribbonX.position.y = bodyH / 2 + 0.01;
    baseGroup.add(ribbonX);

    // 2. Lid Pivot Group hinged at the back edge
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, bodyH - 0.02, -bodyW / 2);
    giftRoot.add(lidPivot);

    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0, bodyW / 2);
    lidPivot.add(lidGroup);

    const lidW = bodyW + 0.18;
    const lidH = 0.34;
    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(lidW, lidH, lidW), boxMaterial);
    lidMesh.position.y = lidH / 2;
    lidMesh.castShadow = true;
    lidMesh.receiveShadow = true;
    lidGroup.add(lidMesh);

    const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(lidW + 0.04, 0.045, lidW + 0.04), goldTrimMat);
    lidTrim.position.y = 0.025;
    lidGroup.add(lidTrim);

    const lidRibbonZ = new THREE.Mesh(
      new THREE.BoxGeometry(bandW + 0.02, lidH + 0.025, lidW + 0.035),
      goldRibbonMat,
    );
    lidRibbonZ.position.y = lidH / 2 + 0.01;
    lidGroup.add(lidRibbonZ);

    const lidRibbonX = new THREE.Mesh(
      new THREE.BoxGeometry(lidW + 0.035, lidH + 0.025, bandW + 0.02),
      goldRibbonMat,
    );
    lidRibbonX.position.y = lidH / 2 + 0.01;
    lidGroup.add(lidRibbonX);

    // 3. Sculpted multi-loop golden bow on lid top
    const bowGroup = new THREE.Group();
    bowGroup.position.y = lidH + 0.03;
    lidGroup.add(bowGroup);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), goldRibbonMat);
    knot.scale.set(1.15, 0.78, 1.15);
    knot.position.y = 0.08;
    bowGroup.add(knot);

    const loopGeo = buildBowLoopGeometry();
    for (let i = 0; i < 4; i++) {
      const loop = new THREE.Mesh(loopGeo, goldRibbonMat);
      loop.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
      loop.scale.set(0.95, 1.0, 0.95);
      loop.position.y = 0.06;
      bowGroup.add(loop);
    }
    // Two secondary smaller tilted loops for luxury fullness
    for (let i = 0; i < 2; i++) {
      const innerLoop = new THREE.Mesh(loopGeo, goldTrimMat);
      innerLoop.rotation.y = i * Math.PI;
      innerLoop.rotation.z = 0.22;
      innerLoop.scale.set(0.72, 0.82, 0.72);
      innerLoop.position.y = 0.09;
      bowGroup.add(innerLoop);
    }

    // 4. Golden burst light beam cone with smooth vertical fade-out gradient
    const beamCanvas = document.createElement('canvas');
    beamCanvas.width = 64;
    beamCanvas.height = 256;
    const bCtx = beamCanvas.getContext('2d')!;
    const bGrad = bCtx.createLinearGradient(0, 256, 0, 0);
    bGrad.addColorStop(0, 'rgba(255, 232, 160, 0.95)');
    bGrad.addColorStop(0.45, 'rgba(255, 212, 128, 0.42)');
    bGrad.addColorStop(0.8, 'rgba(244, 114, 182, 0.12)');
    bGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(0, 0, 64, 256);
    const beamTex = new THREE.CanvasTexture(beamCanvas);
    beamTex.colorSpace = THREE.SRGBColorSpace;

    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 0.62, 2.35, 24, 1, true), beamMat);
    beam.position.set(0, bodyH + 1.02, 0);
    baseGroup.add(beam);

    // 5. Bursting 3D hearts and golden diamonds
    const heartGeo = createHeartGeometry(0.14);
    const diamondGeo = new THREE.OctahedronGeometry(0.085, 0);
    const heartMatPink = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0x9d174d,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.35,
    });
    const heartMatGold = new THREE.MeshStandardMaterial({
      color: 0xf9d884,
      emissive: 0xb45309,
      emissiveIntensity: 0.4,
      roughness: 0.18,
      metalness: 0.85,
    });

    const burstParticles: BurstParticle[] = [];
    for (let i = 0; i < 24; i++) {
      const isHeart = i % 2 === 0;
      const mesh = new THREE.Mesh(
        isHeart ? heartGeo : diamondGeo,
        i % 3 === 0 ? heartMatGold : heartMatPink,
      );
      mesh.visible = false;
      scene.add(mesh);
      burstParticles.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: (Math.random() - 0.5) * 4,
        ry: (Math.random() - 0.5) * 4,
        active: false,
        life: 0,
      });
    }

    const triggerParticleBurst = () => {
      for (let i = 0; i < burstParticles.length; i++) {
        const bp = burstParticles[i];
        const angle = (Math.PI * 2 * i) / burstParticles.length + (Math.random() - 0.5) * 0.35;
        const speed = 0.7 + Math.random() * 1.4;
        bp.mesh.position.set(
          (Math.random() - 0.5) * 0.5,
          bodyH - 0.15,
          (Math.random() - 0.5) * 0.5,
        );
        bp.vx = Math.cos(angle) * speed;
        bp.vy = 2.0 + Math.random() * 2.1;
        bp.vz = Math.sin(angle) * speed;
        bp.life = 0;
        bp.active = true;
        bp.mesh.visible = true;
        bp.mesh.scale.setScalar(0.75 + Math.random() * 0.55);
      }
    };

    // Gentle pointer drag rotation
    let dragging = false;
    let lastX = 0;
    let userYaw = 0.48;
    let autoSpinSpeed = 0.42;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      onInteractRef.current?.();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      userYaw += dx * 0.011;
    };
    const onPointerUp = () => {
      dragging = false;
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
    let openProgress = isOpenRef.current ? 1 : 0;
    let prevOpen = isOpenRef.current;

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.06);
      elapsed += dt;

      const wantOpen = isOpenRef.current;
      if (wantOpen && !prevOpen) {
        triggerParticleBurst();
      }
      prevOpen = wantOpen;

      openProgress = THREE.MathUtils.damp(openProgress, wantOpen ? 1 : 0, 5.2, dt);

      if (!dragging) {
        userYaw += autoSpinSpeed * dt * (wantOpen ? 0.4 : 1);
      }
      giftRoot.rotation.y = userYaw;
      giftRoot.position.y = Math.sin(elapsed * 1.9) * 0.075;

      // Lid opens dramatically backward with slight bounce
      lidPivot.rotation.x = -openProgress * 2.08;
      lidPivot.position.y = bodyH - 0.02 + openProgress * 0.08;

      // Bow subtly breathes
      const bowScale = 1 + Math.sin(elapsed * 2.8) * 0.035;
      bowGroup.scale.set(bowScale, bowScale, bowScale);

      // Core glow & vertical golden light beam
      coreLight.intensity = 0.6 + openProgress * 6.5;
      coreOrb.position.y = 0.68 + openProgress * 0.65;
      coreOrb.scale.setScalar(1 + openProgress * 0.65 + Math.sin(elapsed * 4) * 0.05);
      coreOrbMat.opacity = 0.12 + openProgress * 0.72;
      beamMat.opacity = openProgress * (0.28 + 0.07 * Math.sin(elapsed * 5));
      auraSprite.material.opacity = 0.52 + openProgress * 0.35 + Math.sin(elapsed * 2.4) * 0.08;

      // Update burst hearts & stars
      for (const bp of burstParticles) {
        if (!bp.active) continue;
        bp.life += dt;
        bp.vy -= 2.35 * dt;
        bp.mesh.position.x += bp.vx * dt;
        bp.mesh.position.y += bp.vy * dt;
        bp.mesh.position.z += bp.vz * dt;
        bp.mesh.rotation.x += bp.rx * dt;
        bp.mesh.rotation.y += bp.ry * dt;
        const fade = Math.max(0, 1 - bp.life / 3.0);
        if (fade <= 0.01) {
          bp.active = false;
          bp.mesh.visible = false;
        } else {
          bp.mesh.scale.setScalar(fade * 1.15);
        }
      }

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
  }, [size]);

  return (
    <div
      ref={mountRef}
      data-testid={testId}
      data-open={isOpen ? 'true' : 'false'}
      className={`relative w-full select-none ${size === 'compact' ? 'h-[230px] sm:h-[260px]' : 'h-[340px] sm:h-[400px]'}`}
      style={{ touchAction: 'pan-y' }}
      aria-label="Interactive 3D birthday gift box"
    />
  );
}
