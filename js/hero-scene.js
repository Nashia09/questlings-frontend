// The hero's one real 3D moment (three.js; TresJS is a Vue wrapper around the same library).
// A Volt clay knot with a frosted glass orb, a matte black cube and an Ultraviolet ring,
// a soft key light, an Ultraviolet rim light and a studio environment map for reflections.
// Loaded on demand by hero-section.js; the static render is shown until this is ready.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createHeroScene(container, { reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // cap the pixel ratio at 2
  // Neutral tone mapping keeps Volt saturated (AgX washes it towards pale green on screen).
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 9.6);

  // Lighting: one soft key light, an Ultraviolet rim light from behind, a little fill.
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(3, 4, 5);
  const rim = new THREE.DirectionalLight(0x8b5cff, 7);
  rim.position.set(-4, 2, -5);
  const rim2 = new THREE.PointLight(0x8b5cff, 30, 12);
  rim2.position.set(2.5, -2, -2.5);
  scene.add(key, rim, rim2, new THREE.HemisphereLight(0xffffff, 0x0a0a0b, 0.35));

  const group = new THREE.Group();
  scene.add(group);

  // Volt clay: soft, slightly velvety, with a little clearcoat for highlights
  const voltClay = new THREE.MeshPhysicalMaterial({
    color: 0xd2ff00,
    roughness: 0.42,
    sheen: 0.6,
    sheenColor: new THREE.Color(0xf2ffb3),
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
  });

  // Frosted glass that picks up the colours around it
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transmission: 1,
    roughness: 0.18,
    thickness: 0.9,
    ior: 1.5,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
  });

  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.15, 0.36, 300, 48, 2, 3), voltClay);
  group.add(knot);

  const cube = new THREE.Mesh(
    new RoundedBoxGeometry(0.62, 0.62, 0.62, 8, 0.16),
    new THREE.MeshPhysicalMaterial({ color: 0x141416, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.3 }),
  );
  cube.position.set(1.85, 1.35, 0.6);

  const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.42, 96, 96), glass);
  pebble.position.set(-1.9, -1.35, 0.9);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.12, 48, 96),
    new THREE.MeshPhysicalMaterial({ color: 0x8b5cff, roughness: 0.25, clearcoat: 1, metalness: 0.1 }),
  );
  ring.position.set(-1.85, 1.5, -0.2);

  const satellites = [cube, pebble, ring];
  scene.add(...satellites);

  // ---------- Sizing ----------

  function resize() {
    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  // ---------- Inputs: mouse tilt and scroll progress ----------

  const tilt = { x: 0, y: 0 };
  const tiltNow = { x: 0, y: 0 };
  let progress = 0;

  // ---------- Loop ----------

  const clock = new THREE.Clock();
  let frame = null;
  let visible = true;

  function render() {
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    tiltNow.x += (tilt.x - tiltNow.x) * 0.06;
    tiltNow.y += (tilt.y - tiltNow.y) * 0.06;

    group.rotation.x = 0.35 + tiltNow.y * 0.4 + progress * 1.2;
    group.rotation.y = t * 0.25 + tiltNow.x * 0.6 + progress * Math.PI;
    group.position.y = Math.sin(t * 0.8) * 0.08;
    knot.rotation.z = t * 0.1;

    satellites.forEach((mesh, i) => {
      mesh.rotation.x = t * (0.4 + i * 0.1);
      mesh.rotation.y = t * (0.3 + i * 0.12);
      mesh.position.y += Math.sin(t * 1.1 + i * 2) * 0.0015;
    });

    renderer.render(scene, camera);
  }

  function loop() {
    render();
    frame = requestAnimationFrame(loop);
  }

  function start() {
    if (frame === null && visible && !document.hidden && !reducedMotion) frame = requestAnimationFrame(loop);
  }

  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }

  // Pause rendering when the scene is off-screen or the tab is hidden.
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? start() : stop();
  });
  visibilityObserver.observe(container);
  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVisibility);

  resize();
  start();

  return {
    canvas: renderer.domElement,
    setTilt(x, y) {
      tilt.x = x;
      tilt.y = y;
      if (reducedMotion) render();
    },
    setProgress(p) {
      progress = p;
      if (reducedMotion) render();
    },
    dispose() {
      stop();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) object.material.dispose();
      });
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
