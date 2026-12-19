// DIAGNOSTIC VERSION. The console log confirmed every step of the previous
// version ran without a single error, WebGL context, module import, renderer,
// scene graph, and the render call itself all succeeded, yet nothing was
// visible. That rules out a crash and points at the scene's content instead:
// wrong position, wrong color, or materials that depend on lighting that isn't
// reaching them. This version replaces the whole scene with one giant,
// fully-saturated, lighting-independent shape dead center, to answer one
// question cleanly: does anything drawn in this canvas ever actually show up.

async function initHeroScene() {
  const canvas = document.getElementById('heroCanvas');
  const stage = document.getElementById('hero3dStage');
  const svg = document.getElementById('gaugeSvg');
  const heroSection = document.getElementById('heroSection');

  if (!canvas || !stage || !svg || !heroSection) {
    console.warn('[hero-scene] required element missing, aborting');
    return;
  }

  const probe = document.createElement('canvas');
  const testCtx = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!testCtx) {
    console.warn('[hero-scene] no WebGL support');
    return;
  }

  let THREE;
  try {
    THREE = await import('https://unpkg.com/three@0.160.0/build/three.module.js');
    console.log('[hero-scene][diagnostic] three.module.js loaded ok');
  } catch (err) {
    console.error('[hero-scene][diagnostic] failed to load three.module.js:', err);
    return;
  }

  let renderer, scene, camera, mesh;

  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setClearColor(0x000000, 0);
    console.log('[hero-scene][diagnostic] renderer created ok');

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 9);
    camera.lookAt(0, 0, 0);

    // MeshBasicMaterial needs no lighting at all, and magenta cannot be
    // confused with anything already on the page, if this does not show up,
    // the problem is not color choice or lighting.
    const geo = new THREE.SphereGeometry(3, 32, 32);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff00ff });
    mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 0, 0);
    scene.add(mesh);

    console.log('[hero-scene][diagnostic] scene graph built ok, one giant magenta sphere at origin');
  } catch (err) {
    console.error('[hero-scene][diagnostic] failed while building the scene:', err);
    return;
  }

  function resize() {
    const w = heroSection.clientWidth || window.innerWidth;
    const h = heroSection.clientHeight || Math.round(window.innerHeight * 0.78);
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    return { w, h };
  }

  const { w: initW, h: initH } = resize();
  window.addEventListener('resize', resize);

  try {
    renderer.render(scene, camera);
    console.log('[hero-scene][diagnostic] first render call succeeded, size', initW, 'x', initH);
  } catch (err) {
    console.error('[hero-scene][diagnostic] first render call threw:', err);
    return;
  }

  svg.style.display = 'none';
  heroSection.classList.add('hero-3d-active');
  stage.classList.add('active');
  console.log('[hero-scene][diagnostic] swapped in. If you see a giant magenta ball, the pipeline works and the real scene just had a content bug. If you see nothing, the pipeline itself is the problem.');

  function spin(t) {
    mesh.rotation.y = t / 1000;
    renderer.render(scene, camera);
    requestAnimationFrame(spin);
  }
  requestAnimationFrame(spin);
}

initHeroScene().catch((err) => {
  console.error('[hero-scene][diagnostic] unhandled failure:', err);
});
