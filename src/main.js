import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import './styles/main.css';
import { DESIGN_THEMES } from './data/themes.js';
import { buildArchitecture } from './engine/buildArchitecture.js';
import { applyClientOptions, buildFurniture } from './engine/buildFurniture.js';
import { createLightingRig } from './engine/lighting.js';
import { applyThemeToMaterials, createMaterialRegistry } from './engine/materials.js';
import { NavigationController } from './engine/navigation.js';
import { WalkthroughRecorder } from './engine/videoRecorder.js';
import { MinimapController } from './ui/minimap.js';
import { setupHud } from './ui/hud.js';

async function init() {
  const res = await fetch('/data/property-layout.json');
  const layout = await res.json();

  const isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  const canvas = document.getElementById('scene-canvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();

  // Environment reflection map for bronze mirror, fluted glass, polished marble & brass
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.56;

  // 56° natural architectural focal length (minimizes perspective distortion)
  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.08, 120);

  // Photographic post-processing pipeline: RenderPass + subtle warm Bloom + ACES OutputPass
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    isMobile ? 0.14 : 0.2,
    0.45,
    0.91
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const state = {
    themeId: 'modern_luxury',
    lightingId: 'warm_daylight',
    options: {
      masterWall: 'bronze_mirror',
      livingMedia: 'tv',
      partition: 'cnc_jali'
    }
  };

  // Single-build geometry + reactive PBR material registry for instant zero-reload theme switching
  const materials = createMaterialRegistry(DESIGN_THEMES[state.themeId]);
  const archResult = buildArchitecture(layout, materials);
  const furnResult = buildFurniture(layout, materials, state.options, isMobile);
  scene.add(archResult.archGroup);
  scene.add(furnResult.furnitureGroup);

  const lightingRig = createLightingRig(scene, renderer, isMobile);
  lightingRig.applyMode(
    state.lightingId,
    furnResult.dynamicRefs.footLightMeshes,
    materials.coveEmissive
  );

  let hud = null;
  const recorder = new WalkthroughRecorder(canvas, ({ recording, elapsedSec }) => {
    hud?.updateRecordButton(recording, elapsedSec);
  });

  const nav = new NavigationController(camera, canvas, layout, (change) => {
    if (change.mode) {
      archResult.ceilingGroup.visible = change.mode === 'firstperson';
      hud?.updateViewButtons(change.mode);
    }
    if (change.tourActive !== undefined) {
      hud?.updateTourButton(change.tourActive);
    }
  });

  const minimap = new MinimapController(
    document.getElementById('minimap-canvas'),
    layout,
    (x, z) => nav.teleportTo(x, z)
  );

  hud = setupHud(layout, state, {
    onSelectRoom: (roomId) => {
      nav.stopTour();
      nav.flyToRoom(roomId);
    },
    onChangeView: (mode) => {
      nav.stopTour();
      nav.setMode(mode);
    },
    onChangeTheme: (themeId) => {
      state.themeId = themeId;
      applyThemeToMaterials(materials, DESIGN_THEMES[themeId]);
    },
    onOptionChange: (key, val) => {
      state.options[key] = val;
      applyClientOptions(furnResult.dynamicRefs, state.options);
    },
    onChangeLighting: (lightingId) => {
      state.lightingId = lightingId;
      lightingRig.applyMode(
        state.lightingId,
        furnResult.dynamicRefs.footLightMeshes,
        materials.coveEmissive
      );
    },
    onToggleTour: () => {
      if (recorder.isRecording) recorder.stop();
      nav.toggleTour();
    },
    onSnapshot: () => {
      composer.render();
      const room = nav.getActiveRoom()?.id || nav.mode;
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `Flat-601-${room}-${state.themeId}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    },
    onToggleRecord: () => {
      if (recorder.isRecording) {
        recorder.stop();
        nav.stopTour();
      } else {
        nav.setMode('firstperson');
        const started = recorder.start(`Flat-601-${state.themeId}-Walkthrough.webm`);
        if (started) {
          nav.startTour({
            loop: false,
            stepDuration: 3.6,
            onComplete: () => {
              if (recorder.isRecording) recorder.stop();
            }
          });
        }
      }
    },
    onJoystick: (x, y) => nav.setJoystick(x, y)
  });

  const params = new URLSearchParams(window.location.search);
  const initialRoom = params.get('room') || 'living_room';
  const cleanUi = params.get('clean') === '1';
  if (cleanUi) {
    document
      .querySelectorAll('.hud-topbar, .room-bar, .design-drawer, .minimap-card, .controls-hint, .touch-controls')
      .forEach((el) => {
        el.style.display = 'none';
      });
  }
  nav.flyToRoom(initialRoom, cleanUi);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    bloomPass.setSize(window.innerWidth, window.innerHeight);
  });

  const clock = new THREE.Clock();
  let lastRoomId = null;

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const elapsed = clock.elapsedTime;

    nav.update(dt);

    if (furnResult.dynamicRefs.jhulaSwingPivot) {
      furnResult.dynamicRefs.jhulaSwingPivot.rotation.z = Math.sin(elapsed * 1.15) * 0.045;
    }

    const activeRoom = nav.getActiveRoom();
    if (activeRoom && activeRoom.id !== lastRoomId) {
      lastRoomId = activeRoom.id;
      hud.updateActiveRoom(activeRoom);
    }

    minimap.render(nav.fpPos, nav.yaw, activeRoom?.id || null);
    composer.render();
  }

  animate();
}

init().catch((err) => {
  console.error('Failed to initialize 3D visualization:', err);
});
