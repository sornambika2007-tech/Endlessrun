import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';

export interface MaterialLibrary {
  trackBed: THREE.MeshStandardMaterial;
  railSteel: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  platformDeck: THREE.MeshStandardMaterial;
  canopyBlue: THREE.MeshStandardMaterial;
  canopyTrim: THREE.MeshStandardMaterial;
  steelPost: THREE.MeshStandardMaterial;
  hazardStripe: THREE.MeshStandardMaterial;
  woodCrate: THREE.MeshStandardMaterial;
  clearanceSign: THREE.MeshStandardMaterial;
  stationSign: THREE.MeshStandardMaterial;
  rampDeck: THREE.MeshStandardMaterial;
  trainSideWindows: THREE.MeshStandardMaterial;
  trainLiveries: { body: THREE.MeshPhysicalMaterial; stripe: THREE.MeshStandardMaterial }[];
  trainRoof: THREE.MeshStandardMaterial;
  trainUnderbody: THREE.MeshStandardMaterial;
  trainHeadlight: THREE.MeshStandardMaterial;
  trainTaillight: THREE.MeshStandardMaterial;
  buildingMats: THREE.MeshStandardMaterial[];
  treeTrunk: THREE.MeshStandardMaterial;
  treeFoliage: THREE.MeshStandardMaterial[];
  coinGold: THREE.MeshPhysicalMaterial;
  coinRim: THREE.MeshStandardMaterial;
  coneOrange: THREE.MeshStandardMaterial;
  coneWhite: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(textures: ProceduralTextureSet): MaterialLibrary {
  const trackBed = new THREE.MeshStandardMaterial({
    map: textures.trackBed,
    roughness: 0.92,
    metalness: 0.04,
  });

  const railSteel = new THREE.MeshStandardMaterial({
    color: 0xd0d8e2,
    roughness: 0.24,
    metalness: 0.9,
  });

  const concrete = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.85,
    metalness: 0.05,
  });

  const concreteDark = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.88,
    metalness: 0.08,
  });

  const grass = new THREE.MeshStandardMaterial({
    color: 0x5aa44a,
    roughness: 0.95,
    metalness: 0.0,
  });

  const platformDeck = new THREE.MeshStandardMaterial({
    map: textures.platformDeck,
    roughness: 0.72,
    metalness: 0.06,
  });

  const canopyBlue = new THREE.MeshStandardMaterial({
    color: 0x0f4c9c,
    roughness: 0.42,
    metalness: 0.45,
  });

  const canopyTrim = new THREE.MeshStandardMaterial({
    color: 0xff5a36,
    roughness: 0.48,
    metalness: 0.2,
  });

  const steelPost = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.76,
  });

  const hazardStripe = new THREE.MeshStandardMaterial({
    map: textures.hazardStripe,
    roughness: 0.52,
    metalness: 0.12,
  });

  const woodCrate = new THREE.MeshStandardMaterial({
    map: textures.woodCrate,
    roughness: 0.84,
    metalness: 0.05,
  });

  const clearanceSign = new THREE.MeshStandardMaterial({
    map: textures.clearanceSign,
    roughness: 0.4,
    metalness: 0.2,
    emissive: new THREE.Color(0x2a180a),
    emissiveIntensity: 0.45,
  });

  const stationSign = new THREE.MeshStandardMaterial({
    map: textures.stationSign,
    roughness: 0.36,
    metalness: 0.15,
    emissive: new THREE.Color(0x0b2c63),
    emissiveIntensity: 0.35,
  });

  const rampDeck = new THREE.MeshStandardMaterial({
    map: textures.rampDeck,
    roughness: 0.52,
    metalness: 0.38,
  });

  const trainSideWindows = new THREE.MeshStandardMaterial({
    map: textures.trainSideWindows,
    transparent: true,
    roughness: 0.14,
    metalness: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const makeLivery = (bodyHex: number, stripeHex: number) => ({
    body: new THREE.MeshPhysicalMaterial({
      color: bodyHex,
      roughness: 0.28,
      metalness: 0.35,
      clearcoat: 0.75,
      clearcoatRoughness: 0.18,
    }),
    stripe: new THREE.MeshStandardMaterial({
      color: stripeHex,
      roughness: 0.35,
      metalness: 0.25,
    }),
  });

  const trainLiveries = [
    makeLivery(0x0d5bd9, 0xff5a36), // Transit Cobalt & Coral
    makeLivery(0xef4444, 0xfbbf24), // Express Vermilion & Gold
    makeLivery(0x0d9488, 0xf8fafc), // Metro Emerald & White
    makeLivery(0xf59e0b, 0x0f172a), // City Amber & Charcoal
  ];

  const trainRoof = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.58,
    metalness: 0.25,
  });

  const trainUnderbody = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.72,
    metalness: 0.62,
  });

  const trainHeadlight = new THREE.MeshStandardMaterial({
    color: 0xfff8d6,
    emissive: new THREE.Color(0xffe082),
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const trainTaillight = new THREE.MeshStandardMaterial({
    color: 0xff4444,
    emissive: new THREE.Color(0xff2222),
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const buildingMats = textures.buildingFacades.map(
    (map) =>
      new THREE.MeshStandardMaterial({
        map,
        roughness: 0.74,
        metalness: 0.08,
      }),
  );

  const treeTrunk = new THREE.MeshStandardMaterial({
    color: 0x6f4b2f,
    roughness: 0.94,
    metalness: 0.0,
  });

  const treeFoliage = [
    new THREE.MeshStandardMaterial({ color: 0x3b8c42, roughness: 0.85, metalness: 0.0 }),
    new THREE.MeshStandardMaterial({ color: 0x4ca64f, roughness: 0.82, metalness: 0.0 }),
    new THREE.MeshStandardMaterial({ color: 0x68b648, roughness: 0.82, metalness: 0.0 }),
  ];

  const coinGold = new THREE.MeshPhysicalMaterial({
    color: 0xffc400,
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 0.5,
    emissive: new THREE.Color(0x6b4200),
    emissiveIntensity: 0.28,
  });

  const coinRim = new THREE.MeshStandardMaterial({
    color: 0xffeb85,
    metalness: 0.95,
    roughness: 0.12,
  });

  const coneOrange = new THREE.MeshStandardMaterial({
    color: 0xff5a22,
    roughness: 0.42,
    metalness: 0.05,
  });

  const coneWhite = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.1,
    emissive: new THREE.Color(0x334155),
    emissiveIntensity: 0.15,
  });

  const lampGlow = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xffe699),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.52,
  });

  const all: THREE.Material[] = [
    trackBed,
    railSteel,
    concrete,
    concreteDark,
    grass,
    platformDeck,
    canopyBlue,
    canopyTrim,
    steelPost,
    hazardStripe,
    woodCrate,
    clearanceSign,
    stationSign,
    rampDeck,
    trainSideWindows,
    trainRoof,
    trainUnderbody,
    trainHeadlight,
    trainTaillight,
    treeTrunk,
    coinGold,
    coinRim,
    coneOrange,
    coneWhite,
    lampGlow,
    contactShadow,
    ...trainLiveries.flatMap((l) => [l.body, l.stripe]),
    ...buildingMats,
    ...treeFoliage,
  ];

  return {
    trackBed,
    railSteel,
    concrete,
    concreteDark,
    grass,
    platformDeck,
    canopyBlue,
    canopyTrim,
    steelPost,
    hazardStripe,
    woodCrate,
    clearanceSign,
    stationSign,
    rampDeck,
    trainSideWindows,
    trainLiveries,
    trainRoof,
    trainUnderbody,
    trainHeadlight,
    trainTaillight,
    buildingMats,
    treeTrunk,
    treeFoliage,
    coinGold,
    coinRim,
    coneOrange,
    coneWhite,
    lampGlow,
    contactShadow,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
