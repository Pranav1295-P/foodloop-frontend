import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

/* The FoodLoop mark in 3D: thousands of grains streaming around a twisted band,
   warming from ember to leaf as they travel. Raw WebGL so it costs no library.
   It parts around the pointer, opens as you scroll, and sleeps when off screen. */
const VERT = `
attribute vec3 a;
uniform float uTime, uAspect, uDpr, uSpread, uShift, uScale;
uniform vec2 uMouse, uTilt;
varying float vT, vFade;
const float TAU = 6.2831853;
void main() {
  float t = fract(a.x + uTime * (0.014 + a.z * 0.012));
  float ang = t * TAU;
  float tw = ang * 1.5 + uTime * 0.12;
  float w = a.y * (0.40 + uSpread * 0.9);
  float breathe = 0.05 * sin(ang * 3.0 + uTime * 0.5);
  vec3 p;
  float r = 1.0 + w * cos(tw);
  p.x = r * cos(ang);
  p.y = r * sin(ang);
  p.z = w * sin(tw) + breathe;
  p += (fract(a.z * vec3(13.7, 71.3, 37.9)) - 0.5) * (0.035 + uSpread * 1.6);

  float cx = cos(-0.62 + uTilt.y), sx = sin(-0.62 + uTilt.y);
  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
  float cy = cos(0.42 + uTilt.x), sy = sin(0.42 + uTilt.x);
  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);

  float depth = 3.1 - p.z;
  vec2 s = p.xy * uScale * 2.05 / depth;
  s.x = s.x / uAspect + uShift;

  vec2 d = (s - uMouse) * vec2(uAspect, 1.0);
  float push = 0.16 * exp(-dot(d, d) * 16.0);
  s += normalize(d + 0.0001) * vec2(1.0 / uAspect, 1.0) * push;

  gl_Position = vec4(s, 0.0, 1.0);
  gl_PointSize = uDpr * (1.1 + a.z * 2.1) * (3.0 / depth);
  vT = t;
  vFade = smoothstep(4.3, 2.0, depth) * (1.0 - uSpread * 0.75);
}`;
const FRAG = `
precision mediump float;
varying float vT, vFade;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float alpha = smoothstep(0.5, 0.12, d);
  vec3 ember = vec3(1.0, 0.42, 0.24), saffron = vec3(1.0, 0.71, 0.18);
  vec3 pist = vec3(0.79, 0.90, 0.42), leaf = vec3(0.17, 0.75, 0.48);
  float k = vT * 4.0;
  vec3 c = k < 1.0 ? mix(ember, saffron, k) : k < 2.0 ? mix(saffron, pist, k - 1.0) : k < 3.0 ? mix(pist, leaf, k - 2.0) : mix(leaf, ember, k - 3.0);
  gl_FragColor = vec4(c * alpha * vFade, alpha * vFade);
}`;

const compile = (gl, type, src) => {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
};

export default function LoopField({ className = '', shift = 0, scale = 1, scrollOpen = false }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return undefined;

    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
    gl.useProgram(program);

    const small = window.innerWidth < 768;
    const count = small ? 4200 : 11000;
    const strands = small ? 11 : 17;
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      data[i * 3] = Math.random();
      data[i * 3 + 1] = (i % strands) / (strands - 1) * 2 - 1;
      data[i * 3 + 2] = Math.random();
    }
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const u = Object.fromEntries(['uTime', 'uAspect', 'uDpr', 'uSpread', 'uShift', 'uScale', 'uMouse', 'uTilt'].map((n) => [n, gl.getUniformLocation(program, n)]));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const mouse = { x: 9, y: 9, tx: 9, ty: 9, tiltX: 0, tiltY: 0, ttx: 0, tty: 0 };
    let spread = 0;
    let raf = 0;
    let visible = true;
    const start = performance.now();

    const resize = () => {
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = (now) => {
      const aspect = canvas.width / canvas.height;
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
      mouse.tiltX += (mouse.ttx - mouse.tiltX) * 0.05;
      mouse.tiltY += (mouse.tty - mouse.tiltY) * 0.05;
      const goal = scrollOpen ? Math.min(Math.max(window.scrollY / window.innerHeight, 0), 1) : 0;
      spread += (goal - spread) * 0.08;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.uTime, 20 + (now - start) / 1000);
      gl.uniform1f(u.uAspect, aspect);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uSpread, spread);
      gl.uniform1f(u.uShift, shift);
      gl.uniform1f(u.uScale, scale * Math.min(1, aspect * 1.05));
      gl.uniform2f(u.uMouse, mouse.x, mouse.y);
      gl.uniform2f(u.uTilt, mouse.tiltX, mouse.tiltY);
      gl.drawArrays(gl.POINTS, 0, count);
    };
    const loop = (now) => {
      draw(now);
      raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => { if (!raf && visible && !document.hidden && !reduced) raf = requestAnimationFrame(loop); };

    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      const r = canvas.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = 1 - ((e.clientY - r.top) / r.height) * 2;
      if (mouse.x === 9) { mouse.x = nx; mouse.y = ny; }
      mouse.tx = nx; mouse.ty = ny;
      mouse.ttx = nx * 0.22; mouse.tty = ny * 0.16;
    };

    resize();
    const ro = new ResizeObserver(() => { resize(); if (reduced) draw(start); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); });
    io.observe(canvas);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', wake);
    if (reduced) draw(start); else wake();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', wake);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [reduced, shift, scale, scrollOpen]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
