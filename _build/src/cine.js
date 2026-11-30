/*
 * Home page "From concept to reality" story.
 * A procedural 3D model inspired by The Courtyard Villa (white volumes, cantilevered
 * upper level, louvred screen, pool terrace). Scrolling through the pinned section moves
 * it through six stages: hero maquette -> plan drawing -> rising structure -> exploded
 * layers -> materials -> the real photograph -> the interior slideshow.
 * Purely decorative: the canvas is aria-hidden, all captions are real text, and the page
 * falls back to the original photo hero when WebGL2 or motion is unavailable.
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, Vector3, Spherical, Group,
  BoxGeometry, CylinderGeometry, IcosahedronGeometry, PlaneGeometry, EdgesGeometry,
  Mesh, LineSegments, InstancedMesh, Object3D, MeshStandardMaterial,
  LineBasicMaterial, HemisphereLight, DirectionalLight, GridHelper, BufferGeometry, Float32BufferAttribute,
  PCFSoftShadowMap, PCFShadowMap, NeutralToneMapping, SRGBColorSpace
} from 'three';

function boot() {
  const de = document.documentElement;
  const root = document.getElementById('cine');
  if (!root || !de.classList.contains('cine-ok')) return;

  const canvas = document.getElementById('cine-canvas');
  const stage = canvas.parentElement;
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    de.classList.remove('cine-ok');
    return;
  }

  /* ---------------- helpers ---------------- */
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const lerp = (a, b, t) => a + (b - a) * t;
  const band = (p, a, b, c, d) => Math.min(seg(p, a, b), 1 - seg(p, c, d)); // fade in a->b, out c->d

  const isMobile = window.matchMedia('(max-width: 860px)').matches;

  /* ---------------- renderer / scene ---------------- */
  const DPR_MAX = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);
  let dpr = DPR_MAX;
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isMobile ? PCFShadowMap : PCFSoftShadowMap;

  const scene = new Scene();
  // the sky is a CSS gradient behind a transparent canvas; the fog fades the ground into its horizon colour
  renderer.setClearColor(0x000000, 0);
  const SKY = {
    hero: [new Color('#E7E2DA'), new Color('#F1E7D8')],
    paper: [new Color('#F7F4EF'), new Color('#F7F4EF')],
    real: [new Color('#C9D7DE'), new Color('#EFE3CF')]
  };
  const skyTop = new Color(), skyHor = new Color();
  scene.fog = new Fog(skyHor.clone(), 55, 120);
  let skyCss = '';
  const hzn = new Vector3();


  const camera = new PerspectiveCamera(30, 1, 0.5, 400);

  /* ---------------- lights ---------------- */
  const hemi = new HemisphereLight('#fbf8f2', '#cdc4b6', 1.0);
  const HEMI_SKY = [new Color('#fbf8f2'), new Color('#F3E6D3')], HEMI_GND = [new Color('#cdc4b6'), new Color('#C2B49E')];
  const SUN_C = [new Color('#ffe8cc'), new Color('#FFE0BE')];
  scene.add(hemi);
  const sun = new DirectionalLight('#fff0da', 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  const sc = sun.shadow.camera;
  sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 120;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);
  scene.add(sun.target);
  sun.target.position.set(1.5, 2, 0);

  /* ---------------- materials ---------------- */
  const PAPER = new Color('#F4F0E8');
  const mats = []; // {m, maq, real}
  function mat(maq, real, o = {}) {
    const m = new MeshStandardMaterial({
      color: maq, roughness: o.r ?? 0.92, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
    });
    mats.push({ m, maq: new Color(maq), real: new Color(real) });
    return m;
  }
  const mWhite = mat('#F7F5F1', '#F4F2EE');
  const mSlab = mat('#F2EFEA', '#EEEBE6');
  const mTerrace = mat('#ECE8E1', '#E2DBCF', { r: 0.85 });
  const mSite = mat('#E8E4DC', '#D8CDB8');
  const mWall = mat('#E9E5DE', '#CDBFAA');
  const mFin = mat('#F5F3EF', '#EAE5DD', { r: 0.7 });
  const mTrunk = mat('#E6E1D8', '#8A7B67');
  const mLeaf = mat('#F1EEE8', '#7E8A5E', { r: 1 });
  const mCoping = mat('#F3F0EA', '#ECE7DE');
  const mWater = mat('#E6E1D8', '#5FA3AE', { r: 0.15 });
  const mFrame = mat('#E6E1D8', '#3A3733', { r: 0.5 });
  const mStep = mat('#E2DDD4', '#8E8A84', { r: 0.8 });

  const glass = new MeshStandardMaterial({
    color: '#ffffff', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.55,
    depthWrite: false
  });
  const GLASS_MAQ = new Color('#FBFAF7');
  const GLASS_REAL = new Color('#7F959B');

  const lineMat = new LineBasicMaterial({ color: '#4A433B', transparent: true, opacity: 0, depthWrite: false });
  const accentLineMat = new LineBasicMaterial({ color: '#9C7C40', transparent: true, opacity: 0, depthWrite: false });

  /* ---------------- model ---------------- */
  const model = new Group();
  scene.add(model);

  function layer(baseY) {
    const g = new Group();
    g.userData.baseY = baseY;
    g.position.y = baseY;
    model.add(g);
    return g;
  }
  function box(g, w, h, d, x, y, z, m, o = {}) {
    const geo = new BoxGeometry(w, h, d);
    const mesh = new Mesh(geo, m);
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = o.cast !== false;
    mesh.receiveShadow = true;
    if (o.edges !== false) mesh.add(new LineSegments(new EdgesGeometry(geo), o.accent ? accentLineMat : lineMat));
    g.add(mesh);
    return mesh;
  }

  // Site ground (large, fades into the fog)
  const site = new Mesh(new PlaneGeometry(260, 260), mSite);
  site.rotation.x = -Math.PI / 2;
  site.receiveShadow = true;
  scene.add(site);

  const grid = new GridHelper(60, 60, '#C2A878', '#D8D0C2');
  grid.material.transparent = true;
  grid.material.opacity = 0;
  grid.material.depthWrite = false;
  grid.position.set(1.5, 0.02, 0.5);
  scene.add(grid);

  // Model after the studio's own drawings of The Courtyard Villa: a trapezoid upper "frame"
  // (end walls lean outward), louvred street side, glazed garden side over a glass ground floor,
  // pool in the garden, hedge along the boundary.
  // Terrace, pool and entrance steps
  const L_TER = layer(0);
  box(L_TER, 32, 0.35, 26, 1, 0, 2, mTerrace, { accent: true });
  box(L_TER, 9.8, 0.06, 5.6, 5.6, 0.35, 8.2, mCoping, { cast: false });
  const water = box(L_TER, 9.2, 0.06, 5.0, 5.6, 0.37, 8.2, mWater, { cast: false });
  water.material = mWater;
  box(L_TER, 2.4, 0.14, 1.3, 3.0, 0.35, -5.4, mStep);
  box(L_TER, 2.4, 0.14, 1.3, 3.5, 0.35, -6.9, mStep);

  // Boundary walls (street and left side)
  const L_WALL = layer(0);
  box(L_WALL, 32, 1.6, 0.3, 1, 0.35, -10.85, mWall);
  box(L_WALL, 0.3, 1.6, 25.7, -14.85, 0.35, 2.15, mWall);

  // Ground level: two solid masses on the street, glass pavilion on the garden
  const L_GRD = layer(0.35);
  box(L_GRD, 4.4, 3.2, 3.1, -2.8, 0, -2.05, mWhite);
  box(L_GRD, 4.4, 3.2, 3.1, 3.8, 0, -2.05, mWhite);
  const glE = box(L_GRD, 2.2, 3.1, 0.06, 0.5, 0, -2.9, glass, { cast: false, edges: false });
  glE.renderOrder = 2;
  const gl1 = box(L_GRD, 11, 3.1, 3.5, 0.5, 0, 1.25, glass, { cast: false, edges: false });
  gl1.renderOrder = 2;
  for (let i = 0; i <= 8; i++) box(gl1, 0.06, 3.2, 0.08, -5.5 + i * (11 / 8), -1.6, 1.75, mFrame, { edges: false });
  [-2.6, -1.2, 0.2].forEach((x) => {
    const d = box(gl1, 0.05, 3.0, 1.25, x, -1.6, 2.25, mFrame, { edges: false, cast: false });
    d.rotation.y = 0.75;
  });

  // Upper level: the trapezoid frame
  const UP_Y = 0.35 + 3.2;
  const L_UP = layer(UP_Y);
  box(L_UP, 18, 0.35, 10, 0.5, 0, 0, mSlab);
  const LEAN = Math.atan(1 / 3.6);
  const endL = box(L_UP, 0.35, 3.3, 10, -8.92, 0.3, 0, mWhite);
  endL.rotation.z = LEAN;
  const endR = box(L_UP, 0.35, 3.3, 10, 9.92, 0.3, 0, mWhite);
  endR.rotation.z = -LEAN;
  const gl2 = box(L_UP, 17.6, 3.2, 0.06, 0.5, 0.35, 4.0, glass, { cast: false });
  gl2.renderOrder = 2;
  for (let i = 1; i < 8; i++) box(gl2, 0.06, 3.2, 0.08, -8.8 + i * 2.2, -1.6, 0, mFrame, { edges: false, cast: false });
  const rail = box(L_UP, 17.8, 1.0, 0.05, 0.5, 0.35, 4.7, glass, { cast: false });
  rail.renderOrder = 2;
  const gl3 = box(L_UP, 17.4, 3.2, 0.06, 0.5, 0.35, -3.7, glass, { cast: false, edges: false });
  gl3.renderOrder = 2;

  // Louvres on the street side (instanced) + their plan outlines
  const FIN_N = 52;
  const FIN_Z = -4.5;
  const finGeo = new BoxGeometry(0.07, 3.1, 0.42);
  const fins = new InstancedMesh(finGeo, mFin, FIN_N);
  fins.castShadow = true;
  fins.receiveShadow = true;
  L_UP.add(fins);
  const finX = (i) => -7.15 + i * 0.3;
  // all louvre outlines merged into one draw call
  const finEdgePos = new EdgesGeometry(finGeo).attributes.position.array;
  const merged = new Float32Array(finEdgePos.length * FIN_N);
  for (let i = 0; i < FIN_N; i++) {
    for (let j = 0; j < finEdgePos.length; j += 3) {
      const o = i * finEdgePos.length + j;
      merged[o] = finEdgePos[j] + finX(i);
      merged[o + 1] = finEdgePos[j + 1] + 0.35 + 1.6;
      merged[o + 2] = finEdgePos[j + 2] + FIN_Z;
    }
  }
  const finLineGeo = new BufferGeometry();
  finLineGeo.setAttribute('position', new Float32BufferAttribute(merged, 3));
  const finLines = new LineSegments(finLineGeo, lineMat);
  L_UP.add(finLines);
  const dummy = new Object3D();
  function setFins(explode) {
    for (let i = 0; i < FIN_N; i++) {
      const k = clamp(explode * 1.6 - (i / FIN_N) * 0.6);
      dummy.position.set(finX(i), 0.35 + 1.6, FIN_Z - ease(k) * 3.2);
      dummy.updateMatrix();
      fins.setMatrixAt(i, dummy.matrix);
    }
    fins.instanceMatrix.needsUpdate = true;
  }
  setFins(0);

  // Roof (the wide top edge of the trapezoid)
  const ROOF_Y = UP_Y + 3.6 - 0.4;
  const L_ROOF = layer(ROOF_Y);
  box(L_ROOF, 20, 0.4, 10, 0.5, 0, 0, mWhite, { accent: true });

  // Maquette planting: hedge along the right boundary, a few trees
  const L_TREE = layer(0);
  const trunkGeo = new CylinderGeometry(0.1, 0.14, 2.4, 8);
  const leafGeo = new IcosahedronGeometry(1.35, 4);
  const plant = (x, z, s, trunk) => {
    const t = new Mesh(trunkGeo, mTrunk);
    t.position.set(x, 0.35 + 1.2 * s * trunk, z);
    t.scale.set(s, s * trunk, s);
    t.castShadow = true;
    L_TREE.add(t);
    const c = new Mesh(leafGeo, mLeaf);
    c.position.set(x, 0.35 + (2.4 * trunk + 0.9) * s, z);
    c.scale.set(s, s * 0.9, s);
    c.castShadow = true;
    c.receiveShadow = true;
    L_TREE.add(c);
  };
  for (let z = -8; z <= 13.5; z += 1.55) plant(15.2, z, 0.42, 0.7);
  [[13.2, 13.4, 1.2], [12.6, 9.8, 0.95], [-12.2, -7.5, 0.9]].forEach(([x, z, sc]) => plant(x, z, sc, 1));

  const layers = [L_TER, L_WALL, L_GRD, L_UP, L_ROOF, L_TREE];

  /* ---------------- camera path ---------------- */
  const TGT_A = new Vector3(1.5, 3.4, 0);
  const keys = [
    { p: 0.00, t: [2.2, 5.0, 3.0], r: 58, th: -0.2, ph: 1.21 },  // garden view, as in the studio's drawing
    { p: 0.05, t: [2.2, 5.0, 3.0], r: 58, th: -0.2, ph: 1.21 },
    { p: 0.19, t: [1.0, 0.0, 1.8], r: 74, th: 0.02, ph: 0.10 },  // plan
    { p: 0.25, t: [1.0, 0.0, 1.8], r: 70, th: 0.10, ph: 0.13 },
    { p: 0.41, t: [0.5, 3.2, 0.5], r: 46, th: -0.78, ph: 1.22 }, // structure
    { p: 0.46, t: [0.5, 3.4, 0.5], r: 46, th: -0.70, ph: 1.20 },
    { p: 0.56, t: [0.5, 6.0, 0.5], r: 56, th: 0.62, ph: 1.12 },  // layers
    { p: 0.63, t: [0.5, 6.0, 0.5], r: 56, th: 0.76, ph: 1.14 },
    { p: 0.73, t: [0.8, 3.8, 2.0], r: 44, th: 0.38, ph: 1.32 },  // materials, garden and pool
    { p: 0.77, t: [0.8, 3.9, 2.0], r: 43, th: 0.48, ph: 1.37 },
    { p: 0.87, t: [0.5, 4.6, 0.0], r: 30, th: 2.30, ph: 1.50 },  // orbit to the louvred street corner, eye level
    { p: 1.00, t: [0.5, 4.6, 0.0], r: 29, th: 2.30, ph: 1.50 }
  ];
  const sph = new Spherical();
  const tgt = new Vector3();
  function cameraAt(p, out) {
    let i = 0;
    while (i < keys.length - 2 && p > keys[i + 1].p) i++;
    const a = keys[i], b = keys[i + 1];
    const k = ease(seg(p, a.p, b.p));
    out.t.set(lerp(a.t[0], b.t[0], k), lerp(a.t[1], b.t[1], k), lerp(a.t[2], b.t[2], k));
    out.r = lerp(a.r, b.r, k);
    out.th = lerp(a.th, b.th, k);
    out.ph = lerp(a.ph, b.ph, k);
    return out;
  }
  const cam = { t: new Vector3(), r: 0, th: 0, ph: 0 };

  /* ---------------- DOM ---------------- */
  const heroMark = document.getElementById('hero-mark-inner');
  const photo = root.querySelector('.cine-photo');
  const caps = Array.prototype.slice.call(root.querySelectorAll('.cine-cap'));
  const steps = Array.prototype.slice.call(root.querySelectorAll('.cine-steps li'));
  const labels = Array.prototype.slice.call(root.querySelectorAll('.cine-label'));
  const cue = root.querySelector('.cine-cue');
  const shade = root.querySelector('.cine-shade');
  const wipeEdge = root.querySelector('.cine-wipe');
  const capRanges = [[0.09, 0.12, 0.23, 0.26], [0.26, 0.29, 0.41, 0.44], [0.44, 0.47, 0.61, 0.64], [0.64, 0.67, 0.795, 0.825], [0.83, 0.855, 0.9, 0.915], [0.92, 0.95, 1.1, 1.2]];
  const labelAnchors = [
    { g: L_ROOF, v: new Vector3(10.5, 0.4, 5.0) },
    { g: L_UP, v: new Vector3(10.4, 1.9, 5.0) },
    { g: L_GRD, v: new Vector3(6.0, 1.6, 3.0) },
    { g: L_TER, v: new Vector3(10.5, 0.4, 10.9) }
  ];

  const setO = (el, v) => {
    const s = v < 0.002 ? '0' : v > 0.998 ? '1' : v.toFixed(3);
    if (el.__o !== s) { el.style.opacity = s; el.__o = s; }
  };

  // photo / slideshow are loaded lazily as the end of the story approaches
  const shots = Array.prototype.slice.call(root.querySelectorAll('.cine-shot-box')).map((box) => ({ box, img: box.querySelector('img'), name: box.dataset.name, tf: '' }));
  const shotN = root.querySelector('.cine-shot-n');
  const shotName = root.querySelector('.cine-shot-name');
  const shotBar = root.querySelector('.cine-shot-bar i');
  let photoLoaded = false;
  let covered = false;

  /* ---------------- state ---------------- */
  let target = 0, prog = 0, lastProg = -1;
  let mx = 0, my = 0, smx = 0, smy = 0;
  let w = 0, h = 0;
  let running = false, visible = true, raf = 0;
  const t0 = performance.now();
  let lastT = t0;
  const ENTRANCE = 3.4; // seconds

  function measure() {
    if (window.__cineJump) return;
    const r = root.getBoundingClientRect();
    const span = r.height - window.innerHeight;
    target = span > 0 ? clamp(-r.top / span) : 0;
  }
  function resize() {
    const nw = stage.clientWidth, nh = stage.clientHeight;
    // mobile toolbars resize the viewport while scrolling; the stage is 100lvh, so skip no-op resizes
    if (nw === w && nh === h) return;
    w = nw; h = nh;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the model comfortably framed on tall (phone) screens
    camera.fov = camera.aspect < 0.8 ? 46 : camera.aspect < 1.2 ? 38 : 30;
    // on wide screens, frame the building slightly right of centre so it clears the caption column
    if (camera.aspect > 1.2) camera.setViewOffset(w, h, -w * 0.065, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    lastProg = -1;
  }

  const tmpC = new Color();
  const v3 = new Vector3();

  // new scroll timeline -> the original story timeline (q): a faster 3D section, then a held
  // "Visualisation" stage that becomes a gallery of the villa, then the interiors
  const G0 = 0.53, G1 = 0.88;
  function toStory(P) {
    if (P < 0.48) return (P / 0.48) * 0.83;
    if (P < G0) return 0.83 + ((P - 0.48) / (G0 - 0.48)) * 0.065;
    if (P < G1) return 0.895;
    return 0.895 + ((P - G1) / (1 - G1)) * 0.105;
  }
  function apply(P, now) {
    const p = toStory(P);
    const g = seg(P, G0, G1); // gallery progress
    const te = clamp((now - t0) / 1000 / ENTRANCE); // entrance 0..1
    const ent = easeOut(te);

    // --- stage values ---
    const flatten = ease(seg(p, 0.06, 0.16)); // 0..1 collapse to plan
    const lines = band(p, 0.08, 0.16, 0.36, 0.45);
    const paper = band(p, 0.07, 0.15, 0.27, 0.38);
    const explode = band(p, 0.45, 0.56, 0.61, 0.70);
    const real = ease(seg(p, 0.64, 0.77));
    const photoO = seg(p, 0.83, 0.895);
    const toInteriors = seg(p, 0.905, 0.95);

    // --- rise (structure stage), staggered per layer ---
    const order = [0, 1, 2, 3, 4, 5];
    layers.forEach((g, idx) => {
      const r0 = 0.25 + order[idx] * 0.022;
      const rise = ease(seg(p, r0, r0 + 0.075));
      const f = p < 0.25 ? flatten : 1 - rise; // flattened amount
      const sY = lerp(1, 0.004, f);
      let y = lerp(g.userData.baseY, 0.03 + idx * 0.004, f);
      // exploded offsets
      const ex = ease(explode);
      if (g === L_ROOF) y += ex * 5.6;
      if (g === L_UP) y += ex * 3.0;
      if (g === L_GRD) y += ex * 0.9;
      if (g === L_TER) y -= ex * 1.2;
      if (g === L_WALL) y -= ex * 1.2;
      if (g === L_TREE) y -= ex * 1.2;
      g.scale.y = sY;
      g.position.y = y;
    });
    L_WALL.position.z = -ease(explode) * 2.5;
    setFins(ease(explode));
    gl1.position.z = 1.25 + ease(explode) * 2.6;
    gl2.position.z = 4.0 + ease(explode) * 1.8;
    rail.position.z = 4.7 + ease(explode) * 2.6;

    // trees fade away in the drawing
    L_TREE.visible = paper < 0.98;

    // --- materials: maquette -> real, paper overlay for drawing ---
    for (let i = 0; i < mats.length; i++) {
      const o = mats[i];
      tmpC.copy(o.maq).lerp(o.real, real).lerp(PAPER, paper);
      o.m.color.copy(tmpC);
    }
    glass.color.copy(GLASS_MAQ).lerp(GLASS_REAL, real);
    glass.opacity = lerp(lerp(0.5, 0.42, real), 0.08, paper);
    glass.roughness = lerp(0.08, 0.02, real);
    lineMat.opacity = lines;
    accentLineMat.opacity = lines;
    finLines.visible = lines > 0.01;
    grid.material.opacity = paper * 0.9;

    // --- background / light ---
    const sk = real * (1 - paper);
    skyTop.copy(SKY.hero[0]).lerp(SKY.paper[0], paper).lerp(SKY.real[0], sk);
    skyHor.copy(SKY.hero[1]).lerp(SKY.paper[1], paper).lerp(SKY.real[1], sk);
    scene.fog.color.copy(skyHor);
    hemi.color.copy(HEMI_SKY[0]).lerp(HEMI_SKY[1], real);
    hemi.groundColor.copy(HEMI_GND[0]).lerp(HEMI_GND[1], real);
    renderer.toneMappingExposure = 1 + 0.04 * real;

    // golden hour: the sun drops and swings slowly while the materials appear
    const az = lerp(-0.55, -0.95, real) + seg(p, 0.64, 0.84) * 0.35 + smx * 0.45;
    const elev = clamp(lerp(0.12, 0.45, ent) + paper * 0.7 - real * 0.15 + smy * 0.05, 0.1, 1.35);
    sun.position.set(
      1.5 + Math.cos(elev) * Math.sin(az) * 60,
      Math.sin(elev) * 60,
      Math.cos(elev) * Math.cos(az) * 60
    );
    sun.intensity = lerp(lerp(2.7, 3.4, real), 0.7, paper) * lerp(0.35, 1, ent);
    sun.color.copy(SUN_C[0]).lerp(SUN_C[1], real);
    hemi.intensity = lerp(1.2, 1.9, paper);

    // --- camera ---
    cameraAt(p, cam);
    const dolly = lerp(1.45, 1, ent);
    const fit = camera.aspect < 0.8 ? 1.32 : camera.aspect < 1.2 ? 1.12 : 1;
    // fog keeps its distance from the camera so phones and the entrance dolly stay crisp
    scene.fog.near = 55 * fit * dolly;
    scene.fog.far = 120 * fit * dolly;
    sph.set(cam.r * dolly * fit, clamp(cam.ph - smy * 0.05 * (1 - paper), 0.05, 1.53), cam.th + smx * 0.12 * (1 - paper) + (1 - ent) * 0.35);
    camera.position.setFromSpherical(sph).add(cam.t);
    camera.lookAt(cam.t);
    camera.updateMatrixWorld();

    // sky: align the gradient's horizon colour with the camera's true horizon so the fogged ground meets it seamlessly
    camera.getWorldDirection(hzn);
    hzn.y = 0;
    if (hzn.lengthSq() < 1e-6) hzn.set(0, 0, -1);
    hzn.normalize().multiplyScalar(300).add(camera.position);
    hzn.project(camera);
    const hy = Math.round(clamp((-hzn.y * 0.5 + 0.5) * 100, -60, 160) * 2) / 2;
    const css = 'linear-gradient(180deg,#' + skyTop.getHexString() + ' ' + (hy - 70) + '%,#' + skyHor.getHexString() + ' ' + hy + '%,#' + skyHor.getHexString() + ' 100%)';
    if (css !== skyCss) { canvas.style.background = css; skyCss = css; }

    // --- DOM overlays ---
    if (heroMark) setO(heroMark, 1 - seg(p, 0.015, 0.07));
    if (cue) setO(cue, (1 - seg(p, 0.0, 0.03)) * seg(te, 0.6, 1));
    caps.forEach((c, i) => {
      const r = capRanges[i];
      const o = band(p, r[0], r[1], r[2], r[3]);
      setO(c, o);
      const on = o > 0.02;
      if (c.__on !== on) { c.classList.toggle('is-on', on); c.__on = on; }
    });
    let active = -1;
    capRanges.forEach((r, i) => { if (p >= r[0] && p < r[3]) active = i; });
    steps.forEach((s, i) => s.classList.toggle('is-on', i === active));
    root.classList.toggle('is-dark', p > 0.82);
    root.classList.toggle('is-interiors', toInteriors > 0.5);
    root.classList.toggle('is-started', p > 0.02);
    if (shade) setO(shade, seg(p, 0.8, 0.86));
    if (photo) {
      const wipe = ease(photoO);
      const cp = 'inset(0% 0% 0% ' + ((1 - wipe) * 100).toFixed(2) + '%)';
      if (photo.__cp !== cp) { photo.style.clipPath = cp; photo.__cp = cp; }
      setO(photo, (wipe > 0 ? 1 : 0) * (1 - toInteriors));
      if (wipeEdge) {
        wipeEdge.style.transform = 'translate3d(' + ((1 - wipe) * w).toFixed(1) + 'px,0,0)';
        setO(wipeEdge, wipe > 0.001 && wipe < 0.999 ? 1 : 0);
      }
    }
    setO(canvas, 1 - toInteriors);
    covered = photoO >= 1 && toInteriors <= 0; // the photos hide the 3D completely

    // villa gallery: each shot dissolves in over the previous one and drifts slowly (near <-> far)
    const n = shots.length;
    let cur = 0;
    for (let i = 0; i < n; i++) {
      const el = shots[i];
      if (i > 0) setO(el.box, ease(seg(g, i / n - 0.06, i / n + 0.06)));
      if (g >= i / n) cur = i;
      const t = clamp((g - (i - 0.2) / n) / (1.4 / n));
      const zoomOut = i % 2 === 0;
      const sc = zoomOut ? lerp(1.14, 1.0, t) : lerp(1.0, 1.12, t);
      const tx = (i % 2 ? -1 : 1) * lerp(-2.2, 2.2, t);
      const tf = 'translate3d(' + tx.toFixed(2) + '%,0,0) scale(' + sc.toFixed(4) + ')';
      if (el.tf !== tf) { el.img.style.transform = tf; el.tf = tf; }
    }
    if (shotN && shotN.__cur !== cur) {
      shotN.__cur = cur;
      shotN.textContent = String(cur + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
      shotName.textContent = shots[cur].name;
      shotBar.style.transform = 'scaleX(' + ((cur + 1) / n).toFixed(3) + ')';
    }
    if (!photoLoaded && p > 0.45) {
      photoLoaded = true;
      shots.forEach((sh) => {
        if (sh.img.dataset.srcset) sh.img.srcset = sh.img.dataset.srcset;
        if (sh.img.dataset.src) sh.img.src = sh.img.dataset.src;
      });
    }

    // exploded-view labels
    const lo = explode;
    labels.forEach((el2, i) => {
      const a = labelAnchors[i];
      if (!a || lo < 0.01) { setO(el2, 0); return; }
      v3.copy(a.v);
      v3.y *= a.g.scale.y;
      v3.add(a.g.position);
      v3.project(camera);
      const x = (v3.x * 0.5 + 0.5) * w, y = (-v3.y * 0.5 + 0.5) * h;
      el2.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      setO(el2, clamp((lo - 0.15 - i * 0.08) / 0.4));
    });
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    measure();
    const k = 1 - Math.exp(-dt * 10);
    prog += (target - prog) * k;
    if (Math.abs(target - prog) < 0.00005) prog = target;
    smx += (mx - smx) * (1 - Math.exp(-dt * 2.6));
    smy += (my - smy) * (1 - Math.exp(-dt * 2.6));
    const entering = (now - t0) / 1000 < ENTRANCE + 0.2;
    const moving = Math.abs(mx - smx) > 0.0005 || Math.abs(my - smy) > 0.0005;
    const changed = prog !== lastProg || entering || moving;
    if (changed && visible) {
      const tA = performance.now();
      apply(prog, now);
      const tB = performance.now();
      if (!covered) renderer.render(scene, camera);
      if (stats) { stats.apply += tB - tA; stats.render += performance.now() - tB; stats.n++; stats.calls = renderer.info.render.calls; }
      lastProg = prog;
      adapt(now);
    }
    if (running) raf = requestAnimationFrame(frame);
  }
  // adaptive quality: if frames run slow while the story is moving, lower the resolution a step
  let slowN = 0, fastN = 0, lastAdapt = 0, lastFrameAt = 0;
  function adapt(now) {
    const ft = lastFrameAt ? now - lastFrameAt : 16;
    lastFrameAt = now;
    if (ft > 200) return; // ignore pauses between scroll bursts
    if (ft > 24) { slowN++; fastN = 0; } else if (ft < 14) { fastN++; slowN = Math.max(0, slowN - 1); }
    if (now - lastAdapt < 1200) return;
    if (slowN > 20 && dpr > 1) {
      dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      slowN = 0; lastAdapt = now;
    } else if (fastN > 120 && dpr < DPR_MAX) {
      dpr = Math.min(DPR_MAX, dpr + 0.25); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      fastN = 0; lastAdapt = now;
    }
  }
  function start() { if (!running) { running = true; lastT = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  /* ---------------- events ---------------- */
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (visible) start(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en) => {
      visible = en[0].isIntersecting;
      if (visible) start(); else stop();
    }, { rootMargin: '100px 0px' }).observe(root);
  }

  const skip = root.querySelector('.cine-skip');
  if (skip) skip.addEventListener('click', () => {
    const next = document.getElementById('after-cine');
    if (next) {
      next.scrollIntoView({ behavior: 'smooth' });
      const hd = next.querySelector('h2');
      if (hd) { hd.setAttribute('tabindex', '-1'); setTimeout(() => hd.focus({ preventScroll: true }), 900); }
    }
  });

  /* ---------------- entrance curtain ---------------- */
  const curtain = document.querySelector('.cine-curtain');
  if (curtain) {
    setTimeout(() => curtain.remove(), 2100);
  }

  const stats = /cine-debug/.test(location.search) ? (window.__cineStats = { apply: 0, render: 0, n: 0, calls: 0 }) : null;
  if (/cine-debug/.test(location.search)) window.__cineJump = (v) => { target = prog = v; lastProg = -1; };

  resize();
  measure();
  prog = target;
  de.classList.add('cine-live');
  // compile shaders off the critical path where the browser supports it, then start
  const go = () => { apply(prog, performance.now()); start(); };
  if (renderer.compileAsync) renderer.compileAsync(scene, camera).then(go, go); else go();
}

// let the page paint first, then build the 3D scene
if (document.documentElement.classList.contains('cine-ok')) {
  requestAnimationFrame(() => setTimeout(boot, 0));
}
