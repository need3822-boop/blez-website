import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export const Hero3DCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasWebGL, setHasWebGL] = useState(true);

  useEffect(() => {
    if (!containerRef.current) return;

    // Check WebGL support
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setHasWebGL(false);
        return;
      }
    } catch {
      setHasWebGL(false);
      return;
    }

    const container = containerRef.current;
    const width = container.clientWidth || 500;
    const height = container.clientHeight || 500;

    // Scene
    const scene = new THREE.Scene();

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 7);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x06b6d4, 3); // Cyan
    keyLight.position.set(5, 5, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf59e0b, 3); // Amber
    rimLight.position.set(-5, -3, -4);
    scene.add(rimLight);

    const pointLight = new THREE.PointLight(0xec4899, 2, 10);
    pointLight.position.set(0, 3, 2);
    scene.add(pointLight);

    // BLEZ Hero Object Group (Sculpted Cyber Kinetic Monolith)
    const monolithGroup = new THREE.Group();
    scene.add(monolithGroup);

    // Core Monolith Body (Beveled metallic chamfered core)
    const coreGeo = new THREE.BoxGeometry(1.8, 2.6, 0.7);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.9,
      roughness: 0.15,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
      reflectivity: 0.9,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    monolithGroup.add(coreMesh);

    // Inner Glowing Core (Cyan laser energy core)
    const laserCoreGeo = new THREE.CylinderGeometry(0.3, 0.3, 2.2, 32);
    const laserCoreMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.5,
      roughness: 0.2,
    });
    const laserCore = new THREE.Mesh(laserCoreGeo, laserCoreMat);
    laserCore.rotation.z = Math.PI / 6;
    monolithGroup.add(laserCore);

    // Outer Orbiting Gyro Ring 1 (Amber Gold titanium band)
    const ring1Geo = new THREE.TorusGeometry(2.1, 0.04, 16, 100);
    const ring1Mat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.95,
      roughness: 0.2,
      emissive: 0x78350f,
      emissiveIntensity: 0.4,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    monolithGroup.add(ring1);

    // Outer Orbiting Gyro Ring 2 (Cyber Chrome band)
    const ring2Geo = new THREE.TorusGeometry(2.4, 0.03, 16, 100);
    const ring2Mat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 1.0,
      roughness: 0.1,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    monolithGroup.add(ring2);

    // Particle Cloud (Floating kinetic ambient specs)
    const particlesCount = 200;
    const posArray = new Float32Array(particlesCount * 3);
    for (let i = 0; i < particlesCount * 3; i += 3) {
      posArray[i] = (Math.random() - 0.5) * 10;
      posArray[i + 1] = (Math.random() - 0.5) * 10;
      posArray[i + 2] = (Math.random() - 0.5) * 10;
    }
    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const particlesMat = new THREE.PointsMaterial({
      size: 0.03,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.6,
    });
    const particleCloud = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particleCloud);

    // Mouse Parallax & Interaction
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      targetX = x * 1.5;
      targetY = y * 1.5;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Resize Observer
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

    // Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Smooth mouse damping
      currentX += (targetX - currentX) * 0.05;
      currentY += (targetY - currentY) * 0.05;

      monolithGroup.rotation.y = elapsedTime * 0.3 + currentX * 1.2;
      monolithGroup.rotation.x = Math.sin(elapsedTime * 0.5) * 0.15 + currentY * 0.8;
      monolithGroup.position.y = Math.sin(elapsedTime * 1.2) * 0.12;

      ring1.rotation.x = elapsedTime * 0.6;
      ring1.rotation.y = elapsedTime * 0.4;
      ring2.rotation.y = -elapsedTime * 0.5;
      ring2.rotation.z = elapsedTime * 0.3;

      laserCore.rotation.y = elapsedTime * 2.0;

      particleCloud.rotation.y = elapsedTime * 0.05;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      renderer.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      laserCoreGeo.dispose();
      laserCoreMat.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
    };
  }, []);

  if (!hasWebGL) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-neutral-900 via-neutral-950 to-neutral-900 rounded-2xl border border-neutral-800 p-8 text-center">
        <div className="space-y-4">
          <div className="w-20 h-20 mx-auto rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-mono text-2xl font-bold">
            BLZ
          </div>
          <p className="text-sm text-neutral-400 font-mono">Original Bangladeshi Hardware Architecture</p>
        </div>
      </div>
    );
  }

  return (
    <div id="blez-hero-3d-container" className="relative w-full h-[380px] sm:h-[460px] lg:h-[540px] flex items-center justify-center">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <div className="absolute bottom-4 right-4 pointer-events-none px-3 py-1.5 rounded-full bg-neutral-900/80 backdrop-blur-md border border-neutral-800 text-[11px] font-mono text-neutral-400 flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
        Interactive BLEZ Monolith
      </div>
    </div>
  );
};
