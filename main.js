import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

let scene, camera, renderer, plane;
let worker;
let targetPosition = null;
let gameWon = false;

let workerModel, unitModel, castleModel, towerModel, gateModel;
let currentBuildingModel;
const cameraOffset = new THREE.Vector3(0, 5, -5);

let gold = 1000;
const buildingCosts = {
    castle: 400,
    tower: 200
};

const buildings = [];
const units = [];

const MAP_WIDTH = 20;
const PLAYER_SIDE_Z_MAX = 0;
const ENEMY_BASE_TARGET = new THREE.Vector3(0, 0, MAP_WIDTH / 4);
const PLAYER_BASE_TARGET = new THREE.Vector3(0, 0, -MAP_WIDTH / 4);
let enemyBaseHealth = 100;
const ENEMY_BASE_MAX_HEALTH = 100;

const CASTLE_UNIT_COOLDOWN = 5000;
const TOWER_UNIT_COOLDOWN = 10000;

const loader = new GLTFLoader();

// Початок області видимості глобальних функцій
let goldDisplay, unitCountDisplay, enemyBaseHealthDisplay;

function initUI() {
    // Create gold display (yellow circle with text)
    const goldGeometry = new THREE.CircleGeometry(0.5, 32);
    const goldMaterial = new THREE.MeshBasicMaterial({ color: 0xFFFF00 });
    goldDisplay = new THREE.Mesh(goldGeometry, goldMaterial);
    goldDisplay.position.set(-8, 0.1, -8);
    scene.add(goldDisplay);

    // Create unit count display (green unit model)
    loader.load('test-unit.glb', (gltf) => {
        unitCountDisplay = gltf.scene;
        unitCountDisplay.scale.set(0.5, 0.5, 0.5);
        unitCountDisplay.position.set(-6, 0, -8);
        unitCountDisplay.traverse((child) => {
            if (child.isMesh) {
                child.material.color.set(0x00FF00); // Green color
            }
        });
        scene.add(unitCountDisplay);
    });

    // Create enemy base health display (castle model)
    loader.load('models/castle_wall_01.gltf', (gltf) => {
        enemyBaseHealthDisplay = gltf.scene;
        enemyBaseHealthDisplay.scale.set(0.3, 0.3, 0.3);
        enemyBaseHealthDisplay.position.set(6, 0, 8);
        scene.add(enemyBaseHealthDisplay);
    });

    updateUI();
}

function updateUI() {
    // Update gold display (just the text for now)
    // Update unit count display position based on count
    if (unitCountDisplay) {
        unitCountDisplay.visible = units.length > 0;
        unitCountDisplay.position.x = -6 + (units.length * 0.1); // Shift slightly for each unit
    }
    
    // Update enemy base health display
    if (enemyBaseHealthDisplay) {
        const healthPercent = enemyBaseHealth / ENEMY_BASE_MAX_HEALTH;
        enemyBaseHealthDisplay.scale.y = 0.3 * healthPercent;
    }
    
    checkButtonAvailability();
}

function checkButtonAvailability() {
    if (gold >= buildingCosts.castle) {
        document.getElementById('build-castle').classList.remove('disabled');
    } else {
        document.getElementById('build-castle').classList.add('disabled');
    }
    if (gold >= buildingCosts.tower) {
        document.getElementById('build-tower').classList.remove('disabled');
    } else {
        document.getElementById('build-tower').classList.add('disabled');
    }
}

function getSelectedBuildingType() {
    if (currentBuildingModel === castleModel) {
        return 'castle';
    }
    return 'tower';
}

function spawnUnit(building) {
    if (building.lastSpawnTime && (Date.now() - building.lastSpawnTime < building.spawnCooldown)) return;

    loader.load('test-unit.glb', (gltf) => {
        const unit = {
            model: gltf.scene,
            position: new THREE.Vector3(building.position.x, 0, building.position.z),
            target: ENEMY_BASE_TARGET.clone(),
            speed: building.type === 'castle' ? 0.015 : 0.02, // Slightly slower for bigger units
            damage: building.type === 'castle' ? 4 : 2,
            hasDamagedBase: false
        };

        // Scale units from castle to be twice as big
        if (building.type === 'castle') {
            unit.model.scale.set(1.5, 1.5, 1.5);
        } else {
            unit.model.scale.set(0.75, 0.75, 0.75);
        }

        unit.model.position.copy(unit.position);
        scene.add(unit.model);
        units.push(unit);
        updateUI();
    });

    building.lastSpawnTime = Date.now();
}

function checkWinCondition() {
    if (enemyBaseHealth <= 0) {
        alert('Перемога! Ви знищили базу ворога!');
        restartGame();
    }
}

function restartGame() {
    window.location.reload();
}

// Кінець області видимості глобальних функцій


function loadModels() {
    return new Promise((resolve) => {
        let loadedCount = 0;
        const totalModels = 5;

        const handleLoad = (gltf, modelType) => {
            console.log(`Модель '${modelType}' успішно завантажена.`);
            const model = gltf.scene;
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const maxDimension = Math.max(size.x, size.y, size.z);
            const scaleFactor = 1.5 / maxDimension;

            model.scale.multiplyScalar(scaleFactor);
            
            if (modelType === 'worker') {
                workerModel = model;
                workerModel.rotation.y = Math.PI / 2;
            } else if (modelType === 'unit') {
                unitModel = model;
                unitModel.rotation.y = Math.PI / 2;
            } else if (modelType === 'castle') {
                castleModel = model;
            } else if (modelType === 'tower') {
                towerModel = model;
            } else if (modelType === 'gate') {
                gateModel = model;
            }

            loadedCount++;
            if (loadedCount === totalModels) {
                console.log("Усі моделі завантажено!");
                resolve();
            }
        };

        loader.load('worker2.glb', (gltf) => handleLoad(gltf, 'worker'), undefined, (error) => console.error('Помилка завантаження worker2.glb', error));
        loader.load('test-unit.glb', (gltf) => handleLoad(gltf, 'unit'), undefined, (error) => console.error('Помилка завантаження test-unit.glb', error));
        loader.load('castle_fort_01.glb', (gltf) => handleLoad(gltf, 'castle'), undefined, (error) => console.error('Помилка завантаження castle_fort_01.glb', error));
        loader.load('tower1.glb', (gltf) => handleLoad(gltf, 'tower'), undefined, (error) => console.error('Помилка завантаження tower1.glb', error));
        loader.load('castle_gate_01.glb', (gltf) => handleLoad(gltf, 'gate'), undefined, (error) => console.error('Помилка завантаження castle_gate_01.glb', error));
    });
}

function init() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 15, -20);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);
    renderer.setClearColor(0x87ceeb);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
    directionalLight.position.set(10, 20, 10);
    scene.add(directionalLight);

    const planeGeometry = new THREE.PlaneGeometry(MAP_WIDTH, MAP_WIDTH / 2);
    const playerPlaneMaterial = new THREE.MeshLambertMaterial({ color: 0x228b22, side: THREE.DoubleSide });
    const enemyPlaneMaterial = new THREE.MeshLambertMaterial({ color: 0x8b0000, side: THREE.DoubleSide });
    
    const playerPlane = new THREE.Mesh(planeGeometry, playerPlaneMaterial);
    playerPlane.rotation.x = Math.PI / 2;
    playerPlane.position.z = -MAP_WIDTH / 4;
    scene.add(playerPlane);

    const enemyPlane = new THREE.Mesh(planeGeometry, enemyPlaneMaterial);
    enemyPlane.rotation.x = Math.PI / 2;
    enemyPlane.position.z = MAP_WIDTH / 4;
    scene.add(enemyPlane);

    const gridHelper = new THREE.GridHelper(MAP_WIDTH, MAP_WIDTH, 0xaaaaaa, 0xaaaaaa);
    scene.add(gridHelper);

    const playerGate = gateModel.clone();
    playerGate.position.copy(PLAYER_BASE_TARGET);
    scene.add(playerGate);

    const enemyGate = gateModel.clone();
    enemyGate.position.copy(ENEMY_BASE_TARGET);
    scene.add(enemyGate);

    worker = workerModel.clone();
    worker.position.set(0, 0, -MAP_WIDTH / 4);
    scene.add(worker);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    document.getElementById('build-castle').addEventListener('click', () => selectBuilding('castle'));
    document.getElementById('build-tower').addEventListener('click', () => selectBuilding('tower'));
    document.getElementById('restart-button').addEventListener('click', restartGame);

    currentBuildingModel = castleModel;

    initUI();

    function onMouseClick(event) {
        if (gameWon) return;

        const menu = document.getElementById('menu');
        const menuRect = menu.getBoundingClientRect();
        if (event.clientX >= menuRect.left && event.clientX <= menuRect.right &&
            event.clientY >= menuRect.top && event.clientY <= menuRect.bottom) {
            return;
        }

        const buildingType = getSelectedBuildingType();
        if (gold >= buildingCosts[buildingType]) {
            mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);

            const intersects = raycaster.intersectObject(playerPlane);

            if (intersects.length > 0) {
                const clickPoint = intersects[0].point;
                targetPosition = clickPoint;
                targetPosition.y = 0;
                gold -= buildingCosts[buildingType];
                updateUI();
            } else {
                alert('Ви можете будувати тільки на своїй стороні!');
            }
        } else {
            alert('Недостатньо золота!');
        }
    }
    
    setInterval(() => {
        if (!gameWon) {
            gold += 25;
            updateUI();
        }
    }, 5000);

    updateUI();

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

    if (gameWon) {
        renderer.render(scene, camera);
        return;
    }

    const newCameraPosition = worker.position.clone().add(cameraOffset);
    camera.position.lerp(newCameraPosition, 0.05);
    camera.lookAt(worker.position);

    if (targetPosition) {
        worker.lookAt(targetPosition);

        const distance = worker.position.distanceTo(targetPosition);
        
        if (distance > 0.1) {
            const direction = new THREE.Vector3().subVectors(targetPosition, worker.position).normalize();
            worker.position.add(direction.multiplyScalar(0.05));
        } else {
            const building = currentBuildingModel.clone();
            building.position.copy(targetPosition);
            
            const buildingType = getSelectedBuildingType();
            
            buildings.push({
                object: building,
                lastSpawnTime: Date.now(),
                type: buildingType,
                spawnCooldown: buildingType === 'castle' ? CASTLE_UNIT_COOLDOWN : TOWER_UNIT_COOLDOWN
            });
            scene.add(building);
            targetPosition = null;
        }
    }

    // Update units
    for (let i = units.length - 1; i >= 0; i--) {
        const unit = units[i];
        const direction = unit.target.clone().sub(unit.position).normalize();
        unit.position.add(direction.multiplyScalar(unit.speed));
        unit.model.position.copy(unit.position);
        const distance = unit.position.distanceTo(unit.target);

        if (distance > 0.5) {
            const direction = new THREE.Vector3().subVectors(unit.target, unit.position).normalize();
            unit.position.add(direction.multiplyScalar(0.05));
            unit.lookAt(unit.target.x, unit.position.y, unit.target.z);
        } else {
            unitsAtEnemyBase++;
            updateEnemyBaseUnits();
            scene.remove(unit);
            units.splice(i, 1);
            updateUnitCount();
            checkWinCondition();
        }
    }

    renderer.render(scene, camera);
}

loadModels().then(() => {
    init();
    animate();
});