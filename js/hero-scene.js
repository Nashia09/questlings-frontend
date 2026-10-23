// The 3D archipelago in the hero: one floating island per skill world.
// This is an ES module, loaded on demand by the hero-section component, so three.js
// is only downloaded when the hero is on screen.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const COLORS = {
  ink: 0x25233a,
  white: 0xffffff,
  purple: 0x6554d9,
  depth: 0x4636a8,
  sun: 0xffd76a,
  coral: 0xff7a59,
  teal: 0x1fa7a8,
  green: 0x2fa36b,
  wood: 0xc98a4b,
  rock: 0xe4def3,
  snow: 0xf7f5fc,
};

// Where each island floats, and the colour of its grassy top.
const ISLANDS = {
  inventor: { position: [-2.15, 0.85, -0.6], top: 0xb9aeff },
  rhythm: { position: [0, 1.35, -1.3], top: 0x8fd6d8 },
  discovery: { position: [2.15, 0.9, -0.6], top: 0x8fd9b0 },
  creator: { position: [-1.15, -0.95, 1.0], top: 0xffb59a },
  champion: { position: [1.2, -0.9, 1.0], top: 0xffc273 },
};

// Width of the whole archipelago in scene units; used to fit it into narrow screens.
const ARCHIPELAGO_WIDTH = 6.6;

function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, metalness: 0, ...extra });
}

function mesh(geometry, color, position = [0, 0, 0], extra) {
  const m = new THREE.Mesh(geometry, material(color, extra));
  m.position.set(...position);
  return m;
}

// ---------- Island landmarks ----------

function robot() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12).rotateZ(Math.PI / 2), COLORS.depth, [-0.17, 0.2, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12).rotateZ(Math.PI / 2), COLORS.depth, [0.17, 0.2, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.46, 0.4, 0.32), COLORS.purple, [0, 0.45, 0]));
  g.add(mesh(new THREE.SphereGeometry(0.07, 12, 8), COLORS.sun, [0, 0.47, 0.17]));
  g.add(mesh(new THREE.BoxGeometry(0.52, 0.38, 0.38), COLORS.white, [0, 0.86, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.06, 0.16, 0.12), COLORS.coral, [-0.29, 0.86, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.06, 0.16, 0.12), COLORS.coral, [0.29, 0.86, 0]));
  g.add(mesh(new THREE.SphereGeometry(0.055, 10, 8), COLORS.ink, [-0.11, 0.9, 0.19]));
  g.add(mesh(new THREE.SphereGeometry(0.055, 10, 8), COLORS.ink, [0.11, 0.9, 0.19]));
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 6), COLORS.ink, [0, 1.13, 0]));
  g.add(mesh(new THREE.SphereGeometry(0.07, 12, 8), COLORS.sun, [0, 1.24, 0], { emissive: COLORS.sun, emissiveIntensity: 0.4 }));
  // A raised arm, waving
  const arm = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 6), COLORS.purple, [0.3, 0.6, 0]);
  arm.rotation.z = -0.7;
  g.add(arm);
  g.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), COLORS.sun, [0.42, 0.73, 0]));
  return g;
}

function paintPalette() {
  const g = new THREE.Group();
  const palette = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 20), COLORS.white, [0, 0.12, 0]);
  palette.scale.set(1.15, 1, 0.85);
  g.add(palette);
  [[COLORS.purple, -0.24, -0.1], [COLORS.coral, 0, -0.22], [COLORS.teal, 0.24, -0.08], [COLORS.sun, -0.12, 0.16]].forEach(
    ([color, x, z]) => g.add(mesh(new THREE.SphereGeometry(0.08, 10, 8), color, [x, 0.17, z])),
  );
  const brush = new THREE.Group();
  brush.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 8), COLORS.purple, [0, 0.35, 0]));
  brush.add(mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.1, 8), 0xdddde8, [0, 0.03, 0]));
  brush.add(mesh(new THREE.ConeGeometry(0.055, 0.18, 8).rotateX(Math.PI), COLORS.coral, [0, -0.1, 0]));
  brush.position.set(0.3, 0.42, 0.12);
  brush.rotation.z = 0.6;
  g.add(brush);
  return g;
}

function drum() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.42, 20), COLORS.teal, [0, 0.27, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.04, 20), COLORS.white, [0, 0.5, 0]));
  g.add(mesh(new THREE.TorusGeometry(0.36, 0.03, 6, 20).rotateX(Math.PI / 2), COLORS.sun, [0, 0.07, 0]));
  g.add(mesh(new THREE.TorusGeometry(0.36, 0.03, 6, 20).rotateX(Math.PI / 2), COLORS.sun, [0, 0.48, 0]));
  [[-0.5, 1], [0.5, -1]].forEach(([tilt, side]) => {
    const stick = new THREE.Group();
    stick.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6), COLORS.wood, [0, 0.3, 0]));
    stick.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), COLORS.white, [0, 0.62, 0]));
    stick.position.set(side * -0.05, 0.5, 0.1);
    stick.rotation.z = tilt;
    g.add(stick);
  });
  return g;
}

function musicNote(color) {
  const g = new THREE.Group();
  const head = mesh(new THREE.SphereGeometry(0.1, 12, 8), color);
  head.scale.set(1.25, 0.9, 0.9);
  g.add(head);
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), COLORS.ink, [0.11, 0.18, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.14, 0.05, 0.03), COLORS.ink, [0.17, 0.34, 0]));
  return g;
}

function mountains() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.ConeGeometry(0.42, 0.95, 6), 0xffd9a8, [-0.12, 0.47, -0.05]));
  g.add(mesh(new THREE.ConeGeometry(0.17, 0.38, 6), COLORS.snow, [-0.12, 0.77, -0.05]));
  g.add(mesh(new THREE.ConeGeometry(0.3, 0.6, 6), 0xffc98a, [0.32, 0.3, 0.12]));
  g.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), COLORS.ink, [-0.12, 1.12, -0.05]));
  const flag = new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.26, -0.07, 0), new THREE.Vector3(0, -0.14, 0)]),
    new THREE.MeshStandardMaterial({ color: COLORS.coral, side: THREE.DoubleSide, flatShading: true }),
  );
  flag.geometry.computeVertexNormals();
  flag.position.set(-0.11, 1.29, -0.05);
  g.add(flag);
  const ball = mesh(new THREE.IcosahedronGeometry(0.11, 1), COLORS.white, [0.35, 0.11, 0.38]);
  g.add(ball);
  return g;
}

function forest() {
  const g = new THREE.Group();
  const tree = (x, z, size) => {
    g.add(mesh(new THREE.CylinderGeometry(0.06 * size, 0.08 * size, 0.36 * size, 6), COLORS.wood, [x, 0.18 * size, z]));
    g.add(mesh(new THREE.IcosahedronGeometry(0.34 * size, 0), COLORS.green, [x, 0.55 * size, z]));
  };
  tree(-0.1, -0.05, 1.15);
  tree(0.35, -0.2, 0.75);
  // A little stack of books and a glowing lantern
  g.add(mesh(new THREE.BoxGeometry(0.28, 0.06, 0.2), COLORS.coral, [-0.38, 0.03, 0.3]));
  g.add(mesh(new THREE.BoxGeometry(0.24, 0.06, 0.18), COLORS.purple, [-0.37, 0.09, 0.3]));
  g.add(mesh(new THREE.BoxGeometry(0.1, 0.14, 0.1), COLORS.sun, [0.32, 0.07, 0.32], { emissive: COLORS.sun, emissiveIntensity: 0.6 }));
  return g;
}

const LANDMARKS = { inventor: robot, creator: paintPalette, rhythm: drum, champion: mountains, discovery: forest };

// ---------- Island ----------

function buildIsland(key, settings) {
  const island = new THREE.Group();
  island.userData.key = key;

  const top = mesh(new THREE.CylinderGeometry(0.95, 0.9, 0.22, 9), settings.top, [0, 0, 0]);
  const rock = mesh(new THREE.ConeGeometry(0.9, 1.15, 9).rotateX(Math.PI), COLORS.rock, [0, -0.68, 0]);
  island.add(top, rock);

  // A few pebbles so the islands feel lived-in
  [[0.62, 0.35], [-0.55, 0.5], [0.15, -0.68]].forEach(([x, z], i) => {
    const pebble = mesh(new THREE.DodecahedronGeometry(0.07 + i * 0.02, 0), COLORS.rock, [x, 0.13, z]);
    island.add(pebble);
  });

  const landmark = LANDMARKS[key]();
  landmark.position.y = 0.11;
  island.add(landmark);

  if (key === 'rhythm') {
    const noteA = musicNote(COLORS.purple);
    const noteB = musicNote(COLORS.coral);
    noteA.position.set(-0.6, 1.0, 0.1);
    noteB.position.set(0.62, 1.2, 0);
    island.add(noteA, noteB);
    island.userData.notes = [noteA, noteB];
  }

  island.position.set(...settings.position);
  island.userData.base = island.position.clone();
  island.userData.phase = Math.random() * Math.PI * 2;
  island.userData.scale = 1;
  return island;
}

// Soft round dot texture for the sparkles.
function sparkleTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.4, 'rgba(255,255,255,0.8)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function buildSparkles(count) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 10;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 6 + 0.4;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ color: COLORS.sun, size: 0.12, map: sparkleTexture(), transparent: true, depthWrite: false }),
  );
  return points;
}

/**
 * Builds the scene inside `container`.
 * options.labels    { inventor: HTMLElement, ... } kept positioned under each island
 * options.onSelect  called with a world key when an island is clicked
 * Returns { highlight(key), dispose() }.
 */
export function createHeroScene(container, { labels = {}, onSelect = () => {} } = {}) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  const cameraHome = new THREE.Vector3(0, 1.3, 9.3);
  const lookAt = new THREE.Vector3(0, 0.15, 0);
  camera.position.copy(cameraHome);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xffe6db, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(4, 7, 6);
  scene.add(sun);

  const archipelago = new THREE.Group();
  scene.add(archipelago);
  const islands = Object.entries(ISLANDS).map(([key, settings]) => buildIsland(key, settings));
  archipelago.add(...islands);

  const sparkles = buildSparkles(window.innerWidth < 640 ? 50 : 110);
  scene.add(sparkles);

  // ---------- Sizing ----------

  let width = 1;
  let height = 1;

  function resize() {
    width = container.clientWidth || 1;
    height = container.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Shrink the archipelago on narrow screens so every island stays in view.
    const visibleHeight = 2 * cameraHome.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visibleWidth = visibleHeight * camera.aspect;
    archipelago.scale.setScalar(Math.min(1, (visibleWidth * 0.92) / ARCHIPELAGO_WIDTH));
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  // ---------- Pointer: parallax, hover and click ----------

  const pointer = new THREE.Vector2();
  const parallax = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  let hovered = null;

  function islandAt(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(islands, true)[0];
    let object = hit ? hit.object : null;
    while (object && !object.userData.key) object = object.parent;
    return object ? object.userData.key : null;
  }

  function onPointerMove(event) {
    const rect = container.getBoundingClientRect();
    parallax.set(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
    hovered = islandAt(event);
    container.style.cursor = hovered ? 'pointer' : '';
  }

  function onPointerLeave() {
    parallax.set(0, 0);
    hovered = null;
    container.style.cursor = '';
  }

  function onClick(event) {
    const key = islandAt(event);
    if (key) onSelect(key);
  }

  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerleave', onPointerLeave);
  container.addEventListener('click', onClick);

  // ---------- Animation ----------

  const clock = new THREE.Clock();
  const labelPoint = new THREE.Vector3();
  let frame = null;
  let visible = true;

  function positionLabels() {
    for (const island of islands) {
      const label = labels[island.userData.key];
      if (!label) continue;
      // A point just under the island, projected from 3D into the container's pixels.
      labelPoint.set(0, -0.55, 0);
      island.localToWorld(labelPoint);
      labelPoint.project(camera);
      const x = ((labelPoint.x + 1) / 2) * width;
      const y = ((1 - labelPoint.y) / 2) * height;
      label.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`;
      label.classList.toggle('is-active', hovered === island.userData.key);
    }
  }

  function render() {
    const t = reducedMotion ? 0 : clock.getElapsedTime();

    for (const island of islands) {
      const { base, phase } = island.userData;
      island.position.y = base.y + Math.sin(t * 0.9 + phase) * 0.09;
      island.rotation.y = Math.sin(t * 0.35 + phase) * 0.25;
      const target = hovered === island.userData.key ? 1.12 : 1;
      island.userData.scale += (target - island.userData.scale) * (reducedMotion ? 1 : 0.15);
      island.scale.setScalar(island.userData.scale);
      if (island.userData.notes) {
        island.userData.notes.forEach((note, i) => {
          note.position.y = (i ? 1.2 : 1.0) + Math.sin(t * 1.6 + i * 2) * 0.08;
          note.rotation.z = Math.sin(t * 1.2 + i) * 0.2;
        });
      }
    }

    if (!reducedMotion) {
      sparkles.rotation.y = t * 0.02;
      sparkles.position.y = Math.sin(t * 0.4) * 0.08;
      camera.position.x += (cameraHome.x + parallax.x * 0.7 - camera.position.x) * 0.05;
      camera.position.y += (cameraHome.y - parallax.y * 0.35 - camera.position.y) * 0.05;
    }
    camera.lookAt(lookAt);

    renderer.render(scene, camera);
    positionLabels();
  }

  function loop() {
    render();
    frame = requestAnimationFrame(loop);
  }

  function start() {
    if (frame === null && visible && !document.hidden) frame = requestAnimationFrame(loop);
  }

  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }

  // Don't spend battery animating a hero nobody can see.
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? start() : stop();
  });
  visibilityObserver.observe(container);
  const onVisibilityChange = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVisibilityChange);

  render();
  start();

  return {
    // Grow an island when its HTML label is hovered or focused.
    highlight(key) {
      hovered = key;
      if (reducedMotion) render();
    },

    dispose() {
      stop();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('click', onClick);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          if (object.material.map) object.material.map.dispose();
          object.material.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
