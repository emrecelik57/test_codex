/* Matières : vingt textures réalistes rangées dans deux tableaux, un seul nuanceur pour la ville,
   le sol, l'eau et les personnages. Brume, humidité, cendre et usure sont calculées ici. */
const Matter = (() => {
  const N = 512, LAYERS = 20;
  const U = {
    tA: { value: null }, tB: { value: null }, uTime: { value: 0 }, uSun: { value: V3(.3, .35, -.8).normalize() }, uSunC: { value: new THREE.Color(1, .62, .34) },
    uFogA: { value: new THREE.Color(.115, .135, .165) }, uFogB: { value: new THREE.Color(.62, .36, .20) }, uFog: { value: new THREE.Vector4(.0085, .030, 0, .0) }, uCam: { value: V3() }, uNear: { value: new THREE.Vector4(0, 0, 1, 0) }, uWet: { value: .6 }
  };
  const SCALE = [2.6, 3.2, 2.4, 1.7, 3.4, 3.0, 3.2, 3.2, 3.4, 1.9, .9, .7, 3.0, .6, 1.2, 1.4, 2.8, 4.0, 4.2, 1.3];

  async function load() {
    const A = new Uint8Array(N * N * 4 * LAYERS), B = new Uint8Array(N * N * 4 * LAYERS);
    await Promise.all([...Array(LAYERS)].map(async (_, l) => {
      const d = await Files.image('t' + String(l).padStart(2, '0') + '.jpg', N, N * 3), o = l * N * N * 4, S = N * N * 4;
      for (let i = 0; i < S; i += 4) {
        A[o + i] = d[i]; A[o + i + 1] = d[i + 1]; A[o + i + 2] = d[i + 2]; A[o + i + 3] = d[2 * S + i];
        B[o + i] = d[S + i]; B[o + i + 1] = d[S + i + 1]; B[o + i + 2] = d[S + i + 2]; B[o + i + 3] = d[2 * S + i + 1];
      }
    }));
    for (const [k, data] of [['tA', A], ['tB', B]]) {
      const t = new THREE.DataArrayTexture(data, N, N, LAYERS); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { t.source.data.data = null; t.onUpdate = null; };
      U[k].value = t;
    }
  }

  const FOG = `
    uniform vec3 uFogA,uFogB,uSun,uSunC,uCam; uniform vec4 uFog,uNear; uniform float uTime;
    vec3 fogTint(vec3 rd){ float s=max(dot(rd,uSun),0.); return mix(uFogA,uFogB,pow(s,5.)*.75+pow(s,1.6)*.16)*(1.+.25*clamp(rd.y*2.,0.,1.)); }
    float fogAmount(vec3 ro,vec3 wp){ vec3 v=wp-ro; float d=length(v), k=uFog.y, dy=v.y; float a=exp(-k*max(ro.y,-3.)); float h=abs(dy)>.01?(1.-exp(-k*dy))/(k*dy):1.; return 1.-exp(-uFog.x*d*a*h*smoothstep(0.,26.,d)*1.05); }
  `;
  const VP = `
    attribute vec4 dat; varying vec3 vWP; varying vec3 vWN; flat varying int vL; varying vec3 vD;
    #ifdef TRI
      varying vec3 vO; varying vec3 vON; varying mat3 vR; uniform vec4 uDq;
    #elif defined(GROUND) || defined(WATER)
    #else
      attribute vec2 uw; varying vec2 vU; flat varying float vSeed;
    #endif`;
  const FP = `
    precision highp sampler2DArray; uniform sampler2DArray tA,tB; uniform float uWet; ${FOG}
    varying vec3 vWP; varying vec3 vWN; flat varying int vL; varying vec3 vD; vec4 sA,sB; float gAO,gEm; vec3 gEmi;
    #ifdef TRI
      varying vec3 vO; varying vec3 vON; varying mat3 vR; uniform float uTile,uPulse,uHit,uDis; uniform vec3 uTint;
    #elif defined(GROUND) || defined(WATER)
    #else
      varying vec2 vU; flat varying float vSeed;
    #endif
    float SC[20]=float[20](${SCALE.map(v => (1 / v).toFixed(4)).join(',')});
    float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
    vec3 bump(vec3 n,vec3 P,vec2 uv,vec2 m){ vec3 q0=dFdx(P),q1=dFdy(P); vec2 s0=dFdx(uv),s1=dFdy(uv); vec3 a=cross(q1,n),b=cross(n,q0); vec3 T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y; float d=max(dot(T,T),dot(B,B)); float k=d==0.?0.:inversesqrt(d); return normalize(n+(T*m.x+B*m.y)*k); }
  `;
  function make(kind, opt = {}) {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: opt.double ? THREE.DoubleSide : THREE.FrontSide, envMapIntensity: opt.env || (kind === 'TRI' ? 1.9 : kind === 'GROUND' ? 1.7 : 1.3) });
    m.defines = { ...(m.defines || {}), [kind]: '' };
    const own = m.userData.u = { uTile: { value: opt.tile || 1 }, uPulse: { value: 1 }, uHit: { value: 0 }, uDis: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uDq: { value: new THREE.Vector4(0, 0, 0, 1) } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, own);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP)
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 wq=vec4(transformed,1.); vec3 wn=objectNormal;
          #ifdef USE_INSTANCING
            wq=instanceMatrix*wq; wn=mat3(instanceMatrix)*wn;
          #endif
          vWP=(modelMatrix*wq).xyz; vWN=normalize(mat3(modelMatrix)*wn); vL=int(dat.x+.5); vD=vec3(dat.y/255.,dat.z/127.5-1.,dat.w/255.);
          #ifdef TRI
            vO=position*uDq.w+uDq.xyz; vON=normal;
            #ifdef USE_SKINNING
              vR=mat3(viewMatrix)*mat3(boneMatX*skinWeight.x+boneMatY*skinWeight.y+boneMatZ*skinWeight.z+boneMatW*skinWeight.w);
            #else
              vR=mat3(modelViewMatrix);
            #endif
          #elif defined(GROUND) || defined(WATER)
          #else
            vU=uw/256.;
            #ifdef USE_INSTANCING
              vSeed=fract(instanceMatrix[3].x*.713+instanceMatrix[3].z*.317);
            #else
              vSeed=.37;
            #endif
          #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FP)
        .replace('#include <map_fragment>', `
          gAO=vD.x; gEm=vD.z; gEmi=vec3(0.); float cv=vD.y; float big=vn(vWP.xz*.11+vWP.y*.07), mid=vn(vWP.xz*.63+vWP.yx*.41); vec3 wN=normalize(vWN); float up=clamp(wN.y,0.,1.); float metal=0.; vec2 nm; vec3 dN=vec3(0.);
          #if defined(WATER)
            vec2 w1=vWP.xz*.16+vec2(uTime*.012,uTime*.009), w2=vWP.xz*.37-vec2(uTime*.016,-uTime*.007); nm=(texture(tB,vec3(w1,8.)).xy+texture(tB,vec3(w2,8.)).xy-1.)*.16; sA=vec4(.012,.016,.017,1.); sB=vec4(.5,.5,.05,1.); dN=vec3(nm.x,0.,nm.y); gAO=.9;
          #elif defined(GROUND)
            vec2 p=vWP.xz; float road=vD.x, sq=vD.z; vec3 k1=vec3(p*SC[6],6.), k2=vec3(p*SC[7]+.31,7.), k3=vec3(p*SC[17]*1.3,17.), k4=vec3(p*SC[18]+.5,18.);
            vec4 a1=texture(tA,k1),b1=texture(tB,k1),a2=texture(tA,k2),b2=texture(tB,k2),a3=texture(tA,k3),b3=texture(tB,k3); if(sq>.5){ a1=texture(tA,k4); b1=texture(tB,k4); }
            float n1=vn(p*.17)*.6+vn(p*.53)*.3+vn(p*2.1)*.1; float wm=smoothstep(-.12,.12,(n1-.52-road*.30+.06)*1.2+(a2.a-a1.a)*.35); float wa=smoothstep(.0,.25,vn(p*.09+7.)*.7+vn(p*.9)*.25-.56+(1.-a1.a)*.22-road*.02);
            sA=mix(a1,a2,wm); sB=mix(b1,b2,wm); sA=mix(sA,vec4(a3.rgb*1.15,sA.a),wa*.85); sB=mix(sB,b3,wa*.8); nm=sB.xy*2.-1.; float pud=vn(p*.21+3.)*.65+vn(p*.71)*.35; pud=smoothstep(.50,.66,pud+(.5-sA.a)*.30-wa*.22); pud*=uWet*1.3; pud=min(pud,1.);
            nm*=mix(1.15,.03,pud); sB.z=mix(sB.z*mix(1.,.72,uWet),.045,pud); sA.rgb*=mix(1.,.40,pud)*mix(1.,.72,uWet*(1.-wa)); dN=vec3(nm.x,0.,nm.y); gAO=mix(sB.w,1.,pud)*mix(.75,1.,sA.a)*clamp(vD.y,0.,1.);
          #elif defined(TRI)
            int L=vL; vec3 n=normalize(vON), w=pow(abs(n),vec3(5.)); w/=w.x+w.y+w.z; float sc=SC[L]*uTile; if(L==10||L==11||L==13||L==14) sc=SC[L]*(uTile<2.?1.2:uTile*.5); vec3 q=vO*sc; vec3 uvx=vec3(q.zy,L),uvy=vec3(q.xz,L),uvz=vec3(q.xy,L);
            sA=texture(tA,uvx)*w.x+texture(tA,uvy)*w.y+texture(tA,uvz)*w.z; vec4 bx=texture(tB,uvx),by=texture(tB,uvy),bz=texture(tB,uvz); sB=bx*w.x+by*w.y+bz*w.z; bx.xy=bx.xy*2.-1.; by.xy=by.xy*2.-1.; bz.xy=bz.xy*2.-1.; dN=vec3(0.,bx.y,bx.x)*w.x+vec3(by.x,0.,by.y)*w.y+vec3(bz.x,bz.y,0.)*w.z;
            float e=clamp(cv,0.,1.), c=clamp(-cv,0.,1.); sA.rgb*=uTint;
            if(L==10){ metal=.92; sA.rgb=mix(sA.rgb*.62,vec3(.72,.72,.70),e*.75); sB.z=mix(clamp(sB.z+.06,.2,1.),.24,e); sA.rgb*=1.-c*.75; sB.z+=c*.3; float gr=smoothstep(.45,.75,mid+c*.5-e*.5); sA.rgb=mix(sA.rgb,vec3(.10,.085,.07),gr*.35); metal*=1.-gr*.35; }
            else if(L==14){ metal=.85; sA.rgb=mix(sA.rgb*.8,vec3(.95,.68,.36),e*.6)*(1.-c*.7); sB.z=mix(sB.z,.26,e*.6); dN*=.6; }
            else if(L==13){ sA.rgb*=vec3(.30,.10,.085)*(1.+e*.6)*(1.-c*.5); sB.z=.95; dN*=.7; }
            else if(L==11){ sA.rgb*=.8+e*1.1; dN*=.6; }
            else { sA.rgb*=(.72+e*.95)*(1.-c*.45); float mo=smoothstep(.45,.8,up*.7+mid*.45)*(uTile>2.?.55:.0); sA.rgb=mix(sA.rgb,vec3(.055,.065,.032),mo); float as=smoothstep(.55,.9,up*.6+big*.4+mid*.25-.15)*.5; sA.rgb=mix(sA.rgb,vec3(.20,.19,.18),as*(uTile>2.?1.:.35)); }
            if(L==15){ vec3 vd=normalize(uCam-vWP); float fr=pow(clamp(dot(wN,vd),0.,1.),1.3); float fl=.75+.25*sin(uTime*3.+vO.y*18.)*sin(uTime*5.3+vO.x*25.); gEmi=mix(vec3(1.3,.10,.01),vec3(3.6,1.05,.20),fr*fl*(.55+.6*sA.a))*uPulse*1.35; sA.rgb*=.2; }
            gEmi+=vec3(1.6,.42,.09)*uHit*(.25+pow(1.-abs(dot(normalize(vWN),normalize(uCam-vWP))),2.))*sA.a;
            if(uDis>0.){ float dz=vn(vO.xy*uTile*4.3+vO.z*3.)*.6+vn(vO.yz*uTile*11.)*.4; float cut=dz-uDis*1.15; if(cut<0.) discard; gEmi+=vec3(3.2,.75,.12)*smoothstep(.10,0.,cut); sA.rgb*=mix(1.,.25,smoothstep(0.,.4,uDis)); }
          #else
            int L=vL; vec3 k=vec3(vU*SC[L],L); sA=texture(tA,k); sB=texture(tB,k); nm=sB.xy*2.-1.; float e=clamp(cv,0.,1.), c=clamp(-cv,0.,1.); sA.rgb*=.80+.45*big; sA.rgb*=(1.+e*.55)*(1.-c*.35);
            if(L==3||L==19||L==9){ vec3 ev=vWP-uCam; float dl=length(ev); if(dl<uNear.w&&h21(gl_FragCoord.xy)<1.1*smoothstep(uNear.w,uNear.w*.75,dl)*smoothstep(.86,.94,dot(ev,uNear.xyz)/dl)) discard; } // poutres et branches entre la caméra et l'héroïne
            if(L==0||L==8||L==16) sA.rgb*=mix(vec3(1.,.97,.92),vec3(.86,.90,.96),vSeed);
            if(L==1) sA.rgb*=mix(vec3(.98,.92,.80),vec3(.80,.82,.84),vSeed)*.92;
            if(L==13){ float hem=vU.y+.30*vn(vec2(vU.x*15.,3.))+.10*vn(vU*vec2(46.,22.)); if(hem>1.06||vn(vU*vec2(9.,7.)+5.)>.93-.10*vU.y) discard; sA=texture(tA,vec3(vU*3.,13.)); sB=texture(tB,vec3(vU*3.,13.)); nm=(sB.xy*2.-1.)*.5; sB.z=.95; sA.rgb*=vec3(.27,.085,.075)*(1.25-.6*vU.y)*(.7+.5*mid); }
            if(L==14){ metal=.8; sA.rgb=mix(sA.rgb*.75,vec3(.9,.62,.33),e*.5); nm*=.6; } if(L==19){ metal=.55; }
            float wallk=L==13?0.:1.; float grime=wallk*smoothstep(3.2,0.,vWP.y+mid*2.2-1.)*.55+smoothstep(.35,.9,vn(vec2(vU.x*1.7+vSeed*9.,vU.y*.16)))*.30*(1.-up); sA.rgb*=1.-grime*.62;
            float wetw=uWet*(.35+.65*smoothstep(.35,.7,big)); sA.rgb*=mix(1.,.70,wetw); sB.z*=mix(1.,.66,wetw*(L==5||L==4||L==8?1.:.7));
            float mo=smoothstep(.50,.80,up*.42+mid*.42+big*.22+(1.-gAO)*.18-(L==4||L==5?.10:0.)); if(L!=14&&L!=19&&L!=15&&L!=13&&gEm<.06){ vec3 mt=texture(tA,vec3(vWP.xz*.34+vWP.y*.2,12.)).rgb*vec3(.72,.82,.42); sA.rgb=mix(sA.rgb,mt,mo*.72); sB.z=mix(sB.z,.9,mo*.6); }
            float as=wallk*smoothstep(.62,.95,up*.72+mid*.30+(1.-big)*.22); sA.rgb=mix(sA.rgb,vec3(.215,.205,.20)*(.6+.6*sA.a),as*.75); sB.z=mix(sB.z,.92,as*.7); nm*=1.-as*.4;
            if(L==15){ gEmi=vec3(3.4,.85,.13)*(smoothstep(.25,.75,1.-sA.a)+.35)*(.8+.2*sin(uTime*4.+vWP.x*3.)*sin(uTime*2.7+vWP.z*4.)); }
            else if(gEm>.06){ float id=fract(gEm*7.31+vSeed*3.7), lit=step(.90,id); if(gEm>.97) lit=1.; sA.rgb=vec3(.012,.014,.018); sB.z=.16; nm*=.25; gAO=max(gAO,.5); float fl=.82+.18*sin(uTime*(3.+id*4.)+id*40.)*sin(uTime*7.1+id*9.); gEmi=lit*vec3(2.1,.80,.20)*fl*(.45+.75*vn(vU*3.1+id*7.)); }
          #endif
          diffuseColor.rgb=sA.rgb*sA.rgb*mix(vec3(1.),sA.rgb,.15)*1.10;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(sB.z,.04,1.);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal;')
        .replace('#include <normal_fragment_maps>', `
          #ifdef TRI
            { vec3 on=normalize(vON); vec3 g=dN-on*dot(dN,on); vec3 t=normalize(vR*normalize(on+g*.95)); normal=t*(gl_FrontFacing||true?1.:-1.); 
              #ifdef DOUBLE_SIDED
                normal=dot(normal,normalize(vViewPosition))<-.25?-normal:normal;
              #endif
            }
          #elif defined(GROUND)||defined(WATER)
            normal=normalize((viewMatrix*vec4(normalize(wN+dN),0.)).xyz);
          #else
            normal=bump(normal,-vViewPosition,vU,nm*1.15);
          #endif`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=gEmi;')
        .replace('#include <aomap_fragment>', `
          float ao=gAO*gAO*mix(.55,1.,sB.w)*mix(.75,1.,sA.a); 
          #ifdef TRI
            ao=gAO*mix(.6,1.,sB.w);
          #endif
          reflectedLight.indirectDiffuse*=ao; reflectedLight.directDiffuse*=mix(.45,1.,smoothstep(0.,.5,gAO)); reflectedLight.directSpecular*=smoothstep(.0,.45,gAO);
          #if defined(USE_ENVMAP)
            float nv=saturate(dot(geometryNormal,geometryViewDir)); reflectedLight.indirectSpecular*=clamp(pow(nv+ao,exp2(-16.*material.roughness-1.))-1.+ao,0.,1.);
          #endif`)
        .replace('#include <fog_fragment>', `{ float f=fogAmount(uCam,vWP); vec3 rd=normalize(vWP-uCam); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogTint(rd),f); }`)
        .replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '').replace('#include <opaque_fragment>', 'gl_FragColor=vec4(outgoingLight,1.);');
      /* matrices d'os gardées pour l'orientation du relief */
    };
    m.customProgramCacheKey = () => kind + (opt.double ? 'd' : '');
    return m;
  }
  return { U, FOG, load, make, SCALE };
})();
