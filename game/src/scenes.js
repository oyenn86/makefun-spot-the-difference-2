// Twin Lanterns — the three hand-drawn scenes.
// Every scene is painted twice from the same code: variant 0 is the original
// picture, variant 1 is its twin with a handful of quiet changes. Each change
// is listed in the scene's `diffs` with the centre and radius a click must
// land in, so the painter and the hit-test can never drift apart.

export const PANEL_W = 584;
export const PANEL_H = 460;

export const SCENES = [
  {
    id: 'market',
    name: 'Night Market',
    tagline: 'Lanterns, noodles and one very smug cat',
    seconds: 170,
    diffs: [
      { id: 'moon', x: 500, y: 62, r: 42, label: 'The moon filled itself in' },
      { id: 'bulb', x: 150, y: 86, r: 32, label: 'One string bulb changed colour' },
      { id: 'awning', x: 288, y: 178, r: 38, label: 'An awning stripe went teal' },
      { id: 'lantern', x: 292, y: 240, r: 36, label: 'The middle lantern swapped its star' },
      { id: 'fruit', x: 96, y: 322, r: 32, label: 'An orange is pretending to be a lime' },
      { id: 'steam', x: 205, y: 298, r: 32, label: 'A curl of steam went missing' },
      { id: 'flag', x: 398, y: 232, r: 32, label: 'A bunting flag vanished' },
      { id: 'bell', x: 505, y: 344, r: 30, label: "The cat lost its bell" },
    ],
  },
  {
    id: 'cabin',
    name: 'Alpine Cabin',
    tagline: 'First light, fresh snow, warm windows',
    seconds: 195,
    diffs: [
      { id: 'sun', x: 86, y: 74, r: 44, label: 'The sun grew extra rays' },
      { id: 'peak', x: 452, y: 108, r: 40, label: 'A snowcap melted off the peak' },
      { id: 'birds', x: 322, y: 58, r: 38, label: 'One bird left the flock' },
      { id: 'smoke', x: 402, y: 150, r: 36, label: 'A smoke puff drifted away' },
      { id: 'window', x: 238, y: 282, r: 36, label: 'Someone drew the curtain' },
      { id: 'wreath', x: 330, y: 306, r: 34, label: 'The wreath bow changed colour' },
      { id: 'icicle', x: 176, y: 238, r: 32, label: 'An icicle fell from the eave' },
      { id: 'scarf', x: 96, y: 352, r: 34, label: "The snowman's scarf turned blue" },
      { id: 'sled', x: 478, y: 392, r: 38, label: 'The sled got a fresh coat of paint' },
    ],
  },
  {
    id: 'reef',
    name: 'Coral Reef',
    tagline: 'Ten quiet changes under the waves',
    seconds: 220,
    diffs: [
      { id: 'jelly', x: 104, y: 92, r: 40, label: 'The jellyfish lost its spots' },
      { id: 'fish', x: 330, y: 110, r: 36, label: 'One fish changed its stripes' },
      { id: 'bubbles', x: 486, y: 150, r: 36, label: 'A bubble popped' },
      { id: 'turtle', x: 168, y: 196, r: 44, label: 'A spot vanished from the shell' },
      { id: 'seahorse', x: 452, y: 252, r: 36, label: 'The seahorse turned around' },
      { id: 'octopus', x: 96, y: 348, r: 42, label: 'The octopus found a party hat' },
      { id: 'pearl', x: 292, y: 398, r: 36, label: 'The clam is hiding its pearl' },
      { id: 'gem', x: 470, y: 386, r: 38, label: 'The chest gem turned emerald' },
      { id: 'starfish', x: 196, y: 420, r: 34, label: 'The starfish changed colour' },
      { id: 'coral', x: 392, y: 330, r: 36, label: 'A coral tip bloomed gold' },
    ],
  },
];

// ---------- small drawing helpers ----------

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function strokeLine(ctx, x1, y1, x2, y2, width, colour) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = width;
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function star(ctx, cx, cy, outer, inner, points, fill, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function gradient(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

// A deterministic sprinkle of stars / snow / plankton that is identical in
// both twins, seeded by a tiny LCG so the pictures never shimmer.
function sprinkle(ctx, count, seed, colour, maxY, maxR = 1.8) {
  let s = seed;
  const next = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  ctx.fillStyle = colour;
  for (let i = 0; i < count; i++) {
    const x = next() * PANEL_W;
    const y = next() * maxY;
    const r = 0.7 + next() * maxR;
    ctx.globalAlpha = 0.35 + next() * 0.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- scene 1: Night Market ----------

function paintMarket(ctx, v) {
  rect(ctx, 0, 0, PANEL_W, PANEL_H, gradient(ctx, 0, PANEL_H, [
    [0, '#1b2145'], [0.55, '#2c2a55'], [0.8, '#4a3560'], [1, '#3a2b4d'],
  ]));
  sprinkle(ctx, 90, 4242, '#ffe9b8', 240);

  // Moon: a crescent in the original, full in the twin.
  circle(ctx, 500, 62, 30, '#f7e7b4');
  if (v === 0) {
    circle(ctx, 516, 52, 26, '#23264e');
  } else {
    circle(ctx, 490, 54, 6, '#e8d194');
    circle(ctx, 508, 74, 4.5, '#e8d194');
    circle(ctx, 512, 48, 3.5, '#e8d194');
  }

  // Rooftop silhouettes either side of the stall.
  poly(ctx, [[0, 330], [0, 238], [52, 206], [104, 238], [104, 330]], '#241d3d');
  poly(ctx, [[480, 330], [480, 246], [532, 214], [584, 246], [584, 330]], '#241d3d');
  for (const [x, y] of [[26, 262], [62, 286], [508, 272], [544, 296]]) {
    roundRect(ctx, x, y, 16, 22, 3, '#ffca7a');
    strokeLine(ctx, x + 8, y, x + 8, y + 22, 2, '#8a5a2b');
  }

  // Two swags of string lights; one bulb on the left swag changes colour.
  const swag = (x0, x1, sag, flip) => {
    ctx.beginPath();
    ctx.moveTo(x0, 34);
    ctx.quadraticCurveTo((x0 + x1) / 2, 34 + sag * 2, x1, 34);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#141126';
    ctx.stroke();
    const colours = ['#ffb84d', '#ff7a6b', '#ffd166', '#7bd3a8', '#ffb84d', '#ff9ecb', '#ffd166'];
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      const x = x0 + (x1 - x0) * t;
      const y = 34 + sag * 2 * 2 * t * (1 - t) + 8;
      let colour = colours[flip ? 6 - i : i];
      if (v === 1 && x0 === 8 && i === 3) colour = '#37c8d9';
      circle(ctx, x, y, 9, colour + '55');
      circle(ctx, x, y, 5, colour);
      rect(ctx, x - 2, y - 10, 4, 5, '#141126');
    }
  };
  swag(8, 292, 44, false);
  swag(292, 576, 44, true);

  // Hanging sign.
  strokeLine(ctx, 252, 78, 252, 98, 2, '#141126');
  strokeLine(ctx, 332, 78, 332, 98, 2, '#141126');
  roundRect(ctx, 226, 98, 132, 40, 8, '#7c3f21');
  roundRect(ctx, 232, 104, 120, 28, 6, '#a35a2c');
  ctx.fillStyle = '#ffe3ae';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('NOODLES', 292, 127);

  // Stall back wall and posts.
  rect(ctx, 128, 196, 328, 150, '#5d3a4a');
  rect(ctx, 128, 196, 328, 14, '#4a2c3a');
  rect(ctx, 120, 196, 12, 196, '#6e4525');
  rect(ctx, 452, 196, 12, 196, '#6e4525');

  // Striped awning; one stripe turns teal in the twin.
  for (let i = 0; i < 11; i++) {
    const x = 108 + i * 34;
    let colour = i % 2 === 0 ? '#c0392b' : '#f3e2c2';
    if (v === 1 && i === 5) colour = '#1f8a8c';
    poly(ctx, [[x, 150], [x + 34, 150], [x + 40, 202], [x - 6, 202]], colour);
    ctx.beginPath();
    ctx.arc(x + 17, 202, 17, 0, Math.PI);
    ctx.fillStyle = colour;
    ctx.fill();
  }
  rect(ctx, 104, 142, 376, 10, '#6e4525');

  // Bunting under the awning; one flag is missing in the twin.
  const flagColours = ['#ff7a6b', '#ffd166', '#7bd3a8', '#6bb8ff', '#ff9ecb', '#ffb84d', '#7bd3a8', '#ff7a6b', '#ffd166'];
  ctx.beginPath();
  ctx.moveTo(132, 214);
  ctx.quadraticCurveTo(292, 248, 452, 214);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#2b1c33';
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    if (v === 1 && i === 7) continue;
    const t = (i + 0.5) / 9;
    const x = 132 + 320 * t;
    const y = 214 + 68 * t * (1 - t);
    poly(ctx, [[x - 13, y], [x + 13, y], [x, y + 26]], flagColours[i]);
  }

  // Three paper lanterns; the middle one's star becomes a crescent.
  const lantern = (x, colour, symbol) => {
    strokeLine(ctx, x, 202, x, 220, 2, '#2b1c33');
    ellipse(ctx, x, 242, 24, 22, colour);
    ctx.strokeStyle = 'rgba(90,40,20,0.45)';
    ctx.lineWidth = 1.6;
    for (const dx of [-14, -7, 0, 7, 14]) {
      ctx.beginPath();
      ctx.ellipse(x, 242, Math.max(3, 24 - Math.abs(dx) * 1.15), 22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    rect(ctx, x - 8, 218, 16, 6, '#8a5a2b');
    rect(ctx, x - 8, 260, 16, 6, '#8a5a2b');
    strokeLine(ctx, x, 266, x, 282, 2, '#ffd166');
    circle(ctx, x, 286, 3.5, '#ffd166');
    if (symbol === 'star') star(ctx, x, 242, 10, 4.4, 5, '#fff3cf');
    else {
      circle(ctx, x, 242, 9, '#fff3cf');
      circle(ctx, x + 5, 238, 7.5, colour);
    }
  };
  lantern(180, '#e4572e', 'star');
  lantern(292, '#d94f70', v === 0 ? 'star' : 'moon');
  lantern(404, '#e8a13a', 'star');

  // Shelf of jars behind the counter.
  rect(ctx, 150, 300, 284, 8, '#6e4525');
  const jarColours = ['#7bd3a8', '#ff9ecb', '#ffd166', '#6bb8ff', '#ff7a6b', '#c39bff'];
  for (let i = 0; i < 6; i++) {
    const x = 168 + i * 46;
    roundRect(ctx, x, 272, 26, 28, 6, jarColours[i]);
    rect(ctx, x + 3, 266, 20, 7, '#8a5a2b');
    circle(ctx, x + 13, 286, 6, 'rgba(255,255,255,0.35)');
  }

  // Counter with two steaming bowls; a steam curl goes missing.
  rect(ctx, 136, 344, 312, 16, '#8a5a2b');
  rect(ctx, 144, 360, 296, 34, '#6e4525');
  for (let i = 0; i < 5; i++) rect(ctx, 168 + i * 58, 366, 34, 22, '#5d3a1e');
  const bowl = (x, curls) => {
    ctx.strokeStyle = 'rgba(255,244,220,0.85)';
    ctx.lineWidth = 3;
    for (let i = 0; i < curls; i++) {
      const cx = x - 14 + i * 14;
      ctx.beginPath();
      ctx.moveTo(cx, 322);
      ctx.bezierCurveTo(cx - 6, 310, cx + 6, 302, cx, 290);
      ctx.stroke();
    }
    poly(ctx, [[x - 30, 326], [x + 30, 326], [x + 20, 346], [x - 20, 346]], '#2e6f8e');
    ellipse(ctx, x, 326, 30, 6, '#f6d8a0');
    strokeLine(ctx, x + 8, 324, x + 34, 306, 3, '#8a5a2b');
    strokeLine(ctx, x + 14, 326, x + 40, 310, 3, '#8a5a2b');
  };
  bowl(205, v === 0 ? 3 : 2);
  bowl(372, 3);

  // Fruit crate on the left; one orange turns into a lime.
  rect(ctx, 34, 352, 116, 52, '#8a5a2b');
  for (let i = 0; i < 3; i++) rect(ctx, 34, 364 + i * 15, 116, 4, '#6e4525');
  const fruitRows = [[58, 344], [84, 340], [110, 344], [134, 342], [70, 324], [96, 320], [122, 324]];
  fruitRows.forEach(([x, y], i) => {
    const colour = v === 1 && i === 5 ? '#8fce3a' : '#f28c28';
    circle(ctx, x, y, 14, colour);
    ellipse(ctx, x + 5, y - 13, 6, 3.4, '#4e9b47', -0.5);
    circle(ctx, x - 4, y - 4, 3.5, 'rgba(255,255,255,0.4)');
  });

  // The cat, sitting on its crate, bell or no bell.
  rect(ctx, 452, 356, 104, 48, '#7c4a24');
  for (let i = 0; i < 3; i++) rect(ctx, 452, 368 + i * 14, 104, 4, '#5d3a1e');
  ellipse(ctx, 504, 340, 30, 24, '#3b3f58');
  circle(ctx, 505, 312, 20, '#454a68');
  poly(ctx, [[490, 300], [494, 282], [504, 296]], '#454a68');
  poly(ctx, [[506, 296], [517, 282], [521, 301]], '#454a68');
  poly(ctx, [[493, 297], [495, 288], [500, 295]], '#ff9ecb');
  poly(ctx, [[510, 295], [516, 288], [518, 297]], '#ff9ecb');
  circle(ctx, 498, 312, 2.6, '#ffd166');
  circle(ctx, 513, 312, 2.6, '#ffd166');
  ellipse(ctx, 505, 320, 3, 2.2, '#ff9ecb');
  ctx.beginPath();
  ctx.arc(536, 344, 16, -0.4, 2.4);
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#3b3f58';
  ctx.stroke();
  rect(ctx, 488, 328, 34, 7, '#c0392b');
  if (v === 0) {
    circle(ctx, 505, 342, 6, '#ffd166');
    circle(ctx, 503, 340, 2, '#fff3cf');
  }

  // Cobblestone ground with warm light pooling under the stall.
  rect(ctx, 0, 404, PANEL_W, 56, '#2e2440');
  ellipse(ctx, 292, 420, 240, 26, 'rgba(255,183,77,0.16)');
  ctx.strokeStyle = 'rgba(190,170,220,0.25)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(36 + i * 66 + (row % 2) * 30, 416 + row * 17, 28, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// ---------- scene 2: Alpine Cabin ----------

function pineTree(ctx, x, baseY, h, decorated) {
  rect(ctx, x - 4, baseY - 14, 8, 16, '#5d3a1e');
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const w = (h * 0.62) * (1 - i * 0.24);
    const yTop = baseY - 10 - (h * (i + 1)) / tiers;
    const yBot = baseY - 6 - (h * i) / tiers;
    poly(ctx, [[x - w / 2, yBot], [x + w / 2, yBot], [x, yTop]], i % 2 ? '#2e6b4f' : '#35785a');
    poly(ctx, [[x - w / 4, yTop + (yBot - yTop) * 0.45], [x + w / 4, yTop + (yBot - yTop) * 0.45], [x, yTop]], '#eef6fb');
  }
  if (decorated) {
    const baubles = ['#e4572e', '#ffd166', '#6bb8ff', '#ff9ecb', '#e4572e', '#ffd166'];
    baubles.forEach((colour, i) => {
      const y = baseY - 24 - i * (h / 8);
      const xOff = (i % 2 === 0 ? -1 : 1) * (8 + (i % 3) * 6);
      circle(ctx, x + xOff, y, 4, colour);
    });
    star(ctx, x, baseY - h - 12, 9, 4, 5, '#ffd166');
  }
}

function paintCabin(ctx, v) {
  rect(ctx, 0, 0, PANEL_W, PANEL_H, gradient(ctx, 0, PANEL_H, [
    [0, '#7fb2dd'], [0.45, '#c9dfef'], [0.72, '#f6d9b8'], [1, '#f2e4cf'],
  ]));

  // Sun with rays; the twin's sun has more of them.
  const rays = v === 0 ? 8 : 12;
  ctx.strokeStyle = '#f7b731';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(86 + Math.cos(a) * 40, 74 + Math.sin(a) * 40);
    ctx.lineTo(86 + Math.cos(a) * 54, 74 + Math.sin(a) * 54);
    ctx.stroke();
  }
  circle(ctx, 86, 74, 34, '#ffd166');
  circle(ctx, 86, 74, 27, '#ffe3ae');

  // Birds crossing the dawn; one leaves in the twin.
  const birds = v === 0 ? [[268, 58], [302, 44], [336, 62], [368, 48]] : [[268, 58], [302, 44], [368, 48]];
  ctx.strokeStyle = '#33506e';
  ctx.lineWidth = 2.6;
  for (const [x, y] of birds) {
    ctx.beginPath();
    ctx.arc(x - 8, y, 8, Math.PI * 1.15, Math.PI * 1.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 8, y, 8, Math.PI * 1.05, Math.PI * 1.85);
    ctx.stroke();
  }

  // Mountain range; the right peak loses its snowcap in the twin.
  poly(ctx, [[-20, 300], [120, 130], [250, 300]], '#6d87a8');
  poly(ctx, [[120, 130], [88, 178], [106, 170], [122, 186], [138, 168], [154, 180]], '#f4f9fd');
  poly(ctx, [[300, 300], [452, 96], [604, 300]], '#5d779c');
  if (v === 0) {
    poly(ctx, [[452, 96], [412, 152], [436, 142], [452, 162], [470, 140], [494, 154]], '#f4f9fd');
  } else {
    poly(ctx, [[452, 96], [428, 130], [452, 122], [476, 132]], '#7d94b4');
  }
  poly(ctx, [[150, 300], [292, 168], [430, 300]], '#7d94b4');
  poly(ctx, [[292, 168], [262, 206], [282, 198], [294, 214], [308, 196], [324, 208]], '#eef6fb');

  // Snowfield.
  rect(ctx, 0, 356, PANEL_W, 104, gradient(ctx, 356, 460, [[0, '#f7fbff'], [1, '#dbe9f5']]));
  ellipse(ctx, 120, 392, 170, 30, '#eef6fd');
  ellipse(ctx, 470, 404, 180, 32, '#e6f0fa');
  sprinkle(ctx, 70, 777, '#ffffff', 440, 1.4);

  // Pines framing the cabin.
  pineTree(ctx, 44, 372, 150, false);
  pineTree(ctx, 548, 378, 164, false);
  pineTree(ctx, 492, 366, 104, true);

  // Cabin body of horizontal logs.
  rect(ctx, 168, 252, 248, 128, '#8a5a33');
  for (let i = 0; i < 6; i++) {
    rect(ctx, 168, 252 + i * 21, 248, 4, '#6e4525');
    circle(ctx, 176, 262 + i * 21, 6, '#a9743f');
    circle(ctx, 408, 262 + i * 21, 6, '#a9743f');
  }
  // Roof with snow and icicles; one icicle falls in the twin.
  poly(ctx, [[146, 256], [292, 168], [438, 256]], '#6e3b2a');
  poly(ctx, [[146, 256], [292, 168], [438, 256], [420, 256], [292, 186], [164, 256]], '#f7fbff');
  const icicles = [176, 208, 380, 408];
  icicles.forEach((x, i) => {
    if (v === 1 && i === 0) return;
    const len = 20 + (i % 2) * 9;
    poly(ctx, [[x - 5, 254], [x + 5, 254], [x, 254 + len]], '#cfe8f7');
  });

  // Chimney and its smoke; a puff is missing in the twin.
  rect(ctx, 382, 176, 30, 58, '#7a6a63');
  rect(ctx, 376, 168, 42, 12, '#5f524c');
  const puffs = v === 0
    ? [[397, 150, 13], [410, 128, 17], [428, 104, 21]]
    : [[397, 150, 13], [428, 104, 21]];
  for (const [x, y, r] of puffs) {
    circle(ctx, x, y, r, 'rgba(248,250,252,0.92)');
    circle(ctx, x - r * 0.55, y + 4, r * 0.66, 'rgba(248,250,252,0.92)');
  }

  // Warm window; the curtain is drawn in the twin.
  roundRect(ctx, 204, 272, 68, 62, 6, '#5d3a1e');
  if (v === 0) {
    rect(ctx, 212, 280, 52, 46, '#ffca7a');
    ellipse(ctx, 238, 306, 15, 12, '#ffb84d');
    rect(ctx, 212, 280, 12, 46, '#c0392b');
    rect(ctx, 252, 280, 12, 46, '#c0392b');
  } else {
    rect(ctx, 212, 280, 52, 46, '#a93226');
    for (let i = 0; i < 4; i++) rect(ctx, 218 + i * 13, 280, 5, 46, '#8e2a20');
    rect(ctx, 212, 280, 52, 8, '#7c241a');
  }
  strokeLine(ctx, 238, 280, 238, 326, 3, '#5d3a1e');
  rect(ctx, 198, 334, 80, 8, '#f7fbff');

  // Door with a wreath; the bow changes colour.
  roundRect(ctx, 304, 282, 54, 98, 8, '#5d3a1e');
  roundRect(ctx, 312, 290, 38, 82, 6, '#74471f');
  circle(ctx, 342, 334, 4, '#ffd166');
  ctx.beginPath();
  ctx.arc(330, 310, 17, 0, Math.PI * 2);
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#2e6b4f';
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    circle(ctx, 330 + Math.cos(a) * 17, 310 + Math.sin(a) * 17, 3, '#e4572e');
  }
  const bow = v === 0 ? '#e4572e' : '#6bb8ff';
  poly(ctx, [[330, 330], [314, 320], [316, 340]], bow);
  poly(ctx, [[330, 330], [346, 320], [344, 340]], bow);
  circle(ctx, 330, 330, 5, bow);

  // Woodpile beside the door.
  const logs = [[382, 366], [404, 366], [393, 348], [382, 330], [404, 330]];
  for (const [x, y] of logs) {
    circle(ctx, x, y, 11, '#c99a63');
    circle(ctx, x, y, 6.5, '#e3bc85');
    circle(ctx, x, y, 2.5, '#a9743f');
  }

  // Snowman; his scarf turns blue in the twin.
  circle(ctx, 96, 402, 30, '#ffffff');
  circle(ctx, 96, 356, 21, '#ffffff');
  circle(ctx, 96, 322, 15, '#ffffff');
  circle(ctx, 91, 319, 2.2, '#22304a');
  circle(ctx, 101, 319, 2.2, '#22304a');
  poly(ctx, [[96, 324], [116, 328], [96, 330]], '#f28c28');
  const scarf = v === 0 ? '#c0392b' : '#2e6fbb';
  roundRect(ctx, 80, 334, 33, 10, 5, scarf);
  roundRect(ctx, 102, 342, 11, 30, 4, scarf);
  circle(ctx, 96, 358, 2.6, '#22304a');
  circle(ctx, 96, 374, 2.6, '#22304a');
  strokeLine(ctx, 76, 356, 50, 336, 4, '#6e4525');
  strokeLine(ctx, 116, 356, 142, 340, 4, '#6e4525');

  // Wooden sled; repainted in the twin.
  const sled = v === 0 ? '#c0392b' : '#1f8a8c';
  ctx.beginPath();
  ctx.moveTo(432, 414);
  ctx.lineTo(522, 414);
  ctx.quadraticCurveTo(540, 414, 538, 396);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#8a5a33';
  ctx.stroke();
  for (let i = 0; i < 4; i++) rect(ctx, 440 + i * 22, 384, 16, 26, sled);
  rect(ctx, 436, 378, 94, 9, sled);
  strokeLine(ctx, 528, 402, 556, 384, 3, '#8a5a33');

  // Footprints wandering to the door.
  ctx.fillStyle = 'rgba(160,190,220,0.8)';
  const steps = [[250, 438], [272, 428], [292, 436], [312, 424], [330, 430]];
  for (const [x, y] of steps) ellipse(ctx, x, y, 8, 4.5, 'rgba(160,190,220,0.8)', 0.4);
}

// ---------- scene 3: Coral Reef ----------

function fishShape(ctx, x, y, scale, body, stripe, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip * scale, scale);
  poly(ctx, [[-16, 0], [-30, -12], [-30, 12]], stripe);
  ellipse(ctx, 0, 0, 22, 13, body);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 13, 0, 0, Math.PI * 2);
  ctx.clip();
  rect(ctx, -6, -14, 7, 28, stripe);
  rect(ctx, 7, -14, 5, 28, stripe);
  ctx.restore();
  circle(ctx, 13, -3, 3, '#ffffff');
  circle(ctx, 14, -3, 1.7, '#17324a');
  ctx.restore();
}

function paintReef(ctx, v) {
  rect(ctx, 0, 0, PANEL_W, PANEL_H, gradient(ctx, 0, PANEL_H, [
    [0, '#2e8fb8'], [0.5, '#1d6f96'], [1, '#144e73'],
  ]));
  // Sun rays slanting through the water.
  ctx.fillStyle = 'rgba(190,235,255,0.13)';
  for (const x of [60, 190, 330, 460]) {
    poly(ctx, [[x, 0], [x + 46, 0], [x + 120, 340], [x + 40, 340]], 'rgba(190,235,255,0.13)');
  }
  sprinkle(ctx, 80, 31337, '#cfefff', 420, 1.5);

  // Sandy floor with ripples.
  poly(ctx, [[0, 400], [120, 384], [280, 398], [430, 382], [584, 398], [584, 460], [0, 460]], '#e8d29a');
  ctx.strokeStyle = 'rgba(190,160,100,0.55)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(50 + i * 82, 432 + (i % 2) * 12, 26, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }

  // Jellyfish drifting top-left; its spots vanish in the twin.
  ctx.beginPath();
  ctx.arc(104, 92, 34, Math.PI, 0);
  ctx.quadraticCurveTo(104, 112, 70, 92);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,158,203,0.88)';
  ctx.fill();
  if (v === 0) {
    for (const [x, y, r] of [[88, 76, 6], [112, 68, 5], [122, 86, 4.4], [96, 92, 4]]) {
      circle(ctx, x, y, r, 'rgba(255,240,248,0.85)');
    }
  }
  ctx.strokeStyle = 'rgba(255,158,203,0.8)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 5; i++) {
    const x = 78 + i * 13;
    ctx.beginPath();
    ctx.moveTo(x, 98);
    ctx.bezierCurveTo(x - 8, 122, x + 8, 136, x - 2, 158);
    ctx.stroke();
  }

  // A little school; the middle fish changes its stripes.
  fishShape(ctx, 268, 84, 0.8, '#ffd166', '#e4572e');
  fishShape(ctx, 330, 110, 1, '#ffb84d', v === 0 ? '#e4572e' : '#2e6fbb');
  fishShape(ctx, 398, 78, 0.72, '#ffd166', '#e4572e');
  fishShape(ctx, 238, 132, 0.62, '#ffe3ae', '#e8a13a');

  // Rising bubbles; one pops in the twin.
  const bubbles = v === 0
    ? [[486, 196, 7], [500, 168, 9], [484, 138, 11], [504, 104, 8]]
    : [[486, 196, 7], [500, 168, 9], [504, 104, 8]];
  for (const [x, y, r] of bubbles) {
    circle(ctx, x, y, r, 'rgba(210,240,255,0.28)');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = 'rgba(230,250,255,0.8)';
    ctx.stroke();
    circle(ctx, x - r * 0.35, y - r * 0.35, r * 0.22, 'rgba(255,255,255,0.9)');
  }

  // Sea turtle cruising mid-water; a shell spot vanishes.
  ellipse(ctx, 118, 188, 20, 9, '#5da271', -0.5);
  ellipse(ctx, 214, 214, 20, 9, '#5da271', 0.5);
  ellipse(ctx, 168, 196, 52, 36, '#4e8f63');
  ellipse(ctx, 168, 196, 42, 28, '#67a877');
  const shellSpots = [[146, 182, 10], [176, 176, 8], [192, 200, 9], [154, 210, 8], [172, 196, 7]];
  shellSpots.forEach(([x, y, r], i) => {
    if (v === 1 && i === 4) return;
    circle(ctx, x, y, r, '#3f7a52');
  });
  circle(ctx, 228, 188, 15, '#7ab98a');
  circle(ctx, 233, 184, 2.6, '#17324a');
  ctx.beginPath();
  ctx.arc(234, 192, 6, 0.2, 1.5);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#2e5c3e';
  ctx.stroke();

  // Seahorse by the coral; it turns to face the other way.
  ctx.save();
  ctx.translate(452, 252);
  if (v === 1) ctx.scale(-1, 1);
  ctx.strokeStyle = '#f2b04e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.bezierCurveTo(18, -16, 14, 12, -2, 30);
  ctx.bezierCurveTo(-16, 46, 8, 58, 16, 44);
  ctx.stroke();
  circle(ctx, 2, -40, 13, '#f7c05e');
  poly(ctx, [[12, -44], [30, -38], [12, -34]], '#f7c05e');
  circle(ctx, 6, -44, 2.6, '#17324a');
  poly(ctx, [[-8, -52], [-2, -66], [4, -52]], '#e4572e');
  ellipse(ctx, -14, -6, 12, 6, 'rgba(255,209,102,0.85)', -0.7);
  ctx.restore();

  // Coral garden along the floor; one tip blooms gold in the twin.
  const coralBranch = (x, baseY, h, colour, tipColour) => {
    ctx.strokeStyle = colour;
    ctx.lineCap = 'round';
    const branch = (bx, by, len, angle, width, depth) => {
      const ex = bx + Math.cos(angle) * len;
      const ey = by + Math.sin(angle) * len;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      if (depth === 0) {
        circle(ctx, ex, ey, width * 0.72, tipColour);
        return;
      }
      branch(ex, ey, len * 0.72, angle - 0.48, width * 0.72, depth - 1);
      branch(ex, ey, len * 0.72, angle + 0.42, width * 0.72, depth - 1);
    };
    branch(x, baseY, h, -Math.PI / 2, 11, 3);
  };
  coralBranch(356, 404, 40, '#e86a92', '#ffb3c8');
  coralBranch(392, 408, 48, '#d94f70', v === 0 ? '#ffb3c8' : '#ffd166');
  coralBranch(428, 404, 36, '#e86a92', '#ffb3c8');
  // Anemone with waving tips.
  ctx.strokeStyle = '#9b7ede';
  ctx.lineWidth = 5;
  for (let i = 0; i < 9; i++) {
    const x = 516 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 402);
    ctx.quadraticCurveTo(x - 6, 378, x + (i % 2 ? 8 : -8), 362);
    ctx.stroke();
    circle(ctx, x + (i % 2 ? 8 : -8), 362, 4, '#c39bff');
  }
  ellipse(ctx, 544, 406, 34, 12, '#7c5cbf');
  // Seaweed ribbons on the left.
  ctx.strokeStyle = '#2e8f6e';
  ctx.lineWidth = 8;
  for (const x of [26, 46, 560]) {
    ctx.beginPath();
    ctx.moveTo(x, 420);
    ctx.bezierCurveTo(x - 14, 360, x + 14, 320, x - 4, 262);
    ctx.stroke();
  }

  // Octopus on the sand; it finds a party hat in the twin.
  ctx.strokeStyle = '#c65d8f';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const x = 62 + i * 17;
    ctx.beginPath();
    ctx.moveTo(x, 386);
    ctx.quadraticCurveTo(x - 12, 404, x + (i % 2 ? 16 : -14), 412);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(96, 356, 38, Math.PI, 0);
  ctx.quadraticCurveTo(96, 396, 58, 356);
  ctx.closePath();
  ctx.fillStyle = '#d973a8';
  ctx.fill();
  circle(ctx, 82, 352, 5, '#ffffff');
  circle(ctx, 110, 352, 5, '#ffffff');
  circle(ctx, 83, 353, 2.6, '#17324a');
  circle(ctx, 111, 353, 2.6, '#17324a');
  ellipse(ctx, 70, 366, 7, 4.5, 'rgba(255,158,203,0.8)');
  ellipse(ctx, 122, 366, 7, 4.5, 'rgba(255,158,203,0.8)');
  ctx.beginPath();
  ctx.arc(96, 366, 8, 0.25, Math.PI - 0.25);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#8e3a63';
  ctx.stroke();
  if (v === 1) {
    poly(ctx, [[82, 326], [110, 326], [96, 288]], '#ffd166');
    poly(ctx, [[88, 312], [104, 312], [100, 300], [92, 300]], '#e4572e');
    circle(ctx, 96, 286, 6, '#ff7a6b');
  }

  // Clam with (or without) its pearl.
  ctx.beginPath();
  ctx.arc(292, 404, 40, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = '#b388d9';
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,55,130,0.5)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + (i / 4) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(292, 404);
    ctx.lineTo(292 + Math.cos(a) * 40, 404 + Math.sin(a) * 40);
    ctx.stroke();
  }
  ellipse(ctx, 292, 406, 42, 13, '#9673c4');
  ellipse(ctx, 292, 402, 30, 9, '#e6d4f7');
  if (v === 0) {
    circle(ctx, 292, 392, 11, '#fdf6ec');
    circle(ctx, 288, 388, 3.4, '#ffffff');
  }

  // Starfish on the sand; it changes colour.
  star(ctx, 196, 420, 26, 12, 5, v === 0 ? '#f28c28' : '#d94f70', -Math.PI / 2 + 0.3);
  for (const [x, y] of [[196, 420], [186, 428], [207, 428], [196, 408]]) {
    circle(ctx, x, y, 2.6, 'rgba(255,240,220,0.85)');
  }
  // Scattered shells.
  for (const [x, y, colour] of [[140, 438, '#ffb3c8'], [336, 440, '#ffd9a0'], [516, 440, '#ffb3c8']]) {
    ctx.beginPath();
    ctx.arc(x, y, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
  }

  // Treasure chest; its big gem turns emerald.
  roundRect(ctx, 428, 376, 86, 44, 7, '#7c4a24');
  ctx.beginPath();
  ctx.arc(471, 378, 43, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = '#8a5a2b';
  ctx.fill();
  rect(ctx, 428, 374, 86, 8, '#5d3a1e');
  rect(ctx, 462, 340, 18, 80, '#c9a227');
  roundRect(ctx, 458, 382, 26, 30, 5, '#e3bc45');
  circle(ctx, 471, 394, 5, '#5d3a1e');
  const gem = v === 0 ? '#e4572e' : '#2ecc71';
  poly(ctx, [[471, 344], [486, 360], [471, 378], [456, 360]], gem);
  poly(ctx, [[471, 344], [486, 360], [456, 360]], 'rgba(255,255,255,0.35)');
  circle(ctx, 444, 366, 7, '#ffd166');
  circle(ctx, 500, 368, 6, '#ffd166');
  circle(ctx, 438, 424, 8, '#ffd166');
  circle(ctx, 506, 426, 7, '#e3bc45');
}

// ---------- dispatcher ----------

const PAINTERS = { market: paintMarket, cabin: paintCabin, reef: paintReef };

export function drawScene(ctx, sceneId, variant) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_W, PANEL_H);
  ctx.clip();
  PAINTERS[sceneId](ctx, variant);
  ctx.restore();
}
