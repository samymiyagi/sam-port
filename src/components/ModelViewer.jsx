import { Suspense, useRef, useState, useEffect, useLayoutEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree, useLoader } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import roomLight from '../assets/models/room-light-baked.hdr';

const FIT_MARGIN = 1.07; // breathing room around the model
const LIFT = 0.03; // nudge the model up a little so it clears the "drag to rotate" label
const MAX_RESTARTS = 3; // new canvases to try if the graphics card drops one
const MAX_TILT = 0.35; // how far a drag can tip the model forward/back (radians)

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Measures the model as it is actually drawn: the animated, skinned pose, sampled across
 * the animation, not the rest pose (an animated model can sit well away from its rest-pose
 * box, which is what pushed the terrarium off the top of the frame).
 * Points are taken in the space of the model's parent, so the spin doesn't affect them.
 * The work is spread over several frames: done in one go it was a visible stutter.
 */
async function measureModel(root, mixer, duration, fov) {
  const parent = root.parent;
  const toParent = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const skinned = [];
  const rigid = [];
  root.traverse((o) => {
    if (o.isMesh && o.geometry?.attributes.position) (o.isSkinnedMesh ? skinned : rigid).push(o);
  });

  const samples = duration > 0 && mixer ? 5 : 1;
  const pts = [];
  const addPoints = (m, step, matrix) => {
    for (let i = 0; i < m.geometry.attributes.position.count; i += step) {
      m.getVertexPosition(i, v).applyMatrix4(matrix);
      pts.push(v.x, v.y, v.z);
    }
  };
  for (let s = 0; s < samples; s++) {
    if (s > 0) await nextFrame();
    const startTime = mixer?.time ?? 0;
    if (samples > 1) mixer.setTime((duration * s) / samples);
    // updateMatrixWorld (not updateWorldMatrix) so skinned meshes refresh their bind matrices
    parent.updateWorldMatrix(true, false);
    root.updateMatrixWorld(true);
    toParent.copy(parent.matrixWorld).invert();
    const placed = (m) => new THREE.Matrix4().multiplyMatrices(toParent, m.matrixWorld);
    // Skinned meshes read the live pose, so they are done before anything else can move it
    for (const m of skinned) {
      m.skeleton.update();
      addPoints(m, Math.max(1, Math.ceil(m.geometry.attributes.position.count / 700)), placed(m));
    }
    const rest = rigid.map((m) => [m, placed(m)]);
    if (samples > 1) mixer.setTime(startTime);
    let sliceStart = performance.now();
    for (const [m, matrix] of rest) {
      if (performance.now() - sliceStart > 6) { await nextFrame(); sliceStart = performance.now(); }
      addPoints(m, 1, matrix);
    }
  }

  const box = new THREE.Box3();
  for (let i = 0; i < pts.length; i += 3) box.expandByPoint(v.set(pts[i], pts[i + 1], pts[i + 2]));
  const centre = box.getCenter(new THREE.Vector3());

  // The model spins around its vertical axis, so any point can swing to the front.
  // dV = camera distance that keeps every point inside the vertical field of view.
  const tanV = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  let rMax = 0;
  let dV = 0;
  for (let i = 0; i < pts.length; i += 3) {
    const r = Math.hypot(pts[i] - centre.x, pts[i + 2] - centre.z);
    rMax = Math.max(rMax, r);
    dV = Math.max(dV, Math.abs(pts[i + 1] - centre.y) / tanV + r);
  }
  return { centre, rMax, dV };
}

function Model({ url, scale = 1, offsetX = 0, offsetY = 0, roughness, metalness, fov, onMeasured }) {
  const { scene, animations } = useGLTF(url);
  const ref = useRef();
  const { actions, names, mixer } = useAnimations(animations, ref);

  useEffect(() => {
    names.forEach((name) => actions[name]?.play());
  }, [actions, names]);

  // Optional material overrides (e.g. force a matte look). Left alone when not given.
  useEffect(() => {
    if (roughness === undefined && metalness === undefined) return;
    scene.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((mat) => {
          if (roughness !== undefined && mat.roughness !== undefined) mat.roughness = roughness;
          if (metalness !== undefined && mat.metalness !== undefined) mat.metalness = metalness;
          mat.needsUpdate = true;
        });
      }
    });
  }, [scene, roughness, metalness]);

  // Centre the posed model on the spin axis and report its size, while it is still hidden.
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root?.parent) return undefined;
    let cancelled = false;
    names.forEach((name) => actions[name]?.play()); // so the measurement sees the animated pose
    const duration = Math.max(0, ...animations.map((a) => a.duration));
    measureModel(root, mixer, duration, fov).then((fit) => {
      if (cancelled) return;
      root.position.sub(fit.centre);
      onMeasured?.(fit);
    });
    return () => { cancelled = true; };
  }, [scene, animations, actions, names, mixer, fov, onMeasured]);

  return (
    <group position={[offsetX, offsetY, 0]}>
      <primitive ref={ref} object={scene} scale={scale} />
    </group>
  );
}

/**
 * Room lighting (Poly Haven "Lebombo", CC0), already blurred for every roughness by three's
 * PMREMGenerator and saved in its layout. Given a plain HDR photo, three does that blurring
 * itself in every viewer, which froze the page for about half a second. If a three.js update
 * ever changes the layout, reflections will look wrong and the file has to be made again.
 */
class BakedLightLoader extends HDRLoader {
  load(url, onLoad, onProgress, onError) {
    return super.load(url, (texture) => {
      texture.mapping = THREE.CubeUVReflectionMapping;
      onLoad(texture);
    }, onProgress, onError);
  }
}

function RoomLight() {
  return <primitive object={useLoader(BakedLightLoader, roomLight)} attach="environment" />;
}

// Viewers set up one at a time (canvas, lighting, model, shaders), so the work of
// several never piles into the same frame as they scroll into view together.
let setupQueue = Promise.resolve();

// target, shifted by whole turns to be as close as possible to current (no long way round)
function nearestAngle(current, target) {
  const turn = Math.PI * 2;
  return target + Math.round((current - target) / turn) * turn;
}

function Scene({ url, modelScale, offsetX, offsetY, roughness, metalness, paused, onReady, onLost, sway, spin, margin }) {
  const groupRef = useRef();
  const { gl, size, get } = useThree();
  const fov = useThree((state) => state.camera.fov);
  const [fit, setFit] = useState(null);
  const [shown, setShown] = useState(false);
  const dragging = useRef(false);
  const prev = useRef({ x: 0, y: 0 });
  const rotY = useRef(sway ? sway.center : spin?.start ?? 0);
  const lastScroll = useRef(null);
  const swayPhase = useRef(0);
  const rotX = useRef(0);
  const velY = useRef(0);
  const velX = useRef(0);

  // Pull the camera back just far enough that the whole model fits, at this frame's shape.
  useEffect(() => {
    if (!fit) return;
    const camera = get().camera;
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const sinH = Math.sin(Math.atan(tanV * (size.width / size.height)));
    const d = Math.max(fit.dV, fit.rMax / sinH) * margin;
    const lift = 2 * d * tanV * LIFT;
    camera.position.set(0, -lift, d);
    camera.lookAt(0, -lift, 0);
    camera.near = Math.max(0.01, d - fit.rMax * 2);
    camera.far = d + fit.rMax * 4;
    camera.updateProjectionMatrix();
  }, [fit, get, size.width, size.height, margin]);

  // Compile the model's shaders in the background (KHR_parallel_shader_compile) while it is
  // still hidden. Drawing it straight away makes the GPU driver finish those compiles inside
  // a frame, which froze the page for 100-200 ms per model on an Intel laptop GPU.
  useEffect(() => {
    if (!fit) return;
    let cancelled = false;
    const { gl: renderer, scene, camera, invalidate } = get();
    const model = groupRef.current;
    (async () => {
      // Wait for the room lighting first: without it the model is black, and every shader
      // recompiles when it lands. Give up after a while so a failed download can't hide the model.
      for (const t0 = performance.now(); !scene.environment && !cancelled && performance.now() - t0 < 15000;) await nextFrame();
      if (cancelled) return;
      try {
        await renderer.compileAsync(model, camera, scene);
        // It only waits for one shader per material, but a material shared by still and
        // animated parts has several.
        const compiling = () => renderer.info.programs.some((program) => !program.isReady());
        for (const t0 = performance.now(); compiling() && !cancelled && performance.now() - t0 < 5000;) await nextFrame();
      } catch {
        /* fall back to compiling on first draw */
      }
      if (cancelled) return;
      // Still hidden behind the loading text: draw it two parts per frame, so its geometry and
      // textures don't all go to the graphics card in the same frame.
      const parts = [];
      model.traverse((o) => { if (o.isMesh && o.visible) parts.push(o); });
      parts.forEach((o) => { o.visible = false; });
      setShown(true);
      for (let i = 0; i < parts.length; i += 2) {
        parts.slice(i, i + 2).forEach((o) => { o.visible = true; });
        if (cancelled) continue; // leave nothing hidden: the loaded model is reused
        invalidate();
        await nextFrame();
      }
      if (!cancelled) onReady?.();
    })();
    return () => { cancelled = true; };
  }, [fit, get, onReady]);

  useEffect(() => {
    const canvas = gl.domElement;
    const onDown = (e) => {
      dragging.current = true;
      prev.current = { x: e.clientX ?? e.touches?.[0]?.clientX, y: e.clientY ?? e.touches?.[0]?.clientY };
      velY.current = 0; velX.current = 0;
      canvas.style.cursor = 'grabbing';
    };
    const onMove = (e) => {
      if (!dragging.current) return;
      const x = e.clientX ?? e.touches?.[0]?.clientX;
      const y = e.clientY ?? e.touches?.[0]?.clientY;
      velY.current = (x - prev.current.x) * 0.012;
      velX.current = (y - prev.current.y) * 0.008;
      rotY.current += velY.current;
      rotX.current = THREE.MathUtils.clamp(rotX.current + velX.current, -MAX_TILT, MAX_TILT);
      prev.current = { x, y };
    };
    const onUp = () => { dragging.current = false; canvas.style.cursor = 'grab'; };
    canvas.addEventListener('mousedown', onDown);
    canvas.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('touchstart', onDown, { passive: true });
    canvas.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
    window.addEventListener('touchcancel', onUp); // the browser took the swipe over to scroll
    canvas.style.cursor = 'grab';
    return () => {
      canvas.removeEventListener('mousedown', onDown);
      canvas.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      canvas.removeEventListener('touchstart', onDown);
      canvas.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
      window.removeEventListener('touchcancel', onUp);
    };
  }, [gl]);

  useEffect(() => { if (paused) lastScroll.current = null; }, [paused]);

  // A canvas that loses the graphics card (low memory, too many 3D tabs) stays plain white
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, [gl, onLost]);

  useFrame((_, delta) => {
    if (!groupRef.current || paused) return;
    const safeDelta = Math.min(delta, 1 / 30);
    if (spin?.scroll) {
      // Scrolling the page turns the model too. Big jumps (nav links) are capped.
      const y = window.scrollY;
      const moved = lastScroll.current === null ? 0 : y - lastScroll.current;
      lastScroll.current = y;
      if (!dragging.current) rotY.current += THREE.MathUtils.clamp(moved, -60, 60) * spin.scroll;
    }
    if (!dragging.current) {
      if (sway) {
        // One-sided models (open dioramas, shop fronts) rock across their good side
        // instead of turning their blank back to the viewer; after a drag they ease back.
        swayPhase.current += safeDelta * 0.45;
        const target = sway.center + sway.range * Math.sin(swayPhase.current);
        const k = 1 - Math.exp(-safeDelta * 2.5);
        rotY.current += (nearestAngle(rotY.current, target) - rotY.current) * k;
      } else {
        // linger: flat models (a coin, a seal) pass quickly through their thin edge
        const edge = spin?.linger ? 1 + spin.linger * Math.sin(rotY.current) ** 2 : 1;
        rotY.current += safeDelta * (spin?.speed ?? 0.4) * edge;
      }
      rotX.current += (0 - rotX.current) * 0.06;
    }
    groupRef.current.rotation.y = rotY.current;
    groupRef.current.rotation.x = rotX.current;
  });

  return (
    <>
      <group ref={groupRef} visible={shown}>
        <Suspense fallback={null}>
          <Model
            url={url} scale={modelScale} offsetX={offsetX} offsetY={offsetY}
            roughness={roughness} metalness={metalness}
            fov={fov} onMeasured={setFit}
          />
        </Suspense>
      </group>
    </>
  );
}

function Loader() {
  return (
    <div style={{
      position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--mono)', fontSize: '0.7rem', color: 'var(--accent)', letterSpacing: '0.1em',
    }}>
      LOADING...
    </div>
  );
}

export default function ModelViewer({
  url, modelScale = 1, cameraZ = 3, offsetX = 0, offsetY = 0,
  envIntensity = 2.5, exposure = 1.0,
  roughness, metalness, sway, spin, antialias = false, margin = FIT_MARGIN,
}) {
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState(false); // within ~600px of the viewport
  const [mounted, setMounted] = useState(false); // our turn in the setup queue: create the canvas
  const [inView, setInView] = useState(false); // on screen: animate; otherwise stop rendering
  const wrapRef = useRef(null);
  const releaseTurn = useRef(null);
  const onReady = useCallback(() => { setReady(true); releaseTurn.current?.(); }, []);
  const [attempt, setAttempt] = useState(0); // a new number means a brand new canvas
  const onLost = useCallback(() => {
    setReady(false); // hide the dead canvas behind the loading text
    setTimeout(() => setAttempt((n) => Math.min(n + 1, MAX_RESTARTS)), 400);
  }, []);

  useEffect(() => {
    if (!near) return;
    let active = true;
    let release;
    const finished = new Promise((resolve) => { release = resolve; });
    releaseTurn.current = release;
    setupQueue = setupQueue.then(() => {
      if (!active) return undefined;
      setMounted(true);
      return Promise.race([finished, wait(4000)]); // never hold the queue forever
    });
    return () => { active = false; release(); };
  }, [near]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const nearObs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: '600px 0px' });
    const viewObs = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.05 });
    nearObs.observe(el);
    viewObs.observe(el);
    return () => { nearObs.disconnect(); viewObs.disconnect(); };
  }, []);

  return (
    <div ref={wrapRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
      {!ready && <Loader />}
      {mounted && (
      <Canvas
        key={attempt}
        style={{ width: '100%', height: '100%', touchAction: 'pan-y', opacity: ready ? 1 : 0, transition: 'opacity 600ms ease' }}
        camera={{ position: [0, 0, cameraZ], fov: 40 }}
        scene={{ environmentIntensity: envIntensity }}
        dpr={[1, 1.5]}
        frameloop={inView ? 'always' : 'demand'}
        gl={{
          alpha: true,
          antialias,
          toneMapping: THREE.NeutralToneMapping,
          toneMappingExposure: exposure,
          powerPreference: 'high-performance',
        }}
        // Asking for shader errors makes the page wait for the graphics driver, up to 40 ms a
        // shader. Turn it back on when writing custom shaders.
        onCreated={({ gl }) => { gl.debug.checkShaderErrors = false; }}
      >
        <Scene
          url={url}
          modelScale={modelScale}
          offsetX={offsetX}
          offsetY={offsetY}
          roughness={roughness}
          metalness={metalness}
          paused={!inView}
          onReady={onReady}
          onLost={onLost}
          sway={sway}
          spin={spin}
          margin={margin}
        />
        {/* Its own Suspense: otherwise waiting for the lighting suspends the whole viewer,
            which resets the canvas and leaves it white. */}
        <Suspense fallback={null}>
          <RoomLight />
        </Suspense>
      </Canvas>
      )}
      <div style={{
        position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)',
        fontFamily: 'var(--mono)', fontSize: '0.6rem', color: 'var(--text-dim)',
        letterSpacing: '0.08em', pointerEvents: 'none', whiteSpace: 'nowrap',
      }}>
        DRAG TO ROTATE
      </div>
    </div>
  );
}
