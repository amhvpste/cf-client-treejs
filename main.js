import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

let scene, camera, renderer, plane;
let worker;
let targetPosition = null;

let workerModel, buildingModel;
// Визначаємо відступ камери від робітника
const cameraOffset = new THREE.Vector3(0, 5, 5);

// Завантажуємо моделі
const loader = new GLTFLoader();

function loadModels() {
    return new Promise((resolve) => {
        let loadedCount = 0;
        const totalModels = 2;

        const handleLoad = (gltf, modelType) => {
            const model = gltf.scene;

            // Автоматично масштабуємо та центруємо модель
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const maxDimension = Math.max(size.x, size.y, size.z);
            const scaleFactor = 1.5 / maxDimension;

            model.scale.multiplyScalar(scaleFactor);
            model.position.sub(box.getCenter(new THREE.Vector3()));
            
            if (modelType === 'worker') {
                workerModel = model;
            } else if (modelType === 'building') {
                buildingModel = model;
            }

            loadedCount++;
            if (loadedCount === totalModels) {
                resolve();
            }
        };

        loader.load('worker.glb', (gltf) => handleLoad(gltf, 'worker'));
        loader.load('castle_fort_01.glb', (gltf) => handleLoad(gltf, 'building'));
    });
}

function init() {
    // Створення сцени
    scene = new THREE.Scene();

    // Створення камери
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 10, 15);
    camera.lookAt(0, 0, 0);

    // Створення рендера
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);
    renderer.setClearColor(0x87ceeb);

    // Створення освітлення
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
    directionalLight.position.set(10, 20, 10);
    scene.add(directionalLight);

    // Створення квадратної карти
    const planeGeometry = new THREE.PlaneGeometry(20, 20);
    const planeMaterial = new THREE.MeshLambertMaterial({ color: 0x228b22, side: THREE.DoubleSide });
    plane = new THREE.Mesh(planeGeometry, planeMaterial);
    plane.rotation.x = Math.PI / 2;
    scene.add(plane);

    // Додаємо сітку
    const gridHelper = new THREE.GridHelper(20, 20, 0xaaaaaa, 0xaaaaaa);
    scene.add(gridHelper);

    // Створення робітника з моделі worker.glb
    worker = workerModel.clone();
    worker.position.y = 0;
    scene.add(worker);

    // Raycaster для визначення місця кліку
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    function onMouseClick(event) {
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);

        const intersects = raycaster.intersectObject(plane);

        if (intersects.length > 0) {
            targetPosition = intersects[0].point;
            targetPosition.y = 0;
        }
    }

    window.addEventListener('click', onMouseClick, false);
    window.addEventListener('resize', onWindowResize, false);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);

    // Оновлення позиції камери, щоб вона слідувала за робітником
    const newCameraPosition = worker.position.clone().add(cameraOffset);
    camera.position.lerp(newCameraPosition, 0.05); // Плавний рух камери

    // Камера завжди дивиться на робітника
    camera.lookAt(worker.position);

    if (targetPosition) {
        const distance = worker.position.distanceTo(targetPosition);
        
        if (distance > 0.1) {
            const direction = new THREE.Vector3().subVectors(targetPosition, worker.position).normalize();
            worker.position.add(direction.multiplyScalar(0.05));
            worker.lookAt(targetPosition.x, worker.position.y, targetPosition.z);
        } else {
            // Робітник досяг цілі - створюємо будинок
            const building = buildingModel.clone();
            building.position.copy(targetPosition);
            scene.add(building);
            targetPosition = null;
        }
    }

    renderer.render(scene, camera);
}

loadModels().then(() => {
    init();
    animate();
});