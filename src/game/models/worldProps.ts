import * as THREE from 'three';
import type { MaterialLibrary } from '../materials';
import { GAME_CONFIG, PowerUpType } from '../types';

export interface SharedPropGeometries {
  railGeo: THREE.BoxGeometry;
  coinBodyGeo: THREE.CylinderGeometry;
  coinRimGeo: THREE.TorusGeometry;
  unitBoxGeo: THREE.BoxGeometry;
  unitCylGeo: THREE.CylinderGeometry;
  dispose: () => void;
}

export function createSharedPropGeometries(): SharedPropGeometries {
  const railGeo = new THREE.BoxGeometry(0.11, 0.14, GAME_CONFIG.WORLD_SEGMENT_LENGTH);
  const coinBodyGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.085, 16);
  coinBodyGeo.rotateX(Math.PI / 2);
  const coinRimGeo = new THREE.TorusGeometry(0.34, 0.045, 8, 18);
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const unitCylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

  return {
    railGeo,
    coinBodyGeo,
    coinRimGeo,
    unitBoxGeo,
    unitCylGeo,
    dispose: () => {
      railGeo.dispose();
      coinBodyGeo.dispose();
      coinRimGeo.dispose();
      unitBoxGeo.dispose();
      unitCylGeo.dispose();
    },
  };
}

export function createMetroTrain(
  mats: MaterialLibrary,
  liveryIndex: number,
  isMoving: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const livery = mats.trainLiveries[liveryIndex % mats.trainLiveries.length];
  const w = GAME_CONFIG.TRAIN_WIDTH;
  const h = GAME_CONFIG.TRAIN_HEIGHT;
  const len = GAME_CONFIG.TRAIN_LENGTH;

  // Underbody chassis + bogie wheels
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.52, len * 0.98), mats.trainUnderbody);
  chassis.position.set(0, 0.36, 0);
  chassis.castShadow = true;
  group.add(chassis);

  for (const zOff of [-len * 0.34, -len * 0.18, len * 0.18, len * 0.34]) {
    for (const xSide of [-1, 1]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.18, 12),
        mats.railSteel,
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(xSide * 0.85, 0.32, zOff);
      group.add(wheel);
    }
  }

  // Main painted body shell
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.85, len), livery.body);
  body.position.set(0, 0.62 + (h - 0.85) / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Express accent livery stripe wrapping sides
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.28, len + 0.02), livery.stripe);
  stripe.position.set(0, 1.18, 0);
  group.add(stripe);

  // Rounded roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.24, len * 0.99), mats.trainRoof);
  roof.position.set(0, h - 0.12, 0);
  roof.receiveShadow = true;
  group.add(roof);

  // Rooftop AC units (gives skyline depth when running on top!)
  for (const zPos of [-3.8, 0, 3.8]) {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.2, 2.1), mats.concreteDark);
    ac.position.set(0, h + 0.08, zPos);
    ac.receiveShadow = true;
    group.add(ac);
  }

  // Side tinted passenger windows (canvas texture)
  const winGeo = new THREE.PlaneGeometry(len * 0.9, 1.02);
  const leftWins = new THREE.Mesh(winGeo, mats.trainSideWindows);
  leftWins.rotation.y = -Math.PI / 2;
  leftWins.position.set(-w / 2 - 0.025, 2.02, 0);
  group.add(leftWins);

  const rightWins = new THREE.Mesh(winGeo, mats.trainSideWindows);
  rightWins.rotation.y = Math.PI / 2;
  rightWins.position.set(w / 2 + 0.025, 2.02, 0);
  group.add(rightWins);

  // Front face (facing player at +Z)
  const frontGlass = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.84, 0.98, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0x0f2744,
      roughness: 0.12,
      metalness: 0.78,
    }),
  );
  frontGlass.position.set(0, 2.1, len / 2 + 0.03);
  group.add(frontGlass);

  // Front destination LED sign bar
  const destBar = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.56, 0.22, 0.09),
    isMoving ? mats.trainHeadlight : mats.canopyTrim,
  );
  destBar.position.set(0, 2.75, len / 2 + 0.035);
  group.add(destBar);

  // Headlights (bright glow on moving oncoming trains)
  const lightMat = isMoving ? mats.trainHeadlight : mats.lampGlow;
  for (const xSide of [-0.78, 0.78]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 14), lightMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(xSide, 0.98, len / 2 + 0.04);
    group.add(lamp);
  }

  // Front cowcatcher bumper
  const bumper = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.98, 0.34, 0.32),
    mats.hazardStripe,
  );
  bumper.position.set(0, 0.52, len / 2 + 0.12);
  group.add(bumper);

  // Rear taillights (-Z)
  for (const xSide of [-0.78, 0.78]) {
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10), mats.trainTaillight);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(xSide, 1.0, -len / 2 - 0.03);
    group.add(tail);
  }

  return group;
}

export function createTrainRamp(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  const len = GAME_CONFIG.RAMP_LENGTH;
  const h = GAME_CONFIG.TRAIN_HEIGHT;
  const w = GAME_CONFIG.TRAIN_WIDTH - 0.15;

  const angle = Math.atan2(h, len);
  const deckLen = Math.hypot(len, h);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, deckLen), mats.rampDeck);
  deck.rotation.x = angle;
  deck.position.set(0, h / 2, 0);
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  // Side support wedge frame
  const support = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, h * 0.5, len * 0.45), mats.steelPost);
  support.position.set(0, h * 0.25, -len * 0.25);
  group.add(support);

  return group;
}

export function createStationBarrier(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  // Low jump-over barrier (total height ~1.05m)
  for (const xSide of [-1.05, 1.05]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.02, 0.16), mats.steelPost);
    leg.position.set(xSide, 0.51, 0);
    leg.castShadow = true;
    group.add(leg);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.65), mats.concreteDark);
    foot.position.set(xSide, 0.04, 0);
    group.add(foot);
  }

  const board = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.48, 0.14), mats.hazardStripe);
  board.position.set(0, 0.72, 0);
  board.castShadow = true;
  group.add(board);

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.09, 0.18), mats.canopyTrim);
  topRail.position.set(0, 0.99, 0);
  group.add(topRail);

  return group;
}

export function createRailwayBarricade(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  // Tall blockade — dodge lane! Height ~2.15m
  for (const xSide of [-1.15, 1.15]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.05, 0.24), mats.steelPost);
    post.position.set(xSide, 1.025, 0);
    post.castShadow = true;
    group.add(post);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.18, 12),
      mats.trainTaillight,
    );
    beacon.position.set(xSide, 2.12, 0);
    group.add(beacon);
  }

  const lowerPanel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.56, 0.18), mats.hazardStripe);
  lowerPanel.position.set(0, 0.72, 0);
  lowerPanel.castShadow = true;
  group.add(lowerPanel);

  const upperPanel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.56, 0.18), mats.hazardStripe);
  upperPanel.position.set(0, 1.56, 0);
  upperPanel.castShadow = true;
  group.add(upperPanel);

  // Diagonal X crossbars
  for (const rotZ of [0.58, -0.58]) {
    const diag = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.12, 0.22), mats.canopyTrim);
    diag.position.set(0, 1.14, 0.03);
    diag.rotation.z = rotZ;
    group.add(diag);
  }

  return group;
}

export function createWoodenBox(mats: MaterialLibrary, tall: boolean): THREE.Group {
  const group = new THREE.Group();
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.12, 1.25), mats.woodCrate);
  c1.position.set(0, 0.56, 0);
  c1.castShadow = true;
  c1.receiveShadow = true;
  group.add(c1);

  if (tall) {
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.05, 1.15), mats.woodCrate);
    c2.position.set(0.06, 1.64, -0.02);
    c2.rotation.y = 0.09;
    c2.castShadow = true;
    c2.receiveShadow = true;
    group.add(c2);
  } else {
    // Side mini bumper crate for clear visual width
    const sideCrate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.78, 0.75), mats.woodCrate);
    sideCrate.position.set(-0.92, 0.39, 0.1);
    sideCrate.rotation.y = -0.14;
    sideCrate.castShadow = true;
    group.add(sideCrate);
  }

  return group;
}

export function createTrafficObstacle(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  // Low concrete jersey barrier + twin reflective traffic cones (jumpable!)
  const jersey = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.74, 0.56), mats.concrete);
  jersey.position.set(0, 0.37, 0);
  jersey.castShadow = true;
  group.add(jersey);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.2, 0.58), mats.hazardStripe);
  stripe.position.set(0, 0.62, 0);
  group.add(stripe);

  for (const cx of [-0.96, 0.96]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), mats.concreteDark);
    base.position.set(cx, 0.03, 0.35);
    group.add(base);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 12), mats.coneOrange);
    cone.position.set(cx, 0.4, 0.35);
    cone.castShadow = true;
    group.add(cone);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.14, 12), mats.coneWhite);
    collar.position.set(cx, 0.46, 0.35);
    group.add(collar);
  }

  return group;
}

export function createLowHangingObstacle(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  // Tall side stanchions + overhead clearance banner from y=1.3 to y=2.55 — SLIDE UNDER!
  for (const xSide of [-1.32, 1.32]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.05, 0.2), mats.steelPost);
    pillar.position.set(xSide, 1.525, 0);
    pillar.castShadow = true;
    group.add(pillar);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), mats.concreteDark);
    base.position.set(xSide, 0.07, 0);
    group.add(base);
  }

  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.24, 0.32), mats.steelPost);
  beam.position.set(0, 2.95, 0);
  group.add(beam);

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.02, 0.2), mats.clearanceSign);
  signBoard.position.set(0, 1.88, 0);
  signBoard.castShadow = true;
  group.add(signBoard);

  // Subtle glowing bottom clearance edge bar so player instantly sees safe slide gap
  const bottomTrim = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.12, 0.24), mats.canopyTrim);
  bottomTrim.position.set(0, 1.34, 0);
  group.add(bottomTrim);

  return group;
}

export function createCoinMesh(
  mats: MaterialLibrary,
  geos: SharedPropGeometries,
): THREE.Group {
  const group = new THREE.Group();
  const disc = new THREE.Mesh(geos.coinBodyGeo, mats.coinGold);
  group.add(disc);
  const rim = new THREE.Mesh(geos.coinRimGeo, mats.coinRim);
  group.add(rim);
  return group;
}

export function createPowerUpMesh(type: PowerUpType): THREE.Group {
  const group = new THREE.Group();

  const auraMat = new THREE.MeshBasicMaterial({
    color:
      type === PowerUpType.Magnet
        ? 0xef4444
        : type === PowerUpType.SuperJump
          ? 0x00c4a7
          : type === PowerUpType.SpeedBoost
            ? 0xff5a36
            : type === PowerUpType.Shield
              ? 0x38bdf8
              : 0xffb800,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 24), auraMat);
  group.add(ring);

  if (type === PowerUpType.Magnet) {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28, metalness: 0.4 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85 });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.1, 10, 18, Math.PI), redMat);
    arch.rotation.z = Math.PI;
    arch.position.y = 0.06;
    group.add(arch);
    for (const s of [-0.28, 0.28]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.18), tipMat);
      arm.position.set(s, 0.18, 0);
      group.add(arm);
    }
  } else if (type === PowerUpType.SuperJump) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x00e5be,
      emissive: new THREE.Color(0x007a66),
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.45,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.48), mat);
    base.position.y = -0.22;
    group.add(base);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 }));
    coil.rotation.x = Math.PI / 2;
    coil.position.y = -0.02;
    group.add(coil);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 4), mat);
    arrow.position.y = 0.24;
    group.add(arrow);
  } else if (type === PowerUpType.SpeedBoost) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xff5a36,
      emissive: new THREE.Color(0x9a2c12),
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.55,
    });
    const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat);
    bolt.scale.set(0.85, 1.35, 0.65);
    group.add(bolt);
    const chevron = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 8, 4), new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.7, roughness: 0.2 }));
    group.add(chevron);
  } else if (type === PowerUpType.Shield) {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0369a1),
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.85,
      roughness: 0.1,
      metalness: 0.3,
    });
    const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), mat);
    group.add(shield);
  } else {
    // 2x Multiplier Star Prism
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffc400,
      emissive: new THREE.Color(0x92400e),
      emissiveIntensity: 0.38,
      metalness: 0.88,
      roughness: 0.15,
    });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), mat);
    group.add(star);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.14), mat);
    bar.rotation.z = Math.PI / 4;
    group.add(bar);
    const bar2 = bar.clone();
    bar2.rotation.z = -Math.PI / 4;
    group.add(bar2);
  }

  return group;
}

export function createTree(mats: MaterialLibrary, variant: number): THREE.Group {
  const group = new THREE.Group();
  const trunkH = 1.6 + (variant % 3) * 0.35;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, trunkH, 8),
    mats.treeTrunk,
  );
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  group.add(trunk);

  const leafMat = mats.treeFoliage[variant % mats.treeFoliage.length];
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), leafMat);
  crown.position.set(0, trunkH + 0.8, 0);
  crown.castShadow = true;
  group.add(crown);

  const topPuff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), mats.treeFoliage[(variant + 1) % mats.treeFoliage.length]);
  topPuff.position.set(0.35, trunkH + 1.55, -0.2);
  group.add(topPuff);

  return group;
}

export function createStreetLamp(mats: MaterialLibrary, side: -1 | 1): THREE.Group {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.4, 8), mats.steelPost);
  pole.position.y = 2.7;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 0.1), mats.steelPost);
  arm.position.set(-side * 0.58, 5.35, 0);
  group.add(arm);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), mats.lampGlow);
  lamp.position.set(-side * 1.12, 5.2, 0);
  group.add(lamp);

  return group;
}

export function createSignalGantry(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  const span = GAME_CONFIG.TRACK_HALF_WIDTH * 2 + 1.2;

  for (const xSide of [-span / 2, span / 2]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 7.2, 0.42), mats.steelPost);
    leg.position.set(xSide, 3.6, 0);
    leg.castShadow = true;
    group.add(leg);
  }

  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(span + 0.5, 0.46, 0.55), mats.steelPost);
  crossbar.position.set(0, 6.95, 0);
  group.add(crossbar);

  // Signal boxes over each of the 3 lanes
  for (const lane of [-1, 0, 1]) {
    const x = lane * GAME_CONFIG.LANE_WIDTH;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.35, 0.35), mats.concreteDark);
    housing.position.set(x, 6.1, 0.25);
    group.add(housing);

    const greenLight = new THREE.Mesh(
      new THREE.CircleGeometry(0.14, 12),
      new THREE.MeshBasicMaterial({ color: lane === 0 ? 0x22c55e : 0xfbbf24 }),
    );
    greenLight.position.set(x, 5.82, 0.44);
    group.add(greenLight);

    const redLight = new THREE.Mesh(
      new THREE.CircleGeometry(0.14, 12),
      new THREE.MeshBasicMaterial({ color: lane === 0 ? 0x450a0a : 0xef4444 }),
    );
    redLight.position.set(x, 6.32, 0.44);
    group.add(redLight);
  }

  return group;
}

export function createWorldSegment(
  mats: MaterialLibrary,
  geos: SharedPropGeometries,
  index: number,
): THREE.Group {
  const seg = new THREE.Group();
  const len = GAME_CONFIG.WORLD_SEGMENT_LENGTH;
  const hw = GAME_CONFIG.TRACK_HALF_WIDTH;

  // Gravel track bed
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, len), mats.trackBed);
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = 0;
  bed.receiveShadow = true;
  seg.add(bed);

  // Outer lush green park embankments extending far to horizon (prevents void edges)
  for (const side of [-1, 1]) {
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(58, len), mats.grass);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(side * (hw + 29), -0.04, 0);
    lawn.receiveShadow = true;
    seg.add(lawn);
  }

  // Three pairs of shiny steel railway rails
  for (const lane of [-1, 0, 1]) {
    const cx = lane * GAME_CONFIG.LANE_WIDTH;
    for (const rOff of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(geos.railGeo, mats.railSteel);
      rail.position.set(cx + rOff, 0.06, 0);
      seg.add(rail);
    }
  }

  // Alternate rich architectural biome features per segment
  const style = index % 5;

  if (style === 0 || style === 2) {
    // Railway Station Platforms on both sides!
    for (const side of [-1, 1]) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, len), mats.platformDeck);
      deck.position.set(side * (hw + 1.9), 0.525, 0);
      deck.receiveShadow = true;
      deck.castShadow = true;
      seg.add(deck);

      // Angled station canopy
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.24, len * 0.92), mats.canopyBlue);
      canopy.position.set(side * (hw + 2.1), 4.65, 0);
      canopy.rotation.z = side * -0.14;
      canopy.castShadow = true;
      seg.add(canopy);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, len * 0.92), mats.canopyTrim);
      trim.position.set(side * (hw + 0.05), 4.35, 0);
      seg.add(trim);

      // Support pillars & benches
      for (const pz of [-11, 0, 11]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 3.65, 8), mats.steelPost);
        pillar.position.set(side * (hw + 2.35), 2.85, pz);
        pillar.castShadow = true;
        seg.add(pillar);
      }

      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.45, 3.2), mats.woodCrate);
      bench.position.set(side * (hw + 2.1), 1.28, 5);
      seg.add(bench);

      // Hanging station signboard facing track
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 3.2), mats.stationSign);
      sign.position.set(side * (hw + 0.9), 3.6, -4);
      seg.add(sign);
    }
  } else if (style === 3) {
    // Pedestrian Overhead Bridge + Signal Gantry
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 2 + 10, 0.95, 5.2),
      mats.concrete,
    );
    bridgeDeck.position.set(0, 6.2, 0);
    bridgeDeck.castShadow = true;
    seg.add(bridgeDeck);

    const railTrim = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 2 + 10, 0.22, 5.3),
      mats.canopyTrim,
    );
    railTrim.position.set(0, 6.72, 0);
    seg.add(railTrim);

    for (const side of [-1, 1]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 6.2, 4.4), mats.concreteDark);
      pier.position.set(side * (hw + 1.8), 3.1, 0);
      pier.castShadow = true;
      seg.add(pier);
    }
  } else if (style === 4) {
    // Sunlit Metro Arch Tunnel Frame (bright open-top arch for clear sky & depth!)
    for (const archZ of [-10, 0, 10]) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(hw + 1.3, 0.65, 8, 22, Math.PI),
        mats.concrete,
      );
      arch.position.set(0, 0.3, archZ);
      arch.scale.set(1, 0.92, 1);
      arch.castShadow = true;
      seg.add(arch);

      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(hw + 0.72, 0.14, 6, 22, Math.PI),
        mats.canopyBlue,
      );
      stripe.position.set(0, 0.3, archZ);
      stripe.scale.set(1, 0.92, 1);
      seg.add(stripe);
    }
    for (const side of [-1, 1]) {
      const lowWall = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, len), mats.concrete);
      lowWall.position.set(side * (hw + 0.75), 1.1, 0);
      seg.add(lowWall);
    }
  } else {
    // Open scenic corridor with street lamps, trees & signal gantry
    const gantry = createSignalGantry(mats);
    gantry.position.set(0, 0, -6);
    seg.add(gantry);

    for (const side of [-1, 1] as const) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, len), mats.concrete);
      curb.position.set(side * (hw + 0.3), 0.225, 0);
      seg.add(curb);

      for (const lz of [-12, 0, 12]) {
        const lamp = createStreetLamp(mats, side);
        lamp.position.set(side * (hw + 1.15), 0, lz);
        seg.add(lamp);
      }
      for (let t = 0; t < 4; t++) {
        const tree = createTree(mats, index + t * 2 + (side > 0 ? 1 : 0));
        const tz = -13 + t * 9;
        tree.position.set(side * (hw + 3.4 + (t % 2) * 1.1), 0, tz);
        const s = 0.88 + ((index + t) % 3) * 0.14;
        tree.scale.setScalar(s);
        seg.add(tree);
      }
    }
  }

  // Colorful city skyline buildings lining both sides
  for (const side of [-1, 1]) {
    const bCount = 2;
    for (let b = 0; b < bCount; b++) {
      const seed = (index * 7 + b * 3 + (side > 0 ? 5 : 0)) % mats.buildingMats.length;
      const bWidth = 8 + ((index + b * 2) % 4) * 1.8;
      const bDepth = 12 + ((index * 3 + b) % 3) * 2.2;
      const bHeight = 14 + ((index * 5 + b * 7 + (side > 0 ? 4 : 0)) % 18);

      const building = new THREE.Mesh(
        new THREE.BoxGeometry(bWidth, bHeight, bDepth),
        mats.buildingMats[seed],
      );
      const bx = side * (hw + 9.2 + bWidth / 2 + ((b + index) % 2) * 2.4);
      const bz = -len * 0.25 + b * (len * 0.52);
      building.position.set(bx, bHeight / 2, bz);
      building.castShadow = true;
      building.receiveShadow = true;
      seg.add(building);

      // Rooftop parapet / penthouse setback
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(bWidth * 0.72, 1.4, bDepth * 0.65),
        mats.concreteDark,
      );
      cap.position.set(bx, bHeight + 0.7, bz);
      seg.add(cap);
    }

    // Tall background high-rise silhouettes for deep skyline parallax
    const farSeed = (index * 3 + (side > 0 ? 2 : 4)) % mats.buildingMats.length;
    const farH = 26 + ((index * 11 + (side > 0 ? 9 : 3)) % 22);
    const farBldg = new THREE.Mesh(
      new THREE.BoxGeometry(12, farH, 16),
      mats.buildingMats[farSeed],
    );
    farBldg.position.set(side * (hw + 27 + (index % 3) * 3), farH / 2, 0);
    seg.add(farBldg);
  }

  return seg;
}

export function createCloudCluster(): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
    emissive: new THREE.Color(0xeef6ff),
    emissiveIntensity: 0.28,
  });

  const parts = [
    [0, 0, 0, 3.2, 1.6, 2.2],
    [-2.4, -0.3, 0.2, 2.2, 1.2, 1.8],
    [2.5, -0.2, -0.2, 2.5, 1.3, 1.9],
    [0.8, 0.9, 0.1, 1.8, 1.1, 1.6],
  ];
  for (const [x, y, z, sx, sy, sz] of parts) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat);
    puff.position.set(x, y, z);
    puff.scale.set(sx, sy, sz);
    group.add(puff);
  }
  return group;
}
