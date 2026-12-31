import{B as e,E as t,G as n,J as r,K as i,O as a,P as o,Q as s,U as c,Z as l,_ as u,a as d,d as f,f as p,g as m,h,l as g,nt as _,o as v,p as y,q as b,v as x,z as S}from"./C9D5I2Uc.js";import"./xihTtKlq.js";var C=`data-theme`,w=`[data-theme='light'], [data-theme='dark']`,T=`(prefers-color-scheme: dark)`;function E(e,t){let n=(e?.closest(w))?.getAttribute(C);return n===`light`||n===`dark`?n:t?`dark`:`light`}function D(e,t){let n=window.matchMedia(T),r=E(e,n.matches);t(r);let i=()=>{let i=E(e,n.matches);i!==r&&(r=i,t(i))};n.addEventListener(`change`,i);let a=new MutationObserver(i);return a.observe(e.ownerDocument.documentElement,{subtree:!0,attributes:!0,attributeFilter:[C]}),()=>{n.removeEventListener(`change`,i),a.disconnect()}}var O={layout:`slats`,palette:`red`,angle:45,count:10,tileSize:36,hollow:0,grain:1,speed:1,isPouring:!0,surface:`dark`},k={red:{base:[.78,0,.1],high:[1,.3,.36],deep:[.22,0,.03],cool:[.42,0,.06]},pink:{base:[1,0,.5],high:[1,.85,.95],deep:[.25,.15,.6],cool:[.31,.89,.76]},violet:{base:[.47,.2,.9],high:[.88,.82,1],deep:[.1,.25,.6],cool:[1,.2,.6]},mono:{base:[.85,.85,.87],high:[1,1,1],deep:[.25,.25,.3],cool:[.5,.5,.55]}},A=[0,0,0],j=[1,1,1],M=1.5,N=`pointer-events-none absolute inset-0 h-full w-full overflow-hidden`,P=`attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`,F=`
precision highp float;
uniform vec2 u_res;
uniform float u_time;
// Seconds since the field first showed, on the wall clock: the pour, which no speed touches.
uniform float u_reveal;
// The grain's side and a triangle's side, in device pixels.
uniform float u_cell;
uniform float u_tile;
// 1 for the tiles layout, 0 for the slats.
uniform float u_tiles;
uniform float u_angle;
uniform float u_count;
// How many slats are taken out from the middle.
uniform float u_hollow;
// The boxes the field parts before, in its own units (min x, min y, max x, max y), and how many.
uniform vec4 u_clear[4];
uniform float u_clearCount;
uniform vec3 u_bg;
// 1 on a white surface: the colour is laid over the white by its own strength instead of being
// added to black, so the thin tones pale towards the white rather than darkening into smudges.
uniform float u_light;
uniform vec3 u_base;
uniform vec3 u_high;
uniform vec3 u_deep;
uniform vec3 u_cool;

float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }

// Smooth value noise, for light that is uneven without any pattern to it.
float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = hash(i), b = hash(i + vec2(1.0, 0.0));
	float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// One slat, j, at this point: its level (how much colour), x (where across it the point is, 0 at
// the crisp edge), and its two random draws; cover is how much it hides what lies under it.
vec4 slat(float j, float u, float v, vec2 p, float t, float R, float S, out float cover) {
	float vc = (j + 0.5) * S;
	float lv = v - j * S;
	float env = sqrt(max(0.0, 1.0 - (vc / R) * (vc / R)));

	// Each slat lives on its own: its own pace, phase and bend.
	float r1 = hash(vec2(j, 1.7));
	float r2 = hash(vec2(j, 5.3));
	float r3 = hash(vec2(j, 9.1));
	float pace = 0.18 + 0.22 * r1;

	// Most of the field is black: a slat is broad only near the middle, wider there than its step,
	// and thins to a line towards the screen's edges, where now and then one is a line throughout.
	// A slat is a thin line only for a while, each on its own slow clock, never for good: a slat
	// fixed as a line would leave a step of black under it that never fills.
	float thinPhase = 0.5 + 0.5 * sin(t * (0.04 + 0.05 * r2) + r2 * 6.28 + r1 * 3.1);
	float thinLine = smoothstep(0.6, 0.9, thinPhase) * (1.0 - smoothstep(0.7, 0.9, env));
	// An outer slat is narrow by the field's round shape, which would leave the rest of its step
	// black for good; so it breathes, widening now and then on its own clock to fill its step.
	float swell = smoothstep(0.25, 0.85, 0.5 + 0.5 * sin(t * (0.06 + 0.05 * r3) + r3 * 6.28 + r1 * 2.0));
	float width = S * mix(0.05 + 1.1 * pow(env, 1.1) + 0.8 * (1.0 - env) * swell, 0.06, thinLine);
	float x = clamp(lv / width, 0.0, 1.0);
	float inside = step(0.0, lv) * step(lv, width);
	float body = inside * (1.0 - smoothstep(0.5, 1.0, x));
	float shadow = smoothstep(0.0, 0.035 * S / width, x);

	// The head, where colour grows out of black: a bent front that slides along the slat on its own
	// clock. Concave from one side only, picked per slat: one edge leads as a single horn and the
	// black bows into the red from there to the other edge. The tail dissolves the same way, slower.
	float bend = (0.22 + 0.22 * r2) * (0.75 + 0.25 * sin(t * pace * 1.3 + r3 * 6.28));
	float side = r3 > 0.5 ? x : 1.0 - x;
	float head = -0.6 * env - 0.14 + 0.14 * sin(t * pace + r1 * 6.28) + bend * side * (2.0 - side);
	float headLen = 0.1 + 0.1 * r3;
	float tail = 0.55 * env + 0.25 + 0.1 * sin(t * pace * 0.7 + r2 * 6.28) - bend * x * 0.6;
	float grow = smoothstep(head, head + headLen, u) * (1.0 - smoothstep(tail - 0.25, tail, u));
	// The pour: on opening the red is spilled in across all the slats from the two outer sides, the
	// bottom-left and the top-right, two fronts that run over the slats towards the middle line and
	// meet there, fast at first and settling at the end, as a poured liquid does. The front wavers
	// a little along the slats, so it reads as a liquid's edge and not a ruler's.
	float poured = clamp((u_reveal - 0.2) / 2.4, 0.0, 1.0);
	poured = 1.0 - pow(1.0 - poured, 3.0);
	float front = (R + 0.15) * (1.0 - poured) - 0.05;
	float waver = 0.03 * sin(u * 9.0 + sign(v) * 1.7) + 0.02 * sin(u * 23.0 - v * 5.0);
	grow *= smoothstep(front - 0.04, front + 0.02, abs(v) + waver * (1.0 - poured));

	// Darker towards the screen's edges, so the colour gathers in the middle.
	float vignette = 1.0 - smoothstep(0.35, 0.95, length(p * vec2(0.8, 1.0)));
	// Slats taken out from the middle, one at a time: the middle one first, then outwards by turns,
	// the one below, the one above. A slat taken out hides nothing, so what lies under it shows.
	float rank = j >= 0.0 ? 2.0 * j : -2.0 * j - 1.0;
	float kept = rank < u_hollow ? 0.0 : 1.0;
	cover = kept * inside * grow * (1.0 - smoothstep(0.6, 1.0, x));
	return vec4(kept * body * grow * shadow * (0.5 + 0.5 * env) * (0.55 + 0.45 * vignette), x, r1, r2);
}

// The slats' field at a point p: (level, x across the slat, the slat's two random draws). The
// slats read it at every grain; the tiles read it once per tile, at the tile's centre.
vec4 fieldAt(vec2 p, float t) {
	float a = radians(u_angle);
	// Along a slat (down and to the right) and across the slats (up and to the right).
	vec2 along = vec2(sin(a), -cos(a));
	vec2 across = vec2(cos(a), sin(a));
	float u = dot(p, along);
	float v = dot(p, across);

	float R = 0.7;
	float S = 2.0 * R / u_count;
	float i = floor(v / S);

	// The slats lie overlapped like cards: a broad one is wider than its step, so its far side runs
	// on under the next slat, and only the next one's crisp edge, with its thin shadow, parts them.
	// So each point weighs its own slat and the one before, and the later lies on top.
	float coverTop, coverUnder;
	vec4 top = slat(i, u, v, p, t, R, S, coverTop);
	vec4 under = slat(i - 1.0, u, v, p, t, R, S, coverUnder);
	float underShows = under.x * (1.0 - coverTop);
	bool isTop = top.x >= underShows;
	float level = isTop ? top.x : underShows;
	// Nothing is cut by the hero's top and bottom: the slats dissolve into the black before either
	// edge, so the field reads as lying inside the hero and not as a picture cropped by it.
	float yN = p.y + 0.5;
	level *= smoothstep(0.0, 0.22, yN) * smoothstep(0.0, 0.22, 1.0 - yN);
	float x = isTop ? top.y : under.y;
	float r1 = isTop ? top.z : under.z;
	float r2 = isTop ? top.w : under.w;

	return vec4(level, x, r1, r2);
}

// How far p is from the nearest box the field parts before; far when there is none.
float clearingAway(vec2 p) {
	float away = 1e3;
	for (int k = 0; k < 4; k++) {
		if (float(k) < u_clearCount) {
			vec4 b = u_clear[k];
			away = min(away, length(max(max(b.xy - p, p - b.zw), 0.0)));
		}
	}
	return away;
}

void main() {
	vec2 cell = floor(gl_FragCoord.xy / u_cell);
	vec2 frag = cell * u_cell + 0.5 * u_cell;
	vec2 p = (frag - 0.5 * u_res) / u_res.y;
	float t = u_time;
	float a = radians(u_angle);
	vec2 along = vec2(sin(a), -cos(a));
	vec2 across = vec2(cos(a), sin(a));
	float u = dot(p, along);
	float v = dot(p, across);

	float level;
	float x;
	float r1;
	float r2;
	float facet = 1.0;
	if (u_tiles > 0.5) {
		// The plane laid with equal triangles, one size, edge to edge: a skewed lattice whose every
		// rhomb is cut into a triangle pointing up and one pointing down, as the Attvud mark is drawn.
		float L = u_tile / u_res.y;
		float H3 = 0.8660254;
		float lb = p.y / (H3 * L);
		vec2 lat = vec2(p.x / L - 0.5 * lb, lb);
		vec2 g = floor(lat);
		vec2 f = fract(lat);
		bool isUp = f.x + f.y > 1.0;
		vec2 cl = g + (isUp ? vec2(2.0 / 3.0) : vec2(1.0 / 3.0));
		vec2 centre = vec2((cl.x + 0.5 * cl.y) * L, cl.y * H3 * L);
		vec3 bary = isUp ? vec3(1.0 - f.x, 1.0 - f.y, f.x + f.y - 1.0) : vec3(f.x, f.y, 1.0 - f.x - f.y);
		// 0 on the tile's edge, 1 at its centre.
		float edge = 3.0 * min(bary.x, min(bary.y, bary.z));
		// Each tile takes the field once, at its centre, so the colour, its concave fronts, the pour
		// and the fade all arrive tile by tile; a thin black seam parts the tiles.
		vec4 fld = fieldAt(centre, t);
		// The tiles part before the cleared boxes: a tile near one is there whole or not at all,
		// never shrunk, so every seam stays as thin as the rest. Each tile draws its own share of the
		// margin, so the clearing's edge is ragged, tile by tile, not a box.
		float room = 0.9 * L + 1.4 * L * hash(g + (isUp ? vec2(3.1, 0.0) : vec2(0.0, 7.3)));
		level = fld.x * smoothstep(0.04, 0.12, edge) * step(room, clearingAway(centre));
		x = fld.y;
		r1 = fld.z;
		r2 = fld.w;
		// A tile is a facet: the two orientations catch the light differently, as the mark's faces
		// do, and every tile is tilted a little its own way.
		float tileRand = hash(g + (isUp ? vec2(0.37, 0.0) : vec2(0.0)));
		facet = (isUp ? 1.0 : 0.8) * (0.88 + 0.24 * tileRand);
	} else {
		vec4 fld = fieldAt(p, t);
		// The slats part before the cleared boxes: round each a clearing opens, and the slats crumble
		// into grain at its rim as at their own ends. The rim wavers along the slats, so the clearing
		// is torn out of them and is not a cut-out box.
		float tear = 0.025 * vnoise(vec2(u * 14.0, v * 3.0) + t * 0.05);
		level = fld.x * smoothstep(0.03, 0.11, clearingAway(p) + tear);
		x = fld.y;
		r1 = fld.z;
		r2 = fld.w;
	}

	// Light from above, uneven: it falls stronger near the top, two broad pools drift over the field
	// on their own paths, and a slow, coarse noise breaks it into patches, so no two stretches of a
	// slat have quite the same red.
	vec2 poolA = vec2(0.35 * sin(t * 0.11), 0.2 + 0.2 * cos(t * 0.083));
	vec2 poolB = vec2(-0.4 * cos(t * 0.07 + 1.3), -0.05 + 0.25 * sin(t * 0.09 + 0.7));
	float pools = 0.75 * exp(-dot(p - poolA, p - poolA) / 0.1) + 0.5 * exp(-dot(p - poolB, p - poolB) / 0.14);
	float patches = vnoise(p * 2.2 + vec2(t * 0.04, -t * 0.03)) * 0.6 + vnoise(p * 5.0 - vec2(t * 0.06, t * 0.02)) * 0.4;
	float above = smoothstep(-0.45, 0.5, p.y);
	float light = clamp(pools + 0.55 * (patches - 0.35) + 0.35 * above, 0.0, 1.2);

	// Powder rather than a stencil: whether a dot is lit is a chance that grows with the level, and
	// every dot has its own brightness, like a grain of pigment. Inside the slat the dots are all lit
	// but still vary a little, so the body has texture too; at the edges they vary fully.
	float chance = clamp(level * 1.4, 0.0, 1.0);
	float n1 = hash(cell);
	float n2 = hash(cell + vec2(17.31, 5.77));
	bool on = chance > n1;
	float powder = mix(1.0, mix(0.5, 1.2, n2), 0.25 + 0.75 * (1.0 - chance));
	// Where the colour thins into black it passes through the palette's two thin tones.
	vec3 thin = mix(u_deep, u_cool, light * 0.6);
	float warm = smoothstep(0.18, 0.6, level);
	// Silk: a concave slat, lit at its two edges and darker in its hollow, with a sheen that rolls
	// slowly along it, each slat on its own clock.
	float hollow = 0.62 + 0.38 * pow(abs(2.0 * x - 1.0), 1.5);
	float sheen = 0.5 + 0.5 * sin(u * 7.0 - t * (0.5 + 0.4 * r2) + r1 * 6.28);
	vec3 silk = u_base * hollow * facet * (0.6 + 0.3 * sheen + 0.45 * light);
	vec3 colour = mix(thin, silk, warm);
	colour = mix(colour, u_high, (0.35 * light + 0.25 * sheen * sheen) * smoothstep(0.4, 0.95, level) * hollow);
	// An unlit dot near the slat still holds a speck of dust of its colour.
	vec3 dust = u_bg + colour * 0.1 * chance * n2;
	vec3 lit = colour * powder;
	if (u_light > 0.5) {
		// The colour's strength against the palette's body: the full red stands as itself, the thin
		// wine near the edges is mostly white, and a dust speck is a faint tint of the white.
		float body = max(max(u_base.r, u_base.g), u_base.b);
		// Where the field darkens on black, it lightens here: the colour keeps its hue at the
		// body's brightness, and how dark it was becomes how much white is laid over it, so a facet
		// in shade pales towards white instead of going muddy.
		float peak = max(max(lit.r, lit.g), lit.b);
		float strength = clamp(peak / body, 0.0, 1.0);
		vec3 hue = lit * (body / max(peak, 0.0001));
		lit = mix(u_bg, hue, strength);
		float dustPeak = max(max(colour.r, colour.g), colour.b);
		dust = mix(u_bg, colour * (body / max(dustPeak, 0.0001)), 0.12 * chance * n2);
	}
	gl_FragColor = vec4(on ? lit : dust, 1.0);
}`,I=[9,9,9,9],L=(e,t,n)=>{if(n.height<=0)return I;let r=Math.max(e.left,t.left),i=Math.min(e.right,t.right),a=e=>(e-n.left-n.width/2)/n.height,o=e=>(n.height/2-(e-n.top))/n.height;return[a(r),o(e.bottom),a(i),o(e.top)]},R=new Set([`$$slots`,`$$events`,`$$legacy`,`class`,`layout`,`palette`,`angle`,`count`,`tileSize`,`hollow`,`grain`,`speed`,`isPouring`,`clearing`,`surface`]),z=a(`<div><canvas class="ui-bg-rays__canvas svelte-xsdu32"></canvas></div>`);function B(n,a){s(a,!0);let m=d(a,`layout`,19,()=>O.layout),h=d(a,`palette`,19,()=>O.palette),y=d(a,`angle`,19,()=>O.angle),x=d(a,`count`,19,()=>O.count),S=d(a,`tileSize`,19,()=>O.tileSize),C=d(a,`hollow`,19,()=>O.hollow),w=d(a,`grain`,19,()=>O.grain),T=d(a,`speed`,19,()=>O.speed),E=d(a,`isPouring`,19,()=>O.isPouring),B=d(a,`clearing`,19,()=>[]),V=d(a,`surface`,19,()=>O.surface),H=v(a,R),U=b(null),W=0,G=0,K=b(!1);e(()=>{let e=o(U);if(!(V()!==`page`||!e))return D(e,e=>i(K,e===`dark`))});let q=r(()=>V()===`light`||V()===`page`&&!o(K)),J=r(()=>o(q)?j:A),Y=r(()=>V()===`page`?`var(--color-surface)`:`rgb(${o(J).map(e=>Math.round(e*255)).join(` `)})`);e(()=>{let e=o(U);if(!e)return;let t=e.getContext(`webgl`,{antialias:!1});if(!t)return;let n=(e,n)=>{let r=t.createShader(e);return r?(t.shaderSource(r,n),t.compileShader(r),r):null},r=t.createProgram(),i=n(t.VERTEX_SHADER,P),a=n(t.FRAGMENT_SHADER,F);if(!r||!i||!a||(t.attachShader(r,i),t.attachShader(r,a),t.linkProgram(r),!t.getProgramParameter(r,t.LINK_STATUS)))return;t.useProgram(r),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW);let s=t.getAttribLocation(r,`a`);t.enableVertexAttribArray(s),t.vertexAttribPointer(s,2,t.FLOAT,!1,0,0);let c=e=>t.getUniformLocation(r,e),l=k[h()],u=o(J),d=+!!o(q),f=B().filter(e=>!!e).slice(0,4),p=window.matchMedia(`(prefers-reduced-motion: reduce)`);G===0&&(G=performance.now());let g=()=>{let n=Math.min((window.devicePixelRatio||1)*M,3),r=Math.round(e.clientWidth*n),i=Math.round(e.clientHeight*n);if(r<=0||i<=0)return;(e.width!==r||e.height!==i)&&(e.width=r,e.height=i),t.viewport(0,0,r,i),t.uniform2f(c(`u_res`),r,i),t.uniform1f(c(`u_time`),W);let a=!E()||p.matches;t.uniform1f(c(`u_reveal`),a?99:(performance.now()-G)/1e3),t.uniform1f(c(`u_cell`),w()),t.uniform1f(c(`u_tile`),S()*n),t.uniform1f(c(`u_tiles`),+(m()===`tiles`)),t.uniform1f(c(`u_angle`),y()),t.uniform1f(c(`u_count`),x()),t.uniform1f(c(`u_hollow`),C()),t.uniform3fv(c(`u_bg`),u),t.uniform1f(c(`u_light`),d),t.uniform3fv(c(`u_base`),l.base),t.uniform3fv(c(`u_high`),l.high),t.uniform3fv(c(`u_deep`),l.deep),t.uniform3fv(c(`u_cool`),l.cool);let o=e.getBoundingClientRect(),s=new Float32Array(16);for(let e=0;e<4;e++){let t=f[e],n=I;if(t){let e=document.createRange();e.selectNodeContents(t),n=L(t.getBoundingClientRect(),e.getBoundingClientRect(),o)}s.set(n,e*4)}t.uniform4fv(c(`u_clear`),s),t.uniform1f(c(`u_clearCount`),f.length),t.drawArrays(t.TRIANGLES,0,3)},_=0,v=!0,b=performance.now(),D=e=>{cancelAnimationFrame(_);let t=Math.min((e-b)/1e3,.1);b=e,p.matches||(W+=t*T()),g(),v&&!p.matches&&(_=requestAnimationFrame(D))},O=new IntersectionObserver(([e])=>{v=e?.isIntersecting??!0,v&&D(performance.now())});O.observe(e);let A=new ResizeObserver(()=>g());A.observe(e);for(let e of f)A.observe(e);let j=()=>D(performance.now());return p.addEventListener(`change`,j),D(performance.now()),()=>{cancelAnimationFrame(_),O.disconnect(),A.disconnect(),p.removeEventListener(`change`,j)}});var X=z();p(X,e=>({class:e,"aria-hidden":`true`,"data-bg-rays":m(),...H,[f]:{background:o(Y)}}),[()=>u([N,a.class])],void 0,void 0,`svelte-xsdu32`),g(c(X),e=>i(U,e),()=>o(U)),_(X),t(n,X),l()}var V={card:{file:`share-card.png`,width:1200,height:630},profileBanner:{file:`profile-banner.png`,width:1584,height:396}},H={width:V.card.width,height:V.card.height};function U(e){if(!e.siteUrl.endsWith(`/`))throw Error(`shareMetaTags: siteUrl must end with '/': ${e.siteUrl}`);let t=new URL(e.path.replace(/^\//,``),e.siteUrl).href,n=new URL(V.card.file,e.siteUrl).href;return{canonical:t,tags:[{name:`description`,content:e.description},{property:`og:type`,content:`website`},{property:`og:url`,content:t},{property:`og:title`,content:e.title},{property:`og:description`,content:e.description},{property:`og:image`,content:n},{property:`og:image:width`,content:String(H.width)},{property:`og:image:height`,content:String(H.height)},{property:`og:image:alt`,content:e.imageAlt},{name:`twitter:card`,content:`summary_large_image`}]}}var W=``+new URL(`../assets/jost-latin-wght-normal.ObQm3Zd1.woff2`,import.meta.url).href,G=a(`<link rel="preload" as="font" type="font/woff2" crossorigin="anonymous"/>`),K=a(`<div><!> <h1 style="font-family: 'Jost Variable', 'Jost Fallback', sans-serif">Artem Attvud</h1> <p style="font-family: 'Jost Variable', 'Jost Fallback', sans-serif">Agent Platform Engineer <span aria-hidden="true" class="print:hidden">🧿</span><span aria-hidden="true" class="hidden print:inline">|</span><span class="sr-only print:hidden">,</span> Software Architect</p></div>`);function q(e,i){s(i,!0);let a=d(i,`titleEl`,15),u=d(i,`subtitleEl`,15),f=d(i,`layout`,3,`page`),p=d(i,`surface`,3,`dark`),v=d(i,`class`,3,``);var b=K();x(`t3mky6`,e=>{var n=G();S(()=>y(n,`href`,W)),t(e,n)});var C=c(b);{let e=r(()=>[a(),u()]);B(C,{layout:`tiles`,get surface(){return p()},get clearing(){return o(e)},class:`-z-1 print:hidden`})}var w=n(C,2);g(w,e=>a(e),()=>a());var T=n(w,2);g(T,e=>u(e),()=>u()),_(b),S(()=>{h(b,1,m([`relative isolate flex w-full flex-col items-center justify-center overflow-hidden print:gap-2 print:p-0 print:text-current`,p()===`page`?`text-surface-inverse`:`text-white`,f()===`banner`?`gap-6 py-4 pr-4 pl-[50%]`:`gap-4 p-4 pt-10 pb-14 md:gap-8 md:py-4 lg:gap-16`,v()])),h(w,1,m([`z-1 text-center font-bold uppercase print:text-4lg-h1`,f()===`banner`?`text-4lg-hero`:`text-lg-hero md:text-4lg-hero lg:text-xl-hero`])),h(T,1,m([`z-1 text-center font-bold uppercase print:text-lg-h2`,f()===`banner`?`text-lg-h2`:`text-lg-h2 md:text-4lg-h2 lg:text-xl-h2`]))}),t(e,b),l()}export{U as i,H as n,V as r,q as t};