/**
 * CINEMATIC AUTOMOTIVE × EXPERIMENTAL 3D EXPERIENCE
 * Matte Red Showroom × Click-to-Assemble × Camera-Driven Tyre Transition
 * 
 * Performance Optimized: Integrated GPU First (Intel UHD, Iris Xe, AMD Radeon)
 * 
 * Workflow:
 * 1. Initial State: Luminous white wireframe car displayed in dark showroom at 3/4 cinematic angle.
 *    Displays "A VISION IN ENGINEERING" with interactive "CLICK TO ASSEMBLE ↗" pulsing prompt.
 * 2. Click Interaction: Car components glide in from left, right, top, and longitudinal axes with precision alignment.
 *    Transits seamlessly from white wireframe to realistic satin Matte Red finish.
 * 3. Scroll Interaction: Camera moves progressively closer to the front tyre until the tyre fills the viewport.
 *    Stationary wheel (no rotation, no smoke).
 * 4. Transition: Tyre filling screen acts as a natural visual veil into AI/ML Studio.
 * 5. Adaptive Quality: LOW (iGPU baseline), MED, HIGH profiles with on-the-fly switching.
 */

(function () {
  'use strict';

  // Manual scroll restoration on fresh load so visitor begins at Scene 1
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  if (!window.location.hash || window.location.hash === '#hero') {
    window.scrollTo(0, 0);
  }

  // Quality Profiles (LOW is default baseline for Integrated Graphics)
  const QUALITY_PROFILES = {
    low: {
      name: 'low',
      dpr: 1.0,
      shadows: false,
      reflector: false,
      label: 'iGPU BASELINE'
    },
    medium: {
      name: 'medium',
      dpr: 1.35,
      shadows: true,
      shadowMapSize: 512,
      reflector: true,
      reflectorSize: 512,
      label: 'BALANCED'
    },
    high: {
      name: 'high',
      dpr: 1.85,
      shadows: true,
      shadowMapSize: 1024,
      reflector: true,
      reflectorSize: 1024,
      label: 'HIGH QUALITY'
    }
  };

  let currentQuality = 'low'; // DEFAULT: Integrated GPU baseline

  // State & References
  let scene, camera, renderer, clock;
  let carModel, wheelFL, wheelFR, wheelRL, wheelRR;
  let reflectorFloor, groundMesh, gridHelper;
  let keySpot, frontSpot, rimSpot, wheelSpot, chassisGlow, ambientLight;

  const solidMaterials = [];
  const wireframeMaterials = [];
  const assembledComponents = [];

  let container, scrollTrack, hudSkipBtn, hudTelemetry, hudIndicator, assembleBtn, assembleStage;
  let isLoaded = false;
  let isAssembling = false;
  let isAssembled = false;
  let isUserScrolling = false;
  let userPrefersReducedMotion = false;
  let scrollTriggerInstance = null;
  let isSceneDirty = true;
  let idleAnimFrame = null;

  // Explicit Intro State Machine: 'intro' -> 'assembling' -> 'assembled' -> 'exploring' -> 'past'
  const INTRO_STATES = {
    INTRO: 'intro',
    ASSEMBLING: 'assembling',
    ASSEMBLED: 'assembled',
    EXPLORING: 'exploring',
    PAST: 'past'
  };
  let introState = document.documentElement.getAttribute('data-intro-state') || INTRO_STATES.INTRO;

  let activeStudio = document.documentElement.getAttribute('data-active-studio') || 'aiml';

  function isScrollLocked() {
    if (activeStudio !== 'aiml') return false;
    return introState === INTRO_STATES.INTRO || introState === INTRO_STATES.ASSEMBLING;
  }

  function setIntroState(nextState) {
    introState = nextState;
    document.documentElement.setAttribute('data-intro-state', nextState);
    if (document.body) {
      document.body.setAttribute('data-intro-state', nextState);
    }

    if (isScrollLocked()) {
      document.documentElement.classList.add('car-intro-locked');
      window.scrollTo(0, 0);
    } else {
      document.documentElement.classList.remove('car-intro-locked');
    }

    window.__carIntroState = nextState;
  }

  window.getCarIntroState = function () {
    return introState;
  };

  window.setCarStudioActive = function (isAimlActive) {
    activeStudio = isAimlActive ? 'aiml' : 'video';
    document.documentElement.setAttribute('data-active-studio', activeStudio);
    if (document.body) {
      document.body.setAttribute('data-active-studio', activeStudio);
    }

    if (!isAimlActive) {
      // Leaving AI/ML Studio: disable car ScrollTrigger, pause WebGL loop, release any scroll lock
      document.documentElement.classList.remove('car-intro-locked');
      removeScrollLockHandlers();
      if (scrollTriggerInstance) {
        scrollTriggerInstance.disable(false);
      }
      if (idleAnimFrame !== null) {
        cancelAnimationFrame(idleAnimFrame);
        idleAnimFrame = null;
      }
    } else {
      // Returning to AI/ML Studio: panelAiml is now visible; restore lock or ScrollTrigger & scene
      if (isScrollLocked()) {
        document.documentElement.classList.add('car-intro-locked');
        installScrollLockHandlers();
        markDirty();
      } else {
        document.documentElement.classList.remove('car-intro-locked');
        if (isAssembled) {
          assembledComponents.forEach(c => c.node.position.copy(c.basePos));
          solidMaterials.forEach(m => { m.opacity = 1.0; m.visible = true; });
          wireframeMaterials.forEach(m => { m.opacity = 0.0; m.visible = false; });
        }
        if (scrollTriggerInstance) {
          scrollTriggerInstance.enable(false);
          requestAnimationFrame(() => {
            if (activeStudio !== 'aiml') return;
            if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
            const trackH = (scrollTrack && scrollTrack.offsetHeight) ? scrollTrack.offsetHeight : Math.round(window.innerHeight * 2.4);
            const p = Math.max(0, Math.min(1, window.scrollY / Math.max(1, trackH)));
            if (scrollTriggerInstance.animation) {
              scrollTriggerInstance.animation.progress(p);
            }
            updateScrollHUD(p);
            markDirty();
          });
        } else {
          markDirty();
        }
      }
    }
  };

  // Assembly State Controller
  const assemblyState = {
    progress: 1.0, // 1.0 = exploded, 0.0 = assembled
    wireframeAlpha: 1.0,
    solidAlpha: 0.0
  };

  // Camera Target Vector (for smooth lookAt interpolation)
  const cameraTarget = new THREE.Vector3(0.1, 0.45, -0.6);

  // Exact coordinates of front-left wheel:
  // wheel_fl translation: [-0.8425, 0.3580, -1.1553]
  const WHEEL_FL_CENTER = new THREE.Vector3(-0.8425, 0.3580, -1.1553);

  // Check WebGL Support
  function isWebGLAvailable() {
    try {
      const canvas = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  // Check Reduced Motion
  function checkReducedMotion() {
    userPrefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // Ensure render loop is running when scene is active
  function ensureRenderLoop() {
    if (idleAnimFrame !== null) return;
    if (introState === INTRO_STATES.PAST || document.body.classList.contains('past-car-intro')) return;
    if (!renderer || !scene || !camera) return;
    idleAnimFrame = requestAnimationFrame(animate);
  }

  // Mark Scene Dirty to Schedule Render
  function markDirty() {
    isSceneDirty = true;
    ensureRenderLoop();
  }

  // Auto-detect optimal profile for integrated graphics vs dedicated GPU
  function detectBestProfile() {
    try {
      const saved = sessionStorage.getItem('bb_car_quality');
      if (saved && QUALITY_PROFILES[saved]) return saved;

      const gl = document.createElement('canvas').getContext('webgl');
      if (!gl) return 'low';
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL).toLowerCase() : '';

      // If Intel, AMD APU, or SwiftShader -> strictly low profile
      if (rendererStr.includes('intel') || rendererStr.includes('radeon graphics') || rendererStr.includes('swiftshader') || rendererStr.includes('llvmpipe')) {
        return 'low';
      }
      // If mobile or low core count
      if ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (window.innerWidth < 800)) {
        return 'low';
      }
      return 'medium';
    } catch (e) {
      return 'low';
    }
  }

  // Initialize Experience
  function init() {
    container = document.getElementById('car-canvas-container');
    scrollTrack = document.getElementById('car-scroll-track');
    hudSkipBtn = document.getElementById('car-skip-btn');
    hudTelemetry = document.getElementById('car-hud-telemetry');
    hudIndicator = document.getElementById('car-hud-indicator');
    assembleBtn = document.getElementById('car-assemble-btn');
    assembleStage = document.getElementById('car-assemble-stage');

    if (!container || !scrollTrack) return;

    checkReducedMotion();

    // If URL deep-links to a portfolio section below hero, unlock and skip intro cleanly
    const hash = window.location.hash;
    if (hash && hash !== '#hero' && hash !== '#') {
      skipToPortfolio(true);
      return;
    }

    if (!isWebGLAvailable()) {
      showFallback();
      return;
    }

    if (userPrefersReducedMotion) {
      initStaticHero();
      return;
    }

    setIntroState(INTRO_STATES.INTRO);
    installScrollLockHandlers();

    currentQuality = detectBestProfile();

    initScene();
    initLights();
    initReflectiveFloor();
    applyQualityProfile(currentQuality, false);
    loadCarModel();
    setupEventListeners();
  }

  // Strict Scroll-Lock Input Blockers (wheel, touchmove, keyboard, scroll guard)
  const BLOCKED_SCROLL_KEYS = new Set([
    'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '
  ]);

  function onLockedWheel(e) {
    if (!isScrollLocked()) return;
    e.preventDefault();
    e.stopPropagation();
  }

  function onLockedTouchMove(e) {
    if (!isScrollLocked()) return;
    e.preventDefault();
    e.stopPropagation();
  }

  function onLockedKeyDown(e) {
    if (!isScrollLocked()) return;
    if (!BLOCKED_SCROLL_KEYS.has(e.key)) return;
    // Allow Space/Enter to activate interactive buttons in the intro
    const active = document.activeElement;
    if (e.key === ' ' && active && (active.tagName === 'BUTTON' || active.getAttribute('role') === 'button')) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
  }

  function onLockedScroll() {
    if (!isScrollLocked()) return;
    if (window.scrollY !== 0 || window.scrollX !== 0) {
      window.scrollTo(0, 0);
    }
  }

  let scrollLockInstalled = false;
  function installScrollLockHandlers() {
    if (scrollLockInstalled) return;
    scrollLockInstalled = true;
    window.addEventListener('wheel', onLockedWheel, { passive: false, capture: true });
    window.addEventListener('touchmove', onLockedTouchMove, { passive: false, capture: true });
    window.addEventListener('keydown', onLockedKeyDown, { capture: true });
    window.addEventListener('scroll', onLockedScroll, { passive: true });
  }

  function removeScrollLockHandlers() {
    if (!scrollLockInstalled) return;
    scrollLockInstalled = false;
    window.removeEventListener('wheel', onLockedWheel, { capture: true });
    window.removeEventListener('touchmove', onLockedTouchMove, { capture: true });
    window.removeEventListener('keydown', onLockedKeyDown, { capture: true });
    window.removeEventListener('scroll', onLockedScroll);
  }

  // Fallback for non-WebGL or loading issues
  function showFallback() {
    setIntroState(INTRO_STATES.PAST);
    removeScrollLockHandlers();
    if (typeof window.__dismissCarLoader === 'function') {
      window.__dismissCarLoader();
    } else {
      const loaderEl = document.getElementById('car-loader');
      if (loaderEl) loaderEl.classList.add('fade-out');
    }
    if (container) container.style.display = 'none';
    if (scrollTrack) scrollTrack.style.display = 'none';
    if (assembleStage) assembleStage.style.display = 'none';
    document.body.classList.add('past-car-intro');
    document.body.classList.add('no-webgl');
  }

  // Static mode for reduced motion
  function initStaticHero() {
    setIntroState(INTRO_STATES.PAST);
    removeScrollLockHandlers();
    if (scrollTrack) scrollTrack.style.height = '100vh';
    document.body.classList.add('past-car-intro');
    initScene();
    initLights();
    initReflectiveFloor();
    loadCarModel(() => {
      camera.position.set(-3.2, 0.95, -4.2);
      camera.lookAt(cameraTarget);
      assembledComponents.forEach(c => c.node.position.copy(c.basePos));
      solidMaterials.forEach(m => { m.opacity = 1.0; m.visible = true; });
      wireframeMaterials.forEach(m => { m.opacity = 0.0; m.visible = false; });
      isAssembled = true;
      if (assembleStage) assembleStage.style.display = 'none';
      renderer.render(scene, camera);
    });
  }

  // Responsive FOV helper: widens vertical FOV on portrait mobile screens so full car fits cleanly
  function getResponsiveBaseFov(aspect) {
    if (aspect >= 1.0) return 40;
    return Math.min(58, Math.round(40 + (1.0 - aspect) * 28));
  }

  function getResponsiveInitialCamPos(aspect) {
    if (aspect < 0.75) return { x: -3.55, y: 1.15, z: -5.05 };
    if (aspect < 1.0) return { x: -3.35, y: 1.05, z: -4.6 };
    return { x: -3.2, y: 0.95, z: -4.2 };
  }

  // Scene & Renderer Setup
  function initScene() {
    clock = new THREE.Clock();

    scene = new THREE.Scene();
    scene.background = null;
    scene.fog = new THREE.FogExp2(0x08090B, 0.032);

    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / Math.max(1, height);
    const baseFov = getResponsiveBaseFov(aspect);
    const initPos = getResponsiveInitialCamPos(aspect);

    camera = new THREE.PerspectiveCamera(baseFov, aspect, 0.1, 75);
    camera.position.set(initPos.x, initPos.y, initPos.z);
    camera.lookAt(cameraTarget);

    renderer = new THREE.WebGLRenderer({
      powerPreference: currentQuality === 'low' ? 'default' : 'high-performance',
      antialias: currentQuality !== 'low',
      alpha: true
    });
    renderer.setClearColor(0x08090B, 0);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputEncoding = THREE.sRGBEncoding;

    container.appendChild(renderer.domElement);
  }

  // Industrial Lighting Rig with Matte Red & 5600K Accents
  function initLights() {
    ambientLight = new THREE.AmbientLight(0x1e222d, 1.0);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xdde8ff, 0x1c0609, 0.95);
    scene.add(hemiLight);

    // Key Spotlight: Overhead 5600K Cool-White on Hood & Left Flank
    keySpot = new THREE.SpotLight(0xf4f7ff, 2.8, 34, Math.PI / 4.2, 0.4, 1.2);
    keySpot.position.set(-3.5, 6.2, -4.2);
    keySpot.target.position.set(-0.2, 0.4, -0.6);
    scene.add(keySpot);
    scene.add(keySpot.target);

    // Front Nose Key: Accentuating grille and carbon splitter
    frontSpot = new THREE.SpotLight(0xdde5f5, 2.0, 24, Math.PI / 3.8, 0.45, 1.3);
    frontSpot.position.set(0.2, 2.8, -4.8);
    frontSpot.target.position.set(0, 0.35, -2.0);
    scene.add(frontSpot);
    scene.add(frontSpot.target);

    // Rim Spotlight: Sculpting Rear Haunches & Roof Silhouette
    rimSpot = new THREE.SpotLight(0xdbe6ff, 3.8, 28, Math.PI / 4, 0.35, 1.2);
    rimSpot.position.set(4.8, 4.5, 4.2);
    rimSpot.target.position.set(0.1, 0.4, 0);
    scene.add(rimSpot);
    scene.add(rimSpot.target);

    // Wheel Key Light (Skimming Front-Left Rim & Brake Rotor)
    wheelSpot = new THREE.SpotLight(0xffffff, 4.2, 14, Math.PI / 2.8, 0.5, 1.4);
    wheelSpot.position.set(-2.6, 1.1, -1.155);
    wheelSpot.target.position.copy(WHEEL_FL_CENTER);
    scene.add(wheelSpot);
    scene.add(wheelSpot.target);

    // Signature Dark Futuristic Crimson Underglow
    chassisGlow = new THREE.PointLight(0x780A12, 2.6, 7.0);
    chassisGlow.position.set(0, 0.22, 0);
    scene.add(chassisGlow);
  }

  let floorGeo = null;
  function ensureReflectorFloor(size) {
    if (reflectorFloor || typeof THREE.Reflector !== 'function' || !scene) return;
    try {
      const geo = floorGeo || new THREE.PlaneGeometry(48, 48);
      reflectorFloor = new THREE.Reflector(geo, {
        clipBias: 0.003,
        textureWidth: size || 512,
        textureHeight: size || 512,
        color: 0x181a20
      });
      reflectorFloor.rotation.x = -Math.PI / 2;
      reflectorFloor.position.y = -0.002;
      reflectorFloor.visible = true;
      scene.add(reflectorFloor);
    } catch (err) {
      reflectorFloor = null;
    }
  }

  // Concrete Floor with Integrated GPU Optimization
  function initReflectiveFloor() {
    const floorSize = 48;
    floorGeo = new THREE.PlaneGeometry(floorSize, floorSize);

    // Concrete Standard Ground Overlay (lightweight Lambert on iGPU baseline)
    const groundMat = currentQuality === 'low'
      ? new THREE.MeshLambertMaterial({
          color: 0x08090B,
          transparent: true,
          opacity: 0.95
        })
      : new THREE.MeshStandardMaterial({
          color: 0x08090B,
          roughness: 0.38,
          metalness: 0.82,
          transparent: true,
          opacity: 0.95
        });

    groundMesh = new THREE.Mesh(floorGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -0.001;
    scene.add(groundMesh);

    // Subtle Industrial Concrete Grid Markings with Red Accents
    gridHelper = new THREE.GridHelper(36, 36, 0xC52B36, 0x14171e);
    gridHelper.position.y = 0.001;
    gridHelper.material.opacity = 0.18;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);
  }

  // Apply Quality Profile on the fly
  function applyQualityProfile(profileKey, triggerRender = true) {
    const profile = QUALITY_PROFILES[profileKey] || QUALITY_PROFILES.low;
    currentQuality = profile.name;

    try {
      sessionStorage.setItem('bb_car_quality', profile.name);
    } catch (e) {}

    if (renderer) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, profile.dpr));

      // Shadows
      renderer.shadowMap.enabled = profile.shadows;
      if (profile.shadows) {
        renderer.shadowMap.type = profile.name === 'high' ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
        if (keySpot) {
          keySpot.castShadow = true;
          keySpot.shadow.mapSize.width = profile.shadowMapSize || 512;
          keySpot.shadow.mapSize.height = profile.shadowMapSize || 512;
        }
      } else {
        if (keySpot) keySpot.castShadow = false;
      }
    }

    // Floor Reflections (lazy-created only on Medium/High profiles)
    if (profile.reflector) {
      ensureReflectorFloor(profile.reflectorSize);
    }
    if (reflectorFloor) {
      reflectorFloor.visible = profile.reflector;
    }
    if (groundMesh) {
      groundMesh.material.opacity = profile.reflector ? 0.65 : 0.95;
    }

    // Update HUD Buttons
    document.querySelectorAll('.quality-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.quality === profile.name);
    });

    // Update Telemetry
    if (hudTelemetry && !isAssembled) {
      hudTelemetry.textContent = `SHOWROOM // LUMINOUS WIREFRAME // ${profile.label}`;
    }

    if (triggerRender) markDirty();
  }

  // Decode base64 to binary ArrayBuffer for 100% offline & zero-CORS loading on file:///
  function base64ToArrayBufferAsync(base64, callback) {
    if (typeof fetch === 'function') {
      try {
        fetch('data:application/octet-stream;base64,' + base64)
          .then(res => res.arrayBuffer())
          .then(buffer => callback(null, buffer))
          .catch(() => syncDecode());
        return;
      } catch (e) {}
    }
    syncDecode();

    function syncDecode() {
      try {
        const binaryString = window.atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        callback(null, bytes.buffer);
      } catch (err) {
        callback(err, null);
      }
    }
  }

  function base64ToArrayBuffer(base64) {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }

  // Setup the loaded sports coupe hierarchy, materials, wireframe, and wheels
  function setupLoadedCar(gltf, onDone) {
    carModel = gltf.scene;
    carModel.position.set(0, 0, 0);
    carModel.rotation.y = 0;

    // Premium Automotive Material Palette — Smooth Satin Dark Crimson & Pitch Black Wheels
    const bodyPaintMat = new THREE.MeshStandardMaterial({
      color: 0x4E050C, // Deep Dark Futuristic Matte Crimson
      roughness: 0.30,
      metalness: 0.85,
      envMapIntensity: 1.45,
      transparent: true,
      opacity: 0.0
    });

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x030305, // Deep Smoked Obsidian Privacy Glass
      roughness: 0.06,
      metalness: 0.96,
      transparent: true,
      opacity: 0.0
    });

    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x08090C, // Jet Black Carbon Aero Trim
      roughness: 0.45,
      metalness: 0.75,
      transparent: true,
      opacity: 0.0
    });

    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x14161A, // Stealth Dark Gunmetal / Black Chrome
      roughness: 0.22,
      metalness: 0.94,
      transparent: true,
      opacity: 0.0
    });

    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x020203, // Deep Pitch Black Rubber
      roughness: 0.96,
      metalness: 0.0,
      transparent: true,
      opacity: 0.0
    });

    const brakeMat = new THREE.MeshStandardMaterial({
      color: 0x181A20, // Dark Carbon-Ceramic Steel Brake Rotor
      roughness: 0.36,
      metalness: 0.88,
      transparent: true,
      opacity: 0.0
    });

    solidMaterials.push(bodyPaintMat, glassMat, carbonMat, rimMat, tireMat, brakeMat);
    solidMaterials.forEach(m => { m.visible = false; });

    const wireWhiteMat = new THREE.LineBasicMaterial({
      color: 0xFFFFFF,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      linewidth: 1
    });
    const wireBrakeMat = new THREE.LineBasicMaterial({
      color: 0x6E0A12,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      linewidth: 1
    });
    wireframeMaterials.push(wireWhiteMat, wireBrakeMat);

    // Traverse Car Model Meshes and collect for non-blocking wireframe generation
    const wireQueue = [];
    carModel.traverse(function (child) {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        const name = (child.name || '').toLowerCase();

        // Solid material assignment: Dark Futuristic Red & Black Wheel Suite
        if (name.includes('body')) {
          child.material = bodyPaintMat;
        } else if (name.includes('glass')) {
          child.material = glassMat;
        } else if (name.includes('carbon') || name.includes('trim') || name.includes('grill') || name.includes('plastic') || name.includes('metal')) {
          child.material = carbonMat;
        } else if (name.includes('rim') || name.includes('nuts') || name.includes('chrome') || name.includes('centre') || name.includes('center') || name.includes('wheel')) {
          child.material = rimMat;
        } else if (name.includes('tire') || name.includes('tyre')) {
          child.material = tireMat;
        } else if (name.includes('brake')) {
          child.material = brakeMat;
        } else {
          child.material = carbonMat;
        }

        const isExterior = !(name.includes('carpet') || name.includes('interior') || name.includes('leather') || name.includes('steering'));
        if (isExterior) {
          const isBrake = name.includes('brake') || name.includes('caliper');
          wireQueue.push({ child, mat: isBrake ? wireBrakeMat : wireWhiteMat });
        }
      }
    });

    // Build crisp automotive EdgesGeometry in small batches to avoid main-thread stalls
    function buildWireframesBatch(startIdx) {
      const endIdx = Math.min(startIdx + 6, wireQueue.length);
      for (let i = startIdx; i < endIdx; i++) {
        const item = wireQueue[i];
        const wireGeo = new THREE.EdgesGeometry(item.child.geometry, 26);
        const wireLine = new THREE.LineSegments(wireGeo, item.mat);
        item.child.add(wireLine);
      }
      if (endIdx < wireQueue.length) {
        setTimeout(() => buildWireframesBatch(endIdx), 0);
      } else {
        finalizeCarSetup();
      }
    }

    function finalizeCarSetup() {
      // Locate and Rig Wheels & Major Component Nodes for In-Frame Engineering Assembly
      carModel.traverse(function (node) {
        const name = (node.name || '').toLowerCase();
        if (name === 'wheel_fl') wheelFL = node;
        if (name === 'wheel_fr') wheelFR = node;
        if (name === 'wheel_rl') wheelRL = node;
        if (name === 'wheel_rr') wheelRR = node;

        // In-Frame Architectural Offsets: every separated part remains 100% visible in the showroom!
        let explodeVec = null;
        if (name === 'wheel_fl') explodeVec = new THREE.Vector3(-0.55, 0, 0);              // Left side
        else if (name === 'wheel_rl') explodeVec = new THREE.Vector3(-0.55, 0, 0.14);        // Left side
        else if (name === 'wheel_fr') explodeVec = new THREE.Vector3(0.62, 0, 0);          // Right side
        else if (name === 'wheel_rr') explodeVec = new THREE.Vector3(0.62, 0, 0.14);       // Right side
        else if (name === 'body') explodeVec = new THREE.Vector3(0, 0.24, 0);              // Elevated main body
        else if (name === 'glass') explodeVec = new THREE.Vector3(0, 0.48, 0.12);          // Canopy above roof
        else if (name === 'grills') explodeVec = new THREE.Vector3(0, 0.04, -0.45);        // Front grille forward
        else if (name === 'lights' || name === 'leds') explodeVec = new THREE.Vector3(-0.22, 0.12, -0.35);
        else if (name === 'lights_red') explodeVec = new THREE.Vector3(0.22, 0.12, 0.35);
        else if (name === 'carbon_fibre_trim' || name === 'carbon fibre') explodeVec = new THREE.Vector3(0, -0.02, 0.42);
        else if (name === 'trim' || name === 'wipers') explodeVec = new THREE.Vector3(-0.28, 0.16, 0);
        else if (name === 'brakes' || name === 'metal' || name === 'chrome') explodeVec = new THREE.Vector3(0.28, 0.10, 0);

        if (explodeVec) {
          assembledComponents.push({
            node: node,
            basePos: node.position.clone(),
            explodeVec: explodeVec
          });
          // Set initial separated wireframe position
          node.position.add(explodeVec);
        }
      });

      scene.add(carModel);
      isLoaded = true;
      if (assembleBtn) assembleBtn.disabled = false;

      // Render initial wireframe car immediately BEFORE dismissing loader
      renderer.render(scene, camera);
      isSceneDirty = false;

      // Dismiss loader cleanly
      if (typeof window.__dismissCarLoader === 'function') {
        window.__dismissCarLoader();
      } else {
        const loaderBar = document.getElementById('car-loader-bar');
        const loaderPct = document.getElementById('car-loader-pct');
        if (loaderBar) loaderBar.style.width = '100%';
        if (loaderPct) loaderPct.textContent = '100%';
        setTimeout(() => {
          const loaderEl = document.getElementById('car-loader');
          if (loaderEl) loaderEl.classList.add('fade-out');
        }, 180);
      }

      // Lock initial scroll track until assembly is triggered
      if (scrollTrack) {
        scrollTrack.style.height = '100vh';
      }

      if (typeof onDone === 'function') onDone();

      // Start rendering loop
      animate();
    }

    buildWireframesBatch(0);
  }

  // CLICK INTERACTION: Precision Component Assembly Animation
  function triggerAssembly() {
    if (!isLoaded || introState !== INTRO_STATES.INTRO || isAssembling || isAssembled) return;
    isAssembling = true;
    setIntroState(INTRO_STATES.ASSEMBLING);

    // Fade out assembly button
    if (assembleStage) {
      assembleStage.classList.add('is-assembled');
    }

    if (hudTelemetry) {
      hudTelemetry.textContent = '02 // PRECISION CHASSIS ASSEMBLY ACTIVE';
    }
    if (hudIndicator) {
      hudIndicator.textContent = 'ALIGNING 3D COMPONENTS...';
    }

    if (typeof gsap === 'undefined') {
      // Fallback
      assembledComponents.forEach(c => c.node.position.copy(c.basePos));
      solidMaterials.forEach(m => { m.opacity = 1.0; m.visible = true; });
      wireframeMaterials.forEach(m => { m.opacity = 0.0; m.visible = false; });
      onAssemblyComplete();
      return;
    }

    // Safety watchdog in case GSAP timeline is interrupted
    const assemblyWatchdog = setTimeout(() => {
      if (introState === INTRO_STATES.ASSEMBLING) {
        assembledComponents.forEach(c => c.node.position.copy(c.basePos));
        solidMaterials.forEach(m => { m.opacity = 1.0; m.visible = true; });
        wireframeMaterials.forEach(m => { m.opacity = 0.0; m.visible = false; });
        onAssemblyComplete();
      }
    }, 4200);

    try {
      const assembleTl = gsap.timeline({
        onComplete: () => {
          clearTimeout(assemblyWatchdog);
          onAssemblyComplete();
        }
      });

      // Phase 1: Precision components glide from left and right into zero-offset alignment
      assembleTl.to(assemblyState, {
        progress: 0.0,
        duration: 1.85,
        ease: 'power3.inOut',
        onUpdate: () => {
          assembledComponents.forEach(c => {
            c.node.position.copy(c.basePos).addScaledVector(c.explodeVec, assemblyState.progress);
          });
          markDirty();
        }
      }, 0);

      // Subtle camera drift during assembly for cinematic impact
      assembleTl.to(camera.position, {
        x: -3.05,
        y: 0.88,
        z: -3.95,
        duration: 1.85,
        ease: 'power2.inOut',
        onUpdate: markDirty
      }, 0);

      // Phase 2: Once components dock, dissolve wireframe into satin Matte Red finish
      assembleTl.to(assemblyState, {
        wireframeAlpha: 0.0,
        solidAlpha: 1.0,
        duration: 1.1,
        ease: 'power2.inOut',
        onUpdate: () => {
          const showWire = assemblyState.wireframeAlpha > 0.01;
          const showSolid = assemblyState.solidAlpha > 0.01;
          wireframeMaterials.forEach(m => { m.opacity = assemblyState.wireframeAlpha; m.visible = showWire; });
          solidMaterials.forEach(m => { m.opacity = assemblyState.solidAlpha; m.visible = showSolid; });
          markDirty();
        }
      }, '-=0.35');
    } catch (err) {
      clearTimeout(assemblyWatchdog);
      assembledComponents.forEach(c => c.node.position.copy(c.basePos));
      solidMaterials.forEach(m => { m.opacity = 1.0; m.visible = true; });
      wireframeMaterials.forEach(m => { m.opacity = 0.0; m.visible = false; });
      onAssemblyComplete();
    }
  }

  // Once assembled, unlock page scrolling and enable camera tyre approach
  function onAssemblyComplete() {
    if (isAssembled) return;
    isAssembled = true;
    isAssembling = false;
    setIntroState(INTRO_STATES.ASSEMBLED);
    removeScrollLockHandlers();

    if (hudTelemetry) {
      hudTelemetry.textContent = `03 // DARK FUTURISTIC CRIMSON ENGAGED // ${QUALITY_PROFILES[currentQuality].label}`;
    }
    if (hudIndicator) {
      hudIndicator.textContent = 'SCROLL TO EXPLORE';
    }

    const scrollCue = document.getElementById('car-scroll-cue');
    if (scrollCue) {
      scrollCue.style.opacity = '1';
    }

    // Expand scroll track to 240vh so end: 'bottom top' meets #hero flush with zero blank gap
    if (scrollTrack) {
      scrollTrack.style.height = '240vh';
    }

    if (!userPrefersReducedMotion) {
      initScrollTimeline();
      if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.refresh();
      }
    }

    markDirty();
  }

  // SCROLL INTERACTION: Camera Approaches The Front Tyre
  // Wheel remains stationary (no rotation), no smoke, movement is entirely camera-driven
  function initScrollTimeline() {
    if (scrollTriggerInstance) return;
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    // Camera trajectory state
    const camProxy = {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
      targetX: cameraTarget.x,
      targetY: cameraTarget.y,
      targetZ: cameraTarget.z,
      fov: 40
    };

    const bgTextEl = document.getElementById('car-bg-text');
    const hudOverlayEl = document.querySelector('.car-hud-overlay');
    const siteHeaderEl = document.querySelector('.site-header');
    const curtainEl = document.getElementById('car-intro-curtain');

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#car-scroll-track',
        start: 0,
        end: () => (scrollTrack && scrollTrack.offsetHeight ? scrollTrack.offsetHeight : Math.round(window.innerHeight * 2.4)),
        scrub: 0.35, // Responsive bidirectional scrub; ends at exact top edge of #hero
        onUpdate: (self) => {
          if (activeStudio !== 'aiml') return;
          isUserScrolling = true;
          updateScrollHUD(self.progress);
          markDirty();
        }
      }
    });

    // 1. Initial Gliding Approach toward Left Flank (Scroll 0% -> 35%)
    tl.to(camProxy, {
      x: -2.1,
      y: 0.52,
      z: -2.4,
      targetX: -0.65,
      targetY: 0.38,
      targetZ: -1.05,
      fov: 36,
      ease: 'power2.inOut',
      duration: 3.5
    }, 0);

    // 2. Focused Framing on Front Tyre Profile (Scroll 35% -> 70%)
    // The camera glides directly orthogonal to front-left wheel
    tl.to(camProxy, {
      x: -1.35,
      y: 0.3580,
      z: -1.1553,
      targetX: WHEEL_FL_CENTER.x,
      targetY: WHEEL_FL_CENTER.y,
      targetZ: WHEEL_FL_CENTER.z,
      fov: 30,
      ease: 'power2.inOut',
      duration: 3.5
    }, 3.5);

    // 3. Ultra Macro Framing: Tyre Rubber Fills The Viewport (Scroll 70% -> 100%)
    // Camera moves within centimeters of the tyre sidewall, filling the screen
    tl.to(camProxy, {
      x: -0.96,
      y: 0.3580,
      z: -1.1553,
      targetX: -0.8425,
      targetY: 0.3580,
      targetZ: -1.1553,
      fov: 24,
      ease: 'power1.in',
      duration: 3.0
    }, 7.0);

    // Frame update hook: deterministically drive camera + stage opacities in both directions
    tl.eventCallback('onUpdate', function () {
      const p = tl.progress();

      camera.position.set(camProxy.x, camProxy.y, camProxy.z);
      cameraTarget.set(camProxy.targetX, camProxy.targetY, camProxy.targetZ);
      camera.lookAt(cameraTarget);

      if (camera.fov !== camProxy.fov) {
        camera.fov = camProxy.fov;
        camera.updateProjectionMatrix();
      }

      if (bgTextEl) {
        const bgAlpha = Math.max(0, Math.min(1, 1 - p / 0.28));
        bgTextEl.style.opacity = bgAlpha.toFixed(3);
        bgTextEl.style.transform = `translateY(${(-50 * (1 - bgAlpha)).toFixed(1)}px)`;
      }

      const stageAlpha = p < 0.90 ? 1 : Math.max(0, 1 - (p - 0.90) / 0.10);
      if (container) container.style.opacity = stageAlpha.toFixed(3);
      if (curtainEl) curtainEl.style.opacity = stageAlpha.toFixed(3);
      if (hudOverlayEl) hudOverlayEl.style.opacity = stageAlpha.toFixed(3);

      if (siteHeaderEl) {
        const headerAlpha = p < 0.94 ? 0 : Math.min(1, (p - 0.94) / 0.06);
        siteHeaderEl.style.opacity = headerAlpha.toFixed(3);
        siteHeaderEl.style.pointerEvents = headerAlpha > 0.5 ? 'all' : 'none';
      }

      markDirty();
    });

    scrollTriggerInstance = tl.scrollTrigger;
  }

  // Update HUD Telemetry based on scroll progress (fully reversible)
  function updateScrollHUD(progress) {
    if (!isAssembled) return;

    if (progress >= 0.94) {
      document.body.classList.add('past-car-intro');
      if (introState !== INTRO_STATES.PAST) setIntroState(INTRO_STATES.PAST);
    } else {
      document.body.classList.remove('past-car-intro');
      if (progress <= 0.01) {
        if (introState !== INTRO_STATES.ASSEMBLED) setIntroState(INTRO_STATES.ASSEMBLED);
      } else {
        if (introState !== INTRO_STATES.EXPLORING) setIntroState(INTRO_STATES.EXPLORING);
      }
    }

    if (hudTelemetry) {
      if (progress <= 0.01) {
        hudTelemetry.textContent = `03 // DARK FUTURISTIC CRIMSON ENGAGED // ${QUALITY_PROFILES[currentQuality].label}`;
      } else if (progress < 0.35) {
        hudTelemetry.textContent = `CAMERA SWEEP // PERSPECTIVE FRAMING // ${Math.round(progress * 100)}%`;
      } else if (progress < 0.75) {
        hudTelemetry.textContent = `MACRO WHEEL LOCK // APPROACHING TYRE // ${Math.round(progress * 100)}%`;
      } else {
        hudTelemetry.textContent = `TYRE VIEWPORT TRANSITION // ENTERING AI/ML STUDIO`;
      }
    }

    if (hudIndicator) {
      if (progress <= 0.01) {
        hudIndicator.textContent = 'SCROLL TO EXPLORE';
      } else if (progress < 0.85) {
        hudIndicator.textContent = `SCROLL TO EXPLORE TYRE · ${Math.round(progress * 100)}%`;
      } else {
        hudIndicator.textContent = `TRANSITIONING INTO AI/ML STUDIO`;
      }
    }

    if (progress < 0.94) {
      markDirty();
    }
  }

  function skipToPortfolio(instant) {
    if (typeof window.__dismissCarLoader === 'function') {
      window.__dismissCarLoader();
    }
    setIntroState(INTRO_STATES.PAST);
    removeScrollLockHandlers();
    document.body.classList.add('past-car-intro');
    assembledComponents.forEach(c => c.node.position.copy(c.basePos));
    solidMaterials.forEach(m => { m.opacity = 1.0; m.visible = true; });
    wireframeMaterials.forEach(m => { m.opacity = 0.0; m.visible = false; });
    isAssembled = true;
    isAssembling = false;
    if (assembleStage) assembleStage.classList.add('is-assembled');
    if (scrollTrack && scrollTrack.style.height !== '240vh') {
      scrollTrack.style.height = '240vh';
    }
    if (isLoaded && !userPrefersReducedMotion && !scrollTriggerInstance) {
      initScrollTimeline();
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    }

    const targetSection = document.getElementById('hero') || document.querySelector('.site-header');
    if (targetSection) {
      targetSection.scrollIntoView({ behavior: instant ? 'auto' : 'smooth' });
    } else {
      window.scrollTo({
        top: scrollTrack ? scrollTrack.offsetHeight : window.innerHeight,
        behavior: instant ? 'auto' : 'smooth'
      });
    }
  }
  window.__skipCarIntro = () => skipToPortfolio(false);

  // Load and Rig 3D Sports Coupe (Async GLB on HTTP/HTTPS, lazy Base64 fallback on file:///)
  function loadCarModel(onDone) {
    const loader = new THREE.GLTFLoader();

    function handleLoadSuccess(gltf) {
      setupLoadedCar(gltf, onDone);
    }

    function handleLoadFailure(err) {
      console.warn('Car model load fallback:', err);
      showFallback();
    }

    function parseBase64Bundle() {
      base64ToArrayBufferAsync(window.SPORTS_COUPE_GLB_BASE64, (err, arrayBuffer) => {
        if (err || !arrayBuffer) {
          handleLoadFailure(err || new Error('Empty base64 buffer'));
          return;
        }
        try {
          loader.parse(arrayBuffer, '', handleLoadSuccess, handleLoadFailure);
        } catch (parseErr) {
          handleLoadFailure(parseErr);
        }
      });
    }

    // On file:///, dynamically load base64 bundle to bypass CORS without bloating HTTP payloads
    if (window.location.protocol === 'file:') {
      if (window.SPORTS_COUPE_GLB_BASE64) {
        parseBase64Bundle();
      } else {
        const s = document.createElement('script');
        s.src = 'js/models/sports-coupe-base64.js?v=3.3';
        s.async = true;
        s.onload = parseBase64Bundle;
        s.onerror = () => loader.load('assets/models/sports-coupe.glb', handleLoadSuccess, null, handleLoadFailure);
        document.body.appendChild(s);
      }
      return;
    }

    // On HTTP/HTTPS: load binary GLB asynchronously (zero synchronous JS parse blocking)
    loader.load('assets/models/sports-coupe.glb', handleLoadSuccess, null, handleLoadFailure);
  }

  // Setup Event Listeners
  function setupEventListeners() {
    // Click to Assemble on Button
    if (assembleBtn) {
      assembleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        triggerAssembly();
      });
    }

    // Click on 3D Container to Assemble before assembled
    if (container) {
      container.addEventListener('click', function () {
        if (!isAssembled && !isAssembling) {
          triggerAssembly();
        }
      });
    }

    // Quality Profile Buttons
    document.querySelectorAll('.quality-btn').forEach(btn => {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const qualityKey = this.dataset.quality;
        if (qualityKey && QUALITY_PROFILES[qualityKey]) {
          applyQualityProfile(qualityKey, true);
        }
      });
    });

    // Skip Intro Action
    if (hudSkipBtn) {
      hudSkipBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        skipToPortfolio(false);
      });
    }

    // Pause rendering when tab is hidden (saves 100% CPU/GPU)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        markDirty();
      }
    });

    // Resize handler
    window.addEventListener('resize', onWindowResize, { passive: true });
  }

  function onWindowResize() {
    if (!camera || !renderer) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / Math.max(1, height);

    camera.aspect = aspect;
    if (!scrollTriggerInstance || scrollTriggerInstance.progress < 0.05) {
      camera.fov = getResponsiveBaseFov(aspect);
      if (!isAssembled && !isAssembling) {
        const initPos = getResponsiveInitialCamPos(aspect);
        camera.position.set(initPos.x, initPos.y, initPos.z);
        camera.lookAt(cameraTarget);
      }
    }
    camera.updateProjectionMatrix();

    const profile = QUALITY_PROFILES[currentQuality] || QUALITY_PROFILES.low;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, profile.dpr));

    if (reflectorFloor && reflectorFloor.getRenderTarget && profile.reflector) {
      const texSize = profile.reflectorSize || 512;
      reflectorFloor.getRenderTarget().setSize(texSize, texSize);
    }

    if (scrollTriggerInstance) {
      scrollTriggerInstance.refresh();
    }

    markDirty();
  }

  // Render Loop with Demand-Based Rendering & Safe Bidirectional Restart
  let lastBreathRender = 0;
  function animate(now) {
    // Pause loop when inactive studio or completely past the car intro
    if (activeStudio !== 'aiml' || introState === INTRO_STATES.PAST || document.body.classList.contains('past-car-intro')) {
      idleAnimFrame = null;
      return;
    }

    idleAnimFrame = requestAnimationFrame(animate);

    if (document.hidden) return;

    // On medium/high profiles, subtle throttled showroom breathing (~20fps).
    // On low (iGPU) profile, pure demand-based rendering (0% idle GPU/CPU).
    if (currentQuality !== 'low' && carModel && (!scrollTriggerInstance || scrollTriggerInstance.progress < 0.08)) {
      if (!now || now - lastBreathRender > 50) {
        lastBreathRender = now || 0;
        const time = clock ? clock.getElapsedTime() : 0;
        carModel.position.y = Math.sin(time * 1.5) * 0.0025;
        isSceneDirty = true;
      }
    }

    if (isSceneDirty) {
      renderer.render(scene, camera);
      isSceneDirty = false;
    }
  }

  // Boot on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
