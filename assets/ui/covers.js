// Liquid covers: stills from the same liquid as the home hero, on any element with data-tint (and data-seed) that holds
// a <canvas>. One tint per topic or level, and a different patch of liquid for each seed. One hidden WebGL canvas paints
// them all; hovering the card a cover sits in sets it drifting. Used by the guide cards and the Training levels.
(() => {
  const covers = [...document.querySelectorAll('[data-tint]')].filter((el) => el.querySelector(':scope > canvas'));
  if (!covers.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: true });
  if (!gl) return;
  // per topic: the color in the low parts of the liquid, and the light at its edges
  const TINT = {
    tasks: [[.99, .79, .64], [.96, .42, .22]],
    prompting: [[.68, .75, .97], [.26, .39, .94]],
    tools: [[.70, .89, .80], [.12, .56, .46]],
    basics: [[.83, .76, .98], [.50, .30, .92]],
    'real-estate': [[.97, .86, .60], [.84, .55, .12]],
    listings: [[.97, .86, .60], [.84, .55, .12]],
    clients: [[.98, .78, .80], [.88, .30, .42]],
    // the Training levels
    start: [[.68, .75, .97], [.26, .39, .94]],
    l1: [[.83, .76, .98], [.50, .30, .92]],
    l2: [[.70, .89, .80], [.12, .56, .46]],
    l3: [[.99, .79, .64], [.96, .42, .22]],
  };
  const frag = `precision highp float;
  uniform vec2 R; uniform float T; uniform vec3 LO; uniform vec3 FR;
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),u.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x),u.y);}
  float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){v+=a*n2(p);p=r*p*2.03;a*=.5;}return v;}
  float H(vec2 p){float t=T*1.6;
    vec2 q=vec2(fbm(p+t*.025),fbm(p+vec2(5.2,1.3)-t*.02));
    vec2 w=vec2(fbm(p+2.8*q+vec2(1.7,9.2)+t*.03),fbm(p+2.8*q+vec2(8.3,2.8)));
    return fbm(p+2.*w);}
  void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;
    vec2 p=(uv-.5)*vec2(asp,1.)*1.5;
    float e=.004;float h=H(p);
    vec3 n=normalize(vec3(-(H(p+vec2(e,0))-h)/e*.08,-(H(p+vec2(0,e))-h)/e*.08,1.));
    vec3 L=normalize(vec3(-.45,.55,.75));float dif=max(dot(n,L),0.);
    float spe=pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.),44.);
    vec3 mid=mix(LO,vec3(1.),.62),hi=vec3(1.);
    vec3 b=mix(LO,mid,smoothstep(.25,.62,h));b=mix(b,hi,smoothstep(.66,.98,h));
    float fre=pow(1.-max(n.z,0.),1.6);
    vec3 c=b*(.8+.26*dif)+spe*.35+fre*FR*.3;
    c+=(h21(gl_FragCoord.xy)-.5)*.02;
    gl_FragColor=vec4(c,1.);}`;
  const mk = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['R', 'T', 'LO', 'FR'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });

  const state = new Map();   // cover -> { t }
  function paint(el) {
    const c = el.querySelector(':scope > canvas');
    const w = el.clientWidth, h = el.clientHeight;
    if (!w) return;
    const d = Math.min(1.5, devicePixelRatio || 1) * 0.8;
    const W = Math.round(w * d), Hh = Math.round(h * d);
    if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; }
    if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
    let s = state.get(el);
    if (!s) { s = { t: +el.dataset.seed * 13.7 }; state.set(el, s); }
    const [lo, fr] = TINT[el.dataset.tint] || TINT.prompting;
    gl.viewport(0, 0, W, Hh);
    gl.uniform2f(U.R, W, Hh); gl.uniform1f(U.T, s.t);
    gl.uniform3fv(U.LO, lo); gl.uniform3fv(U.FR, fr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    c.getContext('2d').drawImage(cv, 0, 0);
  }
  const io = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) paint(en.target); }), { rootMargin: '400px 0px' });
  covers.forEach((el) => io.observe(el));
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => covers.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight + 400) paint(el); }), 150); });
  document.fonts && document.fonts.ready.then(() => covers.forEach(paint));
  // a cover whose data-tint changes (the level picker on Training) repaints in its new color
  new MutationObserver((ms) => ms.forEach((m) => { if (covers.includes(m.target)) paint(m.target); })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-tint'] });
  if (reduce) return;

  // hover: the liquid drifts, then eases to a stop where it is
  covers.forEach((el) => {
    let raf = 0, last = 0, until = 0;
    const loop = (now) => {
      const s = state.get(el); if (!s) return;
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
      s.t += dt * Math.max(0, Math.min(1, (until - now) / 900));
      paint(el);
      raf = now < until ? requestAnimationFrame(loop) : 0;
    };
    const run = (ms) => { until = performance.now() + ms; if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
    const card = el.closest('.bc, .tr-step, [data-cover-hover]') || el;
    card.addEventListener('pointerenter', () => run(1e9));
    card.addEventListener('pointerleave', () => run(900));
  });
})();
