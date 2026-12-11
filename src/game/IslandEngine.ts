import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BMC_STATIONS, BmcStation, RouteId, ROUTES } from './bmcData';
import {
  applyDamage,
  applyJumpPhysics,
  checkHazardCollision,
  createInitialPlayerState,
  evaluateHazards,
  findNearestStation,
  GamePhase,
  PlayerState,
} from './gameLogic';
import {
  findNearestSafePlateau,
  getDynamicPlatforms,
  groundHeightAt,
  sampleWalkableSurface,
} from './terrain';
import { createProceduralTextures } from './textures';
import { buildIslandWorld, WorldObjects } from './worldBuilder';
import { soundFx } from './audio';

export interface HudSnapshot {
  phase: GamePhase;
  hearts: number;
  maxHearts: number;
  score: number;
  coinsCollected: number;
  elapsedSeconds: number;
  unlockedIds: string[];
  wrongAnswers: number;
  totalAttempts: number;
  nearestStation: BmcStation | null;
  nearestDistance: number;
  canInteract: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  promptScreen: { x: number; y: number; visible: boolean };
  toastMessage: string | null;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

const _vec3 = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export class IslandEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private world: WorldObjects;
  private textures: ReturnType<typeof createProceduralTextures>;
  private isSoftwareGl: boolean;
  private raycaster = new THREE.Raycaster();

  private frameId = 0;
  private disposed = false;
  private lastTimeMs = performance.now();
  private simTime = 0;

  private phase: GamePhase = 'title';
  private player: PlayerState = createInitialPlayerState();
  private unlockedIds = new Set<string>();
  private activeStationId: string | null = null;

  private keysHeld = new Set<string>();
  private jumpJustPressed = false;
  private interactJustPressed = false;
  private virtualInput = { x: 0, z: 0 };

  private cameraOrbitYaw = 0;
  private cameraOrbitPitch = 0.42;
  private isDraggingCamera = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private camPosCurrent = new THREE.Vector3(0, 12, 34);
  private camLookCurrent = new THREE.Vector3(0, 3, 8);
  private footstepAccum = 0;
  private hitFlashTimer = 0;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private lastHudEmitMs = 0;

  // Pooled particles
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  private onHudUpdate: (snap: HudSnapshot) => void;
  private onOpenChallenge: (station: BmcStation) => void;
  private onPhaseChange: (phase: GamePhase) => void;
  private onToggleCanvasBoard: () => void;

  constructor(
    container: HTMLElement,
    callbacks: {
      onHudUpdate: (snap: HudSnapshot) => void;
      onOpenChallenge: (station: BmcStation) => void;
      onPhaseChange: (phase: GamePhase) => void;
      onToggleCanvasBoard: () => void;
    }
  ) {
    this.container = container;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onOpenChallenge = callbacks.onOpenChallenge;
    this.onPhaseChange = callbacks.onPhaseChange;
    this.onToggleCanvasBoard = callbacks.onToggleCanvasBoard;

    // Detect software WebGL cleanly via renderer string
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, window.innerWidth);
    const height = Math.max(container.clientHeight, window.innerHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.25, 420);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildIslandWorld(this.scene, this.textures, this.isSoftwareGl);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    for (let i = 0; i < 160; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.6,
        scale: 1,
        color: new THREE.Color(0xffffff),
      });
    }

    this.bindEvents();
    this.syncPlayerVisual(0.016);
    this.emitHud(true);
    this.startLoop();
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (code === 'Space' || code.startsWith('Arrow')) {
      if (this.phase === 'playing') e.preventDefault();
    }

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startNewGame();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing') {
        this.setPhase('paused');
      } else if (this.phase === 'paused' || this.phase === 'canvas_board') {
        this.setPhase('playing');
      }
      return;
    }

    if (code === 'KeyC' && (this.phase === 'playing' || this.phase === 'canvas_board')) {
      this.onToggleCanvasBoard();
      return;
    }

    if (code === 'KeyR' && this.phase === 'playing') {
      this.resetRun();
      return;
    }

    if (this.phase !== 'playing') return;

    if (!this.keysHeld.has(code)) {
      if (code === 'Space') this.jumpJustPressed = true;
      if (code === 'KeyE' || code === 'Enter') this.interactJustPressed = true;
    }
    this.keysHeld.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private handleBlur = () => {
    this.keysHeld.clear();
    this.isDraggingCamera = false;
  };

  private handleVisibility = () => {
    if (document.hidden) {
      this.keysHeld.clear();
      this.isDraggingCamera = false;
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.phase !== 'playing') return;
    this.isDraggingCamera = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isDraggingCamera || this.phase !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.cameraOrbitYaw -= dx * 0.006;
    this.cameraOrbitPitch = THREE.MathUtils.clamp(this.cameraOrbitPitch + dy * 0.004, 0.18, 0.85);
  };

  private handlePointerUp = () => {
    this.isDraggingCamera = false;
  };

  public setVirtualInput(x: number, z: number) {
    this.virtualInput.x = x;
    this.virtualInput.z = z;
  }

  public triggerJump() {
    if (this.phase === 'playing') {
      this.jumpJustPressed = true;
    }
  }

  public triggerInteract() {
    if (this.phase === 'playing') {
      this.interactJustPressed = true;
    }
  }

  public setPhase(next: GamePhase) {
    this.phase = next;
    this.keysHeld.clear();
    this.isDraggingCamera = false;
    const bodyState = next === 'challenge' || next === 'canvas_board' ? 'paused' : next;
    document.body.dataset.state = bodyState;
    this.onPhaseChange(next);
    this.emitHud(true);
  }

  public startNewGame() {
    this.resetRun();
    this.setPhase('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  public resetRun() {
    this.player = createInitialPlayerState();
    this.unlockedIds.clear();
    this.activeStationId = null;
    this.cameraOrbitYaw = 0;
    this.cameraOrbitPitch = 0.4;
    this.keysHeld.clear();

    // Reset collectibles and monuments
    this.world.collectibles.forEach((c) => {
      c.item.collected = false;
      c.mesh.visible = true;
    });
    this.world.monuments.forEach((m) => {
      m.beam.visible = false;
      (m.beam.material as THREE.MeshBasicMaterial).opacity = 0;
      (m.crystal.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.45;
    });
    this.showToast('Mulai ekspedisi! Pilih salah satu dari 3 rute di depan.');
    this.emitHud(true);
  }

  public guideToRoute(routeId: RouteId) {
    const route = ROUTES[routeId];
    if (routeId === 'west') {
      this.player.x = -8;
      this.player.z = 4;
      this.cameraOrbitYaw = Math.PI * 0.5;
    } else if (routeId === 'north') {
      this.player.x = 0;
      this.player.z = -5;
      this.cameraOrbitYaw = 0;
    } else {
      this.player.x = 9;
      this.player.z = 3;
      this.cameraOrbitYaw = -Math.PI * 0.5;
    }
    this.player.y = groundHeightAt(this.player.x, this.player.z) + 0.1;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.grounded = true;
    this.showToast(`Menuju ${route.name}`);
    this.emitHud(true);
  }

  public submitChallengeResult(stationId: string, correct: boolean, pointsAwarded: number) {
    this.player.totalAttempts += 1;
    if (correct) {
      this.player.score += pointsAwarded;
      const wasUnlocked = this.unlockedIds.has(stationId);
      this.unlockedIds.add(stationId);
      const mon = this.world.monuments.find((m) => m.stationId === stationId);
      if (mon) {
        mon.beam.visible = true;
        (mon.beam.material as THREE.MeshBasicMaterial).opacity = 0.24;
        (mon.crystal.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 1.3;
        this.spawnParticleBurst(mon.crystal.position.x, mon.baseY + 2.8, mon.crystal.position.z, 22, 0xfbbf24, 5.5);
      }
      if (!wasUnlocked) {
        soundFx.playUnlock();
        this.showToast(`Blok BMC terbuka! (${this.unlockedIds.size}/9)`);
      }
      if (this.unlockedIds.size >= BMC_STATIONS.length) {
        soundFx.playVictory();
        this.setPhase('gameover');
        return;
      }
      this.setPhase('playing');
    } else {
      this.player.wrongAnswers += 1;
      soundFx.playHit();
      const res = applyDamage(this.player, 0, 0);
      if (res.defeated) {
        this.setPhase('gameover');
        return;
      }
    }
    this.emitHud(true);
  }

  public showToast(msg: string) {
    this.toastMessage = msg;
    this.toastTimer = 3.2;
  }

  private spawnParticleBurst(x: number, y: number, z: number, count: number, hexColor: number, speed: number) {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      const angle = Math.random() * Math.PI * 2;
      const up = 0.4 + Math.random() * 0.9;
      const spd = (0.4 + Math.random() * 0.7) * speed;
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.vx = Math.cos(angle) * spd;
      slot.vy = up * spd;
      slot.vz = Math.sin(angle) * spd;
      slot.life = 0;
      slot.maxLife = 0.45 + Math.random() * 0.35;
      slot.scale = 0.7 + Math.random() * 0.8;
      slot.color.setHex(hexColor);
    }
  }

  private updateParticles(dt: number) {
    let anyActive = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) {
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.world.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      anyActive = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.world.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.scale * (1 - p.life / p.maxLife);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      this.world.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.world.particleMesh.setColorAt(i, p.color);
    }
    this.world.particleMesh.instanceMatrix.needsUpdate = true;
    if (anyActive && this.world.particleMesh.instanceColor) {
      this.world.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private stepSimulation(dt: number) {
    this.simTime += dt;
    this.world.oceanUniforms.uTime.value = this.simTime;
    this.world.lighthouseBeacon.rotation.y += dt * 0.65;
    this.world.sailboat.position.y = 0.14 + Math.sin(this.simTime * 1.4) * 0.12;
    this.world.sailboat.rotation.z = Math.sin(this.simTime * 1.1) * 0.04;

    // Update dynamic platforms
    const platforms = getDynamicPlatforms(this.simTime);
    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      const mesh = this.world.platformMeshes.get(p.id);
      if (mesh) {
        mesh.position.set(p.x, p.y, p.z);
      }
    }

    // Update hazards visuals
    const hazards = evaluateHazards(this.simTime);
    const barrel1 = hazards.find((h) => h.id === 'west-barrel-1');
    const barrel2 = hazards.find((h) => h.id === 'west-barrel-2');
    if (barrel1 && this.world.barrelMeshes[0]) {
      this.world.barrelMeshes[0].position.set(barrel1.x, barrel1.y, barrel1.z);
      this.world.barrelMeshes[0].rotation.z = -barrel1.x * 1.4;
    }
    if (barrel2 && this.world.barrelMeshes[1]) {
      this.world.barrelMeshes[1].position.set(barrel2.x, barrel2.y, barrel2.z);
      this.world.barrelMeshes[1].rotation.z = -barrel2.x * 1.4;
    }
    this.world.sweeperGroup.rotation.y = -this.simTime * 1.45;

    // Update steam vent telegraphs & bursts
    ['east-vent-1', 'east-vent-2'].forEach((vid, idx) => {
      const vent = hazards.find((h) => h.id === vid);
      const ring = this.world.ventRings[idx];
      if (vent && ring) {
        const mat = ring.material as THREE.MeshBasicMaterial;
        if (vent.active) {
          mat.color.setHex(0xef4444);
          mat.opacity = 0.85;
          if (Math.random() < 0.45) {
            this.spawnParticleBurst(vent.x, vent.y + 0.3, vent.z, 2, 0xf1f5f9, 3.2);
          }
        } else if (vent.telegraphing) {
          mat.color.setHex(0xf97316);
          mat.opacity = 0.55 + Math.sin(this.simTime * 22) * 0.25;
        } else {
          mat.color.setHex(0xf59e0b);
          mat.opacity = 0.2;
        }
      }
    });

    // Spin monuments & collectibles
    for (let i = 0; i < this.world.monuments.length; i++) {
      const m = this.world.monuments[i];
      m.crystal.rotation.y += dt * 1.3;
      m.crystal.position.y = 2.95 + Math.sin(this.simTime * 2.1 + i) * 0.16;
      m.ring.rotation.y -= dt * 0.9;
      m.ring.rotation.x = Math.sin(this.simTime * 1.2 + i) * 0.35;
    }

    for (let i = 0; i < this.world.collectibles.length; i++) {
      const c = this.world.collectibles[i];
      if (!c.item.collected) {
        c.mesh.rotation.y += dt * 2.2;
        c.mesh.position.y = c.item.y + Math.sin(this.simTime * 2.8 + i) * 0.16;
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMessage = null;
    }

    if (this.phase !== 'playing') {
      this.updateParticles(dt);
      return;
    }

    // Hitstop freeze for heavy hits (renders & trauma decay continue)
    if (this.player.hitstopTimer > 0) {
      this.player.hitstopTimer = Math.max(0, this.player.hitstopTimer - dt);
      this.player.trauma = Math.max(0, this.player.trauma - dt * 1.8);
      this.updateParticles(dt);
      return;
    }

    this.player.elapsedSeconds += dt;
    this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    this.player.trauma = Math.max(0, this.player.trauma - dt * 1.8);
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      const flashVal = this.hitFlashTimer > 0 ? 0.8 : 0.0;
      this.world.playerFlashMaterials.forEach((m) => {
        m.emissive.setHex(0xffffff);
        m.emissiveIntensity = flashVal;
      });
    }

    // Movement Input relative to camera yaw
    let inX = this.virtualInput.x;
    let inZ = this.virtualInput.z;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) inX -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) inX += 1;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) inZ -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) inZ += 1;

    const len = Math.hypot(inX, inZ);
    if (len > 1) {
      inX /= len;
      inZ /= len;
    }

    const sprinting = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight');
    const moveSpeed = sprinting ? 11.2 : 8.0;

    // Camera-relative planar direction
    const cosY = Math.cos(this.cameraOrbitYaw);
    const sinY = Math.sin(this.cameraOrbitYaw);
    const worldDirX = inX * cosY + inZ * sinY;
    const worldDirZ = -inX * sinY + inZ * cosY;

    const accel = this.player.grounded ? 18 : 9;
    const targetVx = worldDirX * moveSpeed;
    const targetVz = worldDirZ * moveSpeed;
    this.player.vx = THREE.MathUtils.damp(this.player.vx, targetVx, accel, dt);
    this.player.vz = THREE.MathUtils.damp(this.player.vz, targetVz, accel, dt);

    if (len > 0.1) {
      const targetYaw = Math.atan2(-worldDirX, -worldDirZ);
      let diff = targetYaw - this.player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.player.yaw += diff * (1 - Math.exp(-14 * dt));
    }

    // Jump & Gravity
    const jumpHeld = this.keysHeld.has('Space');
    const didJump = applyJumpPhysics(this.player, this.jumpJustPressed, jumpHeld, dt);
    this.jumpJustPressed = false;
    if (didJump) {
      soundFx.playJump();
      this.spawnParticleBurst(this.player.x, this.player.y + 0.1, this.player.z, 5, 0xe2e8f0, 2.2);
    }

    this.player.vy -= 26 * dt;

    // Surface & moving platform carry
    const prevSurf = sampleWalkableSurface(this.player.x, this.player.z, this.player.y, this.simTime - dt);
    if (this.player.grounded && prevSurf.platform) {
      this.player.x += prevSurf.platform.vx * dt;
      this.player.z += prevSurf.platform.vz * dt;
    }

    const nextX = THREE.MathUtils.clamp(this.player.x + this.player.vx * dt, -46, 46);
    const nextZ = THREE.MathUtils.clamp(this.player.z + this.player.vz * dt, -48, 32);
    this.player.x = nextX;
    this.player.z = nextZ;
    this.player.y += this.player.vy * dt;

    const surf = sampleWalkableSurface(this.player.x, this.player.z, this.player.y, this.simTime);
    const wasGrounded = this.player.grounded;

    if (this.player.y <= surf.y + 0.05 && this.player.vy <= 0) {
      this.player.y = surf.y;
      this.player.vy = 0;
      this.player.grounded = true;
      if (!wasGrounded) {
        this.player.scaleX = 1.22;
        this.player.scaleY = 0.78;
        soundFx.playLand();
        this.spawnParticleBurst(this.player.x, this.player.y + 0.08, this.player.z, 4, 0xd6d3d1, 2.0);
      }
    } else if (this.player.y > surf.y + 0.15) {
      this.player.grounded = false;
    }

    // Wind Geyser boost near North Meadow (-6, -34)
    const geyserDist = Math.hypot(this.player.x - -6, this.player.z - -35);
    if (geyserDist < 1.8 && this.player.grounded) {
      this.player.vy = 13.5;
      this.player.grounded = false;
      soundFx.playJump();
      this.spawnParticleBurst(-6, groundHeightAt(-6, -35) + 0.2, -35, 10, 0x38bdf8, 4.2);
    }

    // Water splash recovery
    if (surf.inWater && this.player.y < 0.15) {
      soundFx.playSplash();
      this.spawnParticleBurst(this.player.x, 0.2, this.player.z, 16, 0xbae6fd, 4.5);
      const safe = findNearestSafePlateau(this.player.x, this.player.z);
      const res = applyDamage(this.player, 0, 0);
      this.player.x = safe.x;
      this.player.y = safe.height + 0.3;
      this.player.z = safe.z;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.vz = 0;
      this.showToast('Tercebur ke laut! Kembali ke daratan terdekat.');
      if (res.defeated) {
        this.setPhase('gameover');
        return;
      }
    }

    // Hazard collision check
    const hitHazard = checkHazardCollision(this.player, hazards);
    if (hitHazard) {
      const dx = this.player.x - hitHazard.x;
      const dz = this.player.z - hitHazard.z;
      const d = Math.max(0.01, Math.hypot(dx, dz));
      const res = applyDamage(this.player, dx / d, dz / d);
      this.hitFlashTimer = 0.08;
      soundFx.playHit();
      this.spawnParticleBurst(this.player.x, this.player.y + 0.8, this.player.z, 16, 0xf97316, 5.0);
      this.showToast('Terkena rintangan! Lompati atau hindari bahaya.');
      if (res.defeated) {
        this.setPhase('gameover');
        return;
      }
    }

    // Collectibles pickup
    for (let i = 0; i < this.world.collectibles.length; i++) {
      const c = this.world.collectibles[i];
      if (c.item.collected) continue;
      const d = Math.hypot(this.player.x - c.item.x, this.player.z - c.item.z);
      if (d < 1.35 && Math.abs(this.player.y + 0.8 - c.item.y) < 1.8) {
        c.item.collected = true;
        c.mesh.visible = false;
        if (c.item.kind === 'idea_coin') {
          this.player.coinsCollected += 1;
          this.player.score += 50;
          soundFx.playCoin(false);
          this.spawnParticleBurst(c.item.x, c.item.y, c.item.z, 10, 0xfbbf24, 3.8);
        } else {
          this.player.hearts = Math.min(this.player.maxHearts, this.player.hearts + 1);
          this.player.score += 25;
          soundFx.playCoin(true);
          this.spawnParticleBurst(c.item.x, c.item.y, c.item.z, 10, 0x10b981, 3.8);
          this.showToast('Energi Kelapa +1 Hati!');
        }
      }
    }

    // Gait distance tracking & footsteps
    const planarSpeed = Math.hypot(this.player.vx, this.player.vz);
    if (this.player.grounded && planarSpeed > 0.6) {
      const stepDelta = planarSpeed * dt;
      this.player.walkDistance += stepDelta;
      this.footstepAccum += stepDelta;
      if (this.footstepAccum > 1.75) {
        this.footstepAccum = 0;
        soundFx.playFootstep();
      }
    }

    // Interaction with nearby BMC monument
    const nearest = findNearestStation(this.player.x, this.player.z, this.unlockedIds, false);
    if (this.interactJustPressed) {
      this.interactJustPressed = false;
      if (nearest && nearest.distance <= 3.9) {
        this.activeStationId = nearest.station.id;
        this.setPhase('challenge');
        this.onOpenChallenge(nearest.station);
      }
    }

    this.updateParticles(dt);
  }

  private syncPlayerVisual(dt: number) {
    this.player.scaleX = THREE.MathUtils.damp(this.player.scaleX, 1, 14, dt);
    this.player.scaleY = THREE.MathUtils.damp(this.player.scaleY, 1, 14, dt);

    this.world.playerGroup.position.set(this.player.x, this.player.y, this.player.z);
    this.world.playerVisual.rotation.y = this.player.yaw;
    this.world.playerVisual.scale.set(this.player.scaleX, this.player.scaleY, this.player.scaleX);

    const speed = Math.hypot(this.player.vx, this.player.vz);
    const gait = this.player.walkDistance * 2.4;
    const swingAmp = this.player.grounded ? Math.min(0.68, speed * 0.085) : 0.35;

    this.world.playerLeftLeg.rotation.x = Math.sin(gait) * swingAmp;
    this.world.playerRightLeg.rotation.x = -Math.sin(gait) * swingAmp;
    this.world.playerLeftArm.rotation.x = -Math.sin(gait) * swingAmp * 0.85;
    this.world.playerRightArm.rotation.x = Math.sin(gait) * swingAmp * 0.85;
    this.world.playerVisual.position.y = this.player.grounded ? Math.abs(Math.sin(gait)) * 0.07 : 0;

    // Ground contact shadow
    const surf = sampleWalkableSurface(this.player.x, this.player.z, this.player.y, this.simTime);
    const heightAbove = Math.max(0, this.player.y - surf.y);
    this.world.playerShadow.position.y = -heightAbove + 0.03;
    const shadowScale = Math.max(0.45, 1 - heightAbove * 0.14);
    this.world.playerShadow.scale.setScalar(shadowScale);
    (this.world.playerShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.15, 0.55 - heightAbove * 0.08);
  }

  private updateCamera(dt: number) {
    if (this.phase === 'title') {
      // Live world camera flyover around the island & lighthouse
      const angle = this.simTime * 0.14;
      _camGoal.set(Math.sin(angle) * 34, 16 + Math.sin(this.simTime * 0.3) * 2.5, Math.cos(angle) * 34);
      _lookGoal.set(0, 4.2, -2);
    } else {
      // Third-person chase camera with exponential damping + terrain pull-in
      const camDist = 11.2;
      const horiz = Math.cos(this.cameraOrbitPitch) * camDist;
      const vert = Math.sin(this.cameraOrbitPitch) * camDist;

      _lookGoal.set(this.player.x, this.player.y + 1.45, this.player.z);
      _camGoal.set(
        this.player.x + Math.sin(this.cameraOrbitYaw) * horiz,
        this.player.y + 1.45 + vert,
        this.player.z + Math.cos(this.cameraOrbitYaw) * horiz
      );

      // Keep camera above terrain & pull in if occluded
      const groundUnderCam = groundHeightAt(_camGoal.x, _camGoal.z);
      if (_camGoal.y < groundUnderCam + 1.4) {
        _camGoal.y = groundUnderCam + 1.4;
      }

      _rayDir.copy(_camGoal).sub(_lookGoal);
      const maxDist = _rayDir.length();
      if (maxDist > 0.1) {
        _rayDir.divideScalar(maxDist);
        this.raycaster.set(_lookGoal, _rayDir);
        this.raycaster.far = maxDist;
        const hits = this.raycaster.intersectObjects(this.world.raycastTargets, false);
        if (hits.length > 0 && hits[0].distance < maxDist) {
          _camGoal.copy(_lookGoal).addScaledVector(_rayDir, Math.max(2.5, hits[0].distance - 0.5));
        }
      }
    }

    const alpha = 1 - Math.exp(-9.5 * dt);
    this.camPosCurrent.lerp(_camGoal, alpha);
    this.camLookCurrent.lerp(_lookGoal, alpha);

    this.camera.position.copy(this.camPosCurrent);
    if (this.player.trauma > 0.01) {
      const shake = this.player.trauma * this.player.trauma * 0.45;
      this.camera.position.x += (Math.random() * 2 - 1) * shake;
      this.camera.position.y += (Math.random() * 2 - 1) * shake;
    }
    this.camera.lookAt(this.camLookCurrent);
  }

  private emitHud(force = false) {
    const now = performance.now();
    if (!force && now - this.lastHudEmitMs < 110) return;
    this.lastHudEmitMs = now;

    const nearest = findNearestStation(this.player.x, this.player.z, this.unlockedIds, false);
    const nearestPending = findNearestStation(this.player.x, this.player.z, this.unlockedIds, true);
    const displayTarget = nearest && nearest.distance <= 4.5 ? nearest : nearestPending || nearest;

    let promptScreen = { x: 0, y: 0, visible: false };
    if (nearest && nearest.distance <= 3.9 && this.phase === 'playing') {
      const baseY = groundHeightAt(nearest.station.x, nearest.station.z);
      _vec3.set(nearest.station.x, baseY + 4.1, nearest.station.z);
      _vec3.project(this.camera);
      if (_vec3.z >= -1 && _vec3.z <= 1) {
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        promptScreen = {
          x: (_vec3.x * 0.5 + 0.5) * w,
          y: (-_vec3.y * 0.5 + 0.5) * h,
          visible: true,
        };
      }
    }

    this.onHudUpdate({
      phase: this.phase,
      hearts: this.player.hearts,
      maxHearts: this.player.maxHearts,
      score: Math.round(this.player.score),
      coinsCollected: this.player.coinsCollected,
      elapsedSeconds: Math.round(this.player.elapsedSeconds),
      unlockedIds: Array.from(this.unlockedIds),
      wrongAnswers: this.player.wrongAnswers,
      totalAttempts: this.player.totalAttempts,
      nearestStation: displayTarget ? displayTarget.station : null,
      nearestDistance: displayTarget ? Math.round(displayTarget.distance) : 0,
      canInteract: Boolean(nearest && nearest.distance <= 3.9),
      playerX: this.player.x,
      playerZ: this.player.z,
      playerYaw: this.player.yaw,
      promptScreen,
      toastMessage: this.toastMessage,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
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
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTimeMs) / 1000;
      this.lastTimeMs = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.stepSimulation(dt);
      this.syncPlayerVisual(dt);
      this.updateCamera(dt);
      this.renderer.render(this.scene, this.camera);
      this.emitHud(false);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.renderer.render(this.scene, this.camera);
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.world.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
