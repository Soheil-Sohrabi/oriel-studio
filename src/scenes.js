import * as THREE from 'three';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- hero: morphing iridescent blob ---------- */
const noise = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
i=mod289(i);vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}`;

export function heroBlob(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.z = 6;
  const uniforms = { t: { value: 0 }, mouse: { value: new THREE.Vector2() } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: noise + `
      uniform float t; uniform vec2 mouse; varying vec3 vN; varying vec3 vV; varying float vD;
      void main(){
        float d = snoise(normal*1.3 + vec3(t*.25, t*.18, mouse.x*.6)) * .32 + snoise(normal*3.2 - t*.3)*.06;
        vD = d;
        vec3 p = position + normal*d;
        vec4 mv = modelViewMatrix*vec4(p,1.);
        vV = -mv.xyz; vN = normalize(normalMatrix*(normal + vec3(d*.8)));
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 vN; varying vec3 vV; varying float vD;
      void main(){
        vec3 n = normalize(vN), v = normalize(vV);
        float fr = pow(1. - max(dot(n, v), 0.), 2.2);
        vec3 deep = vec3(.09,.03,.22), vio = vec3(.49,.3,1.), pink = vec3(1.,.62,.95), cyan = vec3(.45,.85,1.);
        vec3 irid = mix(mix(vio, cyan, .5+.5*sin(vD*9.+n.y*3.)), pink, .5+.5*cos(n.x*4.+vD*6.));
        vec3 col = mix(deep, irid, fr);
        float spec = pow(max(dot(reflect(-v, n), normalize(vec3(.4,.8,.6))), 0.), 40.);
        gl_FragColor = vec4(col + spec*.9, 1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 64), mat);
  scene.add(mesh);
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  let mx = 0, my = 0, raf, vis = true;
  const pm = e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; };
  addEventListener('pointermove', pm);
  const io = new IntersectionObserver(([e]) => (vis = e.isIntersecting)); io.observe(canvas);
  const clock = new THREE.Clock();
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!vis) return;
    const t = reduce ? 2 : clock.getElapsedTime();
    uniforms.t.value = t;
    uniforms.mouse.value.lerp(new THREE.Vector2(mx, my), 0.05);
    mesh.rotation.y += ((mx * 0.6) - mesh.rotation.y) * 0.04 + (reduce ? 0 : 0.002);
    mesh.rotation.x += ((my * 0.4) - mesh.rotation.x) * 0.04;
    renderer.render(scene, camera);
  };
  loop();
  return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', pm); renderer.dispose(); };
}

/* ---------- portfolio: many small scenes, one WebGL context ---------- */
const std = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, metalness: 0.1, clearcoat: 0.6, ...o });

const BUILDERS = {
  perfume() {
    const g = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.55, 4, 4, 4), std(0xe8d9ff, { transmission: 0.9, thickness: 0.6, roughness: 0.05, ior: 1.45, transparent: true, opacity: 0.85 }));
    const juice = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.42), std(0xb14cff, { roughness: 0.2, transparent: true, opacity: 0.75 }));
    juice.position.y = -0.15;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 24), std(0xd4af37, { metalness: 1, roughness: 0.25 }));
    neck.position.y = 0.74;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.42, 32), std(0x1a1325, { roughness: 0.4 }));
    cap.position.y = 1.03;
    g.add(juice, glass, neck, cap); g.position.y = -0.2; return g;
  },
  watch() {
    const g = new THREE.Group();
    const steel = std(0xd9d9e3, { metalness: 1, roughness: 0.18 });
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.13, 32, 96), steel));
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.08, 64), std(0x150b2e, { roughness: 0.3 }));
    face.rotation.x = Math.PI / 2; g.add(face);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, i % 3 ? 0.1 : 0.18, 0.02), steel);
      const a = i / 12 * Math.PI * 2; m.position.set(Math.sin(a) * 0.68, Math.cos(a) * 0.68, 0.06); m.rotation.z = -a; g.add(m);
    }
    const hand = (l, w, c) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.02), std(c, { metalness: .6 })); h.geometry.translate(0, l / 2, 0); h.position.z = 0.08; g.add(h); return h; };
    const hh = hand(0.4, 0.05, 0xffffff), mh = hand(0.6, 0.035, 0xffffff), sh = hand(0.66, 0.015, 0xa66bff);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 16), steel); crown.rotation.z = Math.PI / 2; crown.position.x = 1.02; g.add(crown);
    g.userData.tick = () => { const d = new Date(); sh.rotation.z = -d.getSeconds() / 60 * Math.PI * 2; mh.rotation.z = -d.getMinutes() / 60 * Math.PI * 2; hh.rotation.z = -(d.getHours() % 12 + d.getMinutes() / 60) / 12 * Math.PI * 2; };
    return g;
  },
  headphones() {
    const g = new THREE.Group();
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 16, 64, Math.PI), std(0xf4f0ff, { roughness: 0.5 }));
    band.position.y = 0.05; g.add(band);
    for (const s of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 48), std(0xf4f0ff, { roughness: 0.45 }));
      cup.rotation.z = Math.PI / 2; cup.position.set(s * 0.88, -0.35, 0);
      const pad = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 16, 48), std(0x7c4dff, { roughness: 0.9, clearcoat: 0 }));
      pad.rotation.y = Math.PI / 2; pad.position.set(s * 0.72, -0.35, 0);
      g.add(cup, pad);
    }
    return g;
  },
  arches() {
    const g = new THREE.Group();
    const stone = std(0xefe6ff, { roughness: 0.85, clearcoat: 0 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(3, 0.08, 2), std(0x2a1b52, { roughness: 0.6 })); floor.position.y = -0.9; g.add(floor);
    for (let i = 0; i < 4; i++) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 12, 32, Math.PI), stone);
      arch.position.set(-1.05 + i * 0.7, 0.2, -0.3);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1, 0.18), stone); l.position.set(arch.position.x - 0.42, -0.35, -0.3);
      g.add(arch, l);
    }
    const last = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1, 0.18), stone); last.position.set(1.47, -0.35, -0.3); g.add(last);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.28, 48, 48), std(0xa66bff, { metalness: 0.9, roughness: 0.15 }));
    sphere.position.set(0.2, -0.6, 0.45); g.add(sphere);
    g.scale.setScalar(0.9); return g;
  },
  creature() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 0.5, 16, 48), std(0x9b6bff, { roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0xffc6ff) }));
    g.add(body);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 32), std(0xffffff, { roughness: 0.1 }));
      eye.position.set(s * 0.24, 0.35, 0.52);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 24), std(0x120a24, { roughness: 0.05 }));
      pupil.position.set(s * 0.24, 0.35, 0.67);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 24), std(0x9b6bff, { roughness: 0.55 }));
      ear.position.set(s * 0.38, 1.05, 0); ear.rotation.z = -s * 0.35;
      g.add(eye, pupil, ear);
    }
    g.userData.tick = t => { g.position.y = Math.abs(Math.sin(t * 2.2)) * 0.18 - 0.1; g.scale.y = 1 - Math.max(0, 0.05 - Math.abs(Math.sin(t * 2.2)) * 0.2); };
    return g;
  },
  knot() {
    const m = new THREE.Mesh(new THREE.TorusKnotGeometry(0.7, 0.24, 220, 32, 2, 3), std(0xffffff, { metalness: 1, roughness: 0.08, iridescence: 1, iridescenceIOR: 1.6 }));
    return m;
  },
};

export function gallery(canvas, getItems, topInset) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setScissorTest(true);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // procedural studio environment for reflections
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 32), new THREE.MeshBasicMaterial({ color: 0x1a0f3a, side: THREE.BackSide })));
  [[0xffffff, [3, 4, 2], 2.5], [0xb48cff, [-4, 1, -2], 2], [0x7fd8ff, [0, -3, 4], 1.4]].forEach(([c, p, s]) => {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 2), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    l.position.set(...p); l.lookAt(0, 0, 0); envScene.add(l);
  });
  const env = pm.fromScene(envScene, 0.04).texture;

  const views = new Map();
  function viewFor(el) {
    if (views.has(el)) return views.get(el);
    const scene = new THREE.Scene(); scene.environment = env;
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2, 3, 4); scene.add(key, new THREE.AmbientLight(0x6a4cff, 0.5));
    const obj = BUILDERS[el.dataset.scene](); scene.add(obj);
    const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 50); cam.position.set(0, 0.3, 5); cam.lookAt(0, 0, 0);
    const v = { scene, obj, cam, spin: 0.004 };
    el.addEventListener('pointerenter', () => (v.spin = 0.02));
    el.addEventListener('pointerleave', () => (v.spin = 0.004));
    views.set(el, v); return v;
  }

  let raf;
  const clock = new THREE.Clock();
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
    renderer.setScissor(0, 0, w, h); renderer.clear();
    const t = clock.getElapsedTime(), top = topInset();
    for (const el of getItems()) {
      const r = el.getBoundingClientRect();
      if (r.bottom < top || r.top > h || r.right < 0 || r.left > w || !r.width) continue;
      const v = viewFor(el);
      if (!reduce) { v.obj.rotation.y += v.spin; v.obj.userData.tick?.(t); }
      else v.obj.userData.tick?.(t);
      v.cam.aspect = r.width / r.height; v.cam.updateProjectionMatrix();
      const y = h - r.bottom;
      renderer.setViewport(r.left, y, r.width, r.height);
      const clipTop = Math.max(r.top, top);
      renderer.setScissor(r.left, y, r.width, Math.max(0, r.bottom - clipTop));
      renderer.render(v.scene, v.cam);
    }
  };
  loop();
  return () => { cancelAnimationFrame(raf); renderer.dispose(); };
}
