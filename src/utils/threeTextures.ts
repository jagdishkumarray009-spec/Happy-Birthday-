import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates subtle buttercream frosting horizontal combed bands (bump map).
 */
export function createFrostingBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const wave = Math.sin((y / 256) * Math.PI * 18) * 18;
    const ripple = Math.sin((y / 256) * Math.PI * 6) * 10;
    const val = Math.round(128 + wave + ripple);
    ctx.fillStyle = `rgb(${val},${val},${val})`;
    ctx.fillRect(0, y, 256, 1);
  }
  // Fine sugar sparkle micro-relief
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 108 + Math.random() * 44;
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  return finalizeDataTexture(canvas, 2, 1);
}

/**
 * Generates lush layered cake cross-section (pink velvet & vanilla sponge with cream bands).
 */
export function createCakeSliceInteriorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bands = [
    { h: 0.08, color: '#fff7f9' }, // top frosting
    { h: 0.24, color: '#f3a6c0' }, // blush strawberry sponge
    { h: 0.09, color: '#fff2e6' }, // vanilla buttercream
    { h: 0.24, color: '#f7d9b5' }, // golden vanilla sponge
    { h: 0.09, color: '#f9bed0' }, // raspberry cream filling
    { h: 0.26, color: '#ee95b4' }, // bottom velvet sponge
  ];

  let y = 0;
  for (const band of bands) {
    const px = Math.round(band.h * 256);
    ctx.fillStyle = band.color;
    ctx.fillRect(0, y, 256, px + 2);
    // Add sponge crumb texture for non-cream bands
    if (band.h > 0.15) {
      for (let i = 0; i < 550; i++) {
        const cx = Math.random() * 256;
        const cy = y + Math.random() * px;
        const dark = Math.random() > 0.45;
        ctx.fillStyle = dark ? 'rgba(130, 48, 72, 0.18)' : 'rgba(255, 245, 238, 0.26)';
        ctx.beginPath();
        ctx.arc(cx, cy, 0.8 + Math.random() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    y += px;
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

/**
 * Generates luxury white & rose-gold veined marble for the cake pedestal stand.
 */
export function createMarbleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const base = ctx.createLinearGradient(0, 0, 512, 512);
  base.addColorStop(0, '#fdf6f8');
  base.addColorStop(0.5, '#f4e8ed');
  base.addColorStop(1, '#fcf2f5');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle rose-gold / mauve mineral veins
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.moveTo(x, y);
    const isGold = i % 3 === 0;
    ctx.strokeStyle = isGold
      ? `rgba(218, 175, 118, ${0.18 + Math.random() * 0.2})`
      : `rgba(176, 134, 152, ${0.12 + Math.random() * 0.16})`;
    ctx.lineWidth = 0.8 + Math.random() * 2.8;
    for (let s = 0; s < 14; s++) {
      x += 22 + Math.random() * 28;
      y += (Math.random() - 0.5) * 44;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

/**
 * Generates luxury blush-pink wrapping paper with delicate golden botanical diamonds & foil dots.
 */
export function createGiftWrapTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, '#eb6ca3');
  bg.addColorStop(0.5, '#d94d8c');
  bg.addColorStop(1, '#c53b7e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Delicate diagonal gold lattice
  ctx.strokeStyle = 'rgba(248, 214, 138, 0.34)';
  ctx.lineWidth = 2;
  const step = 64;
  for (let i = -512; i <= 1024; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + 512, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
  }

  // Gold foil stars at intersections
  for (let x = 0; x <= 512; x += step) {
    for (let y = 0; y <= 512; y += step) {
      ctx.fillStyle = 'rgba(255, 232, 168, 0.72)';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();

      // Small inner diamond accent
      ctx.save();
      ctx.translate(x + step / 2, y + step / 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = 'rgba(255, 218, 132, 0.48)';
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.restore();
    }
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

/**
 * Generates striped rose-gold / pearl birthday candle texture.
 */
export function createCandleStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fff5f8';
  ctx.fillRect(0, 0, 128, 256);

  ctx.strokeStyle = '#f2c36b';
  ctx.lineWidth = 14;
  for (let y = -128; y < 384; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + 64);
    ctx.stroke();
  }

  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 7;
  for (let y = -106; y < 384; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + 64);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

/**
 * Generates strawberry skin texture with golden achenes (seeds).
 */
export function createStrawberryTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#c81e3d');
  grad.addColorStop(0.55, '#e11d48');
  grad.addColorStop(1, '#f43f5e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  for (let row = 0; row < 10; row++) {
    const y = 10 + row * 12;
    const offset = row % 2 === 0 ? 0 : 8;
    for (let col = 0; col < 8; col++) {
      const x = (col * 16 + offset) % 128;
      ctx.fillStyle = 'rgba(255, 224, 130, 0.78)';
      ctx.beginPath();
      ctx.ellipse(x, y, 1.4, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

export function drawNameTopperCanvas(canvas: HTMLCanvasElement, label: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Elegant translucent plum-gold arched plaque so gold lettering pops against candles & backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 512, 160);
  bgGrad.addColorStop(0, 'rgba(64, 18, 68, 0.88)');
  bgGrad.addColorStop(0.5, 'rgba(92, 24, 86, 0.92)');
  bgGrad.addColorStop(1, 'rgba(64, 18, 68, 0.88)');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.roundRect(22, 16, 468, 128, 64);
  ctx.fill();

  ctx.strokeStyle = '#f8d78b';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(22, 16, 468, 128, 64);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 240, 198, 0.5)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(32, 26, 448, 108, 54);
  ctx.stroke();

  // Solid luminous gold lettering
  ctx.font = 'bold 72px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe59c';
  ctx.fillText(label, 256, 82);
}

/**
 * Generates a delicate golden plaque texture for the cake topper ("ARCHNA").
 */
export function createNameTopperTexture(
  label: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  drawNameTopperCanvas(canvas, label);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}
