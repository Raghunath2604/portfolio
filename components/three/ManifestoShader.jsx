'use client'

import { useEffect, useRef } from 'react'

const VERT = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`

// 5-octave domain-warped fBm + dual-source wave isoline contours on an 8s breath cycle
const FRAG = `
  precision highp float;
  uniform float uTime;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += amp * noise(p);
      p = rot * p * 2.02 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    vec2 p = (uv - 0.5) * vec2(uRes.x / max(uRes.y, 1.0), 1.0);
    float breath = 0.5 + 0.5 * sin(uTime * 0.785398); // 8-second cycle

    // Domain warp shifted softly by cursor
    vec2 q = vec2(
      fbm(p * 1.4 + uTime * 0.05 + uMouse * 0.25),
      fbm(p * 1.4 + vec2(5.2, 1.3) - uTime * 0.04)
    );
    float f = fbm(p * 1.9 + 1.8 * q);

    // Dual-source subtle wave interference contour
    float wa = sin(length(p - vec2(-0.42, 0.08)) * 9.0 - uTime * 0.45);
    float wb = sin(length(p - vec2(0.45, -0.12)) * 8.0 + uTime * 0.42);
    float field = f * 1.35 + (wa + wb) * 0.09 + breath * 0.14;

    float contour = abs(fract(field * 5.0) - 0.5);
    float line = 1.0 - smoothstep(0.012, 0.048, contour);

    vec3 base = vec3(0.067, 0.063, 0.055);
    vec3 warm = vec3(0.92, 0.86, 0.77);
    vec3 vermilion = vec3(0.788, 0.231, 0.169);

    vec3 col = base;
    float glow = smoothstep(0.25, 0.88, f);
    col += warm * glow * 0.055;
    col = mix(col, mix(warm, vermilion, smoothstep(0.48, 0.92, f)), line * (0.14 + 0.08 * breath));

    // Soft vignette keeping closing serif typography crisp
    float vig = smoothstep(1.35, 0.25, length((uv - 0.5) * 1.45));
    col *= mix(0.68, 1.0, vig);

    // Subtle analog film grain
    float grain = hash(uv * uRes + fract(uTime));
    col += (grain - 0.5) * 0.02;

    gl_FragColor = vec4(col, 1.0);
  }
`

export default function ManifestoShader({ className }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false })
    if (!gl) return

    function compile(type, src) {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      return sh
    }

    const vs = compile(gl.VERTEX_SHADER, VERT)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG)
    const prog = gl.createProgram()
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'aPos')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const uTime = gl.getUniformLocation(prog, 'uTime')
    const uRes = gl.getUniformLocation(prog, 'uRes')
    const uMouse = gl.getUniformLocation(prog, 'uMouse')

    const mouse = { tx: 0, ty: 0, x: 0, y: 0 }
    let visible = false
    let rafId = 0
    const t0 = performance.now()

    function resize() {
      const w = Math.max(1, Math.floor((canvas.clientWidth || 1) * 0.6))
      const h = Math.max(1, Math.floor((canvas.clientHeight || 1) * 0.6))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    resize()

    function onMove(e) {
      mouse.tx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1
      mouse.ty = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible && !rafId) rafId = requestAnimationFrame(draw)
      },
      { threshold: 0.05 }
    )
    observer.observe(canvas)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })

    const draw = (now) => {
      if (!visible) {
        rafId = 0
        return
      }
      mouse.x += (mouse.tx - mouse.x) * 0.04
      mouse.y += (mouse.ty - mouse.y) * 0.04
      gl.uniform1f(uTime, (now - t0) / 1000)
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform2f(uMouse, mouse.x, mouse.y)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      rafId = requestAnimationFrame(draw)
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      gl.deleteBuffer(buf)
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    />
  )
}
