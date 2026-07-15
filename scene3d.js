import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// ============================================================
// OUTFIT DEFINITIONS
// ============================================================
const OUTFITS = [
    {
        name: 'FORMAL SUIT',
        jacket: { color: 0x1a2744, metalness: 0.3, roughness: 0.6 },
        shirt:  { color: 0xf0f0f0, metalness: 0.0, roughness: 0.8 },
        pants:  { color: 0x1a2744, metalness: 0.3, roughness: 0.6 },
        shoes:  { color: 0x2a1a0a, metalness: 0.6, roughness: 0.3 },
        tie:    { color: 0x8b0000, metalness: 0.4, roughness: 0.5 },
        skin:   { color: 0xc68642, metalness: 0.0, roughness: 0.7 },
    },
    {
        name: 'STREET KING',
        jacket: { color: 0x111111, metalness: 0.7, roughness: 0.2 }, // leather
        shirt:  { color: 0xffffff, metalness: 0.0, roughness: 0.9 },
        pants:  { color: 0x1a1a1a, metalness: 0.2, roughness: 0.7 },
        shoes:  { color: 0x0a0a0a, metalness: 0.5, roughness: 0.3 },
        tie:    null,
        skin:   { color: 0xc68642, metalness: 0.0, roughness: 0.7 },
    },
    {
        name: 'ROYAL SHERWANI',
        jacket: { color: 0x0a2a6e, metalness: 0.5, roughness: 0.4 },
        shirt:  { color: 0xf5e6c8, metalness: 0.3, roughness: 0.5 }, // gold embroidery hint
        pants:  { color: 0xf5e6c8, metalness: 0.2, roughness: 0.5 }, // churidar
        shoes:  { color: 0xc9a96e, metalness: 0.7, roughness: 0.2 }, // mojari
        tie:    { color: 0xc9a96e, metalness: 0.8, roughness: 0.1 }, // gold detail
        skin:   { color: 0xc68642, metalness: 0.0, roughness: 0.7 },
    },
    {
        name: 'LINEN LUXE',
        jacket: { color: 0xd2c5a0, metalness: 0.1, roughness: 0.85 },
        shirt:  { color: 0xffffff, metalness: 0.0, roughness: 0.9 },
        pants:  { color: 0xd2c5a0, metalness: 0.1, roughness: 0.85 },
        shoes:  { color: 0x8b6914, metalness: 0.4, roughness: 0.4 },
        tie:    null,
        skin:   { color: 0xc68642, metalness: 0.0, roughness: 0.7 },
    },
    {
        name: 'DARK OVERCOAT',
        jacket: { color: 0x2a2a2a, metalness: 0.3, roughness: 0.55 }, // overcoat
        shirt:  { color: 0x333333, metalness: 0.2, roughness: 0.6 },  // turtleneck
        pants:  { color: 0x1a1a1a, metalness: 0.2, roughness: 0.65 },
        shoes:  { color: 0x111111, metalness: 0.5, roughness: 0.3 },
        tie:    null,
        skin:   { color: 0xc68642, metalness: 0.0, roughness: 0.7 },
    },
];

// ============================================================
// GLOBALS
// ============================================================
let scene, camera, renderer, composer;
let mannequin = {};
let particles;
let scrollProgress = 0;
let currentOutfitIndex = 0;
let targetRotation = 0;

// ============================================================
// BUILD MANNEQUIN
// ============================================================
function buildMannequin() {
    const group = new THREE.Group();

    // --- Materials (will be swapped) ---
    const skinMat = new THREE.MeshPhysicalMaterial({ color: 0xc68642, roughness: 0.7, metalness: 0.0 });
    const jacketMat = new THREE.MeshPhysicalMaterial({ color: 0x1a2744, roughness: 0.6, metalness: 0.3, clearcoat: 0.3 });
    const shirtMat = new THREE.MeshPhysicalMaterial({ color: 0xf0f0f0, roughness: 0.8, metalness: 0.0 });
    const pantsMat = new THREE.MeshPhysicalMaterial({ color: 0x1a2744, roughness: 0.6, metalness: 0.3 });
    const shoesMat = new THREE.MeshPhysicalMaterial({ color: 0x2a1a0a, roughness: 0.3, metalness: 0.6, clearcoat: 0.5 });
    const tieMat = new THREE.MeshPhysicalMaterial({ color: 0x8b0000, roughness: 0.5, metalness: 0.4 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8, metalness: 0.1 });

    // --- Head ---
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32), skinMat);
    head.position.y = 3.05;
    head.scale.set(1, 1.15, 0.95);
    head.castShadow = true;
    group.add(head);

    // Hair
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 32), hairMat);
    hair.position.y = 3.18;
    hair.scale.set(1.02, 0.7, 1);
    group.add(hair);

    // Beard
    const beard = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 16, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
        hairMat
    );
    beard.position.set(0, 2.88, 0.1);
    beard.scale.set(1.1, 0.6, 0.8);
    group.add(beard);

    // --- Neck ---
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.25, 16), skinMat);
    neck.position.y = 2.72;
    group.add(neck);

    // --- Torso (Jacket) ---
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.30, 1.1, 16), jacketMat);
    torso.position.y = 2.05;
    torso.castShadow = true;
    group.add(torso);

    // --- Shirt (V-neck area visible) ---
    const shirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.3, 12), shirtMat);
    shirt.position.set(0, 2.48, 0.12);
    group.add(shirt);

    // --- Tie ---
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.03), tieMat);
    tie.position.set(0, 2.2, 0.28);
    group.add(tie);

    // --- Shoulders / Upper Arms ---
    const shoulderGeo = new THREE.CylinderGeometry(0.1, 0.09, 0.65, 12);
    
    const leftArm = new THREE.Mesh(shoulderGeo, jacketMat);
    leftArm.position.set(-0.48, 2.2, 0);
    leftArm.rotation.z = 0.15;
    leftArm.castShadow = true;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(shoulderGeo, jacketMat);
    rightArm.position.set(0.48, 2.2, 0);
    rightArm.rotation.z = -0.15;
    rightArm.castShadow = true;
    group.add(rightArm);

    // Forearms
    const forearmGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.55, 12);
    const leftForearm = new THREE.Mesh(forearmGeo, jacketMat);
    leftForearm.position.set(-0.52, 1.62, 0.05);
    leftForearm.rotation.z = 0.05;
    group.add(leftForearm);

    const rightForearm = new THREE.Mesh(forearmGeo, jacketMat);
    rightForearm.position.set(0.52, 1.62, 0.05);
    rightForearm.rotation.z = -0.05;
    group.add(rightForearm);

    // Hands
    const handGeo = new THREE.SphereGeometry(0.07, 12, 12);
    const leftHand = new THREE.Mesh(handGeo, skinMat);
    leftHand.position.set(-0.53, 1.32, 0.05);
    group.add(leftHand);
    const rightHand = new THREE.Mesh(handGeo, skinMat);
    rightHand.position.set(0.53, 1.32, 0.05);
    group.add(rightHand);

    // --- Belt ---
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 16), shoesMat);
    belt.position.y = 1.47;
    group.add(belt);

    // Belt Buckle
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xc9a96e, metalness: 1, roughness: 0.1 })
    );
    buckle.position.set(0, 1.47, 0.31);
    group.add(buckle);

    // --- Pants (Upper) ---
    const upperLegGeo = new THREE.CylinderGeometry(0.15, 0.12, 0.7, 12);
    const leftUpperLeg = new THREE.Mesh(upperLegGeo, pantsMat);
    leftUpperLeg.position.set(-0.15, 1.05, 0);
    leftUpperLeg.castShadow = true;
    group.add(leftUpperLeg);

    const rightUpperLeg = new THREE.Mesh(upperLegGeo, pantsMat);
    rightUpperLeg.position.set(0.15, 1.05, 0);
    rightUpperLeg.castShadow = true;
    group.add(rightUpperLeg);

    // --- Pants (Lower) ---
    const lowerLegGeo = new THREE.CylinderGeometry(0.11, 0.10, 0.7, 12);
    const leftLowerLeg = new THREE.Mesh(lowerLegGeo, pantsMat);
    leftLowerLeg.position.set(-0.15, 0.38, 0);
    group.add(leftLowerLeg);

    const rightLowerLeg = new THREE.Mesh(lowerLegGeo, pantsMat);
    rightLowerLeg.position.set(0.15, 0.38, 0);
    group.add(rightLowerLeg);

    // --- Shoes ---
    const shoeGeo = new THREE.BoxGeometry(0.14, 0.08, 0.28);
    const leftShoe = new THREE.Mesh(shoeGeo, shoesMat);
    leftShoe.position.set(-0.15, 0.02, 0.04);
    leftShoe.castShadow = true;
    group.add(leftShoe);

    const rightShoe = new THREE.Mesh(shoeGeo, shoesMat);
    rightShoe.position.set(0.15, 0.02, 0.04);
    rightShoe.castShadow = true;
    group.add(rightShoe);

    // Store materials for outfit swapping
    mannequin = {
        group,
        mats: { skin: skinMat, jacket: jacketMat, shirt: shirtMat, pants: pantsMat, shoes: shoesMat, tie: tieMat },
        parts: {
            torso, shirt, tie,
            leftArm, rightArm, leftForearm, rightForearm,
            leftUpperLeg, rightUpperLeg, leftLowerLeg, rightLowerLeg,
            leftShoe, rightShoe,
        }
    };

    // Center the model
    group.position.y = -1.6;
    scene.add(group);
}

// ============================================================
// CHANGE OUTFIT (Smooth Lerp)
// ============================================================
function setOutfit(index) {
    if (index === currentOutfitIndex) return;
    currentOutfitIndex = index;

    const outfit = OUTFITS[index];
    if (!outfit) return;

    // Update nav label
    document.getElementById('current-outfit').textContent = outfit.name;

    // Lerp materials
    const targets = [
        { mat: mannequin.mats.jacket, props: outfit.jacket },
        { mat: mannequin.mats.shirt,  props: outfit.shirt },
        { mat: mannequin.mats.pants,  props: outfit.pants },
        { mat: mannequin.mats.shoes,  props: outfit.shoes },
        { mat: mannequin.mats.skin,   props: outfit.skin },
    ];

    targets.forEach(({ mat, props }) => {
        if (!props) return;
        const targetColor = new THREE.Color(props.color);
        gsap.to(mat.color, { r: targetColor.r, g: targetColor.g, b: targetColor.b, duration: 0.8, ease: 'power2.inOut' });
        gsap.to(mat, { metalness: props.metalness, roughness: props.roughness, duration: 0.8, ease: 'power2.inOut' });
    });

    // Tie visibility
    if (mannequin.parts.tie) {
        gsap.to(mannequin.parts.tie.scale, {
            x: outfit.tie ? 1 : 0, y: outfit.tie ? 1 : 0, z: outfit.tie ? 1 : 0,
            duration: 0.5, ease: 'power2.inOut'
        });
        if (outfit.tie) {
            const tc = new THREE.Color(outfit.tie.color);
            gsap.to(mannequin.mats.tie.color, { r: tc.r, g: tc.g, b: tc.b, duration: 0.8 });
        }
    }
}

// ============================================================
// PARTICLES
// ============================================================
function setupParticles() {
    const count = 500;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 20;
        positions[i * 3 + 1] = Math.random() * 8 - 2;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
        color: 0xffffff, size: 0.02, transparent: true, opacity: 0.25,
        blending: THREE.AdditiveBlending, depthWrite: false,
    });
    particles = new THREE.Points(geo, mat);
    scene.add(particles);
}

// ============================================================
// LIGHTS
// ============================================================
function setupLights() {
    scene.add(new THREE.AmbientLight(0x222222, 1));

    const key = new THREE.SpotLight(0xfff5e6, 60, 25, Math.PI / 5, 0.5, 1.5);
    key.position.set(4, 6, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);

    const fill = new THREE.SpotLight(0x4466aa, 25, 20, Math.PI / 4, 0.6, 1.5);
    fill.position.set(-4, 5, -2);
    scene.add(fill);

    const rim = new THREE.SpotLight(0xc9a96e, 30, 15, Math.PI / 6, 0.7, 1.5);
    rim.position.set(-2, 3, 5);
    scene.add(rim);

    const bottom = new THREE.PointLight(0x222244, 3, 10);
    bottom.position.set(0, -1, 0);
    scene.add(bottom);
}

// ============================================================
// FLOOR
// ============================================================
function setupFloor() {
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(40, 40),
        new THREE.MeshStandardMaterial({ color: 0x060606, metalness: 0.9, roughness: 0.15 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.6;
    floor.receiveShadow = true;
    scene.add(floor);
}

// ============================================================
// SCROLL SETUP
// ============================================================
function setupScroll() {
    gsap.registerPlugin(ScrollTrigger);

    // Master scroll progress
    ScrollTrigger.create({
        trigger: '#scroll-container',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1,
        onUpdate: (self) => {
            scrollProgress = self.progress;
            document.getElementById('progress-fill').style.width = (scrollProgress * 100) + '%';

            // Camera rotation: full 360° over entire scroll
            targetRotation = scrollProgress * Math.PI * 2;
        }
    });

    // Text animations per section
    const sections = document.querySelectorAll('.scroll-section:not(.spacer)');
    sections.forEach(section => {
        const items = section.querySelectorAll('.anim');
        gsap.to(items, {
            opacity: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power2.out',
            scrollTrigger: {
                trigger: section, start: 'top 65%', end: 'top 20%',
                toggleActions: 'play none none reverse',
            }
        });
    });

    // Outfit change triggers
    document.querySelectorAll('.scroll-section[data-outfit]').forEach(section => {
        ScrollTrigger.create({
            trigger: section,
            start: 'top 60%',
            end: 'bottom 40%',
            onEnter: () => setOutfit(parseInt(section.dataset.outfit)),
            onEnterBack: () => setOutfit(parseInt(section.dataset.outfit)),
        });
    });
}

// ============================================================
// INIT
// ============================================================
function init() {
    const canvas = document.getElementById('three-canvas');

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);
    scene.fog = new THREE.FogExp2(0x050505, 0.04);

    camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 1.8, 5);
    camera.lookAt(0, 1, 0);

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight), 0.35, 0.3, 0.85
    ));

    setupLights();
    setupFloor();
    buildMannequin();
    setupParticles();
    setupScroll();

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        composer.setSize(window.innerWidth, window.innerHeight);
    });

    // Hide loader
    const fill = document.querySelector('.loader-fill');
    let p = 0;
    const iv = setInterval(() => {
        p += Math.random() * 25;
        if (p >= 100) { p = 100; clearInterval(iv); setTimeout(() => document.getElementById('loader').classList.add('hidden'), 400); }
        fill.style.width = p + '%';
    }, 120);

    animate();
}

// ============================================================
// ANIMATE
// ============================================================
function animate() {
    requestAnimationFrame(animate);

    const time = performance.now() * 0.001;

    // Camera orbits the mannequin based on scroll
    const radius = 5;
    const camY = 1.5 + Math.sin(scrollProgress * Math.PI) * 0.5;
    camera.position.x += (Math.sin(targetRotation) * radius - camera.position.x) * 0.06;
    camera.position.z += (Math.cos(targetRotation) * radius - camera.position.z) * 0.06;
    camera.position.y += (camY - camera.position.y) * 0.06;
    camera.lookAt(0, 0.8, 0);

    // Subtle mannequin breathing
    if (mannequin.group) {
        mannequin.group.position.y = -1.6 + Math.sin(time * 0.8) * 0.015;
    }

    // Particles
    if (particles) {
        particles.rotation.y = time * 0.008;
        const pos = particles.geometry.attributes.position.array;
        for (let i = 1; i < pos.length; i += 3) {
            pos[i] += Math.sin(time + i) * 0.0005;
            if (pos[i] > 6) pos[i] = -2;
        }
        particles.geometry.attributes.position.needsUpdate = true;
    }

    composer.render();
}

// ============================================================
init();
