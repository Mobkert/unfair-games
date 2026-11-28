(() => {
  "use strict";

  const COLORS = [
    { id: "red", name: "Red", hex: "#c8392e" },
    { id: "blue", name: "Blue", hex: "#2c6cb0" },
    { id: "orange", name: "Orange", hex: "#e07a2f" },
    { id: "green", name: "Green", hex: "#2f8f4e" },
    { id: "white", name: "White", hex: "#f4f1ea" },
    { id: "brown", name: "Brown", hex: "#6b4423" },
  ];

  const RESOURCES = ["wood", "brick", "wheat", "sheep", "ore"];
  const LABEL = { wood: "wood", brick: "brick", wheat: "wheat", sheep: "sheep", ore: "ore" };
  const RES = { forest: "wood", hill: "brick", field: "wheat", pasture: "sheep", mountain: "ore" };
  const TNAME = {
    forest: "forest", hill: "hills", field: "fields", pasture: "pasture",
    mountain: "mountains", gold: "gold field", desert: "desert", sea: "sea",
  };
  const DEVNAME = {
    knight: "Knight", vp: "Victory point", road: "Road building",
    plenty: "Year of plenty", mono: "Monopoly",
  };
  const COST = {
    road: { brick: 1, wood: 1 },
    ship: { wood: 1, sheep: 1 },
    house: { brick: 1, wood: 1, wheat: 1, sheep: 1 },
    city: { ore: 3, wheat: 2 },
    dev: { ore: 1, wheat: 1, sheep: 1 },
    tower: { wood: 2, wheat: 1 },
    main: { wood: 2, brick: 2, ore: 2 },
    stop: { wood: 1, brick: 1, ore: 1 },
    rail: { wood: 1, ore: 1 },
  };
  const POP_COST = { main: 8, stop: 4 };
  const PIPS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };
  const DIRS = [[1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]];
  const MAPS = [
    { id: "mainland", name: "Mainland", blurb: "One continent and no sea, so ships have nowhere to sail." },
    { id: "coasts", name: "Coasts", blurb: "Two or three continents with sea between them." },
    { id: "outlier", name: "Outlier", blurb: "A large continent and one small island." },
    { id: "isles", name: "Archipelago", blurb: "Islands of three to five hexes." },
  ];

  const mulberry32 = (seed) => {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const shuffle = (arr, rng) => {
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  };

  const id = (q, r) => (Array.isArray(q) ? `${q[0]},${q[1]}` : `${q},${r}`);
  const parseId = (key) => key.split(",").map(Number);
  const hexDist = (a, b) => {
    const dq = a[0] - b[0];
    const dr = a[1] - b[1];
    return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
  };
  const inBound = (key) => hexDist(parseId(key), [0, 0]) <= 10;

  const neighborKeys = (key) => {
    const [q, r] = parseId(key);
    return DIRS.map(([dq, dr]) => `${q + dq},${r + dr}`);
  };

  const hexesInRadius = (radius) => {
    const out = [];
    for (let q = -radius; q <= radius; q += 1) {
      for (let r = -radius; r <= radius; r += 1) {
        if (hexDist([q, r], [0, 0]) <= radius) out.push([q, r]);
      }
    }
    return out;
  };

  const vertexKey = (a, b, c) => [id(a), id(b), id(c)].sort().join(";");

  const edgeVertexKeys = (q, r, dir) => {
    const h = [q, r];
    const n = [q + DIRS[dir][0], r + DIRS[dir][1]];
    const prev = [q + DIRS[(dir + 5) % 6][0], r + DIRS[(dir + 5) % 6][1]];
    const next = [q + DIRS[(dir + 1) % 6][0], r + DIRS[(dir + 1) % 6][1]];
    return [vertexKey(h, n, prev), vertexKey(h, n, next)];
  };

  const hexVertexKeys = (q, r) => {
    const keys = [];
    for (let i = 0; i < 6; i += 1) keys.push(edgeVertexKeys(q, r, i)[0]);
    return keys;
  };

  const edgeKey = (v1, v2) => (v1 < v2 ? `${v1}|${v2}` : `${v2}|${v1}`);

  const hexToPixel = (q, r, size) => ({
    x: size * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r),
    y: size * (3 / 2) * r,
  });

  const axialRound = (q, r) => {
    let s = -q - r;
    let rq = Math.round(q);
    let rr = Math.round(r);
    let rs = Math.round(s);
    const dq = Math.abs(rq - q);
    const dr = Math.abs(rr - r);
    const ds = Math.abs(rs - s);
    if (dq > dr && dq > ds) rq = -rr - rs;
    else if (dr > ds) rr = -rq - rs;
    return [rq, rr];
  };

  const landComponents = (land) => {
    const seen = new Set();
    const comps = [];
    for (const start of land) {
      if (seen.has(start)) continue;
      const comp = [];
      const queue = [start];
      seen.add(start);
      while (queue.length) {
        const cur = queue.pop();
        comp.push(cur);
        for (const n of neighborKeys(cur)) {
          if (land.has(n) && !seen.has(n)) {
            seen.add(n);
            queue.push(n);
          }
        }
      }
      comps.push(comp);
    }
    return comps;
  };

  const growFrom = (seeds, targets, radius, blocked, rng) => {
    const comps = seeds.map((seed) => new Set([seed]));
    const all = new Set(seeds);
    let guard = 0;
    while (guard < 4000 && comps.some((comp, i) => comp.size < targets[i])) {
      guard += 1;
      let grew = false;
      for (let i = 0; i < comps.length; i += 1) {
        if (comps[i].size >= targets[i]) continue;
        const frontier = [];
        for (const key of comps[i]) {
          for (const n of neighborKeys(key)) {
            if (all.has(n) || !inBound(n)) continue;
            if (hexDist(parseId(n), [0, 0]) > radius) continue;
            if (blocked && !blocked(n, comps[i], all)) continue;
            let foreign = false;
            for (const nb of neighborKeys(n)) {
              if (all.has(nb) && !comps[i].has(nb)) foreign = true;
            }
            if (!foreign) frontier.push(n);
          }
        }
        if (!frontier.length) continue;
        const pick = frontier[Math.floor(rng() * frontier.length)];
        comps[i].add(pick);
        all.add(pick);
        grew = true;
      }
      if (!grew) break;
    }
    return { comps, all };
  };

  const growExtra = (land, seed, size, radius, rng) => {
    const comp = new Set([seed]);
    let guard = 0;
    while (comp.size < size && guard < 400) {
      guard += 1;
      const frontier = [];
      for (const key of comp) {
        for (const n of neighborKeys(key)) {
          if (comp.has(n) || land.has(n) || !inBound(n)) continue;
          if (hexDist(parseId(n), [0, 0]) > radius) continue;
          let foreign = false;
          for (const nb of neighborKeys(n)) {
            if (land.has(nb)) foreign = true;
          }
          if (!foreign) frontier.push(n);
        }
      }
      if (!frontier.length) break;
      comp.add(frontier[Math.floor(rng() * frontier.length)]);
    }
    return comp;
  };

  const pickSeed = (land, rng, minDist, radius, maxDist = Infinity) => {
    const cells = hexesInRadius(radius).map(([q, r]) => id(q, r));
    shuffle(cells, rng);
    for (const cell of cells) {
      if (land.has(cell)) continue;
      let ok = true;
      let near = land.size === 0;
      for (const key of land) {
        const dist = hexDist(parseId(cell), parseId(key));
        if (dist < minDist) {
          ok = false;
          break;
        }
        if (dist <= maxDist) near = true;
      }
      if (ok && near) return cell;
    }
    return null;
  };

  const seaPath = (compA, compB, land) => {
    const goal = new Set(compB);
    const start = new Set(compA);
    const queue = compA.slice();
    const prev = new Map();
    const seen = new Set(compA);
    while (queue.length) {
      const cur = queue.shift();
      for (const n of neighborKeys(cur)) {
        if (seen.has(n) || !inBound(n)) continue;
        if (land.has(n) && !goal.has(n)) continue;
        seen.add(n);
        prev.set(n, cur);
        if (goal.has(n)) {
          const path = [];
          let p = prev.get(n);
          while (p && !start.has(p)) {
            path.push(p);
            p = prev.get(p);
          }
          return path;
        }
        queue.push(n);
      }
    }
    return [];
  };

  const componentsViaSea = (land, sea) => {
    const seen = new Set();
    const comps = [];
    for (const start of land) {
      if (seen.has(start)) continue;
      const comp = [];
      const queue = [start];
      seen.add(start);
      while (queue.length) {
        const cur = queue.shift();
        if (land.has(cur)) comp.push(cur);
        for (const n of neighborKeys(cur)) {
          if (seen.has(n) || !inBound(n)) continue;
          if (land.has(n) || sea.has(n)) {
            seen.add(n);
            queue.push(n);
          }
        }
      }
      comps.push(comp);
    }
    return comps;
  };

  const addSeas = (land) => {
    const sea = new Set();
    for (const key of land) {
      for (const n of neighborKeys(key)) {
        if (!land.has(n) && inBound(n)) sea.add(n);
      }
    }
    let guard = 0;
    let groups = componentsViaSea(land, sea);
    while (groups.length > 1 && guard < 12) {
      guard += 1;
      const path = seaPath(groups[0], groups[1], land);
      for (const cell of path) sea.add(cell);
      groups = componentsViaSea(land, sea);
    }
    return sea;
  };

  const largestRemainder = (spec, count, rng) => {
    const weight = spec.reduce((sum, item) => sum + item[1], 0);
    const parts = spec.map(([name, w]) => {
      const exact = (count * w) / weight;
      return { name, c: Math.floor(exact), frac: exact - Math.floor(exact) };
    });
    let rem = count - parts.reduce((sum, item) => sum + item.c, 0);
    const order = parts.slice().sort((a, b) => b.frac - a.frac || rng() - 0.5);
    let i = 0;
    while (rem > 0) {
      order[i % order.length].c += 1;
      rem -= 1;
      i += 1;
    }
    return parts;
  };

  const terrainBag = (count, rng) => {
    const gold = 2 + (rng() < 0.5 ? 0 : 1);
    const desert = count >= 34 ? 3 : 2;
    const left = count - gold - desert;
    const parts = largestRemainder(
      [["forest", 4], ["pasture", 4], ["field", 4], ["hill", 3], ["mountain", 3]],
      left,
      rng
    );
    const bag = [];
    for (const part of parts) {
      for (let i = 0; i < part.c; i += 1) bag.push(part.name);
    }
    for (let i = 0; i < gold; i += 1) bag.push("gold");
    for (let i = 0; i < desert; i += 1) bag.push("desert");
    while (bag.length < count) bag.push("forest");
    bag.length = count;
    return shuffle(bag, rng);
  };

  const numberBag = (count) => {
    const spec = [[2, 1], [3, 2], [4, 3], [5, 4], [6, 5], [8, 5], [9, 4], [10, 3], [11, 2], [12, 1]];
    const counts = Object.fromEntries(spec.map(([n]) => [n, 0]));
    let left = count;
    if (count >= spec.length) {
      for (const [n] of spec) counts[n] = 1;
      left -= spec.length;
    }
    const parts = largestRemainder(spec, left, () => 0);
    for (const part of parts) counts[part.name] += part.c;
    const bag = [];
    for (const [n, c] of Object.entries(counts)) {
      for (let i = 0; i < c; i += 1) bag.push(Number(n));
    }
    return bag;
  };

  const indexHexes = (hexes) => new Map(hexes.map((hex) => [id(hex.q, hex.r), hex]));

  const neighborsOf = (hex, index) => DIRS.map(([dq, dr]) => index.get(id(hex.q + dq, hex.r + dr)) || null);

  const conflictCount = (hexes) => {
    const index = indexHexes(hexes);
    let count = 0;
    for (const hex of hexes) {
      if (hex.number == null) continue;
      for (const nb of neighborsOf(hex, index)) {
        if (nb && nb.number === hex.number && id(hex.q, hex.r) < id(nb.q, nb.r)) count += 1;
      }
    }
    return count;
  };

  const validNumbers = (hexes) => conflictCount(hexes) === 0;

  const assignTerrains = (hexes, rng) => {
    const land = hexes.filter((hex) => hex.terrain !== "sea");
    const bag = terrainBag(land.length, rng);
    land.forEach((hex, i) => {
      hex.terrain = bag[i];
    });
  };

  const spreadTerrains = (hexes, rng) => {
    const land = hexes.filter((hex) => hex.terrain !== "sea");
    const index = indexHexes(hexes);
    const score = () => {
      let n = 0;
      for (const hex of land) {
        for (const nb of neighborsOf(hex, index)) {
          if (nb && nb.terrain !== "sea" && nb.terrain === hex.terrain && id(hex.q, hex.r) < id(nb.q, nb.r)) n += 1;
        }
      }
      return n;
    };
    let current = score();
    for (let i = 0; i < 700; i += 1) {
      const a = land[Math.floor(rng() * land.length)];
      const b = land[Math.floor(rng() * land.length)];
      if (a === b || a.terrain === b.terrain) continue;
      const ta = a.terrain;
      const tb = b.terrain;
      a.terrain = tb;
      b.terrain = ta;
      const next = score();
      if (next <= current) current = next;
      else {
        a.terrain = ta;
        b.terrain = tb;
      }
    }
  };

  const assignNumbers = (hexes, rng) => {
    const index = indexHexes(hexes);
    const open = hexes.filter((hex) => hex.terrain !== "sea" && hex.terrain !== "desert");
    const bag = numberBag(open.length).sort((a, b) => (PIPS[b] - PIPS[a]) || (rng() - 0.5));
    for (const num of bag) {
      let best = null;
      let bestScore = Infinity;
      for (const hex of open) {
        if (hex.number != null) continue;
        let score = rng() * 0.2;
        for (const nb of neighborsOf(hex, index)) {
          if (!nb || nb.number == null) continue;
          if (nb.number === num) score += 1000;
          if ((num === 6 || num === 8) && (nb.number === 6 || nb.number === 8)) score += 500;
          score += PIPS[nb.number] * 0.15;
        }
        if (score < bestScore) {
          bestScore = score;
          best = hex;
        }
      }
      if (best) best.number = num;
    }
  };

  const repairNumbers = (hexes, rng) => {
    const numbered = hexes.filter((hex) => hex.number != null);
    let current = conflictCount(hexes);
    for (let i = 0; i < 500 && current > 0; i += 1) {
      const a = numbered[Math.floor(rng() * numbered.length)];
      const b = numbered[Math.floor(rng() * numbered.length)];
      if (a === b) continue;
      const tmp = a.number;
      a.number = b.number;
      b.number = tmp;
      const next = conflictCount(hexes);
      if (next <= current) current = next;
      else {
        b.number = a.number;
        a.number = tmp;
      }
    }
    return current === 0;
  };

  const shapeOk = (land, type) => {
    const comps = landComponents(land).map((comp) => comp.length).sort((a, b) => a - b);
    const total = comps.reduce((sum, n) => sum + n, 0);
    if (total < 32 || total > 40) return false;
    if (type === "mainland") return comps.length === 1;
    if (type === "coasts") return comps.length >= 2 && comps.length <= 3 && comps[0] >= 8;
    if (type === "outlier") return comps.length === 2 && comps[0] >= 3 && comps[0] <= 6 && comps[1] >= 26;
    if (type === "isles") return comps.length >= 7 && comps[0] >= 3 && comps[comps.length - 1] <= 5;
    return false;
  };

  const makeLand = (type, rng) => {
    if (type === "mainland") {
      const grown = growFrom(["0,0"], [34 + Math.floor(rng() * 5)], 4, null, rng);
      return grown.all;
    }
    if (type === "coasts") {
      const three = rng() < 0.5;
      const seeds = three ? ["-3,-2", "3,-2", "0,3"] : ["-3,0", "3,0"];
      const targets = three ? [12, 12, 12] : [18, 18];
      return growFrom(seeds, targets, 6, null, rng).all;
    }
    if (type === "outlier") {
      const main = growFrom(["-1,0"], [28 + Math.floor(rng() * 3)], 4, (key) => parseId(key)[0] <= 1, rng).all;
      const size = 4 + Math.floor(rng() * 3);
      const seed = pickSeed(main, rng, 3, 7);
      if (!seed) return main;
      const island = growExtra(main, seed, size, 7, rng);
      if (island.size < 3 || island.size > 6) return main;
      for (const key of island) main.add(key);
      return main;
    }
    const land = new Set();
    let guard = 0;
    while (land.size < 36 && guard < 100) {
      guard += 1;
      const room = 40 - land.size;
      if (room < 3) break;
      let size = 3 + Math.floor(rng() * 3);
      if (size > room) size = room;
      if (size > 5) size = 5;
      if (size < 3) break;
      const seed = land.size
        ? (pickSeed(land, rng, 2, 5, 2) || pickSeed(land, rng, 2, 5, 3))
        : pickSeed(land, rng, 2, 1);
      if (!seed) break;
      const island = growExtra(land, seed, size, 5, rng);
      if (island.size >= 3 && island.size <= 5) {
        for (const key of island) land.add(key);
      }
    }
    return land;
  };

  const generateOnce = (type, rng) => {
    const land = makeLand(type, rng);
    if (!shapeOk(land, type)) return null;
    const sea = type === "mainland" ? new Set() : addSeas(land);
    if (type !== "mainland" && sea.size === 0) return null;
    const hexes = [];
    for (const key of land) {
      const [q, r] = parseId(key);
      hexes.push({ q, r, terrain: "desert", number: null, tower: null });
    }
    for (const key of sea) {
      if (land.has(key)) continue;
      const [q, r] = parseId(key);
      hexes.push({ q, r, terrain: "sea", number: null, tower: null });
    }
    assignTerrains(hexes, rng);
    spreadTerrains(hexes, rng);
    assignNumbers(hexes, rng);
    if (!repairNumbers(hexes, rng)) return null;
    const landHexes = hexes.filter((hex) => hex.terrain !== "sea");
    const gold = landHexes.filter((hex) => hex.terrain === "gold").length;
    const desert = landHexes.filter((hex) => hex.terrain === "desert").length;
    if (gold < 2 || gold > 3 || desert < 2 || desert > 3) return null;
    if (landHexes.some((hex) => hex.terrain !== "desert" && hex.number == null)) return null;
    if (landHexes.some((hex) => hex.terrain === "desert" && hex.number != null)) return null;
    return hexes;
  };

  const generateMap = (type, rng) => {
    for (let i = 0; i < 48; i += 1) {
      const hexes = generateOnce(type, rng);
      if (hexes) return hexes;
    }
    return generateOnce("mainland", mulberry32(1)) || [];
  };

  const prepare = (hexes) => {
    const hexById = indexHexes(hexes);
    const edges = new Map();
    const vertices = new Map();
    const ensureV = (key) => {
      let vertex = vertices.get(key);
      if (!vertex) {
        vertex = { key, edgeKeys: [], owner: null, type: null, station: null };
        vertices.set(key, vertex);
      }
      return vertex;
    };
    for (const hex of hexes) {
      for (let dir = 0; dir < 6; dir += 1) {
        const [v1, v2] = edgeVertexKeys(hex.q, hex.r, dir);
        const key = edgeKey(v1, v2);
        if (edges.has(key)) continue;
        const nid = id(hex.q + DIRS[dir][0], hex.r + DIRS[dir][1]);
        edges.set(key, {
          key,
          verts: [v1, v2],
          hexes: [id(hex.q, hex.r), hexById.has(nid) ? nid : null],
          road: null,
          ship: null,
          rail: null,
          turn: -1,
        });
        ensureV(v1).edgeKeys.push(key);
        ensureV(v2).edgeKeys.push(key);
      }
    }
    return { hexes, hexById, edges, vertices };
  };

  const emptyHand = () => ({ wood: 0, brick: 0, wheat: 0, sheep: 0, ore: 0 });
  const emptyBank = () => ({ wood: 19, brick: 19, wheat: 19, sheep: 19, ore: 19 });
  const sumBag = (bag) => RESOURCES.reduce((sum, res) => sum + (bag[res] || 0), 0);
  const handTotal = (player) => sumBag(player.hand);

  const log = (state, text) => {
    state.log.push(text);
    if (state.log.length > 14) state.log.shift();
  };

  const makeDeck = (rng) => {
    const deck = [];
    for (let i = 0; i < 14; i += 1) deck.push({ kind: "knight" });
    for (let i = 0; i < 5; i += 1) deck.push({ kind: "vp" });
    for (let i = 0; i < 2; i += 1) deck.push({ kind: "road" });
    for (let i = 0; i < 2; i += 1) deck.push({ kind: "plenty" });
    for (let i = 0; i < 2; i += 1) deck.push({ kind: "mono" });
    return shuffle(deck, rng);
  };

  const createMatch = (colorIds, type, seed) => {
    const rng = mulberry32(seed >>> 0);
    const hexes = generateMap(type, rng);
    const found = MAPS.find((map) => map.id === type);
    return {
      phase: "order",
      board: prepare(hexes),
      players: colorIds.map((cid, index) => {
        const color = COLORS.find((item) => item.id === cid);
        return {
          id: index,
          name: color.name,
          color: color.hex,
          cid,
          hand: { wood: 20, brick: 20, wheat: 20, sheep: 20, ore: 20 },
          dev: [],
          pop: 20,
          mood: 2,
          want: null,
          knights: 0,
          orderRoll: null,
        };
      }),
      bank: emptyBank(),
      deck: makeDeck(rng),
      current: 0,
      viewer: 0,
      order: null,
      placeQueue: null,
      placeAt: 0,
      setup: false,
      anchor: null,
      curse: null,
      longest: null,
      army: null,
      turnN: 0,
      rolled: false,
      devPlayed: false,
      shipMoved: false,
      dice: null,
      log: [],
      build: null,
      freeRoads: 0,
      freeRails: 0,
      railPaid: 0,
      goldQueue: [],
      afterGold: null,
      discardQueue: [],
      discardPick: emptyHand(),
      afterCurse: null,
      pendingStart: false,
      gate: null,
      moodFor: null,
      winner: null,
      hasSea: hexes.some((hex) => hex.terrain === "sea"),
      mapType: type,
      mapName: found ? found.name : "Catan",
      offer: null,
      pendingOffer: null,
      bankGive: "wood",
      bankWant: "brick",
      moving: false,
      moveFrom: null,
      plentyLeft: 0,
      rules: false,
      rolling: false,
    };
  };

  const terrainsOfEdge = (board, edge) => edge.hexes.map((hid) => {
    if (!hid) return "void";
    const hex = board.hexById.get(hid);
    return hex ? hex.terrain : "void";
  });

  const isLand = (terrain) => terrain !== "sea" && terrain !== "void";

  const allowsRoad = (terrains) => {
    const [a, b] = terrains;
    if (a === "void" && b === "void") return false;
    if ((a === "sea" && b === "sea") || (a === "sea" && b === "void") || (a === "void" && b === "sea")) return false;
    return isLand(a) || isLand(b);
  };

  const allowsShip = (terrains) => {
    const [a, b] = terrains;
    if (isLand(a) && isLand(b)) return false;
    if ((isLand(a) && b === "void") || (isLand(b) && a === "void")) return false;
    return a === "sea" || b === "sea";
  };

  const neighborVerts = (board, key) => {
    const vertex = board.vertices.get(key);
    if (!vertex) return [];
    return vertex.edgeKeys.map((ek) => {
      const edge = board.edges.get(ek);
      return edge.verts[0] === key ? edge.verts[1] : edge.verts[0];
    });
  };

  const touchesLand = (board, key) => key.split(";").some((hid) => {
    const hex = board.hexById.get(hid);
    return hex && hex.terrain !== "sea";
  });

  const occupied = (board, key) => {
    const vertex = board.vertices.get(key);
    if (vertex && vertex.owner != null) return true;
    return neighborVerts(board, key).some((n) => {
      const vertexN = board.vertices.get(n);
      return vertexN && vertexN.owner != null;
    });
  };

  const stock = (state, pid) => {
    let houses = 0;
    let cities = 0;
    let roads = 0;
    let ships = 0;
    let mains = 0;
    let stops = 0;
    let rails = 0;
    for (const vertex of state.board.vertices.values()) {
      if (vertex.owner !== pid) continue;
      if (vertex.type === "city") cities += 1;
      else if (vertex.type === "settlement") houses += 1;
      if (vertex.station) {
        if (vertex.station.kind === "main") mains += 1;
        else stops += 1;
      }
    }
    for (const edge of state.board.edges.values()) {
      if (edge.road === pid) roads += 1;
      if (edge.ship === pid) ships += 1;
      if (edge.rail === pid) rails += 1;
    }
    return {
      house: 5 - houses,
      city: 4 - cities,
      road: 15 - roads,
      ship: 15 - ships,
      main: 3 - mains,
      stop: 6 - stops,
      rail: 24 - rails,
    };
  };

  const canAfford = (player, cost) => Object.entries(cost).every(([res, n]) => player.hand[res] >= n);

  const pay = (state, pid, cost) => {
    const player = state.players[pid];
    for (const [res, n] of Object.entries(cost)) {
      player.hand[res] -= n;
      state.bank[res] += n;
    }
  };

  const give = (state, pid, res, n) => {
    if (state.bank[res] < n) return false;
    state.bank[res] -= n;
    state.players[pid].hand[res] += n;
    return true;
  };

  const countLife = (state, pid) => {
    let houses = 0;
    let cities = 0;
    let roads = 0;
    let mains = 0;
    let stops = 0;
    for (const vertex of state.board.vertices.values()) {
      if (vertex.owner !== pid) continue;
      if (vertex.type === "city") cities += 1;
      else if (vertex.type === "settlement") houses += 1;
      if (vertex.station) {
        if (vertex.station.kind === "main") mains += 1;
        else stops += 1;
      }
    }
    for (const edge of state.board.edges.values()) if (edge.road === pid) roads += 1;
    return { houses, cities, roads, mains, stops };
  };

  const moodLive = (state) => !state.setup && state.turnN > state.players.length * 3;

  const rateMood = (state, player) => {
    if (!moodLive(state) || player.pop < 6) return 2;
    const built = countLife(state, player.id);
    if (player.want === "stations") {
      const have = built.mains * 2 + built.stops;
      const need = Math.max(1, Math.ceil(player.pop / 8));
      if (have >= need) return 2;
      if (have + 1 >= need) return 1;
      return 0;
    }
    const have = built.houses + built.cities * 2 + Math.floor(built.roads / 2);
    const need = Math.max(1, Math.ceil(player.pop / 4));
    if (have >= need) return 2;
    if (have >= Math.ceil(need * 0.55)) return 1;
    return 0;
  };

  const noteWant = (state, player, kind) => {
    if (!moodLive(state)) {
      player.mood = 2;
      player.want = null;
      return;
    }
    if (player.want === "homes" && (kind === "house" || kind === "city" || kind === "road")) player.want = null;
    if (player.want === "stations" && (kind === "main" || kind === "stop")) player.want = null;
    player.mood = rateMood(state, player);
  };

  const railNetworks = (state) => {
    const rails = [...state.board.edges.values()].filter((edge) => edge.rail != null);
    const parent = new Map(rails.map((edge) => [edge.key, edge.key]));
    const find = (key) => {
      let cur = key;
      while (parent.get(cur) !== cur) {
        parent.set(cur, parent.get(parent.get(cur)));
        cur = parent.get(cur);
      }
      return cur;
    };
    const join = (a, b) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent.set(ra, rb);
    };
    const byVert = new Map();
    for (const edge of rails) {
      for (const vert of edge.verts) {
        const list = byVert.get(vert) || [];
        list.push(edge.key);
        byVert.set(vert, list);
      }
    }
    for (const list of byVert.values()) {
      for (let i = 1; i < list.length; i += 1) join(list[0], list[i]);
    }
    const groups = new Map();
    for (const edge of rails) {
      const root = find(edge.key);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(edge);
    }
    const nets = [];
    for (const edges of groups.values()) {
      const stations = [];
      const seen = new Set();
      for (const edge of edges) {
        for (const vk of edge.verts) {
          if (seen.has(vk)) continue;
          const vertex = state.board.vertices.get(vk);
          if (!vertex || !vertex.station || vertex.owner == null) continue;
          seen.add(vk);
          stations.push({ id: vk, owner: vertex.owner, kind: vertex.station.kind });
        }
      }
      nets.push({ edges, stations });
    }
    return nets;
  };

  const trainServes = (state, pid) => railNetworks(state).some((net) => net.stations.length >= 2 && net.stations.some((stop) => stop.owner === pid));

  const canPlaceStation = (state, key, kind) => {
    const vertex = state.board.vertices.get(key);
    if (!vertex || vertex.station || !touchesLand(state.board, key)) return false;
    const player = state.players[state.current];
    if (player.pop < (POP_COST[kind] || 0) || !canAfford(player, COST[kind])) return false;
    const have = stock(state, state.current);
    if (kind === "main" && have.main <= 0) return false;
    if (kind === "stop" && have.stop <= 0) return false;
    const mine = vertex.owner === state.current && (vertex.type === "settlement" || vertex.type === "city");
    if (mine) return true;
    if (vertex.owner != null || occupied(state.board, key)) return false;
    return connectedPiece(state.board, key, state.current, false);
  };

  const canPlaceRail = (state, key) => {
    const edge = state.board.edges.get(key);
    if (!edge || edge.rail != null || state.freeRails <= 0) return false;
    if (edge.ship != null && edge.road == null) return false;
    if (!allowsRoad(terrainsOfEdge(state.board, edge))) return false;
    const touches = (vk) => {
      const vertex = state.board.vertices.get(vk);
      if (!vertex) return false;
      if (vertex.owner === state.current || vertex.station) return true;
      return vertex.edgeKeys.some((ek) => {
        if (ek === key) return false;
        const other = state.board.edges.get(ek);
        return other && (other.rail != null || other.road === state.current);
      });
    };
    return edge.verts.some(touches);
  };

  const halfDiscard = (count) => (count > 7 ? Math.floor(count / 2) : 0);

  const connectedPiece = (board, key, player, shipsOnly) => {
    const vertex = board.vertices.get(key);
    if (!vertex) return false;
    if (vertex.owner === player) return true;
    if (vertex.owner != null) return false;
    return vertex.edgeKeys.some((ek) => {
      const edge = board.edges.get(ek);
      if (shipsOnly) return edge.ship === player;
      return edge.road === player || edge.ship === player;
    });
  };

  const buildingVP = (state, pid) => {
    let n = 0;
    for (const vertex of state.board.vertices.values()) {
      if (vertex.owner !== pid) continue;
      if (vertex.type === "city") n += 2;
      else if (vertex.type === "settlement") n += 1;
    }
    return n;
  };

  const publicVP = (state, pid) => buildingVP(state, pid)
    + (state.longest === pid ? 2 : 0)
    + (state.army === pid ? 2 : 0);

  const totalVP = (state, pid) => publicVP(state, pid)
    + state.players[pid].dev.filter((card) => card.kind === "vp").length;

  const checkWin = (state) => {
    if (state.setup || state.winner != null) return false;
    if (totalVP(state, state.current) < 16) return false;
    state.winner = state.current;
    state.phase = "win";
    log(state, `${state.players[state.current].name} reaches 16.`);
    return true;
  };

  const longestRoute = (state, player) => {
    const segs = [];
    for (const edge of state.board.edges.values()) {
      if (edge.road === player || edge.ship === player) {
        segs.push({ key: edge.key, kind: edge.road === player ? "road" : "ship", verts: edge.verts });
      }
    }
    if (!segs.length) return 0;
    const blocked = (key) => {
      const vertex = state.board.vertices.get(key);
      return vertex && vertex.owner != null && vertex.owner !== player;
    };
    const own = (key) => {
      const vertex = state.board.vertices.get(key);
      return !!(vertex && vertex.owner === player);
    };
    const adj = new Map(segs.map((seg) => [seg.key, []]));
    for (let i = 0; i < segs.length; i += 1) {
      for (let j = i + 1; j < segs.length; j += 1) {
        const a = segs[i];
        const b = segs[j];
        const shared = a.verts.find((key) => key === b.verts[0] || key === b.verts[1]);
        if (!shared || blocked(shared)) continue;
        if (a.kind !== b.kind && !own(shared)) continue;
        adj.get(a.key).push(b.key);
        adj.get(b.key).push(a.key);
      }
    }
    let best = 0;
    let steps = 0;
    const dfs = (key, seen) => {
      if (steps > 80000) return 0;
      let local = 0;
      for (const next of adj.get(key)) {
        if (seen.has(next)) continue;
        steps += 1;
        seen.add(next);
        local = Math.max(local, 1 + dfs(next, seen));
        seen.delete(next);
      }
      return local;
    };
    for (const seg of segs) {
      best = Math.max(best, 1 + dfs(seg.key, new Set([seg.key])));
      if (steps > 80000) break;
    }
    return best;
  };

  const refreshLongest = (state) => {
    const prev = state.longest;
    const lengths = state.players.map((_, i) => longestRoute(state, i));
    const max = Math.max(0, ...lengths);
    if (max < 5) state.longest = null;
    else if (prev != null && lengths[prev] === max) state.longest = prev;
    else {
      const leaders = lengths.map((n, i) => (n === max ? i : -1)).filter((i) => i >= 0);
      state.longest = leaders.length === 1 ? leaders[0] : null;
    }
    if (state.longest !== prev && state.longest != null) {
      log(state, `${state.players[state.longest].name} takes the longest route.`);
    } else if (prev != null && state.longest == null) log(state, "The longest route is broken.");
  };

  const refreshArmy = (state) => {
    const prev = state.army;
    const counts = state.players.map((player) => player.knights);
    const max = Math.max(0, ...counts);
    if (max < 3) state.army = null;
    else if (prev != null && counts[prev] === max) state.army = prev;
    else {
      const leaders = counts.map((n, i) => (n === max ? i : -1)).filter((i) => i >= 0);
      state.army = leaders.length === 1 ? leaders[0] : null;
    }
    if (state.army !== prev && state.army != null) {
      log(state, `${state.players[state.army].name} leads the largest army.`);
    }
  };

  const canPlaceHouse = (state, key) => {
    if (!state.board.vertices.has(key) || occupied(state.board, key)) return false;
    if (!touchesLand(state.board, key)) return false;
    if (!state.setup) {
      const player = state.players[state.current];
      if (stock(state, state.current).house <= 0 || !canAfford(player, COST.house)) return false;
      if (!connectedPiece(state.board, key, state.current, false)) return false;
    }
    return true;
  };

  const grantTouching = (state, key) => {
    const gain = emptyHand();
    let gold = 0;
    for (const hid of key.split(";")) {
      const hex = state.board.hexById.get(hid);
      if (!hex || hex.terrain === "sea" || hex.terrain === "desert") continue;
      if (hex.terrain === "gold") gold += 1;
      else if (RES[hex.terrain]) gain[RES[hex.terrain]] += 1;
    }
    const parts = [];
    for (const res of RESOURCES) {
      if (!gain[res]) continue;
      if (!give(state, state.current, res, gain[res])) parts.push(`no ${LABEL[res]} left`);
      else parts.push(`${gain[res]} ${LABEL[res]}`);
    }
    const name = state.players[state.current].name;
    if (parts.length) log(state, `${name} receives ${parts.join(", ")} from the first house.`);
    if (gold > 0) {
      state.goldQueue = [{ player: state.current, left: gold }];
      state.afterGold = "road";
      log(state, `${name} chooses from a gold field.`);
      ensureGold(state);
    } else {
      state.phase = "road";
      state.build = "road";
    }
  };

  const beginPlacement = (state) => {
    if (state.placeAt >= state.placeQueue.length) {
      state.setup = false;
      state.anchor = null;
      state.build = null;
      state.current = state.order[0];
      state.turnN = 0;
      beginAnnouncedTurn(state);
      return;
    }
    state.current = state.placeQueue[state.placeAt];
    state.viewer = state.current;
    state.phase = "house";
    state.anchor = null;
    state.build = null;
    state.dice = null;
    state.rolled = false;
  };

  const advanceSetup = (state) => {
    state.placeAt += 1;
    state.anchor = null;
    beginPlacement(state);
  };

  const anchorKinds = (state) => {
    const vertex = state.board.vertices.get(state.anchor);
    const kinds = { road: false, ship: false };
    if (!vertex) return kinds;
    for (const ek of vertex.edgeKeys) {
      const edge = state.board.edges.get(ek);
      if (edge.road != null || edge.ship != null) continue;
      const terrains = terrainsOfEdge(state.board, edge);
      if (allowsRoad(terrains)) kinds.road = true;
      if (allowsShip(terrains)) kinds.ship = true;
    }
    return kinds;
  };

  const enterRoad = (state) => {
    const kinds = anchorKinds(state);
    if (!kinds.road && !kinds.ship) {
      log(state, `${state.players[state.current].name} has no open edge and skips the road.`);
      advanceSetup(state);
      return;
    }
    state.phase = "road";
    state.build = kinds.road ? "road" : "ship";
  };

  const placeHouse = (state, key) => {
    const placing = state.phase === "house" || (state.phase === "actions" && state.build === "house");
    if (!placing || !canPlaceHouse(state, key)) return false;
    if (!state.setup) pay(state, state.current, COST.house);
    const vertex = state.board.vertices.get(key);
    vertex.owner = state.current;
    vertex.type = "settlement";
    state.players[state.current].pop += 1;
    state.anchor = key;
    refreshLongest(state);
    log(state, `${state.players[state.current].name} builds a house.`);
    noteWant(state, state.players[state.current], "house");
    pushMotion({ kind: "house", key });
    if (state.setup && state.placeAt < state.players.length) grantTouching(state, key);
    else if (state.setup) enterRoad(state);
    else {
      state.build = null;
      checkWin(state);
    }
    return true;
  };

  const canPlaceRoute = (state, key, kind) => {
    const edge = state.board.edges.get(key);
    if (!edge || edge.road != null || edge.ship != null) return false;
    const terrains = terrainsOfEdge(state.board, edge);
    if (kind === "road" && !allowsRoad(terrains)) return false;
    if (kind === "ship" && !allowsShip(terrains)) return false;
    const pid = state.current;
    if (state.setup) return edge.verts.includes(state.anchor);
    if (stock(state, pid)[kind] <= 0) return false;
    if (!(state.freeRoads > 0 && kind === "road") && !canAfford(state.players[pid], COST[kind])) return false;
    const shipsOnly = kind === "ship";
    return edge.verts.some((vk) => connectedPiece(state.board, vk, pid, shipsOnly));
  };

  const refund = (state, pid, cost) => {
    const player = state.players[pid];
    for (const [res, n] of Object.entries(cost)) {
      player.hand[res] += n;
      state.bank[res] -= n;
    }
  };

  const finishFree = (state) => {
    if (state.freeRails > 0 && state.freeRails === state.railPaid) refund(state, state.current, COST.rail);
    state.freeRoads = 0;
    state.freeRails = 0;
    state.railPaid = 0;
    state.build = null;
    if (state.phase !== "win") state.phase = state.rolled ? "actions" : "preroll";
  };

  const beginRails = (state) => {
    if (state.phase !== "actions" || !state.rolled || state.freeRoads || state.freeRails > 0) return false;
    const player = state.players[state.current];
    const pieces = stock(state, state.current).rail;
    if (pieces <= 0 || !canAfford(player, COST.rail)) return false;
    pay(state, state.current, COST.rail);
    state.freeRails = Math.min(2, pieces);
    state.railPaid = state.freeRails;
    state.build = "rail";
    log(state, `${player.name} crafts ${state.freeRails} rails.`);
    return true;
  };

  const placeRoute = (state, key, kind) => {
    const placing = state.phase === "road" || state.freeRoads > 0
      || (state.phase === "actions" && (state.build === "road" || state.build === "ship"));
    if (!placing || !canPlaceRoute(state, key, kind)) return false;
    const edge = state.board.edges.get(key);
    if (state.setup) {
      /* the starting road or ship is free */
    } else if (state.freeRoads > 0 && kind === "road") {
      state.freeRoads -= 1;
    } else pay(state, state.current, COST[kind]);
    if (kind === "ship") {
      edge.ship = state.current;
      edge.turn = state.setup ? -1 : state.turnN;
    } else edge.road = state.current;
    refreshLongest(state);
    log(state, `${state.players[state.current].name} builds a ${kind}.`);
    if (kind === "road") noteWant(state, state.players[state.current], "road");
    pushMotion({ kind: kind === "ship" ? "ship" : "road", key });
    if (state.setup) advanceSetup(state);
    else if (state.freeRoads === 0 && state.build === kind) state.build = null;
    if (!state.setup && state.freeRoads === 0) checkWin(state);
    if (state.freeRoads === 0 && state.phase !== "win" && state.phase !== "road" && state.phase !== "house") {
      /* stay */
    }
    if (!state.setup && state.phase !== "win" && state.freeRoads === 0 && state.build == null && state.rolled) {
      state.phase = "actions";
    }
    return true;
  };

  const placeCity = (state, key) => {
    const vertex = state.board.vertices.get(key);
    if (state.phase !== "actions" || state.build !== "city" || state.freeRoads) return false;
    if (!vertex || vertex.owner !== state.current || vertex.type !== "settlement") return false;
    if (stock(state, state.current).city <= 0 || !canAfford(state.players[state.current], COST.city)) return false;
    pay(state, state.current, COST.city);
    vertex.type = "city";
    log(state, `${state.players[state.current].name} builds a city.`);
    noteWant(state, state.players[state.current], "city");
    pushMotion({ kind: "city", key });
    checkWin(state);
    if (state.phase !== "win") state.build = null;
    return true;
  };

  const borders = (state, hid, player) => {
    const hex = state.board.hexById.get(hid);
    if (!hex) return false;
    return hexVertexKeys(hex.q, hex.r).some((key) => {
      const vertex = state.board.vertices.get(key);
      return vertex && vertex.owner === player;
    });
  };

  const buildTower = (state, hid) => {
    const hex = state.board.hexById.get(hid);
    if (state.phase !== "actions" || state.build !== "tower" || state.freeRoads) return false;
    if (!hex || hex.terrain === "sea" || hex.tower != null) return false;
    const player = state.players[state.current];
    if (player.pop < 5 || !canAfford(player, COST.tower) || !borders(state, hid, state.current)) return false;
    pay(state, state.current, COST.tower);
    player.pop -= 5;
    hex.tower = state.current;
    log(state, `${player.name} raises a watchtower.`);
    pushMotion({ kind: "tower", key: hid });
    state.build = null;
    return true;
  };

  const placeStation = (state, key, kind) => {
    if (state.phase !== "actions" || state.build !== kind || state.freeRoads || state.freeRails) return false;
    if (!canPlaceStation(state, key, kind)) return false;
    const vertex = state.board.vertices.get(key);
    const player = state.players[state.current];
    const joined = vertex.owner === state.current && (vertex.type === "settlement" || vertex.type === "city");
    pay(state, state.current, COST[kind]);
    player.pop -= POP_COST[kind];
    vertex.station = { kind };
    if (!joined) {
      vertex.owner = state.current;
      vertex.type = "station";
    }
    noteWant(state, player, kind);
    state.build = null;
    pushMotion({ kind: "station", key });
    log(state, joined
      ? `${player.name} builds a ${kind === "main" ? "main station" : "station"} onto the house.`
      : `${player.name} builds a ${kind === "main" ? "main station" : "train station"}.`);
    return true;
  };

  const placeRail = (state, key) => {
    if (state.phase !== "actions" || state.freeRails <= 0 || state.freeRoads) return false;
    if (!canPlaceRail(state, key)) return false;
    const player = state.players[state.current];
    state.board.edges.get(key).rail = state.current;
    state.freeRails -= 1;
    pushMotion({ kind: "rail", key });
    log(state, `${player.name} lays a rail. ${state.freeRails} left.`);
    if (state.freeRails === 0) {
      state.build = null;
      state.railPaid = 0;
    }
    return true;
  };

  const curseOptions = (state) => state.board.hexes
    .filter((hex) => hex.terrain !== "sea" && hex.tower == null && id(hex.q, hex.r) !== state.curse)
    .map((hex) => id(hex.q, hex.r));

  const showPlayer = (state, player, phase, why) => {
    if (state.viewer === player) {
      state.gate = null;
      state.phase = phase;
      return;
    }
    state.gate = { player, why: why || "continue", resume: phase };
    state.phase = "gate";
  };

  const endCurse = (state) => {
    if (state.phase === "win") return;
    const next = state.afterCurse || "actions";
    state.afterCurse = null;
    showPlayer(state, state.current, next, "continue your turn");
  };

  const beginCurse = (state, after) => {
    state.afterCurse = after;
    if (!curseOptions(state).length) {
      log(state, "No hex can take the curse.");
      endCurse(state);
      return;
    }
    showPlayer(state, state.current, "curse", "place the curse");
  };

  const placeCurse = (state, hid) => {
    if (state.phase !== "curse" || !curseOptions(state).includes(hid)) return false;
    state.curse = hid;
    const hex = state.board.hexById.get(hid);
    log(state, `${state.players[state.current].name} curses the ${TNAME[hex.terrain]}.`);
    pushMotion({ kind: "curse", key: hid });
    endCurse(state);
    return true;
  };

  const produce = (state, number) => {
    const owed = { wood: [], brick: [], wheat: [], sheep: [], ore: [] };
    const gold = [];
    for (const hex of state.board.hexes) {
      if (hex.number !== number || hex.terrain === "desert" || hex.terrain === "sea") continue;
      if (state.curse === id(hex.q, hex.r)) continue;
      for (const key of hexVertexKeys(hex.q, hex.r)) {
        const vertex = state.board.vertices.get(key);
        if (!vertex || (vertex.type !== "settlement" && vertex.type !== "city")) continue;
        const amount = vertex.type === "city" ? 2 : 1;
        if (hex.terrain === "gold") gold.push({ player: vertex.owner, amount });
        else owed[RES[hex.terrain]].push({ player: vertex.owner, amount });
      }
    }
    const granted = [];
    for (const res of RESOURCES) {
      const need = owed[res].reduce((sum, item) => sum + item.amount, 0);
      if (!need) continue;
      if (need > state.bank[res]) {
        log(state, `The bank is short on ${LABEL[res]}.`);
        continue;
      }
      for (const item of owed[res]) {
        give(state, item.player, res, item.amount);
        for (let n = 0; n < item.amount; n += 1) granted.push({ res, player: item.player });
      }
    }
    state.fxCards = granted;
    const order = state.players.map((_, i) => (state.current + i) % state.players.length);
    const totals = new Map(order.map((pid) => [pid, 0]));
    for (const item of gold) totals.set(item.player, totals.get(item.player) + item.amount);
    state.goldQueue = order.filter((pid) => totals.get(pid) > 0).map((pid) => ({ player: pid, left: totals.get(pid) }));
  };

  const finishGold = (state) => {
    const next = state.afterGold || "actions";
    state.afterGold = null;
    if (next === "road") {
      enterRoad(state);
      return;
    }
    showPlayer(state, state.current, next, "continue your turn");
  };

  const ensureGold = (state) => {
    const broke = () => RESOURCES.every((res) => state.bank[res] <= 0);
    while (state.goldQueue.length && broke()) {
      log(state, "The bank has nothing left for gold.");
      state.goldQueue.shift();
    }
    if (!state.goldQueue.length) {
      finishGold(state);
      return;
    }
    showPlayer(state, state.goldQueue[0].player, "gold", "choose a resource from the gold");
  };

  const takeGold = (state, res) => {
    const item = state.goldQueue[0];
    if (!item || state.phase !== "gold" || !give(state, item.player, res, 1)) return false;
    item.left -= 1;
    log(state, `${state.players[item.player].name} takes ${LABEL[res]} from gold.`);
    state.gift = { at: performance.now(), cards: [{ res, player: item.player }] };
    if (item.left <= 0) state.goldQueue.shift();
    ensureGold(state);
    return true;
  };

  const openDiscard = (state) => {
    state.discardPick = emptyHand();
    const item = state.discardQueue[0];
    if (!item) {
      beginCurse(state, "actions");
      return;
    }
    showPlayer(state, item.player, "discard", "choose which cards to discard");
  };

  const beginSeven = (state) => {
    const queue = [];
    for (let i = 0; i < state.players.length; i += 1) {
      const pid = (state.current + i) % state.players.length;
      const need = halfDiscard(handTotal(state.players[pid]));
      if (need > 0) queue.push({ player: pid, need });
    }
    state.discardQueue = queue;
    openDiscard(state);
  };

  const confirmDiscard = (state) => {
    const item = state.discardQueue[0];
    if (!item || sumBag(state.discardPick) !== item.need) return false;
    const player = state.players[item.player];
    for (const res of RESOURCES) {
      if (state.discardPick[res] > player.hand[res]) return false;
    }
    for (const res of RESOURCES) {
      player.hand[res] -= state.discardPick[res];
      state.bank[res] += state.discardPick[res];
    }
    log(state, `${player.name} discards ${item.need}.`);
    state.discardQueue.shift();
    openDiscard(state);
    return true;
  };

  const resolveRoll = (state, faces) => {
    state.dice = faces.slice();
    state.rolled = true;
    state.rolling = false;
    state.fxCards = [];
    const total = faces.reduce((sum, n) => sum + n, 0);
    log(state, `${state.players[state.current].name} rolls ${faces.join(" and ")} (${total}).`);
    if (total === 7) {
      beginSeven(state);
      return state.phase;
    }
    produce(state, total);
    if (state.goldQueue.length) {
      state.afterGold = "actions";
      return "gold";
    }
    return "actions";
  };

  const finishRoll = (state, faces) => {
    const next = resolveRoll(state, faces);
    if (next === "gold") ensureGold(state);
    else state.phase = next;
  };

  const releasePay = (state) => {
    const next = state.afterPay || "actions";
    state.afterPay = null;
    state.diceLeave = false;
    state.fxRoll = null;
    if (next === "gold") ensureGold(state);
    else state.phase = next;
  };

  const resolveOrder = (state) => {
    if (state.players.some((player) => player.orderRoll == null)) return;
    const buckets = new Map();
    state.players.forEach((player, index) => {
      if (!buckets.has(player.orderRoll)) buckets.set(player.orderRoll, []);
      buckets.get(player.orderRoll).push(index);
    });
    let tied = false;
    for (const group of buckets.values()) {
      if (group.length < 2) continue;
      tied = true;
      for (const index of group) state.players[index].orderRoll = null;
    }
    if (tied) {
      log(state, "A tie. Those colors roll again.");
      return;
    }
    const order = state.players.map((player) => player.id)
      .sort((a, b) => state.players[b].orderRoll - state.players[a].orderRoll);
    state.order = order;
    state.placeQueue = order.concat(order.slice().reverse());
    state.placeAt = 0;
    state.setup = true;
    log(state, `${state.players[order[0]].name} places first.`);
    beginPlacement(state);
  };

  const startTurn = (state) => {
    state.turnN += 1;
    state.moodFor = null;
    const player = state.players[state.current];
    player.pop += 1;
    log(state, `${player.name}'s people grow to ${player.pop}.`);
    if (trainServes(state, player.id)) {
      player.pop += 1;
      log(state, `${player.name}'s train brings another person. People ${player.pop}.`);
    }
    if (moodLive(state)) {
      if (player.pop >= 6 && state.turnN % 3 === 0) {
        player.want = Math.floor(state.turnN / 3) % 2 === 0 ? "homes" : "stations";
        log(state, player.want === "homes"
          ? `${player.name}'s people want more houses and roads.`
          : `${player.name}'s people want a train station.`);
      }
      player.mood = rateMood(state, player);
      if (player.pop >= 8 && player.mood === 0) {
        player.pop -= 1;
        log(state, `${player.name} loses a person. The crowd is not happy.`);
      }
    } else {
      player.mood = 2;
      player.want = null;
    }
    for (const card of player.dev) card.fresh = false;
    state.devPlayed = false;
    state.shipMoved = false;
    state.rolled = false;
    state.build = null;
    state.moving = false;
    state.moveFrom = null;
    state.freeRoads = 0;
    state.freeRails = 0;
    state.railPaid = 0;
    state.dice = null;
    state.phase = "preroll";
  };

  const beginAnnouncedTurn = (state) => {
    state.viewer = state.current;
    state.gate = null;
    state.pendingStart = false;
    startTurn(state);
    state.phase = "announce";
  };

  const openGate = (state) => {
    const gate = state.gate;
    if (!gate) return;
    state.viewer = gate.player;
    state.gate = null;
    if (state.pendingStart && state.viewer === state.current) {
      state.pendingStart = false;
      startTurn(state);
      return;
    }
    state.phase = gate.resume;
  };

  const buyCard = (state) => {
    if (state.phase !== "actions" || state.freeRoads || !state.deck.length) return false;
    if (!canAfford(state.players[state.current], COST.dev)) return false;
    pay(state, state.current, COST.dev);
    const card = state.deck.pop();
    state.players[state.current].dev.push({ kind: card.kind, fresh: true });
    log(state, `${state.players[state.current].name} buys a development card.`);
    checkWin(state);
    return true;
  };

  const playDev = (state, index) => {
    const player = state.players[state.current];
    const card = player.dev[index];
    const ready = (state.phase === "preroll" || state.phase === "actions") && !state.freeRoads && !state.devPlayed;
    if (!ready || !card || card.fresh || card.kind === "vp") return false;
    state.devPlayed = true;
    player.dev.splice(index, 1);
    if (card.kind === "knight") {
      player.knights += 1;
      refreshArmy(state);
      log(state, `${player.name} plays a knight.`);
      if (!checkWin(state)) beginCurse(state, state.rolled ? "actions" : "preroll");
    } else if (card.kind === "road") {
      state.freeRoads = Math.min(2, stock(state, state.current).road);
      log(state, `${player.name} plays road building.`);
      if (state.freeRoads === 0) log(state, "No road pieces are left.");
      else state.build = "road";
    } else if (card.kind === "plenty") {
      state.plentyLeft = 2;
      state.phase = "plenty";
      log(state, `${player.name} plays year of plenty.`);
    } else if (card.kind === "mono") {
      state.phase = "mono";
      log(state, `${player.name} plays monopoly.`);
    }
    return true;
  };

  const takePlenty = (state, res) => {
    if (state.phase !== "plenty" || state.bank[res] <= 0 || state.plentyLeft <= 0) return false;
    give(state, state.current, res, 1);
    state.plentyLeft -= 1;
    if (state.plentyLeft <= 0 || RESOURCES.every((key) => state.bank[key] <= 0)) {
      state.phase = state.rolled ? "actions" : "preroll";
    }
    return true;
  };

  const playMono = (state, res) => {
    if (state.phase !== "mono") return false;
    let taken = 0;
    for (const player of state.players) {
      if (player.id === state.current) continue;
      taken += player.hand[res];
      player.hand[res] = 0;
    }
    state.players[state.current].hand[res] += taken;
    log(state, taken
      ? `${state.players[state.current].name} takes ${taken} ${LABEL[res]}.`
      : `Nobody has ${LABEL[res]}.`);
    state.phase = state.rolled ? "actions" : "preroll";
    return true;
  };

  const bankTrade = (state, giveRes, wantRes) => {
    if (state.phase !== "actions" || state.freeRoads || giveRes === wantRes) return false;
    const player = state.players[state.current];
    if (player.hand[giveRes] < 4 || state.bank[wantRes] < 1) return false;
    player.hand[giveRes] -= 4;
    state.bank[giveRes] += 4;
    state.bank[wantRes] -= 1;
    player.hand[wantRes] += 1;
    log(state, `${player.name} trades 4 ${LABEL[giveRes]} to the bank for ${LABEL[wantRes]}.`);
    return true;
  };

  const openShipEnd = (board, edge, player) => edge.verts.some((key) => {
    const vertex = board.vertices.get(key);
    if (vertex.owner === player) return false;
    return !vertex.edgeKeys.some((ek) => ek !== edge.key && board.edges.get(ek).ship === player);
  });

  const canMoveShip = (state, key) => {
    const edge = state.board.edges.get(key);
    if (!edge || edge.ship !== state.current || state.shipMoved) return false;
    if (edge.turn === state.turnN) return false;
    return openShipEnd(state.board, edge, state.current);
  };

  const shipDestinations = (state, fromKey) => {
    const edge = state.board.edges.get(fromKey);
    const saved = edge.ship;
    const savedTurn = edge.turn;
    edge.ship = null;
    edge.turn = -1;
    const dests = [];
    for (const other of state.board.edges.values()) {
      if (other.key === fromKey || other.road != null || other.ship != null) continue;
      if (!allowsShip(terrainsOfEdge(state.board, other))) continue;
      if (other.verts.some((vk) => connectedPiece(state.board, vk, state.current, true))) dests.push(other.key);
    }
    edge.ship = saved;
    edge.turn = savedTurn;
    return dests;
  };

  const moveShip = (state, fromKey, toKey) => {
    if (!canMoveShip(state, fromKey) || !shipDestinations(state, fromKey).includes(toKey)) return false;
    const from = state.board.edges.get(fromKey);
    const to = state.board.edges.get(toKey);
    to.ship = from.ship;
    to.turn = from.turn;
    from.ship = null;
    from.turn = -1;
    state.shipMoved = true;
    state.moving = false;
    state.moveFrom = null;
    refreshLongest(state);
    log(state, `${state.players[state.current].name} moves a ship.`);
    pushMotion({ kind: "sail", from: fromKey, to: toKey, key: toKey });
    checkWin(state);
    return true;
  };

  const endTurn = (state) => {
    if (state.phase !== "actions" || !state.rolled || state.freeRoads || state.freeRails) return false;
    state.build = null;
    state.moving = false;
    state.offer = null;
    state.current = (state.current + 1) % state.players.length;
    state.showTrade = false;
    beginAnnouncedTurn(state);
    return true;
  };

  if (typeof document === "undefined") return;

  const openButton = document.querySelector("#open-catan");
  const shell = document.querySelector("#catan");
  const root = document.querySelector("#catan-root");
  const canvas = document.querySelector("#catan-canvas");
  if (!openButton || !shell || !root || !canvas) return;
  const ctx = canvas.getContext("2d");
  let state = null;
  let loopOn = false;
  let cache = null;
  let cacheKey = "";
  let viewZoom = 1;
  let viewPanX = 0;
  let viewPanY = 0;

  let uiStamp = "";
  let motions = [];
  let railFrame = [];
  const resetView = () => {
    viewZoom = 1;
    viewPanX = 0;
    viewPanY = 0;
    motions = [];
  };
  let fx = [];
  let fxStamp = "";
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const easeOutBack = (t) => {
    const c1 = 1.45;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  };
  const pushMotion = (item) => {
    motions.push({ ...item, at: performance.now() });
  };
  const motionT = (kind, key, ms = 520) => {
    const now = performance.now();
    for (let i = motions.length - 1; i >= 0; i -= 1) {
      const item = motions[i];
      if (item.kind !== kind || item.key !== key) continue;
      const t = (now - item.at) / ms;
      return t < 1 ? t : null;
    }
    return null;
  };

  const esc = (value) => String(value).replace(/[&<>"]/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;",
  }[ch]));

  const menuState = () => ({
    phase: "menu", count: 0, seats: [], rules: false, board: null, log: [], players: [],
  });

  const fitCanvas = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cacheKey = "";
  };

  const layoutOf = (fitted = false) => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    const play = !!(state && state.board);
    const narrow = w < 900;
    const count = play ? state.players.length : 0;
    const left = play && !narrow ? 236 : 0;
    const right = play && !narrow ? 236 : 0;
    const top = play && !narrow ? 124 : 0;
    const bottom = play ? (narrow ? Math.min(h * 0.4, 340) : (count > 2 ? 136 : 20)) : 0;
    const vw = w - left - right;
    const vh = h - top - bottom;
    if (!play) return { w, h, vw, vh, size: 34, ox: w / 2, oy: h / 2 };
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const hex of state.board.hexes) {
      const point = hexToPixel(hex.q, hex.r, 1);
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minY = Math.min(minY, point.y);
      maxY = Math.max(maxY, point.y);
    }
    const base = Math.max(16, Math.min((vw - 28) / ((maxX - minX) + 2.5), (vh - 28) / ((maxY - minY) + 2.7)));
    const baseOx = left + (vw - (minX + maxX) * base) / 2;
    const baseOy = top + (vh - (minY + maxY) * base) / 2;
    const zoom = fitted ? 1 : viewZoom;
    const cx = left + vw / 2;
    const cy = top + vh / 2;
    const size = base * zoom;
    return {
      w, h, vw, vh, size, base, cx, cy,
      ox: cx + (baseOx - cx) * zoom + (fitted ? 0 : viewPanX),
      oy: cy + (baseOy - cy) * zoom + (fitted ? 0 : viewPanY),
    };
  };

  const centerOf = (hex, lay) => {
    const point = hexToPixel(hex.q, hex.r, lay.size);
    return { x: point.x + lay.ox, y: point.y + lay.oy };
  };

  const mapMid = (lay) => {
    let sx = 0;
    let sy = 0;
    for (const hex of state.board.hexes) {
      const point = centerOf(hex, lay);
      sx += point.x;
      sy += point.y;
    }
    const n = state.board.hexes.length || 1;
    return { x: sx / n, y: sy / n };
  };

  const vertexPixel = (key, lay) => {
    let x = 0;
    let y = 0;
    for (const hid of key.split(";")) {
      const [q, r] = parseId(hid);
      const point = hexToPixel(q, r, lay.size);
      x += point.x;
      y += point.y;
    }
    return { x: x / idsCount(key) + lay.ox, y: y / idsCount(key) + lay.oy };
  };

  const idsCount = (key) => key.split(";").length;

  const hexPath = (g, cx, cy, size) => {
    g.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI / 180) * (60 * i - 90);
      const x = cx + size * Math.cos(angle);
      const y = cy + size * Math.sin(angle);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  };

  const hash = (q, r, n) => {
    let x = Math.imul(q + 31, 374761393) ^ Math.imul(r + 17, 668265263) ^ Math.imul(n + 3, 1442695041);
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };

  const paintHex = (g, hex, lay) => {
    const { x, y } = centerOf(hex, lay);
    const size = lay.size * 0.98;
    hexPath(g, x, y, size);
    g.save();
    g.clip();
    const terrain = hex.terrain;
    if (terrain === "forest") {
      const grad = g.createLinearGradient(x, y - size, x, y + size);
      grad.addColorStop(0, "#245c30");
      grad.addColorStop(1, "#14361c");
      g.fillStyle = grad;
      g.fillRect(x - size, y - size, size * 2, size * 2);
      const trees = [];
      for (let i = 0; i < 16; i += 1) {
        trees.push({
          x: x + (hash(hex.q, hex.r, i) - 0.5) * size * 1.45,
          y: y + (hash(hex.q, hex.r, i + 30) - 0.5) * size * 1.35,
          s: size * (0.16 + hash(hex.q, hex.r, i + 60) * 0.14),
        });
      }
      trees.sort((a, b) => a.y - b.y);
      for (const tree of trees) {
        g.fillStyle = "#5a3a22";
        g.fillRect(tree.x - tree.s * 0.08, tree.y, tree.s * 0.16, tree.s * 0.42);
        g.fillStyle = "#1d4e2a";
        g.beginPath();
        g.arc(tree.x, tree.y - tree.s * 0.05, tree.s * 0.52, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#2f7d3e";
        g.beginPath();
        g.arc(tree.x - tree.s * 0.16, tree.y - tree.s * 0.16, tree.s * 0.34, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#49b85a";
        g.beginPath();
        g.arc(tree.x + tree.s * 0.12, tree.y - tree.s * 0.22, tree.s * 0.22, 0, Math.PI * 2);
        g.fill();
      }
    } else if (terrain === "field") {
      const grad = g.createLinearGradient(x, y - size, x, y + size);
      grad.addColorStop(0, "#e7c56a");
      grad.addColorStop(1, "#b8883a");
      g.fillStyle = grad;
      g.fillRect(x - size, y - size, size * 2, size * 2);
      for (let i = 0; i < 46; i += 1) {
        const sx = x + (hash(hex.q, hex.r, i) - 0.5) * size * 1.5;
        const sy = y + (hash(hex.q, hex.r, i + 80) - 0.42) * size * 1.35;
        g.strokeStyle = hash(hex.q, hex.r, i + 8) > 0.5 ? "#f6de8a" : "#c7963c";
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + size * 0.04, sy - size * 0.16);
        g.stroke();
        g.fillStyle = "#ffe7a2";
        g.beginPath();
        g.ellipse(sx + size * 0.04, sy - size * 0.17, size * 0.035, size * 0.055, 0.4, 0, Math.PI * 2);
        g.fill();
      }
    } else if (terrain === "pasture") {
      const grad = g.createRadialGradient(x, y - size * 0.2, size * 0.1, x, y, size);
      grad.addColorStop(0, "#b7e38a");
      grad.addColorStop(1, "#5f9a45");
      g.fillStyle = grad;
      g.fillRect(x - size, y - size, size * 2, size * 2);
      g.strokeStyle = "rgba(255,255,255,0.18)";
      for (let i = 0; i < 8; i += 1) {
        g.beginPath();
        g.arc(x + (hash(hex.q, hex.r, i) - 0.5) * size, y + (hash(hex.q, hex.r, i + 9) - 0.5) * size, size * 0.08, 0, Math.PI);
        g.stroke();
      }
      const sheepCount = 3 + Math.floor(hash(hex.q, hex.r, 4) * 3);
      for (let i = 0; i < sheepCount; i += 1) {
        const sx = x + (hash(hex.q, hex.r, 100 + i) - 0.5) * size * 1.15;
        const sy = y + (hash(hex.q, hex.r, 140 + i) - 0.45) * size * 1.05;
        const flip = hash(hex.q, hex.r, 180 + i) > 0.5 ? 1 : -1;
        g.fillStyle = "#f7f4ee";
        g.beginPath();
        g.ellipse(sx, sy, size * 0.14, size * 0.09, 0, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.arc(sx + flip * size * 0.12, sy - size * 0.02, size * 0.055, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#2a241c";
        g.beginPath();
        g.arc(sx + flip * size * 0.15, sy - size * 0.03, size * 0.012, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "#d9d3c8";
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(sx - size * 0.06, sy + size * 0.07);
        g.lineTo(sx - size * 0.06, sy + size * 0.13);
        g.moveTo(sx + size * 0.05, sy + size * 0.07);
        g.lineTo(sx + size * 0.05, sy + size * 0.13);
        g.stroke();
      }
    } else if (terrain === "hill") {
      const grad = g.createLinearGradient(x, y - size, x, y + size);
      grad.addColorStop(0, "#d48462");
      grad.addColorStop(1, "#8d4332");
      g.fillStyle = grad;
      g.fillRect(x - size, y - size, size * 2, size * 2);
      for (let row = -3; row <= 3; row += 1) {
        g.strokeStyle = row % 2 ? "rgba(90, 36, 24, 0.35)" : "rgba(255, 214, 186, 0.28)";
        g.lineWidth = size * 0.08;
        g.beginPath();
        const yy = y + row * size * 0.22;
        g.moveTo(x - size, yy);
        g.bezierCurveTo(x - size * 0.3, yy - size * 0.06, x + size * 0.2, yy + size * 0.06, x + size, yy);
        g.stroke();
      }
    } else if (terrain === "mountain") {
      const grad = g.createLinearGradient(x, y - size, x, y + size);
      grad.addColorStop(0, "#aeb6c0");
      grad.addColorStop(1, "#66717c");
      g.fillStyle = grad;
      g.fillRect(x - size, y - size, size * 2, size * 2);
      const peaks = [[-0.28, 0.2, 0.42], [0.05, 0.28, 0.55], [0.32, 0.16, 0.36]];
      for (const [px, base, ph] of peaks) {
        g.fillStyle = "#8b95a1";
        g.beginPath();
        g.moveTo(x + size * px - size * 0.28, y + size * base);
        g.lineTo(x + size * px, y + size * base - size * ph);
        g.lineTo(x + size * px + size * 0.28, y + size * base);
        g.fill();
        g.fillStyle = "#f4f7fb";
        g.beginPath();
        g.moveTo(x + size * px - size * 0.1, y + size * base - size * ph * 0.62);
        g.lineTo(x + size * px, y + size * base - size * ph);
        g.lineTo(x + size * px + size * 0.1, y + size * base - size * ph * 0.62);
        g.fill();
      }
    } else if (terrain === "desert") {
      const grad = g.createLinearGradient(x - size, y, x + size, y);
      grad.addColorStop(0, "#e7c98a");
      grad.addColorStop(1, "#c4924e");
      g.fillStyle = grad;
      g.fillRect(x - size, y - size, size * 2, size * 2);
      g.strokeStyle = "rgba(255, 236, 196, 0.45)";
      g.lineWidth = size * 0.07;
      for (let i = 0; i < 4; i += 1) {
        g.beginPath();
        g.arc(x, y + size * (0.55 - i * 0.28), size * (0.95 - i * 0.12), Math.PI * 1.05, Math.PI * 1.95);
        g.stroke();
      }
    } else if (terrain === "gold") {
      g.fillStyle = "#3a342c";
      g.fillRect(x - size, y - size, size * 2, size * 2);
      g.strokeStyle = "#8a7044";
      g.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        g.beginPath();
        g.moveTo(x - size * 0.6, y + (i - 2) * size * 0.18);
        g.lineTo(x + size * 0.7, y + (i - 2.4) * size * 0.16);
        g.stroke();
      }
      for (let i = 0; i < 7; i += 1) {
        const nx = x + (hash(hex.q, hex.r, i) - 0.5) * size * 1.2;
        const ny = y + (hash(hex.q, hex.r, i + 11) - 0.5) * size * 1.1;
        g.fillStyle = i % 2 ? "#f0d56a" : "#c4962e";
        g.beginPath();
        g.ellipse(nx, ny, size * 0.07, size * 0.05, hash(hex.q, hex.r, i) * 2, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      const grad = g.createLinearGradient(x, y - size, x, y + size);
      grad.addColorStop(0, "#3c92c4");
      grad.addColorStop(1, "#1a5e92");
      g.fillStyle = grad;
      g.fillRect(x - size, y - size, size * 2, size * 2);
      let landX = 0;
      let landY = 0;
      let landN = 0;
      for (const [dq, dr] of DIRS) {
        const nb = state.board.hexById.get(id(hex.q + dq, hex.r + dr));
        if (nb && nb.terrain !== "sea") {
          const point = centerOf(nb, lay);
          landX += point.x;
          landY += point.y;
          landN += 1;
        }
      }
      if (landN) {
        const shore = g.createLinearGradient(x, y, landX / landN, landY / landN);
        shore.addColorStop(0, "rgba(255,255,255,0)");
        shore.addColorStop(1, "rgba(168, 214, 196, 0.35)");
        g.fillStyle = shore;
        g.fillRect(x - size, y - size, size * 2, size * 2);
      }
      g.strokeStyle = "rgba(255,255,255,0.28)";
      g.lineWidth = 1.3;
      for (let i = 0; i < 3; i += 1) {
        const yy = y - size * 0.25 + i * size * 0.22;
        g.beginPath();
        g.moveTo(x - size * 0.55, yy);
        g.quadraticCurveTo(x - size * 0.2, yy - size * 0.08, x + size * 0.1, yy);
        g.quadraticCurveTo(x + size * 0.35, yy + size * 0.08, x + size * 0.6, yy);
        g.stroke();
      }
    }
    g.restore();
    hexPath(g, x, y, size);
    g.lineWidth = 1.6;
    g.strokeStyle = "rgba(12, 24, 18, 0.82)";
    g.stroke();
  };

  const ensureCache = (lay) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const key = `${lay.size.toFixed(2)}|${lay.ox.toFixed(1)}|${lay.oy.toFixed(1)}|${lay.w}|${lay.h}|${state.board.hexes.length}`;
    if (cache && cacheKey === key) return;
    cacheKey = key;
    cache = document.createElement("canvas");
    cache.width = canvas.width;
    cache.height = canvas.height;
    const g = cache.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const hex of state.board.hexes) paintHex(g, hex, lay);
  };

  const drawToken = (g, hex, lay, scale = 1) => {
    if (hex.number == null) return;
    const { x, y } = centerOf(hex, lay);
    const radius = lay.size * 0.27;
    const cy = y - lay.size * 0.02;
    g.save();
    g.translate(x, cy);
    g.scale(scale, scale);
    if (scale > 1.08) {
      g.shadowColor = "rgba(255, 236, 190, 0.95)";
      g.shadowBlur = 18;
    }
    g.beginPath();
    g.arc(0, 0, radius, 0, Math.PI * 2);
    g.fillStyle = "#f6f0e2";
    g.fill();
    g.shadowBlur = 0;
    g.lineWidth = 2;
    g.strokeStyle = hex.number === 6 || hex.number === 8 ? "#c8392e" : "#6b5438";
    g.stroke();
    g.fillStyle = hex.number === 6 || hex.number === 8 ? "#c8392e" : "#2a241c";
    g.font = `700 ${Math.max(12, Math.round(radius * 0.95))}px Rajdhani, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(hex.number), 0, -radius * 0.12);
    const count = PIPS[hex.number] || 0;
    const dot = Math.max(1.6, radius * 0.1);
    for (let i = 0; i < count; i += 1) {
      const dx = (i - (count - 1) / 2) * dot * 2.35;
      g.beginPath();
      g.arc(dx, radius * 0.42, dot, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  };

  const numberGrow = (age) => {
    if (age < 160) return 1;
    if (age < 700) {
      const t = (age - 160) / 540;
      return 1 + 0.9 * (1 - (1 - t) * (1 - t));
    }
    if (age < 1500) return 1.9;
    if (age < 2100) return 1.9 - 0.9 * ((age - 1500) / 600);
    return 1;
  };

  const CARD_FILL = { wood: "#2f6a32", brick: "#a34b38", wheat: "#e0b84a", sheep: "#7fbf5a", ore: "#8d97a3" };
  const CARD_INK = { wood: "#f4f1ea", brick: "#f4f1ea", wheat: "#2a2110", sheep: "#14210f", ore: "#1b1e22" };
  const PAY_HOLD = 1100;
  const PAY_FLY = 780;

  const drawPayCard = (g, x, y, res, scale, alpha, ownerColor) => {
    g.save();
    g.globalAlpha = Math.max(0, Math.min(1, alpha));
    g.translate(x, y);
    g.scale(scale, scale);
    g.shadowColor = "rgba(0, 0, 0, 0.45)";
    g.shadowBlur = 16;
    g.shadowOffsetY = 8;
    g.fillStyle = "#1a120c";
    g.beginPath();
    g.roundRect(-26, -36, 52, 72, 10);
    g.fill();
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    g.fillStyle = CARD_FILL[res] || "#f6f0e2";
    g.strokeStyle = "#fff6e4";
    g.lineWidth = 2.5;
    g.beginPath();
    g.roundRect(-22, -32, 44, 64, 8);
    g.fill();
    g.stroke();
    g.fillStyle = CARD_INK[res] || "#1a120c";
    g.font = "800 13px Rajdhani, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(LABEL[res] || res, 0, ownerColor ? -6 : 0);
    if (ownerColor) {
      g.fillStyle = ownerColor;
      g.strokeStyle = "#1a120c";
      g.lineWidth = 1.5;
      g.beginPath();
      g.roundRect(-16, 12, 32, 12, 4);
      g.fill();
      g.stroke();
    }
    g.restore();
  };

  const seatPoint = (pid) => {
    const spot = ["tl", "tr", "bl", "br"][pid];
    const el = root.querySelector(`.wood-${spot}`);
    const box = canvas.getBoundingClientRect();
    if (el) {
      const r = el.getBoundingClientRect();
      return {
        x: r.left + r.width / 2 - box.left,
        y: r.top + Math.min(r.height * 0.7, r.height - 24) - box.top,
      };
    }
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    return [
      { x: 120, y: 96 },
      { x: w - 120, y: 96 },
      { x: 120, y: h - 96 },
      { x: w - 120, y: h - 96 },
    ][pid] || { x: w / 2, y: h / 2 };
  };

  const drawHouse = (g, x, y, color, city, scale) => {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.lineJoin = "round";
    g.lineWidth = 1.15;
    g.strokeStyle = "#1a120c";
    g.fillStyle = "rgba(0,0,0,0.28)";
    g.beginPath();
    g.ellipse(1, 10, city ? 16 : 11, 3.2, 0, 0, Math.PI * 2);
    g.fill();
    const wall = (bx, by, bw, bh) => {
      g.fillStyle = "#f7f1e6";
      g.fillRect(bx, by, bw, bh);
      g.strokeRect(bx, by, bw, bh);
      g.fillStyle = color;
      g.fillRect(bx + 1, by + 1, bw - 2, 2.6);
    };
    const roof = (x1, peakX, x2, baseY, peakY) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(x1, baseY);
      g.lineTo(peakX, peakY);
      g.lineTo(x2, baseY);
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = "rgba(255,255,255,0.55)";
      g.beginPath();
      g.moveTo(peakX, peakY + 1.5);
      g.lineTo(x1 + (peakX - x1) * 0.45, baseY + (peakY - baseY) * 0.45);
      g.stroke();
      g.strokeStyle = "#1a120c";
    };
    if (city) {
      wall(-14, 0, 12, 10);
      wall(-4, -5, 16, 15);
      roof(-16, -8, 0, 0, -11);
      roof(-6, 4, 14, -5, -17);
      g.fillStyle = "#5c3a22";
      g.fillRect(8, -19, 2.6, 4);
      g.strokeRect(8, -19, 2.6, 4);
      g.fillStyle = "#9fd7ff";
      g.fillRect(-11, 2, 3.2, 3.2);
      g.strokeRect(-11, 2, 3.2, 3.2);
      g.fillRect(1, -1, 3.2, 3.2);
      g.strokeRect(1, -1, 3.2, 3.2);
      g.fillRect(6.5, -1, 3.2, 3.2);
      g.strokeRect(6.5, -1, 3.2, 3.2);
      g.fillStyle = "#4a2c16";
      g.fillRect(2.2, 4, 3.4, 6);
      g.strokeRect(2.2, 4, 3.4, 6);
    } else {
      wall(-8, 0, 16, 10);
      roof(-10, 0, 10, 0, -12);
      g.fillStyle = "#9fd7ff";
      g.fillRect(-5, 2, 3.2, 3.2);
      g.strokeRect(-5, 2, 3.2, 3.2);
      g.fillStyle = "#4a2c16";
      g.fillRect(1.5, 4, 3.4, 6);
      g.strokeRect(1.5, 4, 3.4, 6);
    }
    g.restore();
  };

  const drawTower = (g, x, y, color, scale) => {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.fillStyle = "#8d877e";
    g.strokeStyle = "#1a120c";
    g.lineWidth = 1.3;
    g.fillRect(-5, -6, 10, 16);
    g.strokeRect(-5, -6, 10, 16);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-7, -6);
    g.lineTo(0, -16);
    g.lineTo(7, -6);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  };

  const drawShipMark = (g, x, y, rot, color, size) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = color;
    g.strokeStyle = "#1a120c";
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(0, 0, size * 0.2, size * 0.075, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#f4f1ea";
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -size * 0.2);
    g.lineTo(size * 0.12, -size * 0.02);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  };

  const pointerMode = () => {
    if (!state || state.gate || state.phase === "gate" || state.phase === "announce" || state.phase === "pay" || state.rolling || state.phase === "win") return "none";
    if (state.phase === "house" || (state.phase === "actions" && (state.build === "house" || state.build === "city" || state.build === "main" || state.build === "stop"))) return "vertex";
    if (state.phase === "road" || state.freeRoads > 0 || state.freeRails > 0 || (state.phase === "actions" && (state.build === "road" || state.build === "ship" || state.build === "rail")) || state.moving) return "edge";
    if (state.phase === "curse" || (state.phase === "actions" && state.build === "tower")) return "hex";
    return "none";
  };

  const railBeside = (size) => Math.max(11, size * 0.3);

  const pickAt = (x, y, lay) => {
    const mode = pointerMode();
    if (mode === "vertex") {
      let best = null;
      let bestD = lay.size * 0.48;
      for (const vertex of state.board.vertices.values()) {
        const point = vertexPixel(vertex.key, lay);
        const dist = Math.hypot(point.x - x, point.y - y);
        if (dist < bestD) {
          bestD = dist;
          best = vertex.key;
        }
      }
      return { kind: "vertex", key: best };
    }
    if (mode === "edge") {
      const laying = state && (state.build === "rail" || state.freeRails > 0);
      let best = null;
      let bestD = lay.size * (laying ? 0.46 : 0.28);
      for (const edge of state.board.edges.values()) {
        const a = vertexPixel(edge.verts[0], lay);
        const b = vertexPixel(edge.verts[1], lay);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const l2 = dx * dx + dy * dy || 1;
        const measure = (ox, oy) => {
          let t = ((x - ox) * dx + (y - oy) * dy) / l2;
          t = Math.max(0, Math.min(1, t));
          return Math.hypot(x - (ox + t * dx), y - (oy + t * dy));
        };
        let dist = measure(a.x, a.y);
        if (laying && edge.road != null) {
          const off = railBeside(lay.size);
          dist = Math.min(dist, measure(a.x + (-dy / len) * off, a.y + (dx / len) * off));
        }
        if (dist < bestD) {
          bestD = dist;
          best = edge.key;
        }
      }
      return { kind: "edge", key: best };
    }
    if (mode === "hex") {
      const q = ((Math.sqrt(3) / 3) * (x - lay.ox) - (1 / 3) * (y - lay.oy)) / lay.size;
      const r = ((2 / 3) * (y - lay.oy)) / lay.size;
      const [rq, rr] = axialRound(q, r);
      const hex = state.board.hexById.get(id(rq, rr));
      return { kind: "hex", key: hex ? id(hex.q, hex.r) : null };
    }
    return { kind: "none", key: null };
  };

  const drawRoad = (g, x1, y1, x2, y2, color, size) => {
    g.save();
    g.lineCap = "round";
    g.strokeStyle = "#2a1a10";
    g.lineWidth = Math.max(8, size * 0.24);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    g.strokeStyle = color;
    g.lineWidth = Math.max(4.6, size * 0.14);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    g.strokeStyle = "rgba(255,248,230,0.55)";
    g.lineWidth = Math.max(1.2, size * 0.035);
    g.setLineDash([Math.max(3, size * 0.1), Math.max(4, size * 0.14)]);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    g.restore();
  };

  const strokePoly = (g, pts) => {
    if (pts.length < 2) return;
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i].x, pts[i].y);
    g.stroke();
  };

  const sideRails = (pts, gauge) => {
    const left = [];
    const right = [];
    for (let i = 0; i < pts.length; i += 1) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      let ix = pts[i].x - prev.x;
      let iy = pts[i].y - prev.y;
      let ox = next.x - pts[i].x;
      let oy = next.y - pts[i].y;
      if (i === 0) { ix = ox; iy = oy; }
      if (i === pts.length - 1) { ox = ix; oy = iy; }
      const il = Math.hypot(ix, iy) || 1;
      const ol = Math.hypot(ox, oy) || 1;
      ix /= il; iy /= il; ox /= ol; oy /= ol;
      let tx = ix + ox;
      let ty = iy + oy;
      let tl = Math.hypot(tx, ty);
      if (tl < 0.18) { tx = -iy; ty = ix; tl = 1; }
      tx /= tl; ty /= tl;
      let nx = -ty;
      let ny = tx;
      const inx = -iy;
      const iny = ix;
      if (nx * inx + ny * iny < 0) { nx = -nx; ny = -ny; }
      const align = Math.abs(nx * inx + ny * iny);
      const scale = Math.min(1.7, 1 / Math.max(0.58, align));
      left.push({ x: pts[i].x + nx * gauge * scale, y: pts[i].y + ny * gauge * scale });
      right.push({ x: pts[i].x - nx * gauge * scale, y: pts[i].y - ny * gauge * scale });
    }
    return [left, right];
  };

  const drawTrack = (g, pts, size) => {
    if (!pts || pts.length < 2) return;
    g.save();
    g.lineCap = "round";
    g.lineJoin = "round";
    g.strokeStyle = "rgba(12, 9, 6, 0.4)";
    g.lineWidth = Math.max(8, size * 0.2);
    strokePoly(g, pts);
    g.strokeStyle = "#4a433c";
    g.lineWidth = Math.max(5.5, size * 0.13);
    strokePoly(g, pts);
    g.strokeStyle = "#6d6256";
    g.lineWidth = Math.max(3.2, size * 0.07);
    strokePoly(g, pts);
    const gauge = Math.max(3.4, size * 0.072);
    const sleeperW = Math.max(2.1, size * 0.04);
    const sleeperH = gauge * 2.55;
    const step = Math.max(7, size * 0.15);
    let acc = step * 0.5;
    for (let i = 1; i < pts.length; i += 1) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      const len = Math.hypot(dx, dy) || 1;
      let d = step - acc;
      while (d < len) {
        const x = pts[i - 1].x + (dx * d) / len;
        const y = pts[i - 1].y + (dy * d) / len;
        g.save();
        g.translate(x, y);
        g.rotate(Math.atan2(dy, dx));
        g.fillStyle = "#7a5130";
        g.fillRect(-sleeperW / 2, -sleeperH / 2, sleeperW, sleeperH);
        g.fillStyle = "rgba(255, 220, 170, 0.28)";
        g.fillRect(-sleeperW / 2, -sleeperH / 2, sleeperW, sleeperH * 0.28);
        g.restore();
        d += step;
      }
      acc = (acc + len) % step;
    }
    const [left, right] = sideRails(pts, gauge);
    g.strokeStyle = "#6f6a62";
    g.lineWidth = Math.max(2.1, size * 0.04);
    strokePoly(g, left);
    strokePoly(g, right);
    g.strokeStyle = "#f4f0e6";
    g.lineWidth = Math.max(1.15, size * 0.02);
    strokePoly(g, left);
    strokePoly(g, right);
    g.strokeStyle = "rgba(255,255,255,0.55)";
    g.lineWidth = Math.max(0.6, size * 0.012);
    strokePoly(g, left);
    g.fillStyle = "#c7bfb2";
    g.strokeStyle = "#5e584f";
    g.lineWidth = 0.8;
    for (let i = 1; i < pts.length - 1; i += 1) {
      g.beginPath();
      g.arc(pts[i].x, pts[i].y, Math.max(1.45, size * 0.026), 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.restore();
  };

  const railPaths = (edges) => {
    const unused = new Set(edges.map((edge) => edge.key));
    const byVert = new Map();
    for (const edge of edges) {
      for (const vert of edge.verts) {
        const list = byVert.get(vert) || [];
        list.push(edge);
        byVert.set(vert, list);
      }
    }
    const degree = (vert) => (byVert.get(vert) || []).filter((edge) => unused.has(edge.key)).length;
    const paths = [];
    while (unused.size) {
      let start = null;
      for (const edge of edges) {
        if (!unused.has(edge.key)) continue;
        for (const vert of edge.verts) {
          if (degree(vert) === 1) start = vert;
        }
      }
      if (start == null) {
        const edge = edges.find((item) => unused.has(item.key));
        start = edge.verts[0];
      }
      const path = [start];
      let cur = start;
      let guard = 0;
      while (guard < edges.length + 2) {
        guard += 1;
        const next = (byVert.get(cur) || []).find((edge) => unused.has(edge.key));
        if (!next) break;
        unused.delete(next.key);
        cur = next.verts[0] === cur ? next.verts[1] : next.verts[0];
        path.push(cur);
      }
      if (path.length < 2) break;
      paths.push(path);
    }
    return paths;
  };

  const railCenterline = (keys, lay, reduce) => {
    const raw = keys.map((key) => {
      const point = vertexPixel(key, lay);
      const vertex = state.board.vertices.get(key);
      return { x: point.x, y: point.y, station: !!(vertex && vertex.station), key };
    });
    if (raw.length >= 2) {
      const ends = keys.length === 2 ? [0] : [0, keys.length - 2];
      for (const index of ends) {
        const edge = state.board.edges.get(edgeKey(keys[index], keys[index + 1]));
        if (!edge) continue;
        const grown = motionT("rail", edge.key, 440);
        if (grown == null || reduce) continue;
        const u = easeOut(grown);
        const from = edge.verts[0] === keys[index] ? index : index + 1;
        const to = from === index ? index + 1 : index;
        raw[to].x = raw[from].x + (raw[to].x - raw[from].x) * u;
        raw[to].y = raw[from].y + (raw[to].y - raw[from].y) * u;
      }
    }
    const offDist = railBeside(lay.size);
    const segs = [];
    for (let i = 0; i < keys.length - 1; i += 1) {
      const edge = state.board.edges.get(edgeKey(keys[i], keys[i + 1]));
      const a = raw[i];
      const b = raw[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const beside = !!(edge && edge.road != null);
      const off = beside ? offDist : 0;
      const color = edge && edge.rail != null ? state.players[edge.rail].color : "#e7e2d6";
      const nx = -dy / len;
      const ny = dx / len;
      segs.push({
        ax: a.x, ay: a.y, bx: b.x, by: b.y,
        a: { x: a.x + nx * off, y: a.y + ny * off },
        b: { x: b.x + nx * off, y: b.y + ny * off },
        beside, color, nx, ny, off,
        stationA: a.station, stationB: b.station, keyA: a.key, keyB: b.key,
      });
    }
    if (!segs.length) return [];
    const pts = [];
    const add = (p, station, key, color) => {
      const last = pts[pts.length - 1];
      if (last && Math.hypot(last.x - p.x, last.y - p.y) < 0.8) {
        if (station) last.station = true;
        if (key) last.key = key;
        return;
      }
      pts.push({ x: p.x, y: p.y, station: !!station, key, color });
    };
    const miter = (s0, s1) => {
      const d0x = s0.b.x - s0.a.x;
      const d0y = s0.b.y - s0.a.y;
      const d1x = s1.b.x - s1.a.x;
      const d1y = s1.b.y - s1.a.y;
      const det = d0x * d1y - d0y * d1x;
      const mid = { x: (s0.b.x + s1.a.x) / 2, y: (s0.b.y + s1.a.y) / 2 };
      if (Math.abs(det) < 0.001) return mid;
      const t = ((s1.a.x - s0.a.x) * d1y - (s1.a.y - s0.a.y) * d1x) / det;
      const hit = { x: s0.a.x + d0x * t, y: s0.a.y + d0y * t };
      if (Math.hypot(hit.x - mid.x, hit.y - mid.y) > lay.size * 0.45) return mid;
      return hit;
    };
    const at = (seg, t) => ({
      x: seg.ax + (seg.bx - seg.ax) * t + seg.nx * seg.off,
      y: seg.ay + (seg.by - seg.ay) * t + seg.ny * seg.off,
    });
    for (let i = 0; i < segs.length; i += 1) {
      const seg = segs[i];
      const prev = segs[i - 1];
      const next = segs[i + 1];
      const joinPrev = !!(prev && prev.beside && seg.beside);
      const joinNext = !!(next && next.beside && seg.beside);
      const start = joinPrev ? miter(prev, seg) : { x: seg.ax, y: seg.ay };
      add(start, seg.stationA, seg.keyA, seg.color);
      if (seg.beside && !(joinPrev && joinNext)) {
        if (!joinPrev) add(at(seg, 0.34), false, seg.keyA, seg.color);
        add(at(seg, 0.5), false, null, seg.color);
        if (!joinNext) add(at(seg, 0.66), false, seg.keyB, seg.color);
      }
      if (!next) add({ x: seg.bx, y: seg.by }, seg.stationB, seg.keyB, seg.color);
    }
    return pts;
  };

  const collectRailLines = (lay, reduce) => {
    const lines = [];
    if (!state || !state.board) return lines;
    for (const net of railNetworks(state)) {
      for (const keys of railPaths(net.edges)) {
        const pts = railCenterline(keys, lay, reduce);
        if (pts.length >= 2) lines.push(pts);
      }
    }
    return lines;
  };

  const railGuide = (edge, lay) => {
    const a = vertexPixel(edge.verts[0], lay);
    const b = vertexPixel(edge.verts[1], lay);
    if (edge.road == null) return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const off = railBeside(lay.size);
    let sign = 1;
    let best = 0;
    for (const line of railFrame) {
      for (const vk of edge.verts) {
        const raw = vertexPixel(vk, lay);
        for (const point of line) {
          if (point.key !== vk) continue;
          const dot = (point.x - raw.x) * nx + (point.y - raw.y) * ny;
          if (Math.abs(dot) > Math.abs(best)) best = dot;
        }
      }
    }
    if (Math.abs(best) > 1) sign = best > 0 ? 1 : -1;
    return {
      x1: a.x + nx * off * sign,
      y1: a.y + ny * off * sign,
      x2: b.x + nx * off * sign,
      y2: b.y + ny * off * sign,
    };
  };

  const drawRail = (g, x1, y1, x2, y2, color, size, beside) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const off = beside ? railBeside(size) : 0;
    drawTrack(g, [
      { x: x1 + (-dy / len) * off, y: y1 + (dx / len) * off, color },
      { x: x2 + (-dy / len) * off, y: y2 + (dx / len) * off, color },
    ], size);
  };

  const drawStation = (g, x, y, color, main, scale) => {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.lineJoin = "round";
    g.strokeStyle = "#1a120c";
    g.lineWidth = 1.15;
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.beginPath();
    g.ellipse(0, 10, main ? 12 : 9, 3, 0, 0, Math.PI * 2);
    g.fill();
    const pw = main ? 22 : 16;
    g.fillStyle = "#d9d0be";
    g.fillRect(-pw / 2, 3, pw, 6);
    g.strokeRect(-pw / 2, 3, pw, 6);
    g.fillStyle = "#efe8da";
    g.fillRect(-pw / 2, 3, pw, 1.6);
    const bw = main ? 11 : 8;
    const bh = main ? 10 : 7;
    g.fillStyle = "#8d6a45";
    g.fillRect(-bw / 2, 3 - bh, bw, bh);
    g.strokeRect(-bw / 2, 3 - bh, bw, bh);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-bw / 2 - 3, 3 - bh);
    g.lineTo(0, 3 - bh - (main ? 12 : 8));
    g.lineTo(bw / 2 + 3, 3 - bh);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.5)";
    g.beginPath();
    g.moveTo(0, 3 - bh - (main ? 10 : 6));
    g.lineTo(-bw / 4, 3 - bh - 1);
    g.stroke();
    g.strokeStyle = "#1a120c";
    if (main) {
      g.fillStyle = "#f7f1e6";
      g.beginPath();
      g.arc(0, -10, 3.4, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(0, -10);
      g.lineTo(0, -12.4);
      g.moveTo(0, -10);
      g.lineTo(1.7, -9);
      g.stroke();
    }
    g.fillStyle = "#9fd7ff";
    g.fillRect(-2.2, -3, 4.4, 3.2);
    g.strokeRect(-2.2, -3, 4.4, 3.2);
    g.restore();
  };

  const drawJoined = (g, x, y, color, city, main, scale) => {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.lineJoin = "round";
    g.lineWidth = 1.15;
    g.strokeStyle = "#1a120c";
    g.fillStyle = "rgba(0,0,0,0.28)";
    g.beginPath();
    g.ellipse(1, 12, main || city ? 16 : 14, 3.2, 0, 0, Math.PI * 2);
    g.fill();
    const platW = main ? 32 : 28;
    g.fillStyle = "#d7cebb";
    g.fillRect(-platW / 2, 6, platW, 5.5);
    g.strokeRect(-platW / 2, 6, platW, 5.5);
    g.fillStyle = "#efe8da";
    g.fillRect(-platW / 2, 6, platW, 1.6);
    const hw = city ? 14 : 12;
    const hh = city ? 15 : 12;
    const hx = -platW / 2 + 1;
    g.fillStyle = "#f7f1e6";
    g.fillRect(hx, 6 - hh, hw, hh);
    g.strokeRect(hx, 6 - hh, hw, hh);
    g.fillStyle = color;
    g.fillRect(hx + 1.2, 7 - hh, hw - 2.4, 2.5);
    g.beginPath();
    g.moveTo(hx - 2, 6 - hh);
    g.lineTo(hx + hw / 2, 6 - hh - (city ? 10 : 8));
    g.lineTo(hx + hw + 2, 6 - hh);
    g.closePath();
    g.fill();
    g.stroke();
    const sw = main ? 13 : 10;
    const sh = main ? 11 : 8;
    const sx = hx + hw - 3;
    g.fillStyle = "#8d6a45";
    g.fillRect(sx, 6 - sh, sw, sh);
    g.strokeRect(sx, 6 - sh, sw, sh);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(sx - 1.5, 6 - sh);
    g.lineTo(sx + sw / 2, 6 - sh - (main ? 10 : 6));
    g.lineTo(sx + sw + 1.5, 6 - sh);
    g.closePath();
    g.fill();
    g.stroke();
    if (main) {
      g.fillStyle = "#f7f1e6";
      g.beginPath();
      g.arc(sx + sw / 2, 5 - sh, 2.7, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(sx + sw / 2, 5 - sh);
      g.lineTo(sx + sw / 2, 3.2 - sh);
      g.moveTo(sx + sw / 2, 5 - sh);
      g.lineTo(sx + sw / 2 + 1.5, 5.6 - sh);
      g.stroke();
    }
    g.fillStyle = "#4a2c16";
    g.fillRect(hx + 3.2, 1.2, 3.2, 4.8);
    g.strokeRect(hx + 3.2, 1.2, 3.2, 4.8);
    g.fillStyle = "#9fd7ff";
    g.fillRect(sx + sw * 0.28, 7 - sh, 3.4, 2.8);
    g.strokeRect(sx + sw * 0.28, 7 - sh, 3.4, 2.8);
    g.restore();
  };

  const drawPerson = (g, x, y, color, s) => {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.fillStyle = color;
    g.strokeStyle = "#1a120c";
    g.lineWidth = 1.05;
    g.beginPath();
    g.ellipse(0, 1.4, 3.2, 4.6, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(0, -4.4, 2.55, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
  };

  const roundBox = (g, x, y, w, h, r) => {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  };

  const drawWheel = (g, x, y, spin, r) => {
    g.save();
    g.translate(x, y);
    g.rotate(spin);
    g.fillStyle = "#241910";
    g.strokeStyle = "#120c08";
    g.lineWidth = 0.55;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = "#d9c7a4";
    g.lineWidth = 0.45;
    g.beginPath();
    g.moveTo(-r * 0.72, 0);
    g.lineTo(r * 0.72, 0);
    g.moveTo(0, -r * 0.72);
    g.lineTo(0, r * 0.72);
    g.stroke();
    g.fillStyle = "#b08a45";
    g.beginPath();
    g.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };

  const drawLoco = (g, x, y, ang, color, s, spin, lamp) => {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.scale(s, s);
    g.lineJoin = "round";
    g.lineWidth = 0.7;
    g.strokeStyle = "#1a120c";
    g.fillStyle = "rgba(0,0,0,0.28)";
    g.beginPath();
    g.ellipse(1.2, 2.4, 11, 5.4, 0, 0, Math.PI * 2);
    g.fill();
    const axles = [6.5, 1.1, -4.4];
    for (const ax of axles) {
      drawWheel(g, ax, -4.7, spin, 1.7);
      drawWheel(g, ax, 4.7, spin, 1.7);
    }
    g.strokeStyle = "#8d8172";
    g.lineWidth = 0.85;
    for (const side of [-1, 1]) {
      const yy = side * 4.7 + Math.sin(spin) * 0.85;
      g.beginPath();
      g.moveTo(6.5, yy);
      g.lineTo(-4.4, yy);
      g.stroke();
    }
    g.fillStyle = "#2c2a27";
    roundBox(g, -0.6, -3.15, 10.1, 6.3, 2.4);
    g.fill();
    g.stroke();
    g.strokeStyle = "#b08a45";
    g.lineWidth = 0.7;
    for (const bx of [7.6, 4.2, 1.1]) {
      g.beginPath();
      g.moveTo(bx, -3.15);
      g.lineTo(bx, 3.15);
      g.stroke();
    }
    g.fillStyle = "#1b1917";
    g.strokeStyle = "#1a120c";
    g.lineWidth = 0.7;
    g.beginPath();
    g.arc(6.9, 0, 2.15, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = "#c6a15a";
    g.lineWidth = 0.8;
    g.beginPath();
    g.arc(6.9, 0, 2.15, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#3c3a36";
    g.beginPath();
    g.arc(6.9, 0, 1.05, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#7a5a2e";
    g.strokeStyle = "#1a120c";
    g.lineWidth = 0.6;
    g.beginPath();
    g.arc(2.5, 0, 1.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#f0d7a0";
    g.beginPath();
    g.arc(2.1, -0.45, 0.45, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = color;
    roundBox(g, -8.7, -4.55, 8.4, 9.1, 1.3);
    g.fill();
    g.stroke();
    g.fillStyle = "rgba(0,0,0,0.16)";
    g.fillRect(-7.6, -3.7, 6.2, 7.4);
    g.fillStyle = "#d7f1fb";
    g.fillRect(-7.5, -3.15, 2.15, 2.05);
    g.fillRect(-7.5, 1.05, 2.15, 2.05);
    g.strokeStyle = "#1a120c";
    g.strokeRect(-7.5, -3.15, 2.15, 2.05);
    g.strokeRect(-7.5, 1.05, 2.15, 2.05);
    g.fillStyle = "#8e2f2a";
    g.fillRect(9.3, -3.35, 1.55, 6.7);
    g.strokeRect(9.3, -3.35, 1.55, 6.7);
    g.fillStyle = "#d5d0c4";
    g.beginPath();
    g.arc(10.5, -2.15, 0.62, 0, Math.PI * 2);
    g.arc(10.5, 2.15, 0.62, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#2a241e";
    g.beginPath();
    g.moveTo(9.3, -2.5);
    g.lineTo(12.6, 0);
    g.lineTo(9.3, 2.5);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#ffe7a2";
    g.beginPath();
    g.arc(11.15, 0, 0.72, 0, Math.PI * 2);
    g.fill();
    if (lamp) {
      g.save();
      g.globalAlpha *= 0.28;
      g.fillStyle = "#fff3c4";
      g.beginPath();
      g.moveTo(12.2, -1.1);
      g.lineTo(21, -6.4);
      g.lineTo(21, 6.4);
      g.lineTo(12.2, 1.1);
      g.closePath();
      g.fill();
      g.restore();
    }
    g.restore();
  };

  const drawTender = (g, x, y, ang, color, s, spin) => {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.scale(s, s);
    g.lineWidth = 0.7;
    g.strokeStyle = "#1a120c";
    g.fillStyle = "rgba(0,0,0,0.22)";
    g.beginPath();
    g.ellipse(0, 1.8, 6.4, 4.2, 0, 0, Math.PI * 2);
    g.fill();
    drawWheel(g, -3.3, -4.15, spin, 1.35);
    drawWheel(g, 3.3, -4.15, spin, 1.35);
    drawWheel(g, -3.3, 4.15, spin, 1.35);
    drawWheel(g, 3.3, 4.15, spin, 1.35);
    g.fillStyle = "#3a332c";
    roundBox(g, -6.4, -3.55, 12.8, 7.1, 1.2);
    g.fill();
    g.stroke();
    g.fillStyle = color;
    g.fillRect(-6.4, -3.55, 12.8, 1.35);
    g.fillStyle = "#1a1714";
    g.beginPath();
    g.ellipse(-1.2, 0.35, 3.9, 2.15, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#2a2622";
    g.beginPath();
    g.arc(-2.4, 0.1, 1.15, 0, Math.PI * 2);
    g.arc(0.2, 0.7, 1.35, 0, Math.PI * 2);
    g.arc(-0.6, -0.5, 0.9, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#1a120c";
    g.beginPath();
    g.moveTo(6.4, 0);
    g.lineTo(7.7, 0);
    g.stroke();
    g.restore();
  };

  const drawWagon = (g, x, y, ang, color, s, spin, n) => {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.scale(s, s);
    g.lineWidth = 0.7;
    g.strokeStyle = "#1a120c";
    g.fillStyle = "rgba(0,0,0,0.22)";
    g.beginPath();
    g.ellipse(0, 1.8, 6.6, 4.3, 0, 0, Math.PI * 2);
    g.fill();
    drawWheel(g, -3.5, -4.2, spin, 1.32);
    drawWheel(g, 3.5, -4.2, spin, 1.32);
    drawWheel(g, -3.5, 4.2, spin, 1.32);
    drawWheel(g, 3.5, 4.2, spin, 1.32);
    g.fillStyle = n === 0 ? "#8c6844" : "#6a4a32";
    roundBox(g, -6.6, -3.65, 13.2, 7.3, 1.5);
    g.fill();
    g.stroke();
    g.fillStyle = color;
    g.fillRect(-6.6, -1.15, 13.2, 2.3);
    if (n === 0) {
      g.fillStyle = "#d7f1fb";
      for (const wx of [-4.3, -1.1, 2.1]) {
        g.fillRect(wx, -3.05, 2.15, 1.55);
        g.fillRect(wx, 1.45, 2.15, 1.55);
        g.strokeRect(wx, -3.05, 2.15, 1.55);
        g.strokeRect(wx, 1.45, 2.15, 1.55);
      }
    } else {
      g.fillStyle = "#c45c32";
      g.fillRect(-4.6, -3.05, 3.3, 1.7);
      g.strokeRect(-4.6, -3.05, 3.3, 1.7);
      g.fillStyle = "#d7b15a";
      g.fillRect(-0.8, -3.15, 2.5, 1.85);
      g.strokeRect(-0.8, -3.15, 2.5, 1.85);
      g.fillStyle = "#8d6a3a";
      g.beginPath();
      g.ellipse(3.5, 2.15, 1.7, 1.15, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.strokeStyle = "#1a120c";
    g.beginPath();
    g.moveTo(6.6, 0);
    g.lineTo(7.8, 0);
    g.moveTo(-6.6, 0);
    g.lineTo(-7.8, 0);
    g.stroke();
    g.restore();
  };

  const drawSteam = (g, x, y, ang, s, now, amount) => {
    if (amount < 0.04) return;
    const sx = x + Math.cos(ang) * 6.9 * s;
    const sy = y + Math.sin(ang) * 6.9 * s;
    const back = ang + Math.PI;
    const side = ang + Math.PI / 2;
    for (let i = 0; i < 5; i += 1) {
      const age = ((now / 560) + i * 0.2) % 1;
      const drift = age * (8 + 18 * s);
      const sway = Math.sin(now / 240 + i * 1.7) * age * (2.4 + s);
      const px = sx + Math.cos(back) * drift + Math.cos(side) * sway;
      const py = sy + Math.sin(back) * drift + Math.sin(side) * sway;
      const r = (1.15 + age * 3.6) * Math.max(0.75, s);
      g.fillStyle = i % 2 ? "#f7f5f1" : "#d5dee4";
      g.globalAlpha = (1 - age) * 0.22 * amount;
      g.beginPath();
      g.arc(px, py, r * 1.65, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = (1 - age) * 0.62 * amount;
      g.beginPath();
      g.arc(px, py, r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  };

  const roadFromHex = (state, hex) => {
    const hid = id(hex.q, hex.r);
    for (const edge of state.board.edges.values()) {
      if (edge.road == null) continue;
      if (edge.hexes[0] === hid || edge.hexes[1] === hid) return edge;
    }
    return null;
  };

  const drawLife = (g, lay, now, reduce) => {
    if (!state || !state.board) return;
    const scale = Math.max(0.8, lay.size / 36);
    for (const vertex of state.board.vertices.values()) {
      if (vertex.owner == null) continue;
      const point = vertexPixel(vertex.key, lay);
      let h = 0;
      for (let i = 0; i < vertex.key.length; i += 1) h = (h * 33 + vertex.key.charCodeAt(i)) >>> 0;
      const ang = ((h % 360) * Math.PI) / 180;
      const bob = reduce ? 0 : Math.sin(now / 520 + h) * 1.1;
      drawPerson(
        g,
        point.x + Math.cos(ang) * lay.size * 0.2,
        point.y + Math.sin(ang) * lay.size * 0.2 + bob,
        state.players[vertex.owner].color,
        scale
      );
    }
    for (const edge of state.board.edges.values()) {
      if (edge.road == null) continue;
      let h = 0;
      for (let i = 0; i < edge.key.length; i += 1) h = (h * 33 + edge.key.charCodeAt(i)) >>> 0;
      if (h % 3 !== 0) continue;
      const a = vertexPixel(edge.verts[0], lay);
      const b = vertexPixel(edge.verts[1], lay);
      const t = reduce ? 0.45 : (Math.sin(now / 1700 + (h % 80)) + 1) / 2;
      drawPerson(g, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - scale * 3, state.players[edge.road].color, scale * 0.92);
    }
    railFrame.forEach((pts, index) => {
      const seg = [];
      let length = 0;
      for (let i = 1; i < pts.length; i += 1) {
        const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        seg.push(d);
        length += d;
      }
      if (length < 8) return;
      const stops = [];
      const seenStop = new Set();
      let walked = 0;
      const markStop = (point, dist) => {
        if (!point.station || !point.key || seenStop.has(point.key)) return;
        seenStop.add(point.key);
        stops.push({ d: dist, key: point.key });
      };
      markStop(pts[0], 0);
      for (let i = 1; i < pts.length; i += 1) {
        walked += seg[i - 1];
        markStop(pts[i], walked);
      }
      if (stops.length < 2) return;
      const at = (dist) => {
        let left = Math.max(0, Math.min(length, dist));
        for (let i = 0; i < seg.length; i += 1) {
          if (left <= seg[i] || i === seg.length - 1) {
            const t = seg[i] ? Math.max(0, Math.min(1, left / seg[i])) : 0;
            return {
              x: pts[i].x + (pts[i + 1].x - pts[i].x) * t,
              y: pts[i].y + (pts[i + 1].y - pts[i].y) * t,
              ang: Math.atan2(pts[i + 1].y - pts[i].y, pts[i + 1].x - pts[i].x),
            };
          }
          left -= seg[i];
        }
        return { x: pts[0].x, y: pts[0].y, ang: 0 };
      };
      let minGap = length;
      for (let i = 1; i < stops.length; i += 1) minGap = Math.min(minGap, stops[i].d - stops[i - 1].d);
      const rad = Math.max(12, Math.min(lay.size * 0.3, minGap * 0.32));
      const fadeAt = (dist) => {
        let near = Infinity;
        for (const stop of stops) near = Math.min(near, Math.abs(dist - stop.d));
        if (near >= rad) return 1;
        const t = near / rad;
        return t * t * (3 - 2 * t);
      };
      const s = Math.max(0.62, Math.min(lay.size / 38, length / 96));
      const cars = [
        { kind: "loco", rear: 8.7, nose: 11.8 },
        { kind: "tender", rear: 6.5, nose: 6.5 },
        { kind: "wagon", n: 0, rear: 6.6, nose: 6.6 },
        { kind: "wagon", n: 1, rear: 6.6, nose: 6.6 },
      ];
      let acc = 0;
      for (let i = 0; i < cars.length; i += 1) {
        if (i > 0) acc += cars[i - 1].rear + cars[i].nose + 6.2;
        cars[i].back = acc * s;
      }
      const tail = cars[cars.length - 1].back;
      const trip = (from, to, forward) => {
        const headTo = forward ? to.d + tail : to.d - tail;
        return { kind: "move", from: from.d, to: to.d, fromKey: from.key, toKey: to.key, forward, dur: Math.max(2800, Math.abs(headTo - from.d) * 24) };
      };
      const seq = [{ kind: "hold", d: stops[0].d, key: stops[0].key, dur: 1000 }];
      for (let i = 0; i < stops.length - 1; i += 1) {
        seq.push(trip(stops[i], stops[i + 1], true));
        seq.push({ kind: "hold", d: stops[i + 1].d, key: stops[i + 1].key, dur: 1000 });
      }
      for (let i = stops.length - 2; i >= 0; i -= 1) {
        seq.push(trip(stops[i + 1], stops[i], false));
        if (i > 0) seq.push({ kind: "hold", d: stops[i].d, key: stops[i].key, dur: 1000 });
      }
      let total = 0;
      for (const step of seq) {
        step.start = total;
        total += step.dur;
      }
      const clock = reduce ? 0 : (now + index * 1100) % total;
      let step = seq[0];
      if (!reduce) {
        for (const item of seq) {
          if (clock < item.start + item.dur) { step = item; break; }
        }
      }
      let nose = stops[0].d;
      let forward = true;
      let moving = false;
      let speed = 0;
      let origin = stops[0].d;
      let dest = stops[Math.min(1, stops.length - 1)].d;
      let stationKey = stops[0].key;
      if (reduce) {
        nose = stops[0].d + (stops[stops.length - 1].d - stops[0].d) * 0.45;
        stationKey = stops[0].key;
      } else if (step.kind === "hold") {
        nose = step.d;
        stationKey = step.key;
        origin = step.d;
        dest = step.d;
      } else {
        const k = Math.max(0, Math.min(1, (clock - step.start) / step.dur));
        const ease = k * k * (3 - 2 * k);
        const headTo = step.forward ? step.to + tail : step.to - tail;
        nose = step.from + (headTo - step.from) * ease;
        forward = step.forward;
        moving = k > 0.012 && k < 0.988;
        speed = 4 * k * (1 - k);
        origin = step.from;
        dest = step.to;
        stationKey = step.fromKey;
      }
      const ownerOf = (key) => {
        const vertex = state.board.vertices.get(key);
        return vertex && vertex.owner != null ? vertex.owner : 0;
      };
      const rider = state.players[ownerOf(stationKey)].color;
      const spin = forward ? nose / Math.max(4.5, s * 2.2) : -nose / Math.max(4.5, s * 2.2);
      const placed = cars.map((car) => {
        const traveled = Math.abs(nose - origin);
        const dist = forward ? nose - car.back : nose + car.back;
        let alpha = 1;
        if (!reduce) {
          if (step.kind === "hold" || traveled + 0.4 < car.back) alpha = 0;
          else if (forward ? dist > dest + 0.6 : dist < dest - 0.6) alpha = 0;
          else alpha = fadeAt(Math.max(0, Math.min(length, dist)));
        }
        const pose = at(dist);
        let ang = pose.ang;
        if (!forward) ang += Math.PI;
        const wobble = moving ? Math.sin(now / 120 + car.back * 0.15) * 0.8 : 0;
        return {
          car,
          alpha,
          ang,
          x: pose.x + Math.cos(ang + Math.PI / 2) * wobble,
          y: pose.y + Math.sin(ang + Math.PI / 2) * wobble,
        };
      });
      g.save();
      for (let i = 0; i < placed.length - 1; i += 1) {
        const a = placed[i];
        const b = placed[i + 1];
        if (a.alpha < 0.35 || b.alpha < 0.35) continue;
        const ax = a.x - Math.cos(a.ang) * a.car.rear * s;
        const ay = a.y - Math.sin(a.ang) * a.car.rear * s;
        const bx = b.x + Math.cos(b.ang) * b.car.nose * s;
        const by = b.y + Math.sin(b.ang) * b.car.nose * s;
        g.globalAlpha = Math.min(a.alpha, b.alpha);
        g.strokeStyle = "#1a120c";
        g.lineWidth = Math.max(1.1, s);
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(bx, by);
        g.stroke();
      }
      for (let i = placed.length - 1; i >= 0; i -= 1) {
        const item = placed[i];
        if (item.alpha < 0.14) continue;
        g.globalAlpha = item.alpha;
        if (item.car.kind === "loco") drawLoco(g, item.x, item.y, item.ang, rider, s, spin, moving && item.alpha > 0.45);
        else if (item.car.kind === "tender") drawTender(g, item.x, item.y, item.ang, rider, s, spin);
        else drawWagon(g, item.x, item.y, item.ang, rider, s, spin, item.car.n);
      }
      const loco = placed[0];
      const nearOrigin = step.kind === "hold" || Math.abs(nose - origin) <= Math.abs(nose - dest);
      const dockKey = nearOrigin ? stationKey : (step.toKey || stationKey);
      const dockDist = nearOrigin ? (step.kind === "hold" ? step.d : origin) : dest;
      g.globalAlpha = 1;
      if (!reduce && loco.alpha > 0.12 && moving) drawSteam(g, loco.x, loco.y, loco.ang, s, now, Math.max(0.25, speed) * loco.alpha);
      if (!reduce && loco.alpha < 0.2) {
        const door = at(dockDist);
        drawSteam(g, door.x, door.y, door.ang + Math.PI / 2, s * 0.85, now, step.kind === "hold" ? 0.55 : 0.35);
      }
      g.restore();
      if (!reduce && (step.kind === "hold" || loco.alpha < 0.45)) {
        const vertex = state.board.vertices.get(dockKey);
        const road = vertex
          ? (vertex.edgeKeys.map((ek) => state.board.edges.get(ek)).find((edge) => edge && (edge.road != null || edge.rail != null)) || null)
          : null;
        if (road) {
          const a = vertexPixel(road.verts[0], lay);
          const b = vertexPixel(road.verts[1], lay);
          const walk = (Math.sin(now / 680 + index) + 1) / 2;
          const who = state.players[ownerOf(vertex.key)].color;
          drawPerson(g, a.x + (b.x - a.x) * (0.2 + walk * 0.6), a.y + (b.y - a.y) * (0.2 + walk * 0.6) - scale * 3, who, scale);
        }
      }
    });
  };

  const draw = (now) => {
    const lay = layoutOf();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ctx.clearRect(0, 0, lay.w, lay.h);
    const felt = ctx.createRadialGradient(lay.w / 2, lay.h / 2, 40, lay.w / 2, lay.h / 2, Math.max(lay.w, lay.h) * 0.7);
    felt.addColorStop(0, "#1d4632");
    felt.addColorStop(1, "#07140f");
    ctx.fillStyle = felt;
    ctx.fillRect(0, 0, lay.w, lay.h);
    if (!state || !state.board) return;
    ensureCache(lay);
    railFrame = collectRailLines(lay, reduce);
    ctx.drawImage(cache, 0, 0, lay.w, lay.h);
    const mode = pointerMode();
    ctx.save();
    ctx.lineCap = "round";
    if (mode === "vertex") {
      for (const vertex of state.board.vertices.values()) {
        const station = state.build === "main" || state.build === "stop";
        const ok = state.build === "city"
          ? vertex.owner === state.current && vertex.type === "settlement"
          : station
            ? canPlaceStation(state, vertex.key, state.build)
            : canPlaceHouse(state, vertex.key);
        if (!ok) continue;
        const point = vertexPixel(vertex.key, lay);
        const joining = station && vertex.owner === state.current;
        ctx.beginPath();
        ctx.arc(point.x, point.y, lay.size * (joining ? 0.24 : 0.16), 0, Math.PI * 2);
        ctx.fillStyle = joining ? "rgba(255, 196, 70, 0.7)" : "rgba(46, 231, 255, 0.4)";
        ctx.fill();
        ctx.lineWidth = joining ? 3 : 2;
        ctx.strokeStyle = joining ? "#ffe7a0" : "rgba(190, 250, 255, 0.95)";
        ctx.stroke();
      }
    }
    if (mode === "edge") {
      const kind = state.moving ? "ship" : (state.build === "ship" ? "ship" : "road");
      for (const edge of state.board.edges.values()) {
        let ok = false;
        if (state.build === "rail") ok = canPlaceRail(state, edge.key);
        else if (state.moving && state.moveFrom) ok = shipDestinations(state, state.moveFrom).includes(edge.key);
        else if (state.moving) ok = canMoveShip(state, edge.key);
        else ok = canPlaceRoute(state, edge.key, kind);
        if (!ok) continue;
        const a = vertexPixel(edge.verts[0], lay);
        const b = vertexPixel(edge.verts[1], lay);
        if (state.build === "rail" || state.freeRails > 0) {
          const guide = railGuide(edge, lay);
          const hot = state.hover && state.hover.kind === "edge" && state.hover.key === edge.key;
          ctx.save();
          ctx.lineCap = "round";
          ctx.strokeStyle = hot ? "rgba(255, 214, 90, 0.95)" : "rgba(255, 196, 60, 0.55)";
          ctx.lineWidth = Math.max(hot ? 12 : 9, lay.size * (hot ? 0.28 : 0.2));
          ctx.beginPath();
          ctx.moveTo(guide.x1, guide.y1);
          ctx.lineTo(guide.x2, guide.y2);
          ctx.stroke();
          ctx.setLineDash([Math.max(7, lay.size * 0.16), Math.max(5, lay.size * 0.1)]);
          ctx.lineDashOffset = -((now / 28) % 40);
          ctx.strokeStyle = hot ? "#fff4c4" : "rgba(255, 244, 190, 0.98)";
          ctx.lineWidth = Math.max(hot ? 3.4 : 2.5, lay.size * 0.07);
          ctx.beginPath();
          ctx.moveTo(guide.x1, guide.y1);
          ctx.lineTo(guide.x2, guide.y2);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.strokeStyle = "rgba(46, 231, 255, 0.85)";
          ctx.lineWidth = Math.max(3, lay.size * 0.1);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    if (mode === "hex") {
      const options = state.phase === "curse"
        ? new Set(curseOptions(state))
        : null;
      for (const hex of state.board.hexes) {
        const hid = id(hex.q, hex.r);
        const ok = options
          ? options.has(hid)
          : hex.terrain !== "sea" && hex.tower == null && borders(state, hid, state.current);
        if (!ok) continue;
        const { x, y } = centerOf(hex, lay);
        hexPath(ctx, x, y, lay.size * 0.98);
        ctx.strokeStyle = state.phase === "curse" ? "rgba(180, 120, 255, 0.9)" : "rgba(46, 231, 255, 0.8)";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    if (state.curse) {
      const hex = state.board.hexById.get(state.curse);
      if (hex) {
        const { x, y } = centerOf(hex, lay);
        ctx.save();
        hexPath(ctx, x, y, lay.size * 0.98);
        ctx.clip();
        ctx.fillStyle = "rgba(28, 8, 48, 0.48)";
        ctx.fillRect(x - lay.size, y - lay.size, lay.size * 2, lay.size * 2);
        ctx.restore();
        const stamp = state.curse;
        if (fxStamp !== stamp) {
          fx = [];
          fxStamp = stamp;
        }
        const cap = reduce ? 10 : 42;
        if (fx.length < cap && !reduce) {
          fx.push({
            x: x + (Math.random() - 0.5) * lay.size * 1.2,
            y: y + (Math.random() - 0.2) * lay.size,
            s: 3 + Math.random() * 4,
            vy: -18 - Math.random() * 28,
            vx: (Math.random() - 0.5) * 10,
            life: 1,
            color: ["#6b4c9a", "#241428", "#d2c4f2", "#8d6a3a"][Math.floor(Math.random() * 4)],
          });
        } else if (fx.length < cap && reduce && Math.random() < 0.05) {
          fx.push({
            x: x, y: y, s: 4, vy: -12, vx: 0, life: 1, color: "#6b4c9a",
          });
        }
        ctx.save();
        hexPath(ctx, x, y, lay.size * 0.98);
        ctx.clip();
        for (const bit of fx) {
          ctx.globalAlpha = Math.max(0, bit.life);
          ctx.fillStyle = bit.color;
          ctx.fillRect(bit.x, bit.y, bit.s, bit.s);
        }
        ctx.restore();
        ctx.globalAlpha = 1;
        const dt = reduce ? 0.008 : 0.016;
        fx = fx.filter((bit) => {
          bit.y += bit.vy * dt;
          bit.x += bit.vx * dt;
          bit.life -= dt * 0.7;
          return bit.life > 0;
        });
      }
    } else {
      fx = [];
      fxStamp = "";
    }
    motions = motions.filter((item) => now - item.at < 900);
    const edgePoint = (edge) => {
      const a = vertexPixel(edge.verts[0], lay);
      const b = vertexPixel(edge.verts[1], lay);
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, rot: Math.atan2(b.y - a.y, b.x - a.x) };
    };
    for (const edge of state.board.edges.values()) {
      if (edge.road == null && edge.ship == null) continue;
      const owner = state.players[edge.road != null ? edge.road : edge.ship];
      const a = vertexPixel(edge.verts[0], lay);
      const b = vertexPixel(edge.verts[1], lay);
      const sail = edge.ship != null ? motions.find((item) => item.kind === "sail" && item.to === edge.key && now - item.at < 560) : null;
      if (sail && !reduce) {
        const t = easeOut(Math.min(1, (now - sail.at) / 540));
        const from = edgePoint(state.board.edges.get(sail.from));
        const to = edgePoint(edge);
        const hop = Math.sin(Math.PI * t) * lay.size * 0.18;
        drawShipMark(ctx, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - hop, to.rot, owner.color, lay.size);
        continue;
      }
      if (edge.road != null) {
        const grow = motionT("road", edge.key, 440);
        const u = grow != null && !reduce ? easeOut(grow) : 1;
        const x2 = a.x + (b.x - a.x) * u;
        const y2 = a.y + (b.y - a.y) * u;
        drawRoad(ctx, a.x, a.y, x2, y2, owner.color, lay.size);
      } else {
        const grow = motionT("ship", edge.key, 440);
        const spot = edgePoint(edge);
        const u = grow != null && !reduce ? easeOut(grow) : 1;
        const x = a.x + (spot.x - a.x) * u;
        const y = a.y + (spot.y - a.y) * u;
        drawShipMark(ctx, x, y, spot.rot, owner.color, lay.size * (0.35 + 0.65 * u));
      }
    }
    for (const line of railFrame) drawTrack(ctx, line, lay.size);
    const pieceScale = Math.max(1, lay.size / 26);
    for (const vertex of state.board.vertices.values()) {
      if (vertex.owner == null) continue;
      const point = vertexPixel(vertex.key, lay);
      const grow = motionT("city", vertex.key, 520) ?? motionT("house", vertex.key, 520);
      let pop = 1;
      let lift = 0;
      if (grow != null && !reduce) {
        pop = Math.max(0.08, easeOutBack(grow));
        lift = (1 - Math.min(1, grow)) * -lay.size * 0.4;
      }
      const color = state.players[vertex.owner].color;
      const growKey = vertex.station ? "station" : (vertex.type === "city" ? "city" : "house");
      const shown = motionT(growKey, vertex.key, 520) ?? (vertex.station ? null : grow);
      if (vertex.station && shown != null && !reduce) {
        pop = Math.max(0.08, easeOutBack(shown));
        lift = (1 - Math.min(1, shown)) * -lay.size * 0.4;
      }
      if (vertex.type === "station") {
        drawStation(ctx, point.x, point.y + lift, color, vertex.station.kind === "main", pieceScale * pop);
      } else if (vertex.station) {
        drawJoined(ctx, point.x, point.y + lift, color, vertex.type === "city", vertex.station.kind === "main", pieceScale * pop);
      } else {
        drawHouse(ctx, point.x, point.y + lift, color, vertex.type === "city", pieceScale * pop);
      }
    }
    const fxAge = state.fxRoll ? performance.now() - state.fxRoll.at : -1;
    for (const hex of state.board.hexes) {
      const grown = state.fxRoll && hex.number === state.fxRoll.total ? numberGrow(fxAge) : 1;
      drawToken(ctx, hex, lay, grown);
      if (hex.tower == null) continue;
      const { x, y } = centerOf(hex, lay);
      const rise = motionT("tower", id(hex.q, hex.r), 520);
      let towerScale = pieceScale;
      let towerY = y + lay.size * 0.28;
      if (rise != null && !reduce) {
        towerScale = pieceScale * Math.max(0.08, easeOutBack(rise));
        towerY += (1 - Math.min(1, rise)) * lay.size * 0.45;
      }
      drawTower(ctx, x, towerY, state.players[hex.tower].color, towerScale);
    }
    drawLife(ctx, lay, now, reduce);
    if (!reduce) {
      for (const item of motions) {
        if (item.kind !== "curse") continue;
        const t = (now - item.at) / 640;
        if (t < 0 || t >= 1) continue;
        const hex = state.board.hexById.get(item.key);
        if (!hex) continue;
        const { x, y } = centerOf(hex, lay);
        const e = easeOut(t);
        ctx.beginPath();
        ctx.arc(x, y, lay.size * (0.25 + 1.2 * e), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(198, 150, 255, ${0.9 * (1 - e)})`;
        ctx.lineWidth = 5 * (1 - e * 0.45);
        ctx.stroke();
      }
    }
    ctx.restore();
    if (!reduce) {
      for (const item of motions) {
        if (item.kind !== "ripple") continue;
        const t = (now - item.at) / 460;
        if (t < 0 || t >= 1) continue;
        const e = easeOut(t);
        ctx.beginPath();
        ctx.arc(item.x, item.y, 6 + 42 * e, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 246, 220, ${(1 - e) * 0.9})`;
        ctx.lineWidth = 2.5 * (1 - e * 0.35);
        ctx.stroke();
      }
    }
    if (state.fxRoll && state.fxRoll.paidAt && state.fxRoll.cards.length) {
      const t = performance.now() - state.fxRoll.paidAt;
      const cards = state.fxRoll.cards.map((card, index) => ({ ...card, index }))
        .sort((a, b) => a.player - b.player || String(a.res).localeCompare(String(b.res)));
      const n = cards.length;
      const big = Math.min(5.4, (lay.h * 0.46) / 72, (lay.w * 0.86) / (n * 52 + Math.max(0, n - 1) * 18));
      const gap = n <= 1 ? 0 : Math.min(52 * big + 28, (lay.w * 0.86) / (n - 1));
      const cx = lay.w / 2;
      const cy = lay.h / 2;
      cards.forEach((card, slot) => {
        const homeX = cx + (slot - (n - 1) / 2) * gap;
        const homeY = cy;
        const owner = state.players[card.player].color;
        let x = homeX;
        let y = homeY;
        let scale = big;
        let alpha = 1;
        if (t < 220) {
          const pop = t / 220;
          scale = big * (0.2 + 0.8 * pop);
          alpha = pop;
        } else if (t < PAY_HOLD) {
          y = homeY + Math.sin(t / 220 + slot) * 6;
        } else {
          const fly = Math.min(1, (t - PAY_HOLD) / PAY_FLY);
          const ease = fly * fly * (3 - 2 * fly);
          const dest = seatPoint(card.player);
          x = homeX + (dest.x - homeX) * ease;
          y = homeY + (dest.y - homeY) * ease;
          scale = big - (big - 0.85) * ease;
          if (fly > 0.78) alpha = Math.max(0, 1 - (fly - 0.78) / 0.22);
        }
        drawPayCard(ctx, x, y, card.res, scale, alpha, owner);
      });
    }
    if (state.gift) {
      const age = performance.now() - state.gift.at;
      if (age > 820) state.gift = null;
      else {
        const card = state.gift.cards[0];
        const from = state.giftFrom || { x: lay.w / 2, y: lay.h / 2 };
        const dest = seatPoint(card.player);
        const fly = Math.min(1, age / 700);
        const ease = fly * fly * (3 - 2 * fly);
        const alpha = fly > 0.8 ? Math.max(0, 1 - (fly - 0.8) / 0.2) : 1;
        drawPayCard(
          ctx,
          from.x + (dest.x - from.x) * ease,
          from.y + (dest.y - from.y) * ease,
          card.res,
          2.15 - 1.25 * ease,
          alpha,
          state.players[card.player].color,
        );
      }
    }
    if (state.hover && state.hover.key) {
      ctx.strokeStyle = "#fff6d8";
      ctx.lineWidth = 2;
      if (state.hover.kind === "vertex") {
        const point = vertexPixel(state.hover.key, lay);
        ctx.beginPath();
        ctx.arc(point.x, point.y, lay.size * 0.18, 0, Math.PI * 2);
        ctx.stroke();
      } else if (state.hover.kind === "edge" && (state.build === "rail" || state.freeRails > 0)) {
        const edge = state.board.edges.get(state.hover.key);
        if (edge && canPlaceRail(state, edge.key)) {
          const guide = railGuide(edge, lay);
          ctx.save();
          ctx.globalAlpha = 0.95;
          drawTrack(ctx, [
            { x: guide.x1, y: guide.y1, color: state.players[state.current].color },
            { x: guide.x2, y: guide.y2, color: state.players[state.current].color },
          ], lay.size);
          ctx.restore();
        }
      }
    }
  };

  const chip = (res, text, act, opts = {}) => `<button type="button" class="res-${res}${opts.on ? " is-on" : ""}" data-act="${act}" data-res="${res}" ${opts.disabled ? "disabled" : ""}>${text}</button>`;

  const DIE_SPOTS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const diePips = (n) => {
    const spots = DIE_SPOTS[n] || [];
    return Array.from({ length: 9 }, (_, i) => (spots.includes(i) ? "<i></i>" : "<b></b>")).join("");
  };
  const dieFace = (n, extra = "") => `<span class="catan-die${extra}" aria-label="${n}">${diePips(n)}</span>`;
  const paintDie = (el, n) => {
    el.setAttribute("aria-label", String(n));
    el.innerHTML = diePips(n);
  };

  const rulesHTML = () => `<ul class="catan-rules">
      <li>First to <strong>16</strong> on your own turn. A house is 1, a city is 2, longest route is 2, largest army is 2, and a hidden victory card is 1.</li>
      <li>Roll two dice. Houses on that number take 1 resource and cities take 2, unless the hex is desert or cursed. If the bank cannot pay a resource, nobody gets it.</li>
      <li>Gold pays a resource you choose. A city chooses two. There is no gold card.</li>
      <li>Only the <strong>first</strong> house is dealt the resources it touches. The second starting house gets nothing.</li>
      <li>A 7 makes anyone with more than 7 resources discard half, rounded down. Then you set the curse on a land hex. It produces nothing until the next 7, or a knight, moves it. Nobody steals. A watchtower hex cannot be chosen.</li>
      <li>Road: brick + wood. Ship: wood + sheep. House: brick, wood, wheat, sheep. City: 3 ore + 2 wheat. Card: ore, wheat, sheep.</li>
      <li>A watchtower costs 2 wood, 1 wheat, and 5 people. It stands on a land hex you already border.</li>
      <li>There is no population cap. You gain one person at the start of your turn. A connected train brings one more. A crowd of 8 or more leaves if happiness falls to not happy.</li>
      <li>Main station: 8 people, 2 wood, 2 brick, 2 ore, on a corner like a house, or built onto a house or city. Train station: 4 people, 1 wood, 1 brick, 1 ore, the same way. Rails: 1 wood and 1 ore, and you place two. They can run beside a road or across open land, and they join stations, even another player's.</li>
      <li>Ships sail on sea and coast, never between two land hexes. Once a turn you may move one open ship you did not just build.</li>
      <li>The bank trades 4 of one resource for 1 of another. You may also offer a trade to one other player.</li>
    </ul>`;

  const scoreHTML = () => state.players.map((player) => {
    const mine = state.phase !== "gate" && player.id === state.viewer;
    const vp = state.phase === "win" || mine ? totalVP(state, player.id) : publicVP(state, player.id);
    const marks = [
      state.longest === player.id ? "longest route" : "",
      state.army === player.id ? "largest army" : "",
    ].filter(Boolean).join(", ");
    const cards = mine ? "" : ` · ${handTotal(player)} resources`;
    return `<p class="catan-score" style="color:${player.color}">${esc(player.name)} · ${vp} VP<em>${cards}${marks ? ` · ${marks}` : ""} · people ${player.pop}</em></p>`;
  }).join("");

  const handHTML = (player) => `<div class="catan-hand">${RESOURCES.map((res) => `<span class="catan-chip res-${res}">${LABEL[res]} ${player.hand[res]}</span>`).join("")}</div>`;

  const logHTML = () => `<ul class="catan-log">${state.log.slice(-6).map((line) => `<li>${esc(line)}</li>`).join("")}</ul>`;

  const panelHTML = () => {
    if (!state || state.phase === "menu" || state.phase === "color" || state.phase === "map") {
      const phase = state ? state.phase : "menu";
      const rules = state && state.rules ? rulesHTML() : "";
      if (phase === "color") {
        const taken = new Set(state.seats);
        const seat = state.seats.length;
        const spot = ["top left", "top right", "bottom left", "bottom right"][seat];
        return `<h2>Player ${seat + 1}</h2><p>This player sits at the ${spot}. Pick a color for their houses and roads. Each color is used once.</p>
          <div class="catan-colors">${COLORS.map((color) => `<button type="button" class="catan-swatch" data-act="color" data-color="${color.id}" style="background:${color.hex}" aria-label="${color.name}" ${taken.has(color.id) ? "disabled" : ""}></button>`).join("")}</div>${rules}`;
      }
      if (phase === "map") {
        return `<h2>Shape of the island</h2><p>Everyone plays this one map. Next, each player rolls one die. The highest places the first house.</p><div class="map-choices">${MAPS.map((map) => `<button type="button" class="map-choice" data-act="map" data-map="${map.id}"><strong>${esc(map.name)}</strong><em>${esc(map.blurb)}</em></button>`).join("")}</div>${rules}`;
      }
      return `<p class="catan-kicker">Local table</p><h2>Catan</h2><p>How many people are at the table? Player 1 sits top left, player 2 top right, player 3 bottom left, and player 4 bottom right.</p>
        <div class="catan-row">
          <button type="button" data-act="count" data-n="2">2 players</button>
          <button type="button" data-act="count" data-n="3">3 players</button>
          <button type="button" data-act="count" data-n="4">4 players</button>
        </div>
        <button type="button" data-act="rules">${state && state.rules ? "Hide rules" : "Rules"}</button>
        ${rules}`;
    }
    if (state.phase === "gate" && state.gate) {
      const player = state.players[state.gate.player];
      return `<p class="catan-kicker">${esc(state.mapName)}</p><h2>Pass the screen</h2><p>Hand it to <strong style="color:${player.color}">${esc(player.name)}</strong> so they can ${esc(state.gate.why)}.</p>
        <button type="button" data-act="gate">I'm ${esc(player.name)}</button>${scoreHTML()}${logHTML()}`;
    }
    const player = state.players[state.current];
    const dice = state.dice ? `<div class="catan-dice">${state.dice.map(dieFace).join("")}</div>` : "";
    let body = "";
    if (state.phase === "order") {
      const seat = state.players.findIndex((item) => item.orderRoll == null);
      const who = state.players[seat];
      body = `<h2>Who starts</h2><p>${esc(who.name)}, roll one die. The highest places first. Ties roll again.</p>
        ${state.players.map((item) => `<p class="catan-score" style="color:${item.color}">${esc(item.name)} · ${item.orderRoll == null ? "waiting" : item.orderRoll}</p>`).join("")}
        <button type="button" data-act="roll-order" ${state.rolling ? "disabled" : ""}>${esc(who.name)}, roll</button>`;
    } else if (state.phase === "house") {
      const second = state.placeAt >= state.players.length;
      body = `<h2>${esc(player.name)}</h2><p>${second ? "Place your second house." : "Place a house on a corner where three hexes meet."} ${second ? "This house does not deal resources." : "This house deals every resource it touches."}</p>`;
    } else if (state.phase === "road") {
      const kinds = anchorKinds(state);
      body = `<h2>${esc(player.name)}</h2><p>Place a ${state.build === "ship" ? "ship" : "road"} touching that house.</p>
        <div class="catan-row">
          ${kinds.road ? `<button type="button" data-act="kind" data-kind="road" class="${state.build === "road" ? "is-on" : ""}">Road</button>` : ""}
          ${kinds.ship ? `<button type="button" data-act="kind" data-kind="ship" class="${state.build === "ship" ? "is-on" : ""}">Ship</button>` : ""}
        </div>`;
    } else if (state.phase === "gold") {
      const item = state.goldQueue[0];
      const who = state.players[item.player];
      body = `<h2>${esc(who.name)}</h2><p>The gold field pays ${item.left}. Choose a resource.</p>
        <div class="catan-hand">${RESOURCES.map((res) => chip(res, LABEL[res], "gold", { disabled: state.bank[res] <= 0 })).join("")}</div>
        ${handHTML(who)}`;
    } else if (state.phase === "discard") {
      const item = state.discardQueue[0];
      const who = state.players[item.player];
      body = `<h2>${esc(who.name)}</h2><p>Discard ${item.need}. Chosen ${sumBag(state.discardPick)}.</p>
        <div class="catan-hand">${RESOURCES.map((res) => `<span class="catan-chip res-${res}">${LABEL[res]} ${who.hand[res]}
          <button type="button" data-act="discard-dec" data-res="${res}">-</button>
          ${state.discardPick[res]}
          <button type="button" data-act="discard-inc" data-res="${res}">+</button></span>`).join("")}</div>
        <button type="button" data-act="discard-ok" ${sumBag(state.discardPick) === item.need ? "" : "disabled"}>Discard</button>`;
    } else if (state.phase === "curse") {
      body = `<h2>${esc(player.name)}</h2><p>Set the curse on a land hex. A watchtower keeps it away. The hex produces nothing until the curse moves.</p>`;
    } else if (state.phase === "plenty") {
      body = `<h2>Year of plenty</h2><p>${state.plentyLeft} left from the bank.</p>
        <div class="catan-hand">${RESOURCES.map((res) => chip(res, `${LABEL[res]} (${state.bank[res]})`, "plenty", { disabled: state.bank[res] <= 0 })).join("")}</div>`;
    } else if (state.phase === "mono") {
      body = `<h2>Monopoly</h2><p>Name a resource. You take all of it from the other players.</p>
        <div class="catan-hand">${RESOURCES.map((res) => chip(res, LABEL[res], "mono")).join("")}</div>`;
    } else if (state.phase === "win") {
      const winner = state.players[state.winner];
      body = `<h2>${esc(winner.name)} wins</h2><p>Hidden victory cards are counted.</p>${scoreHTML()}`;
    } else if (state.freeRoads > 0) {
      body = `<h2>Road building</h2><p>Place ${state.freeRoads} free road${state.freeRoads === 1 ? "" : "s"}, or stop.</p>
        <button type="button" data-act="free-done">Done</button>`;
    } else if (state.phase === "preroll" || state.phase === "actions") {
      const afford = (cost) => canAfford(player, cost);
      const devButtons = player.dev.map((card, index) => {
        const playable = !card.fresh && card.kind !== "vp" && !state.devPlayed;
        const label = card.kind === "vp" ? "Victory point" : (card.fresh ? `${DEVNAME[card.kind]} (new)` : DEVNAME[card.kind]);
        return `<button type="button" data-act="dev" data-index="${index}" ${playable ? "" : "disabled"}>${label}</button>`;
      }).join("");
      if (state.phase === "preroll") {
        body = `<h2>${esc(player.name)}</h2><p>People ${player.pop}. Roll, or play a card from an earlier turn.</p>
          <button type="button" data-act="roll-turn" ${state.rolling ? "disabled" : ""}>Roll</button>
          <div class="catan-row">${devButtons}</div>${handHTML(player)}`;
      } else {
        const offer = state.offer || { give: emptyHand(), want: emptyHand(), target: null };
        body = `<h2>${esc(player.name)}</h2><p>Build, trade, or end the turn. People ${player.pop}.</p>
          <div class="catan-row">
            <button type="button" data-act="mode" data-mode="road" ${afford(COST.road) && stock(state, player.id).road > 0 ? "" : "disabled"} class="${state.build === "road" ? "is-on" : ""}">Road ${stock(state, player.id).road}</button>
            ${state.hasSea ? `<button type="button" data-act="mode" data-mode="ship" ${afford(COST.ship) && stock(state, player.id).ship > 0 ? "" : "disabled"} class="${state.build === "ship" ? "is-on" : ""}">Ship ${stock(state, player.id).ship}</button>` : ""}
            <button type="button" data-act="mode" data-mode="house" ${afford(COST.house) && stock(state, player.id).house > 0 ? "" : "disabled"} class="${state.build === "house" ? "is-on" : ""}">House ${stock(state, player.id).house}</button>
            <button type="button" data-act="mode" data-mode="city" ${afford(COST.city) && stock(state, player.id).city > 0 ? "" : "disabled"} class="${state.build === "city" ? "is-on" : ""}">City ${stock(state, player.id).city}</button>
            <button type="button" data-act="mode" data-mode="tower" ${afford(COST.tower) && player.pop >= 5 ? "" : "disabled"} class="${state.build === "tower" ? "is-on" : ""}">Watchtower</button>
            <button type="button" data-act="buy" ${afford(COST.dev) && state.deck.length ? "" : "disabled"}>Buy card</button>
            ${state.hasSea ? `<button type="button" data-act="move" ${state.shipMoved ? "disabled" : ""} class="${state.moving ? "is-on" : ""}">Move ship</button>` : ""}
          </div>
          <div class="catan-row">${devButtons}</div>
          ${handHTML(player)}
          <p>Bank, 4 for 1</p>
          <div class="catan-hand">${RESOURCES.map((res) => chip(res, LABEL[res], "bank-give", { on: state.bankGive === res })).join("")}</div>
          <div class="catan-hand">${RESOURCES.map((res) => chip(res, LABEL[res], "bank-want", { on: state.bankWant === res })).join("")}</div>
          <button type="button" data-act="bank" ${player.hand[state.bankGive] >= 4 && state.bank[state.bankWant] > 0 && state.bankGive !== state.bankWant ? "" : "disabled"}>Trade 4 ${LABEL[state.bankGive]} for ${LABEL[state.bankWant]}</button>
          <p>Offer another player</p>
          <div class="catan-hand">${RESOURCES.map((res) => `<span class="catan-chip res-${res}">give ${offer.give[res]} <button type="button" data-act="give-dec" data-res="${res}">-</button><button type="button" data-act="give-inc" data-res="${res}">+</button></span>`).join("")}</div>
          <div class="catan-hand">${RESOURCES.map((res) => `<span class="catan-chip res-${res}">want ${offer.want[res]} <button type="button" data-act="want-dec" data-res="${res}">-</button><button type="button" data-act="want-inc" data-res="${res}">+</button></span>`).join("")}</div>
          <div class="catan-row">${state.players.filter((other) => other.id !== player.id).map((other) => `<button type="button" data-act="target" data-player="${other.id}" class="${offer.target === other.id ? "is-on" : ""}">${esc(other.name)}</button>`).join("")}</div>
          <button type="button" data-act="propose">Propose</button>
          <div class="catan-row"><button type="button" data-act="cancel">Cancel</button><button type="button" data-act="end">End turn</button></div>`;
      }
    } else if (state.phase === "offer" && state.pendingOffer) {
      const offer = state.pendingOffer;
      const from = state.players[offer.from];
      const to = state.players[offer.to];
      const bagText = (bag) => RESOURCES.filter((res) => bag[res]).map((res) => `${bag[res]} ${LABEL[res]}`).join(", ");
      body = `<h2>${esc(to.name)}</h2><p>${esc(from.name)} offers ${esc(bagText(offer.give))} for ${esc(bagText(offer.want))}.</p>
        ${handHTML(to)}
        <div class="catan-row"><button type="button" data-act="accept">Accept</button><button type="button" data-act="decline">Decline</button></div>`;
    }
    return `<p class="catan-kicker">${esc(state.mapName)} · first to 16</p>${dice}${body}
      <button type="button" data-act="rules">${state.rules ? "Hide rules" : "Rules"}</button>
      ${state.rules ? rulesHTML() : ""}${scoreHTML()}<p>Bank ${RESOURCES.map((res) => `${LABEL[res]} ${state.bank[res]}`).join(" · ")}</p>${logHTML()}`;
  };

  const CORNERS = ["tl", "tr", "bl", "br"];
  const CORNER_NAME = ["top left", "top right", "bottom left", "bottom right"];

  const present = (menuScreen) => {
    const phase = state ? state.phase : "menu";
    const stamp = menuScreen
      ? `menu:${phase}:${state?.count || 0}:${(state?.seats || []).join(",")}:${state?.rules ? 1 : 0}`
      : `play:${state.phase}:${state.current}:${state.gate?.player ?? ""}:${state.freeRoads || 0}:${state.moodFor ?? ""}:${state.showTrade ? 1 : 0}`;
    const fromMenu = uiStamp === "" || uiStamp.startsWith("menu");
    if (stamp === uiStamp) return;
    uiStamp = stamp;
    const kick = (list) => {
      list.forEach((el, index) => {
        if (!el) return;
        el.style.animationDelay = `${0.04 + index * 0.05}s`;
        el.classList.remove("is-enter");
        void el.offsetWidth;
        el.classList.add("is-enter");
      });
    };
    if (menuScreen) {
      kick([
        root.querySelector(".catan-panel"),
        ...root.querySelectorAll(".wood-seat, .catan-panel button, .catan-panel .catan-rules li"),
      ]);
      return;
    }
    const bits = [
      root.querySelector(".wood-announce"),
      root.querySelector(".wood-banner"),
      ...root.querySelectorAll(".wood-announce button:not(.pay-card)"),
    ];
    if (fromMenu) {
      bits.push(...root.querySelectorAll(".wood-seat, .wood-recipes, .wood-recipes button, .mood"));
    }
    kick(bits);
  };

  const render = () => {
    const backBtn = `<button type="button" class="catan-back" data-act="back">Back</button>`;
    const menu = !state || !state.board || state.phase === "menu" || state.phase === "color" || state.phase === "map";
    if (menu) {
      root.classList.remove("has-bottom");
      const preview = state && (state.phase === "color" || state.phase === "map")
        ? Array.from({ length: state.count }, (_, i) => {
          const color = COLORS.find((item) => item.id === state.seats[i]);
          const picking = state.phase === "color" && i === state.seats.length;
          return `<aside class="wood wood-seat wood-${CORNERS[i]}${picking ? " is-turn" : ""}">
            <p class="seat-kicker">Player ${i + 1}</p>
            <h3 class="seat-name">${color ? `<i style="background:${color.hex}"></i>${esc(color.name)}` : "Empty seat"}</h3>
            <p>${picking ? `The ${CORNER_NAME[i]} board. Choose a color in the middle.` : (color ? "Seated" : "Waiting")}</p>
          </aside>`;
        }).join("")
        : "";
      root.innerHTML = `${preview}<aside class="wood catan-panel is-menu">${backBtn}${panelHTML()}</aside>`;
      present(true);
      return;
    }

    const player = state.players[state.current];
    const owner = (() => {
      if (state.phase === "win") return -2;
      if (state.phase === "gate" || state.phase === "order") return -1;
      if (state.phase === "discard" && state.discardQueue[0]) return state.discardQueue[0].player;
      if (state.phase === "gold" && state.goldQueue[0]) return state.goldQueue[0].player;
      if (state.phase === "offer" && state.pendingOffer) return state.pendingOffer.to;
      return state.current;
    })();
    const roller = state.phase === "order" ? state.players.findIndex((item) => item.orderRoll == null) : -1;
    const seats = state.players.map((seat) => {
      const secret = state.phase === "win" || (state.phase !== "gate" && seat.id === state.viewer);
      const vp = secret ? totalVP(state, seat.id) : publicVP(state, seat.id);
      const mood = seat.mood ?? 2;
      const moodName = ["Not happy", "In the middle", "Happy"][mood];
      let badge = "";
      if (state.phase === "gate" && state.gate && state.gate.player === seat.id) badge = "Take the screen";
      else if (state.phase === "order") badge = seat.orderRoll == null ? (seat.id === roller ? "Roll the die" : "Waiting") : `Die ${seat.orderRoll}`;
      else if (seat.id === state.current) badge = "Your turn";
      const cards = owner === -2 || owner === seat.id
        ? `<div class="seat-cards">${RESOURCES.map((res) => `<div class="seat-card res-${res}${seat.hand[res] ? "" : " is-empty"}"><b>${seat.hand[res]}</b><span>${LABEL[res]}</span></div>`).join("")}</div>`
        : "";
      const showDev = seat.dev.length && (state.phase === "win" || (seat.id === state.current && state.viewer === seat.id && state.phase !== "gate"));
      const devs = showDev ? `<div class="seat-devs">${seat.dev.map((card, index) => {
        const playable = state.phase === "actions" && !card.fresh && card.kind !== "vp" && !state.devPlayed && !state.freeRoads;
        const label = card.kind === "vp" ? "Victory point" : (card.fresh ? `${DEVNAME[card.kind]} · new` : DEVNAME[card.kind]);
        return `<button type="button" data-act="dev" data-index="${index}" ${playable ? "" : "disabled"}>${esc(label)}</button>`;
      }).join("")}</div>` : "";
      const marks = [state.longest === seat.id ? "Longest route" : "", state.army === seat.id ? "Largest army" : ""].filter(Boolean).join(" · ");
      const hot = (state.phase === "order" && seat.id === roller)
        || (state.phase === "gate" && state.gate && state.gate.player === seat.id)
        || (state.phase !== "order" && state.phase !== "gate" && seat.id === state.current);
      return `<aside class="wood wood-seat wood-${CORNERS[seat.id]}${hot ? " is-turn" : ""}${((state.phase === "announce" && seat.id === state.current) || (state.phase === "gate" && state.gate && state.gate.player === seat.id)) ? " is-called" : ""}" style="--seat:${seat.color}">
        <p class="seat-kicker"><span>Player ${seat.id + 1}</span><button type="button" class="mood mood-${mood}" data-act="mood" data-player="${seat.id}" aria-label="${moodName}">${seat.want ? `<i class="bang">!</i>` : ""}</button></p>
        <h3 class="seat-name"><i style="background:${seat.color}"></i>${esc(seat.name)}</h3>
        <p class="seat-points"><b>${vp}</b> points</p>
        ${badge ? `<p><span class="seat-turn${((state.phase === "announce" && seat.id === state.current) || (state.phase === "gate" && state.gate && state.gate.player === seat.id)) ? " is-live" : ""}" style="background:${seat.color}">${esc(badge)}</span></p>` : ""}
        <p>People ${seat.pop}</p>
        ${marks ? `<p>${esc(marks)}</p>` : ""}
        ${cards}${devs}
      </aside>`;
    }).join("");

    const last = state.log.length ? `<p class="wood-log">${esc(state.log[state.log.length - 1])}</p>` : "";
    const banner = (title, text) => `<div class="wood wood-banner"><h2>${esc(title)}</h2><p>${esc(text)}</p>${last}</div>`;
    let bannerHTML = "";
    if (state.phase === "house") {
      const second = state.placeAt >= state.players.length;
      bannerHTML = banner(
        `${player.name}'s ${second ? "second" : "first"} house`,
        `Player ${player.id + 1} on the ${CORNER_NAME[player.id]} board. Step ${state.placeAt + 1} of ${state.placeQueue.length}. Click a glowing corner. ${second ? "This house collects nothing." : "This house collects every resource on the land around it. Desert gives nothing. Gold lets you choose."}`
      );
    } else if (state.phase === "road") {
      bannerHTML = banner("Road or ship from that house", `${player.name}, click a glowing edge. Use a ship when the house touches the sea. The recipes on the right switch between them.`);
    } else if (state.phase === "curse") {
      bannerHTML = banner("Place the curse", "Click a land hex. A watchtower keeps the curse away, and it cannot stay on the hex it already occupies. That hex produces nothing until a 7 or a knight moves it.");
    } else if (state.freeRoads > 0) {
      bannerHTML = banner("Road building", `Place ${state.freeRoads} free road${state.freeRoads === 1 ? "" : "s"}, or press Done on the recipes.`);
    } else if (state.freeRails > 0) {
      bannerHTML = banner("Lay the rails", `${state.freeRails} left to place. Click a glowing edge. A rail can run beside a road or on open land, from your roads, houses, or a station.`);
    } else if (state.phase === "pay") {
      bannerHTML = banner(player.name, "The matching numbers are paying.");
    } else if (state.phase === "actions") {
      const hints = {
        road: "Click a glowing edge to place the road.",
        ship: "Click a glowing edge to place the ship.",
        house: "Click a glowing corner for the house.",
        city: "Click one of your houses to raise a city.",
        tower: "Click a land hex you already border.",
        main: "Click a glowing corner. A gold ring is your house or city: the station joins that building.",
        stop: "Click a glowing corner. A gold ring is your house or city: the station joins that building.",
        rail: "Click the glowing edges. You place 2 rails. They can sit beside a road or on open land.",
      };
      const text = state.moving
        ? "Click one of your ships, then a glowing edge to move it."
        : (hints[state.build] || "Press a recipe on the right, then place it on the island. Trade if you want, then end the turn.");
      bannerHTML = banner(player.name, text);
    }

    const board = (inner, extra = "") => `<div class="wood wood-announce${extra}${state.diceLeave && state.phase === "announce" && !state.rules ? " is-leaving" : ""}">${inner}</div>`;
    const diceRow = (faces) => `<div class="catan-dice">${faces.map((n) => dieFace(n, state.rolling ? " is-rolling" : " is-settled")).join("")}</div>`;
    let centerHTML = "";
    if (state.rules) {
      centerHTML = board(`<h2>Rules</h2>${rulesHTML()}<button type="button" data-act="rules">Hide rules</button>`);
    } else if (state.phase === "order") {
      const seat = roller;
      if (seat >= 0) {
        const who = state.players[seat];
        centerHTML = board(`<p class="seat-kicker">Player ${seat + 1} · ${CORNER_NAME[seat]}</p>
          <h2 class="turn-call"><i style="background:${who.color}"></i>${esc(who.name)}</h2>
          <p>Roll one die. The highest places the first house. A tie rolls again.</p>
          ${state.dice ? diceRow(state.dice) : ""}
          <button type="button" data-act="roll-order" ${state.rolling ? "disabled" : ""}>Roll</button>`);
      }
    } else if (state.phase === "announce" || state.phase === "preroll") {
      const total = state.dice && state.dice.length > 1 ? state.dice.reduce((sum, face) => sum + face, 0) : 0;
      centerHTML = board(`<p class="seat-kicker">Next turn</p>
        <h2 class="turn-call"><i style="background:${player.color}"></i>${esc(player.name)}</h2>
        <p class="turn-sub">Player ${player.id + 1} · the dice are yours</p>
        ${state.dice ? diceRow(state.dice) : "<p>The dice are rolling.</p>"}
        <p class="roll-total${total && !state.rolling ? " is-show" : ""}">${total && !state.rolling ? `${state.dice.join(" and ")} · ${total}` : ""}</p>`);
    } else if (state.phase === "gate" && state.gate) {
      const who = state.players[state.gate.player];
      centerHTML = board(`<p class="seat-kicker">Pass the screen</p>
        <h2 class="turn-call"><i style="background:${who.color}"></i>${esc(who.name)}</h2>
        <p>${esc(who.name)} needs to ${esc(state.gate.why)}. Cards stay hidden until that player takes the screen.</p>
        <button type="button" data-act="gate">I'm ${esc(who.name)}</button>`);
    } else if (state.phase === "gold" && state.goldQueue[0]) {
      const item = state.goldQueue[0];
      const who = state.players[item.player];
      centerHTML = board(`<p class="seat-kicker">Player ${who.id + 1}</p><h2>${esc(who.name)}, pick one</h2>
        <p>${item.left > 1 ? `The gold pays ${item.left}. Choose one card, then the next.` : "Choose one card. It goes to your hand."}</p>
        <div class="gold-pick">${RESOURCES.map((res) => `<button type="button" class="pay-card res-${res}" data-act="gold" data-res="${res}" ${state.bank[res] <= 0 ? "disabled" : ""}><b>${LABEL[res]}</b></button>`).join("")}</div>`, " is-gold");
    } else if (state.phase === "discard" && state.discardQueue[0]) {
      const item = state.discardQueue[0];
      const who = state.players[item.player];
      centerHTML = board(`<p class="seat-kicker">Player ${who.id + 1}</p><h2>${esc(who.name)}, discard ${item.need}</h2>
        <p>More than 7 cards. Half, rounded down. Chosen ${sumBag(state.discardPick)} of ${item.need}.</p>
        <div class="catan-hand">${RESOURCES.map((res) => `<span class="catan-chip res-${res}">${LABEL[res]} ${who.hand[res]}
          <button type="button" data-act="discard-dec" data-res="${res}">−</button>
          ${state.discardPick[res]}
          <button type="button" data-act="discard-inc" data-res="${res}">+</button></span>`).join("")}</div>
        <button type="button" data-act="discard-ok" ${sumBag(state.discardPick) === item.need ? "" : "disabled"}>Discard</button>`);
    } else if (state.phase === "plenty") {
      centerHTML = board(`<h2>Year of plenty</h2><p>${state.plentyLeft} left from the bank.</p>
        <div class="catan-hand">${RESOURCES.map((res) => chip(res, `${LABEL[res]} (${state.bank[res]})`, "plenty", { disabled: state.bank[res] <= 0 })).join("")}</div>`);
    } else if (state.phase === "mono") {
      centerHTML = board(`<h2>Monopoly</h2><p>Name a resource. You take all of it from the other players.</p>
        <div class="catan-hand">${RESOURCES.map((res) => chip(res, LABEL[res], "mono")).join("")}</div>`);
    } else if (state.phase === "offer" && state.pendingOffer) {
      const offer = state.pendingOffer;
      const from = state.players[offer.from];
      const to = state.players[offer.to];
      const bagText = (bag) => RESOURCES.filter((res) => bag[res]).map((res) => `${bag[res]} ${LABEL[res]}`).join(", ") || "nothing";
      centerHTML = board(`<p class="seat-kicker">Player ${to.id + 1}</p><h2>${esc(to.name)}</h2>
        <p>${esc(from.name)} offers ${esc(bagText(offer.give))} for ${esc(bagText(offer.want))}.</p>
        <button type="button" data-act="accept">Accept</button>
        <button type="button" data-act="decline">Decline</button>`);
    } else if (state.phase === "win") {
      const winner = state.players[state.winner];
      const lines = state.players.map((seat) => `<p class="seat-name"><i style="background:${seat.color}"></i>${esc(seat.name)} · ${totalVP(state, seat.id)} points</p>`).join("");
      centerHTML = board(`<h2>${winner ? esc(winner.name) : "Someone"} wins</h2><p>First to 16. Hidden victory cards are counted.</p>${lines}`);
    } else if (state.showTrade && state.phase === "actions") {
      const offer = state.offer || { give: emptyHand(), want: emptyHand(), target: null };
      centerHTML = board(`<h2>Trade</h2>
        <p>The bank gives 1 card for 4 of another.</p>
        <div class="catan-hand">${RESOURCES.map((res) => chip(res, LABEL[res], "bank-give", { on: state.bankGive === res })).join("")}</div>
        <div class="catan-hand">${RESOURCES.map((res) => chip(res, LABEL[res], "bank-want", { on: state.bankWant === res })).join("")}</div>
        <button type="button" data-act="bank" ${player.hand[state.bankGive] >= 4 && state.bank[state.bankWant] > 0 && state.bankGive !== state.bankWant ? "" : "disabled"}>Trade 4 ${LABEL[state.bankGive]} for ${LABEL[state.bankWant]}</button>
        <p>Or offer one player. They accept or decline.</p>
        <div class="catan-hand">${RESOURCES.map((res) => `<span class="catan-chip res-${res}">give ${offer.give[res]} <button type="button" data-act="give-dec" data-res="${res}">−</button><button type="button" data-act="give-inc" data-res="${res}">+</button></span>`).join("")}</div>
        <div class="catan-hand">${RESOURCES.map((res) => `<span class="catan-chip res-${res}">want ${offer.want[res]} <button type="button" data-act="want-dec" data-res="${res}">−</button><button type="button" data-act="want-inc" data-res="${res}">+</button></span>`).join("")}</div>
        <div class="seat-devs">${state.players.filter((other) => other.id !== player.id).map((other) => `<button type="button" data-act="target" data-player="${other.id}" class="${offer.target === other.id ? "is-on" : ""}">${esc(other.name)}</button>`).join("")}</div>
        <button type="button" data-act="propose" ${offerValid() ? "" : "disabled"}>Propose</button>
        <button type="button" data-act="trade">Close</button>`);
    }
    const holdCenter = state.showTrade || ["announce", "pay", "gold", "discard", "gate", "win", "offer", "plenty", "mono"].includes(state.phase);
    if (!holdCenter && state.moodFor != null && state.players[state.moodFor]) {
      const who = state.players[state.moodFor];
      const mood = who.mood ?? 2;
      const label = ["Not happy", "In the middle", "Happy"][mood];
      const want = who.want === "stations"
        ? "They want train stations. A main station or a smaller stop will do."
        : who.want === "homes"
          ? "They want more houses and roads."
          : "Nothing new right now. Houses, roads, and stations keep a big crowd content.";
      centerHTML = board(`<p class="seat-kicker">People of ${esc(who.name)}</p>
        <h2 class="turn-call"><i style="background:${who.color}"></i>${label}</h2>
        <p>${want}</p>
        <p>Once you have 8 people, an unhappy crowd loses one person each turn. A train line that reaches your station brings an extra person at the start of your turn.</p>
        <button type="button" data-act="mood" data-player="${who.id}">Close</button>`);
    }

    const pieces = stock(state, player.id);
    const action = state.phase === "actions" && !state.freeRoads && !state.freeRails && state.rolled;
    const setupRoad = state.phase === "road";
    const kinds = setupRoad ? anchorKinds(state) : { road: false, ship: false };
    const recipe = (act, extra, title, cost, on, enabled) =>
      `<button type="button" data-act="${act}" ${extra} class="${on ? "is-on" : ""}" ${enabled ? "" : "disabled"}><strong>${esc(title)}</strong><em>${esc(cost)}</em></button>`;
    const note = state.phase === "order" ? "Recipes open after the houses are placed."
      : state.phase === "house" ? "Place the house on a glowing corner first."
      : state.phase === "pay" ? "The matching numbers are paying."
      : state.phase === "announce" || state.phase === "preroll" ? (state.rolled ? "The dice have landed." : "The dice are rolling.")
      : state.phase === "curse" ? "Place the curse, then the recipes open."
      : state.phase === "gate" ? "Waiting for the next player."
      : action || setupRoad || state.freeRoads > 0 ? "Press a recipe, then place it on the island."
      : "Recipes open on your turn.";
    const roadBtn = setupRoad
      ? recipe("kind", 'data-kind="road"', "Road", "from the house", state.build === "road", kinds.road)
      : recipe("mode", 'data-mode="road"', "Road", state.freeRoads > 0 ? "free" : "1 brick, 1 wood", state.build === "road", state.freeRoads > 0 ? pieces.road > 0 : action && canAfford(player, COST.road) && pieces.road > 0);
    const shipBtn = !state.hasSea ? "" : setupRoad
      ? recipe("kind", 'data-kind="ship"', "Ship", "if the house touches sea", state.build === "ship", kinds.ship)
      : recipe("mode", 'data-mode="ship"', "Ship", "1 wood, 1 sheep", state.build === "ship", action && canAfford(player, COST.ship) && pieces.ship > 0);
    const recipes = `<aside class="wood wood-recipes">
      ${backBtn}
      <h2>Recipes</h2>
      <p>${esc(note)}</p>
      ${roadBtn}
      ${shipBtn}
      ${recipe("mode", 'data-mode="house"', "House", "brick, wood, wheat, sheep", state.build === "house", action && canAfford(player, COST.house) && pieces.house > 0)}
      ${recipe("mode", 'data-mode="city"', "City", "3 ore, 2 wheat", state.build === "city", action && canAfford(player, COST.city) && pieces.city > 0)}
      ${recipe("mode", 'data-mode="main"', "Main station", "8 people, 2 wood, 2 brick, 2 ore", state.build === "main", action && canAfford(player, COST.main) && player.pop >= 8 && pieces.main > 0)}
      ${recipe("mode", 'data-mode="stop"', "Train station", "4 people, 1 wood, 1 brick, 1 ore", state.build === "stop", action && canAfford(player, COST.stop) && player.pop >= 4 && pieces.stop > 0)}
      ${recipe("mode", 'data-mode="rail"', "Rails", state.freeRails > 0 ? `${state.freeRails} to place` : "1 wood, 1 ore · get 2", state.build === "rail", state.freeRails > 0 || (action && canAfford(player, COST.rail) && pieces.rail > 0))}
      ${recipe("mode", 'data-mode="tower"', "Watchtower", "2 wood, 1 wheat, 5 people", state.build === "tower", action && canAfford(player, COST.tower) && player.pop >= 5)}
      ${recipe("buy", "", "Development card", "ore, wheat, sheep", false, action && canAfford(player, COST.dev) && state.deck.length > 0)}
      ${state.hasSea ? recipe("move", "", "Move a ship", "once a turn", state.moving, action && !state.shipMoved) : ""}
      ${state.freeRoads > 0 || state.freeRails > 0 ? `<button type="button" data-act="free-done"><strong>Done</strong><em></em></button>` : ""}
      ${action ? `<button type="button" data-act="trade" class="${state.showTrade ? "is-on" : ""}"><strong>Trade</strong><em>bank or a player</em></button>` : ""}
      ${action ? `<button type="button" data-act="end"><strong>End turn</strong><em></em></button>` : ""}
      ${(state.build || state.moving) && state.phase === "actions" && !state.freeRoads && !state.freeRails ? `<button type="button" data-act="cancel"><strong>Cancel</strong><em></em></button>` : ""}
      <button type="button" data-act="rules"><strong>${state.rules ? "Hide rules" : "Rules"}</strong><em></em></button>
    </aside>`;

    root.classList.toggle("has-bottom", state.players.length > 2);
    root.innerHTML = `${seats}${bannerHTML}${centerHTML}${recipes}`;
    const mid = mapMid(layoutOf(true));
    root.querySelectorAll(".wood-announce").forEach((node) => {
      node.style.left = `${mid.x}px`;
      node.style.top = `${mid.y}px`;
    });
    present(false);
    if ((state.phase === "announce" || state.phase === "preroll") && !state.rolling && !state.rolled) {
      state.phase = "announce";
      state.rolling = true;
      rollAnimated(2, (faces) => {
        state.dice = faces.slice();
        state.rolled = true;
        state.rolling = false;
        render();
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduceMotion) {
          finishRoll(state, faces);
          render();
          return;
        }
        setTimeout(() => {
          if (!state || state.phase !== "announce") return;
          const total = faces.reduce((sum, face) => sum + face, 0);
          state.diceLeave = true;
          state.fxRoll = { at: performance.now(), total, faces: faces.slice(), cards: [], paidAt: 0 };
          render();
          setTimeout(() => {
            if (!state || state.phase !== "announce") return;
            const next = resolveRoll(state, faces);
            state.afterPay = next;
            state.phase = "pay";
            state.diceLeave = false;
            if (state.fxRoll) {
              state.fxRoll.total = total;
              state.fxRoll.cards = state.fxCards || [];
              state.fxRoll.paidAt = performance.now();
            }
            render();
            const count = state.fxRoll ? state.fxRoll.cards.length : 0;
            const fly = count ? PAY_HOLD + PAY_FLY + 220 : 980;
            setTimeout(() => {
              if (!state || state.phase !== "pay") return;
              releasePay(state);
              render();
            }, fly);
          }, 760);
        }, 680);
      });
    }
  };

  const rollAnimated = (count, done) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const faces = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 6));
    if (reduce) {
      done(faces);
      return;
    }
    state.rolling = true;
    state.dice = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 6));
    render();
    root.querySelector(".wood-announce")?.classList.add("is-enter");
    const gaps = [60, 60, 70, 80, 90, 110, 140, 180];
    let step = 0;
    const tick = () => {
      if (!state || shell.hidden) return;
      const els = [...root.querySelectorAll(".wood-announce .catan-die")];
      if (step >= gaps.length) {
        state.dice = faces.slice();
        state.rolling = false;
        done(faces);
        return;
      }
      const next = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 6));
      state.dice = next;
      if (els.length === count) els.forEach((el, index) => paintDie(el, next[index]));
      else render();
      const wait = gaps[step];
      step += 1;
      setTimeout(tick, wait);
    };
    setTimeout(tick, 50);
  };

  const clickAt = (x, y) => {
    if (!state || !state.board || state.rolling || state.phase === "gate" || state.phase === "announce" || state.phase === "pay" || state.phase === "win") return;
    const hit = pickAt(x, y, layoutOf());
    if (hit.kind === "vertex" && state.build === "city") placeCity(state, hit.key);
    else if (hit.kind === "vertex" && (state.build === "main" || state.build === "stop")) placeStation(state, hit.key, state.build);
    else if (hit.kind === "vertex") placeHouse(state, hit.key);
    else if (hit.kind === "edge" && state.moving) {
      if (!state.moveFrom) {
        if (canMoveShip(state, hit.key)) state.moveFrom = hit.key;
      } else if (hit.key === state.moveFrom) state.moveFrom = null;
      else moveShip(state, state.moveFrom, hit.key);
    } else if (hit.kind === "edge" && (state.build === "rail" || state.freeRails > 0)) placeRail(state, hit.key);
    else if (hit.kind === "edge") {
      const kind = state.phase === "road" ? state.build : (state.build === "ship" ? "ship" : "road");
      placeRoute(state, hit.key, kind || "road");
      if (state.freeRoads === 0 && state.build == null && state.phase !== "win" && state.phase !== "house" && state.phase !== "road" && state.rolled) {
        state.phase = "actions";
      }
    } else if (hit.kind === "hex" && state.phase === "curse") placeCurse(state, hit.key);
    else if (hit.kind === "hex" && state.build === "tower") buildTower(state, hit.key);
    render();
  };

  const bump = (bag, res, dir, limitBag) => {
    const next = (bag[res] || 0) + dir;
    if (next < 0) return;
    if (limitBag && next > limitBag[res]) return;
    bag[res] = next;
  };

  const offerValid = () => {
    const offer = state.offer;
    if (!offer || offer.target == null) return false;
    let giveN = 0;
    let wantN = 0;
    for (const res of RESOURCES) {
      if (offer.give[res] && offer.want[res]) return false;
      if (offer.give[res] > state.players[state.current].hand[res]) return false;
      giveN += offer.give[res];
      wantN += offer.want[res];
    }
    return giveN > 0 && wantN > 0;
  };

  const onAct = (btn) => {
    const act = btn.dataset.act;
    btn.classList.remove("is-tap");
    void btn.offsetWidth;
    btn.classList.add("is-tap");
    btn.addEventListener("animationend", () => btn.classList.remove("is-tap"), { once: true });
    if (!state) state = menuState();
    if (act === "back") {
      if (!state.board || state.phase === "menu" || state.phase === "color" || state.phase === "map") {
        if (state.phase === "map") state.phase = "color";
        else if (state.phase === "color") state.phase = "menu";
        else close();
      } else {
        fx = [];
        resetView();
        state = menuState();
      }
      render();
      return;
    }
    if (act === "rules") {
      state.rules = !state.rules;
      render();
      return;
    }
    if (act === "mood") {
      if (state.rolling || state.phase === "announce" || state.phase === "pay") return;
      const id = Number(btn.dataset.player);
      state.moodFor = state.moodFor === id ? null : id;
      render();
      return;
    }
    if (state.rolling) return;
    if (act === "count") {
      state.phase = "color";
      state.count = Number(btn.dataset.n);
      state.seats = [];
    } else if (act === "color") {
      state.seats.push(btn.dataset.color);
      if (state.seats.length >= state.count) state.phase = "map";
    } else if (act === "map") {
      resetView();
      state = createMatch(state.seats, btn.dataset.map, Math.floor(Math.random() * 1e9));
      state.rules = false;
      cacheKey = "";
    } else if (act === "roll-order") {
      state.dice = null;
      rollAnimated(1, (faces) => {
        const seat = state.players.findIndex((item) => item.orderRoll == null);
        state.players[seat].orderRoll = faces[0];
        log(state, `${state.players[seat].name} rolls ${faces[0]}.`);
        resolveOrder(state);
        render();
      });
      return;
    } else if (act === "gate") openGate(state);
    else if (act === "kind") {
      state.rules = false;
      state.build = btn.dataset.kind;
    }
    else if (act === "roll-turn") {
      rollAnimated(2, (faces) => {
        finishRoll(state, faces);
        render();
      });
      return;
    } else if (act === "trade") {
      state.showTrade = !state.showTrade;
      if (state.showTrade && !state.offer) state.offer = { give: emptyHand(), want: emptyHand(), target: null };
    } else if (act === "mode" && btn.dataset.mode === "rail") {
      state.showTrade = false;
      state.rules = false;
      state.moodFor = null;
      state.moving = false;
      state.moveFrom = null;
      if (state.build === "rail") finishFree(state);
      else beginRails(state);
    } else if (act === "mode") {
      state.showTrade = false;
      state.rules = false;
      state.moodFor = null;
      state.moving = false;
      state.moveFrom = null;
      state.build = state.build === btn.dataset.mode ? null : btn.dataset.mode;
    } else if (act === "cancel") {
      state.build = null;
      state.moving = false;
      state.moveFrom = null;
    } else if (act === "buy") buyCard(state);
    else if (act === "dev") playDev(state, Number(btn.dataset.index));
    else if (act === "gold") {
      const rect = btn.getBoundingClientRect();
      const box = canvas.getBoundingClientRect();
      if (takeGold(state, btn.dataset.res)) {
        state.giftFrom = {
          x: rect.left + rect.width / 2 - box.left,
          y: rect.top + rect.height / 2 - box.top,
        };
      }
    }
    else if (act === "discard-inc") bump(state.discardPick, btn.dataset.res, 1, state.players[state.discardQueue[0].player].hand);
    else if (act === "discard-dec") bump(state.discardPick, btn.dataset.res, -1);
    else if (act === "discard-ok") confirmDiscard(state);
    else if (act === "plenty") takePlenty(state, btn.dataset.res);
    else if (act === "mono") playMono(state, btn.dataset.res);
    else if (act === "bank-give") state.bankGive = btn.dataset.res;
    else if (act === "bank-want") state.bankWant = btn.dataset.res;
    else if (act === "bank") bankTrade(state, state.bankGive, state.bankWant);
    else if (act === "give-inc" || act === "give-dec" || act === "want-inc" || act === "want-dec" || act === "target") {
      if (!state.offer) state.offer = { give: emptyHand(), want: emptyHand(), target: null };
      if (act === "target") state.offer.target = Number(btn.dataset.player);
      if (act === "give-inc") bump(state.offer.give, btn.dataset.res, 1, state.players[state.current].hand);
      if (act === "give-dec") bump(state.offer.give, btn.dataset.res, -1);
      if (act === "want-inc") bump(state.offer.want, btn.dataset.res, 1);
      if (act === "want-dec") bump(state.offer.want, btn.dataset.res, -1);
    } else if (act === "propose" && offerValid()) {
      state.pendingOffer = {
        from: state.current,
        to: state.offer.target,
        give: { ...state.offer.give },
        want: { ...state.offer.want },
      };
      state.showTrade = false;
      showPlayer(state, state.offer.target, "offer", "answer the trade");
    } else if (act === "accept" && state.pendingOffer) {
      const offer = state.pendingOffer;
      const from = state.players[offer.from];
      const to = state.players[offer.to];
      const ok = RESOURCES.every((res) => from.hand[res] >= offer.give[res] && to.hand[res] >= offer.want[res]);
      if (ok) {
        for (const res of RESOURCES) {
          from.hand[res] -= offer.give[res];
          to.hand[res] += offer.give[res];
          to.hand[res] -= offer.want[res];
          from.hand[res] += offer.want[res];
        }
        log(state, `${to.name} accepts ${from.name}'s trade.`);
      } else log(state, "The trade no longer fits those hands.");
      state.pendingOffer = null;
      state.offer = null;
      showPlayer(state, state.current, "actions", "continue your turn");
    } else if (act === "decline") {
      log(state, `${state.players[state.pendingOffer.to].name} declines.`);
      state.pendingOffer = null;
      state.offer = null;
      showPlayer(state, state.current, "actions", "continue your turn");
    } else if (act === "move") {
      state.build = null;
      state.moving = !state.moving;
      state.moveFrom = null;
    } else if (act === "free-done") finishFree(state);
    else if (act === "end") endTurn(state);
    render();
  };

  const close = () => {
    loopOn = false;
    shell.hidden = true;
    root.innerHTML = "";
    document.body.style.overflow = "";
    state = null;
    uiStamp = "";
  };

  const frame = (now) => {
    if (!loopOn) return;
    draw(now);
    requestAnimationFrame(frame);
  };

  openButton.addEventListener("click", () => {
    if (openButton.hidden) return;
    state = menuState();
    shell.hidden = false;
    document.body.style.overflow = "hidden";
    fitCanvas();
    render();
    if (!loopOn) {
      loopOn = true;
      requestAnimationFrame(frame);
    }
  });

  root.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-act]");
    if (!btn || !root.contains(btn)) return;
    onAct(btn);
  });

  shell.addEventListener("wheel", (event) => {
    if (shell.hidden || !state || !state.board) return;
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const mx = event.clientX - rect.left;
    const my = event.clientY - rect.top;
    let dy = event.deltaY;
    if (event.deltaMode === 1) dy *= 16;
    else if (event.deltaMode === 2) dy *= 120;
    const lay = layoutOf();
    const next = Math.min(3.4, Math.max(1, viewZoom * Math.exp(-dy * 0.0016)));
    if (Math.abs(next - viewZoom) < 0.001) return;
    if (next <= 1.01) {
      resetView();
      return;
    }
    const wx = (mx - lay.ox) / lay.size;
    const wy = (my - lay.oy) / lay.size;
    viewZoom = next;
    const zoomed = layoutOf();
    const size = lay.base * viewZoom;
    viewPanX += mx - wx * size - zoomed.ox;
    viewPanY += my - wy * size - zoomed.oy;
  }, { passive: false });

  canvas.addEventListener("pointerdown", (event) => {
    if (shell.hidden || !state || !state.board) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    pushMotion({ kind: "ripple", x, y, key: "" });
    clickAt(x, y);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (shell.hidden || !state || !state.board) return;
    const rect = canvas.getBoundingClientRect();
    const lay = layoutOf();
    const hit = pickAt(event.clientX - rect.left, event.clientY - rect.top, lay);
    state.hover = hit.key ? hit : null;
    canvas.style.cursor = hit.key ? "pointer" : "default";
  });

  window.addEventListener("resize", () => {
    if (shell.hidden) return;
    fitCanvas();
  });
})();
