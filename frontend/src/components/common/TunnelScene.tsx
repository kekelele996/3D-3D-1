import { useEffect, useRef } from "react";
import * as THREE from "three";

export function TunnelScene() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101713);

    const camera = new THREE.PerspectiveCamera(46, host.clientWidth / host.clientHeight, 0.1, 100);
    camera.position.set(6, 4.2, 8);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    host.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xcbd7bd, 1.5));
    const key = new THREE.DirectionalLight(0xffdf9b, 2.8);
    key.position.set(4, 7, 5);
    scene.add(key);

    const tunnel = new THREE.Mesh(
      new THREE.BoxGeometry(9, 2.4, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x6f7d72, roughness: 0.78, metalness: 0.15, transparent: true, opacity: 0.28 })
    );
    scene.add(tunnel);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(9.4, 0.12, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x2b3a31, roughness: 0.9 })
    );
    floor.position.y = -1.25;
    scene.add(floor);

    const pipeMaterials = [
      new THREE.MeshStandardMaterial({ color: 0x4aa3df, roughness: 0.42 }),
      new THREE.MeshStandardMaterial({ color: 0xf2b84b, roughness: 0.36 }),
      new THREE.MeshStandardMaterial({ color: 0x6bc17a, roughness: 0.4 })
    ];
    [-0.7, 0, 0.7].forEach((z, index) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 8.8, 24), pipeMaterials[index]);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(0, 0.48 - index * 0.45, z);
      scene.add(pipe);
    });

    const routeMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x7ad7ff, emissiveIntensity: 0.7 });
    for (let i = 0; i < 9; i += 1) {
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.08, 18, 18), routeMaterial);
      marker.position.set(-4 + i, -0.88, Math.sin(i * 0.7) * 0.45);
      scene.add(marker);
    }

    const alarmMaterial = new THREE.MeshStandardMaterial({ color: 0xff4d3d, emissive: 0xff1600, emissiveIntensity: 1.2 });
    const alarm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 32, 32), alarmMaterial);
    alarm.position.set(2.8, 0.9, -0.72);
    scene.add(alarm);

    const grid = new THREE.GridHelper(10, 10, 0x6f7d72, 0x334238);
    grid.position.y = -1.18;
    scene.add(grid);

    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      scene.rotation.y += 0.0035;
      alarm.scale.setScalar(1 + Math.sin(Date.now() / 220) * 0.18);
      renderer.render(scene, camera);
    };
    animate();

    const resize = () => {
      if (!host) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    };
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      renderer.dispose();
      host.removeChild(renderer.domElement);
    };
  }, []);

  return <div className="tunnel-scene" ref={hostRef} aria-label="3D 地下管廊巡检沙盘画布" />;
}
