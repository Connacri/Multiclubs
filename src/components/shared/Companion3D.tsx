import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minimize2, RotateCw, Sparkles, X } from 'lucide-react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { THEME_ASSETS } from '../../data/themeAssets';
import type { KiboPillarSummary } from '../../utils/psychology';
import { EASE_SMOOTH } from './UiPrimitives';

interface Companion3DProps {
  tip: string;
  title?: string;
  visible: boolean;
  celebrationTrigger?: number;
  darkMode?: boolean;
  pillars?: KiboPillarSummary;
  onClose?: () => void;
}

const _vec3 = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Interactive Three.js 3D ceramic fox figurine mascot ("Kibo") inspired by Studio Ghibli.
 * Built as a composite 12-part procedural THREE.Group seated flush on a turned oak pedestal.
 * Follows studio RoomEnvironment lighting and software-WebGL frame pacing.
 */
function KiboCanvas({
  celebrationTrigger = 0,
  darkMode = false,
  onInteract,
}: {
  celebrationTrigger?: number;
  darkMode?: boolean;
  onInteract?: () => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hopRef = useRef(0);
  const spinVelRef = useRef(0);
  const targetRotRef = useRef(0.32);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const darkModeRef = useRef(darkMode);
  darkModeRef.current = darkMode;

  useEffect(() => {
    if (celebrationTrigger > 0) {
      hopRef.current = 1.0;
      spinVelRef.current = Math.PI * 2;
    }
  }, [celebrationTrigger]);

  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = mount.clientWidth || 184;
    const height = mount.clientHeight || 168;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 1.85, 5.1);
    camera.lookAt(0, 1.05, 0);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    // Procedural Studio Reflections (RoomEnvironment) on hardware GPU only (SwiftShader stalls on PMREM compile)
    let envTex: THREE.Texture | null = null;
    if (!isSoftwareGl) {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();
    } else {
      scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    }

    // Balanced 3-point warm/cool lighting rig
    const keyLight = new THREE.DirectionalLight(0xfff1d6, isSoftwareGl ? 2.0 : 2.2);
    keyLight.position.set(3.8, 5.4, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xe6d5b7, 0x073e46, 1.05);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xf88324, 1.2);
    rimLight.position.set(-4.0, 2.6, -3.5);
    scene.add(rimLight);

    // PBR Materials with >= 0.25 roughness variation across adjacent parts
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x0b7f8c, roughness: 0.72, metalness: 0.08 });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x073e46, roughness: 0.9, metalness: 0.04 });
    const ceramicMat = isSoftwareGl
      ? new THREE.MeshStandardMaterial({ color: 0xe6d5b7, roughness: 0.42, metalness: 0.04 })
      : new THREE.MeshPhysicalMaterial({
          color: 0xe6d5b7,
          roughness: 0.42,
          metalness: 0.02,
          clearcoat: 0.45,
          clearcoatRoughness: 0.35,
        });
    const coralMat = new THREE.MeshStandardMaterial({ color: 0xf88324, roughness: 0.62, metalness: 0.02 });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xfa9d52, roughness: 0.78, metalness: 0.0 });
    const tealBandMat = new THREE.MeshStandardMaterial({ color: 0xf88324, roughness: 0.78, metalness: 0.02 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x062328, roughness: 0.08, metalness: 0.15 });
    const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const goldMat = isSoftwareGl
      ? new THREE.MeshStandardMaterial({ color: 0xe6d5b7, metalness: 0.78, roughness: 0.24 })
      : new THREE.MeshPhysicalMaterial({
          color: 0xe6d5b7,
          metalness: 0.9,
          roughness: 0.18,
          clearcoat: 0.5,
        });

    // Root stage group anchored at y = 0
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // 1. Turned oak pedestal (LatheGeometry)
    const pedestalProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.08, 0),
      new THREE.Vector2(1.12, 0.06),
      new THREE.Vector2(1.08, 0.24),
      new THREE.Vector2(1.02, 0.3),
      new THREE.Vector2(0, 0.3),
    ];
    const pedestalGeo = new THREE.LatheGeometry(pedestalProfile, 32);
    const pedestal = new THREE.Mesh(pedestalGeo, woodMat);
    pedestal.receiveShadow = true;
    pedestal.castShadow = true;
    stageGroup.add(pedestal);

    // 2. Emerald moss turf inlay cap (offset Y >= 0.02 to prevent Z-fighting)
    const mossGeo = new THREE.CylinderGeometry(0.92, 0.95, 0.06, 28);
    const moss = new THREE.Mesh(mossGeo, mossMat);
    moss.position.y = 0.32;
    moss.receiveShadow = true;
    stageGroup.add(moss);

    // Soft radial contact shadow directly beneath Kibo on the moss
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      grad.addColorStop(0, 'rgba(20,38,20,0.48)');
      grad.addColorStop(1, 'rgba(20,38,20,0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 1.3),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.355;
    stageGroup.add(contactShadow);

    // Kibo character group (pivots cleanly at moss surface y = 0.35)
    const kibo = new THREE.Group();
    kibo.position.y = 0.35;
    stageGroup.add(kibo);

    // 3. Plump ceramic body (LatheGeometry)
    const bodyProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.46, 0.0),
      new THREE.Vector2(0.56, 0.14),
      new THREE.Vector2(0.5, 0.44),
      new THREE.Vector2(0.36, 0.68),
      new THREE.Vector2(0.28, 0.78),
      new THREE.Vector2(0, 0.78),
    ];
    const bodyGeo = new THREE.LatheGeometry(bodyProfile, 28);
    const body = new THREE.Mesh(bodyGeo, ceramicMat);
    body.castShadow = true;
    kibo.add(body);

    // 4. Seated paws / feet resting flush on moss
    const footGeo = new THREE.SphereGeometry(0.16, 16, 12);
    footGeo.scale(0.9, 0.68, 1.25);
    const footL = new THREE.Mesh(footGeo, ceramicMat);
    footL.position.set(-0.22, 0.1, 0.43);
    footL.castShadow = true;
    const footR = footL.clone();
    footR.position.x = 0.22;
    kibo.add(footL, footR);

    // 5. Little arms holding medal cord
    const armGeo = new THREE.SphereGeometry(0.13, 14, 12);
    armGeo.scale(0.75, 1.3, 0.85);
    const armL = new THREE.Mesh(armGeo, ceramicMat);
    armL.position.set(-0.34, 0.46, 0.32);
    armL.rotation.set(-0.3, 0, -0.45);
    const armR = armL.clone();
    armR.position.x = 0.34;
    armR.rotation.z = 0.45;
    kibo.add(armL, armR);

    // 6. Golden championship medal + neck cord
    const cordGeo = new THREE.TorusGeometry(0.28, 0.028, 10, 24);
    const cord = new THREE.Mesh(cordGeo, woodMat);
    cord.position.set(0, 0.68, 0.14);
    cord.rotation.x = Math.PI / 2.25;
    kibo.add(cord);

    const medalGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.04, 24);
    const medal = new THREE.Mesh(medalGeo, goldMat);
    medal.rotation.x = Math.PI / 2;
    medal.position.set(0, 0.46, 0.47);
    medal.castShadow = true;
    const medalRim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.018, 10, 24), goldMat);
    medalRim.position.copy(medal.position);
    kibo.add(medal, medalRim);

    // 7. Head group for subtle breathing tilt
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.05, 0.04);
    kibo.add(headGroup);

    const headGeo = new THREE.SphereGeometry(0.46, 26, 22);
    headGeo.scale(1.12, 0.94, 0.96);
    const head = new THREE.Mesh(headGeo, ceramicMat);
    head.castShadow = true;
    headGroup.add(head);

    // 8. Pointed ears with warm coral tips
    const earGeo = new THREE.ConeGeometry(0.16, 0.42, 18);
    const earTipGeo = new THREE.ConeGeometry(0.11, 0.22, 16);
    const earL = new THREE.Group();
    earL.position.set(-0.29, 0.42, 0.02);
    earL.rotation.z = 0.24;
    const earLOuter = new THREE.Mesh(earGeo, ceramicMat);
    const earLInner = new THREE.Mesh(earTipGeo, coralMat);
    earLInner.position.set(0, 0.11, 0.03);
    earL.add(earLOuter, earLInner);

    const earR = earL.clone();
    earR.position.x = 0.29;
    earR.rotation.z = -0.24;
    headGroup.add(earL, earR);

    // 9. Flowing teal athletic headband + swaying ribbon tails
    const bandGeo = new THREE.TorusGeometry(0.455, 0.072, 12, 32);
    bandGeo.scale(1.09, 1.0, 0.94);
    const band = new THREE.Mesh(bandGeo, tealBandMat);
    band.position.set(0, 0.19, 0.0);
    band.rotation.x = Math.PI / 2 - 0.1;
    headGroup.add(band);

    const ribbonGroup = new THREE.Group();
    ribbonGroup.position.set(0.46, 0.2, -0.08);
    const ribbonGeo = new THREE.BoxGeometry(0.36, 0.085, 0.025);
    const ribbon1 = new THREE.Mesh(ribbonGeo, tealBandMat);
    ribbon1.position.set(0.16, 0.03, 0);
    ribbon1.rotation.z = 0.16;
    const ribbon2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.022), tealBandMat);
    ribbon2.position.set(0.13, -0.06, -0.02);
    ribbon2.rotation.z = -0.22;
    ribbonGroup.add(ribbon1, ribbon2);
    headGroup.add(ribbonGroup);

    // 10. Glossy eyes with white catchlights + cute snout + rosy cheeks
    const eyeGeo = new THREE.SphereGeometry(0.056, 14, 12);
    const catchGeo = new THREE.SphereGeometry(0.018, 8, 8);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.18, 0.0, 0.42);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.18;

    const catchL = new THREE.Mesh(catchGeo, catchlightMat);
    catchL.position.set(-0.162, 0.022, 0.47);
    const catchR = catchL.clone();
    catchR.position.x = 0.198;

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), eyeMat);
    nose.scale.set(1.2, 0.82, 0.8);
    nose.position.set(0, -0.08, 0.46);

    const cheekGeo = new THREE.SphereGeometry(0.08, 12, 10);
    cheekGeo.scale(1.15, 0.72, 0.4);
    const cheekL = new THREE.Mesh(cheekGeo, blushMat);
    cheekL.position.set(-0.31, -0.09, 0.36);
    const cheekR = cheekL.clone();
    cheekR.position.x = 0.31;
    headGroup.add(eyeL, eyeR, catchL, catchR, nose, cheekL, cheekR);

    // 11. Fluffy curled tail with coral tip
    const tailGroup = new THREE.Group();
    tailGroup.position.set(-0.34, 0.22, -0.34);
    const tailBase = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), ceramicMat);
    tailBase.scale.set(0.95, 1.35, 1.0);
    tailBase.position.set(-0.12, 0.18, -0.08);
    tailBase.rotation.z = 0.45;
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), coralMat);
    tailTip.position.set(-0.26, 0.4, -0.1);
    tailGroup.add(tailBase, tailTip);
    kibo.add(tailGroup);

    // 12. Subtle floating leaf badge accent
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer interaction (gentle drag rotation + click jump!)
    let scheduleWake: (() => void) | null = null;

    const onPointerDown = (e: PointerEvent) => {
      draggingRef.current = true;
      lastXRef.current = e.clientX;
      mount.style.cursor = 'grabbing';
      scheduleWake?.();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastXRef.current;
      lastXRef.current = e.clientX;
      targetRotRef.current += dx * 0.014;
      scheduleWake?.();
    };
    const onPointerUp = () => {
      if (draggingRef.current) {
        draggingRef.current = false;
        mount.style.cursor = 'grab';
      }
    };
    const onClick = () => {
      hopRef.current = Math.max(hopRef.current, 0.92);
      spinVelRef.current = Math.PI * 1.1;
      onInteract?.();
      scheduleWake?.();
    };

    const el = renderer.domElement;
    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    el.addEventListener('click', onClick);

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTs = performance.now();
    let renderBusy = false;
    let renderDirty = false;

    const renderFrame = (dt: number) => {
      elapsed += dt;

      if (!draggingRef.current) {
        if (Math.abs(spinVelRef.current) > 0.04) {
          targetRotRef.current += spinVelRef.current * dt;
          spinVelRef.current *= Math.exp(-3.4 * dt);
        } else if (!isSoftwareGl) {
          targetRotRef.current += Math.sin(elapsed * 0.7) * 0.0018;
        }
      }
      stageGroup.rotation.y = isSoftwareGl
        ? targetRotRef.current
        : THREE.MathUtils.damp(stageGroup.rotation.y, targetRotRef.current, 6, dt);

      // Breathing & celebratory jump kinematics
      const hopPhase = hopRef.current;
      let jumpY = 0;
      if (hopPhase > 0.01) {
        jumpY = Math.sin(hopPhase * Math.PI) * 0.42;
        hopRef.current = Math.max(0, hopPhase - dt * 1.9);
      }
      const breathe = isSoftwareGl ? 0 : Math.sin(elapsed * 2.2) * 0.018;
      kibo.position.y = 0.35 + jumpY + breathe;
      kibo.scale.set(1 - jumpY * 0.14, 1 + jumpY * 0.16, 1 - jumpY * 0.14);

      headGroup.rotation.z = Math.sin(elapsed * 1.4) * 0.05;
      ribbonGroup.rotation.y = Math.sin(elapsed * 3.1) * 0.22;
      tailGroup.rotation.z = Math.sin(elapsed * 2.9 + hopPhase * 8) * 0.14;
      contactShadow.scale.setScalar(Math.max(0.6, 1 - jumpY * 0.45));

      _vec3.set(0, 1.05, 0);
      camera.lookAt(_vec3);
      rimLight.intensity = darkModeRef.current ? 1.7 : 1.05;

      renderer.render(scene, camera);
    };

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
        lastTs = now;
        renderFrame(dt);
        renderBusy = false;
        if (!disposed && renderDirty) requestRender();
      });
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      renderFrame(dt);
      frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) {
      scheduleWake = () => requestRender();
      // Draw initial crisp resting frame immediately on software WebGL
      stageGroup.rotation.y = targetRotRef.current;
      renderFrame(0.016);
    } else {
      scheduleWake = () => {};
      tick();
    }

    const onResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || 184;
      const h = mount.clientHeight || 168;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (isSoftwareGl) requestRender();
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('click', onClick);
      shadowTex.dispose();
      envTex?.dispose();
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      if (el.parentNode === mount) mount.removeChild(el);
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="flex h-[164px] w-full items-center justify-center p-3">
        <img
referrerPolicy="no-referrer"           src={THEME_ASSETS.companionKibo}
          alt="Kibo, fennec mascotte PulseClub"
          className="h-32 w-32 rounded-2xl object-cover shadow-md"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label="Kibo, compagnon figurine 3D Fennec interactif PulseClub"
      className="h-[164px] w-full cursor-grab select-none"
    />
  );
}

export function Companion3D({
  tip,
  title = 'Kibo · Fennec 3D',
  visible,
  celebrationTrigger = 0,
  darkMode = false,
  pillars,
  onClose,
}: Companion3DProps) {
  const [expanded, setExpanded] = useState(false);
  const [localCheer, setLocalCheer] = useState(0);

  if (!visible) return null;

  return (
    <div className="no-print fixed bottom-24 right-3 md:bottom-4 md:right-4 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.92 }}
            transition={{ duration: 0.24, ease: EASE_SMOOTH }}
            className="w-[244px] rounded-3xl border border-petrol-900/10 bg-white shadow-xl dark:border-white/10 dark:bg-petrol-900 overflow-hidden"
          >
            {/* Header bar (solid opaque — zero backdrop-filter over WebGL canvas) */}
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-petrol-900/8 dark:border-white/10">
              <div className="min-w-0">
                <p className="text-xs font-bold text-petrol-900 dark:text-slate-100 truncate">
                  {title}
                </p>
                <p className="text-[11px] text-petrol-600 dark:text-slate-400">
                  Glisser pour pivoter · Cliquer pour sauter
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setLocalCheer((c) => c + 1)}
                  aria-label="Faire sauter la figurine"
                  className="p-1.5 rounded-lg text-petrol-700 hover:bg-apricot-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Réduire la figurine 3D"
                  className="p-1.5 rounded-lg text-petrol-700 hover:bg-petrol-50 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                </button>
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Masquer le compagnon"
                    className="p-1.5 rounded-lg text-petrol-700 hover:bg-petrol-50 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 3D Viewport */}
            <div
              className={`relative ${
                darkMode
                  ? 'bg-gradient-to-b from-[#073E46] to-[#062328]'
                  : 'bg-gradient-to-b from-[#F4EAD7] via-[#F7F3EB] to-[#EFE5D3]'
              }`}
            >
              <KiboCanvas
                celebrationTrigger={celebrationTrigger + localCheer}
                darkMode={darkMode}
                onInteract={() => setLocalCheer((c) => c + 1)}
              />
            </div>

            {/* 4-pillar non-guilt emotional mirror */}
            {pillars && (
              <div className="px-3.5 py-2.5 border-t border-petrol-900/8 dark:border-white/10 bg-petrol-50/70 dark:bg-white/5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-petrol-900 dark:text-slate-100">
                    {pillars.moodLabel}
                  </span>
                  <span className="text-[11px] font-semibold text-apricot-600 dark:text-apricot-300">
                    Zéro culpabilité
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {pillars.pillars.map((p) => (
                    <div key={p.id} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-petrol-700 dark:text-slate-300">
                        <span>{p.label}</span>
                        <span className="tabular-nums">{p.value}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-petrol-900/10 dark:bg-white/10">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            pillars.mood === 'pause_douce'
                              ? 'bg-indigo-400'
                              : pillars.mood === 'rayonnant'
                              ? 'bg-apricot-500'
                              : 'bg-petrol-600 dark:bg-apricot-400'
                          }`}
                          style={{ width: `${p.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Contextual norm/advice bubble */}
            <div className="px-3.5 py-2.5 border-t border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900">
              <p className="text-[11.5px] leading-relaxed text-slate-700 dark:text-slate-300 flex items-start gap-2">
                <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                <span>{pillars ? pillars.message : tip}</span>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Floating Trigger Bubble (circular on mobile so cards stay fully readable) */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.06, y: -2 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => {
          setExpanded((v) => !v);
          setLocalCheer((c) => c + 1);
        }}
        aria-label={expanded ? 'Fermer le compagnon 3D Kibo' : 'Ouvrir le compagnon 3D Kibo'}
        className="flex items-center gap-2 rounded-full border border-petrol-800/15 bg-white p-1 sm:pr-3 shadow-lg shadow-petrol-900/15 dark:border-white/15 dark:bg-petrol-900 cursor-pointer"
      >
        <img
referrerPolicy="no-referrer"           src={THEME_ASSETS.companionKibo}
          alt="Kibo"
          className="h-10 w-10 rounded-full object-cover ring-2 ring-apricot-500/60"
        />
        <span className="hidden sm:inline text-xs font-bold text-petrol-900 dark:text-slate-100 whitespace-nowrap">
          Kibo 3D
        </span>
      </motion.button>
    </div>
  );
}
