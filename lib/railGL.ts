/**
 * Drawing paper sheets with WebGL.
 *
 * Each sheet is a mesh (lib/paper3d.ts) laid on the canvas with its true
 * perspective weight, so the GPU maps the project picture onto the bent paper
 * without the warp a 2D canvas gives (a 2D canvas can only map a picture
 * affinely, which is what made the old sheets look crude). The front shows
 * the picture; the back, when the sheet turns past edge-on, is plain paper.
 * A little shading darkens the paper where it turns away from the viewer, so
 * the curl reads as a curl.
 *
 * Without WebGL the sheets are drawn on a 2D canvas, triangle by triangle:
 * coarser, but the page still works.
 */
import { COLS, ROWS, type Mesh } from "./paper3d";

const VS = `
attribute vec4 a_pos;
attribute vec2 a_uv;
attribute float a_face;
varying vec2 v_uv;
varying float v_face;
void main() {
  v_uv = a_uv;
  v_face = a_face;
  gl_Position = a_pos;
}`;

const FS = `
precision mediump float;
uniform sampler2D u_tex;
uniform float u_shade;
uniform vec3 u_back;
varying vec2 v_uv;
varying float v_face;
void main() {
  float light = 1.0 - u_shade * (1.0 - v_face);
  vec3 c = gl_FrontFacing ? texture2D(u_tex, v_uv).rgb : u_back;
  gl_FragColor = vec4(c * light, 1.0);
}`;

export type Painter = {
  /** Start a frame: clear, and say how board pixels map to canvas pixels. */
  begin: (scale: number, offX: number, offY: number) => void;
  /** Draw one sheet with picture i. */
  sheet: (m: Mesh, picture: number, shade: number) => void;
  /**
   * Hand picture i to the GPU before it is needed, decoded off the main
   * thread. Left to its first `sheet`, the browser decodes and uploads it
   * inside that frame, and the frame is late. Resolves when it is there, or
   * when it cannot be (then `sheet` still does it).
   */
  warm: (picture: number) => Promise<void>;
  dispose: () => void;
};

/** Triangle indices of the mesh grid, two per cell. */
function gridIndices(): Uint16Array {
  const out: number[] = [];
  const row = COLS + 1;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const a = r * row + c, b = a + 1, d = a + row, e = d + 1;
      out.push(a, b, d, b, e, d);
    }
  return Uint16Array.from(out);
}

export function makePainter(canvas: HTMLCanvasElement, pictures: HTMLImageElement[], back: [number, number, number]): Painter {
  const gl = (canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true }) ??
    canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
  if (!gl) return flatPainter(canvas, pictures, back);

  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return flatPainter(canvas, pictures, back);
  gl.useProgram(prog);

  const aPos = gl.getAttribLocation(prog, "a_pos");
  const aUv = gl.getAttribLocation(prog, "a_uv");
  const aFace = gl.getAttribLocation(prog, "a_face");
  const uShade = gl.getUniformLocation(prog, "u_shade");
  const uBack = gl.getUniformLocation(prog, "u_back");
  gl.uniform3f(uBack, back[0], back[1], back[2]);

  const n = (COLS + 1) * (ROWS + 1);
  const data = new Float32Array(n * 7); // x y 0 w | u v | face, interleaved
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  const idx = gridIndices();
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const stride = 7 * 4;
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 4, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, stride, 16);
  gl.enableVertexAttribArray(aFace);
  gl.vertexAttribPointer(aFace, 1, gl.FLOAT, false, stride, 24);

  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  // The mesh runs left to right, top to bottom on screen; with the canvas's y
  // pointing down that winding is clockwise for the side that faces us.
  gl.frontFace(gl.CW);

  // Pictures upload as they decode; until then that sheet is not drawn.
  const tex: (WebGLTexture | null)[] = pictures.map(() => null);
  let gone = false;
  const upload = (i: number, decoded?: ImageBitmap) => {
    const img = pictures[i];
    if (tex[i] || !img.complete || !img.naturalWidth) return;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, decoded ?? img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    tex[i] = t;
  };

  let sc = 1, ox = 0, oy = 0;
  return {
    begin(scale, offX, offY) {
      sc = scale; ox = offX; oy = offY;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    sheet(m, picture, shade) {
      upload(picture);
      const t = tex[picture];
      if (!t) return;
      const W = canvas.width, H = canvas.height;
      for (let i = 0; i < n; i++) {
        const cx = (ox + m.px[i] * sc) / W * 2 - 1;
        const cy = 1 - (oy + m.py[i] * sc) / H * 2;
        const w = m.w[i];
        const o = i * 7;
        data[o] = cx * w; data[o + 1] = cy * w; data[o + 2] = 0; data[o + 3] = w;
        data[o + 4] = m.u[i]; data[o + 5] = m.v[i];
        data[o + 6] = m.face[i];
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1f(uShade, shade);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    },
    async warm(picture) {
      const img = pictures[picture];
      if (gone || tex[picture] || !img.complete || !img.naturalWidth || typeof createImageBitmap !== "function") return;
      try {
        // The same alpha the upload asks for: for a bitmap it is settled here.
        const decoded = await createImageBitmap(img, { premultiplyAlpha: "premultiply" });
        if (!gone) upload(picture, decoded);
        decoded.close();
      } catch { /* `sheet` uploads it */ }
    },
    dispose() {
      gone = true;
      tex.forEach((t) => t && gl.deleteTexture(t));
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteProgram(prog);
    },
  };
}

/** The same on a 2D canvas: each triangle of the mesh drawn with its own affine map. */
function flatPainter(canvas: HTMLCanvasElement, pictures: HTMLImageElement[], back: [number, number, number]): Painter {
  const ctx = canvas.getContext("2d");
  const idx = gridIndices();
  let sc = 1, ox = 0, oy = 0;
  const paper = `rgb(${back.map((c) => Math.round(c * 255)).join(",")})`;
  return {
    begin(scale, offX, offY) {
      sc = scale; ox = offX; oy = offY;
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
    sheet(m, picture) {
      const img = pictures[picture];
      if (!ctx || !img.complete || !img.naturalWidth) return;
      const iw = img.naturalWidth, ih = img.naturalHeight;
      ctx.setTransform(sc, 0, 0, sc, ox, oy);
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t], b = idx[t + 1], c = idx[t + 2];
        const x0 = m.px[a], y0 = m.py[a], x1 = m.px[b], y1 = m.py[b], x2 = m.px[c], y2 = m.py[c];
        const front = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0) > 0;
        ctx.save();
        // The clip is the triangle grown by about a screen pixel about its
        // centre, so neighbouring triangles overlap instead of leaving a seam.
        const gx = (x0 + x1 + x2) / 3, gy = (y0 + y1 + y2) / 3;
        const grow = (x: number, y: number): [number, number] => {
          const dx = x - gx, dy = y - gy, d = Math.hypot(dx, dy) || 1;
          return [x + (dx / d) * (0.9 / sc), y + (dy / d) * (0.9 / sc)];
        };
        const [a0, b0] = grow(x0, y0), [a1, b1] = grow(x1, y1), [a2, b2] = grow(x2, y2);
        ctx.beginPath();
        ctx.moveTo(a0, b0); ctx.lineTo(a1, b1); ctx.lineTo(a2, b2); ctx.closePath();
        ctx.clip();
        if (!front) { ctx.fillStyle = paper; ctx.fill(); ctx.restore(); continue; }
        const u0 = m.u[a] * iw, v0 = m.v[a] * ih, u1 = m.u[b] * iw, v1 = m.v[b] * ih, u2 = m.u[c] * iw, v2 = m.v[c] * ih;
        const det = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
        if (Math.abs(det) < 1e-9) { ctx.restore(); continue; }
        const A = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / det;
        const B = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / det;
        const C = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / det;
        const D = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / det;
        ctx.transform(A, C, B, D, x0 - A * u0 - B * v0, y0 - C * u0 - D * v0);
        ctx.drawImage(img, 0, 0);
        ctx.restore();
      }
    },
    async warm() {},
    dispose() {},
  };
}
