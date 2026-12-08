"use client";

import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

function random(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return [c, c.getContext("2d")!];
}

function tile(c: HTMLCanvasElement, color: boolean): Texture {
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = SRGBColorSpace;
  return t;
}

function plasterCanvas(): HTMLCanvasElement {
  const size = 512;
  const [c, g] = canvas(size);
  const r = random(7);
  g.fillStyle = "#eae4da";
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    const x = r() * size;
    const y = r() * size;
    const radius = 4 + r() * 28;
    const light = r() > 0.5;
    g.fillStyle = light ? `rgba(255,252,246,${0.035 * r()})` : `rgba(150,138,120,${0.035 * r()})`;
    for (const dx of [-size, 0, size])
      for (const dy of [-size, 0, size]) {
        g.beginPath();
        g.ellipse(x + dx, y + dy, radius, radius * (0.4 + r() * 0.6), r() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(90,80,70,${0.05 * r()})`;
    g.fillRect(r() * size, r() * size, 1, 1);
  }
  return c;
}

function woodCanvas(): HTMLCanvasElement {
  const size = 1024;
  const [c, g] = canvas(size);
  const r = random(11);
  const planks = 10;
  const h = size / planks;
  for (let row = 0; row < planks; row++) {
    let x = -r() * size * 0.6;
    while (x < size) {
      const length = size * (0.45 + r() * 0.45);
      const tone = 0.85 + r() * 0.3;
      const base = [Math.round(118 * tone), Math.round(80 * tone), Math.round(50 * tone)];
      g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
      g.fillRect(x, row * h, length, h);
      for (let line = 0; line < 26; line++) {
        const y0 = row * h + r() * h;
        const amp = 1 + r() * 3;
        const freq = 0.004 + r() * 0.01;
        g.strokeStyle = `rgba(${r() > 0.5 ? "60,36,18" : "190,150,105"},${0.08 + r() * 0.14})`;
        g.lineWidth = 0.6 + r() * 1.6;
        g.beginPath();
        for (let px = 0; px <= length; px += 8) {
          const y = y0 + Math.sin((x + px) * freq + line) * amp;
          if (px === 0) g.moveTo(x + px, y);
          else g.lineTo(x + px, y);
        }
        g.stroke();
      }
      g.fillStyle = "rgba(35,20,10,0.55)";
      g.fillRect(x, row * h, 2, h);
      x += length;
    }
    g.fillStyle = "rgba(35,20,10,0.6)";
    g.fillRect(0, row * h, size, 2);
  }
  return c;
}

function washCanvas(): HTMLCanvasElement {
  const size = 256;
  const [c, g] = canvas(size);
  const gradient = g.createRadialGradient(size / 2, size * 0.12, 0, size / 2, size * 0.4, size * 0.48);
  gradient.addColorStop(0, "rgba(255,226,176,0.85)");
  gradient.addColorStop(0.55, "rgba(255,214,158,0.25)");
  gradient.addColorStop(1, "rgba(255,214,158,0)");
  g.fillStyle = gradient;
  g.fillRect(0, 0, size, size);
  const mask = g.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size / 2);
  mask.addColorStop(0, "rgba(0,0,0,1)");
  mask.addColorStop(1, "rgba(0,0,0,0)");
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = mask;
  g.fillRect(0, 0, size, size);
  return c;
}

function shadeCanvas(): HTMLCanvasElement {
  const [c, g] = canvas(64);
  const gradient = g.createLinearGradient(0, 64, 0, 0);
  gradient.addColorStop(0, "rgba(0,0,0,0.45)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export type GalleryTextures = { plaster: Texture; wood: Texture; wash: Texture; shade: Texture };

let cached: GalleryTextures | null = null;

export function galleryTextures(): GalleryTextures {
  if (cached) return cached;
  const wash = new CanvasTexture(washCanvas());
  wash.colorSpace = SRGBColorSpace;
  cached = {
    plaster: tile(plasterCanvas(), true),
    wood: tile(woodCanvas(), true),
    wash,
    shade: new CanvasTexture(shadeCanvas()),
  };
  return cached;
}

const MAX_PAINTING_PX = 1024;

export function paintingTexture(image: HTMLImageElement, aspect: number): Texture {
  const iw = image.naturalWidth;
  const ih = image.naturalHeight;
  const crop = iw / ih > aspect ? { w: ih * aspect, h: ih } : { w: iw, h: iw / aspect };
  const scale = Math.min(1, MAX_PAINTING_PX / Math.max(crop.w, crop.h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(crop.w * scale));
  c.height = Math.max(1, Math.round(crop.h * scale));
  c.getContext("2d")!.drawImage(image, (iw - crop.w) / 2, (ih - crop.h) / 2, crop.w, crop.h, 0, 0, c.width, c.height);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
