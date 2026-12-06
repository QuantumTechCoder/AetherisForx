import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ThreeOrbProps {
  running: boolean;
  theme: 'dark' | 'light';
}

export function ThreeOrb({ running, theme }: ThreeOrbProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const runningRef = useRef(running);
  runningRef.current = running;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50
    );
    camera.position.z = 5.2;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const color = theme === 'dark' ? 0xffffff : 0x000000;

    // Minimalist wireframe icosahedron
    const icoGeo = new THREE.IcosahedronGeometry(1.55, 1);
    const icoMat = new THREE.MeshBasicMaterial({
      color,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    const orb = new THREE.Mesh(icoGeo, icoMat);
    scene.add(orb);

    // Sparse 150-point particle halo
    const count = 150;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 2.1 + Math.random() * 0.9;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const ptsGeo = new THREE.BufferGeometry();
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const ptsMat = new THREE.PointsMaterial({
      color,
      size: 0.025,
      transparent: true,
      opacity: 0.35,
    });
    const particles = new THREE.Points(ptsGeo, ptsMat);
    scene.add(particles);

    let rafId = 0;
    let lastFrame = 0;
    const frameInterval = 1000 / 30; // Capped 30fps

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || now - lastFrame < frameInterval) return;
      lastFrame = now;

      const speed = runningRef.current ? 0.0045 : 0.0012;
      orb.rotation.y += speed;
      orb.rotation.x += speed * 0.5;
      particles.rotation.y -= speed * 0.6;

      if (runningRef.current) {
        const pulse = 1 + Math.sin(now * 0.0015) * 0.04;
        orb.scale.set(pulse, pulse, pulse);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      icoGeo.dispose();
      icoMat.dispose();
      ptsGeo.dispose();
      ptsMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theme]);

  return <div ref={containerRef} className="three-canvas-layer" aria-hidden="true" />;
}
