import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const modelCache = new Map();

/**
 * Loads and caches a GLTF model from /models/<id>/<id>.gltf.
 */
export function loadModelTemplate(modelId) {
  if (!modelCache.has(modelId)) {
    const url = `/models/${modelId}/${modelId}.gltf`;
    const promise = loader
      .loadAsync(url)
      .then((gltf) => {
        const scene = gltf.scene || gltf.scenes[0];
        scene.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            if (obj.material) {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const m of mats) {
                if ('envMapIntensity' in m) m.envMapIntensity = 1.15;
              }
            }
          }
        });
        return scene;
      })
      .catch((err) => {
        console.warn(`Could not load model ${modelId}:`, err);
        return null;
      });
    modelCache.set(modelId, promise);
  }
  return modelCache.get(modelId);
}

/**
 * Clones a loaded GLTF, scales it cleanly to fit target [w, h, d],
 * centers X/Z at (0, 0), and grounds minY to 0 (or hangs from maxY=0 if hangFromTop).
 */
export async function instantiateFittedModel(
  modelId,
  { targetW, targetH, targetD, rotateY = 0, fitMode = 'uniform', hangFromTop = false, tintHex = null } = {}
) {
  const template = await loadModelTemplate(modelId);
  if (!template) return null;

  const wrapper = new THREE.Group();
  const inner = template.clone(true);
  inner.rotation.y = rotateY;
  wrapper.add(inner);

  // Apply subtle optional material tinting while keeping scanned PBR maps intact
  if (tintHex !== null) {
    const tint = new THREE.Color(tintHex);
    inner.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        obj.material = obj.material.clone();
        if (obj.material.color) {
          obj.material.color.lerp(tint, 0.35);
        }
      }
    });
  }

  wrapper.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const sx = targetW && size.x > 0.001 ? targetW / size.x : 1;
  const sy = targetH && size.y > 0.001 ? targetH / size.y : 1;
  const sz = targetD && size.z > 0.001 ? targetD / size.z : 1;

  if (fitMode === 'box') {
    inner.scale.set(sx, sy, sz);
  } else {
    const s = Math.min(sx, sy, sz);
    inner.scale.setScalar(s);
  }

  wrapper.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(inner);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  inner.position.x -= scaledCenter.x;
  inner.position.z -= scaledCenter.z;
  inner.position.y -= hangFromTop ? scaledBox.max.y : scaledBox.min.y;

  return wrapper;
}

export async function preloadAllModels(modelIds) {
  await Promise.all(modelIds.map((id) => loadModelTemplate(id)));
}
