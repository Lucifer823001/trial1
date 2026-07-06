/* ============================================================
   3D Sneaker — procedural stylized trainer (Three.js r128)
   Exposes: window.GLMBShoe.setColorway(name)
   ============================================================ */
(function () {
  if (typeof THREE === "undefined") {
    console.warn("Three.js not loaded — 3D shoe disabled.");
    return;
  }

  // Fallback 3D colorways, tuned to match the real Gully Labs shoes (used only until photos load)
  const COLORWAYS = {
    "Meadow": { upper:"#3f7a43", upper2:"#e9e2c8", mid:"#3f7a43", sole:"#caa46a", toe:"#3f7a43", laces:"#cbb98f", accent:"#e9e2c8" },
    "Bone":   { upper:"#e9e2d1", upper2:"#f6f1e6", mid:"#caa46a", sole:"#b8925a", toe:"#ddd3bd", laces:"#f2ede1", accent:"#c9a36a" },
    "Bloom":  { upper:"#6d1f35", upper2:"#f2ede1", mid:"#e9e2d1", sole:"#b8925a", toe:"#4d1424", laces:"#f2ede1", accent:"#8a2b45" },
    "Ember":  { upper:"#e8590c", upper2:"#f0e4d8", mid:"#141414", sole:"#0d0d0d", toe:"#c2470a", laces:"#e8a06c", accent:"#9bb4a0" }
  };

  const instances = [];

  /* ---------- Real 3D assets (CDN, licensed; procedural versions remain as fallback) ---------- */
  const REAL_SHOE_URL = "https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Models@master/2.0/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb";
  const SOLDIER_URL = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/models/gltf/Soldier.glb";

  let realShoeP = null, soldierP = null;
  function loadRealShoe() {
    if (!THREE.GLTFLoader) return Promise.reject(new Error("GLTFLoader missing"));
    if (!realShoeP) realShoeP = new Promise((res, rej) => new THREE.GLTFLoader().load(REAL_SHOE_URL, g => res(g.scene), undefined, rej));
    return realShoeP;
  }
  function loadSoldier() {
    if (!THREE.GLTFLoader) return Promise.reject(new Error("GLTFLoader missing"));
    if (!soldierP) soldierP = new Promise((res, rej) => new THREE.GLTFLoader().load(SOLDIER_URL, g => res(g), undefined, rej));
    return soldierP;
  }

  // Clone a glb scene with per-instance materials, classify materials into parts,
  // auto-scale to ~3.9 units long and rest the sole at groundY.
  function prepareRealShoe(template, groundY) {
    const model = template.clone(true);
    const parts = { laces: [], sole: [], upper: [] };
    model.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.material = o.material.clone();
      const n = ((o.material.name || "") + " " + (o.name || "")).toLowerCase();
      if (n.includes("lace")) parts.laces.push(o.material);
      else if (n.includes("sole") || n.includes("heel")) parts.sole.push(o.material);
      else parts.upper.push(o.material);
    });
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const s = 3.9 / Math.max(size.x, size.y, size.z);
    model.scale.setScalar(s);
    const box2 = new THREE.Box3().setFromObject(model);
    const c = box2.getCenter(new THREE.Vector3());
    model.position.x -= c.x;
    model.position.z -= c.z;
    model.position.y += groundY - box2.min.y;
    const g = new THREE.Group();
    g.add(model);
    g.rotation.y = -0.5;
    g.userData.glbParts = parts;
    return g;
  }

  function soleShape() {
    const L = 2.0, W = 0.72;
    const s = new THREE.Shape();
    s.moveTo(-L, -W * 0.7);
    s.quadraticCurveTo(-L - 0.25, 0, -L, W * 0.7);
    s.quadraticCurveTo(-L * 0.3, W, 0.4, W * 0.95);
    s.quadraticCurveTo(L * 0.78, W * 1.02, L * 0.98, W * 0.42);
    s.quadraticCurveTo(L + 0.2, 0, L * 0.98, -W * 0.42);
    s.quadraticCurveTo(L * 0.78, -W * 1.02, 0.4, -W * 0.95);
    s.quadraticCurveTo(-L * 0.3, -W, -L, -W * 0.7);
    return s;
  }

  // Side silhouette of the sneaker upper (reads far more like a shoe than blended spheres)
  function upperProfileShape() {
    const p = [
      [-1.72, 0.02], [-1.82, 0.62], [-1.58, 1.24], [-1.14, 1.4], [-0.8, 1.06],
      [-0.5, 1.16], [0.12, 0.88], [0.92, 0.62], [1.56, 0.48], [1.98, 0.28], [1.92, 0.02]
    ];
    const s = new THREE.Shape();
    s.moveTo(p[0][0], p[0][1]);
    s.splineThru(p.slice(1).map(a => new THREE.Vector2(a[0], a[1])));
    s.lineTo(p[0][0], p[0][1]);
    return s;
  }

  function extrudedSole(depth, bevel, mat) {
    const geo = new THREE.ExtrudeGeometry(soleShape(), {
      depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, steps: 1
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;   // lay flat: thickness -> +Y downward
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  function ellipsoid(rx, ry, rz, mat, seg) {
    const g = new THREE.SphereGeometry(1, seg || 40, seg || 30);
    const m = new THREE.Mesh(g, mat);
    m.scale.set(rx, ry, rz);
    m.castShadow = true;
    return m;
  }

  function buildShoe(cw) {
    const group = new THREE.Group();
    const swap = {}; // material references for colorway swapping

    const mkMat = (hex, rough, metal, emis) => new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex), roughness: rough, metalness: metal || 0,
      emissive: emis ? new THREE.Color(hex) : 0x000000, emissiveIntensity: emis || 0
    });

    swap.sole   = mkMat(cw.sole, 0.9, 0.0);
    swap.mid    = mkMat(cw.mid, 0.45, 0.05, 0.18);
    swap.upper  = mkMat(cw.upper, 0.55, 0.08);
    swap.upper2 = mkMat(cw.upper2, 0.6, 0.05);
    swap.toe    = mkMat(cw.toe, 0.5, 0.1);
    swap.laces  = mkMat(cw.laces, 0.6, 0.0);
    swap.accent = mkMat(cw.accent, 0.4, 0.2, 0.25);

    // --- Outsole + midsole ---
    const outsole = extrudedSole(0.34, 0.09, swap.sole);
    outsole.position.y = 0.34;
    group.add(outsole);

    const midsole = extrudedSole(0.3, 0.08, swap.mid);
    midsole.scale.set(0.99, 0.99, 1);
    midsole.position.y = 0.62;
    group.add(midsole);

    // baseline where the upper sits on the midsole
    const baseY = 0.58;

    // --- Upper: extruded side-profile (recognisable sneaker shape) ---
    const upperW = 1.24;
    const upperGeo = new THREE.ExtrudeGeometry(upperProfileShape(), {
      depth: upperW, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.16, bevelSegments: 6, steps: 1
    });
    upperGeo.translate(0, 0, -upperW / 2);
    const upper = new THREE.Mesh(upperGeo, swap.upper);
    upper.castShadow = true;
    upper.position.y = baseY;
    group.add(upper);

    // toe cap (front third, different tone)
    const toeCap = ellipsoid(0.5, 0.42, 0.66, swap.toe);
    toeCap.position.set(1.62, baseY + 0.24, 0);
    group.add(toeCap);

    // heel counter (rear panel accent tone)
    const heelCounter = ellipsoid(0.34, 0.62, 0.68, swap.upper2);
    heelCounter.position.set(-1.62, baseY + 0.78, 0);
    group.add(heelCounter);

    // --- Ankle collar + dark opening (sits in the profile dip) ---
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.14, 16, 40), swap.upper2);
    collar.rotation.x = Math.PI / 2.2;
    collar.rotation.z = -0.34;
    collar.position.set(-0.98, baseY + 1.12, 0);
    collar.castShadow = true;
    group.add(collar);
    const holeMat = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 1 });
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.33, 32), holeMat);
    hole.rotation.x = -Math.PI / 2.2;
    hole.rotation.z = -0.34;
    hole.position.set(-0.98, baseY + 1.11, 0);
    group.add(hole);

    // --- Tongue ---
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.5), swap.upper2);
    tongue.rotation.z = 0.72;
    tongue.position.set(-0.5, baseY + 0.92, 0);
    tongue.castShadow = true;
    group.add(tongue);

    // --- Laces across the instep ---
    for (let i = 0; i < 5; i++) {
      const x = -0.78 + i * 0.26;
      const yy = baseY + 0.9 - i * 0.11;
      const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.46, 12), swap.laces);
      lace.rotation.x = Math.PI / 2;
      lace.position.set(x, yy, 0);
      lace.castShadow = true;
      group.add(lace);
      [-0.24, 0.24].forEach(z => {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), swap.accent);
        e.position.set(x, yy - 0.02, z);
        group.add(e);
      });
    }

    // --- Side accent swoosh (both sides) ---
    function swoosh(zSide) {
      const pts = [
        new THREE.Vector3(-1.2, baseY + 0.1, zSide),
        new THREE.Vector3(-0.4, baseY + 0.02, zSide + 0.02 * Math.sign(zSide)),
        new THREE.Vector3(0.5, baseY + 0.35, zSide),
        new THREE.Vector3(1.35, baseY + 0.55, zSide - 0.02 * Math.sign(zSide))
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      const tg = new THREE.TubeGeometry(curve, 40, 0.09, 10, false);
      const t = new THREE.Mesh(tg, swap.accent);
      t.castShadow = true;
      group.add(t);
    }
    swoosh(0.66);
    swoosh(-0.66);

    // --- Heel tab ---
    const tabGeo = new THREE.BoxGeometry(0.12, 0.3, 0.38);
    const tab = new THREE.Mesh(tabGeo, swap.accent);
    tab.position.set(-1.82, baseY + 1.02, 0);
    group.add(tab);

    // --- Branding chip on side ---
    const chipGeo = new THREE.BoxGeometry(0.5, 0.16, 0.02);
    [0.67, -0.67].forEach(z => {
      const chip = new THREE.Mesh(chipGeo, swap.mid);
      chip.position.set(-0.2, baseY + 0.35, z);
      group.add(chip);
    });

    group.userData.swap = swap;
    // center-ish & lift
    group.position.y = -0.55;
    return group;
  }

  /* ---------- Environment: running track + gym props (showcase mode) ---------- */
  function makeTrackTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#8a3324";                       // terracotta track
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(255,255,255,.85)";
    g.lineWidth = 6;
    for (let i = 0; i <= 4; i++) {                 // lane lines
      g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    }
    g.setLineDash([40, 28]);                       // dashed centres
    g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,.35)";
    for (let i = 0; i < 4; i++) {
      g.beginPath(); g.moveTo(i * 128 + 64, 0); g.lineTo(i * 128 + 64, 512); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 6);
    return tex;
  }

  function buildBarbell() {
    const g = new THREE.Group();
    const barMat = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: .35, metalness: .8 });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: .6 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 12), barMat);
    bar.rotation.z = Math.PI / 2; g.add(bar);
    [-1.35, -1.15, 1.15, 1.35].forEach(x => {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24), plateMat);
      plate.rotation.z = Math.PI / 2; plate.position.x = x; g.add(plate);
    });
    return g;
  }

  // Canvas-drawn label for our collab supplement jars
  function makeMBLabelTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#c8622f"; g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#14110c"; g.fillRect(0, 96, 256, 32);
    g.fillStyle = "#ffffff";
    g.font = "900 44px Arial"; g.textAlign = "center";
    g.fillText("MB", 128, 58);
    g.font = "700 20px Arial";
    g.fillText("GL × MB FUEL", 128, 88);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function buildJar(labelTex) {
    const jar = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.72, 24),
      new THREE.MeshStandardMaterial({ map: labelTex, roughness: .45 })
    );
    jar.add(body);
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.16, 24),
      new THREE.MeshStandardMaterial({ color: 0x14110c, roughness: .35 })
    );
    lid.position.y = 0.44; jar.add(lid);
    return jar;
  }

  function buildEnvironment(scene) {
    const env = { props: [] };
    // (no 3D floor — a real photo scene sits behind the canvas)
    // glowing gate rings receding into the distance
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xc8622f, emissive: 0xc8622f, emissiveIntensity: .55, roughness: .4 });
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6 + i * 0.12, 0.06, 10, 40), ringMat);
      ring.position.set(0, 1.1, -4 - i * 5);
      scene.add(ring); env.props.push({ mesh: ring, kind: "ring", i });
    }
    // barbells flanking the stage
    const b1 = buildBarbell(); b1.position.set(-3.4, -1.05, -2.2); b1.rotation.y = 0.5; scene.add(b1);
    const b2 = buildBarbell(); b2.position.set(3.5, -1.05, -3.0); b2.rotation.y = -0.4; scene.add(b2);
    // floating dumbbells that tumble slowly
    const dm = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: .5 });
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Group();
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 10), dm);
      h.rotation.z = Math.PI / 2; d.add(h);
      [-0.3, 0.3].forEach(x => { const w = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), dm); w.position.x = x; d.add(w); });
      d.position.set(i === 0 ? -2.4 : i === 1 ? 2.6 : -1.6, 1.6 + i * 0.7, -3 - i * 2);
      scene.add(d); env.props.push({ mesh: d, kind: "dumbbell", i });
    }
    // floating MuscleBlaze supplement jars orbiting near the shoe
    const labelTex = makeMBLabelTexture();
    const jarSpots = [[-2.2, 0.7, -1.2], [2.4, 1.5, -2.0], [-1.4, 2.2, -3.2], [1.6, 0.4, -0.8]];
    jarSpots.forEach((p, i) => {
      const jar = buildJar(labelTex);
      jar.position.set(p[0], p[1], p[2]);
      jar.rotation.z = (i % 2 ? -1 : 1) * 0.12;
      scene.add(jar);
      env.props.push({ mesh: jar, kind: "jar", i, baseY: p[1] });
    });
    return env;
  }

  /* ---------- Stylized runner mannequin (try-on mode) ---------- */
  // r128 has no CapsuleGeometry — build one from a cylinder + two sphere caps
  function capsule(r, len, mat) {
    const grp = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), mat);
    grp.add(cyl);
    [len / 2, -len / 2].forEach(y => {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
      cap.position.y = y; grp.add(cap);
    });
    return grp;
  }

  function buildRunner(shoeCw) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b2620, roughness: .6 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb98a68, roughness: .55 });
    const kitMat = new THREE.MeshStandardMaterial({ color: 0xc8622f, roughness: .5 });     // MB orange vest

    const torso = capsule(0.42, 0.9, kitMat);
    torso.position.y = 1.85; g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 16), skinMat);
    head.position.y = 2.85; g.add(head);

    const mkLimb = (len, r, mat) => capsule(r, len, mat);
    const parts = {};
    ["L", "R"].forEach(side => {
      const s = side === "L" ? 1 : -1;
      // arm pivot at shoulder
      const armPivot = new THREE.Group(); armPivot.position.set(s * 0.55, 2.35, 0);
      const arm = mkLimb(0.75, 0.12, skinMat); arm.position.y = -0.5; armPivot.add(arm);
      g.add(armPivot); parts["arm" + side] = armPivot;
      // leg pivot at hip
      const legPivot = new THREE.Group(); legPivot.position.set(s * 0.24, 1.25, 0);
      const leg = mkLimb(0.95, 0.15, bodyMat); leg.position.y = -0.62; legPivot.add(leg);
      // shoe on the foot
      const shoe = buildShoe(shoeCw);
      shoe.scale.set(0.28, 0.28, 0.28);
      shoe.position.set(0.1, -1.32, 0);
      shoe.rotation.y = Math.PI / 2;
      legPivot.add(shoe);
      g.add(legPivot); parts["leg" + side] = legPivot; parts["shoe" + side] = shoe;
    });
    g.userData.parts = parts;
    return g;
  }

  function createScene(canvas, opts) {
    opts = opts || {};
    const cw = COLORWAYS[opts.colorway || "Meadow"] || COLORWAYS[Object.keys(COLORWAYS)[0]];

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(1.6, 1.35, 7.4);

    // Lights
    scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1a20, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(5, 8, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1; key.shadow.camera.far = 30;
    key.shadow.camera.left = -6; key.shadow.camera.right = 6;
    key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
    scene.add(key);
    const rim = new THREE.SpotLight(new THREE.Color(cw.accent), 0.9, 30, Math.PI / 5, 0.5);
    rim.position.set(-6, 4, -4);
    scene.add(rim);
    const fill = new THREE.PointLight(new THREE.Color(cw.mid), 0.4, 20);
    fill.position.set(-3, 1, 5);
    scene.add(fill);

    // Contact shadow plane
    const shadowTex = makeRadialShadow();
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.55, depthWrite: false });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.56;
    scene.add(shadowPlane);

    // Shoe
    let shoe = buildShoe(cw);
    shoe.rotation.y = -0.5;
    scene.add(shoe);

    // Optional: animated environment (track + gym) with the shoe hovering mid-air
    let env = null;
    if (opts.env) {
      env = buildEnvironment(scene);
      shoe.position.y = 0.35;                       // lift into the air (bob animates around this)
      camera.position.set(0.8, 1.15, 8.2);          // step back so the track reads behind the shoe
      scene.fog = new THREE.Fog(0x0d0a06, 10, 34);  // fade the track into the dark backdrop
    }

    // Optional: try-on mannequin (customizer) — hidden until enabled
    let runner = null, runnerSwaps = [];
    if (opts.tryon) {
      runner = buildRunner(cw);
      runner.visible = false;
      runner.position.y = -1.3;
      scene.add(runner);
      runnerSwaps = [runner.userData.parts.shoeL.userData.swap, runner.userData.parts.shoeR.userData.swap];
    }

    // Controls
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableZoom = !!opts.zoom;
    controls.minDistance = 6; controls.maxDistance = 9.5;
    controls.minPolarAngle = Math.PI * 0.30;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.autoRotate = true;
    controls.autoRotateSpeed = opts.autoSpeed || 1.2;
    controls.target.set(0, 0.15, 0);
    // pause auto-rotate while dragging, resume after
    controls.addEventListener("start", () => { controls.autoRotate = false; });
    controls.addEventListener("end", () => { setTimeout(() => (controls.autoRotate = true), 1800); });

    const inst = {
      renderer, scene, camera, controls, canvas,
      get shoe() { return shoe; },
      rim, env,
      custom: !!opts.custom,          // custom instances ignore the global colorway sync
      bob: !!opts.env,                // hover in the air in environment mode
      baseY: opts.env ? 0.35 : shoe.position.y,
      runner,
      soldier: null, mixer: null,
      tryonActive: false,
      lastCw: cw,
      // procedural material sets still in play (fallback shoe + mannequin/soldier mini-shoes)
      allSwaps() {
        const out = [];
        if (shoe.userData.swap) out.push(shoe.userData.swap);
        return out.concat(runnerSwaps);
      },
      glbParts() { return shoe.userData.glbParts || null; },
      setColorway(cwObj) {
        this.lastCw = cwObj;
        this.allSwaps().forEach(s => {
          s.sole.color.set(cwObj.sole);
          s.mid.color.set(cwObj.mid); s.mid.emissive.set(cwObj.mid);
          s.upper.color.set(cwObj.upper);
          s.upper2.color.set(cwObj.upper2);
          s.toe.color.set(cwObj.toe);
          s.laces.color.set(cwObj.laces);
          s.accent.color.set(cwObj.accent); s.accent.emissive.set(cwObj.accent);
        });
        const gp = this.glbParts();
        if (gp) {
          gp.upper.forEach(m => m.color.set(cwObj.upper));
          gp.laces.forEach(m => m.color.set(cwObj.laces));
          gp.sole.forEach(m => m.color.set(cwObj.sole));
        }
        rim.color.set(cwObj.accent);
      },
      // recolor a single part (customizer): part ∈ upper|mid|sole|laces|toe|accent
      setPart(part, hex) {
        this.allSwaps().forEach(s => {
          if (!s[part]) return;
          s[part].color.set(hex);
          if (s[part].emissive && (part === "mid" || part === "accent")) s[part].emissive.set(hex);
        });
        const gp = this.glbParts();
        if (gp) {
          const list = part === "laces" ? gp.laces : part === "sole" ? gp.sole : gp.upper;
          list.forEach(m => m.color.set(hex));
        }
      },
      // swap the procedural shoe for the loaded real model (keeps position mode)
      useRealShoe(template) {
        const wasVisible = shoe.visible;
        const real = prepareRealShoe(template, opts.env ? -0.35 : -0.55);
        if (opts.env) real.position.y = this.baseY;
        scene.remove(shoe);
        shoe = real;
        shoe.visible = wasVisible;
        scene.add(shoe);
        this.setColorway(this.lastCw);
        // let the UI adapt (e.g. the Custom Lab swaps to whole-shoe tint controls)
        window.dispatchEvent(new CustomEvent("glmb:realshoe", { detail: { inst: this } }));
      },
      // upgrade mannequin to the animated Soldier (called lazily on first try-on)
      useSoldier(gltf) {
        if (this.soldier) return;
        const s = gltf.scene;
        s.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
        s.scale.setScalar(1.9);
        s.position.y = -1.35;
        s.rotation.y = Math.PI;                       // face the camera
        this.mixer = new THREE.AnimationMixer(s);
        const run = gltf.animations.find(a => /run/i.test(a.name)) || gltf.animations[0];
        if (run) this.mixer.clipAction(run).play();
        this.soldier = s;
        s.visible = this.tryonActive;
        scene.add(s);
        if (runner) runner.visible = false;           // retire the stick mannequin
      },
      // toggle between solo shoe and try-on
      setTryon(on) {
        this.tryonActive = !!on;
        shoe.visible = !on;
        if (this.soldier) {
          this.soldier.visible = !!on;
        } else if (on) {
          // prefer the realistic runner; fall back to the mannequin if it can't load
          const self = this;
          loadSoldier().then(g => self.useSoldier(g))
            .catch(() => { if (runner) runner.visible = self.tryonActive; });
          if (runner) runner.visible = true;          // show something immediately while loading
        } else if (runner) {
          runner.visible = false;
        }
        controls.target.set(0, on ? 1.0 : 0.15, 0);
        controls.minDistance = on ? 5 : 6;
      }
    };
    // real shoe upgrade (async; procedural stays if offline)
    if (opts.realShoe) loadRealShoe().then(t => inst.useRealShoe(t)).catch(() => {});

    function resize() {
      const w = canvas.clientWidth || canvas.offsetWidth;
      const h = canvas.clientHeight || canvas.offsetHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
    window.addEventListener("resize", resize);

    instances.push(inst);
    return inst;
  }

  function makeRadialShadow() {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, "rgba(0,0,0,0.9)");
    g.addColorStop(0.5, "rgba(0,0,0,0.35)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  // single animation loop for all instances
  const clock = new THREE.Clock();
  let lastT = 0;
  function tick() {
    requestAnimationFrame(tick);
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, t - lastT); lastT = t;
    for (const i of instances) {
      if (i.mixer) i.mixer.update(dt);   // soldier run cycle (cheap; runs even if canvas hidden briefly)
      if (i.canvas.offsetParent === null) continue;   // skip hidden canvases (photo mode) — saves GPU
      // hovering shoe (environment mode)
      if (i.bob && i.shoe.visible) {
        i.shoe.position.y = i.baseY + Math.sin(t * 1.6) * 0.16;
        i.shoe.rotation.z = Math.sin(t * 0.9) * 0.04;
      }
      // animated environment: pulsing gate rings, tumbling dumbbells, bobbing MB jars
      if (i.env) {
        for (const p of i.env.props) {
          if (p.kind === "ring") {
            p.mesh.material.emissiveIntensity = 0.4 + 0.3 * Math.sin(t * 2 + p.i * 1.1);
            p.mesh.position.z += 0.045;
            if (p.mesh.position.z > 2) p.mesh.position.z = -24;   // recycle to the horizon
          } else if (p.kind === "dumbbell") {
            p.mesh.rotation.x = t * (0.4 + p.i * 0.15);
            p.mesh.rotation.y = t * 0.3;
            p.mesh.position.y += Math.sin(t * 1.2 + p.i * 2) * 0.0025;
          } else if (p.kind === "jar") {
            p.mesh.position.y = p.baseY + Math.sin(t * 1.1 + p.i * 1.7) * 0.22;
            p.mesh.rotation.y = t * 0.5 + p.i;
          }
        }
      }
      // jogging mannequin (try-on mode)
      if (i.runner && i.runner.visible) {
        const P = i.runner.userData.parts, sw = Math.sin(t * 6);
        P.legL.rotation.x = sw * 0.75;
        P.legR.rotation.x = -sw * 0.75;
        P.armL.rotation.x = -sw * 0.6;
        P.armR.rotation.x = sw * 0.6;
        i.runner.position.y = -1.3 + Math.abs(Math.cos(t * 6)) * 0.1;   // running bounce
      }
      i.controls.update();
      i.renderer.render(i.scene, i.camera);
    }
  }
  tick();

  // Public API
  window.GLMBShoe = {
    COLORWAYS,
    create: createScene,
    _instances: instances,   // debug/testing handle
    setColorway(name) {
      const cw = COLORWAYS[name];
      if (!cw) return;
      instances.forEach(i => { if (!i.custom) i.setColorway(cw); });
    }
  };
})();
