'use strict';
/* Image finale (lueur, couleurs), particules, débris, ondes, projectiles et butin. */

class Rendu {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.shadowMap.autoUpdate = false;
    this.r.toneMapping = THREE.NoToneMapping;
    this.r.autoClear = true;
    this.r.info.autoReset = false;
    const ok = this.r.extensions.has('EXT_color_buffer_float') || this.r.extensions.has('EXT_color_buffer_half_float');
    this.type = ok ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.echelle = 1; this.lueur = true; this.msaa = 4;
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.tri = new THREE.Mesh(g);
    this.tri.frustumCulled = false;
    this.sc = new THREE.Scene(); this.sc.add(this.tri);
    const vs = 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
    const mat = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 vU;' + fs, uniforms: u, depthTest: false, depthWrite: false, ...o });
    this.mBas = mat(`uniform sampler2D t; uniform vec2 px; uniform float seuil;
      void main(){ vec3 c=texture2D(t,vU).rgb*4.+texture2D(t,vU+px).rgb+texture2D(t,vU-px).rgb+texture2D(t,vU+vec2(px.x,-px.y)).rgb+texture2D(t,vU+vec2(-px.x,px.y)).rgb; c/=8.;
        c=min(c,vec3(12.)); if(seuil>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(seuil,seuil+.6,l); } gl_FragColor=vec4(c,1.); }`,
      { t: { value: null }, px: { value: new V2() }, seuil: { value: 0 } });
    this.mHaut = mat(`uniform sampler2D t; uniform vec2 px; uniform float k;
      void main(){ vec3 c=texture2D(t,vU+vec2(-2.,0.)*px).rgb+texture2D(t,vU+vec2(2.,0.)*px).rgb+texture2D(t,vU+vec2(0.,2.)*px).rgb+texture2D(t,vU+vec2(0.,-2.)*px).rgb
        +2.*(texture2D(t,vU+vec2(-1.,1.)*px).rgb+texture2D(t,vU+px).rgb+texture2D(t,vU-px).rgb+texture2D(t,vU+vec2(1.,-1.)*px).rgb); gl_FragColor=vec4(c/12.*k,1.); }`,
      { t: { value: null }, px: { value: new V2() }, k: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.u = { t: { value: null }, b: { value: null }, uLueur: { value: 0.55 }, uMal: { value: 0 }, uVite: { value: 0 }, uSoin: { value: 0 }, uGris: { value: 0 }, uNet: { value: 0 }, uPx: { value: new V2() } };
    this.mFin = mat(`uniform sampler2D t,b; uniform float uLueur,uMal,uVite,uSoin,uGris,uNet; uniform vec2 uPx;
      vec3 courbe(vec3 c){ const float a=.72; return mix(c,a+(1.-a)*tanh(min((c-a)/(1.-a),vec3(6.))),step(a,c)); }
      void main(){ vec2 q=vU-.5; float d=dot(q,q); vec3 c;
        if(uVite>.02){ c=vec3(0.); for(int i=0;i<6;i++) c+=texture2D(t,vU-q*d*uVite*float(i)*.09).rgb; c/=6.; } else c=texture2D(t,vU).rgb;
        /* Netteté : compense l'agrandissement vers l'écran, bornée par les voisins pour ne pas créer de halo. */
        if(uNet>0.&&uVite<=.02){ vec3 h=texture2D(t,vU+vec2(0.,uPx.y)).rgb,s=texture2D(t,vU-vec2(0.,uPx.y)).rgb,e=texture2D(t,vU+vec2(uPx.x,0.)).rgb,o=texture2D(t,vU-vec2(uPx.x,0.)).rgb;
          c=clamp(c+(c-(h+s+e+o)*.25)*uNet,min(c,min(min(h,s),min(e,o))),max(c,max(max(h,s),max(e,o)))); }
        c+=texture2D(b,vU).rgb*uLueur;
        c*=1.06; float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,1.13-uGris),0.);
        c*=1.-smoothstep(.18,.72,d)*.42;
        c=mix(c,vec3(.95,.05,.12),uMal*smoothstep(.08,.5,d)*.75); c=mix(c,vec3(.25,1.,.55),uSoin*smoothstep(.12,.5,d)*.5);
        c=courbe(c); c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        gl_FragColor=vec4(c,1.); }`, this.u);
    this.taille(innerWidth, innerHeight);
  }
  taille(l, h) {
    this.l = l; this.h = h;
    this.r.setPixelRatio(1);
    const w = Math.max(2, Math.round(l * this.echelle)), k = Math.max(2, Math.round(h * this.echelle));
    this.r.setSize(w, k, false);
    this.w = w; this.k = k;
    this.scene && this.scene.dispose();
    (this.mips || []).forEach(m => m.dispose());
    const o = { type: this.type, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.scene = new THREE.WebGLRenderTarget(w, k, { ...o, samples: this.msaa });
    this.mips = [];
    for (let i = 0, a = w >> 1, b = k >> 1; i < 5 && a > 4 && b > 4; i++, a >>= 1, b >>= 1) this.mips.push(new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false }));
  }
  passe(m, cible, vider = true) {
    this.tri.material = m;
    this.r.autoClear = vider;
    this.r.setRenderTarget(cible);
    this.r.render(this.sc, this.ortho);
    this.r.autoClear = true;
  }
  dessiner(sc, cam) {
    const M = this.mips;
    this.r.info.reset(); this.r.shadowMap.needsUpdate = !this.alterne || !((this.no = (this.no || 0) + 1) & 1) || this.no < 3; this.u.uPx.value.set(1 / this.w, 1 / this.k);
    this.r.setRenderTarget(this.scene);
    this.r.render(sc, cam);
    if (this.lueur && this.type === THREE.HalfFloatType) {
      let src = this.scene;
      M.forEach((m, i) => {
        this.mBas.uniforms.t.value = src.texture;
        this.mBas.uniforms.px.value.set(1 / src.width, 1 / src.height);
        this.mBas.uniforms.seuil.value = i ? 0 : 1.3;
        this.passe(this.mBas, m);
        src = m;
      });
      for (let i = M.length - 1; i > 0; i--) {
        this.mHaut.uniforms.t.value = M[i].texture;
        this.mHaut.uniforms.px.value.set(0.7 / M[i].width, 0.7 / M[i].height);
        this.passe(this.mHaut, M[i - 1], false);
      }
      this.u.uLueur.value = 0.42;
    } else this.u.uLueur.value = 0;
    this.u.t.value = this.scene.texture;
    this.u.b.value = M[0].texture;
    this.passe(this.mFin, null);
  }
}

/* ---------- Particules : un seul nuage de points, mélange additif ou fumée selon le grain ---------- */
class Particules {
  constructor(max) {
    this.max = max; this.i = 0;
    this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 3); this.d = new Float32Array(max * 3);
    this.v = new Float32Array(max * 3); this.o = new Float32Array(max * 7); // vie, max, t0, t1, gravité, frein, additif
    this.g = new THREE.BufferGeometry();
    this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    this.g.setAttribute('aC', new THREE.BufferAttribute(this.c, 3));
    this.g.setAttribute('aD', new THREE.BufferAttribute(this.d, 3));
    this.u = { uE: { value: 1 } };
    this.points = new THREE.Points(this.g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec3 aC,aD; varying vec3 vC; varying vec2 vD; uniform float uE; void main(){ vC=aC; vD=aD.yz; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=aD.y>0.?min(aD.x*uE/max(-m.z,.1),420.):0.; }',
      fragmentShader: 'varying vec3 vC; varying vec2 vD; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=mix(smoothstep(1.,.72,r),pow(max(1.-r,0.),1.5),vD.y)*vD.x; if(a<.004) discard; vec3 c=vC*mix(1.12-.35*gl_PointCoord.y,1.,vD.y); gl_FragColor=vec4(c*a,a*(1.-vD.y)); }',
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
    this.cc = new Color();
  }
  emettre(p, v, c, vie, t0, t1, o = {}) {
    const i = this.i = (this.i + 1) % this.max, a = i * 3, b = i * 7;
    this.p[a] = p.x; this.p[a + 1] = p.y; this.p[a + 2] = p.z;
    this.v[a] = v.x; this.v[a + 1] = v.y; this.v[a + 2] = v.z;
    this.cc.set(c);
    const f = o.f ?? 1;
    this.c[a] = this.cc.r * f; this.c[a + 1] = this.cc.g * f; this.c[a + 2] = this.cc.b * f;
    this.o.set([vie, vie, t0, t1, o.g || 0, o.frein || 0, o.fumee ? 0 : 1], b);
    this.d[a + 2] = o.fumee ? 0 : 1;
  }
  gerbe(p, n, c, vit, vie, t0, t1, o = {}) {
    const v = v3();
    for (let i = 0; i < n; i++) {
      v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(vit * rand(0.35, 1));
      if (o.dir) v.addScaledVector(o.dir, vit * (o.pousse ?? 1));
      this.emettre(p, v, Array.isArray(c) ? pioche(c) : c, vie * rand(0.6, 1.2), t0 * rand(0.7, 1.3), t1, o);
    }
  }
  maj(dt) {
    const { p, v, d, o, max } = this, h = U.haut.value;
    for (let i = 0; i < max; i++) {
      const b = i * 7, a = i * 3;
      if (o[b] <= 0) { d[a + 1] = 0; continue; }
      o[b] -= dt;
      const k = clamp(1 - o[b] / o[b + 1]), f = Math.exp(-o[b + 5] * dt), g = o[b + 4] * dt;
      v[a] = v[a] * f - h.x * g; v[a + 1] = v[a + 1] * f - h.y * g; v[a + 2] = v[a + 2] * f - h.z * g;
      p[a] += v[a] * dt; p[a + 1] += v[a + 1] * dt; p[a + 2] += v[a + 2] * dt;
      d[a] = lerp(o[b + 2], o[b + 3], k);
      d[a + 1] = o[b + 6] ? 1 - k * k : (1 - k) * 0.85;
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.aC.needsUpdate = this.g.attributes.aD.needsUpdate = true;
  }
}

/* ---------- Débris solides qui rebondissent ---------- */
class Debris {
  constructor(max) {
    this.max = max; this.i = 0;
    const a = new Atelier(); a.add(boite(1, 1, 1, 0.16), '#ffffff');
    this.im = new THREE.InstancedMesh(a.fin(), matCartoon({ rugueux: 0.6 }), max);
    this.im.frustumCulled = false; this.im.castShadow = true;
    this.l = Array.from({ length: max }, () => ({ p: v3(), v: v3(), q: new Quat(), w: v3(), t: 0, e: 0 }));
    const z = new Mat4().makeScale(0, 0, 0);
    for (let i = 0; i < max; i++) { this.im.setMatrixAt(i, z); this.im.setColorAt(i, new Color('#fff')); }
    this.actif = false;
  }
  jeter(p, n, c, vit, e) {
    for (let k = 0; k < n; k++) {
      const i = this.i = (this.i + 1) % this.max, o = this.l[i];
      o.p.copy(p).add(_bx.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(e * 1.6));
      o.v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(vit * rand(0.4, 1)).addScaledVector(U.haut.value, vit * 0.7);
      o.w.set(rand(-9, 9), rand(-9, 9), rand(-9, 9)); o.t = rand(1.2, 2.2); o.e = e * rand(0.5, 1.25);
      this.im.setColorAt(i, new Color(Array.isArray(c) ? pioche(c) : c));
    }
    this.im.instanceColor.needsUpdate = true; this.actif = true;
  }
  maj(dt, P) {
    if (!this.actif) return;
    let vif = false;
    const h = U.haut.value, q = new Quat(), m = new Mat4(), s = v3();
    this.l.forEach((o, i) => {
      if (o.t <= 0) return;
      vif = true; o.t -= dt;
      if (P) o.v.addScaledVector(h, -24 * dt);
      o.p.addScaledVector(o.v, dt);
      if (P && P.altitude(o.p) < o.e * 0.4) {
        const n = P.haut(o.p, s), vn = o.v.dot(n);
        if (vn < 0) { o.v.addScaledVector(n, -1.45 * vn).multiplyScalar(0.62); o.w.multiplyScalar(0.6); }
      }
      q.setFromEuler(new THREE.Euler(o.w.x * dt, o.w.y * dt, o.w.z * dt)); o.q.multiply(q);
      const e = o.t <= 0 ? 0 : o.e * clamp(o.t * 3);
      this.im.setMatrixAt(i, m.compose(o.p, o.q, s.set(e, e, e)));
    });
    this.im.instanceMatrix.needsUpdate = true; this.actif = vif;
  }
}

/* ---------- Façade : explosions, impacts, ondes ---------- */
class Effets {
  constructor(sc, q) {
    this.sc = sc;
    this.part = new Particules(q.particules); this.deb = new Debris(90);
    sc.add(this.part.points, this.deb.im);
    this.lampe = new THREE.PointLight('#ffffff', 0, 26, 1.6); sc.add(this.lampe);
    this.ondes = Array.from({ length: 10 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 44), matLueur('#fff', 1)); m.visible = false; m.renderOrder = 5; sc.add(m); return { m, t: 0, d: 1, r: 1 };
    });
    this.flashs = Array.from({ length: 8 }, () => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), matLueur('#fff', 1)); m.visible = false; m.renderOrder = 5; sc.add(m); return { m, t: 0, d: 1, r: 1 };
    });
    this.io = 0; this.if = 0; this.secousse = 0;
  }
  eclairer(p, c, f, portee = 24) { this.lampe.position.copy(p); this.lampe.color.set(c); this.lampe.intensity = f; this.lampe.distance = portee; }
  onde(p, n, r, c, d = 0.5) {
    const o = this.ondes[this.io = (this.io + 1) % this.ondes.length];
    o.m.position.copy(p); o.m.quaternion.setFromUnitVectors(v3(0, 0, 1), n); o.m.material.color.set(c).multiplyScalar(2.2); o.t = o.d = d; o.r = r; o.m.visible = true;
  }
  flash(p, r, c, d = 0.16) {
    const o = this.flashs[this.if = (this.if + 1) % this.flashs.length];
    o.m.position.copy(p); o.m.material.color.set(c).multiplyScalar(2.6); o.t = o.d = d; o.r = r; o.m.visible = true;
  }
  explosion(p, t = 1, c = ['#ffd23d', '#ff7a2f', '#ff4a3a'], o = {}) {
    const P = this.part, h = U.haut.value;
    this.flash(p, 1.7 * t, '#fff0c0');
    this.onde(p, h, 4.6 * t, c[1]);
    P.gerbe(p, 16, c, 9 * t, 0.5, 1.7 * t, 0.1, { f: 2.2, frein: 3 });
    P.gerbe(p, 12, ['#4a3f55', '#6a5f78', '#8a8098'], 5 * t, 1.1, 1.1 * t, 3 * t, { fumee: 1, frein: 2.6, g: -2 });
    P.gerbe(p, 14, '#ffe9a0', 20 * t, 0.55, 0.32 * t, 0.02, { f: 3.5, g: 14, frein: 1 });
    this.eclairer(p, c[0], 340 * t, 34 * t);
    if (o.debris) this.deb.jeter(p, o.debris, o.couleurs || c, 9 * Math.sqrt(t), 0.28 * t);
    const dist = JEU.cam ? JEU.cam.position.distanceTo(p) : 30;
    this.trembler(clamp(0.75 * t * (1 - dist / (45 + 20 * t))));
    Son.jouer('boum', clamp(1.15 - dist / 110) * clamp(0.45 + t * 0.4));
  }
  impact(p, n, c) {
    this.part.gerbe(p, 5, c, 7, 0.22, 0.3, 0.02, { f: 2.6, dir: n, pousse: 0.7, frein: 2 });
    this.part.emettre(p, v3(), c, 0.11, 1.5, 0.3, { f: 2.4 });
  }
  poussiere(p, c, n = 5, t = 0.5) { this.part.gerbe(p, n, c, 2.6, 0.55, t, t * 2.1, { fumee: 1, frein: 3, dir: U.haut.value, pousse: 0.5 }); }
  trembler(k) { if (!JEU.calme) this.secousse = Math.max(this.secousse, k); }
  maj(dt, P) {
    this.part.maj(dt); this.deb.maj(dt, P);
    this.lampe.intensity *= Math.exp(-14 * dt); this.secousse = Math.max(0, this.secousse - dt * 1.9);
    for (const o of this.ondes) if (o.m.visible) { o.t -= dt; const k = 1 - o.t / o.d; if (o.t <= 0) { o.m.visible = false; continue; } o.m.scale.setScalar(o.r * (1 - (1 - k) ** 3)); o.m.material.opacity = 1 - k; }
    for (const o of this.flashs) if (o.m.visible) { o.t -= dt; const k = 1 - o.t / o.d; if (o.t <= 0) { o.m.visible = false; continue; } o.m.scale.setScalar(o.r * (0.6 + 0.6 * k)); o.m.material.opacity = 1 - k * k; }
  }
}

/* ---------- Projectiles ---------- */
const MUNITIONS = {
  plasma: { c: '#38d8ff', r: 0.12, l: 2.6, e: 0.075 }, plomb: { c: '#ffb52e', r: 0.12, l: 1.3, e: 0.07 }, nova: { c: '#ff5ae0', r: 0.4, rond: 0.36 },
  laser: { c: '#ff8a2a', r: 0.9, l: 6.5, e: 0.17 }, missile: { c: '#ffd23d', r: 0.9, rond: 0.42 },
  bave: { c: '#c8ff2a', r: 0.34, rond: 0.27 }, gros: { c: '#ff3fae', r: 0.6, rond: 0.52 }, orbe: { c: '#ff3fae', r: 0.9, rond: 0.8 }, spatial: { c: '#c8ff2a', r: 0.9, l: 4.6, e: 0.2 },
  aiguille: { c: '#ff4b9a', r: 0.1, l: 3, e: 0.06 }, graviton: { c: '#b06bff', r: 0.45, rond: 0.42 }, dard: { c: '#ff3b55', r: 0.35, l: 4.5, e: 0.13 }, braise: { c: '#ff8a2a', r: 0.5, rond: 0.45 }, comete: { c: '#8fd8ff', r: 0.6, rond: 0.6 }, givre: { c: '#8fe8ff', r: 0.4, rond: 0.34 }, bonbon: { c: '#ffd23d', r: 0.5, rond: 0.42 }, clou: { c: '#5affe0', r: 0.14, l: 1.8, e: 0.06 },
};
class Projectiles {
  constructor(sc) {
    this.l = [];
    const max = this.max = 240;
    this.traits = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.35, 1, 7).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial(), max);
    this.boules = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial(), max);
    [this.traits, this.boules].forEach(m => { m.frustumCulled = false; m.count = 0; m.setColorAt(0, new Color()); sc.add(m); });
    for (const k in MUNITIONS) { const m = MUNITIONS[k]; m.col = new Color(m.c).multiplyScalar(2.2).add(new Color(0.55, 0.55, 0.55)); }
  }
  /* o : deg, ami, vie, zone, poids, guide, joueur (vient d'une arme à pied) */
  tirer(type, p, v, o) {
    if (JEU.arene && JEU.arene.reseau && !o.fantome) JEU.arene.reseau.tir(type, p, v, o);
    if (this.l.length >= this.max) this.l.shift();
    this.l.push({ type, m: MUNITIONS[type], p: p.clone(), v: v.clone(), t: 0, vie: 1.5, ...o });
  }
  maj(dt) {
    const J = JEU, a = v3(), b = v3(), dir = v3();
    for (let i = this.l.length - 1; i >= 0; i--) {
      const o = this.l[i]; if (J.fige > 0 && !o.ami) continue;
      o.t += dt;
      if (o.t > o.vie) { if (o.zone && (o.ami || J.arene)) this.exploser(o, o.p); this.l.splice(i, 1); continue; }
      const P = J.planete;
      if (o.poids && P) o.v.addScaledVector(P.haut(o.p, dir), -o.poids * dt);
      if (o.guide && o.t > 0.12) {
        const c = o.guide === 'joueur' ? J.cible() : o.guide.mort ? null : o.guide.centre(a);
        if (c) { const s = o.v.length(); dir.copy(c).sub(o.p).normalize(); o.v.lerp(dir.multiplyScalar(s), 1 - Math.exp(-(o.virage || 4) * dt)).setLength(s); }
      }
      a.copy(o.p); b.copy(o.p).addScaledVector(o.v, dt);
      const L = a.distanceTo(b); dir.copy(o.v).normalize();
      const t = o.ami ? J.toucheAmie(a, dir, L, o.m.r, o) : J.toucheEnnemie(a, dir, L, o.m.r, o);
      if (t) {
        if (o.zone) this.exploser(o, t.point);
        else {
          J.fx.impact(t.point, dir.clone().negate(), o.m.c);
          /* Balles farceuses : la balle repart vers un voisin. */
          if (o.reb > 0 && t.o && J.pouvoirs.rebond(o, t)) { this.l.splice(i, 1); continue; }
        }
        this.l.splice(i, 1);
        continue;
      }
      o.p.copy(b);
      if (o.m.rond && !['bave', 'gros'].includes(o.type)) J.fx.part.emettre(o.p, _bx.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)), o.m.c, 0.4, o.m.rond * 1.9, 0.05, { f: 1.4 });
    }
    let nt = 0, nb = 0;
    const m = new Mat4(), q = new Quat(), s = v3(), Z = v3(0, 0, 1);
    for (const o of this.l) {
      if (o.m.rond) { const e = o.m.rond * (1 + Math.sin(o.t * 26) * 0.09); this.boules.setMatrixAt(nb, m.compose(o.p, q.identity(), s.set(e, e, e))); this.boules.setColorAt(nb++, o.m.col); }
      else { q.setFromUnitVectors(Z, dir.copy(o.v).normalize()); const l = Math.min(o.m.l, o.v.length() * o.t + 0.3); this.traits.setMatrixAt(nt, m.compose(a.copy(o.p).addScaledVector(dir, -l / 2), q, s.set(o.m.e, o.m.e, l))); this.traits.setColorAt(nt++, o.m.col); }
    }
    [[this.traits, nt], [this.boules, nb]].forEach(([im, n]) => { im.count = n; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; });
  }
  exploser(o, p) {
    if (JEU.arene) { JEU.arene.explosion(o, p); return; }
    if (o.type === 'graviton') { JEU.trous.push(new TrouNoir(p, o.deg)); return; }
    if (o.ami) { JEU.fx.explosion(p, o.zone / 5, o.type === 'nova' ? ['#ff9aea', '#ff3fd0', '#8a4fff'] : undefined); JEU.degatsZone(p, o.zone, o.deg, o.joueur, o.src); }
    else { JEU.fx.explosion(p, o.zone / 6, ['#ff9ae0', '#ff3fae', '#8a45e6']); const d = p.distanceTo(JEU.cible()); if (d < o.zone) JEU.blesser(o.deg * (1 - (d / o.zone) * 0.6), p); const R = JEU.repas(); if (R) R.souffle(p, o.deg); JEU.murs.forEach(m => { if (m.milieu(_i3).distanceTo(p) < o.zone + 1.5) m.blesser(o.deg * 1.5); }); JEU.batis.forEach(b => { if (b.pos.distanceTo(p) < o.zone + b.ray) b.blesser(o.deg * 1.5); }); }
  }
}

/* ---------- Butin aimanté par le joueur ---------- */
class Butins {
  constructor(sc) {
    this.sc = sc; this.l = []; this.geo = {};
    for (const k in BUTINS) this.geo[k] = BUTINS[k](); for (const k in MINERAIS) this.geo['min_' + k] = pepite(MINERAIS[k]);
    this.mat = matCartoon({ rugueux: 0.25, force: 1 });
  }
  lacher(type, p, n = 1, val = 1) {
    for (let i = 0; i < n && this.l.length < 90; i++) {
      const m = new THREE.Mesh(this.geo[type], this.mat);
      m.position.copy(p);
      const v = v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(4.5);
      if (JEU.planete) v.addScaledVector(U.haut.value, 7);
      this.sc.add(m);
      this.l.push({ type, m, v, val, t: 0, r: rand(TAU) });
    }
  }
  vider() { this.l.forEach(o => this.sc.remove(o.m)); this.l = []; }
  maj(dt) {
    const J = JEU, c = J.cible(), P = J.planete, h = v3(), d = v3(), vol = J.mode === 'navette', rob = J.allies && J.allies.robot.la ? J.allies.robot : null;
    for (let i = this.l.length - 1; i >= 0; i--) {
      const o = this.l[i];
      o.t += dt;
      d.copy(c).sub(o.m.position);
      const L = d.length(), aim = vol ? 34 : 5.5 * (1 + 1.3 * J.pouv.aimant + (J.ferme ? 0.5 : 0));
      /* Boulon ramasse aussi ce qui traîne autour de lui. */
      if (rob && o.t > 0.45 && L > 3 && rob.c.distanceTo(o.m.position) < 9 && rob.c.distanceTo(o.m.position) < L) { const e = d.copy(rob.c).sub(o.m.position), l = e.length(); o.v.lerp(e.multiplyScalar(17 / l), 1 - Math.exp(-9 * dt)); if (l < 1.4) { J.ramasser(o); this.sc.remove(o.m); this.l.splice(i, 1); continue; } }
      else if (o.t > 0.45 && L < aim && J.vivant) o.v.lerp(d.multiplyScalar((vol ? 95 : 17) / L), 1 - Math.exp(-9 * dt));
      else if (P) {
        P.haut(o.m.position, h);
        o.v.addScaledVector(h, -20 * dt);
        if (P.altitude(o.m.position) < 0.75) { const vn = o.v.dot(h); if (vn < 0) o.v.addScaledVector(h, -1.4 * vn).multiplyScalar(0.6); o.m.position.addScaledVector(h, 0.75 - P.altitude(o.m.position)); }
      } else o.v.multiplyScalar(Math.exp(-1.6 * dt));
      o.m.position.addScaledVector(o.v, dt);
      o.r += dt * 3;
      repere(U.haut.value, _i1.copy(J.nord), o.m.quaternion);
      o.m.quaternion.multiply(new Quat().setFromAxisAngle(_Y, o.r));
      o.m.scale.setScalar(vol ? 2.4 : 1);
      if (o.t > 0.45 && L < (vol ? 7 : 1.5) && J.vivant) { J.ramasser(o); this.sc.remove(o.m); this.l.splice(i, 1); }
      else if (o.t > 60) { this.sc.remove(o.m); this.l.splice(i, 1); }
    }
  }
}
