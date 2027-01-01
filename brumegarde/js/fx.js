/* Ciel, lumière, poussière, débris, éclats d'ambre et ondes de choc. */
const Fx = (() => {
  let scene, sky, skyU, sun, hemi, mist, dust, dustG, debris, shards, glowTex;
  const rings = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V3(), Sc = V3(), E = new THREE.Euler();
  const ND = 320, NB = 130, NS = 200;
  const dustP = [...Array(ND)].map(() => ({ life: 0 })), deb = [...Array(NB)].map(() => ({ life: 0 })), shr = [...Array(NS)].map(() => ({ life: 0 }));
  let di = 0, bi = 0, si = 0;

  /* Les heures du jeu : fin d'après-midi, crépuscule, nuit, aube. */
  const HOURS = [
    { top: '#3f8fc4', hor: '#ffdca6', fog: '#f3cfa4', sun: '#ffe0ab', si: 3.5, hs: '#bfe0f2', hg: '#b58a78', hi: 1.75, el: .62, az: 2.5, night: 0, mist: '#fbe3c4' },
    { top: '#3a4d94', hor: '#ff9f78', fog: '#d98f86', sun: '#ffa06a', si: 3.1, hs: '#b3a5e0', hg: '#8c5a68', hi: 1.7, el: .27, az: 2.2, night: .62, mist: '#f0aa98' },
    { top: '#0d1c42', hor: '#3c6f8c', fog: '#2c5470', sun: '#a9d2f5', si: 1.75, hs: '#6a95cf', hg: '#3a4a66', hi: 1.55, el: .85, az: .7, night: 1, mist: '#4f8a9c' },
    { top: '#5aa9d0', hor: '#ffd3bd', fog: '#f0c9ba', sun: '#ffe6c8', si: 3.4, hs: '#d4e6f5', hg: '#b9929a', hi: 1.8, el: .4, az: -.6, night: .12, mist: '#ffe6da' }
  ].map(h => { for (const k of ['top', 'hor', 'fog', 'sun', 'hs', 'hg', 'mist']) h[k] = new THREE.Color(h[k]); return h; });
  const now = { top: HOURS[0].top.clone(), hor: HOURS[0].hor.clone(), fog: HOURS[0].fog.clone(), sun: HOURS[0].sun.clone(), hs: HOURS[0].hs.clone(), hg: HOURS[0].hg.clone(), mist: HOURS[0].mist.clone(), si: 3.5, hi: 1.75, el: .62, az: 2.5, night: 0 };
  let goal = 0;
  const sunDir = V3();

  function init(sc) {
    scene = sc;
    scene.fog = new THREE.Fog(now.fog.clone(), 110, 560);
    hemi = new THREE.HemisphereLight('#fff', '#888', 1.7); scene.add(hemi);
    sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
    const c = sun.shadow.camera; c.left = c.bottom = -75; c.right = c.top = 75; c.near = 10; c.far = 330; sun.shadow.bias = -.0012; sun.shadow.normalBias = .35;
    scene.add(sun, sun.target);

    skyU = { top: { value: now.top }, hor: { value: now.hor }, sunC: { value: now.sun }, dir: { value: sunDir }, night: { value: 0 }, t: { value: 0 } };
    sky = new THREE.Mesh(new THREE.SphereGeometry(800, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 top,hor,sunC,dir;uniform float night,t;varying vec3 d;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){vec3 v=normalize(d);float y=max(v.y,0.);
        vec3 c=mix(hor,top,pow(y,.48));
        float s=max(dot(v,dir),0.);
        c+=sunC*(pow(s,7.)*.22*(1.-night*.6)+pow(s,60.)*.3);
        c=mix(c,mix(vec3(1.,.97,.9),sunC,.25),smoothstep(.9982-night*.0006,.9988,s));
        if(v.y>.02){vec2 p=v.xz/(v.y+.22)*2.1+vec2(t*.008,0.);
          float q=n(p)*.55+n(p*2.3+7.)*.3+n(p*5.1)*.15;
          float a=smoothstep(.52,.6,q)*smoothstep(.02,.2,v.y);float b=smoothstep(.6,.7,q);
          vec3 cl=mix(mix(hor,vec3(1.),.42),mix(hor,top,.35),b);
          c=mix(c,cl,a*.72*(1.-night*.5));
          vec2 g=floor(v.xz/(v.y+.4)*130.);float st=step(.9965,h(g))*night*(1.-a)*smoothstep(.05,.3,v.y);c+=vec3(.85,.95,1.)*st;}
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` }));
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

    /* Mer de brume et aiguilles lointaines */
    mist = new THREE.Mesh(new THREE.RingGeometry(224, 790, 72, 6), new THREE.ShaderMaterial({
      transparent: true, uniforms: { c: { value: now.mist }, f: { value: now.fog }, t: skyU.t },
      vertexShader: 'uniform float t;varying vec3 w;void main(){vec3 p=position;float r=length(p.xy);p.z+=sin(p.x*.03+t*.25)*2.4+sin(p.y*.041-t*.2)*2.;w=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: `uniform vec3 c,f;uniform float t;varying vec3 w;void main(){float r=length(w.xy);float s=sin(w.x*.035+sin(w.y*.02+t*.1)*2.)*sin(w.y*.03-t*.08);
        gl_FragColor=vec4(mix(c*(.93+.09*smoothstep(.1,.5,s)),f,smoothstep(300.,640.,r)),smoothstep(226.,246.,r));
        #include <colorspace_fragment>
        }` }));
    mist.rotation.x = -Math.PI / 2; mist.position.y = -7; scene.add(mist);
    const b = new Batch(), r = rng(77); b.ground = false;
    for (let i = 0; i < 34; i++) {
      const a = i / 34 * TAU + r() * .12, d = 330 + r() * 210, h = 40 + r() * 95, w = 12 + r() * 20;
      b.frame(Math.cos(a) * d, -20, Math.sin(a) * d, r() * 6);
      b.lathe(0, 0, [[w * 1.5, 0], [w * .9, h * .35], [w * .62, h * .7], [w * .5, h * .86], [0, h]], 7, [col('#6f7f92'), col('#7c8a99'), col('#8c9aa0'), col('#8fa67e')]);
    }
    scene.add(new THREE.Mesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })));

    glowTex = paintTexture(64, (g, s) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.3, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });

    dustG = new THREE.BufferGeometry();
    dustG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ND * 3), 3)); dustG.setAttribute('data', new THREE.BufferAttribute(new Float32Array(ND * 2), 2)); dustG.setAttribute('tone', new THREE.BufferAttribute(new Float32Array(ND * 3), 3));
    dust = new THREE.Points(dustG, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { px: { value: 800 }, l: { value: 1 } },
      vertexShader: 'attribute vec2 data;attribute vec3 tone;uniform float px;varying float a;varying vec3 c;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(260.,px*data.x/max(1.,-p.z));a=data.y;c=tone;}',
      fragmentShader: 'uniform float l;varying float a;varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float s=smoothstep(1.,.5,d+.18*sin(atan(gl_PointCoord.y-.5,gl_PointCoord.x-.5)*5.));gl_FragColor=vec4(c*l*(1.05-gl_PointCoord.y*.35),a*s);\n#include <colorspace_fragment>\n}' }));
    dust.frustumCulled = false; scene.add(dust);

    debris = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial(), NB);
    shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), NS);
    for (const m of [debris, shards]) { m.frustumCulled = false; M.makeScale(0, 0, 0); for (let i = 0; i < m.count; i++) { m.setMatrixAt(i, M); m.setColorAt(i, col('#ffffff')); } scene.add(m); }
    debris.castShadow = true;
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffe9c4', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); rings.push({ m, t: 9 });
    }
    hour(0, true);
  }

  function puff(x, y, z, n = 8, spread = 2, size = 3, tone = '#d9c3ad', up = 2) {
    const c = col(tone);
    for (let i = 0; i < n; i++) {
      const p = dustP[di = (di + 1) % ND], a = Math.random() * TAU, s = Math.random() * spread;
      p.life = p.max = .7 + Math.random() * 1.1; p.x = x + Math.cos(a) * s * .5; p.y = y + Math.random() * .6; p.z = z + Math.sin(a) * s * .5;
      p.vx = Math.cos(a) * s * 1.8; p.vz = Math.sin(a) * s * 1.8; p.vy = Math.random() * up; p.size = size * (.6 + Math.random() * .8); p.c = c;
    }
  }
  function rubble(x, y, z, n = 10, force = 9, size = .7, tone = '#9a8f90') {
    for (let i = 0; i < n; i++) {
      bi = (bi + 1) % NB; const p = deb[bi], a = Math.random() * TAU, f = force * (.3 + Math.random() * .8);
      Object.assign(p, { life: 2 + Math.random(), x, y, z, vx: Math.cos(a) * f, vz: Math.sin(a) * f, vy: 4 + Math.random() * force, s: size * (.35 + Math.random() * .9), r: Math.random() * 6, w: (Math.random() - .5) * 12 });
      debris.setColorAt(bi, col(tone));
    }
    debris.instanceColor.needsUpdate = true;
  }
  const AMBER = ['#ffb03a', '#ffd27a', '#ff7f3a', '#fff0c0'], PETAL = ['#f6a9ba', '#ffe3ea', '#b9dc8a', '#ffd27a'];
  function spark(x, y, z, n = 16, force = 12, petals) {
    for (let i = 0; i < n; i++) {
      si = (si + 1) % NS; const p = shr[si], a = Math.random() * TAU, u = Math.random() * 2 - 1, k = Math.sqrt(1 - u * u), f = force * (.35 + Math.random() * .8);
      Object.assign(p, { life: petals ? 2.4 + Math.random() * 2 : .5 + Math.random() * .7, x, y, z, vx: Math.cos(a) * k * f, vz: Math.sin(a) * k * f, vy: u * f + (petals ? 5 : 3), s: petals ? .22 : .12 + Math.random() * .25, r: Math.random() * 6, w: (Math.random() - .5) * 14, petals });
      p.max = p.life; shards.setColorAt(si, col(pick(Math.random, petals ? PETAL : AMBER)));
    }
    shards.instanceColor.needsUpdate = true;
  }
  function ring(x, y, z, size, color = '#ffe9c4', time = .7) {
    const r = rings.reduce((a, b) => a.t / (a.d || 1) > b.t / (b.d || 1) ? a : b);
    r.t = 0; r.d = time; r.size = size; r.m.position.set(x, y + .25, z); r.m.material.color.set(color); r.m.visible = true;
  }

  function hour(i, snap) { goal = i; if (snap) blend(1); }
  function blend(k) {
    const g = HOURS[goal];
    for (const n of ['top', 'hor', 'fog', 'sun', 'hs', 'hg', 'mist']) now[n].lerp(g[n], k);
    for (const n of ['si', 'hi', 'el', 'az', 'night']) now[n] = lerp(now[n], g[n], k);
    sunDir.set(Math.cos(now.az) * Math.cos(now.el), Math.sin(now.el), Math.sin(now.az) * Math.cos(now.el));
    sun.color.copy(now.sun); sun.intensity = now.si; hemi.color.copy(now.hs); hemi.groundColor.copy(now.hg); hemi.intensity = now.hi;
    scene.fog.color.copy(now.fog); skyU.night.value = now.night;
    dust.material.uniforms.l.value = lerp(1, .5, now.night);
    if (World.smoke) World.smoke.uniforms.tint.value.copy(now.hor).lerp(col('#ffffff'), .45 * (1 - now.night));
  }

  const snapAxis = V3(), right = V3(), upv = V3();
  function update(dt, time, focus, cam) {
    blend(1 - Math.exp(-dt * .32));
    skyU.t.value = time; sky.position.copy(cam.position);
    /* L'ombre suit la joueuse par crans d'un texel pour ne pas scintiller. */
    const step = 150 / sun.shadow.mapSize.x * 4;
    right.set(-sunDir.z, 0, sunDir.x).normalize(); upv.crossVectors(sunDir, right);
    snapAxis.copy(focus); const a = snapAxis.dot(right), b = snapAxis.dot(upv);
    snapAxis.addScaledVector(right, Math.round(a / step) * step - a).addScaledVector(upv, Math.round(b / step) * step - b);
    sun.target.position.copy(snapAxis); sun.position.copy(snapAxis).addScaledVector(sunDir, 170);

    const pa = dustG.attributes.position.array, da = dustG.attributes.data.array, ta = dustG.attributes.tone.array;
    for (let i = 0; i < ND; i++) {
      const p = dustP[i];
      if (p.life > 0) { p.life -= dt; const k = 1 - p.life / p.max; p.vx *= 1 - dt * 2; p.vz *= 1 - dt * 2; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; pa[i * 3] = p.x; pa[i * 3 + 1] = p.y; pa[i * 3 + 2] = p.z; da[i * 2] = p.size * (.6 + k * 1.5); da[i * 2 + 1] = .62 * smooth(0, .1, k) * (1 - k); ta[i * 3] = p.c.r; ta[i * 3 + 1] = p.c.g; ta[i * 3 + 2] = p.c.b; }
      else da[i * 2 + 1] = da[i * 2] = 0;
    }
    for (const n of ['position', 'data', 'tone']) dustG.attributes[n].needsUpdate = true;
    const fly = (list, mesh, g) => {
      for (let i = 0; i < list.length; i++) {
        const p = list[i]; if (p.life <= 0) continue;
        p.life -= dt; const gg = p.petals ? 3 : g; p.vy -= gg * dt; if (p.petals) { p.vx *= 1 - dt; p.vz *= 1 - dt; p.vy = Math.max(p.vy, -2.4); }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt;
        if (mesh === debris && p.y < p.s * .5 && p.vy < 0) { p.y = p.s * .5; p.vy *= -.3; p.vx *= .5; p.vz *= .5; p.w *= .4; }
        const s = p.life <= 0 ? 0 : p.s * Math.min(1, p.life * 2.5);
        M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.r, p.r * .7, p.r * .4)), p.petals ? Sc.set(s, s * .25, s) : Sc.set(s, s, s)); mesh.setMatrixAt(i, M);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    fly(deb, debris, 24); fly(shr, shards, 16);
    for (const r of rings) if (r.m.visible) { r.t += dt; const k = r.t / r.d; if (k >= 1) { r.m.visible = false; continue; } const s = r.size * (1 - Math.pow(1 - k, 2)); r.m.scale.set(s, s, 1); r.m.material.opacity = (1 - k) * .8; }
  }
  return {
    init, update, puff, rubble, spark, ring, hour, get night() { return now.night; }, get glow() { return glowTex; }, get sun() { return sun; },
    setPixels: h => { dust.material.uniforms.px.value = h; }
  };
})();
