import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCw, Eye, Layers, Sparkles, RefreshCw } from 'lucide-react';

interface Product3DViewerProps {
  modelType?: string;
  primaryColor?: string;
  productName: string;
}

export const Product3DViewer: React.FC<Product3DViewerProps> = ({
  modelType = 'cyber_cube',
  primaryColor = '#06b6d4',
  productName,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [exploded, setExploded] = useState(false);
  const [activeColor, setActiveColor] = useState(primaryColor);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const materialsRef = useRef<THREE.MeshStandardMaterial[]>([]);

  useEffect(() => {
    setActiveColor(primaryColor);
  }, [primaryColor]);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(0, 0, 5.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(4, 4, 4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 1.8);
    fillLight.position.set(-4, -2, -3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf59e0b, 1.5);
    rimLight.position.set(0, -4, 2);
    scene.add(rimLight);

    // Build Product Geometry based on modelType
    const modelGroup = new THREE.Group();
    modelGroupRef.current = modelGroup;
    scene.add(modelGroup);

    materialsRef.current = [];

    const hexColor = new THREE.Color(activeColor);

    const primaryMat = new THREE.MeshPhysicalMaterial({
      color: hexColor,
      metalness: 0.85,
      roughness: 0.2,
      clearcoat: 0.7,
      wireframe: wireframe,
    });
    materialsRef.current.push(primaryMat as any);

    const metalDarkMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.95,
      roughness: 0.15,
      wireframe: wireframe,
    });
    materialsRef.current.push(metalDarkMat);

    const glowMat = new THREE.MeshStandardMaterial({
      color: hexColor,
      emissive: hexColor,
      emissiveIntensity: 1.5,
      roughness: 0.3,
      wireframe: wireframe,
    });
    materialsRef.current.push(glowMat);

    if (modelType === 'audio_pod') {
      // TWS Earbuds & Charging Case Chassis
      const caseBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.0, 0.9, 32), primaryMat);
      caseBase.position.y = -0.3;
      modelGroup.add(caseBase);

      const caseLid = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.4, 32), metalDarkMat);
      caseLid.position.y = 0.4;
      caseLid.name = 'lid';
      modelGroup.add(caseLid);

      const bud1 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), glowMat);
      bud1.position.set(-0.4, 0.3, 0);
      bud1.name = 'bud1';
      modelGroup.add(bud1);

      const bud2 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), glowMat);
      bud2.position.set(0.4, 0.3, 0);
      bud2.name = 'bud2';
      modelGroup.add(bud2);
    } else if (modelType === 'smart_watch') {
      // Cyber Watch Dial & Bezel
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.3, 40), primaryMat);
      dial.rotation.x = Math.PI / 2;
      modelGroup.add(dial);

      const screen = new THREE.Mesh(new THREE.CircleGeometry(1.05, 32), glowMat);
      screen.position.z = 0.16;
      modelGroup.add(screen);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.4, 16), metalDarkMat);
      crown.rotation.z = Math.PI / 2;
      crown.position.set(1.3, 0, 0);
      modelGroup.add(crown);

      const strapTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 0.15), metalDarkMat);
      strapTop.position.set(0, 1.4, 0);
      strapTop.name = 'strapTop';
      modelGroup.add(strapTop);

      const strapBottom = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 0.15), metalDarkMat);
      strapBottom.position.set(0, -1.4, 0);
      strapBottom.name = 'strapBottom';
      modelGroup.add(strapBottom);
    } else if (modelType === 'speaker_cylinder') {
      // 360 Acoustic Speaker
      const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.2, 32), primaryMat);
      modelGroup.add(cylinder);

      const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.2, 32), metalDarkMat);
      topCap.position.y = 1.15;
      topCap.name = 'topCap';
      modelGroup.add(topCap);

      const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.05, 16, 40), glowMat);
      ringGlow.position.y = 0.9;
      ringGlow.rotation.x = Math.PI / 2;
      modelGroup.add(ringGlow);
    } else if (modelType === 'drone_cyber') {
      // Drone Body & Quad Rotors
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.6), primaryMat);
      modelGroup.add(body);

      const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), glowMat);
      gimbal.position.set(0, -0.2, 0.9);
      modelGroup.add(gimbal);

      const rotorCoords = [
        [-1.2, 0.1, -1.0],
        [1.2, 0.1, -1.0],
        [-1.2, 0.1, 1.0],
        [1.2, 0.1, 1.0],
      ];
      rotorCoords.forEach((coord, idx) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 1.2), metalDarkMat);
        arm.position.set(coord[0] * 0.5, 0, coord[2] * 0.5);
        modelGroup.add(arm);

        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 16), glowMat);
        blade.position.set(coord[0], 0.2, coord[2]);
        blade.name = `rotor_${idx}`;
        modelGroup.add(blade);
      });
    } else {
      // Cybernetic Geometric Monolith (Default / Tactical Apparel / Power Hub)
      const baseCube = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 1.2), primaryMat);
      modelGroup.add(baseCube);

      const corePillar = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 2.2, 24), glowMat);
      corePillar.position.x = 0;
      corePillar.name = 'corePillar';
      modelGroup.add(corePillar);

      const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.04, 16, 60), metalDarkMat);
      ringOuter.rotation.x = Math.PI / 3;
      modelGroup.add(ringOuter);
    }

    // Drag Orbit Controls
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging || !modelGroup) return;
      const deltaX = e.clientX - prevMouseX;
      const deltaY = e.clientY - prevMouseY;
      modelGroup.rotation.y += deltaX * 0.01;
      modelGroup.rotation.x += deltaY * 0.01;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    // Resize
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newW, height: newH } = entry.contentRect;
        if (newW > 0 && newH > 0) {
          camera.aspect = newW / newH;
          camera.updateProjectionMatrix();
          renderer.setSize(newW, newH);
        }
      }
    });
    resizeObserver.observe(container);

    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const time = clock.getElapsedTime();

      if (autoRotate && !isDragging && modelGroup) {
        modelGroup.rotation.y += delta * 0.6;
      }

      // Exploded View Lerping
      if (modelGroup) {
        const targetOffset = exploded ? 1.0 : 0.0;
        modelGroup.children.forEach((child) => {
          if (child.name === 'lid') {
            child.position.y = THREE.MathUtils.lerp(child.position.y, exploded ? 1.2 : 0.4, 0.1);
          } else if (child.name === 'bud1') {
            child.position.y = THREE.MathUtils.lerp(child.position.y, exploded ? 1.0 : 0.3, 0.1);
            child.position.x = THREE.MathUtils.lerp(child.position.x, exploded ? -0.8 : -0.4, 0.1);
          } else if (child.name === 'bud2') {
            child.position.y = THREE.MathUtils.lerp(child.position.y, exploded ? 1.0 : 0.3, 0.1);
            child.position.x = THREE.MathUtils.lerp(child.position.x, exploded ? 0.8 : 0.4, 0.1);
          } else if (child.name === 'strapTop') {
            child.position.y = THREE.MathUtils.lerp(child.position.y, exploded ? 2.2 : 1.4, 0.1);
          } else if (child.name === 'strapBottom') {
            child.position.y = THREE.MathUtils.lerp(child.position.y, exploded ? -2.2 : -1.4, 0.1);
          } else if (child.name?.startsWith('rotor')) {
            child.rotation.y += 0.2;
          }
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      renderer.dispose();
    };
  }, [modelType, activeColor, wireframe, exploded, autoRotate]);

  return (
    <div className="relative w-full h-[360px] sm:h-[440px] bg-gradient-to-b from-neutral-900/60 to-neutral-950/90 rounded-2xl border border-neutral-800/80 overflow-hidden flex flex-col items-center justify-center select-none">
      {/* 3D Canvas */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Control Bar Overlay */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
        <div className="px-3 py-1 rounded-full bg-neutral-950/80 backdrop-blur-md border border-neutral-800 text-[11px] font-mono text-cyan-400 flex items-center gap-1.5 pointer-events-auto">
          <Sparkles className="w-3 h-3" />
          <span>3D BLEZ Interactive View</span>
        </div>

        {/* Color Palette Selector */}
        <div className="flex items-center gap-1.5 p-1 rounded-full bg-neutral-950/80 backdrop-blur-md border border-neutral-800 pointer-events-auto">
          {[primaryColor, '#06b6d4', '#f59e0b', '#ec4899', '#10b981', '#ffffff'].map((c, i) => (
            <button
              key={i}
              onClick={() => setActiveColor(c)}
              className={`w-5 h-5 rounded-full border transition-all ${
                activeColor === c ? 'scale-110 border-white ring-1 ring-white/50' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
              style={{ backgroundColor: c }}
              title={`Switch 3D finish ${c}`}
            />
          ))}
        </div>
      </div>

      {/* Bottom Toolset */}
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none">
        <div className="text-[11px] font-mono text-neutral-400 bg-neutral-950/70 backdrop-blur-md px-2.5 py-1 rounded-lg border border-neutral-800/60">
          Drag to rotate 360°
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={() => setAutoRotate(!autoRotate)}
            className={`p-2 rounded-xl text-xs font-mono border backdrop-blur-md transition-colors flex items-center gap-1.5 ${
              autoRotate ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-neutral-900/80 text-neutral-400 border-neutral-800 hover:text-white'
            }`}
            title="Toggle Auto Spin"
          >
            <RotateCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin' : ''}`} style={{ animationDuration: '8s' }} />
            <span className="hidden sm:inline">Spin</span>
          </button>

          <button
            onClick={() => setWireframe(!wireframe)}
            className={`p-2 rounded-xl text-xs font-mono border backdrop-blur-md transition-colors flex items-center gap-1.5 ${
              wireframe ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-neutral-900/80 text-neutral-400 border-neutral-800 hover:text-white'
            }`}
            title="Toggle Wireframe Architecture"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Wireframe</span>
          </button>

          <button
            onClick={() => setExploded(!exploded)}
            className={`p-2 rounded-xl text-xs font-mono border backdrop-blur-md transition-colors flex items-center gap-1.5 ${
              exploded ? 'bg-pink-500/20 text-pink-300 border-pink-500/40' : 'bg-neutral-900/80 text-neutral-400 border-neutral-800 hover:text-white'
            }`}
            title="Explode Component Architecture"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{exploded ? 'Assemble' : 'Explode'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
