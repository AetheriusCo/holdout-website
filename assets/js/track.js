/* HOLDOUT hero: a night track drawn live on the GPU (WebGL2, one fragment shader).
   Two lanes, two runners of light: green is you, orange is your rival.
   They trade the lead, and every 21 "days" they cross the line together.
   No libraries. Pauses offscreen; for visitors who ask for less motion it runs slower. */
(function () {
  "use strict";
  var canvas = document.querySelector("[data-track]");
  if (!canvas) return;
  var gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) { canvas.classList.add("is-fallback"); return; }

  var VS = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "#version 300 es",
    "precision highp float;",
    "uniform vec2 R;uniform float T;uniform vec2 M;uniform float A;",
    "out vec4 o;",
    "const vec3 YOU=vec3(.482,.941,.51);const vec3 RIV=vec3(1.,.42,.208);",
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float line(float x,float w){float f=fwidth(x)*1.2;return 1.-smoothstep(w-f,w+f,abs(x));}",
    // the runner's distance ahead of the camera: they trade the lead, then meet
    "float run(float t,float ph){return 8.5+2.2*sin(t*.37+ph)+.7*sin(t*.91+ph*1.7);}",
    "void main(){",
    "  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;",
    "  float cx=M.x*.3;float tilt=-.01+M.y*.02;",
    "  vec3 ro=vec3(cx+2.6,.95,0.);vec3 rd=normalize(vec3(uv.x-.12,uv.y-tilt,1.05));",
    "  vec3 col=vec3(0.);",
    // sky: the night, a haze of both colours at the horizon, a few stars
    "  float hz=uv.y-tilt+.02;",
    "  vec3 sky=mix(vec3(.05,.04,.14),vec3(.02,.018,.07),smoothstep(0.,.6,hz));",
    "  sky+=YOU*.10*exp(-abs(hz)*9.)*smoothstep(.3,-.4,uv.x)+RIV*.09*exp(-abs(hz)*9.)*smoothstep(-.3,.4,uv.x);",
    "  sky+=vec3(.35,.32,.9)*.07*exp(-abs(hz)*3.);",
    "  vec2 sg=floor(uv*90.);vec2 sf=fract(uv*90.)-.5;float st=step(.985,h21(sg))*smoothstep(.04,.09,.5-length(sf)*1.)*0.+step(.985,h21(sg))*exp(-dot(sf,sf)*60.)*smoothstep(.02,.25,hz);",
    "  sky+=st*(.5+.5*sin(T*2.+h21(sg+3.)*40.))*.55;",
    // floodlights: two soft beams from above
    "  float b1=exp(-pow((uv.x+.55-uv.y*.5)*4.,2.))*smoothstep(-.1,.5,uv.y);",
    "  float b2=exp(-pow((uv.x-.6+uv.y*.45)*4.,2.))*smoothstep(-.1,.5,uv.y);",
    "  sky+=vec3(.55,.55,1.)*.035*(b1+b2);",
    "  col=sky;",
    "  if(rd.y<0.){",
    "    float t=ro.y/-rd.y;vec3 p=ro+rd*t;float x=p.x,z=p.z;",
    "    float fog=exp(-t*.075);",
    // rubber: dark, with grain that streams toward you
    "    float zs=z+T*3.2;",
    "    vec3 g=vec3(.045,.038,.11)+.012*h21(floor(vec2(x*60.,zs*30.)));",
    "    float onTrack=1.-smoothstep(1.75,1.8,abs(x));",
    "    g=mix(vec3(.02,.03,.04),g,onTrack);",
    // lane lines and the day lines that rush past
    "    float lanes=max(max(line(x+1.8,.012),line(x,.012)),line(x-1.8,.012));",
    "    float days=line(fract(zs/2.)-.5,.006*t)*onTrack*.6;",
    "    g+=vec3(.75,.74,.95)*(lanes*.35+days*.16);",
    // the two trails: a hot core, a wide glow, and their reflection on the rubber
    "    float ry=run(T,0.),rr=run(T,2.4);",
    "    float dy=x+.9,dr=x-.9;",
    "    float ty=smoothstep(ry+.05,ry-.6,z)*smoothstep(0.,2.,z);",
    "    float tr=smoothstep(rr+.05,rr-.6,z)*smoothstep(0.,2.,z);",
    "    float fadeY=.35+.65*smoothstep(0.,ry,z),fadeR=.35+.65*smoothstep(0.,rr,z);",
    "    g+=YOU*(line(dy,.08)*1.8+exp(-abs(dy)*2.6)*.75)*ty*fadeY;",
    "    g+=RIV*(line(dr,.08)*1.8+exp(-abs(dr)*2.6)*.75)*tr*fadeR;",
    // the runners' heads
    "    float hy=exp(-length(vec2(dy,(z-ry)*.5))*5.),hr=exp(-length(vec2(dr,(z-rr)*.5))*5.);",
    "    g+=(YOU*1.2+.6)*hy*1.6+(RIV*1.2+.6)*hr*1.6;",
    "    g+=YOU*exp(-length(vec2(dy*.6,z-ry))*1.4)*.22+RIV*exp(-length(vec2(dr*.6,z-rr))*1.4)*.22;",
    "    col=mix(sky,g,fog);",
    "  }",
    // the heads seen against the horizon glow: a little bloom above the ground
    
    "  col*=1.-.35*dot(uv*.9,uv*.9);",
    "  col=1.-exp(-col*1.5);",
    "  col+=(h21(gl_FragCoord.xy+fract(T)*100.)-.5)*.018;",
    "  o=vec4(col*A,1.);",
    "}"
  ].join("\n");

  function sh(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s)); }
    return s;
  }
  var prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { canvas.classList.add("is-fallback"); return; }
  gl.useProgram(prog);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var uR = gl.getUniformLocation(prog, "R"), uT = gl.getUniformLocation(prog, "T"), uM = gl.getUniformLocation(prog, "M"), uA = gl.getUniformLocation(prog, "A");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  function size() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    var s = w * h > 2.2e6 ? 0.75 : 1; // big screens: render a little under and let the browser scale
    canvas.width = Math.round(w * dpr * s); canvas.height = Math.round(h * dpr * s);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  size(); window.addEventListener("resize", size);

  var mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener("pointermove", function (e) {
    tx = (e.clientX / window.innerWidth) * 2 - 1; ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  var visible = true, start = performance.now(), fade = 0;
  new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) requestAnimationFrame(frame); }).observe(canvas);

  function draw(t) {
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    fade = Math.min(1, fade + 0.02);
    gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uT, t);
    gl.uniform2f(uM, mx, my); gl.uniform1f(uA, fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) {
    if (!visible || document.hidden) return;
    draw(((now - start) / 1000) * (reduce ? 0.6 : 1)); // less motion asked for: the same race, slower
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && visible) requestAnimationFrame(frame); });
  requestAnimationFrame(frame);
  canvas.classList.add("is-live");
})();
