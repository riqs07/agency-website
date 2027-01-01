// The statement hero, its scroll window, the liquid closing band and the quote intro. Needs GSAP and ScrollTrigger
// loaded first (smooth scrolling comes from assets/fx/fx.js). Each part does nothing if its markup is missing.
(() => {
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* quote intro: the line rises in, holds about a second, slips out the top and the screen lifts away.
     Off with ?pre=none in the address; the text comes from data-quote on <body>. */
  const enter = () => { html.classList.add('hx-in'); html.classList.remove('hx-loading'); };
  const pre = new URLSearchParams(location.search).get('pre');
  if (reduce || pre === 'none' || !document.querySelector('.hx-hero')) enter();
  else {
    html.classList.add('hx-loading');
    const q = document.createElement('div');
    q.className = 'hx-quote'; q.setAttribute('aria-hidden', 'true');
    q.innerHTML = `<p><span>${document.body.dataset.quote || 'AI, made <em>simple.</em>'}</span></p>`;
    document.body.append(q);
    requestAnimationFrame(() => requestAnimationFrame(() => q.classList.add('is-shown')));
    setTimeout(() => q.classList.add('is-leaving'), 1300);
    setTimeout(() => { q.classList.add('is-done'); enter(); }, 1650);
    setTimeout(() => q.remove(), 2700);
  }

  /* the statement: size the headline so its widest line runs edge to edge, never taller than the space it has */
  const hero = document.querySelector('.hx-hero');
  if (hero) {
    const h = hero.querySelector('.hx-hero__type');
    const fit = () => {
      h.style.fontSize = '100px';
      const w = Math.max(...[...h.querySelectorAll('.hx-mask > span')].map((s) => s.getBoundingClientRect().width));
      const cs = getComputedStyle(hero);
      const room = hero.clientHeight - hero.querySelector('.hx-hero__row').offsetHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 70;
      h.style.fontSize = Math.min((100 * h.clientWidth / w) * 0.995, room / (2 * 0.86)) + 'px';
    };
    fit(); addEventListener('resize', fit); document.fonts && document.fonts.ready.then(fit);
    if (hasGsap && !reduce) gsap.to(h, { yPercent: -18, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* the top bar stays clear while it sits over the page's opening liquid section (the home statement or a page intro) */
  const top = hero || document.querySelector('main > section[data-surface]:first-of-type');
  const bar = document.querySelector('.nav');
  if (top && bar) {
    const tone = () => bar.classList.toggle('is-clear', scrollY < top.offsetTop + top.offsetHeight - bar.offsetHeight);
    tone(); addEventListener('scroll', tone, { passive: true }); addEventListener('resize', tone);
  } else if (bar) bar.classList.remove('is-clear');

  /* the window opens from a rounded panel peeking up from below to full screen while its section is pinned */
  const stage = document.querySelector('.hx-stage');
  if (stage && hasGsap && !reduce) {
    const win = stage.querySelector('.hx-stage__win');
    const start = innerWidth < 700 ? 'inset(6% 10% 40% 10% round 18px)' : 'inset(4% 30% 34% 30% round 24px)';
    gsap.timeline({ scrollTrigger: { trigger: stage, start: 'top top', end: '+=140%', scrub: 0.6, pin: true } })
      .fromTo(win, { clipPath: start }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1 }, 0)
      .to(win.querySelector('img'), { scale: 1, ease: 'power2.out', duration: 1 }, 0)
      .fromTo(stage.querySelector('.hx-stage__cap'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3 }, 0.75);
  }

  /* liquid surface: drawn live on the canvas inside any section marked data-surface (the home hero and the closing
     band). The look is pearl, with blue light at the edges. data-detail="ripple" (the
     default) is finer and ripples under the pointer; "calm" is softer. Each one only draws while it is on screen. */
  // each surface is set up only once the intro has finished and it is near the screen, so compiling its shader
  // never lands in the middle of an animation
  const afterIntro = (fn) => {
    if (!html.classList.contains('hx-loading')) return fn();
    const mo = new MutationObserver(() => { if (!html.classList.contains('hx-loading')) { mo.disconnect(); setTimeout(fn, 120); } });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
  };
  document.querySelectorAll('[data-surface]').forEach((el) => afterIntro(() => {
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); mountSurface(el); } }, { rootMargin: '800px 0px' });
    io.observe(el);
  }));
  function mountSurface(end) {
    const cv = end.querySelector('canvas');
    const gl = cv && cv.getContext('webgl', { antialias: false });
    if (!gl) return;
    const DETAIL = {
      ripple: { SCALE: '1.7', SPEED: '1.6', OCT: 5, SWELL: '.32', RIP: '1.', WARP: '2.8' },
      // no glow under the pointer: the path it takes drops rings into the surface that spread out and fade
      trail: { SCALE: '1.7', SPEED: '1.6', OCT: 5, SWELL: '0.', RIP: '0.', WARP: '2.8', TRAIL: true },
      calm: { SCALE: '1.15', SPEED: '1.0', OCT: 4, SWELL: '.28', RIP: '0.', WARP: '2.4' },
    };
    const SHADE = {
      light: `vec3 lo=vec3(.74,.78,.90),mid=vec3(.93,.94,.97),hi=vec3(1.);
        vec3 b=mix(lo,mid,smoothstep(.25,.6,h));b=mix(b,hi,smoothstep(.62,.95,h));
        float fre=pow(1.-max(n.z,0.),1.6);
        vec3 c=b*(.78+.28*dif)+spe*.35+fre*vec3(.26,.39,.94)*.22;
        c=mix(c,vec3(.97,.97,.96),.12*length(uv-.5));`,
    };
    const DROPS = 28;
    const frag = (P, shade) => `precision highp float;
  uniform vec2 R; uniform float T; uniform vec2 M; uniform float V; uniform vec4 D[${DROPS}];
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),u.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x),u.y);}
  float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<${P.OCT};i++){v+=a*n2(p);p=r*p*2.03;a*=.5;}return v;}
  float H(vec2 p,vec2 m){float t=T*${P.SPEED};
    vec2 q=vec2(fbm(p+t*.025),fbm(p+vec2(5.2,1.3)-t*.02));
    vec2 w=vec2(fbm(p+${P.WARP}*q+vec2(1.7,9.2)+t*.03),fbm(p+${P.WARP}*q+vec2(8.3,2.8)));
    float d=length(p-m);
    float tr=0.;${P.TRAIL ? `
    for(int i=0;i<${DROPS};i++){vec4 k=D[i];float a=T-k.z;
      vec2 c=(k.xy-.5)*vec2(R.x/R.y,1.)*${P.SCALE};
      float r=a*.42,x=length(p-c)-r;
      tr+=k.w*sin(x*20.)*exp(-x*x*45.)*exp(-a*1.2)*smoothstep(0.,.1,a)*step(a,3.5)/(1.+r*2.5);}` : ''}
    return fbm(p+2.*w)+${P.SWELL}*exp(-d*d*2.)+${P.RIP}*.05*V*sin(d*14.-T*6.)*exp(-d*1.6)+.22*tr;}
  void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;
    vec2 p=(uv-.5)*vec2(asp,1.)*${P.SCALE};vec2 m=(M-.5)*vec2(asp,1.)*${P.SCALE};
    float e=.004;float h=H(p,m);
    vec3 n=normalize(vec3(-(H(p+vec2(e,0),m)-h)/e*.08,-(H(p+vec2(0,e),m)-h)/e*.08,1.));
    vec3 L=normalize(vec3(-.45,.55,.75));float dif=max(dot(n,L),0.);
    float spe=pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.),44.);
    ${shade}
    c+=(h21(gl_FragCoord.xy+T)-.5)*.02;
    gl_FragColor=vec4(c,1.);}`;
    const mk = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const vert = mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    let pr, uR, uT, uM, uV, uD;
    function build() {
      const look = 'light';
      const detail = DETAIL[end.dataset.detail] ? end.dataset.detail : 'ripple';
      end.dataset.liquid = look;
      if (pr) gl.deleteProgram(pr);
      pr = gl.createProgram(); gl.attachShader(pr, vert); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, frag(DETAIL[detail], SHADE[look]))); gl.linkProgram(pr); gl.useProgram(pr);
      const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const U = (n) => gl.getUniformLocation(pr, n); uR = U('R'); uT = U('T'); uM = U('M'); uV = U('V'); uD = U('D');
    }
    build();
    const size = () => { const d = Math.min(1.25, devicePixelRatio || 1) * 0.72; cv.width = end.clientWidth * d; cv.height = end.clientHeight * d; gl.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener('resize', size);
    const m = { x: .65, y: .55, tx: .65, ty: .55, v: 0 }; let vis = false;
    // the trail: each stretch of pointer travel drops a ring where it passed, stronger when the pointer moves faster
    const drops = new Float32Array(DROPS * 4).fill(-100); let di = 0, last = null;
    end.addEventListener('pointermove', (e) => {
      const r = end.getBoundingClientRect(); const nx = (e.clientX - r.left) / r.width, ny = 1 - (e.clientY - r.top) / r.height;
      m.v = Math.min(1, m.v + Math.hypot(nx - m.tx, ny - m.ty) * 6); m.tx = nx; m.ty = ny;
      const t = performance.now() / 1000, asp = r.width / r.height;
      if (!last) { last = { x: nx, y: ny, t }; return; }
      const gap = Math.hypot((nx - last.x) * asp, ny - last.y);
      if (gap < .045) return;
      const speed = gap / Math.max(.016, t - last.t);
      drops.set([nx, ny, t, Math.min(1, .35 + speed * .35)], di * 4); di = (di + 1) % DROPS;
      last = { x: nx, y: ny, t };
    });
    end.addEventListener('pointerleave', () => { last = null; });
    new IntersectionObserver(([en]) => { vis = en.isIntersecting; }).observe(end);
    const draw = (now) => { gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, now / 1000); gl.uniform2f(uM, m.x, m.y); gl.uniform1f(uV, m.v); gl.uniform4fv(uD, drops); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    if (reduce) { draw(8000); return; }  // one still frame
    (function f(now) {
      requestAnimationFrame(f);
      if (!vis) return;
      m.x += (m.tx - m.x) * .06; m.y += (m.ty - m.y) * .06; m.v *= .96;
      draw(now);
    })(0);
  }
})();
