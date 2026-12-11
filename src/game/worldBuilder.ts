import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BMC_STATIONS, ROUTES } from './bmcData';
import { groundHeightAt, getDynamicPlatforms } from './terrain';
import { ProceduralTextureSet } from './textures';
import { CollectibleItem } from './gameLogic';

export interface MonumentVisual {
  stationId: string;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
  pedestalMat: THREE.MeshStandardMaterial;
  baseY: number;
}

export interface WorldObjects {
  oceanUniforms: { uTime: { value: number } };
  playerGroup: THREE.Group;
  playerVisual: THREE.Group;
  playerLeftArm: THREE.Group;
  playerRightArm: THREE.Group;
  playerLeftLeg: THREE.Group;
  playerRightLeg: THREE.Group;
  playerShadow: THREE.Mesh;
  playerFlashMaterials: THREE.MeshStandardMaterial[];
  lighthouseBeacon: THREE.Group;
  sailboat: THREE.Group;
  platformMeshes: Map<string, THREE.Group>;
  barrelMeshes: THREE.Group[];
  sweeperGroup: THREE.Group;
  ventRings: THREE.Mesh[];
  monuments: MonumentVisual[];
  collectibles: Array<{ item: CollectibleItem; mesh: THREE.Group }>;
  particleMesh: THREE.InstancedMesh;
  raycastTargets: THREE.Object3D[];
  dispose: () => void;
}

function buildExplorerCharacter(textures: ProceduralTextureSet): {
  group: THREE.Group;
  visual: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shadow: THREE.Mesh;
  flashMaterials: THREE.MeshStandardMaterial[];
} {
  const group = new THREE.Group();
  const visual = new THREE.Group();
  group.add(visual);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.65, metalness: 0.0 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55, metalness: 0.05 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.78, metalness: 0.05 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.4, metalness: 0.15 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.8, metalness: 0.0 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6, metalness: 0.1 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 });

  // Torso (primary silhouette)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.34), jacketMat);
  torso.position.y = 0.96;
  torso.castShadow = true;
  visual.add(torso);

  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.36), shirtMat);
  shirtFront.position.y = 0.95;
  visual.add(shirtFront);

  // Scarf accent
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 16), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 }));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.28;
  visual.add(scarf);

  // Backpack + rolled blueprint tube
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.22), packMat);
  backpack.position.set(0, 0.98, 0.24);
  backpack.castShadow = true;
  visual.add(backpack);

  const mapRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 10), shirtMat);
  mapRoll.rotation.z = Math.PI / 2;
  mapRoll.position.set(0, 1.26, 0.24);
  visual.add(mapRoll);

  // Head + Explorer Safari Hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat);
  head.position.y = 1.5;
  head.castShadow = true;
  visual.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.085, 1.52, -0.21);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.085, 1.52, -0.21);
  visual.add(leftEye, rightEye);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.04, 16), hatMat);
  hatBrim.position.y = 1.66;
  hatBrim.castShadow = true;
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.18, 14), hatMat);
  hatCrown.position.y = 1.76;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.04, 14), brassMat);
  hatBand.position.y = 1.69;
  visual.add(hatBrim, hatCrown, hatBand);

  // Articulated Arms
  const makeArm = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.36, 1.2, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.44, 8), jacketMat);
    sleeve.position.y = -0.2;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), skinMat);
    hand.position.y = -0.44;
    pivot.add(sleeve, hand);
    visual.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Articulated Legs + Boots
  const makeLeg = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.14, 0.64, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.46, 8), pantsMat);
    leg.position.y = -0.22;
    leg.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.26), bootMat);
    boot.position.set(0, -0.54, -0.04);
    boot.castShadow = true;
    pivot.add(leg, boot);
    visual.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Soft radial contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 20),
    new THREE.MeshBasicMaterial({
      map: textures.shadowDisc,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  return {
    group,
    visual,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    shadow,
    flashMaterials: [jacketMat, skinMat, hatMat],
  };
}

export function buildIslandWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): WorldObjects {
  const disposables: Array<{ dispose: () => void }> = [];
  const raycastTargets: THREE.Object3D[] = [];

  // 1. Atmospheric Sky & Golden-Hour Tropical Lighting
  const sky = new Sky();
  sky.scale.setScalar(1000);
  scene.add(sky);
  const skyUniforms = sky.material.uniforms;
  skyUniforms['turbidity'].value = 4.2;
  skyUniforms['rayleigh'].value = 1.6;
  skyUniforms['mieCoefficient'].value = 0.004;
  skyUniforms['mieDirectionalG'].value = 0.82;

  const sunVec = new THREE.Vector3();
  const phi = THREE.MathUtils.degToRad(90 - 22);
  const theta = THREE.MathUtils.degToRad(142);
  sunVec.setFromSphericalCoords(1, phi, theta);
  skyUniforms['sunPosition'].value.copy(sunVec);

  scene.fog = new THREE.FogExp2(0xb8dff5, 0.0036);

  const hemiLight = new THREE.HemisphereLight(0x8fd3ff, 0x6b4f32, 0.68);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe7bd, 1.75);
  sunLight.position.copy(sunVec).multiplyScalar(75);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 180;
  const d = 56;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.45);
  rimLight.position.set(-40, 22, -45);
  scene.add(rimLight);

  // 2. Sculpted Island Terrain Mesh with Vertex Biomes + Route Trail Coloring
  const terrainSize = 128;
  const segs = 128;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cSandWet = new THREE.Color(0xb3905c);
  const cSandDry = new THREE.Color(0xdcb87e);
  const cGrass = new THREE.Color(0x3f7d3a);
  const cLush = new THREE.Color(0x255c32);
  const cRock = new THREE.Color(0x57534e);
  const cTrailWest = new THREE.Color(0xb88b54);
  const cTrailNorth = new THREE.Color(0x8a7965);
  const cTrailEast = new THREE.Color(0x6c726b);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = groundHeightAt(vx, vz);
    posAttr.setY(i, vy);

    if (vy < 0.25) {
      tmpColor.copy(cSandWet);
    } else if (vy < 1.85) {
      const t = (vy - 0.25) / 1.6;
      tmpColor.copy(cSandWet).lerp(cSandDry, t);
    } else if (vy < 3.6) {
      const t = Math.min(1, (vy - 1.85) / 1.1);
      tmpColor.copy(cSandDry).lerp(cGrass, t);
    } else if (vy < 4.5) {
      const t = (vy - 3.6) / 0.9;
      tmpColor.copy(cGrass).lerp(cLush, t);
    } else {
      const t = Math.min(1, (vy - 4.5) / 1.2);
      tmpColor.copy(cLush).lerp(cRock, t);
    }

    // Subtle trail surface tinting for clear wayfinding
    if (Math.abs(vx) < 2.2 && vz > -10 && vz < 24 && vy > 1.8) {
      tmpColor.lerp(cTrailWest, 0.55);
    } else if (vx < -2 && vx > -35 && Math.abs(vz - 4) < 2.2 && vy > 1.8) {
      tmpColor.lerp(cTrailWest, 0.55);
    } else if (vx > 2 && vx < 17 && Math.abs(vz - 3) < 2.3 && vy > 1.8) {
      tmpColor.lerp(cTrailEast, 0.55);
    } else if (Math.abs(vx) < 2.2 && vz < -23 && vz > -35 && vy > 2.4) {
      tmpColor.lerp(cTrailNorth, 0.5);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
    bumpMap: textures.terrainBump,
    bumpScale: 0.08,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);
  raycastTargets.push(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // 3. Animated PBR Tropical Ocean with GLSL Vertex Waves (onBeforeCompile)
  const oceanUniforms = { uTime: { value: 0 } };
  const oceanGeo = new THREE.PlaneGeometry(520, 520, 96, 96);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b7da1,
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.9,
  });
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = oceanUniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\nvarying float vWaveH;\nvarying vec2 vWorldXZ;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 wp = modelMatrix * vec4(transformed, 1.0);
         float w1 = sin(wp.x * 0.18 + uTime * 1.35) * cos(wp.z * 0.15 + uTime * 1.05) * 0.16;
         float w2 = sin(wp.x * 0.42 - uTime * 2.1 + wp.z * 0.35) * 0.06;
         transformed.y += w1 + w2;
         vWaveH = w1 + w2;
         vWorldXZ = wp.xz;`
      );
    shader.fragmentShader =
      `varying float vWaveH;\nvarying vec2 vWorldXZ;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float distCenter = length(vWorldXZ / vec2(48.0, 52.0));
         float shallowMix = 1.0 - smoothstep(0.62, 1.25, distCenter);
         vec3 deepSea = vec3(0.03, 0.24, 0.42);
         vec3 lagoon = vec3(0.08, 0.56, 0.68);
         vec3 crest = vec3(0.68, 0.92, 0.96);
         diffuseColor.rgb = mix(deepSea, lagoon, shallowMix);
         diffuseColor.rgb = mix(diffuseColor.rgb, crest, smoothstep(0.09, 0.22, vWaveH) * 0.42);`
      );
  };
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = 0;
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);
  disposables.push(oceanGeo, oceanMat);

  // 4. Harbor Spawn Pier, Moored Sailboat & Tall Lighthouse Landmark (Mercusuar Peluang)
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.78,
    metalness: 0.05,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3d1,
    bumpMap: textures.stoneBump,
    bumpScale: 0.07,
    roughness: 0.85,
    metalness: 0.04,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82 });
  disposables.push(woodMat, stoneMat, darkWoodMat);

  // Wooden Harbor Dock behind spawn (z = 26..34)
  const dockGroup = new THREE.Group();
  const dockDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 8.5), woodMat);
  dockDeck.position.set(0, 1.9, 28.5);
  dockDeck.castShadow = true;
  dockDeck.receiveShadow = true;
  dockGroup.add(dockDeck);
  for (let px = -2.2; px <= 2.2; px += 4.4) {
    for (let pz = 25; pz <= 32; pz += 3.5) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.2, 8), darkWoodMat);
      post.position.set(px, 1.1, pz);
      post.castShadow = true;
      dockGroup.add(post);
    }
  }
  scene.add(dockGroup);

  // Moored Sailboat (Composite 6-part model)
  const sailboat = new THREE.Group();
  sailboat.position.set(-4.8, 0.15, 30.5);
  sailboat.rotation.y = 0.45;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.75, 4.6), darkWoodMat);
  hull.position.y = 0.25;
  hull.castShadow = true;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.6, 4), darkWoodMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.28, -3.0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.4, 8), woodMat);
  mast.position.set(0, 2.4, -0.2);
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75, side: THREE.DoubleSide });
  const sail = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.4, 3), sailMat);
  sail.position.set(0, 2.5, 0.35);
  sail.scale.set(0.12, 1, 1);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.7), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
  flag.position.set(0, 4.45, 0.15);
  sailboat.add(hull, bow, mast, sail, flag);
  scene.add(sailboat);

  // Tall Lighthouse Landmark at (0, 3.4, -4)
  const lighthouse = new THREE.Group();
  lighthouse.position.set(0, groundHeightAt(0, -4), -4);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 1.4, 12), stoneMat);
  lhBase.position.y = 0.7;
  lhBase.castShadow = true;
  lhBase.receiveShadow = true;
  const lhTier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 4.2, 14), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 }));
  lhTier1.position.y = 3.5;
  lhTier1.castShadow = true;
  const lhStripe = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.7, 2.8, 14), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.6 }));
  lhStripe.position.y = 7.0;
  lhStripe.castShadow = true;
  const lhGallery = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.65, 0.5, 14), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.6 }));
  lhGallery.position.y = 8.6;
  const lhLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.1, 1.5, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.4, roughness: 0.15, transparent: true, opacity: 0.85 })
  );
  lhLantern.position.y = 9.6;
  const lhRoof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.4, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.5 }));
  lhRoof.position.y = 11.05;
  lighthouse.add(lhBase, lhTier1, lhStripe, lhGallery, lhLantern, lhRoof);

  const lighthouseBeacon = new THREE.Group();
  lighthouseBeacon.position.y = 9.6;
  const beamGeo = new THREE.ConeGeometry(2.6, 26, 12, 1, true);
  beamGeo.translate(0, -13, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const b1 = new THREE.Mesh(beamGeo, beamMat);
  const b2 = new THREE.Mesh(beamGeo, beamMat);
  b2.rotation.y = Math.PI;
  lighthouseBeacon.add(b1, b2);
  lighthouse.add(lighthouseBeacon);
  scene.add(lighthouse);
  raycastTargets.push(lhBase, lhTier1, lhStripe);

  // 3-Way Route Signpost at (0, groundHeightAt(0, 11), 11)
  const signpost = new THREE.Group();
  signpost.position.set(2.4, groundHeightAt(2.4, 11), 11);
  const signPostPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.8, 8), darkWoodMat);
  signPostPole.position.y = 1.4;
  signPostPole.castShadow = true;
  signpost.add(signPostPole);
  const routeKeys = Object.keys(ROUTES) as Array<keyof typeof ROUTES>;
  routeKeys.forEach((rk, idx) => {
    const r = ROUTES[rk];
    const arm = new THREE.Group();
    arm.position.y = 2.45 - idx * 0.42;
    arm.rotation.y = r.signAngle;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 1.35), new THREE.MeshStandardMaterial({ color: r.colorNum, roughness: 0.5 }));
    board.position.z = -0.6;
    board.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.35, 4), new THREE.MeshStandardMaterial({ color: r.colorNum, roughness: 0.5 }));
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -1.42;
    arm.add(board, tip);
    signpost.add(arm);
  });
  scene.add(signpost);

  // 5. Instanced Tropical Palm Trees & Coastal Boulders
  const palmPositions: Array<[number, number, number]> = [
    [-7, 19, 1.05], [7, 18, 0.95], [-9, 9, 1.1], [9, 12, 1.0],
    [-28, 11, 1.15], [-38, 9, 1.0], [-36, -12, 1.2], [-24, -18, 0.92],
    [-11, -4, 1.05], [10, -6, 1.1], [-8, -30, 1.15], [9, -31, 1.0],
    [-19, -37, 1.2], [-7, -45, 0.95], [22, 14, 1.08], [38, 10, 1.12],
    [39, -14, 1.05], [24, -22, 0.95], [14, -20, 1.1], [-26, 20, 0.9],
    [22, 22, 1.02], [-4, -28, 0.88], [12, 19, 0.96], [-18, 22, 1.08],
  ];

  // Build Instanced Palm Trunks (curved 3-segment silhouette) & Multi-Frond Arched Palm Canopies
  const palmCount = palmPositions.length;
  const seg1 = new THREE.CylinderGeometry(0.28, 0.35, 1.6, 8);
  seg1.translate(0, 0.8, 0);
  const seg2 = new THREE.CylinderGeometry(0.22, 0.28, 1.6, 8);
  seg2.rotateZ(-0.08);
  seg2.translate(0.08, 2.35, 0);
  const seg3 = new THREE.CylinderGeometry(0.16, 0.22, 1.6, 8);
  seg3.rotateZ(-0.15);
  seg3.translate(0.26, 3.85, 0);
  const trunkGeo = mergeGeometries([seg1, seg2, seg3]);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.9 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palmCount);
  trunkInst.castShadow = !isSoftwareGl;

  // Build 7 arched drooping palm fronds merged into one crisp tropical crown geometry
  const frondParts: THREE.BufferGeometry[] = [];
  for (let f = 0; f < 7; f++) {
    const angle = (f / 7) * Math.PI * 2;
    const innerBlade = new THREE.BoxGeometry(0.42, 0.06, 1.45);
    innerBlade.rotateX(0.18);
    innerBlade.translate(0, 0.16, 0.72);
    const outerBlade = new THREE.ConeGeometry(0.26, 1.45, 4);
    outerBlade.scale(1.1, 1.0, 0.22);
    outerBlade.rotateX(Math.PI / 2 + 0.52);
    outerBlade.translate(0, -0.05, 1.92);
    const frond = mergeGeometries([innerBlade, outerBlade]);
    frond.rotateY(angle);
    frond.translate(0.38, 4.62, 0);
    frondParts.push(frond);
  }
  const frondGeo = mergeGeometries(frondParts);
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x2d8a44, roughness: 0.65, metalness: 0.04 });
  const frondInst = new THREE.InstancedMesh(frondGeo, frondMat, palmCount);
  frondInst.castShadow = !isSoftwareGl;

  const coconutClusterGeo = new THREE.DodecahedronGeometry(0.28, 0);
  coconutClusterGeo.translate(0.42, 4.35, 0);
  const coconutInst = new THREE.InstancedMesh(
    coconutClusterGeo,
    new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.8 }),
    palmCount
  );

  const dummy = new THREE.Object3D();
  const cTint = new THREE.Color();
  palmPositions.forEach(([px, pz, scale], idx) => {
    const py = groundHeightAt(px, pz) - 0.1;
    dummy.position.set(px, py, pz);
    dummy.rotation.set((idx % 3 - 1) * 0.06, idx * 1.1, (idx % 2 === 0 ? 1 : -1) * 0.07);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    frondInst.setMatrixAt(idx, dummy.matrix);
    coconutInst.setMatrixAt(idx, dummy.matrix);
    cTint.setHSL(0.32 + (idx % 5) * 0.015, 0.58, 0.35 + (idx % 3) * 0.04);
    frondInst.setColorAt(idx, cTint);
  });
  trunkInst.computeBoundingSphere();
  frondInst.computeBoundingSphere();
  coconutInst.computeBoundingSphere();
  scene.add(trunkInst, frondInst, coconutInst);

  // Instanced Coastal & Mountain Boulders
  const rockGeo = new THREE.DodecahedronGeometry(1.15, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x78716c,
    bumpMap: textures.stoneBump,
    bumpScale: 0.08,
    roughness: 0.9,
  });
  const rockCoords: Array<[number, number, number]> = [
    [-12, 18, 1.3], [11, 16, 1.1], [-25, -4, 1.5], [-38, -3, 1.7],
    [-35, -22, 1.4], [-20, -34, 1.6], [-6, -39, 1.3], [8, -24, 1.4],
    [20, -3, 1.5], [38, -4, 1.8], [36, -24, 1.6], [23, -24, 1.2],
    [-14, -18, 1.4], [14, -15, 1.5], [-30, 14, 1.2], [28, 12, 1.4],
    [-42, 3, 1.8], [41, 3, 1.7], [4, -42, 1.6], [-22, -45, 1.5],
    [18, 19, 1.2], [-22, 18, 1.3],
  ];
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCoords.length);
  rockInst.castShadow = !isSoftwareGl;
  rockInst.receiveShadow = true;
  rockCoords.forEach(([rx, rz, rs], idx) => {
    const ry = groundHeightAt(rx, rz) + 0.15;
    dummy.position.set(rx, ry, rz);
    dummy.rotation.set(idx * 0.5, idx * 1.2, idx * 0.3);
    dummy.scale.set(rs * 1.15, rs * 0.78, rs);
    dummy.updateMatrix();
    rockInst.setMatrixAt(idx, dummy.matrix);
    cTint.setHSL(0.08, 0.06, 0.42 + (idx % 4) * 0.05);
    rockInst.setColorAt(idx, cTint);
  });
  rockInst.computeBoundingSphere();
  scene.add(rockInst);

  // 6. Dynamic Platforms (West Rafts, North Suspension Bridge, East Terraces & Stone Lift)
  const platformMeshes = new Map<string, THREE.Group>();
  const initialPlatforms = getDynamicPlatforms(0);

  // Canyon Suspension Bridge Side Towers & Catenary Ropes
  for (const bz of [-12.2, -24.2]) {
    for (const bx of [-2.4, 2.4]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 3.0, 8), darkWoodMat);
      tower.position.set(bx, 4.1, bz);
      tower.castShadow = true;
      scene.add(tower);
    }
  }
  for (const bx of [-2.35, 2.35]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, 5.4, -12.2),
      new THREE.Vector3(bx, 4.35, -18.2),
      new THREE.Vector3(bx, 5.4, -24.2),
    ]);
    const rope = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.05, 6, false),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 })
    );
    scene.add(rope);
  }

  initialPlatforms.forEach((p) => {
    const g = new THREE.Group();
    g.position.set(p.x, p.y, p.z);
    if (p.kind === 'raft') {
      // Composite lashed log raft
      for (let l = -1.4; l <= 1.4; l += 0.7) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.9, 8), woodMat);
        log.rotation.x = Math.PI / 2;
        log.position.set(l, -0.18, 0);
        log.castShadow = true;
        log.receiveShadow = true;
        g.add(log);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 3.8), woodMat);
      deck.position.y = -0.02;
      deck.receiveShadow = true;
      g.add(deck);
      const lantern = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.4, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.65 })
      );
      lantern.position.set(1.5, 0.3, 1.5);
      g.add(lantern);
    } else if (p.kind === 'bridge_plank') {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.22, 1.65), woodMat);
      plank.position.y = -0.11;
      plank.castShadow = true;
      plank.receiveShadow = true;
      g.add(plank);
    } else if (p.kind === 'step_stone') {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.8, 4.6), stoneMat);
      slab.position.y = -0.4;
      slab.castShadow = true;
      slab.receiveShadow = true;
      g.add(slab);
    } else if (p.kind === 'lift') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.65, 4.7), stoneMat);
      base.position.y = -0.32;
      base.castShadow = true;
      base.receiveShadow = true;
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(4.85, 0.16, 4.85),
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.65 })
      );
      trim.position.y = -0.08;
      g.add(base, trim);
    }
    scene.add(g);
    platformMeshes.set(p.id, g);
  });

  // 7. Obstacles & Hazards (Rolling Barrels, Palm Hurdle, Bamboo Windmill Sweeper, Steam Vents)
  const barrelMeshes: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) {
    const bg = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 1.15, 12),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 })
    );
    body.rotation.x = Math.PI / 2;
    const hoopMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.75 });
    const hoop1 = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.05, 6, 14), hoopMat);
    hoop1.position.z = 0.35;
    const hoop2 = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.05, 6, 14), hoopMat);
    hoop2.position.z = -0.35;
    bg.add(body, hoop1, hoop2);
    bg.castShadow = true;
    scene.add(bg);
    barrelMeshes.push(bg);
  }

  // West Palm Hurdle
  const hurdle = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 4.6, 10), trunkMat);
  hurdle.rotation.z = Math.PI / 2;
  hurdle.position.set(-31.5, 3.7, -10.5);
  hurdle.castShadow = true;
  scene.add(hurdle);

  // North Rotating Bamboo Windmill Sweeper at (0, 3.25, -26)
  const sweeperGroup = new THREE.Group();
  sweeperGroup.position.set(0, 3.25, -26);
  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.4, 10), stoneMat);
  swHub.position.y = 0.5;
  const swArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 7.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 })
  );
  swArm.rotation.z = Math.PI / 2;
  swArm.position.y = 0.62;
  const swTipMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.5 });
  const swTipA = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 10), swTipMat);
  swTipA.position.set(3.4, 0.62, 0);
  const swTipB = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 10), swTipMat);
  swTipB.position.set(-3.4, 0.62, 0);
  sweeperGroup.add(swHub, swArm, swTipA, swTipB);
  scene.add(sweeperGroup);

  // East Steam Vent Telegraph Rings
  const ventRings: THREE.Mesh[] = [];
  const ventCoords: Array<[number, number, number]> = [
    [22.8, 3.38, 2],
    [26.6, 3.88, 2],
  ];
  ventCoords.forEach(([vx, vy, vz]) => {
    const crater = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.18, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.9 })
    );
    crater.rotation.x = Math.PI / 2;
    crater.position.set(vx, vy, vz);
    scene.add(crater);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.25,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(vx, vy + 0.04, vz);
    scene.add(ring);
    ventRings.push(ring);
  });

  // 8. All 9 BMC Stone Monuments (Composite 6-Part Obelisks)
  const monuments: MonumentVisual[] = [];
  BMC_STATIONS.forEach((st) => {
    const baseY = groundHeightAt(st.x, st.z);
    const mGroup = new THREE.Group();
    mGroup.position.set(st.x, baseY, st.z);

    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x78716c,
      bumpMap: textures.stoneBump,
      bumpScale: 0.06,
      roughness: 0.82,
      metalness: 0.06,
    });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.75, 0.45, 8), pedMat);
    plinth.position.y = 0.22;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.92, 1.65, 6), pedMat);
    pillar.position.y = 1.25;
    pillar.castShadow = true;

    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: st.accentNum,
      emissive: st.accentNum,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.25,
      clearcoat: 1.0,
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), crystalMat);
    crystal.position.y = 2.95;
    crystal.castShadow = true;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.06, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 })
    );
    ring.position.y = 2.95;

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.85, 26, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: st.accentNum,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    beam.position.y = 15;
    beam.visible = false;

    mGroup.add(plinth, pillar, crystal, ring, beam);
    scene.add(mGroup);
    raycastTargets.push(plinth, pillar);

    monuments.push({
      stationId: st.id,
      crystal,
      ring,
      beam,
      pedestalMat: pedMat,
      baseY,
    });
  });

  // 9. Collectible Golden Idea Coins & Coconut Energy Pickups
  const collectibleSpecs: Array<{ kind: 'idea_coin' | 'coconut_energy'; x: number; z: number }> = [
    { kind: 'idea_coin', x: 0, z: 14 },
    { kind: 'idea_coin', x: -6, z: 4 },
    { kind: 'idea_coin', x: -12, z: 8 },
    { kind: 'coconut_energy', x: -27, z: 4 },
    { kind: 'idea_coin', x: -32, z: -4 },
    { kind: 'idea_coin', x: 0, z: -7 },
    { kind: 'coconut_energy', x: 0, z: -26 },
    { kind: 'idea_coin', x: -7, z: -38 },
    { kind: 'idea_coin', x: 8, z: 3 },
    { kind: 'coconut_energy', x: 19, z: 2 },
    { kind: 'idea_coin', x: 26.6, z: 2 },
    { kind: 'idea_coin', x: 32, z: -12 },
  ];

  const coinGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.1, 14);
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.88,
  });
  const cocoGeo = new THREE.DodecahedronGeometry(0.36, 1);
  const cocoMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });

  const collectibles = collectibleSpecs.map((spec, idx) => {
    const y = Math.max(groundHeightAt(spec.x, spec.z), 2.5) + 0.95;
    const g = new THREE.Group();
    g.position.set(spec.x, y, spec.z);
    const mesh = new THREE.Mesh(spec.kind === 'idea_coin' ? coinGeo : cocoGeo, spec.kind === 'idea_coin' ? coinMat : cocoMat);
    mesh.castShadow = !isSoftwareGl;
    g.add(mesh);
    scene.add(g);
    return {
      item: { id: `col-${idx}`, kind: spec.kind, x: spec.x, y, z: spec.z, collected: false },
      mesh: g,
    };
  });

  // 10. Zero-GC Pooled Particle Ring Buffer (InstancedMesh)
  const particleGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, 160);
  particleMesh.frustumCulled = false;
  for (let i = 0; i < 160; i++) {
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    particleMesh.setMatrixAt(i, dummy.matrix);
    particleMesh.setColorAt(i, cTint.setHex(0xffffff));
  }
  scene.add(particleMesh);

  // 11. Explorer Character
  const explorer = buildExplorerCharacter(textures);
  scene.add(explorer.group);

  return {
    oceanUniforms,
    playerGroup: explorer.group,
    playerVisual: explorer.visual,
    playerLeftArm: explorer.leftArm,
    playerRightArm: explorer.rightArm,
    playerLeftLeg: explorer.leftLeg,
    playerRightLeg: explorer.rightLeg,
    playerShadow: explorer.shadow,
    playerFlashMaterials: explorer.flashMaterials,
    lighthouseBeacon,
    sailboat,
    platformMeshes,
    barrelMeshes,
    sweeperGroup,
    ventRings,
    monuments,
    collectibles,
    particleMesh,
    raycastTargets,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
