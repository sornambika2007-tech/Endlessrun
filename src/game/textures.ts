import * as THREE from 'three';

export interface ProceduralTextureSet {
  trackBed: THREE.CanvasTexture;
  platformDeck: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  woodCrate: THREE.CanvasTexture;
  clearanceSign: THREE.CanvasTexture;
  stationSign: THREE.CanvasTexture;
  rampDeck: THREE.CanvasTexture;
  buildingFacades: THREE.CanvasTexture[];
  contactShadow: THREE.CanvasTexture;
  skyGradient: THREE.CanvasTexture;
  trainSideWindows: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  options?: { repeatX?: number; repeatY?: number; isColor?: boolean; clamp?: boolean },
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (options?.isColor !== false) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = maxAnisotropy;
  if (options?.clamp) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  if (options?.repeatX || options?.repeatY) {
    tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  }
  tex.needsUpdate = true;
  return tex;
}

function createTrackBedTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base gravel ballast
  ctx.fillStyle = '#5c5b58';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle ballast pebbles
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1.5 + Math.random() * 3.8;
    const shade = 70 + Math.floor(Math.random() * 55);
    const warm = Math.floor(Math.random() * 14);
    ctx.fillStyle = `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.6)}, ${shade})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark recessed strips between 3 tracks for clear lane readability
  const laneCenters = [88, 256, 424];
  for (const cx of laneCenters) {
    const grad = ctx.createLinearGradient(cx - 72, 0, cx + 72, 0);
    grad.addColorStop(0, 'rgba(30,30,32,0.45)');
    grad.addColorStop(0.2, 'rgba(130,126,118,0.12)');
    grad.addColorStop(0.5, 'rgba(155,150,140,0.18)');
    grad.addColorStop(0.8, 'rgba(130,126,118,0.12)');
    grad.addColorStop(1, 'rgba(30,30,32,0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 72, 0, 144, 512);

    // Concrete sleepers / wooden ties
    for (let row = 0; row < 12; row++) {
      const y = row * (512 / 12) + 8;
      ctx.fillStyle = 'rgba(20, 18, 16, 0.35)';
      ctx.fillRect(cx - 56, y + 6, 112, 16);

      ctx.fillStyle = row % 2 === 0 ? '#786858' : '#706152';
      ctx.fillRect(cx - 54, y, 108, 15);
      ctx.fillStyle = 'rgba(255,245,230,0.12)';
      ctx.fillRect(cx - 54, y, 108, 3);

      // Rail fastener plates
      ctx.fillStyle = '#3b3d42';
      ctx.fillRect(cx - 38, y + 1, 12, 13);
      ctx.fillRect(cx + 26, y + 1, 12, 13);
    }
  }

  // Painted yellow/white lane boundary markers
  ctx.fillStyle = 'rgba(245, 240, 224, 0.25)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(170, y + 8, 4, 34);
    ctx.fillRect(338, y + 8, 4, 34);
  }

  return finalizeTexture(canvas, maxAnisotropy, { repeatX: 1, repeatY: 3 });
}

function createPlatformDeckTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d8dce2';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle tile grid
  ctx.strokeStyle = 'rgba(90, 100, 115, 0.24)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Slight tile tint variance
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 8; y++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(100,112,130,0.06)';
      ctx.fillRect(x * 64 + 1, y * 64 + 1, 62, 62);
    }
  }

  // Yellow tactile warning edge strips on both sides
  const drawTactile = (sx: number) => {
    ctx.fillStyle = '#f5b800';
    ctx.fillRect(sx, 0, 24, 512);
    ctx.fillStyle = '#d49a00';
    for (let y = 8; y < 512; y += 16) {
      ctx.beginPath();
      ctx.arc(sx + 7, y, 2.5, 0, Math.PI * 2);
      ctx.arc(sx + 17, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawTactile(8);
  drawTactile(224);

  return finalizeTexture(canvas, maxAnisotropy, { repeatX: 1, repeatY: 2 });
}

function createHazardStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffb800';
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = '#1b2029';
  for (let i = -128; i < 384; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 128);
    ctx.lineTo(i + 24, 128);
    ctx.lineTo(i + 88, 0);
    ctx.lineTo(i + 64, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle top/bottom white reflective trim
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(0, 0, 256, 8);
  ctx.fillRect(0, 120, 256, 8);

  return finalizeTexture(canvas, maxAnisotropy, { repeatX: 1, repeatY: 1 });
}

function createWoodCrateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c58b4e';
  ctx.fillRect(0, 0, 256, 256);

  // Planks
  for (let i = 0; i < 6; i++) {
    const y = i * 42.6;
    ctx.fillStyle = i % 2 === 0 ? '#be8245' : '#cf9658';
    ctx.fillRect(0, y, 256, 40);
    ctx.fillStyle = 'rgba(92, 54, 24, 0.35)';
    ctx.fillRect(0, y + 40, 256, 3);
  }

  // Diagonal brace
  ctx.strokeStyle = '#9c622d';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(22, 234);
  ctx.lineTo(234, 22);
  ctx.stroke();

  // Outer frame border
  ctx.strokeStyle = '#8b5424';
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, 232, 232);

  // Corner metal brackets
  ctx.fillStyle = '#475569';
  const corners = [
    [6, 6],
    [224, 6],
    [6, 224],
    [224, 224],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx, cy, 26, 26);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(cx + 13, cy + 13, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
  }

  return finalizeTexture(canvas, maxAnisotropy, { clamp: true });
}

function createClearanceSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#132135';
  ctx.fillRect(0, 0, 512, 192);

  // Bright coral-amber hazard border
  ctx.fillStyle = '#ff5a36';
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillRect(0, 166, 512, 26);

  // Downward chevron arrows signaling SLIDE
  ctx.strokeStyle = '#ffb800';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const cx of [74, 438]) {
    ctx.beginPath();
    ctx.moveTo(cx - 26, 64);
    ctx.lineTo(cx, 92);
    ctx.lineTo(cx + 26, 64);
    ctx.moveTo(cx - 26, 100);
    ctx.lineTo(cx, 128);
    ctx.lineTo(cx + 26, 100);
    ctx.stroke();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 62px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SLIDE', 256, 98);

  return finalizeTexture(canvas, maxAnisotropy, { clamp: true });
}

function createStationSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d3f91';
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = '#ff5a36';
  ctx.fillRect(0, 0, 512, 16);

  ctx.fillStyle = '#ffb800';
  ctx.beginPath();
  ctx.arc(54, 72, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0c1626';
  ctx.font = 'bold 30px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('M', 54, 73);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 42px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('METRO CENTRAL', 96, 73);

  return finalizeTexture(canvas, maxAnisotropy, { clamp: true });
}

function createRampDeckTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 512);

  // Side amber rails
  ctx.fillStyle = '#ffb800';
  ctx.fillRect(0, 0, 20, 512);
  ctx.fillRect(236, 0, 20, 512);

  // Upward chevrons guiding runner onto train roof
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 72; y < 480; y += 96) {
    ctx.beginPath();
    ctx.moveTo(64, y + 36);
    ctx.lineTo(128, y - 10);
    ctx.lineTo(192, y + 36);
    ctx.stroke();
  }

  return finalizeTexture(canvas, maxAnisotropy, { clamp: true });
}

function createBuildingFacadeTexture(
  baseColor: string,
  accentColor: string,
  windowLitColor: string,
  cols: number,
  rows: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle horizontal concrete bands
  ctx.fillStyle = accentColor;
  const rowH = 512 / rows;
  const colW = 256 / cols;

  for (let r = 0; r < rows; r++) {
    ctx.fillRect(0, r * rowH, 256, 4);
    for (let c = 0; c < cols; c++) {
      const wx = c * colW + 8;
      const wy = r * rowH + 10;
      const ww = colW - 16;
      const wh = rowH - 18;

      const litSeed = Math.sin(r * 13.7 + c * 27.3) * 0.5 + 0.5;
      if (litSeed > 0.72) {
        ctx.fillStyle = windowLitColor;
      } else if (litSeed > 0.35) {
        ctx.fillStyle = '#4f7ea8';
      } else {
        ctx.fillStyle = '#2c4c6e';
      }
      ctx.fillRect(wx, wy, ww, wh);

      // Sky reflection slash
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + ww * 0.55, wy);
      ctx.lineTo(wx, wy + wh * 0.65);
      ctx.closePath();
      ctx.fill();

      // Window sill
      ctx.fillStyle = accentColor;
      ctx.fillRect(wx - 2, wy + wh, ww + 4, 3);
    }
  }

  return finalizeTexture(canvas, maxAnisotropy, { clamp: true });
}

function createTrainSideWindowsTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 128);
  const windows = 6;
  const slot = 512 / windows;
  for (let i = 0; i < windows; i++) {
    const x = i * slot + 10;
    const w = slot - 20;
    const y = 20;
    const h = 86;

    // Rounded glass window frame
    ctx.fillStyle = '#0f1d2f';
    ctx.beginPath();
    ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 10);
    ctx.fill();

    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#72c2f0');
    grad.addColorStop(0.45, '#275987');
    grad.addColorStop(1, '#122742');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();

    // Specular streak
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(x + 6, y);
    ctx.lineTo(x + 26, y);
    ctx.lineTo(x + 4, y + h * 0.72);
    ctx.lineTo(x, y + h * 0.52);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeTexture(canvas, maxAnisotropy, { clamp: true });
}

function createContactShadowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 18, 30, 0.58)');
  grad.addColorStop(0.55, 'rgba(10, 18, 30, 0.28)');
  grad.addColorStop(1, 'rgba(10, 18, 30, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  return finalizeTexture(canvas, maxAnisotropy, { clamp: true });
}

function createSkyGradientTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1f6fd6');
  grad.addColorStop(0.32, '#4ba5f0');
  grad.addColorStop(0.62, '#9ed9fc');
  grad.addColorStop(0.84, '#dff3ff');
  grad.addColorStop(1.0, '#fff4dc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 512);

  return finalizeTexture(canvas, maxAnisotropy, { clamp: true });
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  const trackBed = createTrackBedTexture(aniso);
  const platformDeck = createPlatformDeckTexture(aniso);
  const hazardStripe = createHazardStripeTexture(aniso);
  const woodCrate = createWoodCrateTexture(aniso);
  const clearanceSign = createClearanceSignTexture(aniso);
  const stationSign = createStationSignTexture(aniso);
  const rampDeck = createRampDeckTexture(aniso);
  const contactShadow = createContactShadowTexture(aniso);
  const skyGradient = createSkyGradientTexture(aniso);
  const trainSideWindows = createTrainSideWindowsTexture(aniso);

  const buildingFacades = [
    createBuildingFacadeTexture('#e8dfd2', '#cbbba6', '#ffe9a8', 4, 8, aniso),
    createBuildingFacadeTexture('#d7e6f2', '#aac3d9', '#fff3c4', 5, 10, aniso),
    createBuildingFacadeTexture('#f2c8b6', '#d8a08a', '#fff0b8', 3, 7, aniso),
    createBuildingFacadeTexture('#c9e4db', '#9dc4b7', '#ffefc2', 4, 9, aniso),
    createBuildingFacadeTexture('#f0e0b2', '#d2be84', '#ffffff', 4, 6, aniso),
  ];

  const all: THREE.Texture[] = [
    trackBed,
    platformDeck,
    hazardStripe,
    woodCrate,
    clearanceSign,
    stationSign,
    rampDeck,
    contactShadow,
    skyGradient,
    trainSideWindows,
    ...buildingFacades,
  ];

  return {
    trackBed,
    platformDeck,
    hazardStripe,
    woodCrate,
    clearanceSign,
    stationSign,
    rampDeck,
    buildingFacades,
    contactShadow,
    skyGradient,
    trainSideWindows,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
