import * as THREE from 'three';

export interface PlayerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  shieldDome: THREE.Mesh;
  magnetAura: THREE.Group;
  leftBootGlow: THREE.Mesh;
  rightBootGlow: THREE.Mesh;
  speedAura: THREE.Group;
  updateAnimation: (params: {
    time: number;
    runSpeed: number;
    isGrounded: boolean;
    verticalVel: number;
    isSliding: boolean;
    laneVelX: number;
    isMenu: boolean;
    crashed: boolean;
    stumbleTimer: number;
    hasShield: boolean;
    hasMagnet: boolean;
    hasSuperJump: boolean;
    hasSpeedBoost: boolean;
    dt: number;
  }) => void;
  dispose: () => void;
}

export function createPlayerRig(): PlayerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Distinct character palette: original urban metro runner
  const jacketMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0d5bd9, roughness: 0.45, metalness: 0.12 }),
  );
  const jacketAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x00c4a7, roughness: 0.5, metalness: 0.08 }),
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.04 }),
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.65, metalness: 0.0 }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.88, metalness: 0.0 }),
  );
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff5a36, roughness: 0.55, metalness: 0.06 }),
  );
  const packMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.25 }),
  );
  const shoeUpperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.08 }),
  );
  const shoeSoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffb800, roughness: 0.62, metalness: 0.05 }),
  );
  const headphoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.6 }),
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.88 }),
  );

  const castShadowOn = (mesh: THREE.Mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Torso group pivoted at waist height (y = 0.86)
  const torso = new THREE.Group();
  torso.position.set(0, 0.86, 0);
  bodyPivot.add(torso);

  // Pelvis / belt band
  const pelvis = castShadowOn(
    new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.16, 0.28)), pantsMat),
  );
  pelvis.position.set(0, 0.04, 0);
  torso.add(pelvis);

  // Main jacket torso
  const chest = castShadowOn(
    new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.52, 0.3)), jacketMat),
  );
  chest.position.set(0, 0.36, 0);
  torso.add(chest);

  // Teal sporty chest stripe / shoulder yoke
  const yoke = castShadowOn(
    new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.16, 0.32)), jacketAccentMat),
  );
  yoke.position.set(0, 0.52, 0);
  torso.add(yoke);

  // Hood collar
  const collar = castShadowOn(
    new THREE.Mesh(track(new THREE.TorusGeometry(0.15, 0.045, 8, 16)), capMat),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.63, 0.01);
  torso.add(collar);

  // Twin-canister urban runner backpack (visible from chase cam!)
  const backpack = castShadowOn(
    new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.42, 0.18)), packMat),
  );
  backpack.position.set(0, 0.38, 0.22);
  torso.add(backpack);

  const packStripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.06, 0.04)), capMat);
  packStripe.position.set(0, 0.48, 0.31);
  torso.add(packStripe);

  for (const side of [-1, 1]) {
    const canister = castShadowOn(
      new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 12)), metalMat),
    );
    canister.position.set(side * 0.11, 0.34, 0.3);
    torso.add(canister);

    const cap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.058, 0.048, 0.05, 12)),
      jacketAccentMat,
    );
    cap.position.set(side * 0.11, 0.48, 0.3);
    torso.add(cap);
  }

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0);
  torso.add(head);

  const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 10)), skinMat);
  neck.position.set(0, 0.04, 0);
  head.add(neck);

  const cranium = castShadowOn(
    new THREE.Mesh(track(new THREE.SphereGeometry(0.21, 16, 14)), skinMat),
  );
  cranium.position.set(0, 0.24, 0);
  cranium.scale.set(0.96, 1.04, 0.98);
  head.add(cranium);

  // Hair back
  const hair = castShadowOn(
    new THREE.Mesh(
      track(new THREE.SphereGeometry(0.215, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat,
    ),
  );
  hair.position.set(0, 0.25, 0.02);
  hair.rotation.x = 0.22;
  head.add(hair);

  // Coral runner cap (crown + backwards/forward cool brim)
  const capCrown = castShadowOn(
    new THREE.Mesh(
      track(new THREE.SphereGeometry(0.222, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)),
      capMat,
    ),
  );
  capCrown.position.set(0, 0.27, 0);
  capCrown.rotation.x = -0.14;
  head.add(capCrown);

  // Brim facing forward (-Z)
  const capBrim = castShadowOn(
    new THREE.Mesh(track(new THREE.CylinderGeometry(0.21, 0.22, 0.032, 14, 1, false, Math.PI * 0.55, Math.PI * 0.9)), capMat),
  );
  capBrim.position.set(0, 0.31, -0.09);
  capBrim.rotation.x = -0.18;
  capBrim.scale.set(0.95, 1, 1.2);
  head.add(capBrim);

  // Sleek headphones wrapped around ears
  const band = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.225, 0.022, 8, 18, Math.PI)),
    headphoneMat,
  );
  band.position.set(0, 0.25, 0);
  head.add(band);

  for (const side of [-1, 1]) {
    const earCup = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 12)),
      headphoneMat,
    );
    earCup.rotation.z = Math.PI / 2;
    earCup.position.set(side * 0.215, 0.23, 0.0);
    head.add(earCup);

    const earTrim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.045, 0.045, 0.062, 12)),
      jacketAccentMat,
    );
    earTrim.rotation.z = Math.PI / 2;
    earTrim.position.set(side * 0.215, 0.23, 0.0);
    head.add(earTrim);
  }

  // Arms
  const buildArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.34, 0.54, 0);
    torso.add(pivot);

    const upper = castShadowOn(
      new THREE.Mesh(track(new THREE.CapsuleGeometry(0.072, 0.24, 6, 10)), jacketMat),
    );
    upper.position.set(0, -0.16, 0);
    pivot.add(upper);

    const forearm = castShadowOn(
      new THREE.Mesh(track(new THREE.CapsuleGeometry(0.06, 0.2, 6, 10)), jacketAccentMat),
    );
    forearm.position.set(0, -0.36, -0.05);
    forearm.rotation.x = 0.45;
    pivot.add(forearm);

    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.062, 10, 10)), skinMat);
    hand.position.set(0, -0.46, -0.13);
    pivot.add(hand);

    return pivot;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Legs with knees + high-top sneakers
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.14, 0.84, 0);
    bodyPivot.add(hip);

    const thigh = castShadowOn(
      new THREE.Mesh(track(new THREE.CapsuleGeometry(0.09, 0.28, 6, 10)), pantsMat),
    );
    thigh.position.set(0, -0.2, 0);
    hip.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.4, 0);
    hip.add(shin);

    const calf = castShadowOn(
      new THREE.Mesh(track(new THREE.CapsuleGeometry(0.075, 0.26, 6, 10)), pantsMat),
    );
    calf.position.set(0, -0.19, 0);
    shin.add(calf);

    // High-top sneaker
    const shoeUpper = castShadowOn(
      new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.11, 0.3)), shoeUpperMat),
    );
    shoeUpper.position.set(0, -0.39, -0.055);
    shin.add(shoeUpper);

    const shoeSole = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.17, 0.045, 0.32)),
      shoeSoleMat,
    );
    shoeSole.position.set(0, -0.435, -0.055);
    shin.add(shoeSole);

    const shoeToe = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.165, 0.06, 0.09)),
      capMat,
    );
    shoeToe.position.set(0, -0.4, -0.175);
    shin.add(shoeToe);

    // Super jump glow pad under shoe
    const bootGlow = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.16, 0.2, 0.06, 16)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x00f5d4,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        }),
      ),
    );
    bootGlow.position.set(0, -0.47, -0.05);
    bootGlow.visible = false;
    shin.add(bootGlow);

    return { hip, shin, bootGlow };
  };

  const leftLegBuilt = buildLeg(-1);
  const rightLegBuilt = buildLeg(1);

  // Shield energy dome
  const shieldDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(1.18, 22, 18)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x0284c7),
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.3,
        roughness: 0.12,
        metalness: 0.1,
        depthWrite: false,
      }),
    ),
  );
  shieldDome.position.set(0, 0.96, 0);
  shieldDome.renderOrder = 10;
  shieldDome.visible = false;
  root.add(shieldDome);

  // Magnet orbiting ring halo
  const magnetAura = new THREE.Group();
  magnetAura.position.set(0, 1.05, 0);
  const magRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.95, 0.035, 8, 32)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff4d4d,
        transparent: true,
        opacity: 0.78,
      }),
    ),
  );
  magRing.rotation.x = Math.PI / 2;
  magnetAura.add(magRing);
  const magRing2 = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.18, 0.022, 8, 32)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.52,
      }),
    ),
  );
  magRing2.rotation.x = Math.PI / 2.6;
  magnetAura.add(magRing2);
  magnetAura.visible = false;
  root.add(magnetAura);

  // Speed boost aerodynamic chevron ring
  const speedAura = new THREE.Group();
  speedAura.position.set(0, 0.95, 0);
  const speedConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff7b36,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const speedCone = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.92, 1.8, 16, 1, true)),
    speedConeMat,
  );
  speedCone.rotation.x = -Math.PI / 2;
  speedCone.position.set(0, 0.1, 0.35);
  speedAura.add(speedCone);
  speedAura.visible = false;
  root.add(speedAura);

  // Animation state
  let runCycle = 0;

  const updateAnimation: PlayerRig['updateAnimation'] = (p) => {
    const {
      time,
      runSpeed,
      isGrounded,
      verticalVel,
      isSliding,
      laneVelX,
      isMenu,
      crashed,
      stumbleTimer,
      hasShield,
      hasMagnet,
      hasSuperJump,
      hasSpeedBoost,
      dt,
    } = p;

    // Power-up visuals
    shieldDome.visible = hasShield;
    if (hasShield) {
      const pulse = 1 + Math.sin(time * 6) * 0.03;
      shieldDome.scale.setScalar(pulse);
      shieldDome.rotation.y += dt * 1.1;
    }

    magnetAura.visible = hasMagnet;
    if (hasMagnet) {
      magnetAura.rotation.y += dt * 3.8;
      magRing2.rotation.z += dt * 2.5;
    }

    leftLegBuilt.bootGlow.visible = hasSuperJump;
    rightLegBuilt.bootGlow.visible = hasSuperJump;
    speedAura.visible = hasSpeedBoost;
    if (hasSpeedBoost) {
      speedAura.rotation.z += dt * 9.0;
      const s = 0.95 + Math.sin(time * 18) * 0.08;
      speedAura.scale.set(s, s, 1);
    }

    // Subtle flicker when recovering from stumble
    bodyPivot.visible = stumbleTimer > 0 ? Math.floor(stumbleTimer * 18) % 2 === 0 : true;

    if (crashed) {
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, -0.25, 10, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, -1.2, 8, dt);
      bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, 0.25, 8, dt);
      leftArm.rotation.x = -1.6;
      rightArm.rotation.x = -1.3;
      leftLegBuilt.hip.rotation.x = 0.4;
      rightLegBuilt.hip.rotation.x = -0.3;
      return;
    }

    // Smooth bank when switching lanes
    const targetBank = THREE.MathUtils.clamp(-laneVelX * 0.045, -0.34, 0.34);
    bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, targetBank, 14, dt);

    if (isMenu) {
      // Energetic idle bounce/warm-up jog on the start screen
      runCycle += dt * 7.2;
      const bob = Math.abs(Math.sin(runCycle)) * 0.065;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, bob, 12, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0.08, 10, dt);
      torso.rotation.y = Math.sin(runCycle) * 0.08;
      head.rotation.y = Math.sin(time * 1.1) * 0.14;

      leftArm.rotation.x = Math.sin(runCycle) * 0.42;
      rightArm.rotation.x = -Math.sin(runCycle) * 0.42;
      leftLegBuilt.hip.rotation.x = -Math.sin(runCycle) * 0.35;
      rightLegBuilt.hip.rotation.x = Math.sin(runCycle) * 0.35;
      leftLegBuilt.shin.rotation.x = Math.max(0, Math.sin(runCycle)) * 0.45;
      rightLegBuilt.shin.rotation.x = Math.max(0, -Math.sin(runCycle)) * 0.45;
      return;
    }

    if (isSliding) {
      // Low aerodynamic baseball/parkour slide pose
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, -0.46, 20, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 1.05, 18, dt);
      torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, 0.15, 16, dt);
      head.rotation.y = THREE.MathUtils.damp(head.rotation.y, 0, 16, dt);
      leftArm.rotation.x = -0.8;
      rightArm.rotation.x = 0.65;
      leftLegBuilt.hip.rotation.x = -0.55;
      leftLegBuilt.shin.rotation.x = 0.15;
      rightLegBuilt.hip.rotation.x = -0.15;
      rightLegBuilt.shin.rotation.x = 0.85;
      return;
    }

    if (!isGrounded) {
      // Dynamic mid-air jump tuck & descend stretch
      const goingUp = verticalVel > 0;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 0.04, 12, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        goingUp ? 0.18 : 0.28,
        12,
        dt,
      );
      torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, 0, 12, dt);
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, goingUp ? -1.1 : -0.55, 12, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, goingUp ? -0.9 : -0.35, 12, dt);
      leftLegBuilt.hip.rotation.x = THREE.MathUtils.damp(leftLegBuilt.hip.rotation.x, goingUp ? 0.85 : 0.2, 12, dt);
      leftLegBuilt.shin.rotation.x = THREE.MathUtils.damp(leftLegBuilt.shin.rotation.x, goingUp ? 1.15 : 0.55, 12, dt);
      rightLegBuilt.hip.rotation.x = THREE.MathUtils.damp(rightLegBuilt.hip.rotation.x, goingUp ? -0.35 : -0.25, 12, dt);
      rightLegBuilt.shin.rotation.x = THREE.MathUtils.damp(rightLegBuilt.shin.rotation.x, goingUp ? 0.85 : 0.35, 12, dt);
      return;
    }

    // Crisp full-stride running cycle proportional to speed
    const cadence = THREE.MathUtils.clamp(runSpeed * 0.62, 11, 22);
    runCycle += dt * cadence;
    const s = Math.sin(runCycle);
    const bob = Math.abs(Math.cos(runCycle)) * 0.11;

    bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, bob, 18, dt);
    bodyPivot.rotation.x = THREE.MathUtils.damp(
      bodyPivot.rotation.x,
      0.16 + Math.min(0.14, runSpeed * 0.003),
      12,
      dt,
    );
    torso.rotation.y = -s * 0.16;
    head.rotation.y = THREE.MathUtils.damp(head.rotation.y, s * 0.06, 12, dt);

    leftArm.rotation.x = s * 0.98;
    rightArm.rotation.x = -s * 0.98;
    leftLegBuilt.hip.rotation.x = -s * 0.92;
    rightLegBuilt.hip.rotation.x = s * 0.92;
    leftLegBuilt.shin.rotation.x = Math.max(0.08, Math.sin(runCycle + 0.8)) * 0.98;
    rightLegBuilt.shin.rotation.x = Math.max(0.08, Math.sin(runCycle + Math.PI + 0.8)) * 0.98;
  };

  return {
    root,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg: leftLegBuilt.hip,
    rightLeg: rightLegBuilt.hip,
    leftShin: leftLegBuilt.shin,
    rightShin: rightLegBuilt.shin,
    shieldDome,
    magnetAura,
    leftBootGlow: leftLegBuilt.bootGlow,
    rightBootGlow: rightLegBuilt.bootGlow,
    speedAura,
    updateAnimation,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
