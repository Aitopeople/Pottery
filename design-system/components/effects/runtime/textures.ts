/**
 * Render targets (RGBA16F with `EXT_color_buffer_float`, else RGBA8), ping-pong pairs for history, mipmaps
 * when a pass asks, and a 128² noise texture made procedurally on first use. Nothing is fetched.
 */

import type { MipFilter } from "./peers";

export type TargetFormat = "rgba16f" | "rgba8";

export interface Target {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
  format: TargetFormat;
  mipmaps: MipFilter | false;
}

/** Turns on float render targets; false when the device cannot render to RGBA16F. */
export function enableFloatTargets(gl: WebGL2RenderingContext): boolean {
  return gl.getExtension("EXT_color_buffer_float") !== null;
}

/** `mipmaps`: "linear" blends two levels on a read (LINEAR_MIPMAP_LINEAR), "nearest" reads one (LINEAR_MIPMAP_NEAREST). */
export function createTarget(gl: WebGL2RenderingContext, width: number, height: number, format: TargetFormat, mipmaps: MipFilter | false): Target {
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  if (format === "rgba16f") gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps === "linear" ? gl.LINEAR_MIPMAP_LINEAR : mipmaps === "nearest" ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
  const framebuffer = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  // Start transparent: a history pass reads its first "previous frame" before anything was drawn.
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { texture, framebuffer, width, height, format, mipmaps };
}

export function deleteTarget(gl: WebGL2RenderingContext, t: Target): void {
  gl.deleteFramebuffer(t.framebuffer);
  gl.deleteTexture(t.texture);
}

/** After drawing into a target that asks for mipmaps. */
export function updateMipmaps(gl: WebGL2RenderingContext, t: Target): void {
  if (!t.mipmaps) return;
  gl.bindTexture(gl.TEXTURE_2D, t.texture);
  gl.generateMipmap(gl.TEXTURE_2D);
}

/** Two targets that swap each frame: draw into `write`, read last frame from `read`. */
export class PingPong {
  read: Target;
  write: Target;

  constructor(read: Target, write: Target) {
    this.read = read;
    this.write = write;
  }

  swap(): void {
    [this.read, this.write] = [this.write, this.read];
  }
}

export const NOISE_SIZE = 128;

/** PCG-style integer hash, the same family as the `noise.hash` chunk. */
function pcg(v: number): number {
  let state = (Math.imul(v >>> 0, 747796405) + 2891336453) >>> 0;
  const word = Math.imul((state >>> ((state >>> 28) + 4)) ^ state, 277803737) >>> 0;
  state = ((word >>> 22) ^ word) >>> 0;
  return state;
}

/** 128² RGBA8 of independent hashed channels, deterministic (same pixels every run). */
export function noisePixels(size = NOISE_SIZE): Uint8Array {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size * 4; i++) data[i] = pcg(i) & 255;
  return data;
}

export function createNoiseTexture(gl: WebGL2RenderingContext): WebGLTexture {
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NOISE_SIZE, NOISE_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noisePixels());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  return texture;
}
