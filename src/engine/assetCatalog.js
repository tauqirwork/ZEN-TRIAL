/**
 * Automated Semantic Asset Catalog.
 * Maps property-layout.json furniture types/purposes to verified CC0 3D GLTF models,
 * orientation rules, and fitting behavior without manual positioning.
 */
export const FURNITURE_ASSET_CATALOG = {
  sofa_3seater: {
    modelId: 'Sofa_01',
    purpose: 'Living room primary 3-seater seating',
    rotateY: Math.PI, // Sofa_01 faces +Z natively; flip to face -Z into living room
    fitMode: 'box',
    props: [
      { modelId: 'throw_pillows_01', offset: [-0.65, 0.36, -0.05], target: [0.42, 0.34, 0.34], rotY: 0.25 },
      { modelId: 'throw_pillows_01', offset: [0.65, 0.36, -0.05], target: [0.42, 0.34, 0.34], rotY: -0.25 }
    ]
  },
  coffee_table_bob: {
    modelId: 'coffee_table_round_01',
    purpose: 'Round center coffee table',
    rotateY: 0,
    fitMode: 'uniform',
    props: [
      { modelId: 'wooden_bowl_01', offset: [-0.10, 0.36, -0.04], target: [0.24, 0.08, 0.24], rotY: 0.2 },
      { modelId: 'ceramic_vase_01', offset: [0.12, 0.36, 0.06], target: [0.12, 0.22, 0.12], rotY: 0 }
    ]
  },
  lounge_chair: {
    modelId: 'mid_century_lounge_chair',
    purpose: 'Accent lounge armchair',
    rotateY: 0.55,
    fitMode: 'uniform'
  },
  dining_set: {
    modelId: 'dining_table',
    purpose: '4-seater dining table with matching chairs',
    rotateY: Math.PI / 2, // Native table is W=2.26 x D=1.39; rotate 90deg to match 0.90 x 1.50 slot
    fitMode: 'box',
    props: [
      { modelId: 'wooden_bowl_01', offset: [0, 0.74, 0.12], target: [0.26, 0.08, 0.26], rotY: 0 },
      { modelId: 'ceramic_vase_01', offset: [0, 0.74, -0.16], target: [0.13, 0.24, 0.13], rotY: 0.4 },
      { modelId: 'dining_chair_02', offset: [0.44, 0, -0.34], target: [0.45, 0.92, 0.50], rotY: -Math.PI / 2 },
      { modelId: 'dining_chair_02', offset: [0.44, 0, 0.34], target: [0.45, 0.92, 0.50], rotY: -Math.PI / 2 },
      { modelId: 'dining_chair_02', offset: [0, 0, -0.68], target: [0.45, 0.92, 0.50], rotY: 0 },
      { modelId: 'dining_chair_02', offset: [0, 0, 0.68], target: [0.45, 0.92, 0.50], rotY: Math.PI }
    ]
  },
  nightstand: {
    modelId: 'ClassicNightstand_01',
    purpose: 'Bedroom bedside table',
    rotateY: 0,
    fitMode: 'uniform'
  },
  entry_console: {
    modelId: 'modern_wooden_cabinet',
    purpose: 'Foyer shoe & storage cabinet',
    rotateY: Math.PI,
    fitMode: 'box',
    props: [
      { modelId: 'brass_vase_01', offset: [0, 0.92, 0], target: [0.14, 0.28, 0.14], rotY: 0 }
    ]
  }
};

export const DECOR_MODEL_IDS = {
  studyChair: 'GreenChair_01',
  laptop: 'classic_laptop',
  deskLamp: 'desk_lamp_arm_01',
  diya: 'brass_diya_lantern',
  brassVase: 'brass_vase_01',
  ceramicVase: 'ceramic_vase_01',
  kettle: 'vintage_electric_kettle',
  bowl: 'wooden_bowl_01',
  mediaConsole: 'modern_wooden_cabinet',
  ceilingFan: 'ceiling_fan',
  plants: ['potted_plant_01', 'potted_plant_02', 'calathea_orbifolia_01', 'potted_plant_04']
};
