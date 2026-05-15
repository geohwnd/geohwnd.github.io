import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const container = document.querySelector('#app');
const loadingScreen = document.querySelector('#loadingScreen');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101014);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(6, 4.2, 7.5);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = true;
controls.screenSpacePanning = true;
controls.enableZoom = true;
controls.minDistance = 2.5;
controls.maxDistance = 18;
controls.maxPolarAngle = Math.PI * 0.48;
controls.target.set(0, 1.1, 0);
controls.update();

const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 2.8);
mainLight.position.set(4, 8, 5);
mainLight.castShadow = true;
mainLight.shadow.mapSize.set(2048, 2048);
mainLight.shadow.camera.near = 0.5;
mainLight.shadow.camera.far = 25;
mainLight.shadow.camera.left = -10;
mainLight.shadow.camera.right = 10;
mainLight.shadow.camera.top = 10;
mainLight.shadow.camera.bottom = -10;
scene.add(mainLight);

const fillLight = new THREE.DirectionalLight(0x9fc8ff, 1.25);
fillLight.position.set(-6, 5, -4);
scene.add(fillLight);

const backLight = new THREE.DirectionalLight(0xffffff, 1.4);
backLight.position.set(0, 5, -7);
scene.add(backLight);

addSpotLight(-3.3, 5.4, 2.4, 0.9);
addSpotLight(0, 5.7, 2.2, 1.05);
addSpotLight(3.3, 5.4, 2.4, 0.9);

function addSpotLight(x, y, z, intensity) {
  const light = new THREE.SpotLight(0xffffff, intensity, 12, Math.PI / 5, 0.35, 1.15);
  light.position.set(x, y, z);
  light.target.position.set(x * 0.25, 0.6, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  scene.add(light);
  scene.add(light.target);
}

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.MeshStandardMaterial({
    color: 0x1a1b20,
    roughness: 0.78,
    metalness: 0.05
  })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.02;
floor.receiveShadow = true;
scene.add(floor);

const loader = new GLTFLoader();
loader.load(
  './models/Stand_Cordoba_Model_NV.glb',
  (gltf) => {
    const model = gltf.scene;

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        if (child.material) {
          child.material.side = THREE.DoubleSide;
          child.material.needsUpdate = true;
        }
      }
    });

    scene.add(model);
    centerAndFrameModel(model);
    hideLoadingScreen();
  },
  (progress) => {
    if (!loadingScreen || !progress.lengthComputable) return;
    const percent = Math.round((progress.loaded / progress.total) * 100);
    loadingScreen.querySelector('span').textContent = `Cargando modelo 3D... ${percent}%`;
  },
  (error) => {
    console.error('Error al cargar el modelo:', error);
    if (loadingScreen) {
      loadingScreen.querySelector('span').textContent = 'No se pudo cargar el modelo 3D.';
    }
  }
);

function centerAndFrameModel(model) {
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());

  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;

  const maxSize = Math.max(size.x, size.y, size.z);
  const distance = maxSize * 1.28;

  camera.position.set(distance * 0.82, distance * 0.48, distance * 0.92);
  camera.near = Math.max(maxSize / 100, 0.01);
  camera.far = maxSize * 20;
  camera.updateProjectionMatrix();

  controls.target.set(0, size.y * 0.42, 0);
  controls.minDistance = maxSize * 0.32;
  controls.maxDistance = maxSize * 3.2;
  controls.update();
}

function hideLoadingScreen() {
  if (!loadingScreen) return;
  loadingScreen.classList.add('hidden');
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}

window.addEventListener('resize', onWindowResize);
animate();
