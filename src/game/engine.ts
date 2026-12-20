import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { createMaterialLibrary, type MaterialLibrary } from './materials';
import { createPlayerRig, type PlayerRig } from './models/player';
import {
  createCloudCluster,
  createCoinMesh,
  createLowHangingObstacle,
  createMetroTrain,
  createPowerUpMesh,
  createRailwayBarricade,
  createSharedPropGeometries,
  createStationBarrier,
  createTrafficObstacle,
  createTrainRamp,
  createWoodenBox,
  createWorldSegment,
  type SharedPropGeometries,
} from './models/worldProps';
import { loadSavedStats, saveStats } from './storage';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import {
  GAME_CONFIG,
  GamePhase,
  ObstacleKind,
  POWERUP_DURATIONS,
  POWERUP_META,
  PowerUpType,
  type ActivePowerUpHUD,
  type HudEventFlash,
  type HudSnapshot,
  type LaneIndex,
  type SavedStats,
} from './types';

interface ObstacleEntity {
  kind: ObstacleKind;
  lane: LaneIndex;
  x: number;
  z: number; // world Z (player stays near z=0; world scrolls toward +Z)
  halfWidth: number;
  halfLength: number;
  minY: number;
  maxY: number;
  mesh: THREE.Group;
  speedBonus: number; // moving oncoming train moves faster toward +Z
  hornPlayed?: boolean;
  smashed?: boolean;
}

interface CoinEntity {
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
  magnetized: boolean;
  phaseOffset: number;
}

interface PowerUpEntity {
  type: PowerUpType;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
  phaseOffset: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  active: boolean;
  gravity: number;
}

const _vec3 = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class MetroRushEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onContextLost?: () => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;

  private textures: ProceduralTextureSet;
  private mats: MaterialLibrary;
  private geos: SharedPropGeometries;
  private sound: SoundEngine;
  private saved: SavedStats;

  private playerRig: PlayerRig;
  private playerShadow: THREE.Mesh;

  private worldSegments: THREE.Group[] = [];
  private clouds: { group: THREE.Group; speed: number; baseZ: number }[] = [];
  private obstacles: ObstacleEntity[] = [];
  private coins: CoinEntity[] = [];
  private powerUps: PowerUpEntity[] = [];
  private particles: Particle[] = [];
  private particleGeo: THREE.BoxGeometry;
  private particleMaterials: THREE.MeshBasicMaterial[] = [];

  private phase: GamePhase = GamePhase.Menu;
  private frameId = 0;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private disposed = false;

  // Gameplay state
  private targetLane: LaneIndex = 0;
  private prevLane: LaneIndex = 0;
  private playerX = 0;
  private playerVelX = 0;
  private playerY = 0;
  private playerVelY = 0;
  private isGrounded = true;
  private isSliding = false;
  private slideTimer = 0;
  private jumpBufferTimer = 0;

  private baseRunSpeed: number = GAME_CONFIG.BASE_SPEED;
  private currentSpeed: number = GAME_CONFIG.BASE_SPEED;
  private topSpeedKmh = 48;
  private distance = 0;
  private score = 0;
  private sessionCoins = 0;
  private isNewBest = false;
  private crashed = false;
  private crashReason = '';
  private stumbleTimer = 0;
  private invulnTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  private powerUpTimers: Map<PowerUpType, number> = new Map();
  private nextSpawnZ = -34;
  private waveCount = 0;
  private lastHudPush = 0;
  private flashCounter = 0;
  private activeFlash: HudEventFlash | null = null;
  private flashClearTimer = 0;

  // Touch / swipe tracking
  private touchStartX = 0;
  private touchStartY = 0;
  private touchActive = false;

  private resizeObserver: ResizeObserver | null = null;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleTouchStartBound: (e: TouchEvent) => void;
  private handleTouchMoveBound: (e: TouchEvent) => void;
  private handleTouchEndBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;
  private handleVisibilityChangeBound: () => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onContextLost?: () => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onContextLost = onContextLost;
    this.saved = loadSavedStats();
    this.sound = new SoundEngine(this.saved.muted);

    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene & Daytime Atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdff3ff);
    this.scene.fog = new THREE.Fog(0xdff3ff, 58, 178);

    // Studio environment map for crisp steel/gold/glass reflections
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 260);
    this.camera.position.set(0, 5.2, 8.6);
    this.camera.lookAt(0, 1.8, -12);

    // Textures & Materials
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.mats = createMaterialLibrary(this.textures);
    this.geos = createSharedPropGeometries();

    // Balanced Daytime 3-Point Rig (warm sun key + cool sky hemisphere + subtle rim)
    const hemiLight = new THREE.HemisphereLight(0xa6dbff, 0x7b7565, 0.95);
    this.scene.add(hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.05);
    this.sunLight.position.set(22, 34, 18);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 95;
    this.sunLight.shadow.camera.left = -22;
    this.sunLight.shadow.camera.right = 22;
    this.sunLight.shadow.camera.top = 26;
    this.sunLight.shadow.camera.bottom = -22;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x8ec5ff, 0.6);
    rimLight.position.set(-16, 12, -24);
    this.scene.add(rimLight);

    // Sky Dome
    const skyGeo = new THREE.SphereGeometry(210, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({
      map: this.textures.skyGradient,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    skyDome.position.y = 18;
    this.scene.add(skyDome);

    // Bright sunlit disc in the sky
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false, depthWrite: false }),
    );
    sunDisc.position.set(54, 62, -165);
    this.scene.add(sunDisc);

    // Drifting multi-part clouds
    for (let i = 0; i < 9; i++) {
      const cloud = createCloudCluster();
      const side = i % 2 === 0 ? -1 : 1;
      const cx = side * (16 + Math.random() * 48);
      const cy = 24 + Math.random() * 18;
      const cz = -20 - Math.random() * 135;
      cloud.position.set(cx, cy, cz);
      const scale = 1.1 + Math.random() * 1.15;
      cloud.scale.setScalar(scale);
      this.scene.add(cloud);
      this.clouds.push({ group: cloud, speed: 1.5 + Math.random() * 2.2, baseZ: cz });
    }

    // Build infinite recycling track segments
    for (let i = 0; i < GAME_CONFIG.WORLD_SEGMENT_COUNT; i++) {
      const seg = createWorldSegment(this.mats, this.geos, i);
      seg.position.z = 16 - i * GAME_CONFIG.WORLD_SEGMENT_LENGTH;
      this.scene.add(seg);
      this.worldSegments.push(seg);
    }

    // Build player rig + soft contact shadow
    this.playerRig = createPlayerRig();
    this.scene.add(this.playerRig.root);

    this.playerShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      this.mats.contactShadow,
    );
    this.playerShadow.rotation.x = -Math.PI / 2;
    this.playerShadow.position.y = 0.03;
    this.scene.add(this.playerShadow);

    // Pre-allocate lightweight particle pool
    this.particleGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: 1 });
      this.particleMaterials.push(mat);
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.4,
        active: false,
        gravity: -18,
      });
    }

    // Pre-seed scenic trains in the background for a lively start screen
    this.seedMenuShowcase();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Input & Lifecycle Listeners
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleTouchStartBound = this.onTouchStart.bind(this);
    this.handleTouchMoveBound = this.onTouchMove.bind(this);
    this.handleTouchEndBound = this.onTouchEnd.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.onContextLost?.();
    };
    this.handleContextRestoredBound = () => {
      this.renderer.setSize(
        Math.max(1, this.container.clientWidth),
        Math.max(1, this.container.clientHeight),
      );
    };
    this.handleVisibilityChangeBound = () => {
      if (document.hidden && this.phase === GamePhase.Playing) {
        this.pauseGame();
      }
    };

    window.addEventListener('keydown', this.handleKeyDownBound);
    this.container.addEventListener('touchstart', this.handleTouchStartBound, { passive: true });
    this.container.addEventListener('touchmove', this.handleTouchMoveBound, { passive: false });
    this.container.addEventListener('touchend', this.handleTouchEndBound, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound,
    );
    document.addEventListener('visibilitychange', this.handleVisibilityChangeBound);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    // Push initial HUD state & kick off loop
    this.pushHud(true);
    this.lastTimestamp = performance.now();
    this.startLoop();
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private seedMenuShowcase(): void {
    this.clearDynamicEntities();
    // Place two bright showcase trains flanking the central lane & coin line
    this.spawnTrain( -1, -34, false, 0, false);
    this.spawnTrain( 1, -68, true, 1, false);
    this.spawnCoinLine(0, -14, 1.0, 6, 2.2);
    this.spawnObstacle(ObstacleKind.StationBarrier, 0, -34);
  }

  private clearDynamicEntities(): void {
    for (const o of this.obstacles) this.scene.remove(o.mesh);
    for (const c of this.coins) this.scene.remove(c.mesh);
    for (const p of this.powerUps) this.scene.remove(p.mesh);
    this.obstacles = [];
    this.coins = [];
    this.powerUps = [];
    for (const pt of this.particles) {
      pt.active = false;
      pt.mesh.visible = false;
    }
  }

  public startGame(): void {
    this.sound.playClick();
    this.sound.unlock();
    this.clearDynamicEntities();

    this.phase = GamePhase.Playing;
    this.targetLane = 0;
    this.prevLane = 0;
    this.playerX = 0;
    this.playerVelX = 0;
    this.playerY = 0;
    this.playerVelY = 0;
    this.isGrounded = true;
    this.isSliding = false;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;

    this.baseRunSpeed = GAME_CONFIG.BASE_SPEED;
    this.currentSpeed = GAME_CONFIG.BASE_SPEED;
    this.topSpeedKmh = Math.round(GAME_CONFIG.BASE_SPEED * 2.4);
    this.distance = 0;
    this.score = 0;
    this.sessionCoins = 0;
    this.isNewBest = false;
    this.crashed = false;
    this.crashReason = '';
    this.stumbleTimer = 0;
    this.invulnTimer = 0;
    this.shakeTimer = 0;
    this.powerUpTimers.clear();
    this.activeFlash = null;
    this.waveCount = 0;
    this.nextSpawnZ = -26;

    // Gentle welcoming opening stretch with coins and one clear barrier
    this.spawnCoinLine(0, -14, 1.0, 5, 2.2);
    this.spawnInitialWaves();

    this.sound.setMusicDucked(false);
    this.sound.startMusic();
    this.pushHud(true);
  }

  public pauseGame(): void {
    if (this.phase !== GamePhase.Playing) return;
    this.sound.playClick();
    this.phase = GamePhase.Paused;
    this.sound.setMusicDucked(true);
    this.pushHud(true);
  }

  public resumeGame(): void {
    if (this.phase !== GamePhase.Paused) return;
    this.sound.playClick();
    this.phase = GamePhase.Playing;
    this.lastTimestamp = performance.now();
    this.sound.setMusicDucked(false);
    this.pushHud(true);
  }

  public returnToMenu(): void {
    this.sound.playClick();
    this.phase = GamePhase.Menu;
    this.crashed = false;
    this.playerX = 0;
    this.playerY = 0;
    this.targetLane = 0;
    this.powerUpTimers.clear();
    this.activeFlash = null;
    this.sound.stopMusic();
    this.seedMenuShowcase();
    this.pushHud(true);
  }

  public toggleMute(): boolean {
    const muted = this.sound.toggleMute();
    this.saved.muted = muted;
    saveStats(this.saved);
    this.pushHud(true);
    return muted;
  }

  public moveLane(dir: -1 | 1): void {
    if (this.phase !== GamePhase.Playing || this.crashed) return;
    const next = Math.max(-1, Math.min(1, this.targetLane + dir)) as LaneIndex;
    if (next !== this.targetLane) {
      this.prevLane = this.targetLane;
      this.targetLane = next;
      this.sound.playLaneShift();
    }
  }

  public jump(): void {
    if (this.phase !== GamePhase.Playing || this.crashed) return;
    if (this.isGrounded) {
      this.executeJump();
    } else {
      // Generous 140ms jump buffer right before touching down
      this.jumpBufferTimer = 0.14;
    }
  }

  private executeJump(): void {
    const hasSuper = (this.powerUpTimers.get(PowerUpType.SuperJump) ?? 0) > 0;
    this.playerVelY = hasSuper
      ? GAME_CONFIG.SUPER_JUMP_VELOCITY
      : GAME_CONFIG.JUMP_VELOCITY;
    this.isGrounded = false;
    this.isSliding = false;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.sound.playJump(hasSuper);
    this.spawnBurst(this.playerX, this.playerY + 0.1, 0, hasSuper ? 0x00e5be : 0xe2e8f0, 6);
  }

  public slide(): void {
    if (this.phase !== GamePhase.Playing || this.crashed) return;
    if (!this.isGrounded) {
      // Crisp fast-fall slam straight into a slide!
      this.playerVelY = Math.min(this.playerVelY, GAME_CONFIG.FAST_FALL_VELOCITY);
    }
    this.isSliding = true;
    this.slideTimer = GAME_CONFIG.SLIDE_DURATION;
    this.sound.playSlide();
    this.spawnBurst(this.playerX, this.playerY + 0.2, 0.2, 0xcbd5e1, 5);
  }

  private onKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      if (this.phase === GamePhase.Playing) this.pauseGame();
      else if (this.phase === GamePhase.Paused) this.resumeGame();
      return;
    }

    if (this.phase === GamePhase.Menu && (code === 'Enter' || code === 'Space')) {
      this.startGame();
      return;
    }

    if (this.phase === GamePhase.GameOver && (code === 'Enter' || code === 'Space')) {
      this.startGame();
      return;
    }

    if (this.phase !== GamePhase.Playing) return;

    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.moveLane(-1);
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.moveLane(1);
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        this.jump();
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.slide();
        break;
    }
  }

  private onTouchStart(e: TouchEvent): void {
    if (e.touches.length === 0) return;
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
    this.touchActive = true;
  }

  private onTouchMove(e: TouchEvent): void {
    if (!this.touchActive || this.phase !== GamePhase.Playing || e.touches.length === 0) return;
    e.preventDefault();
    const dx = e.touches[0].clientX - this.touchStartX;
    const dy = e.touches[0].clientY - this.touchStartY;
    const threshold = 28;
    if (Math.hypot(dx, dy) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      this.moveLane(dx > 0 ? 1 : -1);
    } else {
      if (dy < 0) this.jump();
      else this.slide();
    }
    this.touchActive = false;
  }

  private onTouchEnd(): void {
    this.touchActive = false;
  }

  private laneToX(lane: LaneIndex): number {
    return lane * GAME_CONFIG.LANE_WIDTH;
  }

  private triggerFlash(text: string, color: string): void {
    this.flashCounter++;
    this.activeFlash = { id: this.flashCounter, text, color };
    this.flashClearTimer = 0.95;
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const pt = this.particles[i];
      if (pt.active) continue;
      pt.active = true;
      pt.life = 0;
      pt.maxLife = 0.34 + Math.random() * 0.25;
      pt.gravity = -16;
      pt.vx = (Math.random() - 0.5) * 7.5;
      pt.vy = 2.2 + Math.random() * 5.2;
      pt.vz = (Math.random() - 0.5) * 4.5;
      pt.mesh.position.set(x, y, z);
      pt.mesh.scale.setScalar(0.8 + Math.random() * 0.7);
      const mat = pt.mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(colorHex);
      mat.opacity = 1;
      pt.mesh.visible = true;
      spawned++;
    }
  }

  private spawnInitialWaves(): void {
    while (this.nextSpawnZ > -GAME_CONFIG.SPAWN_DISTANCE) {
      this.spawnWave(this.nextSpawnZ);
    }
  }

  private spawnWave(z: number): void {
    this.waveCount++;
    const lanes: LaneIndex[] = [-1, 0, 1];
    const shuffle = <T,>(arr: T[]): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const difficulty = Math.min(1, this.distance / 1400);
    const patternRoll = Math.random();

    if (patternRoll < 0.26 && this.waveCount > 1) {
      // Train yard pattern: 1 or 2 trains, guaranteed open lane or ramp!
      const shuffled = shuffle(lanes);
      const trainLane = shuffled[0];
      const hasRamp = Math.random() < 0.55;
      const isMoving = !hasRamp && Math.random() < 0.42 + difficulty * 0.25;
      this.spawnTrain(trainLane, z - GAME_CONFIG.TRAIN_LENGTH * 0.5, isMoving, this.waveCount, hasRamp);

      if (hasRamp) {
        // Rewarding line of coins straight up onto and across the train roof!
        this.spawnCoinLine(trainLane, z + GAME_CONFIG.RAMP_LENGTH * 0.5, 1.5, 3, 2.0, 0.75);
        this.spawnCoinLine(trainLane, z - 2.0, GAME_CONFIG.TRAIN_HEIGHT + 0.95, 5, 2.4);
      }

      // Optionally block a second lane with a jumpable barrier or moving train
      if (Math.random() < 0.55 + difficulty * 0.2) {
        const secondLane = shuffled[1];
        if (Math.random() < 0.45 && this.waveCount > 3) {
          this.spawnTrain(secondLane, z - GAME_CONFIG.TRAIN_LENGTH * 0.5 - 4, false, this.waveCount + 1, false);
        } else {
          this.spawnObstacle(ObstacleKind.StationBarrier, secondLane, z);
          this.spawnCoinArc(secondLane, z, 3);
        }
      }

      // Open third lane gets tempting coins
      this.spawnCoinLine(shuffled[2], z, 1.0, 5, 2.3);
      this.nextSpawnZ = z - (GAME_CONFIG.TRAIN_LENGTH + 18 - difficulty * 3.5);
    } else if (patternRoll < 0.5) {
      // Jumpable low barrier + overhead SLIDE gate combo!
      const shuffled = shuffle(lanes);
      const lowTypes: ObstacleKind[] = [
        ObstacleKind.StationBarrier,
        ObstacleKind.WoodenBoxLow,
        ObstacleKind.TrafficObstacle,
      ];
      const lowKind = lowTypes[Math.floor(Math.random() * lowTypes.length)];
      this.spawnObstacle(lowKind, shuffled[0], z);
      this.spawnCoinArc(shuffled[0], z, 3);

      this.spawnObstacle(ObstacleKind.LowHanging, shuffled[1], z);
      this.spawnCoinLine(shuffled[1], z + 2, 0.55, 3, 2.2);

      if (Math.random() < 0.65) {
        this.spawnObstacle(ObstacleKind.WoodenBoxTall, shuffled[2], z);
      } else {
        this.spawnCoinLine(shuffled[2], z, 1.0, 4, 2.2);
      }
      this.nextSpawnZ = z - (20 - difficulty * 3.2);
    } else if (patternRoll < 0.74) {
      // Barricade slalom: 2 lanes blocked with tall barricades / low obstacles, 1 clear
      const shuffled = shuffle(lanes);
      this.spawnObstacle(
        Math.random() < 0.5 ? ObstacleKind.RailwayBarricade : ObstacleKind.WoodenBoxTall,
        shuffled[0],
        z,
      );
      this.spawnObstacle(
        Math.random() < 0.5 ? ObstacleKind.StationBarrier : ObstacleKind.TrafficObstacle,
        shuffled[1],
        z,
      );
      this.spawnCoinLine(shuffled[2], z + 2, 1.0, 5, 2.2);
      this.nextSpawnZ = z - (19 - difficulty * 2.8);
    } else {
      // Triple overhead / low challenge — every lane is fair (jump OR slide!)
      const shuffled = shuffle(lanes);
      this.spawnObstacle(ObstacleKind.LowHanging, shuffled[0], z);
      this.spawnObstacle(ObstacleKind.StationBarrier, shuffled[1], z);
      this.spawnObstacle(ObstacleKind.TrafficObstacle, shuffled[2], z);
      this.spawnCoinLine(shuffled[0], z + 2, 0.55, 3, 2.0);
      this.spawnCoinArc(shuffled[1], z, 3);
      this.nextSpawnZ = z - (21 - difficulty * 3);
    }

    // Periodically spawn a glowing power-up in a reachable lane!
    if (this.waveCount % 4 === 2 || (this.waveCount > 2 && Math.random() < 0.28)) {
      const allTypes = Object.values(PowerUpType);
      const chosen = allTypes[Math.floor(Math.random() * allTypes.length)];
      const pLane = lanes[Math.floor(Math.random() * lanes.length)];
      this.spawnPowerUp(chosen, pLane, z + 7.5, 1.25);
    }
  }

  private spawnTrain(
    lane: LaneIndex,
    z: number,
    isMoving: boolean,
    liveryIdx: number,
    withRamp: boolean,
  ): void {
    const x = this.laneToX(lane);
    const mesh = createMetroTrain(this.mats, liveryIdx, isMoving);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);

    this.obstacles.push({
      kind: isMoving ? ObstacleKind.MovingTrain : ObstacleKind.ParkedTrain,
      lane,
      x,
      z,
      halfWidth: GAME_CONFIG.TRAIN_WIDTH * 0.48,
      halfLength: GAME_CONFIG.TRAIN_LENGTH * 0.5,
      minY: 0,
      maxY: GAME_CONFIG.TRAIN_HEIGHT,
      mesh,
      speedBonus: isMoving ? GAME_CONFIG.TRAIN_MOVING_SPEED : 0,
      hornPlayed: false,
    });

    if (withRamp) {
      const rampMesh = createTrainRamp(this.mats);
      const rampZ = z + GAME_CONFIG.TRAIN_LENGTH * 0.5 + GAME_CONFIG.RAMP_LENGTH * 0.5;
      rampMesh.position.set(x, 0, rampZ);
      this.scene.add(rampMesh);

      this.obstacles.push({
        kind: ObstacleKind.TrainRamp,
        lane,
        x,
        z: rampZ,
        halfWidth: GAME_CONFIG.TRAIN_WIDTH * 0.48,
        halfLength: GAME_CONFIG.RAMP_LENGTH * 0.5,
        minY: 0,
        maxY: GAME_CONFIG.TRAIN_HEIGHT,
        mesh: rampMesh,
        speedBonus: 0,
      });
    }
  }

  private spawnObstacle(kind: ObstacleKind, lane: LaneIndex, z: number): void {
    const x = this.laneToX(lane);
    let mesh: THREE.Group;
    let halfWidth = 1.1;
    let halfLength = 0.5;
    let minY = 0;
    let maxY = 1.05;

    switch (kind) {
      case ObstacleKind.StationBarrier:
        mesh = createStationBarrier(this.mats);
        halfWidth = 1.18;
        halfLength = 0.35;
        maxY = 1.02;
        break;
      case ObstacleKind.RailwayBarricade:
        mesh = createRailwayBarricade(this.mats);
        halfWidth = 1.22;
        halfLength = 0.38;
        maxY = 2.15;
        break;
      case ObstacleKind.WoodenBoxLow:
        mesh = createWoodenBox(this.mats, false);
        halfWidth = 1.08;
        halfLength = 0.65;
        maxY = 1.12;
        break;
      case ObstacleKind.WoodenBoxTall:
        mesh = createWoodenBox(this.mats, true);
        halfWidth = 0.85;
        halfLength = 0.65;
        maxY = 2.18;
        break;
      case ObstacleKind.TrafficObstacle:
        mesh = createTrafficObstacle(this.mats);
        halfWidth = 1.15;
        halfLength = 0.48;
        maxY = 0.92;
        break;
      case ObstacleKind.LowHanging:
        mesh = createLowHangingObstacle(this.mats);
        halfWidth = 1.22;
        halfLength = 0.38;
        minY = 1.24; // Player sliding height is 0.82 -> passes safely underneath!
        maxY = 3.05;
        break;
      default:
        mesh = createStationBarrier(this.mats);
    }

    mesh.position.set(x, 0, z);
    this.scene.add(mesh);
    this.obstacles.push({
      kind,
      lane,
      x,
      z,
      halfWidth,
      halfLength,
      minY,
      maxY,
      mesh,
      speedBonus: 0,
    });
  }

  private spawnCoinLine(
    lane: LaneIndex,
    startZ: number,
    y: number,
    count: number,
    spacing: number,
    yStep = 0,
  ): void {
    const x = this.laneToX(lane);
    for (let i = 0; i < count; i++) {
      const z = startZ - i * spacing;
      const mesh = createCoinMesh(this.mats, this.geos);
      const cy = y + i * yStep;
      mesh.position.set(x, cy, z);
      this.scene.add(mesh);
      this.coins.push({
        x,
        y: cy,
        z,
        mesh,
        collected: false,
        magnetized: false,
        phaseOffset: i * 0.45,
      });
    }
  }

  private spawnCoinArc(lane: LaneIndex, centerZ: number, count: number): void {
    const x = this.laneToX(lane);
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const z = centerZ + (0.5 - t) * 5.2;
      const y = 1.1 + Math.sin(t * Math.PI) * 1.9;
      const mesh = createCoinMesh(this.mats, this.geos);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.coins.push({
        x,
        y,
        z,
        mesh,
        collected: false,
        magnetized: false,
        phaseOffset: i * 0.5,
      });
    }
  }

  private spawnPowerUp(type: PowerUpType, lane: LaneIndex, z: number, y: number): void {
    const x = this.laneToX(lane);
    const mesh = createPowerUpMesh(type);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.powerUps.push({
      type,
      x,
      y,
      z,
      mesh,
      collected: false,
      phaseOffset: Math.random() * Math.PI * 2,
    });
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.disposed) return;
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(() => {
          if (!this.disposed) tick(performance.now());
        });
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(() => tick(performance.now()), 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private update(dt: number): void {
    this.elapsedTime += dt;

    // Gentle cloud drift in all states
    for (const c of this.clouds) {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 72) c.group.position.x = -72;
    }

    // Update flash fade timer
    if (this.flashClearTimer > 0) {
      this.flashClearTimer -= dt;
      if (this.flashClearTimer <= 0) {
        this.activeFlash = null;
      }
    }

    // Update particles
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        pt.active = false;
        pt.mesh.visible = false;
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += dt * 7;
      pt.mesh.rotation.y += dt * 5;
      const mat = pt.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 1 - pt.life / pt.maxLife;
    }

    if (this.phase === GamePhase.Menu) {
      this.updateMenuShowcase(dt);
      return;
    }

    if (this.phase === GamePhase.Paused) {
      return;
    }

    if (this.phase === GamePhase.GameOver) {
      this.playerRig.updateAnimation({
        time: this.elapsedTime,
        runSpeed: 0,
        isGrounded: true,
        verticalVel: 0,
        isSliding: false,
        laneVelX: 0,
        isMenu: false,
        crashed: true,
        stumbleTimer: 0,
        hasShield: false,
        hasMagnet: false,
        hasSuperJump: false,
        hasSpeedBoost: false,
        dt,
      });
      if (this.shakeTimer > 0) {
        this.shakeTimer -= dt;
      }
      this.updateCamera(dt, false);
      return;
    }

    // --- Active Gameplay Update ---
    // Update power-up timers
    for (const [type, remaining] of this.powerUpTimers.entries()) {
      const next = remaining - dt;
      if (next <= 0) {
        this.powerUpTimers.delete(type);
      } else {
        this.powerUpTimers.set(type, next);
      }
    }

    const hasMagnet = (this.powerUpTimers.get(PowerUpType.Magnet) ?? 0) > 0;
    const hasSuperJump = (this.powerUpTimers.get(PowerUpType.SuperJump) ?? 0) > 0;
    const hasSpeedBoost = (this.powerUpTimers.get(PowerUpType.SpeedBoost) ?? 0) > 0;
    const hasShield = (this.powerUpTimers.get(PowerUpType.Shield) ?? 0) > 0;
    const multiplier = (this.powerUpTimers.get(PowerUpType.Multiplier) ?? 0) > 0 ? 2 : 1;

    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.shakeTimer > 0) this.shakeTimer -= dt;

    // Speed progression
    this.baseRunSpeed = Math.min(
      GAME_CONFIG.MAX_SPEED,
      this.baseRunSpeed + GAME_CONFIG.SPEED_RAMP_PER_SEC * dt,
    );
    const targetSpeed = this.baseRunSpeed + (hasSpeedBoost ? GAME_CONFIG.BOOST_SPEED_BONUS : 0);
    this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, targetSpeed, 6.5, dt);

    const dz = this.currentSpeed * dt;
    this.distance += dz;
    this.score += dz * 1.45 * multiplier;
    const speedKmh = Math.round(this.currentSpeed * 2.4);
    if (speedKmh > this.topSpeedKmh) this.topSpeedKmh = speedKmh;

    // Horizontal lane damping
    const targetX = this.laneToX(this.targetLane);
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, targetX, 17, dt);
    this.playerVelX = (this.playerX - prevX) / dt;

    // Slide timer
    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
      }
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
    }

    // Recycle world track segments
    for (const seg of this.worldSegments) {
      seg.position.z += dz;
    }
    const maxSegZ = 16 + GAME_CONFIG.WORLD_SEGMENT_LENGTH;
    let furthestBack = Infinity;
    for (const seg of this.worldSegments) {
      if (seg.position.z < furthestBack) furthestBack = seg.position.z;
    }
    for (const seg of this.worldSegments) {
      if (seg.position.z > maxSegZ) {
        seg.position.z = furthestBack - GAME_CONFIG.WORLD_SEGMENT_LENGTH;
        furthestBack = seg.position.z;
      }
    }

    // Advance spawn cursor & generate ahead
    this.nextSpawnZ += dz;
    while (this.nextSpawnZ > -GAME_CONFIG.SPAWN_DISTANCE) {
      this.spawnWave(this.nextSpawnZ);
    }

    // Determine ground height directly beneath player (ground=0, ramp slope, or train roof!)
    let supportY = 0;
    for (const o of this.obstacles) {
      o.z += dz + o.speedBonus * dt;
      o.mesh.position.z = o.z;

      // Distant train horn cue
      if (
        o.kind === ObstacleKind.MovingTrain &&
        !o.hornPlayed &&
        o.z > -62 &&
        o.z < -40
      ) {
        o.hornPlayed = true;
        this.sound.playTrainHorn();
      }

      if (Math.abs(this.playerX - o.x) < o.halfWidth + 0.12) {
        if (o.kind === ObstacleKind.TrainRamp) {
          if (Math.abs(o.z) < o.halfLength + 0.3) {
            // 0 at front (+halfLength), 1 at top (-halfLength)
            const t = THREE.MathUtils.clamp(
              (o.halfLength - o.z) / (o.halfLength * 2),
              0,
              1,
            );
            supportY = Math.max(supportY, t * GAME_CONFIG.TRAIN_HEIGHT);
          }
        } else if (
          o.kind === ObstacleKind.ParkedTrain ||
          o.kind === ObstacleKind.MovingTrain
        ) {
          if (
            Math.abs(o.z) < o.halfLength + 0.25 &&
            this.playerY >= GAME_CONFIG.TRAIN_HEIGHT - 0.72
          ) {
            supportY = Math.max(supportY, GAME_CONFIG.TRAIN_HEIGHT);
          }
        }
      }
    }

    // Vertical physics (gravity + support surface snap)
    if (!this.isGrounded || this.playerY > supportY + 0.08) {
      this.playerVelY += GAME_CONFIG.GRAVITY * dt;
      this.playerY += this.playerVelY * dt;
      if (this.playerY <= supportY) {
        this.playerY = supportY;
        this.playerVelY = 0;
        this.isGrounded = true;
        if (this.jumpBufferTimer > 0) {
          this.executeJump();
        }
      } else {
        this.isGrounded = false;
      }
    } else {
      // Smoothly climb ramp or stick to train roof
      this.playerY = supportY;
      this.playerVelY = 0;
      this.isGrounded = true;
    }

    // Update player transform & shadow
    this.playerRig.root.position.set(this.playerX, this.playerY, 0);
    this.playerShadow.position.set(this.playerX, supportY + 0.035, 0);
    const heightAboveGround = Math.max(0, this.playerY - supportY);
    const shadowScale = THREE.MathUtils.clamp(1 - heightAboveGround * 0.14, 0.35, 1.0);
    this.playerShadow.scale.setScalar(shadowScale);

    // Obstacle collision checks
    const pHalfW = GAME_CONFIG.PLAYER_WIDTH * 0.42;
    const pHalfD = GAME_CONFIG.PLAYER_DEPTH * 0.45;
    const pMinY = this.playerY + 0.06;
    const pMaxY =
      this.playerY +
      (this.isSliding ? GAME_CONFIG.PLAYER_SLIDE_HEIGHT : GAME_CONFIG.PLAYER_STAND_HEIGHT);

    for (const o of this.obstacles) {
      if (o.kind === ObstacleKind.TrainRamp || o.smashed) continue;

      const overlapX = Math.abs(this.playerX - o.x) < pHalfW + o.halfWidth;
      const overlapZ = Math.abs(o.z) < pHalfD + o.halfLength;
      if (!overlapX || !overlapZ) continue;

      // Safe on top of train roof!
      if (
        (o.kind === ObstacleKind.ParkedTrain || o.kind === ObstacleKind.MovingTrain) &&
        this.playerY >= o.maxY - 0.68
      ) {
        continue;
      }

      const overlapY = pMaxY > o.minY + 0.05 && pMinY < o.maxY - 0.08;
      if (!overlapY) continue;

      // Side-graze detection on trains (bounces player back to previous lane with stumble)
      const isTrain =
        o.kind === ObstacleKind.ParkedTrain || o.kind === ObstacleKind.MovingTrain;
      const isSideGraze =
        isTrain &&
        o.z < o.halfLength - 0.9 &&
        this.prevLane !== this.targetLane &&
        Math.abs(this.playerX - o.x) > o.halfWidth * 0.45;

      if (hasSpeedBoost && !isTrain) {
        // Turbo smash through non-train obstacles!
        o.smashed = true;
        o.mesh.visible = false;
        this.score += 35 * multiplier;
        this.spawnBurst(o.x, 1.0, o.z, 0xff7b36, 12);
        this.triggerFlash('SMASH +35', '#ff7b36');
        continue;
      }

      if (this.invulnTimer > 0) continue;

      if (hasShield) {
        this.powerUpTimers.delete(PowerUpType.Shield);
        this.invulnTimer = 1.4;
        this.shakeTimer = 0.25;
        this.shakeIntensity = 0.32;
        this.sound.playShieldBreak();
        this.spawnBurst(this.playerX, this.playerY + 1.1, 0, 0x38bdf8, 16);
        this.triggerFlash('SHIELD SAVED!', '#38bdf8');
        if (isTrain) {
          this.targetLane = this.prevLane;
        } else {
          o.smashed = true;
          o.mesh.visible = false;
        }
        continue;
      }

      if (isSideGraze && this.stumbleTimer <= 0) {
        this.targetLane = this.prevLane;
        this.stumbleTimer = 2.0;
        this.invulnTimer = 0.45;
        this.shakeTimer = 0.22;
        this.shakeIntensity = 0.28;
        this.sound.playStumble();
        this.triggerFlash('CLOSE CALL!', '#ffb800');
        continue;
      }

      // Fatal collision -> Game Over
      const reason =
        o.kind === ObstacleKind.MovingTrain
          ? 'Hit by an express train'
          : o.kind === ObstacleKind.ParkedTrain
            ? 'Collided with a parked train'
            : o.kind === ObstacleKind.LowHanging
              ? 'Struck the overhead sign'
              : o.kind === ObstacleKind.WoodenBoxLow || o.kind === ObstacleKind.WoodenBoxTall
                ? 'Tripped over cargo crates'
                : o.kind === ObstacleKind.TrafficObstacle
                  ? 'Hit the trackside barrier'
                  : 'Crashed into a railway barricade';
      this.handleCrash(reason);
      return;
    }

    // Coin updates + magnet pull + pickup
    const magnetRange = 11.5;
    for (const c of this.coins) {
      if (c.collected) continue;
      c.z += dz;
      c.mesh.rotation.y = this.elapsedTime * 3.4 + c.phaseOffset;

      if (hasMagnet) {
        const dx = this.playerX - c.x;
        const dy = this.playerY + 1.0 - c.y;
        const dist = Math.hypot(dx, dy, c.z);
        if (dist < magnetRange) {
          c.magnetized = true;
        }
      }

      if (c.magnetized) {
        c.x = THREE.MathUtils.damp(c.x, this.playerX, 16, dt);
        c.y = THREE.MathUtils.damp(c.y, this.playerY + 1.0, 16, dt);
        c.z = THREE.MathUtils.damp(c.z, 0, 18, dt);
      }

      const bobY = c.magnetized ? c.y : c.y + Math.sin(this.elapsedTime * 4 + c.phaseOffset) * 0.1;
      c.mesh.position.set(c.x, bobY, c.z);

      const dX = Math.abs(this.playerX - c.x);
      const dZ = Math.abs(c.z);
      const dY = Math.abs(this.playerY + 0.9 - bobY);
      if (dX < 1.15 && dZ < 1.25 && dY < 1.35) {
        c.collected = true;
        c.mesh.visible = false;
        this.sessionCoins += 1;
        this.score += 10 * multiplier;
        this.sound.playCoin();
        this.spawnBurst(c.x, bobY, c.z, 0xffd000, 4);
      }
    }

    // Power-up updates + pickup
    for (const p of this.powerUps) {
      if (p.collected) continue;
      p.z += dz;
      p.mesh.rotation.y += dt * 2.4;
      const bobY = p.y + Math.sin(this.elapsedTime * 3.5 + p.phaseOffset) * 0.18;
      p.mesh.position.set(p.x, bobY, p.z);

      const dX = Math.abs(this.playerX - p.x);
      const dZ = Math.abs(p.z);
      const dY = Math.abs(this.playerY + 1.0 - bobY);
      if (dX < 1.2 && dZ < 1.3 && dY < 1.6) {
        p.collected = true;
        p.mesh.visible = false;
        this.powerUpTimers.set(p.type, POWERUP_DURATIONS[p.type]);
        this.sound.playPowerUp();
        const meta = POWERUP_META[p.type];
        this.triggerFlash(`${meta.label.toUpperCase()}!`, meta.color);
        this.spawnBurst(p.x, bobY, p.z, new THREE.Color(meta.color).getHex(), 12);
      }
    }

    // Prune passed entities behind camera
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      if (o.z > GAME_CONFIG.DESPAWN_DISTANCE + o.halfLength) {
        this.scene.remove(o.mesh);
        this.obstacles.splice(i, 1);
      }
    }
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      if (c.collected || c.z > GAME_CONFIG.DESPAWN_DISTANCE) {
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      if (p.collected || p.z > GAME_CONFIG.DESPAWN_DISTANCE) {
        this.scene.remove(p.mesh);
        this.powerUps.splice(i, 1);
      }
    }

    // Update hero animation
    this.playerRig.updateAnimation({
      time: this.elapsedTime,
      runSpeed: this.currentSpeed,
      isGrounded: this.isGrounded,
      verticalVel: this.playerVelY,
      isSliding: this.isSliding,
      laneVelX: this.playerVelX,
      isMenu: false,
      crashed: false,
      stumbleTimer: this.stumbleTimer,
      hasShield,
      hasMagnet,
      hasSuperJump,
      hasSpeedBoost,
      dt,
    });

    this.updateCamera(dt, hasSpeedBoost);

    // Keep shadow frustum centered near player
    this.sunLight.position.set(this.playerX + 20, 34, 18);
    this.sunLight.target.position.set(this.playerX, 0, -10);

    // Throttled HUD updates (~20 Hz) for smooth zero-jank UI
    if (this.elapsedTime - this.lastHudPush >= 0.05) {
      this.pushHud(false);
    }
  }

  private updateMenuShowcase(dt: number): void {
    // Gently scroll the world slowly behind the hero on the start screen
    const cruiseSpeed = 8.5;
    const dz = cruiseSpeed * dt;
    for (const seg of this.worldSegments) {
      seg.position.z += dz;
    }
    const maxSegZ = 16 + GAME_CONFIG.WORLD_SEGMENT_LENGTH;
    let furthestBack = Infinity;
    for (const seg of this.worldSegments) {
      if (seg.position.z < furthestBack) furthestBack = seg.position.z;
    }
    for (const seg of this.worldSegments) {
      if (seg.position.z > maxSegZ) {
        seg.position.z = furthestBack - GAME_CONFIG.WORLD_SEGMENT_LENGTH;
        furthestBack = seg.position.z;
      }
    }

    // Gently spin showcase coins
    for (const c of this.coins) {
      c.mesh.rotation.y = this.elapsedTime * 3.0 + c.phaseOffset;
    }

    this.playerRig.root.position.set(0, 0, 0);
    this.playerShadow.position.set(0, 0.035, 0);
    this.playerShadow.scale.setScalar(1);
    this.playerRig.updateAnimation({
      time: this.elapsedTime,
      runSpeed: 12,
      isGrounded: true,
      verticalVel: 0,
      isSliding: false,
      laneVelX: 0,
      isMenu: true,
      crashed: false,
      stumbleTimer: 0,
      hasShield: false,
      hasMagnet: false,
      hasSuperJump: false,
      hasSpeedBoost: false,
      dt,
    });

    // Scenic gently orbiting hero framing
    const camX = Math.sin(this.elapsedTime * 0.42) * 2.2;
    const camY = 3.6 + Math.sin(this.elapsedTime * 0.65) * 0.25;
    this.camera.position.set(camX, camY, 6.9);
    _vec3.set(0, 1.85, -14);
    this.camera.lookAt(_vec3);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 54, 4, dt);
    this.camera.updateProjectionMatrix();
  }

  private updateCamera(dt: number, hasSpeedBoost: boolean): void {
    const desiredX = this.playerX * 0.78;
    const desiredY = 4.95 + this.playerY * 0.72;
    const desiredZ = hasSpeedBoost ? 9.4 : 8.5;

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity;
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredX, 9, dt) + shakeX;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredY, 8, dt) + shakeY;
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredZ, 6, dt);

    _vec3.set(this.playerX * 0.42, 1.65 + this.playerY * 0.55, -13);
    this.camera.lookAt(_vec3);

    const speedRatio =
      (this.currentSpeed - GAME_CONFIG.BASE_SPEED) /
      (GAME_CONFIG.MAX_SPEED - GAME_CONFIG.BASE_SPEED);
    const targetFov = 58 + Math.max(0, speedRatio) * 10 + (hasSpeedBoost ? 8 : 0);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
    this.camera.updateProjectionMatrix();
  }

  private handleCrash(reason: string): void {
    this.crashed = true;
    this.crashReason = reason;
    this.phase = GamePhase.GameOver;
    this.shakeTimer = 0.42;
    this.shakeIntensity = 0.55;
    this.sound.playCrash();
    this.sound.stopMusic();
    this.spawnBurst(this.playerX, this.playerY + 1.0, 0, 0xff5a36, 18);

    const finalScore = Math.floor(this.score);
    const finalDist = Math.floor(this.distance);
    this.isNewBest = finalScore > this.saved.highScore;
    if (this.isNewBest) this.saved.highScore = finalScore;
    if (finalDist > this.saved.bestDistance) this.saved.bestDistance = finalDist;
    this.saved.totalCoins += this.sessionCoins;
    saveStats(this.saved);

    this.pushHud(true);
  }

  private pushHud(force: boolean): void {
    if (!force && this.elapsedTime - this.lastHudPush < 0.05) return;
    this.lastHudPush = this.elapsedTime;

    const activePowerUps: ActivePowerUpHUD[] = [];
    for (const [type, remaining] of this.powerUpTimers.entries()) {
      activePowerUps.push({
        type,
        remaining,
        duration: POWERUP_DURATIONS[type],
      });
    }

    const finalScore = Math.floor(this.score);
    this.onHudUpdate({
      phase: this.phase,
      score: finalScore,
      highScore: Math.max(this.saved.highScore, finalScore),
      isNewBest: this.isNewBest,
      coins: this.sessionCoins,
      totalCoins: this.saved.totalCoins,
      distance: Math.floor(this.distance),
      bestDistance: Math.max(this.saved.bestDistance, Math.floor(this.distance)),
      speedKmh: Math.round(this.currentSpeed * 2.4),
      topSpeedKmh: this.topSpeedKmh,
      multiplier: (this.powerUpTimers.get(PowerUpType.Multiplier) ?? 0) > 0 ? 2 : 1,
      activePowerUps,
      muted: this.saved.muted,
      crashReason: this.crashReason,
      flash: this.activeFlash,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.handleKeyDownBound);
    this.container.removeEventListener('touchstart', this.handleTouchStartBound);
    this.container.removeEventListener('touchmove', this.handleTouchMoveBound);
    this.container.removeEventListener('touchend', this.handleTouchEndBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound,
    );
    document.removeEventListener('visibilitychange', this.handleVisibilityChangeBound);
    this.resizeObserver?.disconnect();

    this.sound.dispose();
    this.clearDynamicEntities();
    this.playerRig.dispose();
    this.geos.dispose();
    this.mats.dispose();
    this.textures.dispose();
    this.particleGeo.dispose();
    for (const m of this.particleMaterials) m.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
