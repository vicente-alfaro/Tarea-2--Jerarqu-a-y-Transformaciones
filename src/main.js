import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import GUI from 'lil-gui';
import './styles.css';

const canvas = document.querySelector('#three-canvas');
const armBtn = document.querySelector('#armBtn');
const solarBtn = document.querySelector('#solarBtn');
const creatureBtn = document.querySelector('#creatureBtn');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 150);
camera.position.set(9, 6, 10);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enableRotate = true;
controls.enableZoom = true;
controls.enablePan = true;
controls.target.set(0, 1.5, 0);

const clock = new THREE.Clock();

let activeName = 'arm';
let activeScene = null;
let activeUpdate = () => {};

const gui = new GUI();
gui.title('Controles');

const armState = {
  auto: true,
  base: 0,
  shoulder: 25,
  elbow: -35,
  wrist: 20,
  fingerLeft: 18,
  fingerRight: -18
};

const solarState = {
  speed: 1
};

const armRefs = {};
const solarRefs = {
  planets: [],
  moons: []
};
const creatureRefs = {};

function clearGui() {
  gui.children.slice().forEach((child) => child.destroy());
}

function setActiveButton(name) {
  armBtn.classList.toggle('active', name === 'arm');
  solarBtn.classList.toggle('active', name === 'solar');
  creatureBtn.classList.toggle('active', name === 'creature');
}

function createMaterial(color, roughness = 0.55, metalness = 0.08) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function createGround(size = 22, color = 0x272b36) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    createMaterial(color, 0.85, 0.02)
  );

  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;

  return ground;
}

function addDefaultLights(scene, warm = false) {
  const hemisphereLight = new THREE.HemisphereLight(
    warm ? 0xfff5dc : 0xddeaff,
    warm ? 0x423321 : 0x222733,
    1.2
  );
  scene.add(hemisphereLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 2.5);
  directionalLight.position.set(6, 9, 5);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.set(2048, 2048);
  directionalLight.shadow.camera.left = -12;
  directionalLight.shadow.camera.right = 12;
  directionalLight.shadow.camera.top = 12;
  directionalLight.shadow.camera.bottom = -12;
  scene.add(directionalLight);
}

function makeBoxLink(length, thickness, color) {
  const link = new THREE.Mesh(
    new THREE.BoxGeometry(thickness, length, thickness),
    createMaterial(color, 0.48, 0.16)
  );
  link.position.y = length / 2;
  link.castShadow = true;
  link.receiveShadow = true;
  return link;
}

function makeJoint(radius, color) {
  const joint = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 32, 16),
    createMaterial(color, 0.38, 0.22)
  );
  joint.castShadow = true;
  joint.receiveShadow = true;
  return joint;
}

function createRoboticArmScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x161a23);

  addDefaultLights(scene, true);
  scene.add(createGround(24, 0x2c2a25));

  const baseMaterial = createMaterial(0x3f4a59, 0.4, 0.3);
  const accentA = 0xffcb77;
  const accentB = 0x77d4fc;

  const basePlatform = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.45, 48), baseMaterial);
  basePlatform.position.y = 0.225;
  basePlatform.castShadow = true;
  basePlatform.receiveShadow = true;
  scene.add(basePlatform);

  const basePivot = new THREE.Group();
  basePivot.position.y = 0.45;
  scene.add(basePivot);
  armRefs.basePivot = basePivot;

  const baseJoint = makeJoint(0.55, accentA);
  basePivot.add(baseJoint);

  const shoulderPivot = new THREE.Group();
  shoulderPivot.position.y = 0.25;
  basePivot.add(shoulderPivot);
  armRefs.shoulderPivot = shoulderPivot;

  const upperArm = makeBoxLink(2.6, 0.48, 0xffcb77);
  shoulderPivot.add(upperArm);

  const elbowPivot = new THREE.Group();
  elbowPivot.position.y = 2.6;
  shoulderPivot.add(elbowPivot);
  armRefs.elbowPivot = elbowPivot;
  elbowPivot.add(makeJoint(0.42, accentB));

  const forearm = makeBoxLink(2.2, 0.42, 0x77d4fc);
  elbowPivot.add(forearm);

  const wristPivot = new THREE.Group();
  wristPivot.position.y = 2.2;
  elbowPivot.add(wristPivot);
  armRefs.wristPivot = wristPivot;
  wristPivot.add(makeJoint(0.32, 0xf28482));

  const wristLink = makeBoxLink(0.9, 0.34, 0xf28482);
  wristPivot.add(wristLink);

  const palmPivot = new THREE.Group();
  palmPivot.position.y = 0.95;
  wristPivot.add(palmPivot);

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 0.55), createMaterial(0xf7ede2));
  palm.castShadow = true;
  palm.receiveShadow = true;
  palmPivot.add(palm);

  const leftFingerPivot = new THREE.Group();
  leftFingerPivot.position.set(-0.32, 0.05, 0);
  palmPivot.add(leftFingerPivot);
  armRefs.leftFingerPivot = leftFingerPivot;

  const rightFingerPivot = new THREE.Group();
  rightFingerPivot.position.set(0.32, 0.05, 0);
  palmPivot.add(rightFingerPivot);
  armRefs.rightFingerPivot = rightFingerPivot;

  const fingerMaterial = createMaterial(0x9dd9d2, 0.5, 0.12);

  const leftFinger = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.22), fingerMaterial);
  leftFinger.position.y = 0.45;
  leftFinger.castShadow = true;
  leftFinger.receiveShadow = true;
  leftFingerPivot.add(leftFinger);

  const rightFinger = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.22), fingerMaterial);
  rightFinger.position.y = 0.45;
  rightFinger.castShadow = true;
  rightFinger.receiveShadow = true;
  rightFingerPivot.add(rightFinger);

  return scene;
}

function applyArmRotations() {
  armRefs.basePivot.rotation.y = THREE.MathUtils.degToRad(armState.base);
  armRefs.shoulderPivot.rotation.z = THREE.MathUtils.degToRad(armState.shoulder);
  armRefs.elbowPivot.rotation.z = THREE.MathUtils.degToRad(armState.elbow);
  armRefs.wristPivot.rotation.z = THREE.MathUtils.degToRad(armState.wrist);
  armRefs.leftFingerPivot.rotation.z = THREE.MathUtils.degToRad(armState.fingerLeft);
  armRefs.rightFingerPivot.rotation.z = THREE.MathUtils.degToRad(armState.fingerRight);
}

function updateArm(t) {
  if (armState.auto) {
    armState.base = Math.sin(t * 0.65) * 38;
    armState.shoulder = 28 + Math.sin(t * 0.9) * 26;
    armState.elbow = -38 + Math.sin(t * 1.1 + 1.3) * 32;
    armState.wrist = Math.sin(t * 1.6 + 0.5) * 34;
    armState.fingerLeft = 15 + Math.sin(t * 2.2) * 15;
    armState.fingerRight = -armState.fingerLeft;
    gui.controllersRecursive().forEach((controller) => controller.updateDisplay());
  }

  applyArmRotations();
}

function createSolarScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050711);

  const ambient = new THREE.AmbientLight(0xffffff, 0.25);
  scene.add(ambient);

  const sunLight = new THREE.PointLight(0xfff2b0, 5, 80);
  sunLight.castShadow = true;
  scene.add(sunLight);

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.8, 64, 32),
    new THREE.MeshBasicMaterial({ color: 0xffcc55 })
  );
  scene.add(sun);
  solarRefs.sun = sun;

  const planetData = [
    {
      name: 'terracota',
      distance: 4.3,
      radius: 0.42,
      color: 0xc06c54,
      orbitSpeed: 0.75,
      rotationSpeed: 1.4,
      moons: [
        { distance: 0.9, radius: 0.13, color: 0xd6d1c4, orbitSpeed: 2.1 }
      ]
    },
    {
      name: 'oceano',
      distance: 6.4,
      radius: 0.62,
      color: 0x4ea8de,
      orbitSpeed: 0.46,
      rotationSpeed: 1.1,
      moons: [
        { distance: 1.05, radius: 0.14, color: 0xd9edf8, orbitSpeed: 1.7 },
        { distance: 1.35, radius: 0.1, color: 0x9fb3c8, orbitSpeed: 2.4 }
      ]
    },
    {
      name: 'gigante',
      distance: 8.9,
      radius: 0.92,
      color: 0xdda15e,
      orbitSpeed: 0.28,
      rotationSpeed: 0.85,
      moons: [
        { distance: 1.4, radius: 0.17, color: 0xfefae0, orbitSpeed: 1.2 },
        { distance: 1.75, radius: 0.12, color: 0xbcb8b1, orbitSpeed: 1.65 }
      ]
    }
  ];

  for (const data of planetData) {
    const orbitPivot = new THREE.Group();
    scene.add(orbitPivot);

    const planetPivot = new THREE.Group();
    planetPivot.position.x = data.distance;
    orbitPivot.add(planetPivot);

    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(data.radius, 48, 24),
      createMaterial(data.color, 0.55, 0.02)
    );
    planet.castShadow = true;
    planet.receiveShadow = true;
    planetPivot.add(planet);

    const orbitLine = new THREE.Mesh(
      new THREE.TorusGeometry(data.distance, 0.008, 8, 160),
      new THREE.MeshBasicMaterial({ color: 0x293044 })
    );
    orbitLine.rotation.x = Math.PI / 2;
    scene.add(orbitLine);

    solarRefs.planets.push({
      orbitPivot,
      planet,
      orbitSpeed: data.orbitSpeed,
      rotationSpeed: data.rotationSpeed
    });

    data.moons.forEach((moonData) => {
      const moonOrbitPivot = new THREE.Group();
      planetPivot.add(moonOrbitPivot);

      const moonPivot = new THREE.Group();
      moonPivot.position.x = moonData.distance;
      moonOrbitPivot.add(moonPivot);

      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(moonData.radius, 24, 12),
        createMaterial(moonData.color, 0.6, 0)
      );
      moon.castShadow = true;
      moon.receiveShadow = true;
      moonPivot.add(moon);

      solarRefs.moons.push({
        moonOrbitPivot,
        moon,
        orbitSpeed: moonData.orbitSpeed
      });
    });
  }

  return scene;
}

function updateSolar(t, delta) {
  const speed = solarState.speed;

  solarRefs.sun.rotation.y += delta * 0.4 * speed;

  for (const planetRef of solarRefs.planets) {
    planetRef.orbitPivot.rotation.y = t * planetRef.orbitSpeed * speed;
    planetRef.planet.rotation.y += delta * planetRef.rotationSpeed * speed;
  }

  for (const moonRef of solarRefs.moons) {
    moonRef.moonOrbitPivot.rotation.y = t * moonRef.orbitSpeed * speed;
    moonRef.moon.rotation.y += delta * 1.5 * speed;
  }
}

function createCreatureScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x081b24);

  addDefaultLights(scene);
  scene.add(createGround(22, 0x12313d));

  const creature = new THREE.Group();
  creature.position.y = 1.5;
  scene.add(creature);
  creatureRefs.root = creature;

  const bodyMaterial = createMaterial(0x8ecae6, 0.55, 0.04);
  const finMaterial = createMaterial(0x219ebc, 0.6, 0.02);
  const accentMaterial = createMaterial(0xffb703, 0.45, 0.08);

  const body = new THREE.Mesh(new THREE.SphereGeometry(1.05, 48, 24), bodyMaterial);
  body.scale.set(1.6, 0.32, 0.9);
  body.castShadow = true;
  body.receiveShadow = true;
  creature.add(body);
  creatureRefs.body = body;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 16), accentMaterial);
  head.position.set(1.45, 0.02, 0);
  head.scale.set(1.1, 0.65, 0.75);
  head.castShadow = true;
  head.receiveShadow = true;
  creature.add(head);
  creatureRefs.head = head;

  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(0.05, 0, 0.75);
  creature.add(leftWingPivot);
  creatureRefs.leftWingPivot = leftWingPivot;

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.05, 0, -0.75);
  creature.add(rightWingPivot);
  creatureRefs.rightWingPivot = rightWingPivot;

  const wingGeometry = new THREE.BoxGeometry(1.75, 0.08, 0.62);

  const leftWing = new THREE.Mesh(wingGeometry, finMaterial);
  leftWing.position.set(-0.55, 0, 0.35);
  leftWing.rotation.y = -0.22;
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;
  leftWingPivot.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeometry, finMaterial);
  rightWing.position.set(-0.55, 0, -0.35);
  rightWing.rotation.y = 0.22;
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;
  rightWingPivot.add(rightWing);

  const tailBasePivot = new THREE.Group();
  tailBasePivot.position.set(-1.45, 0, 0);
  creature.add(tailBasePivot);
  creatureRefs.tailBasePivot = tailBasePivot;

  const tailMidPivot = new THREE.Group();
  tailMidPivot.position.set(-0.65, 0, 0);
  tailBasePivot.add(tailMidPivot);
  creatureRefs.tailMidPivot = tailMidPivot;

  const tailEndPivot = new THREE.Group();
  tailEndPivot.position.set(-0.6, 0, 0);
  tailMidPivot.add(tailEndPivot);
  creatureRefs.tailEndPivot = tailEndPivot;

  const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.28), bodyMaterial);
  tail1.position.x = -0.35;
  tail1.castShadow = true;
  tailBasePivot.add(tail1);

  const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.23), finMaterial);
  tail2.position.x = -0.32;
  tail2.castShadow = true;
  tailMidPivot.add(tail2);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.8), accentMaterial);
  tailFin.position.x = -0.15;
  tailFin.castShadow = true;
  tailEndPivot.add(tailFin);

  const dorsalPivot = new THREE.Group();
  dorsalPivot.position.set(-0.25, 0.2, 0);
  creature.add(dorsalPivot);
  creatureRefs.dorsalPivot = dorsalPivot;

  const dorsalFin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.08), accentMaterial);
  dorsalFin.position.y = 0.28;
  dorsalFin.rotation.z = 0.25;
  dorsalFin.castShadow = true;
  dorsalPivot.add(dorsalFin);

  return scene;
}

function updateCreature(t) {
  creatureRefs.root.position.y = 1.55 + Math.sin(t * 1.1) * 0.16;
  creatureRefs.root.rotation.z = Math.sin(t * 0.9) * 0.08;

  creatureRefs.body.rotation.x = Math.sin(t * 1.2) * 0.04;
  creatureRefs.head.rotation.y = Math.sin(t * 1.6 + 0.7) * 0.12;

  creatureRefs.leftWingPivot.rotation.x = Math.sin(t * 3.0) * 0.55;
  creatureRefs.rightWingPivot.rotation.x = -Math.sin(t * 3.0 + 0.15) * 0.55;

  creatureRefs.tailBasePivot.rotation.y = Math.sin(t * 2.2) * 0.28;
  creatureRefs.tailMidPivot.rotation.y = Math.sin(t * 2.2 + 0.8) * 0.36;
  creatureRefs.tailEndPivot.rotation.y = Math.sin(t * 2.2 + 1.4) * 0.48;

  creatureRefs.dorsalPivot.rotation.x = Math.sin(t * 2.6 + 1.1) * 0.12;
}

const scenes = {
  arm: createRoboticArmScene(),
  solar: createSolarScene(),
  creature: createCreatureScene()
};

function setupArmGui() {
  clearGui();
  gui.add(armState, 'auto').name('Animación automática');
  gui.add(armState, 'base', -90, 90, 1).name('Base');
  gui.add(armState, 'shoulder', -70, 85, 1).name('Hombro');
  gui.add(armState, 'elbow', -95, 80, 1).name('Codo');
  gui.add(armState, 'wrist', -90, 90, 1).name('Muñeca');
  gui.add(armState, 'fingerLeft', -35, 45, 1).name('Dedo izq.');
  gui.add(armState, 'fingerRight', -45, 35, 1).name('Dedo der.');
}

function setupSolarGui() {
  clearGui();
  gui.add(solarState, 'speed', 0, 4, 0.1).name('Velocidad global');
}

function setupCreatureGui() {
  clearGui();
  gui.add({ info: 'Animación cíclica con Math.sin(t)' }, 'info').name('Criatura');
}

function switchScene(name) {
  activeName = name;
  activeScene = scenes[name];
  setActiveButton(name);

  if (name === 'arm') {
    camera.position.set(8, 5.5, 9);
    controls.target.set(0, 2.3, 0);
    activeUpdate = updateArm;
    setupArmGui();
  }

  if (name === 'solar') {
    camera.position.set(0, 10, 13);
    controls.target.set(0, 0, 0);
    activeUpdate = updateSolar;
    setupSolarGui();
  }

  if (name === 'creature') {
    camera.position.set(6, 4, 7);
    controls.target.set(0, 1.5, 0);
    activeUpdate = updateCreature;
    setupCreatureGui();
  }

  controls.update();
}

armBtn.addEventListener('click', () => switchScene('arm'));
solarBtn.addEventListener('click', () => switchScene('solar'));
creatureBtn.addEventListener('click', () => switchScene('creature'));

window.addEventListener('keydown', (event) => {
  const step = event.shiftKey ? 8 : 3;

  if (activeName !== 'arm') return;

  if (event.key === 'q') armState.base -= step;
  if (event.key === 'e') armState.base += step;
  if (event.key === 'w') armState.shoulder += step;
  if (event.key === 's') armState.shoulder -= step;
  if (event.key === 'a') armState.elbow -= step;
  if (event.key === 'd') armState.elbow += step;
  if (event.key === 'r') armState.wrist += step;
  if (event.key === 'f') armState.wrist -= step;
  if (event.key === 'z') {
    armState.fingerLeft += step;
    armState.fingerRight -= step;
  }
  if (event.key === 'x') {
    armState.fingerLeft -= step;
    armState.fingerRight += step;
  }

  armState.auto = false;
  gui.controllersRecursive().forEach((controller) => controller.updateDisplay());
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();
  const t = clock.elapsedTime;

  activeUpdate(t, delta);

  controls.update();
  renderer.render(activeScene, camera);
}

switchScene('arm');
animate();
