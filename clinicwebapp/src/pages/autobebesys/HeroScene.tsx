import { useEffect, useRef } from 'react';
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineSegments,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from 'three';

const POINT_VERTEX = `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uPointer;
  uniform float uScanX;

  attribute float aPhase;
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.20 + aPhase * 2.3) * 0.0018;
    p.y += sin(uTime * 0.27 + aPhase) * 0.0026;

    float twinkle = 0.62 + 0.38 * sin(uTime * 0.85 + aPhase * 3.1);
    float d = length(p.xy - uPointer);
    float proximity = exp(-d * d * 85.0);
    float scan = exp(-pow((p.x - uScanX) * 7.0, 2.0));

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = max(
      1.0,
      aSize * (0.86 + twinkle * 0.34 + proximity * 1.9 + scan * 0.8) * uPixelRatio
    );
    vColor = aColor;
    vAlpha = aAlpha * (0.38 + 0.62 * twinkle) + aAlpha * proximity * 0.8 + aAlpha * scan * 0.5;
  }
`;

const POINT_FRAGMENT = `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c) * 2.0;
    if (r > 1.0) discard;
    float core = pow(1.0 - r, 3.0);
    float glow = exp(-r * r * 4.0) * 0.25;
    gl_FragColor = vec4(vColor, clamp(vAlpha * (core + glow), 0.0, 1.0));
  }
`;

const LINE_VERTEX = `
  attribute float aAlong;
  attribute float aSeed;
  varying float vAlong;
  varying float vSeed;

  void main() {
    vAlong = aAlong;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LINE_FRAGMENT = `
  uniform float uTime;
  varying float vAlong;
  varying float vSeed;

  void main() {
    float pulse = fract(vAlong - uTime * 0.18 + vSeed);
    float beam = smoothstep(0.0, 0.10, pulse) * (1.0 - smoothstep(0.10, 0.42, pulse));
    gl_FragColor = vec4(0.32, 0.88, 0.93, 0.05 + beam * 0.23);
  }
`;

const AURORA_VERTEX = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURORA_FRAGMENT = `
  uniform float uTime;
  uniform float uAspect;
  uniform float uOpacity;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      value += amp * vnoise(p);
      p = p * 2.03 + vec2(11.7, 3.4);
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime * 0.023;
    float flow = fbm(vec2(uv.x * uAspect * 1.05 + t, uv.y * 1.7 - t * 0.55));
    float detail = fbm(vec2(uv.x * uAspect * 2.4 - t * 0.8, uv.y * 3.4 + t * 0.4));
    float curtain = smoothstep(0.50, 0.72, flow + detail * 0.22);
    float glow = smoothstep(0.48, 0.84, detail);
    float region = smoothstep(0.38, 0.64, uv.x) * smoothstep(0.14, 0.38, uv.y);
    vec3 colour = mix(vec3(0.06, 0.67, 0.62), vec3(0.27, 0.46, 0.93), smoothstep(0.3, 0.7, detail));
    gl_FragColor = vec4(colour, curtain * glow * region * uOpacity);
  }
`;

const SWEEP_FRAGMENT = `
  uniform float uTime;
  uniform float uAspect;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    float sweep = fract(uTime * 0.032 + 0.28);
    float slant = vUv.x + vUv.y * 0.045;
    float distanceToBeam = abs(slant - sweep);
    float band = smoothstep(0.085, 0.0, distanceToBeam);
    float core = smoothstep(0.018, 0.0, distanceToBeam);
    float vertical = 0.72 + 0.28 * sin(vUv.y * 37.0 + uTime * 1.1);
    float clearOfCopy = smoothstep(0.38, 0.58, vUv.x);
    float alpha = (band * band * 0.78 + core * 0.55) * vertical * uOpacity * clearOfCopy;
    gl_FragColor = vec4(mix(vec3(0.24, 0.74, 0.86), vec3(0.8, 0.98, 1.0), core), alpha);
  }
`;

interface LightDot {
  x: number;
  y: number;
  brightness: number;
}

type DotArrays = {
  positions: number[];
  phases: number[];
  sizes: number[];
  alphas: number[];
  colours: number[];
};

function mulberry32(seed: number) {
  let a = seed;
  return function rand() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseObjectPosition(value: string): [number, number] {
  const parts = value.trim().split(/\s+/);
  const read = (part: string | undefined, fallback: number) => {
    if (!part) return fallback;
    if (part === 'left' || part === 'top') return 0;
    if (part === 'right' || part === 'bottom') return 1;
    if (part === 'center') return 0.5;
    const n = parseFloat(part);
    return Number.isFinite(n) ? n / 100 : fallback;
  };
  return [read(parts[0], 0.5), read(parts[1], 1)];
}

function sampleCover(image: HTMLImageElement, width: number, height: number, rand: () => number) {
  const aspect = width / height;
  const sw = Math.max(160, Math.min(300, Math.round(width / 2)));
  const sh = Math.max(80, Math.round((sw * height) / width));
  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return { dots: [] as LightDot[], brightness: new Float32Array(sw * sh) };

  const [px, py] = parseObjectPosition(getComputedStyle(image).objectPosition);
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  const offsetX = (width - drawWidth) * px;
  const offsetY = (height - drawHeight) * py;

  context.drawImage(
    image,
    (offsetX * sw) / width,
    (offsetY * sh) / height,
    (drawWidth * sw) / width,
    (drawHeight * sh) / height
  );
  const pixels = context.getImageData(0, 0, sw, sh).data;
  const brightness = new Float32Array(sw * sh);
  const dots: LightDot[] = [];

  for (let y = 1; y < sh - 1; y += 1) {
    for (let x = 1; x < sw - 1; x += 1) {
      const i = (y * sw + x) * 4;
      const lum = (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
      brightness[y * sw + x] = lum;
      if (lum < 0.18) continue;
      if (rand() > 0.085 + Math.max(0, lum - 0.18) * 0.32) continue;
      dots.push({
        x: (x / (sw - 1) - 0.5) * aspect,
        y: 0.5 - y / (sh - 1),
        brightness: lum,
      });
    }
  }
  return { dots, brightness };
}

function buildGeometry(width: number, height: number, image: HTMLImageElement) {
  const aspect = width / height;
  const rand = mulberry32(48271);
  const { dots } = sampleCover(image, width, height, rand);
  const arrays: DotArrays = {
    positions: [], phases: [], sizes: [], alphas: [], colours: [],
  };

  const addPoint = (x: number, y: number, z: number, size: number, alpha: number, colour: [number, number, number]) => {
    arrays.positions.push(x, y, z);
    arrays.phases.push(rand() * Math.PI * 2);
    arrays.sizes.push(size);
    arrays.alphas.push(alpha);
    arrays.colours.push(...colour);
  };

  const starCount = width < 600 ? 230 : width < 1000 ? 380 : 600;
  for (let i = 0; i < starCount; i += 1) {
    const x = (Math.pow(rand(), 0.76) - 0.5) * aspect;
    const y = 0.5 - Math.pow(rand(), 1.4) * 0.98;
    const z = -0.4 + rand() * 0.8;
    const size = 0.7 + Math.pow(rand(), 3) * 1.9;
    const cool = rand();
    addPoint(x, y, z, size, 0.18 + rand() * 0.30, [0.55 + cool * 0.25, 0.86 + cool * 0.12, 0.99]);
  }

  for (const dot of dots) {
    const b = dot.brightness;
    const size = 0.75 + Math.pow(b, 1.4) * 3.4 + rand() * 0.9;
    const alpha = 0.22 + b * 0.60;
    const colour: [number, number, number] = b > 0.72
      ? [0.78, 0.98, 1.0]
      : 1 - b > rand()
        ? [0.56, 0.99, 0.88]
        : [0.35, 0.86, 0.95];
    addPoint(dot.x, dot.y, -0.1 + rand() * 0.25, size, alpha, colour);
  }

  const linePositions: number[] = [];
  const lineAlong: number[] = [];
  const lineSeeds: number[] = [];
  const candidates = [...dots].sort((a, b) => b.brightness - a.brightness).slice(0, 150);

  for (let i = 0; i < candidates.length; i += 1) {
    let best = -1;
    let bestDistance = 0.18;
    for (let j = i + 1; j < candidates.length; j += 1) {
      const dx = candidates[i].x - candidates[j].x;
      const dy = candidates[i].y - candidates[j].y;
      const distance = Math.hypot(dx, dy);
      if (distance > 0.016 && distance < bestDistance) {
        best = j;
        bestDistance = distance;
      }
    }
    if (best === -1) continue;
    const seed = rand();
    linePositions.push(candidates[i].x, candidates[i].y, 0.05, candidates[best].x, candidates[best].y, 0.05);
    lineAlong.push(0, 1);
    lineSeeds.push(seed, seed);
  }

  return {
    positions: arrays.positions,
    phases: arrays.phases,
    sizes: arrays.sizes,
    alphas: arrays.alphas,
    colours: arrays.colours,
    linePositions,
    lineAlong,
    lineSeeds,
    pointCount: arrays.sizes.length,
    lineCount: lineAlong.length / 2,
  };
}

export default function HeroScene() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || process.env.NODE_ENV === 'test') return;

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced && reduced.matches) return;

    const hero = host.parentElement;
    const image = hero ? hero.querySelector<HTMLImageElement>('.ab-scene') : null;
    if (!hero || !image) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'ab-hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      canvas.remove();
      return;
    }

    renderer.setClearColor(0x000000, 0);
    const scene = new Scene();
    const camera = new OrthographicCamera(-1, 1, 0.5, -0.5, 0.01, 20);
    camera.position.z = 5;

    const sharedTime = { value: 0 };
    const sharedPointer = { value: new Vector2(40, 40) };
    const sharedPixelRatio = { value: 1 };
    const sharedScan = { value: 0 };
    const group = new Group();
    scene.add(group);

    const pointMaterial = new ShaderMaterial({
      uniforms: {
        uTime: sharedTime, uPointer: sharedPointer, uPixelRatio: sharedPixelRatio, uScanX: sharedScan,
      },
      vertexShader: POINT_VERTEX,
      fragmentShader: POINT_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    });
    const lineMaterial = new ShaderMaterial({
      uniforms: { uTime: sharedTime },
      vertexShader: LINE_VERTEX,
      fragmentShader: LINE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    });
    const auroraMaterial = new ShaderMaterial({
      uniforms: { uTime: sharedTime, uAspect: { value: 1 }, uOpacity: { value: 0.28 } },
      vertexShader: AURORA_VERTEX,
      fragmentShader: AURORA_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    });
    const aurora = new Mesh(new PlaneGeometry(1, 1), auroraMaterial);
    aurora.scale.set(1, 1, 1);
    aurora.renderOrder = 0;
    scene.add(aurora);
    const sweepMaterial = new ShaderMaterial({
      uniforms: { uTime: sharedTime, uAspect: auroraMaterial.uniforms.uAspect, uOpacity: { value: 0.105 } },
      vertexShader: AURORA_VERTEX,
      fragmentShader: SWEEP_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    });
    const sweep = new Mesh(new PlaneGeometry(1, 1), sweepMaterial);
    sweep.renderOrder = 0;
    scene.add(sweep);

    let pointObject: Points | null = null;
    let lineObject: LineSegments | null = null;
    let width = 1;
    let height = 1;
    let aspect = 1;
    let raf = 0;
    let visible = true;
    let elapsed = 0;
    let previous = 0;
    let pointerActive = false;
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;
    let hasBuilt = false;

    const disposeObjects = () => {
      if (pointObject) { pointObject.geometry.dispose(); group.remove(pointObject); pointObject = null; }
      if (lineObject) { lineObject.geometry.dispose(); group.remove(lineObject); lineObject = null; }
    };

    const rebuild = () => {
      if (!hasBuilt) return;
      disposeObjects();
      const built = buildGeometry(width, height, image);
      const dotGeometry = new BufferGeometry();
      dotGeometry.setAttribute('position', new Float32BufferAttribute(built.positions, 3));
      dotGeometry.setAttribute('aPhase', new Float32BufferAttribute(built.phases, 1));
      dotGeometry.setAttribute('aSize', new Float32BufferAttribute(built.sizes, 1));
      dotGeometry.setAttribute('aAlpha', new Float32BufferAttribute(built.alphas, 1));
      dotGeometry.setAttribute('aColor', new Float32BufferAttribute(built.colours, 3));
      pointObject = new Points(dotGeometry, pointMaterial);
      pointObject.renderOrder = 2;
      pointObject.frustumCulled = false;
      group.add(pointObject);

      if (built.linePositions.length) {
        const lineGeometry = new BufferGeometry();
        lineGeometry.setAttribute('position', new Float32BufferAttribute(built.linePositions, 3));
        lineGeometry.setAttribute('aAlong', new Float32BufferAttribute(built.lineAlong, 1));
        lineGeometry.setAttribute('aSeed', new Float32BufferAttribute(built.lineSeeds, 1));
        lineObject = new LineSegments(lineGeometry, lineMaterial);
        lineObject.renderOrder = 1;
        lineObject.frustumCulled = false;
        group.add(lineObject);
      }
      canvas.dataset.points = String(built.pointCount);
      canvas.dataset.links = String(built.lineCount);
    };

    const resize = () => {
      const nextWidth = Math.max(1, Math.round(host.clientWidth));
      const nextHeight = Math.max(1, Math.round(host.clientHeight));
      if (nextWidth === width && nextHeight === height) return;
      const nextAspect = nextWidth / nextHeight;
      const aspectChanged = !hasBuilt || Math.abs(nextAspect - aspect) > 0.012;
      width = nextWidth;
      height = nextHeight;
      aspect = nextAspect;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
      sharedPixelRatio.value = ratio;
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      camera.left = -aspect / 2;
      camera.right = aspect / 2;
      camera.top = 0.5;
      camera.bottom = -0.5;
      camera.updateProjectionMatrix();
      aurora.scale.set(aspect, 1, 1);
      sweep.scale.set(aspect, 1, 1);
      (auroraMaterial.uniforms.uAspect as { value: number }).value = aspect;
      if (aspectChanged) rebuild();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    window.addEventListener('resize', resize);

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const rect = hero.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        pointerActive = false;
        return;
      }
      pointerActive = true;
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      sharedPointer.value.set(targetX * aspect * 0.5, -targetY * 0.5);
    };
    const resetPointer = () => { pointerActive = false; };
    window.addEventListener('pointermove', onPointerMove);
    hero.addEventListener('pointerleave', resetPointer);

    const startClock = () => {
      if (raf) return;
      previous = performance.now();
      const frame = (time: number) => {
        if (!visible || document.hidden) { raf = 0; return; }
        const delta = Math.min(0.05, (time - previous) / 1000);
        previous = time;
        elapsed += delta;

        const ease = 1 - Math.pow(0.001, delta);
        currentX += ((pointerActive ? targetX : 0) - currentX) * ease * 0.75;
        currentY += ((pointerActive ? targetY : 0) - currentY) * ease * 0.75;

        sharedTime.value = elapsed;
        sharedScan.value = -aspect * 0.5 + ((elapsed * 0.027 + 0.58) % 1) * aspect;
        if (pointerActive) {
          sharedPointer.value.set((currentX * aspect) / 2, -currentY * 0.5);
        } else {
          sharedPointer.value.set(40, 40);
        }
        group.rotation.y = currentX * 0.035;
        group.rotation.x = -currentY * 0.022;
        group.position.x = -currentX * 0.008;
        group.position.y = currentY * 0.005;
        const breathe = 1.012 + Math.sin(elapsed * 0.12) * 0.008;
        const driftX = Math.sin(elapsed * 0.10) * 2;
        const driftY = Math.cos(elapsed * 0.08) * 1.3;
        image.style.transform = `translate3d(${(-currentX * 4 + driftX).toFixed(2)}px, ${(currentY * 3 + driftY).toFixed(2)}px, 0) scale(${breathe.toFixed(3)})`;

        renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    const stopClock = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const intersection = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(entries => {
          visible = entries[0].isIntersecting;
          if (visible) startClock(); else stopClock();
        }, { threshold: 0.01 })
      : null;
    if (intersection) intersection.observe(host);

    const onVisibility = () => {
      if (document.hidden) stopClock();
      else if (visible) startClock();
    };
    document.addEventListener('visibilitychange', onVisibility);

    let destroyed = false;
    const onReduceChange = () => {
      if (!reduced) return;
      if (reduced.matches) {
        stopClock();
        canvas.style.visibility = 'hidden';
        image.style.transform = '';
      } else if (visible) {
        canvas.style.visibility = 'visible';
        startClock();
      }
    };
    if (reduced) reduced.addEventListener('change', onReduceChange);

    const onImageReady = () => {
      if (destroyed || !image.naturalWidth) return;
      hasBuilt = true;
      width = 0;
      height = 0;
      resize();
      canvas.style.opacity = '0';
      requestAnimationFrame(() => { canvas.style.opacity = '1'; });
      startClock();
    };
    if (image.complete && image.naturalWidth) onImageReady();
    else image.addEventListener('load', onImageReady, { once: true });

    resize();

    return () => {
      destroyed = true;
      stopClock();
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      hero.removeEventListener('pointerleave', resetPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      if (reduced) reduced.removeEventListener('change', onReduceChange);
      image.removeEventListener('load', onImageReady);
      if (intersection) intersection.disconnect();
      disposeObjects();
      pointMaterial.dispose();
      lineMaterial.dispose();
      auroraMaterial.dispose();
      sweepMaterial.dispose();
      aurora.geometry.dispose();
      sweep.geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      image.style.transform = '';
    };
  }, []);

  return <div ref={hostRef} className="ab-hero-fx" aria-hidden="true" />;
}
