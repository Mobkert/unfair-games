(() => {
  const openButton = document.querySelector("#open-golf");
  const rootEl = document.querySelector("#golf");
  const canvas = document.querySelector("#golf-canvas");
  const ui = document.querySelector("#golf-root");
  if (!openButton || !rootEl || !canvas || !ui) return;

  const ctx = canvas.getContext("2d");
  const R = 12;
  const CUP = 16;
  const SINK_SPEED = 150;
  const STOP = 14;
  const LINE = 118;
  const MAX_PULL = 168;
  const MIN_SPEED = 120;
  const MAX_SPEED = 700;
  const PASSIVES = [
    ["bouncy", "Bouncy ball", "Kicks harder off every wall."],
    ["ghost", "Ghost ball", "Goes through the other ball."],
    ["icy", "Icy ball", "Keeps rolling. Sand still grabs it."],
  ];

  const polyWalls = (points) => points.map((point, index) => {
    const next = points[(index + 1) % points.length];
    return { x1: point[0], y1: point[1], x2: next[0], y2: next[1] };
  });

  const curvePoints = (curve, steps) => {
    const points = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const u = 1 - t;
      const at = (k) => u * u * u * curve[0][k]
        + 3 * u * u * t * curve[1][k]
        + 3 * u * t * t * curve[2][k]
        + t * t * t * curve[3][k];
      points.push([at(0), at(1)]);
    }
    return points;
  };

  const MAPS = [
    {
      name: "Snap",
      blurb: "A bent fairway. The boost on the curve points at the cup.",
      grass: [[140, 1040], [140, 480], [240, 300], [460, 180], [760, 160], [1040, 280], [1100, 480], [960, 620], [360, 660], [360, 1040]],
      hole: { x: 860, y: 430 },
      tees: [[200, 960], [280, 960]],
      sand: [],
      boosts: [{ x: 520, y: 360, hx: 56, hy: 26, a: Math.atan2(70, 340) }],
      zip: null,
    },
    {
      name: "Bunker",
      blurb: "Short. The sand sits in the middle, with grass along both edges.",
      grass: [[50, 40], [330, 40], [330, 620], [50, 620]],
      hole: { x: 190, y: 110 },
      tees: [[150, 550], [230, 550]],
      sand: [{ kind: "ellipse", x: 190, y: 320, rx: 78, ry: 96 }],
      boosts: [],
      zip: null,
    },
    {
      name: "Cable",
      blurb: "The island sits off to the side. The zipline curves onto it.",
      grass: [
        [[50, 480], [520, 480], [520, 980], [50, 980]],
        [[1080, 160], [1320, 40], [1620, 80], [1680, 300], [1500, 480], [1160, 440], [1060, 280]],
      ],
      hole: { x: 1407, y: 376 },
      tees: [[180, 900], [320, 900]],
      sand: [],
      boosts: [],
      zip: { reach: 44, curve: [[250, 660], [500, 250], [950, 140], [1260, 300]] },
    },
    {
      name: "Relay",
      blurb: "Two boosts around a corner. Little walls sit in the lane. The sand is what you get if you miss.",
      grass: [[60, 800], [780, 800], [780, 150], [580, 150], [580, 630], [60, 630]],
      obstacles: [
        { x1: 500, y1: 640, x2: 500, y2: 700 },
        { x1: 600, y1: 760, x2: 600, y2: 795 },
        { x1: 590, y1: 400, x2: 655, y2: 400 },
      ],
      hole: { x: 680, y: 220 },
      tees: [[140, 690], [140, 750]],
      sand: [{ kind: "rect", x: 240, y: 670, w: 220, h: 90 }],
      boosts: [
        { x: 690, y: 720, hx: 50, hy: 26, a: -Math.PI / 2 },
        { x: 680, y: 540, hx: 46, hy: 24, a: -Math.PI / 2 },
      ],
      zip: null,
    },
    {
      name: "Dunes",
      blurb: "A long lane. The edges are sand. The boost runs down the middle.",
      grass: [[40, 200], [1760, 200], [1760, 460], [40, 460]],
      hole: { x: 1660, y: 330 },
      tees: [[130, 300], [130, 360]],
      sand: [
        { kind: "rect", x: 220, y: 200, w: 1320, h: 78 },
        { kind: "rect", x: 220, y: 382, w: 1320, h: 78 },
      ],
      boosts: [{ x: 860, y: 330, hx: 58, hy: 28, a: 0 }],
      zip: null,
    },
    {
      name: "Cut",
      blurb: "The first zipline drops you on an island. Little walls sit in the way. The bridge has no rails. Fall off and you restart at that cable. The next zipline runs to the cup.",
      fall: true,
      grass: [
        [[60, 740], [420, 740], [420, 1040], [60, 1040]],
        [[700, 340], [1620, 340], [1620, 640], [700, 640]],
        [[1560, 446], [2320, 446], [2320, 514], [1560, 514]],
        [[2220, 360], [2520, 360], [2520, 640], [2220, 640]],
        [[3000, 240], [3480, 240], [3480, 680], [3000, 680]],
      ],
      manualWalls: [
        { x1: 60, y1: 740, x2: 420, y2: 740 },
        { x1: 420, y1: 740, x2: 420, y2: 1040 },
        { x1: 420, y1: 1040, x2: 60, y2: 1040 },
        { x1: 60, y1: 1040, x2: 60, y2: 740 },
        { x1: 700, y1: 340, x2: 1620, y2: 340 },
        { x1: 1620, y1: 340, x2: 1620, y2: 446 },
        { x1: 1620, y1: 514, x2: 1620, y2: 640 },
        { x1: 1620, y1: 640, x2: 700, y2: 640 },
        { x1: 700, y1: 640, x2: 700, y2: 340 },
        { x1: 2220, y1: 360, x2: 2520, y2: 360 },
        { x1: 2520, y1: 360, x2: 2520, y2: 640 },
        { x1: 2520, y1: 640, x2: 2220, y2: 640 },
        { x1: 2220, y1: 640, x2: 2220, y2: 514 },
        { x1: 2220, y1: 446, x2: 2220, y2: 360 },
        { x1: 3000, y1: 240, x2: 3480, y2: 240 },
        { x1: 3480, y1: 240, x2: 3480, y2: 680 },
        { x1: 3480, y1: 680, x2: 3000, y2: 680 },
        { x1: 3000, y1: 680, x2: 3000, y2: 240 },
      ],
      obstacles: [
        { x1: 1080, y1: 350, x2: 1080, y2: 500 },
        { x1: 1280, y1: 560, x2: 1280, y2: 630 },
        { x1: 3180, y1: 520, x2: 3180, y2: 620 },
      ],
      hole: { x: 3260, y: 496 },
      tees: [[160, 960], [300, 960]],
      sand: [],
      boosts: [],
      bridge: { x: 1560, y: 446, w: 760, h: 68 },
      zips: [
        { reach: 44, curve: [[240, 820], [420, 360], [700, 470], [900, 480]] },
        { reach: 42, curve: [[2400, 480], [2580, 240], [2900, 300], [3120, 420]] },
      ],
    },
  ].map((map) => {
    const grass = Array.isArray(map.grass[0][0]) ? map.grass : [map.grass];
    const prepZip = (zip) => (zip && zip.curve ? { ...zip, points: curvePoints(zip.curve, 32) } : zip);
    const zips = (map.zips || (map.zip ? [map.zip] : [])).map(prepZip).filter(Boolean);
    const end = zips[0] && zips[0].points[zips[0].points.length - 1];
    const rails = map.manualWalls || grass.flatMap(polyWalls);
    const obstacles = map.obstacles || [];
    return {
      ...map,
      grass,
      rails,
      obstacles,
      walls: rails.concat(obstacles),
      zip: zips[0] || null,
      zips,
      respawn: end ? { x: end[0], y: end[1] } : null,
    };
  });

  const roadSpots = [
    [250, 78],
    [360, 230],
    [150, 382],
    [360, 534],
    [150, 686],
    [250, 848],
  ];
  const roadW = 520;
  const roadH = 940;
  const roadTags = ["Boost on the bend", "Sand in the middle", "Zipline only", "Two boosts", "Long lane", "Skinny bridge"];
  const roadD = roadSpots.reduce((path, spot, index) => {
    if (index === 0) return `M ${spot[0]} ${spot[1]}`;
    const prev = roadSpots[index - 1];
    const mid = (prev[1] + spot[1]) / 2;
    return `${path} C ${prev[0]} ${mid}, ${spot[0]} ${mid}, ${spot[0]} ${spot[1]}`;
  }, "");

  let phase = "menu";
  let mapIndex = 0;
  let startIndex = 0;
  let turn = 0;
  let totals = [0, 0];
  let balls = [];
  let dragging = false;
  let pullX = 0;
  let pullY = 0;
  let downX = 0;
  let downY = 0;
  let pointerId = null;
  let aimX = 1;
  let aimY = 0;
  let haveAim = false;
  let swing = null;
  const splashes = [];
  let uiKey = "";
  let running = false;
  let last = 0;
  let audioCtx = null;
  const cam = { x: 400, y: 400, z: 1, tx: 400, ty: 400, tz: 1 };
  const view = { w: 1, h: 1, dpr: 1 };

  const mapNow = () => MAPS[mapIndex];

  const audio = () => {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  };

  const tone = (freq, dur, type, peak) => {
    try {
      const ctxA = audio();
      const osc = ctxA.createOscillator();
      const gain = ctxA.createGain();
      const t = ctxA.currentTime;
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(peak || 0.05, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(ctxA.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (error) {
      /* This browser blocked the sound. */
    }
  };

  const fit = () => {
    view.w = window.innerWidth;
    view.h = window.innerHeight;
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(view.w * view.dpr));
    canvas.height = Math.max(1, Math.floor(view.h * view.dpr));
  };

  const toScreen = (x, y) => ({
    x: (x - cam.x) * cam.z + view.w / 2,
    y: (y - cam.y) * cam.z + view.h / 2,
  });

  const insidePoly = (poly, x, y) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
      const xi = poly[i][0];
      const yi = poly[i][1];
      const xj = poly[j][0];
      const yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

  const inGrass = (x, y) => mapNow().grass.some((poly) => insidePoly(poly, x, y));

  const inSand = (x, y) => mapNow().sand.some((patch) => {
    if (patch.kind === "rect") {
      return x >= patch.x && y >= patch.y && x <= patch.x + patch.w && y <= patch.y + patch.h;
    }
    const nx = (x - patch.x) / patch.rx;
    const ny = (y - patch.y) / patch.ry;
    return nx * nx + ny * ny <= 1;
  });

  const inBoost = (x, y, pad) => {
    const dx = x - pad.x;
    const dy = y - pad.y;
    const c = Math.cos(-pad.a);
    const s = Math.sin(-pad.a);
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    return Math.abs(lx) <= pad.hx && Math.abs(ly) <= pad.hy;
  };

  const pushWall = (ball, wall, rest) => {
    const abx = wall.x2 - wall.x1;
    const aby = wall.y2 - wall.y1;
    const len2 = abx * abx + aby * aby || 1;
    let t = ((ball.x - wall.x1) * abx + (ball.y - wall.y1) * aby) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = wall.x1 + abx * t;
    const cy = wall.y1 + aby * t;
    let dx = ball.x - cx;
    let dy = ball.y - cy;
    const dist = Math.hypot(dx, dy) || 0.0001;
    if (dist >= R) return false;
    const nx = dx / dist;
    const ny = dy / dist;
    ball.x += nx * (R - dist);
    ball.y += ny * (R - dist);
    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      ball.vx -= (1 + rest) * vn * nx;
      ball.vy -= (1 + rest) * vn * ny;
      return true;
    }
    return false;
  };

  const bounceBalls = () => {
    const a = balls[0];
    const b = balls[1];
    if (!a || !b || a.done || b.done || a.zip || b.zip || a.falling || b.falling) return;
    if (a.passive === "ghost" || b.passive === "ghost") return;
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    let dist = Math.hypot(dx, dy) || 0.0001;
    if (dist >= R * 2) return;
    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = R * 2 - dist;
    a.x -= nx * overlap * 0.5;
    a.y -= ny * overlap * 0.5;
    b.x += nx * overlap * 0.5;
    b.y += ny * overlap * 0.5;
    const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rel > 0) return;
    const impulse = rel * 0.92;
    a.vx += impulse * nx;
    a.vy += impulse * ny;
    b.vx -= impulse * nx;
    b.vy -= impulse * ny;
    tone(180, 0.05, "triangle", 0.03);
  };

  const rideZip = (ball, dt) => {
    const zip = ball.zip;
    const points = zip.points;
    zip.dist += 340 * dt;
    let left = zip.dist;
    for (let i = 0; i < points.length - 1; i += 1) {
      const ax = points[i][0];
      const ay = points[i][1];
      const bx = points[i + 1][0];
      const by = points[i + 1][1];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      if (left <= len) {
        const t = left / len;
        ball.x = ax + (bx - ax) * t;
        ball.y = ay + (by - ay) * t;
        ball.vx = 0;
        ball.vy = 0;
        return;
      }
      left -= len;
    }
    const ax = points[points.length - 2][0];
    const ay = points[points.length - 2][1];
    const bx = points[points.length - 1][0];
    const by = points[points.length - 1][1];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    ball.x = bx;
    ball.y = by;
    ball.vx = ((bx - ax) / len) * 220;
    ball.vy = ((by - ay) / len) * 220;
    ball.zip = null;
    tone(520, 0.08, "sine", 0.04);
  };

  const tryZip = (ball) => {
    const zips = mapNow().zips || [];
    if (!zips.length || ball.zip || ball.done) return;
    const zip = zips.find((item) => {
      const start = item.points[0];
      return Math.hypot(ball.x - start[0], ball.y - start[1]) <= item.reach;
    });
    if (!zip || Math.hypot(ball.vx, ball.vy) < 30) return;
    ball.zip = { points: zip.points, dist: 0 };
    ball.vx = 0;
    ball.vy = 0;
    ball.pad = null;
    tone(360, 0.18, "sine", 0.05);
  };

  const tryFall = (ball) => {
    const map = mapNow();
    if (!map.fall || ball.done || ball.sinking || ball.zip || ball.falling || !map.respawn) return false;
    if (inGrass(ball.x, ball.y)) return false;
    const speed = Math.hypot(ball.vx, ball.vy) || 1;
    const scale = Math.min(1, 240 / speed);
    ball.falling = { t: 0, x: ball.x, y: ball.y, vx: ball.vx * scale, vy: ball.vy * scale };
    ball.vx = 0;
    ball.vy = 0;
    ball.pad = null;
    splashes.push({ x: ball.x, y: ball.y, t: 0 });
    tone(70, 0.16, "sawtooth", 0.045);
    return true;
  };

  const tryBoost = (ball) => {
    if (ball.zip || ball.done) return;
    const pads = mapNow().boosts;
    let inside = null;
    pads.forEach((pad, index) => {
      if (inBoost(ball.x, ball.y, pad)) inside = index;
    });
    if (inside == null) {
      ball.pad = null;
      return;
    }
    if (ball.pad === inside) return;
    const pad = pads[inside];
    ball.pad = inside;
    ball.vx = Math.cos(pad.a) * 480;
    ball.vy = Math.sin(pad.a) * 480;
    tone(240, 0.12, "square", 0.04);
  };

  const trySink = (ball) => {
    if (ball.done || ball.sinking || ball.zip) return;
    const hole = mapNow().hole;
    const dist = Math.hypot(ball.x - hole.x, ball.y - hole.y);
    const speed = Math.hypot(ball.vx, ball.vy);
    if (dist < CUP * 0.72 && speed < SINK_SPEED) {
      ball.sinking = true;
      ball.vx = 0;
      ball.vy = 0;
      ball.sink = 0;
      tone(620, 0.08, "sine", 0.05);
      tone(880, 0.16, "triangle", 0.04);
    }
  };

  const frictionOf = (ball) => {
    const icy = ball.passive === "icy";
    if (inSand(ball.x, ball.y)) return icy ? 2.5 : 4.8;
    return icy ? 0.4 : 1.22;
  };

  const stepBall = (ball, dt) => {
    if (ball.done) return;
    if (ball.sinking) {
      ball.sink += dt;
      if (ball.sink > 0.38) {
        ball.done = true;
        ball.sunk = true;
        ball.score = Math.max(ball.strokes, 1);
      }
      return;
    }
    if (ball.pop > 0) ball.pop = Math.max(0, ball.pop - dt);
    if (ball.falling) {
      ball.falling.t += dt;
      const drift = Math.min(ball.falling.t, 0.16);
      ball.x = ball.falling.x + ball.falling.vx * drift;
      ball.y = ball.falling.y + ball.falling.vy * drift;
      if (ball.falling.t >= 0.52) {
        const spot = mapNow().respawn;
        ball.x = spot.x;
        ball.y = spot.y;
        ball.vx = 0;
        ball.vy = 0;
        ball.falling = null;
        ball.pop = 0.26;
        tone(520, 0.08, "sine", 0.04);
      }
      return;
    }
    if (ball.zip) {
      rideZip(ball, dt);
      return;
    }
    const rest = ball.passive === "bouncy" ? 0.9 : 0.46;
    let left = dt;
    let guard = 0;
    while (left > 0 && guard < 10) {
      guard += 1;
      const speed = Math.hypot(ball.vx, ball.vy);
      const slice = speed < 1 ? left : Math.min(left, (R * 0.55) / speed);
      ball.x += ball.vx * slice;
      ball.y += ball.vy * slice;
      mapNow().walls.forEach((wall) => {
        if (pushWall(ball, wall, rest)) ball.tapped = true;
      });
      left -= slice;
    }
    if (ball.tapped) {
      tone(140, 0.04, "square", 0.025);
      ball.tapped = false;
    }
    const drag = Math.exp(-frictionOf(ball) * dt);
    ball.vx *= drag;
    ball.vy *= drag;
    const cap = Math.hypot(ball.vx, ball.vy);
    if (cap > 900) {
      ball.vx *= 900 / cap;
      ball.vy *= 900 / cap;
    }
    tryBoost(ball);
    tryZip(ball);
    if (tryFall(ball)) return;
    trySink(ball);
    if (!ball.sinking && !ball.zip && Math.hypot(ball.vx, ball.vy) < STOP) {
      ball.vx = 0;
      ball.vy = 0;
      if (ball.strokes >= 8) {
        ball.done = true;
        ball.picked = true;
        ball.score = 8;
        tone(90, 0.16, "sawtooth", 0.04);
      }
    }
  };

  const moving = () => balls.some((ball) => !ball.done && (ball.sinking || ball.zip || ball.falling || ball.pop > 0 || Math.hypot(ball.vx, ball.vy) > 0));

  const frameCamera = (dt) => {
    const ball = balls[turn];
    const hole = mapNow().hole;
    if (ball && (phase === "roll" || phase === "aim")) {
      if (phase === "roll") {
        cam.tx = ball.x;
        cam.ty = ball.y;
        cam.tz = 1.02;
      } else {
        const dx = hole.x - ball.x;
        const dy = hole.y - ball.y;
        const dist = Math.hypot(dx, dy) || 1;
        const fitZoom = Math.min(view.w, view.h) / (dist + 340);
        if (fitZoom >= 0.55) {
          cam.tx = (ball.x + hole.x) / 2;
          cam.ty = (ball.y + hole.y) / 2;
          cam.tz = Math.min(1.2, fitZoom);
        } else {
          cam.tx = ball.x + (dx / dist) * 240;
          cam.ty = ball.y + (dy / dist) * 240;
          cam.tz = 0.62;
        }
      }
    }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const k = calm ? 1 : 1 - Math.exp(-dt * 5.5);
    cam.x += (cam.tx - cam.x) * k;
    cam.y += (cam.ty - cam.y) * k;
    cam.z += (cam.tz - cam.z) * k;
  };

  const endTurn = () => {
    if (balls.every((ball) => ball.done)) {
      totals[0] += balls[0].score;
      totals[1] += balls[1].score;
      phase = mapIndex >= MAPS.length - 1 ? "end" : "between";
      haveAim = false;
      paint();
      return;
    }
    let next = 1 - turn;
    if (balls[next].done) next = turn;
    turn = next;
    phase = "aim";
    haveAim = false;
    pullX = 0;
    pullY = 0;
    paint();
  };

  const spawnBalls = () => {
    const map = mapNow();
    balls = [0, 1].map((index) => ({
      id: index,
      x: map.tees[index][0],
      y: map.tees[index][1],
      vx: 0,
      vy: 0,
      passive: balls[index] ? balls[index].passive : "bouncy",
      strokes: 0,
      score: 0,
      done: false,
      sunk: false,
      picked: false,
      sinking: false,
      sink: 0,
      zip: null,
      pad: null,
      tapped: false,
      falling: null,
      pop: 0,
    }));
  };

  const beginMap = () => {
    const keep = balls.map((ball) => ball && ball.passive);
    balls = [{ passive: keep[0] || "bouncy" }, { passive: keep[1] || "ghost" }];
    spawnBalls();
    if (totals[0] > totals[1]) turn = 0;
    else if (totals[1] > totals[0]) turn = 1;
    else turn = 0;
    phase = "preview";
    haveAim = false;
    splashes.length = 0;
    const bounds = mapNow().grass.flat().reduce((box, point) => ({
      minX: Math.min(box.minX, point[0]),
      maxX: Math.max(box.maxX, point[0]),
      minY: Math.min(box.minY, point[1]),
      maxY: Math.max(box.maxY, point[1]),
    }), { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9 });
    cam.x = (bounds.minX + bounds.maxX) / 2;
    cam.y = (bounds.minY + bounds.maxY) / 2;
    cam.tx = cam.x;
    cam.ty = cam.y;
    const span = Math.max(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) + 120;
    cam.z = Math.max(0.32, Math.min(1.05, Math.min(view.w, view.h) / span));
    cam.tz = cam.z;
    paint();
  };

  const shoot = () => {
    const ball = balls[turn];
    if (!ball || ball.done || phase !== "aim") return;
    const len = Math.hypot(pullX, pullY);
    dragging = false;
    if (len < 16) {
      pullX = 0;
      pullY = 0;
      return;
    }
    const power = Math.max(0, Math.min(1, len / MAX_PULL));
    swing = { x: pullX, y: pullY, t: 0, ox: ball.x, oy: ball.y };
    const wx = -pullX / cam.z;
    const wy = -pullY / cam.z;
    const mag = Math.hypot(wx, wy) || 1;
    const speed = MIN_SPEED + power * (MAX_SPEED - MIN_SPEED);
    ball.vx = (wx / mag) * speed;
    ball.vy = (wy / mag) * speed;
    ball.strokes += 1;
    pullX = 0;
    pullY = 0;
    phase = "roll";
    tone(90 + power * 70, 0.07, "triangle", 0.05);
  };

  const drawGrass = () => {
    mapNow().grass.forEach((poly) => {
      ctx.beginPath();
      poly.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point[0], point[1]);
        else ctx.lineTo(point[0], point[1]);
      });
      ctx.closePath();
      ctx.fillStyle = "#2f9a4c";
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = "rgba(214, 255, 226, 0.16)";
      ctx.lineWidth = 2;
      const bounds = poly.reduce((box, point) => ({
        minX: Math.min(box.minX, point[0]),
        maxX: Math.max(box.maxX, point[0]),
        minY: Math.min(box.minY, point[1]),
        maxY: Math.max(box.maxY, point[1]),
      }), { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9 });
      for (let y = bounds.minY; y < bounds.maxY; y += 22) {
        ctx.beginPath();
        ctx.moveTo(bounds.minX, y);
        ctx.lineTo(bounds.maxX, y);
        ctx.stroke();
      }
      ctx.restore();
    });
    const bridge = mapNow().bridge;
    if (bridge) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(bridge.x, bridge.y, bridge.w, bridge.h);
      ctx.clip();
      ctx.strokeStyle = "rgba(90, 58, 24, 0.45)";
      ctx.lineWidth = 2;
      for (let x = bridge.x + 10; x < bridge.x + bridge.w; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, bridge.y);
        ctx.lineTo(x, bridge.y + bridge.h);
        ctx.stroke();
      }
      ctx.restore();
    }
    mapNow().sand.forEach((patch) => {
      ctx.fillStyle = "#d7b15a";
      ctx.beginPath();
      if (patch.kind === "rect") ctx.rect(patch.x, patch.y, patch.w, patch.h);
      else ctx.ellipse(patch.x, patch.y, patch.rx, patch.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    mapNow().boosts.forEach((pad) => {
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.rotate(pad.a);
      ctx.fillStyle = "rgba(46, 231, 255, 0.85)";
      ctx.fillRect(-pad.hx, -pad.hy, pad.hx * 2, pad.hy * 2);
      ctx.fillStyle = "#062028";
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-8, -12);
      ctx.lineTo(-8, 12);
      ctx.fill();
      ctx.restore();
    });
    const paintRail = (wall, outer, inner) => {
      ctx.lineCap = "round";
      ctx.strokeStyle = outer;
      ctx.lineWidth = inner ? 10 : 16;
      ctx.beginPath();
      ctx.moveTo(wall.x1, wall.y1);
      ctx.lineTo(wall.x2, wall.y2);
      ctx.stroke();
      ctx.strokeStyle = inner || "#6d5338";
      ctx.lineWidth = inner ? 3 : 4;
      ctx.stroke();
    };
    mapNow().rails.forEach((wall) => paintRail(wall));
    mapNow().obstacles.forEach((wall) => paintRail(wall, "#3a2a1c", "#e7c98a"));
    (mapNow().zips || []).forEach((zip) => {
      const traceZip = () => {
        ctx.beginPath();
        if (zip.curve) {
          const [a, b, c, d] = zip.curve;
          ctx.moveTo(a[0], a[1]);
          ctx.bezierCurveTo(b[0], b[1], c[0], c[1], d[0], d[1]);
        } else {
          zip.points.forEach((point, index) => {
            if (index === 0) ctx.moveTo(point[0], point[1]);
            else ctx.lineTo(point[0], point[1]);
          });
        }
      };
      ctx.lineCap = "round";
      ctx.strokeStyle = "#8b98a6";
      ctx.lineWidth = 8;
      traceZip();
      ctx.stroke();
      ctx.strokeStyle = "#f4fbff";
      ctx.lineWidth = 3;
      traceZip();
      ctx.stroke();
      zip.points.forEach((point, index) => {
        if (index !== 0 && index % 8 !== 0 && index !== zip.points.length - 1) return;
        if (index === 0) return;
        ctx.fillStyle = "#24180f";
        ctx.beginPath();
        ctx.arc(point[0], point[1], 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#d7c4a3";
        ctx.beginPath();
        ctx.arc(point[0], point[1], 3, 0, Math.PI * 2);
        ctx.fill();
      });
      const start = zip.points[0];
      ctx.strokeStyle = "#ffb020";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(start[0], start[1], zip.reach, 0, Math.PI * 2);
      ctx.stroke();
    });
    splashes.forEach((splash) => {
      const k = Math.min(1, splash.t / 0.55);
      ctx.strokeStyle = `rgba(244, 251, 255, ${0.85 * (1 - k)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(splash.x, splash.y, 6 + k * 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 176, 32, ${0.7 * (1 - k)})`;
      ctx.beginPath();
      ctx.arc(splash.x, splash.y, 3 + k * 14, 0, Math.PI * 2);
      ctx.stroke();
    });
    const hole = mapNow().hole;
    ctx.fillStyle = "#07110c";
    ctx.beginPath();
    ctx.arc(hole.x, hole.y, CUP, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d8ffe4";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "#f4fbff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hole.x, hole.y);
    ctx.lineTo(hole.x, hole.y - 34);
    ctx.stroke();
    ctx.fillStyle = "#ff2ea6";
    ctx.beginPath();
    ctx.moveTo(hole.x, hole.y - 34);
    ctx.lineTo(hole.x + 16, hole.y - 28);
    ctx.lineTo(hole.x, hole.y - 22);
    ctx.fill();
  };

  const drawBall = (ball) => {
    if (ball.picked || ball.sunk) return;
    const colors = ["#2ee7ff", "#ff2ea6"];
    const color = colors[ball.id];
    ctx.save();
    ctx.translate(ball.x, ball.y);
    if (ball.falling) {
      const k = Math.min(1, ball.falling.t / 0.52);
      ctx.rotate(k * 3);
      ctx.scale(1 - k * 0.82, 1 - k * 0.55);
      ctx.globalAlpha = 1 - k * 0.75;
    } else if (ball.pop > 0) {
      const k = 1 - ball.pop / 0.26;
      ctx.scale(0.35 + k * 0.65, 0.35 + k * 0.65);
    }
    if (ball.sinking) ctx.scale(1 - ball.sink * 2, 1 - ball.sink * 2);
    ctx.globalAlpha *= ball.passive === "ghost" ? 0.62 : 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.arc(-3, -4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (ball.passive === "bouncy") {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, R - 1, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ball.passive === "icy") {
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.55, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawClub = (ball, backX, backY, reach) => {
    const mag = Math.hypot(backX, backY) || 1;
    const ux = backX / mag;
    const uy = backY / mag;
    ctx.strokeStyle = "#d7c4a3";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ball.x + ux * (R + 6), ball.y + uy * (R + 6));
    ctx.lineTo(ball.x + ux * (R + reach), ball.y + uy * (R + reach));
    ctx.stroke();
    ctx.strokeStyle = "#f4fbff";
    ctx.lineWidth = 6;
    ctx.beginPath();
    const hx = ball.x + ux * (R + 4);
    const hy = ball.y + uy * (R + 4);
    ctx.moveTo(hx - uy * 10, hy + ux * 10);
    ctx.lineTo(hx + uy * 10, hy - ux * 10);
    ctx.stroke();
  };

  const drawAim = () => {
    const ball = balls[turn];
    if (!ball || ball.done) return;
    if (swing && phase === "roll") {
      const ang = Math.atan2(swing.y, swing.x) + Math.min(1, swing.t) * Math.PI;
      drawClub({ x: swing.ox, y: swing.oy }, Math.cos(ang), Math.sin(ang), 34);
      return;
    }
    if (phase !== "aim" || (!dragging && !haveAim)) return;
    let dx = aimX;
    let dy = aimY;
    if (dragging) {
      dx = -pullX;
      dy = -pullY;
    }
    const mag = Math.hypot(dx, dy);
    if (mag < 8) return;
    const ux = dx / mag;
    const uy = dy / mag;
    const x2 = ball.x + ux * LINE;
    const y2 = ball.y + uy * LINE;
    ctx.strokeStyle = "rgba(244, 251, 255, 0.9)";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    const reach = 28 + (dragging ? Math.min(1, Math.hypot(pullX, pullY) / MAX_PULL) : 0) * 26;
    drawClub(ball, -ux, -uy, reach);
  };

  const drawMeter = () => {
    if (phase !== "aim" || !dragging) return;
    const ball = balls[turn];
    if (!ball) return;
    const spot = toScreen(ball.x, ball.y);
    const power = Math.max(0, Math.min(1, Math.hypot(pullX, pullY) / MAX_PULL));
    const w = 64;
    const h = 8;
    const x = spot.x - w / 2;
    const y = spot.y + R * cam.z + 14;
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, "#3dff8f");
    grad.addColorStop(1, "#ff3355");
    ctx.save();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#f4fbff";
    ctx.fillRect(x + power * (w - 3), y - 3, 3, h + 6);
    ctx.restore();
  };

  const renderWorld = () => {
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.fillStyle = "#14341f";
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.save();
    ctx.translate(view.w / 2, view.h / 2);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-cam.x, -cam.y);
    drawGrass();
    drawAim();
    balls.forEach(drawBall);
    ctx.restore();
    drawMeter();
  };

  const scoreLine = (ball) => {
    if (ball.picked) return "8 picked up";
    if (ball.sunk || ball.done) return String(ball.score || ball.strokes);
    return String(ball.strokes);
  };

  const paint = () => {
    const key = `${phase}:${mapIndex}:${turn}`;
    if (key !== uiKey || phase === "menu" || phase === "pass" || phase === "path" || phase === "preview" || phase === "between" || phase === "end") {
      uiKey = key;
      if (phase === "menu") {
        ui.innerHTML = `
          <section class="golf-panel">
            <button type="button" class="golf-back" data-act="close">Back</button>
            <p class="golf-kicker">Minigolf</p>
            <h2>Least strokes</h2>
            <p>Two balls. Pull back to swing. The cup spits out a shot that is still fast. Eight is the most a hole can cost.</p>
            <button type="button" class="golf-go" data-act="two">Two players</button>
          </section>`;
      } else if (phase === "pass") {
        const who = turn;
        ui.innerHTML = `
          <section class="golf-panel">
            <button type="button" class="golf-back" data-act="close">Back</button>
            <p class="golf-kicker">Player ${who + 1}</p>
            <h2>Pick a ball</h2>
            <div class="golf-choices">
              ${PASSIVES.map(([id, name, copy]) => `<button type="button" class="golf-pick" data-act="passive" data-id="${id}"><strong>${name}</strong><span>${copy}</span></button>`).join("")}
            </div>
          </section>`;
      } else if (phase === "path") {
        const named = (id) => (PASSIVES.find((item) => item[0] === id) || ["", "Ball"])[1];
        ui.innerHTML = `
          <div class="golf-road-wrap">
            <div class="golf-road-head">
              <button type="button" class="golf-back" data-act="close">Back</button>
              <p class="golf-kicker">The course</p>
              <h2>Pick a start</h2>
              <p>Player 1 · ${named(balls[0].passive)}. Player 2 · ${named(balls[1].passive)}. You play from that hole through the last one.</p>
            </div>
            <div class="golf-track">
              <svg class="golf-path" viewBox="0 0 ${roadW} ${roadH}" aria-hidden="true">
                <path d="${roadD}" fill="none" stroke="#0c2416" stroke-width="48" stroke-linecap="round"></path>
                <path d="${roadD}" fill="none" stroke="#237a3c" stroke-width="32" stroke-linecap="round"></path>
                <path d="${roadD}" fill="none" stroke="rgba(214,255,226,0.45)" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 20"></path>
              </svg>
              ${roadSpots.map((spot, index) => `
                <button type="button" class="golf-stop${spot[0] > roadW / 2 || index === 0 ? " is-flip" : ""}${index === roadSpots.length - 1 ? " is-last" : ""}" style="left:${(spot[0] / roadW) * 100}%;top:${(spot[1] / roadH) * 100}%" data-act="start" data-map="${index}">
                  <span class="golf-node" style="animation-delay:${index * -0.45}s">${index + 1}</span>
                  <span class="golf-node-copy"><strong>${MAPS[index].name}</strong><em>${roadTags[index]}</em></span>
                </button>`).join("")}
            </div>
          </div>`;
      } else if (phase === "preview") {
        const map = mapNow();
        const starter = balls[turn] ? turn : 0;
        ui.innerHTML = `
          <section class="golf-panel">
            <button type="button" class="golf-back" data-act="close">Back</button>
            <p class="golf-kicker">Map ${mapIndex + 1} of ${MAPS.length}</p>
            <h2>${map.name}</h2>
            <p>${map.blurb}</p>
            <p>Player ${starter + 1} is teeing off. Totals ${totals[0]} – ${totals[1]}.</p>
            <button type="button" class="golf-go" data-act="tee">Tee off</button>
          </section>`;
      } else if (phase === "between") {
        ui.innerHTML = `
          <section class="golf-panel">
            <p class="golf-kicker">${MAPS[mapIndex].name}</p>
            <h2>Hole done</h2>
            <p>Player 1 · ${scoreLine(balls[0])}. Player 2 · ${scoreLine(balls[1])}.</p>
            <p>Totals ${totals[0]} – ${totals[1]}. Fewer points wins.</p>
            <button type="button" class="golf-go" data-act="next">Continue to ${MAPS[mapIndex + 1].name}</button>
          </section>`;
      } else if (phase === "end") {
        const lead = totals[0] === totals[1] ? "Shared round" : (totals[0] < totals[1] ? "Player 1 wins" : "Player 2 wins");
        const holes = mapIndex - startIndex + 1;
        ui.innerHTML = `
          <section class="golf-panel">
            <p class="golf-kicker">${holes} ${holes === 1 ? "hole" : "holes"}</p>
            <h2>${lead}</h2>
            <p>${totals[0]} – ${totals[1]}. Least strokes takes the round.</p>
            <div class="golf-row">
              <button type="button" class="golf-go" data-act="two">Rematch</button>
              <button type="button" class="golf-go golf-ghost" data-act="menu">Menu</button>
            </div>
          </section>`;
      } else {
        ui.innerHTML = `
          <div class="golf-hud">
            <button type="button" class="golf-back" data-act="menu">Back</button>
            <p class="golf-live"><span data-map></span> · <span data-turn></span></p>
            <p class="golf-score"><i class="is-a"></i>P1 <b data-a></b> <i class="is-b"></i>P2 <b data-b></b> · <span data-tot></span></p>
          </div>`;
      }
    }
    if (phase === "aim" || phase === "roll") {
      const map = mapNow();
      const live = ui.querySelector("[data-map]");
      if (live) {
        live.textContent = `${map.name} ${mapIndex + 1}/${MAPS.length}`;
        ui.querySelector("[data-turn]").textContent = balls[turn].done
          ? "Waiting"
          : `Player ${turn + 1} · ${balls[turn].passive} · shot ${balls[turn].strokes + (phase === "aim" ? 1 : 0)}`;
        ui.querySelector("[data-a]").textContent = scoreLine(balls[0]);
        ui.querySelector("[data-b]").textContent = scoreLine(balls[1]);
        ui.querySelector("[data-tot]").textContent = `${totals[0]}–${totals[1]}`;
      }
    }
    if (phase !== "menu" && phase !== "pass" && phase !== "path") renderWorld();
  };

  const loop = (now) => {
    if (!running) return;
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
    last = now;
    if (swing) {
      swing.t += dt / 0.16;
      if (swing.t >= 1) swing = null;
    }
    if (phase === "roll" || phase === "aim") {
      if (phase === "roll") {
        for (let i = splashes.length - 1; i >= 0; i -= 1) {
          splashes[i].t += dt;
          if (splashes[i].t > 0.6) splashes.splice(i, 1);
        }
        balls.forEach((ball) => stepBall(ball, dt));
        bounceBalls();
        if (!moving()) endTurn();
      }
      frameCamera(dt);
      paint();
    }
    requestAnimationFrame(loop);
  };

  const open = () => {
    if (openButton.hidden) return;
    rootEl.hidden = false;
    document.body.style.overflow = "hidden";
    fit();
    phase = "menu";
    uiKey = "";
    totals = [0, 0];
    balls = [];
    running = true;
    last = performance.now();
    paint();
    requestAnimationFrame(loop);
  };

  const close = () => {
    running = false;
    rootEl.hidden = true;
    document.body.style.overflow = "";
    phase = "menu";
  };

  ui.addEventListener("click", (event) => {
    const act = event.target.closest("[data-act]");
    if (!act) return;
    if (act.dataset.act === "close") {
      close();
      return;
    }
    if (act.dataset.act === "menu") {
      phase = "menu";
      uiKey = "";
      paint();
      return;
    }
    if (act.dataset.act === "two") {
      totals = [0, 0];
      mapIndex = 0;
      balls = [
        { passive: null, strokes: 0, score: 0, done: false },
        { passive: null, strokes: 0, score: 0, done: false },
      ];
      turn = 0;
      phase = "pass";
      uiKey = "";
      paint();
      return;
    }
    if (act.dataset.act === "passive") {
      balls[turn].passive = act.dataset.id;
      if (turn === 0) {
        turn = 1;
        uiKey = "";
        paint();
        return;
      }
      phase = "path";
      uiKey = "";
      paint();
      return;
    }
    if (act.dataset.act === "start") {
      const pick = Number(act.dataset.map);
      if (!Number.isInteger(pick) || pick < 0 || pick >= MAPS.length) return;
      mapIndex = pick;
      startIndex = pick;
      beginMap();
      return;
    }
    if (act.dataset.act === "tee") {
      phase = "aim";
      uiKey = "";
      haveAim = false;
      paint();
      return;
    }
    if (act.dataset.act === "next") {
      mapIndex += 1;
      beginMap();
    }
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (phase !== "aim" || rootEl.hidden) return;
    const ball = balls[turn];
    if (!ball || ball.done || ball.strokes >= 8) return;
    try { audio(); } catch (error) { /* ignore */ }
    dragging = true;
    pointerId = event.pointerId;
    downX = event.clientX;
    downY = event.clientY;
    pullX = 0;
    pullY = 0;
    try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* The pointer is already gone. */ }
  });

  canvas.addEventListener("pointermove", (event) => {
    if (phase !== "aim") return;
    const ball = balls[turn];
    if (!ball) return;
    const screen = toScreen(ball.x, ball.y);
    aimX = event.clientX - screen.x;
    aimY = event.clientY - screen.y;
    haveAim = true;
    if (!dragging || event.pointerId !== pointerId) return;
    pullX = event.clientX - downX;
    pullY = event.clientY - downY;
    const len = Math.hypot(pullX, pullY);
    if (len > MAX_PULL) {
      pullX = (pullX / len) * MAX_PULL;
      pullY = (pullY / len) * MAX_PULL;
    }
  });

  const release = (event) => {
    if (!dragging || (event && event.pointerId !== pointerId)) return;
    shoot();
  };

  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  window.addEventListener("resize", fit);
  openButton.addEventListener("click", open);
})();
