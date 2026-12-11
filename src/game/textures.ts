import * as THREE from 'three';

export interface ProceduralTextureSet {
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Weathered timber planks albedo & bump
  const [woodC, wCtx] = makeCanvas(256);
  wCtx.fillStyle = '#8b5e3c';
  wCtx.fillRect(0, 0, 256, 256);
  const plankCount = 4;
  const plankH = 256 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const shade = 128 + ((p * 23) % 28) - 14;
    wCtx.fillStyle = `rgb(${shade + 12}, ${Math.round(shade * 0.68)}, ${Math.round(shade * 0.44)})`;
    wCtx.fillRect(0, y0 + 2, 256, plankH - 3);
    // Grain streaks
    for (let g = 0; g < 18; g++) {
      const gy = y0 + 4 + ((g * 7) % (plankH - 8));
      wCtx.fillStyle = g % 2 === 0 ? 'rgba(45, 25, 10, 0.14)' : 'rgba(220, 185, 140, 0.08)';
      wCtx.fillRect(0, gy, 256, 1.5);
    }
    // Seam line
    wCtx.fillStyle = '#3d2514';
    wCtx.fillRect(0, y0, 256, 2);
    // Iron nails
    wCtx.fillStyle = '#334155';
    wCtx.fillRect(14, y0 + 10, 4, 4);
    wCtx.fillRect(14, y0 + plankH - 14, 4, 4);
    wCtx.fillRect(238, y0 + 10, 4, 4);
    wCtx.fillRect(238, y0 + plankH - 14, 4, 4);
  }
  const woodAlbedo = new THREE.CanvasTexture(woodC);
  woodAlbedo.colorSpace = THREE.SRGBColorSpace;
  woodAlbedo.wrapS = woodAlbedo.wrapT = THREE.RepeatWrapping;
  woodAlbedo.anisotropy = maxAnisotropy;

  const [woodBC, wbCtx] = makeCanvas(256);
  wbCtx.fillStyle = '#888';
  wbCtx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    wbCtx.fillStyle = '#222';
    wbCtx.fillRect(0, y0, 256, 3);
    for (let g = 0; g < 14; g++) {
      wbCtx.fillStyle = g % 2 === 0 ? '#777' : '#9c9c9c';
      wbCtx.fillRect(0, y0 + 4 + g * 4, 256, 1.5);
    }
  }
  const woodBump = new THREE.CanvasTexture(woodBC);
  woodBump.wrapS = woodBump.wrapT = THREE.RepeatWrapping;
  woodBump.anisotropy = maxAnisotropy;

  // 2. Volcanic basalt & carved stone bump
  const [stoneC, sCtx] = makeCanvas(256);
  sCtx.fillStyle = '#808080';
  sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    const r = 1 + (i % 5);
    const v = 90 + ((i * 37) % 85);
    sCtx.fillStyle = `rgb(${v},${v},${v})`;
    sCtx.fillRect(x, y, r, r);
  }
  // Subtle masonry joints
  sCtx.strokeStyle = '#383838';
  sCtx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    sCtx.beginPath();
    sCtx.moveTo(0, y);
    sCtx.lineTo(256, y);
    sCtx.stroke();
    const offset = row % 2 === 0 ? 0 : 64;
    for (let col = 0; col < 2; col++) {
      const x = (col * 128 + offset) % 256;
      sCtx.beginPath();
      sCtx.moveTo(x, y);
      sCtx.lineTo(x, y + 64);
      sCtx.stroke();
    }
  }
  const stoneBump = new THREE.CanvasTexture(stoneC);
  stoneBump.wrapS = stoneBump.wrapT = THREE.RepeatWrapping;
  stoneBump.anisotropy = maxAnisotropy;

  // 3. Organic terrain micro-relief bump (sand ripples + grass tuft texture)
  const [terrC, tCtx] = makeCanvas(256);
  tCtx.fillStyle = '#808080';
  tCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const x = (i * 97) % 256;
    const y = (i * 53) % 256;
    const v = 104 + ((i * 29) % 52);
    tCtx.fillStyle = `rgb(${v},${v},${v})`;
    tCtx.fillRect(x, y, 3, 2);
  }
  const terrainBump = new THREE.CanvasTexture(terrC);
  terrainBump.wrapS = terrainBump.wrapT = THREE.RepeatWrapping;
  terrainBump.repeat.set(22, 22);
  terrainBump.anisotropy = maxAnisotropy;

  // 4. Soft radial contact shadow disc
  const [shadC, shCtx] = makeCanvas(128);
  const grad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 18, 28, 0.72)');
  grad.addColorStop(0.55, 'rgba(10, 18, 28, 0.34)');
  grad.addColorStop(1, 'rgba(10, 18, 28, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const shadowDisc = new THREE.CanvasTexture(shadC);

  return {
    woodAlbedo,
    woodBump,
    stoneBump,
    terrainBump,
    shadowDisc,
    dispose: () => {
      woodAlbedo.dispose();
      woodBump.dispose();
      stoneBump.dispose();
      terrainBump.dispose();
      shadowDisc.dispose();
    },
  };
}
