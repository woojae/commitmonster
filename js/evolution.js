/* Evolution of the Commit Monster — monster.evolution in the Explorer. Every
   music video is some model's answer to "what does he look like?", so this tab
   lines the answers up as a git graph and lets you walk through them, feed
   them, and compare the same lyric across every film.

   The flat monsters are drawn live on the canvas. The 3D and paper ones are
   turntable renders in img/evolution. Talks to the workbench only through
   window.CommitEvolution (key, setVisible, evolve, go), window.CommitMonster.watch
   and a 'commitevolution' CustomEvent on document. */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const root = $('editor-evolution');
  if (!root) return;

  const stage = $('evo-stage');
  const ctx = stage.getContext('2d');
  const TAU = Math.PI * 2;
  const DIR = 'img/evolution/';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => k * k * (3 - 2 * k);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---- The family ---------------------------------------------------------
  // In the order the films were made. `video` is the key in the VIDEOS table of
  // js/app.js, `film` the strip of stills, `atlas` the turntable render.
  // has: 1 = always there, 0.5 = only for a scene or two.

  const LANES = [
    { id: 'openai', name: 'OpenAI', color: '#4ec9b0' },
    { id: 'claude', name: 'Claude', color: '#d7875f' },
    { id: 'gemini', name: 'Gemini', color: '#b18cff' },
    { id: 'open', name: 'Open models', color: '#6b6b6b' },
  ];

  const FORMS = [
    { id: 'site', lane: 'claude', short: 'site', name: 'The original', date: 'Sep 4', draw: drawSite, bg: bgEditor,
      note: 'The one who eats code on this site. A spiky blue circle, two googly eyes and a wedge for a mouth.',
      diff: ['+ spikes, 22 of them', '+ googly eyes', '+ hunger'], has: {} },
    { id: 'opus-5.5', lane: 'claude', short: '5.5', name: 'Opus 5.5', date: 'Oct 18', video: 'video', film: 'opus-5-5', draw: drawSite, bg: bgBurst('#8f1450', '#5c1657'),
      note: 'Still just a circle. The jokes evolved. He did not.',
      diff: ['+ a music video', '+ "You\'re absolutely right!", sprayed', '  no hands, no legs'], has: {}, unseen: ['tail', 'horns'] },
    { id: 'astra-6', lane: 'openai', short: '6', name: 'Astra 6', date: 'Oct 19', video: 'video-astra', film: 'astra', draw: drawAstra6, bg: bgStage,
      note: 'OpenAI threw the design away. Purple, upright, dressed for work, and the first of them with hands.',
      diff: ['- blue', '- the circle', '+ purple shag and a teal tuft', '+ arms with three-fingered hands', '+ legs, shoes, a black vest'],
      has: { hands: 1, legs: 1, tongue: 1 } },
    { id: 'fable-5.2', lane: 'claude', short: '5.2', name: 'Fable 5.2', date: 'Nov 13', video: 'video-fable', film: 'fable', draw: drawFable, bg: bgBurst('#0d2b52', '#0a1f3d'),
      note: 'Same circle, better actor. When a lyric needs a body part he borrows one, then gives it back.',
      diff: ['+ a very long tongue, for one lick', '+ X eyes, for vomiting', '+ devil horns, then a halo', '+ a snake body, for the ouroboros'],
      has: { tongue: 0.5, horns: 0.5, tail: 0.5 } },
    { id: 'fable-5.2-blender', lane: 'claude', short: '5.2 3D', name: 'Fable 5.2 Blender', date: 'Nov 15', video: 'video-fable-blender', film: 'fable-blender', atlas: 'fb1', rest: 4, face: 0, bg: bgDark,
      note: 'The circle becomes a ball, and the ball grows real fur.',
      diff: ['+ a third dimension', '+ fur', '+ a tongue he keeps', '- horns, halo, snake body'],
      has: { solid: 1, tongue: 1 } },
    { id: 'fable-5.2-blender-v2', lane: 'claude', short: '5.2 v2', name: 'Fable 5.2 Blender v2', date: 'Nov 16', video: 'video-fable-blender-v2', film: 'fable-blender-v2', atlas: 'fb2', rest: 4, face: 1, bg: bgDisco,
      note: 'The first Claude monster with hands. They float, because nobody gave him arms.',
      diff: ['+ two furry mitts', '+ eyebrows', '+ a disco floor', '  still no arms'],
      has: { solid: 1, hands: 1, tongue: 1 } },
    { id: 'astra-6.2', lane: 'openai', short: '6.2', name: 'Astra 6.2', date: 'Nov 17', video: 'video-astra-2', film: 'astra-2', draw: drawAstra62, bg: bgPoster, back: true,
      note: 'OpenAI goes back to the circle and puts the effort into poster design.',
      diff: ['- purple', '- hands, legs, the vest', '+ blue again', '+ a thick ink outline', '+ a cookie'],
      has: { tongue: 1 } },
    { id: 'gemini-flash-3.8', lane: 'gemini', short: 'Flash', name: 'Gemini Flash 3.8', date: 'Nov 19', video: 'video-gemini-flash', film: 'gemini-flash', draw: drawFlash, bg: bgGreen,
      note: 'Two monsters in one film. The animated one is the circle. A furry one with hands, feet and teeth turns up in painted stills.',
      diff: ['+ a red tongue', '+ painted cutaways of someone furrier', '+ shades, for the last chorus', '- the right lyrics'],
      has: { hands: 0.5, legs: 0.5, teeth: 0.5, tongue: 1 } },
    { id: 'gemini-4-hydrogen', lane: 'gemini', short: '4 Hyd.', name: 'Gemini 4 Hydrogen', date: 'Nov 19', video: 'video-gemini-hydrogen', film: 'gemini-hydrogen', draw: drawHydrogen, bg: bgRings, back: true,
      note: 'Nearly the same film without the paintings. For the ouroboros line he is a plain blue disc.',
      diff: ['- the painted cutaways', '- his face, at 2:18'],
      has: { tongue: 1 } },
    { id: 'gemini-4-neon', lane: 'gemini', short: '4 Neon', name: 'Gemini 4 Neon', date: 'Nov 22', video: 'video-gemini-neon', film: 'gemini-neon', draw: drawNeon, bg: bgSynth,
      note: 'The body barely changes. The lighting does the work.',
      diff: ['+ rows of brushed fur', '+ pixel sunglasses', '+ a snake body, for the ouroboros', '+ the entire 1980s'],
      has: { tongue: 1, tail: 0.5 } },
    { id: 'astra-6.3', lane: 'openai', short: '6.3', name: 'Astra 6.3', date: 'Dec 14', video: 'video-astra-3', film: 'astra-3', draw: drawAstra63, bg: bgBurst('#e8176c', '#b4085a'),
      note: 'OpenAI tries a character again, and this time keeps him blue.',
      diff: ['- the circle', '+ striped horns', '+ fangs', '+ arms, fists and pink sneakers', '+ a lightning bolt on his belly'],
      has: { hands: 1, legs: 1, horns: 1, teeth: 1, tongue: 1, tail: 0.5 } },
    { id: 'astra-6.3-blender', lane: 'openai', short: '6.3 3D', name: 'Astra 6.3 Blender', date: 'Dec 14', video: 'video-astra-3-blender', film: 'astra-3-blender', atlas: 'a63b', rest: 1, face: 2, bg: bgArcs, rebuilt: true,
      note: 'The cartoon as a vinyl toy. He never takes the headphones off.',
      diff: ['+ a third dimension', '+ headphones', '+ pink cheeks', '- the lightning bolt'],
      has: { solid: 1, hands: 1, legs: 1, horns: 1, teeth: 1, tongue: 1, tail: 0.5 } },
    { id: 'opus-5.6', lane: 'claude', short: '5.6', name: 'Opus 5.6', date: 'Dec 21', video: 'video-opus-5-6', film: 'opus-5-6', atlas: 'o56', rest: 1, half: 5, face: 3, bg: bgPaper,
      note: 'It decided, by itself, to build him out of cut paper and animate it like stop motion.',
      diff: ['- fur', '- eyebrows', '+ layered paper feathers', '+ concertina arms and legs', '+ feet', '+ a heart-shaped hole in his chest'],
      has: { solid: 1, hands: 1, legs: 1, tongue: 1, horns: 0.5, tail: 0.5 } },
    { id: 'opus-5.6-blender', lane: 'claude', short: '5.6 3D', name: 'Opus 5.6 Blender', date: 'Dec 21', video: 'video-opus-5-6-blender', film: 'opus-5-6-blender', atlas: 'o56b', rest: 2, face: 4, bg: bgToys, best: true,
      note: 'Hands with thumbs, and the only one built with a tail of his own. Drag to turn him around and see it.',
      diff: ['- paper', '+ a furry tail with coral plates', '+ three fingers and a thumb', '+ two block teeth', '+ 46,800 strands of fur'],
      has: { solid: 1, hands: 1, legs: 1, tail: 1, teeth: 1, tongue: 1 } },
  ];

  const TRAITS = [
    ['hands', 'Hands'], ['legs', 'Legs'], ['tail', 'Tail'], ['horns', 'Horns'],
    ['teeth', 'Teeth'], ['tongue', 'Tongue'], ['solid', '3D body'],
  ];

  // Lyrics every film had to deal with. `cell` is the column in the film strips.
  const LYRICS = [
    { cell: 4, at: 136, chip: 'Ouroboros with a GitHub', line: 'Ouroboros with a GitHub, serpent eating its own tail' },
    { cell: 1, at: 38, chip: 'Licked the console.log', line: 'Licked the console.log("here") right off the stack trace' },
    { cell: 2, at: 59, chip: '"Great question!"', line: 'Of "Great question! Here\'s a robust solution" vomit on the ground' },
    { cell: 3, at: 88, chip: '"Certainly! I\'ve refactored"', line: '"Certainly! I\'ve refactored," said the puddle on the desk' },
    { cell: 5, at: 161, chip: 'A sea of "In conclusion"', line: 'There\'s a sea of "In conclusion," there\'s a "delve" in every tide' },
  ];

  // Atlas cells: four mouths at the rest angle, then one frame per 15 degrees.
  const ATLAS = {
    fb1: { w: 411, h: 440, mouth: [0.62, 0.56] }, fb2: { w: 517, h: 440, mouth: [0.58, 0.58] },
    a63b: { w: 353, h: 440, mouth: [0.55, 0.52] }, o56: { w: 486, h: 440, mouth: [0.58, 0.52] },
    o56b: { w: 634, h: 440, mouth: [0.53, 0.42], foot: 0.93 },
  };
  const YAWS = 24;

  // ---- Images, loaded the first time the tab is opened ----------------------

  const images = {};
  function image(name) {
    if (!images[name]) {
      const im = new Image();
      im.onload = () => { im.ok = true; if (name === 'faces') drawFaces(); if (calm.matches) paint(); };
      im.src = `${DIR}${name}.webp`;
      images[name] = im;
    }
    return images[name];
  }

  // ---- Drawing helpers ----------------------------------------------------

  function rnd(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function poly(c, pts, fill) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
  }
  function oval(c, x, y, rx, ry, fill, stroke, width) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function line(c, pts, stroke, width) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke();
  }

  // The circle most of them descend from: a jagged ring with a wedge cut out.
  // Radius 100, facing right. p: { t, open, lx, ly, blink }.
  function ring(c, r, depth, wobble, mouth, t, points = 44) {
    c.beginPath();
    let on = false;
    for (let i = 0; i <= points; i++) {
      const a = -Math.PI + (i / points) * TAU;
      if (Math.abs(a) < mouth) { if (on) c.lineTo(0, 0); continue; }
      const q = i % 2 ? r : r - depth - Math.sin(t * 6 + i) * wobble;
      if (on) c.lineTo(Math.cos(a) * q, Math.sin(a) * q); else c.moveTo(Math.cos(a) * q, Math.sin(a) * q);
      on = true;
    }
    c.closePath();
  }
  function wedge(c, x, r, a, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(x, 0);
    c.arc(x, 0, r, -a, a);
    c.closePath();
    c.fill();
  }
  function eye(c, x, y, r, pr, p, o = {}) {
    oval(c, x, y, r, r, '#fff', o.ring || 'rgba(0,0,0,0.25)', o.width || 3.5);
    const reach = r - pr - 4;
    const px = x + p.lx * reach + Math.sin(p.t * 7 + x) * 1.2;
    const py = y + p.ly * reach + Math.cos(p.t * 5 + x) * 1.2;
    oval(c, px, py, pr, pr, '#111');
    if (o.shine) oval(c, px - pr * 0.35, py - pr * 0.35, pr * 0.32, pr * 0.32, '#fff');
    if (p.blink && o.lid) {
      c.save();
      c.beginPath();
      c.arc(x, y, r + 2, 0, TAU);
      c.clip();
      c.fillStyle = o.lid;
      c.fillRect(x - r - 3, y - r - 3, (r + 3) * 2, (r + 3) * 2 * p.blink);
      c.restore();
    }
  }

  function drawSite(c, p) {
    const m = 0.12 + p.open * 0.55;
    ring(c, 100, 13, 4, m, p.t);
    c.fillStyle = '#2b7de9';
    c.fill();
    wedgeShade(c, 0.6, 0.92, 'rgba(15, 60, 140, 0.35)');
    wedge(c, 0, 95, m, '#12070c');
    wedge(c, 5, 55, m * 0.8, '#3a0d17');
    eye(c, -15, -78, 32, 15, p);
    eye(c, 45, -70, 27, 12.5, p);
  }
  function wedgeShade(c, a, b, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(0, 0, 92, Math.PI * a, Math.PI * b);
    c.lineTo(0, 0);
    c.closePath();
    c.fill();
  }

  // Fable 5.2: the circle, plus whatever the lyric calls for.
  function drawFable(c, p) {
    const m = 0.12 + p.open * 0.55;
    const scene = p.still ? 0 : Math.floor(p.t / 2.6) % 4;
    ring(c, 100, 13, 4, m, p.t);
    c.fillStyle = '#2b7de9';
    c.fill();
    wedgeShade(c, 0.6, 0.92, 'rgba(15, 60, 140, 0.35)');
    wedgeShade(c, 0.3, 0.6, 'rgba(15, 60, 140, 0.16)');
    wedge(c, 0, 95, m, '#12070c');
    wedge(c, 5, 55, m * 0.8, '#3a0d17');
    if (p.fed > 0) {
      const len = 100 * (0.5 + 0.9 * p.fed);
      const w = Math.sin(p.t * 14) * 6;
      c.fillStyle = '#ff6f91';
      c.beginPath();
      c.moveTo(15, -10);
      c.quadraticCurveTo(len * 0.6, -16 + w, len, w);
      c.quadraticCurveTo(len * 1.12, 12 + w, len * 0.9, 16 + w);
      c.quadraticCurveTo(len * 0.5, 14, 15, 10);
      c.closePath();
      c.fill();
    }
    eye(c, -15, -78, 32, 15, p, { shine: true, lid: '#1f66c8' });
    eye(c, 45, -70, 27, 12.5, p, { shine: true, lid: '#1f66c8' });
    if (scene === 1) {
      for (const [x, y, d] of [[-35, -100, -1], [62, -88, 1]]) {
        c.beginPath();
        c.moveTo(x + d * 9, y + 9);
        c.quadraticCurveTo(x + d * 20, y - 14, x + d * 17, y - 42);
        c.quadraticCurveTo(x, y - 24, x - d * 11, y - 5);
        c.closePath();
        c.fillStyle = '#f14c4c';
        c.fill();
      }
    }
    if (scene === 3) oval(c, 14, -132, 56, 13, null, '#ffd400', 7);
  }

  // Gemini Flash and Hydrogen share a renderer: shallow scallops, a red tongue.
  function drawGemini(c, p, shades) {
    const m = 0.12 + p.open * 0.55;
    ring(c, 100, 8, 3.2, m, p.t);
    c.fillStyle = 'rgb(43, 125, 233)';
    c.fill();
    c.beginPath();
    c.arc(0, 0, 92, Math.PI * 0.67, Math.PI * 1.33);
    c.strokeStyle = 'rgb(80, 170, 255)';
    c.lineWidth = 5;
    c.stroke();
    wedge(c, 0, 96, m, 'rgb(18, 7, 12)');
    wedge(c, 4, 55, m * 0.7, 'rgb(210, 45, 75)');
    eye(c, -15, -72, 32, 12.5, p, { ring: '#000', width: 3.5 });
    eye(c, 45, -65, 27, 10, p, { ring: '#000', width: 3.5 });
    if (shades) {
      c.fillStyle = '#0f0f0f';
      c.fillRect(-57, -97, 139, 50);
      line(c, [[-47, -82], [17, -62]], '#fff', 2.5);
      line(c, [[18, -75], [72, -55]], '#fff', 2.5);
    }
  }
  function drawFlash(c, p) { drawGemini(c, p, !p.still && p.t % 8 > 5.5); }
  function drawHydrogen(c, p) {
    if (!p.still && !p.fed && p.t % 7 > 5.6) { oval(c, 0, 0, 98, 98, 'rgb(43, 125, 233)'); return; }
    drawGemini(c, p, false);
  }

  const NEON_FUR = (() => {
    const r = rnd(5);
    const out = [];
    for (let i = 0; i < 40; i++) {
      const a = 0.55 + r() * 5.2;
      const d = 34 + r() * 52;
      out.push([Math.cos(a) * d, Math.sin(a) * d, a + (r() - 0.5) * 0.7]);
    }
    return out;
  })();
  function drawNeon(c, p) {
    const m = 0.14 + p.open * 0.5;
    c.save();
    c.rotate(0.07);
    ring(c, 106, 20, 4, m, p.t + 1);
    c.fillStyle = '#174a9c';
    c.fill();
    c.restore();
    ring(c, 100, 17, 4, m, p.t);
    const g = c.createRadialGradient(-20, -25, 10, 0, 0, 105);
    g.addColorStop(0, '#4d9cfb');
    g.addColorStop(1, '#1c5fd2');
    c.fillStyle = g;
    c.fill();
    for (const [x, y, a] of NEON_FUR) line(c, [[x, y], [x + Math.cos(a) * 13, y + Math.sin(a) * 13]], 'rgba(124, 184, 255, 0.55)', 4.5);
    wedge(c, -6, 104, m, '#14060d');
    wedge(c, -2, 72, m * 0.8, '#4b0d1e');
    c.save();
    c.rotate(0.12);
    oval(c, 34, 8, 40, 13 + p.open * 6, '#e23a62');
    c.restore();
    for (const [x, y, r] of [[-20, -76, 38], [46, -68, 32]]) {
      oval(c, x, y, r, r, '#e9edf7', '#4a5878', 5);
      const px = x + p.lx * r * 0.3;
      const py = y + p.ly * r * 0.3;
      oval(c, px, py, r * 0.6, r * 0.6, '#0b0b10');
      oval(c, px - r * 0.2, py - r * 0.2, r * 0.2, r * 0.2, '#fff');
      oval(c, px + r * 0.2, py + r * 0.18, r * 0.11, r * 0.11, '#fff');
    }
    if (p.still || p.t % 7 > 2.8) {
      c.fillStyle = '#0a0d12';
      c.fillRect(-60, -92, 142, 14);
      c.strokeStyle = '#38e1ff';
      c.lineWidth = 3.5;
      c.strokeRect(-60, -92, 142, 14);
      for (const x of [-52, 18]) {
        c.fillStyle = '#0a0d12';
        c.fillRect(x, -78, 56, 27);
        c.fillStyle = '#fff';
        c.fillRect(x + 32, -74, 8, 8);
        c.fillRect(x + 40, -66, 8, 8);
        c.fillRect(x + 24, -66, 8, 8);
      }
    }
  }

  function drawAstra62(c, p) {
    const INK = '#161a22';
    const m = 0.1 + p.open * 0.5;
    ring(c, 104, 11, 0, 0, 0, 96);
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.stroke();
    c.fillStyle = '#247be8';
    c.fill();
    c.save();
    ring(c, 100, 11, 0, 0, 0, 96);
    c.clip();
    poly(c, [[-90, 14], [-68, 6], [-60, 16], [-54, 0], [-38, 34], [-18, 22], [6, 30], [58, 74], [40, 120], [-60, 120], [-110, 60]], '#1b59b0');
    c.restore();
    for (const [x, y] of [[-66, -28], [-50, -20], [-70, -4], [-56, 10], [-44, 48], [-26, 56], [-6, 52], [12, 60], [-60, 40], [-34, 74], [-12, 78]]) line(c, [[x, y], [x - 4, y + 11]], '#143f80', 2.6);
    const lip = Math.sin(m) * 100;
    const far = Math.cos(m) * 100;
    poly(c, [[-2, 0], [far, -lip], [far + 4, -lip * 0.4], [far - 4, -lip * 0.1], [far + 5, lip * 0.35], [far, lip]], INK);
    poly(c, [[6, 2], [far * 0.6, lip * 0.42], [far * 0.94, lip * 0.93]], '#f0657d');
    for (const [x, y, rx, ry] of [[-28, -76, 27, 33], [16, -78, 24, 30]]) {
      oval(c, x, y, rx, ry, '#fdf1d3', INK, 4.5);
      const px = x + 6 + p.lx * 8;
      const py = y + 6 + p.ly * 8;
      oval(c, px, py, 10.5, 13, INK);
      oval(c, px + 1, py - 5, 3.4, 3.4, '#fff');
    }
  }

  // Astra 6, ported from the film's own renderer.
  const A6_FUR = (() => { const r = rnd(82); return Array.from({ length: 130 }, () => [r(), r(), r(), r()]); })();
  function drawAstra6(c, p) {
    const t = p.t;
    const INK = '#121126';
    const PURPLE = '#8755ed';
    const AQUA = '#61e6d1';
    c.save();
    c.scale(0.74, 0.74);
    for (const s of [-1, 1]) {
      const f = 8 * Math.sin(t * 5 + s);
      line(c, [[s * 47, 116], [s * 62, 168 + f]], INK, 55);
      line(c, [[s * 47, 116], [s * 62, 164 + f]], PURPLE, 43);
      oval(c, s * 62, 165 + f, 37, 17, INK);
      line(c, [[s * 62 - 22, 173 + f], [s * 62 + 21, 173 + f]], AQUA, 6);
    }
    for (const s of [-1, 1]) {
      const e = [s * (155 + 12 * Math.sin(t * 3)), -12 + 22 * Math.sin(t * 3 + s)];
      const h = [s * (190 + 18 * Math.cos(t * 2)), -75 + 45 * Math.sin(t * 4 + s)];
      line(c, [[s * 82, -39], e, h], INK, 52);
      line(c, [[s * 82, -39], e, h], PURPLE, 40);
      oval(c, h[0], h[1], 29, 26, PURPLE, INK, 3);
      for (let q = 0; q < 3; q++) oval(c, h[0] - 18 + q * 17, h[1] - 17 - (q % 2) * 2.5, 10, 20, PURPLE, INK, 2);
    }
    const body = [];
    for (let k = 0; k < 180; k++) {
      const a = (k / 180) * TAU;
      const j = (k % 2 ? 5 : -2) + 3 * Math.sin(k * 2.39);
      body.push([(103 + j) * (1 + 0.13 * Math.sin(a)) * Math.cos(a), 14 + (140 + j) * Math.sin(a)]);
    }
    poly(c, body.map(([x, y]) => [x * 1.035, y * 1.025]), INK);
    poly(c, body, PURPLE);
    for (const [u, v, l, z] of A6_FUR) {
      const x = (u - 0.5) * 175;
      const y = (v - 0.5) * 225 + 16;
      if ((x / 98) ** 2 + ((y - 14) / 131) ** 2 < 0.91) line(c, [[x, y], [x + 3, y + 5 + l * 6]], z > 0.45 ? '#a779fa' : '#6f43ce', 1.7);
    }
    poly(c, [[-85, 36], [-27, 57], [0, 121], [28, 56], [87, 36], [93, 114], [48, 146], [-53, 147], [-91, 112]], INK);
    line(c, [[-67, 61], [-44, 88], [-57, 118]], AQUA, 4);
    line(c, [[66, 62], [44, 89], [57, 118]], AQUA, 4);
    const mh = 24 + 54 * p.open;
    oval(c, 0, -40 + mh / 2, 74, mh / 2, INK);
    oval(c, 0, -50.5 + mh, 32, 7.5, '#ff7c80');
    for (const [x, y, r] of [[-42, -91, 34], [34, -100, 38]]) {
      if (p.blink > 0.5) { line(c, [[x - r, y], [x + r, y]], INK, 6); continue; }
      oval(c, x, y, r, r, '#fff3cf', INK, 3);
      const g = p.lx * 12;
      const v = p.ly * 12;
      oval(c, x + g, y + 3 + v, 10, 11, INK);
      oval(c, x - 2 + g, y - 3 + v, 3, 3, '#fff');
    }
    poly(c, [[-21, -124], [-20, -158], [-3, -136], [14, -173], [25, -138], [45, -154], [43, -120]], AQUA);
    c.restore();
  }

  // Astra 6.3, redrawn from the film's frames.
  const A63_HEAD = [[-155, -155], [-155, -183], [-82, -174], [-88, -222], [-38, -200], [-10, -226], [20, -238], [52, -240], [85, -232], [60, -205], [130, -210], [105, -178], [150, -150], [180, -125], [238, -118], [222, -75], [258, -55], [225, -20], [238, 45], [268, 72], [215, 98], [233, 138], [175, 132], [130, 180], [90, 165], [30, 225], [0, 195], [-62, 228], [-72, 190], [-120, 160], [-205, 185], [-195, 145], [-255, 145], [-222, 108], [-228, 60], [-265, 12], [-235, -12], [-258, -42], [-210, -42], [-200, -95]];
  function drawAstra63(c, p) {
    const t = p.t;
    const INK = '#0d0b22';
    const BLUE = '#0b76f0';
    const DEEP = '#0a3fa6';
    const CYAN = '#0fe3ff';
    const CREAM = '#fdf6de';
    c.save();
    c.scale(0.42, 0.42);
    c.lineJoin = 'round';
    const bob = Math.sin(t * 4) * 5;
    // sneakers
    for (const [x, y, s, tilt] of [[-52, 352, -1, -0.1], [92, 338, 1, 0.12]]) {
      line(c, [[x * 0.7, 255], [x, y - 40]], INK, 82);
      line(c, [[x * 0.7, 255], [x, y - 40]], DEEP, 60);
      c.save();
      c.translate(x, y);
      c.rotate(tilt);
      c.scale(s, 1);
      c.beginPath();
      c.moveTo(-42, -52); c.lineTo(34, -52); c.quadraticCurveTo(50, -18, 88, -10); c.quadraticCurveTo(112, 0, 108, 26);
      c.lineTo(-46, 26); c.closePath();
      c.fillStyle = '#ff2f6e'; c.fill();
      c.strokeStyle = INK; c.lineWidth = 12; c.stroke();
      c.beginPath();
      c.rect(-48, 24, 158, 24);
      c.fillStyle = CREAM; c.fill(); c.stroke();
      line(c, [[8, -34], [26, -34], [12, -16], [32, -14]], CREAM, 7);
      c.restore();
    }
    // body and belly
    oval(c, 15, 228, 112, 86, DEEP, INK, 13);
    oval(c, 15, 210, 88, 74, CYAN, INK, 9);
    poly(c, [[4, 214], [40, 214], [24, 238], [44, 240], [2, 282], [14, 250], [-6, 248]], '#ffd32b');
    c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
    // head, bobbing over the body
    c.save();
    c.translate(0, bob);
    c.rotate(Math.sin(t * 2) * 0.02);
    for (const s of [-1, 1]) {
      const L = s < 0;
      c.beginPath();
      if (L) { c.moveTo(-200, -84); c.quadraticCurveTo(-262, -160, -235, -248); c.quadraticCurveTo(-210, -180, -128, -150); }
      else { c.moveTo(112, -160); c.quadraticCurveTo(176, -200, 184, -282); c.quadraticCurveTo(228, -190, 180, -92); }
      c.closePath();
      c.fillStyle = '#ffd32b'; c.fill();
      c.save();
      c.clip();
      poly(c, L ? [[-232, -250], [-196, -168], [-196, -60], [-90, -140]] : [[186, -290], [150, -190], [158, -80], [80, -150]], '#ff7a26');
      line(c, L ? [[-256, -166], [-190, -186]] : [[140, -196], [214, -178]], INK, 15);
      c.restore();
      c.beginPath();
      if (L) { c.moveTo(-200, -84); c.quadraticCurveTo(-262, -160, -235, -248); c.quadraticCurveTo(-210, -180, -128, -150); }
      else { c.moveTo(112, -160); c.quadraticCurveTo(176, -200, 184, -282); c.quadraticCurveTo(228, -190, 180, -92); }
      c.strokeStyle = INK; c.lineWidth = 13; c.stroke();
    }
    poly(c, A63_HEAD, DEEP);
    c.save();
    c.clip();
    c.fillStyle = CYAN;
    c.fillRect(-300, -260, 600, 190);
    poly(c, [[-280, 120], [-190, 120], [-215, 170]], CYAN);
    poly(c, [[180, 130], [240, 90], [240, 150]], CYAN);
    oval(c, -5, -30, 224, 172, BLUE);
    poly(c, [[-150, -142], [-120, -178], [-100, -150], [-70, -186], [-40, -150], [10, -200], [40, -150], [90, -180], [110, -140], [0, -100]], BLUE);
    c.fillStyle = 'rgba(6, 34, 110, 0.5)';
    for (let y = 100; y < 160; y += 13) for (let x = -190; x < 200; x += 13) { c.beginPath(); c.arc(x + (y % 2) * 6, y, 4 * (1 - (160 - y) / 90), 0, TAU); c.fill(); }
    c.restore();
    poly(c, A63_HEAD);
    c.strokeStyle = INK; c.lineWidth = 14; c.stroke();
    for (const x of [-214, -200, -186, 190, 204, 218]) line(c, [[x, 0], [x + (x < 0 ? 5 : -5), 14]], CYAN, 7);
    // grin
    const drop = 74 + p.open * 74;
    c.beginPath();
    c.moveTo(-158, 34);
    c.quadraticCurveTo(0, 52, 158, 6);
    c.bezierCurveTo(150, drop * 0.95, 70, drop + 28, 0, drop + 28);
    c.bezierCurveTo(-80, drop + 28, -140, drop * 0.9, -158, 34);
    c.closePath();
    c.fillStyle = INK; c.fill();
    c.save();
    c.clip();
    oval(c, 4, drop + 26, 104, 56, '#7a1142');
    oval(c, 4, drop + 38, 92, 46, '#f5286e');
    line(c, [[-52, drop + 14], [-8, drop + 6]], '#ff86ad', 7);
    for (const [u, h, w] of [[0.1, 20, 11], [0.24, 48, 17], [0.4, 20, 11], [0.52, 20, 11], [0.64, 20, 11], [0.78, 46, 17], [0.91, 20, 11]]) {
      const x = lerp(-158, 158, u);
      const y = (1 - u) ** 2 * 34 + 2 * u * (1 - u) * 52 + u * u * 6 - 3;
      poly(c, [[x - w, y], [x + w, y], [x + 1, y + h]], CREAM);
    }
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 9; c.stroke();
    for (const [x, y, rx, ry] of [[-85, -53, 78, 90], [72, -70, 75, 88]]) {
      if (p.blink > 0.5) {
        c.beginPath();
        c.arc(x, y + 34, 56, Math.PI * 1.15, Math.PI * 1.85);
        c.strokeStyle = INK; c.lineWidth = 15; c.lineCap = 'round'; c.stroke();
        continue;
      }
      oval(c, x, y, rx, ry, CREAM);
      c.save();
      c.clip();
      oval(c, x, y - 4, rx + 8, ry + 8, null, '#b39bf5', 24);
      oval(c, x + 6, y + 12, rx + 2, ry + 2, CREAM);
      c.restore();
      oval(c, x, y, rx, ry, null, INK, 12);
      const px = x + p.lx * 26;
      const py = y + 6 + p.ly * 22;
      oval(c, px, py, 42, 56, INK);
      oval(c, px - 8, py - 24, 14, 14, CREAM);
      oval(c, px + 17, py + 5, 7, 7, CYAN);
    }
    c.restore();
    // fists in front
    for (const [sx, ex, fx, fy, s] of [[-150, -178, -196, 296, -1], [170, 212, 236, 286, 1]]) {
      const y = fy + Math.sin(t * 4 + s) * 14;
      line(c, [[sx, 176], [ex, y - 70]], INK, 82);
      line(c, [[sx, 170], [ex, y - 64]], BLUE, 58);
      c.beginPath();
      for (let k = 0; k <= 60; k++) {
        const a = (k / 60) * TAU;
        const r = 68 + Math.abs(Math.sin(a * 3.5)) * 9;
        c.lineTo(fx + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      c.closePath();
      c.fillStyle = BLUE; c.fill();
      c.save();
      c.clip();
      poly(c, [[fx - 60, y - 20], [fx - 40, y - 80], [fx + 46, y - 80], [fx + 20, y - 40], [fx + 4, y - 50], [fx - 14, y - 18], [fx - 26, y - 34]], CYAN);
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 13; c.stroke();
      c.beginPath();
      c.arc(fx + s * 8, y + 30, 20, Math.PI, TAU * 0.98);
      c.strokeStyle = INK; c.lineWidth = 11; c.stroke();
    }
    c.restore();
  }

  // ---- Sets, one per film ---------------------------------------------------

  function fill(c, W, H, color) { c.fillStyle = color; c.fillRect(0, 0, W, H); }
  function vertical(c, W, H, stops) {
    const g = c.createLinearGradient(0, 0, 0, H);
    stops.forEach(([k, col]) => g.addColorStop(k, col));
    fill(c, W, H, g);
  }
  function burst(c, W, H, a, b, t, n = 22) {
    fill(c, W, H, a);
    const R = Math.hypot(W, H);
    c.fillStyle = b;
    for (let i = 0; i < n; i++) {
      const q = (i / n) * TAU + t * 0.06;
      c.beginPath();
      c.moveTo(W / 2, H * 0.55);
      c.lineTo(W / 2 + Math.cos(q) * R, H * 0.55 + Math.sin(q) * R);
      c.lineTo(W / 2 + Math.cos(q + TAU / n / 2) * R, H * 0.55 + Math.sin(q + TAU / n / 2) * R);
      c.fill();
    }
  }
  function bgBurst(a, b) { return (c, W, H, t) => burst(c, W, H, a, b, t); }
  function gridFloor(c, W, H, top, color, t) {
    c.strokeStyle = color;
    c.lineWidth = 1;
    for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(W / 2 + i * W * 0.045, top); c.lineTo(W / 2 + i * W * 0.2, H); c.stroke(); }
    for (let i = 0; i < 9; i++) { const y = top + (H - top) * ((i + (t * 0.4) % 1) / 9) ** 2; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  }
  const CODE = (() => {
    const r = rnd(3);
    const cols = ['#569cd6', '#9cdcfe', '#ce9178', '#6a9955', '#dcdcaa', '#c586c0'];
    return Array.from({ length: 22 }, () => ({ pad: Math.floor(r() * 4), bits: Array.from({ length: 1 + Math.floor(r() * 5) }, () => [0.03 + r() * 0.11, cols[Math.floor(r() * 6)]]) }));
  })();
  function bgEditor(c, W, H) {
    fill(c, W, H, '#1e1e1e');
    c.globalAlpha = 0.2;
    CODE.forEach((row, i) => {
      let x = 30 + row.pad * 18;
      for (const [w, col] of row.bits) { c.fillStyle = col; c.fillRect(x, 16 + i * 20, w * W, 7); x += w * W + 9; }
    });
    c.globalAlpha = 1;
  }
  function bgStage(c, W, H, t) {
    fill(c, W, H, '#342061');
    oval(c, W * 0.55, H * 0.42, H * 0.95, H * 0.95, 'rgba(135, 85, 237, 0.2)');
    oval(c, W / 2, H * 0.89, W * 0.36, H * 0.085, '#171429');
    const n = 22;
    for (let i = 0; i < n; i++) {
      const h = 5 + 20 * Math.abs(Math.sin(t * 3 + i * 0.6));
      c.fillStyle = i % 2 ? '#61e6d1' : '#8755ed';
      c.fillRect(W / 2 + (i - n / 2) * W * 0.026, H * 0.91 - h, W * 0.012, h);
    }
  }
  function wallText(c, W, H, color) {
    c.fillStyle = color;
    c.textAlign = 'center';
    c.font = `${Math.round(W * 0.085)}px "Press Start 2P", monospace`;
    c.fillText('COMMIT', W / 2, H * 0.24);
    c.fillText('MONSTER!', W / 2, H * 0.44);
  }
  function bgDark(c, W, H) {
    vertical(c, W, H, [[0, '#07080c'], [0.76, '#0b0d14'], [0.77, '#141722'], [1, '#05060a']]);
    wallText(c, W, H, '#1a3f78');
  }
  const TILES = ['#e85c74', '#38bdf0', '#f2c94c', '#e9ecf2', '#3bc9a5', '#7c5cff'];
  function bgDisco(c, W, H, t) {
    vertical(c, W, H, [[0, '#08080d'], [1, '#101018']]);
    ['rgba(160,60,120,.32)', 'rgba(60,150,110,.3)', 'rgba(70,90,200,.32)', 'rgba(190,130,40,.3)'].forEach((col, i) => {
      const x = W * (0.12 + i * 0.26);
      const s = Math.sin(t * 0.7 + i) * W * 0.06;
      poly(c, [[x - 8, 0], [x + 8, 0], [x + W * 0.12 + s, H * 0.7], [x - W * 0.12 + s, H * 0.7]], col);
    });
    wallText(c, W, H, '#24508f');
    const top = H * 0.7;
    const beat = Math.floor(t * 2);
    for (let r = 0; r < 5; r++) for (let q = -7; q < 7; q++) {
      const y0 = top + (H - top) * (r / 5) ** 1.5;
      const y1 = top + (H - top) * ((r + 1) / 5) ** 1.5;
      const k0 = W * (0.07 + 0.09 * (r / 5) ** 1.5);
      const k1 = W * (0.07 + 0.09 * ((r + 1) / 5) ** 1.5);
      poly(c, [[W / 2 + q * k0, y0], [W / 2 + (q + 1) * k0, y0], [W / 2 + (q + 1) * k1, y1], [W / 2 + q * k1, y1]], TILES[(q * 5 + r * 3 + beat + 70) % 6]);
    }
    c.fillStyle = 'rgba(8, 8, 13, 0.35)';
    c.fillRect(0, top, W, H - top);
  }
  function bgPoster(c, W, H, t) {
    burst(c, W, H, '#fdc843', '#fdd977', t);
    const y = H * 0.89;
    fillRect(c, 0, y, W, H - y, '#161a22');
    for (let x = -60 + (t * 24) % 48; x < W + 40; x += 48) poly(c, [[x, y + 5], [x + 24, y + 5], [x + 10, H - 6], [x - 14, H - 6]], '#fdc843');
  }
  function fillRect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function bgGreen(c, W, H, t) {
    fill(c, W, H, '#0b140d');
    const s = 20;
    for (let y = 0; y * s < H; y++) for (let x = 0; x * s < W; x++) {
      const k = Math.sin(x * 0.35 + y * 0.5 + t * 0.8);
      fillRect(c, x * s + 2, y * s + 2, s - 4, s - 4, k > 0.5 ? '#1f7a36' : k > -0.2 ? '#14532a' : '#0f3219');
    }
  }
  function bgRings(c, W, H, t) {
    fill(c, W, H, '#101014');
    for (let i = 0; i < 14; i++) oval(c, W / 2, H * 0.55, H * 0.08 * (i + (t * 0.5) % 1), H * 0.08 * (i + (t * 0.5) % 1), null, 'rgba(70, 100, 200, 0.4)', 1.5);
  }
  function bgSynth(c, W, H, t) {
    const y = H * 0.68;
    vertical(c, W, H, [[0, '#12082e'], [0.5, '#4a1358'], [0.68, '#a12a6b'], [0.681, '#0a0d24'], [1, '#0a1a3c']]);
    c.save();
    c.beginPath();
    c.rect(0, 0, W, y);
    c.clip();
    const g = c.createLinearGradient(0, y - H * 0.5, 0, y);
    g.addColorStop(0, '#ffd257');
    g.addColorStop(1, '#ff4f8b');
    oval(c, W / 2, y - H * 0.12, H * 0.36, H * 0.36, g);
    for (let i = 0; i < 5; i++) fillRect(c, 0, y - H * 0.2 + i * H * 0.042, W, 2 + i * 1.6, '#71205f');
    c.restore();
    gridFloor(c, W, H, y, 'rgba(56, 225, 255, 0.55)', t);
  }
  function bgArcs(c, W, H, t) {
    vertical(c, W, H, [[0, '#2a0f4d'], [0.72, '#5b1c7a'], [0.721, '#24103c'], [1, '#331348']]);
    c.save();
    c.beginPath();
    c.rect(0, 0, W, H * 0.722);
    c.clip();
    for (let i = 0; i < 7; i++) oval(c, W / 2, H * 0.62, H * (0.3 + i * 0.13), H * (0.3 + i * 0.13), null, ['#f5145f', '#2b2050', '#26dcff'][i % 3], H * 0.045);
    c.restore();
    gridFloor(c, W, H, H * 0.722, 'rgba(38, 220, 255, 0.28)', t * 0.4);
  }
  const DOTS = (() => { const r = rnd(9); return Array.from({ length: 70 }, () => [r(), r(), r()]); })();
  function bgPaper(c, W, H) {
    fill(c, W, H, '#d59a22');
    for (const [x, y, r] of DOTS) oval(c, x * W, y * H * 0.8, 4 + r * 7, 4 + r * 7, 'rgba(120, 76, 8, 0.2)');
    c.fillStyle = 'rgba(70, 35, 0, 0.25)';
    c.fillRect(0, H * 0.79, W, 7);
    fillRect(c, 0, H * 0.8, W, H * 0.2, '#b3262b');
    for (const [x, y, r] of DOTS) fillRect(c, x * W, H * 0.82 + y * H * 0.16, 6 + r * 9, 3 + r * 4, ['#f4e9d2', '#2f8f94', '#f3bd3a', '#2b7de9'][Math.floor(r * 4)]);
  }
  const BLOCKS = (() => {
    const r = rnd(21);
    const cols = ['#f29a9f', '#f7c873', '#8fd0b0', '#a5c8ee', '#c3a6e8', '#f3ead8', '#f3ead8'];
    return Array.from({ length: 34 }, (_, i) => ({ x: i / 33, w: 0.024 + r() * 0.016, h: 0.1 + r() * 0.2, col: cols[Math.floor(r() * 7)] }));
  })();
  function bgToys(c, W, H) {
    vertical(c, W, H, [[0, '#b9dcef'], [0.55, '#fdebd3'], [0.72, '#fbd9bd'], [0.721, '#bfe3c0'], [1, '#9fd3a8']]);
    const y = H * 0.75;
    for (const b of BLOCKS) {
      const w = b.w * W;
      const h = b.h * H;
      const x = b.x * W - w / 2;
      fillRect(c, x, y - h, w, h, b.col);
      fillRect(c, x + w * 0.78, y - h, w * 0.22, h, 'rgba(60, 40, 80, 0.12)');
      c.fillStyle = 'rgba(255, 255, 255, 0.6)';
      for (let q = 1; q * 13 < h - 6; q++) for (let k = 0; k < 2; k++) c.fillRect(x + w * (0.16 + k * 0.32), y - h + q * 13 - 5, w * 0.16, 5);
    }
  }

  // ---- State --------------------------------------------------------------

  const state = {
    index: 0, prev: -1, morph: 1, t: 0, last: 0, raf: 0, visible: false, opened: false,
    W: 0, H: 0, dpr: 1,
    lx: 0.4, ly: 0.2, tx: 0.4, ty: 0.2, hover: false,
    yaw: 2, yawTo: 2, manual: 0, spin: 0, drag: null,
    snacks: [], crumbs: [], chew: 0, eaten: 0, nom: 0,
    auto: false, autoAt: 0, lyric: 0,
  };
  const form = () => FORMS[state.index];
  const laneOf = (f) => LANES.find((l) => l.id === f.lane);
  const parentOf = (i) => {
    if (i === 0) return -1;
    for (let k = i - 1; k > 0; k--) if (FORMS[k].lane === FORMS[i].lane) return k;
    return 0;
  };

  // ---- Drawing the current monster ------------------------------------------

  const scratch = document.createElement('canvas');
  const sctx = scratch.getContext('2d');

  // How far each live-drawn monster reaches above and below its own origin.
  function extent(f) {
    if (f.draw === drawAstra6) return [-130, 138, 175];
    if (f.draw === drawAstra63) return [-120, 170, 130];
    return [-112, 104, 112];
  }

  function wrapYaw(y) { return ((y % YAWS) + YAWS) % YAWS; }
  // Turntable frame for the angle he is facing. The paper one only turns his head part way.
  function yawCell(f, yaw) {
    if (f.half) { const y = Math.round(clamp(yaw, -f.half, f.half)); return 4 + (y >= 0 ? y : 2 * f.half + 1 + y); }
    return 4 + wrapYaw(Math.round(yaw));
  }

  // Draws form f standing on (cx, ground), H pixels tall, into c.
  function drawForm(c, f, cx, ground, size, p) {
    c.save();
    c.translate(cx, ground);
    c.scale(p.sx || 1, p.sy || 1);
    if (f.draw) {
      const [top, bottom] = extent(f);
      const k = size / (bottom - top);
      c.scale(k * (p.flip && f.draw !== drawAstra6 && f.draw !== drawAstra63 ? -1 : 1), k);
      c.translate(0, -bottom);
      f.draw(c, p);
    } else {
      const a = ATLAS[f.atlas];
      const im = images[f.atlas];
      const w = size * (a.w / a.h);
      if (im && im.ok) {
        const cell = p.chewing ? Math.round(clamp(p.open) * 3) : yawCell(f, p.yaw);
        c.drawImage(im, (cell % 6) * a.w, Math.floor(cell / 6) * a.h, a.w, a.h, -w / 2, -size * (a.foot || 1), w, size);
      } else if (images.faces && images.faces.ok) {
        c.drawImage(images.faces, f.face * 160, 0, 160, 160, -size / 2, -size, size, size);
      }
    }
    c.restore();
  }

  function sizeOf(f, W, H) {
    if (f.draw) {
      const [top, bottom, half] = extent(f);
      return Math.min(H * (bottom - top > 230 ? 0.76 : 0.6), (W * 0.42 * (bottom - top)) / half);
    }
    const a = ATLAS[f.atlas];
    return Math.min(H * (f.atlas === 'fb1' || f.atlas === 'fb2' ? 0.68 : 0.78), W * 0.9 * (a.h / a.w));
  }
  function facesLeft(f) { return !!f.draw && f.draw !== drawAstra6 && f.draw !== drawAstra63 && state.lx < -0.12; }

  // Where the food goes, in stage pixels.
  function mouthAt(f) {
    const { W, H } = state;
    const size = sizeOf(f, W, H);
    const ground = H * 0.9;
    if (!f.draw) {
      const a = ATLAS[f.atlas];
      return [W / 2 + (a.mouth[0] - 0.5) * size * (a.w / a.h), ground - size * ((a.foot || 1) - a.mouth[1])];
    }
    const [top, bottom] = extent(f);
    const k = size / (bottom - top);
    const side = f.draw === drawAstra6 || f.draw === drawAstra63 ? 0 : facesLeft(f) ? -50 : 50;
    const y = f.draw === drawAstra6 ? -8 : f.draw === drawAstra63 ? 32 : 0;
    return [W / 2 + side * k, ground + (y - bottom) * k];
  }

  function pose(f) {
    const t = calm.matches ? 1 : state.t;
    const near = state.snacks.reduce((m, s) => Math.max(m, s.k), 0);
    const chewing = near > 0.35 || state.chew > 0;
    let open = 0.22 + Math.sin(t * 2.2) * 0.1;
    if (near > 0.35) open = clamp((near - 0.35) * 3);
    else if (state.chew > 0) open = Math.abs(Math.sin(state.chew * 13));
    const b = t % 4.6;
    const hop = calm.matches ? 0 : Math.sin(t * 3.4);
    return {
      t, open, chewing, lx: Math.abs(state.lx) * (facesLeft(f) ? 1 : Math.sign(state.lx) || 1), ly: state.ly, flip: facesLeft(f),
      blink: b < 0.14 && t > 1 ? 1 : 0, yaw: state.yaw, fed: state.chew > 0 ? clamp(state.chew * 2.4) : 0,
      sx: 1 - hop * 0.012 + (state.chew > 0 ? Math.sin(state.chew * 26) * 0.02 : 0), sy: 1 + hop * 0.016,
    };
  }

  function silhouette(f, W, H, size, p, dpr, color) {
    const w = Math.round(W * dpr);
    const h = Math.round(H * dpr);
    if (scratch.width !== w || scratch.height !== h) { scratch.width = w; scratch.height = h; }
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalCompositeOperation = 'source-over';
    sctx.clearRect(0, 0, w, h);
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawForm(sctx, f, W / 2, H * 0.9, size, p);
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = color;
    sctx.fillRect(0, 0, w, h);
    return scratch;
  }

  function paint() {
    const { W, H, dpr, t } = state;
    if (!W || !H) return;
    const f = form();
    const old = state.morph < 1 && state.prev >= 0 ? FORMS[state.prev] : null;
    const m = state.morph;
    const time = calm.matches ? 1 : t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    f.bg(ctx, W, H, time);
    if (old && m < 0.6) {
      ctx.globalAlpha = 1 - ease(clamp((m - 0.15) / 0.45));
      ctx.save();
      old.bg(ctx, W, H, time);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    const p = pose(f);
    const ground = H * 0.9;
    // shadow
    const size = sizeOf(f, W, H);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(W / 2, ground - 2, size * 0.42, H * 0.028, 0, 0, TAU);
    ctx.fill();

    if (old) {
      // Old one goes white and shrinks, new one swells out of the same light.
      const q = pose(old);
      if (m < 0.5) {
        const k = m / 0.5;
        drawForm(ctx, old, W / 2, ground, sizeOf(old, W, H) * (1 - 0.35 * ease(k)), q);
        ctx.globalAlpha = ease(clamp(k * 2));
        ctx.drawImage(silhouette(old, W, H, sizeOf(old, W, H) * (1 - 0.35 * ease(k)), q, dpr, '#ffffff'), 0, 0, W, H);
      } else {
        const k = (m - 0.5) / 0.5;
        const grow = 0.65 + 0.35 * (1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
        drawForm(ctx, f, W / 2, ground, size * grow, p);
        ctx.globalAlpha = 1 - ease(clamp((k - 0.25) / 0.6));
        ctx.drawImage(silhouette(f, W, H, size * grow, p, dpr, '#ffffff'), 0, 0, W, H);
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + m * 2;
        const r = H * (0.62 - 0.4 * Math.abs(m - 0.5) * 2) * (0.7 + 0.3 * Math.sin(i * 5));
        fillRect(ctx, W / 2 + Math.cos(a) * r * 1.2 - 2, H * 0.55 + Math.sin(a) * r * 0.7 - 2, 4, 4, `rgba(255, 255, 255, ${(Math.sin(m * Math.PI) * 0.9).toFixed(3)})`);
      }
    } else {
      drawForm(ctx, f, W / 2, ground, size, p);
    }

    // food in the air
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const [mx, my] = mouthAt(f);
    for (const s of state.snacks) {
      const k = ease(s.k);
      const x = lerp(s.x, mx, k);
      const y = lerp(s.y, my, k) - Math.sin(k * Math.PI) * H * 0.16;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.spin * (1 - s.k) * 3);
      ctx.scale(1 - 0.45 * k, 1 - 0.45 * k);
      ctx.font = '600 15px Menlo, Monaco, monospace';
      const w = ctx.measureText(s.text).width + 18;
      ctx.fillStyle = '#1e1e1e';
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-w / 2, -14, w, 28, 6); else ctx.rect(-w / 2, -14, w, 28);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = s.color;
      ctx.fillText(s.text, 0, 1);
      ctx.restore();
    }
    for (const b of state.crumbs) {
      ctx.globalAlpha = clamp(b.life * 2);
      fillRect(ctx, b.x, b.y, b.s, b.s, b.color);
    }
    ctx.globalAlpha = 1;
    if (state.nom > 0) {
      ctx.globalAlpha = clamp(state.nom * 2);
      ctx.font = '14px "Press Start 2P", monospace';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      const y = my - H * 0.2 - (1 - state.nom) * 18;
      const x = clamp(mx + W * 0.2, 60, W - 60);
      ctx.strokeText('NOM', x, y);
      ctx.fillText('NOM', x, y);
      ctx.globalAlpha = 1;
    }
    ctx.textBaseline = 'alphabetic';
  }

  // ---- Loop ---------------------------------------------------------------

  function step(dt) {
    const f = form();
    state.t += dt;
    if (state.morph < 1) {
      state.morph = Math.min(1, state.morph + dt / 1.1);
      if (state.morph >= 1) settle();
    }
    if (!state.hover) {
      state.tx = calm.matches ? 0.4 : Math.sin(state.t * 0.7) * 0.7;
      state.ty = calm.matches ? 0.2 : Math.cos(state.t * 0.5) * 0.35;
    }
    const k = 1 - Math.exp(-dt * 9);
    state.lx += (state.tx - state.lx) * k;
    state.ly += (state.ty - state.ly) * k;

    if (f.atlas && !state.drag) {
      if (Math.abs(state.spin) > 0.4) {
        state.yaw += state.spin * dt;
        state.spin *= Math.exp(-dt * 2.6);
      } else if (state.manual > 0) {
        state.manual -= dt;
      } else {
        // back to a three-quarter view, leaning towards the pointer
        const to = f.rest + (state.hover ? state.lx * 1.6 : calm.matches ? 0 : Math.sin(state.t * 0.7) * 0.9);
        let d = to - state.yaw;
        if (!f.half) d = ((d + YAWS / 2) % YAWS + YAWS) % YAWS - YAWS / 2;
        state.yaw += d * (1 - Math.exp(-dt * 4));
      }
      if (f.half) state.yaw = clamp(state.yaw, -f.half, f.half);
    }

    for (const s of state.snacks) s.k += dt / 0.62;
    const done = state.snacks.filter((s) => s.k >= 1);
    if (done.length) {
      state.snacks = state.snacks.filter((s) => s.k < 1);
      done.forEach(swallow);
    }
    state.chew = Math.max(0, state.chew - dt);
    state.nom = Math.max(0, state.nom - dt * 1.3);
    for (const b of state.crumbs) { b.life -= dt; b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    state.crumbs = state.crumbs.filter((b) => b.life > 0);

    if (state.auto && state.t >= state.autoAt) {
      if (state.index >= FORMS.length - 1) stopAuto();
      else { go(state.index + 1, true); state.autoAt = state.t + 3.4; }
    }
  }

  function frame(ts) {
    state.raf = 0;
    if (!state.visible) return;
    const dt = state.last ? Math.min(0.1, (ts - state.last) / 1000) : 0.016;
    state.last = ts;
    step(dt);
    paint();
    state.raf = requestAnimationFrame(frame);
  }
  function run() {
    if (state.visible && !state.raf) { state.last = 0; state.raf = requestAnimationFrame(frame); }
  }

  function fit() {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    state.W = r.width;
    state.H = r.height;
    state.dpr = dpr;
    stage.width = Math.round(r.width * dpr);
    stage.height = Math.round(r.height * dpr);
    paint();
  }

  // ---- Feeding ------------------------------------------------------------

  const FOOD = [['var', '#569cd6'], ['any', '#4ec9b0'], ['{ }', '#dcdcaa'], ['TODO', '#6a9955'], ['=>', '#c586c0'], ['i++', '#b5cea8'], ['"LGTM"', '#ce9178'], ['catch', '#c586c0'], ['useEffect', '#dcdcaa'], ['0xDEADBEEF', '#b5cea8'], ['delve', '#ce9178']];
  function feed(x, y) {
    if (state.morph < 1 || state.snacks.length > 5) return;
    const [text, color] = FOOD[state.eaten % FOOD.length];
    const { W, H } = state;
    const side = Math.random() < 0.5 ? 0.08 : 0.92;
    state.eaten++;
    state.snacks.push({ k: 0, x: x == null ? W * side : x, y: y == null ? H * (0.2 + Math.random() * 0.4) : y, text, color, spin: Math.random() - 0.5 });
    if (form().atlas) { state.manual = 0; state.spin = 0; }
  }
  function swallow(s) {
    const [mx, my] = mouthAt(form());
    state.chew = 0.75;
    state.nom = 1;
    for (let i = 0; i < 12; i++) state.crumbs.push({ x: mx, y: my, vx: (Math.random() - 0.5) * 260, vy: -60 - Math.random() * 170, s: 3 + Math.random() * 3, life: 0.5 + Math.random() * 0.4, color: s.color });
  }

  // ---- Moving through the family --------------------------------------------

  const els = {
    name: $('evo-name'), meta: $('evo-meta'), note: $('evo-note'), diffHead: $('evo-diff-head'), diff: $('evo-diff'),
    still: $('evo-still'), best: $('evo-best'), watch: $('evo-watch'), say: $('evo-say'), step: $('evo-step'),
    prev: $('evo-prev'), next: $('evo-next'), auto: $('evo-auto'), feed: $('evo-feed'),
    graph: $('evo-graph'), genome: $('evo-genome'), chips: $('evo-chips'), line: $('evo-line'), wall: $('evo-wall'),
    lanes: $('evo-lanes'), scroll: $('evo-scroll'),
  };
  const nodes = [];

  function go(i, fromAuto) {
    i = clamp(i, 0, FORMS.length - 1);
    if (!fromAuto) stopAuto();
    if (i === state.index) return;
    state.prev = state.index;
    state.index = i;
    state.morph = calm.matches ? 1 : 0;
    state.snacks = [];
    state.chew = 0;
    state.spin = 0;
    state.manual = 0;
    state.yaw = form().rest || 0;
    if (form().atlas) image(form().atlas);
    if (FORMS[i + 1] && FORMS[i + 1].atlas) image(FORMS[i + 1].atlas);
    if (state.morph < 1) els.say.textContent = `What? COMMIT MONSTER is ${form().back ? 'devolving' : i > state.prev ? 'evolving' : 'changing back'}!`;
    else settle();
    render();
    if (calm.matches) paint();
  }
  function settle() {
    const f = form();
    els.say.textContent = state.index === 0 ? 'A wild COMMIT MONSTER appeared.' : `COMMIT MONSTER ${f.back ? 'devolved' : 'became'}: ${f.name}`;
  }

  function startAuto() {
    if (state.index >= FORMS.length - 1) go(0, true);
    state.auto = state.played = true;
    state.autoAt = state.t + (state.index === 0 && state.morph >= 1 ? 0.2 : 2);
    renderAuto();
  }
  function stopAuto() {
    if (!state.auto) return;
    state.auto = false;
    renderAuto();
  }
  function renderAuto() {
    els.auto.innerHTML = state.auto
      ? '<i class="codicon codicon-debug-pause"></i> Pause'
      : `<i class="codicon codicon-sparkle"></i> ${state.played && state.index >= FORMS.length - 1 ? 'Replay' : 'Evolve'}`;
  }

  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  function showStill(el, f, cell) {
    const single = f.film === 'opus-5-5';
    el.style.backgroundImage = `url("${DIR}film-${f.film}.webp")`;
    el.style.backgroundSize = single ? '100% 100%' : '600% 100%';
    el.style.backgroundPosition = single ? '0 0' : `${cell * 20}% 0`;
  }

  function render() {
    const f = form();
    const up = parentOf(state.index);
    els.name.textContent = f.name;
    els.meta.textContent = `${f.id === 'site' ? 'commitmonster' : laneOf(f).name} · ${f.date}${f.rebuilt ? ' · rebuilt here from frames of the film' : ''}`;
    els.best.hidden = !f.best;
    els.note.textContent = f.note;
    els.diffHead.textContent = up < 0 ? 'initial commit' : `diff ${FORMS[up].name} → ${f.name}`;
    els.diff.innerHTML = f.diff.map((d) => `<li class="${d[0] === '+' ? 'is-add' : d[0] === '-' ? 'is-del' : ''}">${esc(d)}</li>`).join('');
    els.still.hidden = !f.film;
    els.watch.hidden = !f.video;
    if (f.film) {
      showStill(els.still, f, 0);
      els.still.setAttribute('aria-label', `A still from the ${f.name} film. Watch it.`);
    }
    els.step.textContent = `${state.index + 1} / ${FORMS.length}`;
    els.prev.disabled = state.index === 0;
    els.next.disabled = state.index === FORMS.length - 1;
    stage.setAttribute('aria-label', `${f.name}: ${f.note}`);
    stage.classList.toggle('is-3d', !!f.atlas);
    nodes.forEach((n, i) => {
      n.classList.toggle('is-active', i === state.index);
      if (i === state.index) n.setAttribute('aria-current', 'step'); else n.removeAttribute('aria-current');
    });
    els.genome.querySelectorAll('[data-col]').forEach((el) => el.classList.toggle('is-col', Number(el.dataset.col) === state.index));
    const n = nodes[state.index];
    const box = els.scroll;
    if (n && box.scrollWidth > box.clientWidth) box.scrollTo({ left: n.offsetLeft - box.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    renderAuto();
  }

  // ---- Graph and genome -----------------------------------------------------

  const SVG = 'http://www.w3.org/2000/svg';
  function buildGraph() {
    // Lane lines under the nodes: x counts columns, y is in pixels. Every lane
    // forks from the original, so nobody looks descended from another lab's film.
    const row = { openai: 0, claude: 1, gemini: 2, open: 3 };
    const svg = els.lanes;
    const add = (d, color, dash) => {
      const path = document.createElementNS(SVG, 'path');
      path.setAttribute('d', d);
      path.setAttribute('stroke', color);
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      if (dash) path.setAttribute('stroke-dasharray', '3 5');
      svg.appendChild(path);
    };
    for (const lane of LANES) {
      const cols = FORMS.map((f, i) => (f.lane === lane.id ? i : -1)).filter((i) => i >= 0);
      const y = lane.id === 'open' ? 203 : row[lane.id] * 62 + 25;
      const end = lane.id === 'open' ? FORMS.length - 1 : cols[cols.length - 1];
      const start = lane.id === 'claude' ? 'M0.5 87' : `M0.5 87 C0.8 87 0.75 ${y} 1.3 ${y}`;
      add(`${start} H${end + 0.5}`, lane.color, lane.id === 'open');
    }
    FORMS.forEach((f, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `evo-node lane-${f.lane}${f.best ? ' is-best' : ''}`;
      b.style.gridColumn = String(i + 1);
      b.style.gridRow = String(row[f.lane] + 1);
      b.setAttribute('aria-label', `${f.name}, ${f.date}`);
      b.title = `${f.name} (${f.date})`;
      const cv = document.createElement('canvas');
      cv.width = 96;
      cv.height = 96;
      const s = document.createElement('span');
      s.textContent = f.short;
      b.append(cv, s);
      b.addEventListener('click', () => go(i));
      els.graph.appendChild(b);
      nodes.push(b);
    });
    drawFaces();
  }
  function drawFaces() {
    nodes.forEach((n, i) => {
      const c = n.firstChild.getContext('2d');
      const f = FORMS[i];
      c.clearRect(0, 0, 96, 96);
      if (f.draw) {
        const size = extent(f)[2] > 150 ? 66 : 82;
        drawForm(c, f, 48, 48 + size / 2, size, { t: 1, open: 0.45, lx: 0.4, ly: 0.2, blink: 0, still: true });
      } else if (images.faces && images.faces.ok) {
        c.drawImage(images.faces, f.face * 160, 0, 160, 160, 3, 3, 90, 90);
      }
    });
  }
  function buildGenome() {
    for (const [key, label] of TRAITS) {
      const head = document.createElement('button');
      head.type = 'button';
      head.className = 'evo-trait';
      head.textContent = label;
      const first = FORMS.findIndex((f) => f.has[key] === 1);
      head.title = `Jump to the first one to keep it: ${FORMS[first].name}`;
      head.addEventListener('click', () => go(first));
      els.genome.appendChild(head);
      FORMS.forEach((f, i) => {
        const v = f.has[key] || 0;
        const cell = document.createElement('span');
        cell.dataset.col = String(i);
        const unseen = !!f.unseen && f.unseen.includes(key);
        cell.className = `evo-gene lane-${f.lane}${v === 1 ? ' is-on' : v ? ' is-half' : unseen ? ' is-unseen' : ''}`;
        cell.title = `${f.name}: ${v === 1 ? label.toLowerCase() : v ? `${label.toLowerCase()}, for a scene or two` : unseen ? `${label.toLowerCase()} not checked` : `no ${label.toLowerCase()}`}`;
        els.genome.appendChild(cell);
      });
    }
  }

  // ---- Same line, every film ------------------------------------------------

  const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function buildWall() {
    LYRICS.forEach((l, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'evo-chip';
      b.textContent = l.chip;
      b.addEventListener('click', () => { state.lyric = i; renderWall(); });
      els.chips.appendChild(b);
    });
    FORMS.forEach((f) => {
      if (!f.film) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `evo-shot lane-${f.lane}`;
      b.innerHTML = `<span class="evo-shot-img"></span><span class="evo-shot-name">${esc(f.name)}</span>`;
      b.addEventListener('click', () => watch(f, LYRICS[state.lyric].at));
      els.wall.appendChild(b);
    });
    // This tab is the front page, so the stills wait until someone scrolls down to them.
    state.wallNear = !window.IntersectionObserver;
    if (!state.wallNear) {
      const near = new IntersectionObserver((seen) => {
        if (!seen.some((s) => s.isIntersecting)) return;
        near.disconnect();
        state.wallNear = true;
        renderWall();
      }, { root, rootMargin: '300px' });
      near.observe(els.wall);
    }
    renderWall();
  }
  function renderWall() {
    const l = LYRICS[state.lyric];
    [...els.chips.children].forEach((b, i) => { b.classList.toggle('is-active', i === state.lyric); b.setAttribute('aria-pressed', String(i === state.lyric)); });
    els.line.textContent = `♪ ${l.line}`;
    FORMS.filter((f) => f.film).forEach((f, i) => {
      const b = els.wall.children[i];
      const img = b.firstChild;
      b.setAttribute('aria-label', `Watch ${f.name} from ${clock(l.at)}`);
      if (!state.wallNear) return;
      if (f.film === 'opus-5-5') { img.classList.add('is-blank'); img.textContent = `watch at ${clock(l.at)}`; } else showStill(img, f, l.cell);
    });
  }

  function watch(f, at) {
    stopAuto();
    if (window.CommitMonster && f.video) window.CommitMonster.watch(f.video, at);
  }

  // ---- Input --------------------------------------------------------------

  els.prev.addEventListener('click', () => go(state.index - 1));
  els.next.addEventListener('click', () => go(state.index + 1));
  els.auto.addEventListener('click', () => (state.auto ? stopAuto() : startAuto()));
  els.feed.addEventListener('click', () => feed());
  els.watch.addEventListener('click', () => watch(form()));
  $('evo-movie').addEventListener('click', () => watch({ video: 'video-evolution' }));
  els.still.addEventListener('click', () => watch(form()));

  const at = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  stage.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const [x, y] = at(e);
    state.drag = { x, y, yaw: state.yaw, moved: false, lastX: x, lastT: e.timeStamp, id: e.pointerId };
    state.spin = 0;
  });
  stage.addEventListener('pointermove', (e) => {
    const [x, y] = at(e);
    state.hover = true;
    state.tx = clamp(((x / state.W) - 0.5) * 2.4, -1, 1);
    state.ty = clamp(((y / state.H) - 0.42) * 2.4, -1, 1);
    const d = state.drag;
    if (!d) return;
    if (!d.moved && Math.abs(x - d.x) > 6) { d.moved = true; stopAuto(); try { stage.setPointerCapture(d.id); } catch (err) { /* gone */ } }
    if (d.moved && form().atlas) {
      state.yaw = d.yaw + (x - d.x) / 16;
      const dt = Math.max(1, e.timeStamp - d.lastT);
      state.spin = lerp(state.spin, ((x - d.lastX) / 16) * (1000 / dt), 0.5);
      state.manual = 5;
    }
    d.lastX = x;
    d.lastT = e.timeStamp;
  });
  const release = (e) => {
    const d = state.drag;
    state.drag = null;
    if (!d) return;
    if (!d.moved && e.type === 'pointerup') { const [x, y] = at(e); feed(x, y); state.spin = 0; }
    if (d.moved && e.timeStamp - d.lastT > 80) state.spin = 0;
    state.spin = clamp(state.spin, -30, 30);
    if (e.pointerType === 'touch') state.hover = false;
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('pointerleave', () => { if (!state.drag) state.hover = false; });

  // Keys while the tab is active. Returns true when the key was ours.
  function key(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return false;
    const el = e.target;
    const inside = root.contains(el);
    if (!inside && el !== document.body && el !== document.documentElement) return false;
    if ((e.key === ' ' || e.key === 'Enter') && el.closest && el.closest('button, a')) return true; // let the button have it
    if (e.key === 'ArrowRight') go(state.index + 1);
    else if (e.key === 'ArrowLeft') go(state.index - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(FORMS.length - 1);
    else if (e.key === ' ') feed();
    else if (e.key === 'Enter') { if (state.auto) stopAuto(); else startAuto(); }
    else return false;
    e.preventDefault();
    return true;
  }

  function setVisible(v) {
    state.visible = !!v;
    if (!state.visible) { stopAuto(); state.drag = null; return; }
    if (!state.opened) {
      state.opened = true;
      // Open on the best of them. Evolve goes back to the original and plays forward from there.
      state.index = Math.max(0, FORMS.findIndex((f) => f.best));
      state.yaw = form().rest || 0;
      if (form().atlas) image(form().atlas);
      image('faces');
      buildGraph();
      buildGenome();
      buildWall();
      settle();
      render();
      try { document.dispatchEvent(new CustomEvent('commitevolution', { detail: { type: 'open', data: { films: FORMS.length - 1 } } })); } catch (e) { /* ancient browser */ }
    }
    fit();
    run();
  }

  if (window.ResizeObserver) new ResizeObserver(() => { if (state.visible) fit(); }).observe(stage);
  else window.addEventListener('resize', fit);

  window.CommitEvolution = {
    key, setVisible,
    evolve: startAuto,
    go: (id) => go(typeof id === 'number' ? id : FORMS.findIndex((f) => f.id === id)),
    get forms() { return FORMS.map((f) => f.id); },
    get current() { return form().id; },
  };
  // The workbench may already have opened this tab: it is the front page.
  if (!root.hidden) setVisible(true);
})();
