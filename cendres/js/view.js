/* Rendu : ciel d'orage, lumière d'image, ombres, puis halo, rayons et étalonnage façon pellicule. */
const View = (() => {
  const LEVELS = [{ dpr: 1, msaa: 0, sh: 1024, bloom: 4, lights: 1, rays: 0, far: 150 }, { dpr: 1.35, msaa: 2, sh: 2048, bloom: 5, lights: 2, rays: 1, far: 210 }, { dpr: 2, msaa: 4, sh: 2048, bloom: 5, lights: 3, rays: 1, far: 260 }];
  let R, scene, camera, sun, main, mips = [], quad, qcam, qscene, M = {}, level = 1, W = 1, H = 1, scale = 1, hdr = THREE.HalfFloatType, skyMesh;
  const S = { scene: null, camera: null, grade: { expo: 1.45, sat: .80, red: 0, fade: 0, focus: 0 }, get q() { return LEVELS[level]; }, get level() { return level; }, get sun() { return sun; }, get gl() { return R; } };

  async function init(canvas) {
    R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    if (!R.capabilities.isWebGL2) throw new Error('webgl2');
    if (!R.extensions.has('EXT_color_buffer_float') && !R.extensions.has('EXT_color_buffer_half_float')) hdr = THREE.UnsignedByteType;
    R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.autoClear = false; R.info.autoReset = false;
    scene = S.scene = new THREE.Scene(); camera = S.camera = new THREE.PerspectiveCamera(60, 1, .12, 900);
    sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -46; c.right = c.top = 46; c.near = 10; c.far = 260; sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun, sun.target);
    sun.color.setRGB(1, .64, .36); sun.intensity = 6.2;
    await buildSky();
    qscene = new THREE.Scene(); qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), null); quad.frustumCulled = false; qscene.add(quad);
    const pass = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; ' + fs, depthTest: false, depthWrite: false });
    const t = () => ({ value: null }), v2 = () => ({ value: new THREE.Vector2() });
    M.down = pass(`uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c=texture2D(t,v+o*px).rgb; if(first>.5){ c=min(c,vec3(14.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,2.2,l); } return c; }
      void main(){ vec3 c=s(vec2(0.))*.25; c+=(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.125; c+=(s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625; gl_FragColor=vec4(c,1.); }`, { t: t(), px: v2(), first: { value: 0 } });
    M.up = pass(`uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(t,v).rgb*.25; for(int i=0;i<4;i++){ float a=float(i)*1.5708; c+=texture2D(t,v+vec2(cos(a),sin(a))*px*1.2).rgb*.125; a+=.7854; c+=texture2D(t,v+vec2(cos(a),sin(a))*px*1.5).rgb*.0625; } gl_FragColor=vec4(c*k+texture2D(b,v).rgb,1.); }`, { t: t(), b: t(), px: v2(), k: { value: 1 } });
    M.rays = pass(`uniform sampler2D t; uniform vec2 sun; uniform float asp; void main(){ vec2 d=(sun-v)*.055; vec2 p=v; float a=0.,w=1.; float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); p+=d*j; for(int i=0;i<16;i++){ p+=d; vec4 c=texture2D(t,clamp(p,.001,.999)); vec2 e=(p-sun)*vec2(asp,1.); a+=(1.-c.a)*w*smoothstep(.75,.0,length(e)); w*=.93; } gl_FragColor=vec4(vec3(a/10.),1.); }`, { t: t(), sun: v2(), asp: { value: 1 } });
    M.final = pass(`uniform sampler2D t,b,r; uniform vec3 ray; uniform float tm,expo,sat,red,fade,asp,bk; uniform vec2 px;
      vec3 aces(vec3 x){ x=vec3(dot(x,vec3(.59719,.35458,.04823)),dot(x,vec3(.07600,.90834,.01566)),dot(x,vec3(.02840,.13383,.83777))); x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(vec3(dot(x,vec3(1.60475,-.53108,-.07367)),dot(x,vec3(-.10208,1.10813,-.00605)),dot(x,vec3(-.00327,-.07276,1.07602))),0.,1.); }
      void main(){ vec2 q=(v-.5)*vec2(asp,1.); float vg=dot(q,q); vec2 ca=(v-.5)*vg*.0045; vec3 c=vec3(texture2D(t,v+ca).r,texture2D(t,v).g,texture2D(t,v-ca).b); c+=texture2D(b,v).rgb*bk; c+=ray*texture2D(r,v).r; c*=expo; c=aces(c*1.35);
        float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c=mix(c,c*vec3(.90,1.0,1.10)+vec3(.0,.003,.008),(1.-smoothstep(0.,.45,l))*.8); c=mix(c,c*vec3(1.07,1.,.90),smoothstep(.25,.9,l)); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.28);
        c*=1.-smoothstep(.16,1.05,vg)*.62; c=mix(c,vec3(.42,.02,.01)*(.3+l),red*smoothstep(.05,.7,vg)); float g=fract(sin(dot(gl_FragCoord.xy+fract(tm)*91.7,vec2(12.9898,78.233)))*43758.5453)-.5; c+=g*.030*(1.-l*.6); c*=1.-fade; gl_FragColor=vec4(c,1.); }`,
      { t: t(), b: t(), r: t(), ray: { value: new THREE.Color() }, tm: { value: 0 }, expo: { value: 1 }, sat: { value: 1 }, red: { value: 0 }, fade: { value: 0 }, asp: { value: 1 }, bk: { value: .55 }, px: v2() });
    setLevel(level);
  }

  /* ---------- Ciel ---------- */
  async function buildSky() {
    const w = 2048, hh = 620, d = await Files.image('sky.jpg', w, hh);
    const tex = new THREE.DataTexture(new Uint8Array(d.buffer), w, hh, THREE.RGBAFormat, THREE.UnsignedByteType); tex.wrapS = THREE.RepeatWrapping; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const el = .30, az = (.468 - .5) * TAU; Matter.U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    const SKY = `uniform sampler2D sk; 
      vec3 skyCol(vec3 rd,float lod){ float u=atan(rd.x,-rd.z)/6.28318+.5, e=asin(clamp(rd.y,-1.,1.))/3.14159, y=clamp((.5-e)*1024./620.,.002,.998); vec3 c=pow(texture2D(sk,vec2(u,y)).rgb,vec3(2.2))*4.; float l=dot(c,vec3(.33)); c=c*pow(max(l,.02)/.36,.95)*.50; c*=vec3(.80,.94,1.12);
        float s=max(dot(rd,uSun),0.); float br=smoothstep(.10,.9,l); c+=vec3(1.9,.86,.34)*(pow(s,9.)*.55*br+pow(s,60.)*.7*br+pow(s,420.)*3.*br); c+=vec3(.75,.34,.14)*pow(s,3.)*.28*exp(-abs(rd.y)*5.); return c; }`;
    const mat = new THREE.ShaderMaterial({ uniforms: { ...Matter.U, sk: { value: tex }, pm: { value: 0 } }, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform float pm; ${Matter.FOG} ${SKY} void main(){ vec3 rd=normalize(d); vec3 c=skyCol(rd,0.); float f=exp(-max(rd.y,0.)*mix(7.5,4.,pm)); if(pm<.5) c=mix(c,fogTint(rd),f*.96); else { c=mix(c,fogTint(rd)*1.05,f*.8); if(rd.y<0.) c=mix(fogTint(rd)*.8,vec3(.035,.032,.030),smoothstep(0.,.35,-rd.y)); } gl_FragColor=vec4(c,rd.y<0.?.0:1.-clamp(dot(c,vec3(.33))*1.1,0.,1.)); }` });
    skyMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(10, 3), mat); skyMesh.frustumCulled = false; skyMesh.renderOrder = 5;
    const ps = new THREE.Scene(); ps.add(skyMesh); mat.uniforms.pm.value = 1; const pg = new THREE.PMREMGenerator(R); scene.environment = pg.fromScene(ps, 0, .1, 50).texture; pg.dispose(); mat.uniforms.pm.value = 0; scene.add(skyMesh);
  }

  function setLevel(l) { level = clamp(l, 0, 2); const q = LEVELS[level]; if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } sun.shadow.mapSize.set(q.sh, q.sh); resize(); }
  function setScale(s) { if (Math.abs(s - scale) < .02) return; scale = s; resize(); }
  function resize() {
    const q = LEVELS[level], cw = innerWidth, ch = innerHeight, dpr = Math.min(devicePixelRatio || 1, q.dpr) * scale; W = Math.max(2, Math.round(cw * dpr)); H = Math.max(2, Math.round(ch * dpr)); R.setPixelRatio(1); R.setSize(W, H, false);
    camera.aspect = cw / ch; camera.updateProjectionMatrix();
    main && main.dispose(); mips.forEach(m => m.dispose()); M.r && M.r.dispose();
    const o = { type: hdr, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    main = new THREE.WebGLRenderTarget(W, H, { ...o, samples: q.msaa, depthBuffer: true }); mips = []; let w = W, h = H;
    for (let i = 0; i < q.bloom; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); const m = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: false }); m.up = i < q.bloom - 1 ? new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: false }) : null; const dd = m.dispose.bind(m); m.dispose = () => { dd(); m.up && m.up.dispose(); }; mips.push(m); }
    M.r = new THREE.WebGLRenderTarget(Math.max(2, W >> 2), Math.max(2, H >> 2), { ...o, depthBuffer: false });
  }
  const draw = (mat, target) => { quad.material = mat; R.setRenderTarget(target); R.render(qscene, qcam); };
  const sp = V3();
  function render(time) {
    const q = LEVELS[level]; R.info.reset(); Matter.U.uTime.value = time; Matter.U.uCam.value.copy(camera.position);
    R.setRenderTarget(main); R.setClearColor(0, 1); R.clear(); R.render(scene, camera); R.shadowMap.enabled = false;
    let src = main; M.down.uniforms.first.value = 1;
    for (const m of mips) { M.down.uniforms.t.value = src.texture; M.down.uniforms.px.value.set(1 / src.width, 1 / src.height); draw(M.down, m); M.down.uniforms.first.value = 0; src = m; }
    for (let i = mips.length - 2; i >= 0; i--) { const u = M.up.uniforms; u.t.value = src.texture; u.b.value = mips[i].texture; u.px.value.set(1 / src.width, 1 / src.height); u.k.value = .82; draw(M.up, mips[i].up); src = mips[i].up; }
    const f = M.final.uniforms, g = S.grade; let k = 0;
    sp.copy(camera.position).addScaledVector(Matter.U.uSun.value, 400).project(camera); if (q.rays && sp.z < 1 && Math.abs(sp.x) < 1.6 && Math.abs(sp.y) < 1.6) { k = (1 - smooth(.9, 1.6, Math.max(Math.abs(sp.x), Math.abs(sp.y)))) * .24; M.rays.uniforms.t.value = main.texture; M.rays.uniforms.sun.value.set(sp.x * .5 + .5, sp.y * .5 + .5); M.rays.uniforms.asp.value = W / H; draw(M.rays, M.r); }
    f.t.value = main.texture; f.b.value = src.texture; f.r.value = M.r.texture; f.ray.value.setRGB(1 * k, .60 * k, .33 * k); f.tm.value = time; f.expo.value = g.expo; f.sat.value = g.sat; f.red.value = g.red; f.fade.value = g.fade; f.asp.value = W / H; f.bk.value = .30;
    draw(M.final, null); R.shadowMap.enabled = true;
  }
  function follow(x, z) { const t = 92 / sun.shadow.mapSize.x * 8, gx = Math.round(x / t) * t, gz = Math.round(z / t) * t, d = Matter.U.uSun.value; sun.target.position.set(gx, 0, gz); sun.position.set(gx + d.x * 130, d.y * 130, gz + d.z * 130); }
  return Object.assign(S, { init, resize, render, setLevel, setScale, follow, get size() { return [W, H]; }, LEVELS });
})();
