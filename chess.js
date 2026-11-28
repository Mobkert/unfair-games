(() => {
  const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const ALL = ORTHO.concat(DIAG);
  const KNIGHT = [[1, 2], [1, -2], [-1, 2], [-1, -2], [2, 1], [2, -1], [-2, 1], [-2, -1]];

  const KITS = {
    classic: {
      name: "Classic",
      blurb: "The normal pieces. Pawns, knights, bishops, rooks, and a queen.",
      back: ["rook", "knight", "bishop", "king", "queen", "bishop", "knight", "rook"],
      pawn: "pawn",
      promo: ["queen", "rook", "bishop", "knight"],
    },
    breach: {
      name: "Breach",
      blurb: "Cannons plant after three steps. Lancers can strike again.",
      back: ["ram", "lancer", "archer", "king", "banner", "archer", "lancer", "ram"],
      pawn: "cannon",
      promo: ["banner", "ram", "archer", "lancer"],
    },
    echo: {
      name: "Echo",
      blurb: "Pawns step back. Twin knights echo. The long pieces are shorter.",
      back: ["pillar", "twin", "glass", "king", "prism", "glass", "twin", "pillar"],
      pawn: "wisp",
      promo: ["prism", "pillar", "glass", "twin"],
    },
  };

  const NAME = {
    king: "King",
    queen: "Queen",
    rook: "Rook",
    bishop: "Bishop",
    knight: "Knight",
    pawn: "Pawn",
    cannon: "Cannon",
    lancer: "Lancer",
    ram: "Ram",
    archer: "Archer",
    banner: "Banner",
    wisp: "Wisp",
    twin: "Twin",
    glass: "Glass",
    pillar: "Pillar",
    prism: "Prism",
  };

  const LETTER = {
    king: "K",
    queen: "Q",
    rook: "R",
    bishop: "B",
    knight: "N",
    pawn: "P",
    cannon: "C",
    lancer: "L",
    ram: "M",
    archer: "A",
    banner: "F",
    wisp: "W",
    twin: "T",
    glass: "G",
    pillar: "I",
    prism: "Z",
  };

  const VALUE = {
    pawn: 1,
    wisp: 1,
    cannon: 2,
    knight: 3,
    lancer: 4,
    twin: 3,
    bishop: 3,
    archer: 3,
    glass: 3,
    rook: 5,
    ram: 5,
    pillar: 4,
    queen: 9,
    banner: 8,
    prism: 8,
    king: 100,
  };

  const RULES = {
    classic: [
      ["Pawn", "One square forward, or two on its first move. Captures one square diagonally forward. En passant works. Promotes on the far side."],
      ["Knight", "Jumps in an L."],
      ["Bishop", "Any number of squares diagonally."],
      ["Rook", "Any number of squares straight. The king castles with a rook."],
      ["Queen", "Any number of squares straight or diagonally."],
      ["King", "One square any way. Short castle is down the screen, long castle is up."],
    ],
    breach: [
      ["Cannon", "Walks one square forward. After three walks it stays put. It captures only with its shot: exactly two squares forward, and the square between must be empty. Every cannon on your side shares that shot. After it fires, it is ready again on your eighth turn."],
      ["Lancer", "Jumps in an L. If that jump takes a piece, it may step one more square up, down, left, or right, and that step can take a piece too. You can stop after the jump."],
      ["Ram", "Slides any distance straight. It captures only from two or more squares away. The king castles with a ram."],
      ["Archer", "Slides any distance diagonally. It captures only within four squares."],
      ["Banner", "Slides like a queen, up to five squares."],
      ["King", "One square any way. Short castle is down, long castle is up."],
    ],
    echo: [
      ["Wisp", "Moves and captures like a pawn, including the first double step and en passant. It may also step one square straight back onto an empty square. Promotes on the far side."],
      ["Twin", "Jumps in an L. If it lands on an empty square, one other twin may step one square any way onto an empty square. That step cannot capture. You can skip it."],
      ["Glass", "Slides diagonally up to four squares. After it captures, it skips your next turn and does not attack during that turn."],
      ["Pillar", "Slides straight up to five squares. The king castles with a pillar."],
      ["Prism", "Each move is either a queen slide of up to four squares, or one knight jump."],
      ["King", "One square any way. Short castle is down, long castle is up."],
    ],
  };

  let uid = 1;

  let seats = 2;
  let bots = { w: false, b: false, r: false, u: false };
  const other = (side) => (side === "w" ? "b" : "w");
  const forward = (side) => (side === "w" ? 1 : -1);
  const homeFile = (side) => (side === "w" ? 0 : 7);
  const promoFile = (side) => (side === "w" ? 7 : 0);
  function seatList() {
    if (seats >= 4) return ["w", "b", "r", "u"];
    if (seats === 3) return ["w", "b", "r"];
    return ["w", "b"];
  }
  function spanForSeats() {
    if (seats >= 4) return 14;
    if (seats === 3) return 12;
    return 8;
  }
  function boardN() {
    if (typeof state !== "undefined" && state && state.board && state.board.length) return state.board.length;
    return spanForSeats();
  }
  const onBoard = (f, r) => {
    const n = boardN();
    return f >= 0 && r >= 0 && f < n && r < n;
  };
  function stepOf(side) {
    if (side === "b") return [-1, 0];
    if (side === "r") return [0, 1];
    if (side === "u") return [0, -1];
    return [1, 0];
  }
  function pawnFace(piece) {
    return stepOf(piece ? piece.side : "w");
  }
  function pawnPlus(piece) {
    const [df, dr] = stepOf(piece.side);
    if (df !== 0) return [[df, 0], [0, 1], [0, -1]];
    return [[0, dr], [1, 0], [-1, 0]];
  }
  function lockPawn() {}
  function isPromo(piece, f, r, move) {
    const n = boardN();
    const side = piece && piece.side ? piece.side : piece;
    const [df, dr] = (move && move.faceF != null)
      ? [move.faceF, move.faceR]
      : (piece && piece.side ? pawnFace(piece) : stepOf(side));
    if (df === 1) return f === n - 1;
    if (df === -1) return f === 0;
    if (dr === 1) return r === n - 1;
    if (dr === -1) return r === 0;
    return false;
  }
  function floodBox(rot) {
    if (rot && seats > 2) return { w: 3, h: 2 };
    return { w: 2, h: 3 };
  }
  function botTurn() {
    return !!(state && state.turn && bots[state.turn]);
  }
  const rookish = (type) => type === "rook" || type === "ram" || type === "pillar";
  const isKnightDelta = (df, dr) => {
    const a = Math.abs(df);
    const b = Math.abs(dr);
    return (a === 1 && b === 2) || (a === 2 && b === 1);
  };

  function makePiece(side, type) {
    uid += 1;
    return { uid, side, type, moved: false, walks: 0, rests: false, frozen: false };
  }

  function eachPiece(state, fn) {
    const files = state.board.length;
    const ranks = state.board[0].length;
    for (let f = 0; f < files; f += 1) {
      for (let r = 0; r < ranks; r += 1) {
        const piece = state.board[f][r];
        if (piece) fn(piece, f, r);
      }
    }
  }

  function emptyState(turn, kits, span) {
    const n = span || 8;
    const hands = {};
    const seal = {};
    const cannon = {};
    const kitMap = { ...(kits || {}) };
    seatList().forEach((side) => {
      hands[side] = null;
      seal[side] = null;
      cannon[side] = 0;
      if (!kitMap[side]) kitMap[side] = "classic";
    });
    return {
      board: Array.from({ length: n }, () => Array(n).fill(null)),
      turn: turn || "w",
      kits: kitMap,
      cannonCd: cannon,
      ep: null,
      ply: 0,
      pool: [],
      hands,
      seal,
      mines: [],
      holes: [],
      decoys: [],
      floods: [],
      smokes: [],
      past: [],
    };
  }

  function startGame() {
    const span = spanForSeats();
    const kits = {};
    seatList().forEach((side) => { kits[side] = "classic"; });
    const state = emptyState("w", kits, span);
    const margin = Math.floor((span - 8) / 2);
    seatList().forEach((side) => {
      const kit = KITS[state.kits[side]];
      const [df, dr] = stepOf(side);
      for (let i = 0; i < 8; i += 1) {
        let f;
        let r;
        let pf;
        let pr;
        if (df !== 0) {
          f = df > 0 ? 0 : span - 1;
          r = margin + i;
          pf = f + df;
          pr = r;
        } else {
          r = dr > 0 ? 0 : span - 1;
          f = margin + i;
          pf = f;
          pr = r + dr;
        }
        state.board[f][r] = makePiece(side, kit.back[i]);
        state.board[pf][pr] = makePiece(side, kit.pawn);
      }
    });
    beginSide(state);
    eachPiece(state, (piece, f, r) => {
      piece.homeF = f;
      piece.homeR = r;
    });
    return state;
  }

  function cloneState(state) {
    return {
      board: state.board.map((col) => col.map((piece) => (piece ? { ...piece } : null))),
      turn: state.turn,
      kits: { ...state.kits },
      cannonCd: { ...state.cannonCd },
      ep: state.ep ? { ...state.ep } : null,
      ply: state.ply || 0,
      mines: (state.mines || []).map((field) => ({
        f: field.f,
        r: field.r,
        until: field.until,
        side: field.side,
        mines: new Set(field.mines),
        open: new Set(field.open),
      })),
      holes: (state.holes || []).map((hole) => ({ ...hole })),
      decoys: (state.decoys || []).map((decoy) => ({ ...decoy })),
      floods: (state.floods || []).map((flood) => ({ ...flood })),
      smokes: (state.smokes || []).map((smoke) => ({ ...smoke })),
    };
  }

  const POWER = {
    mine: { name: "Mines", weight: 5, blurb: "Place a 4 by 4 minesweeper patch. It stays for 15 moves. A piece that steps on a mine is destroyed." },
    tess: { name: "Tesseract", weight: 5, blurb: "The screen folds through a tesseract and five pieces scramble to empty squares. It will not leave the side to move in check." },
    boom: { name: "Dynamite", weight: 5, blurb: "Throw dynamite at an enemy pawn. The pawn is removed." },
    hole: { name: "Hole", weight: 5, blurb: "Remove a 2 by 2 patch for 5 moves. Pawns fall in. Other pieces cannot enter or pass through it. It cannot cover another side's home rank, or the pawn rank in front of it." },
    frost: { name: "Freeze", weight: 5, blurb: "Freeze an enemy piece, not the king, for 4 moves. It cannot move, but it still attacks." },
    rewind: { name: "Rewind", weight: 5, blurb: "Undo the last full round. Two players go back two moves, three go back three, and four go back four. This still spends your turn." },
    snipe: { name: "Sniper", weight: 1, blurb: "Choose any piece except a king. A rifle cocks, aims, and removes it." },
    decoy: { name: "Decoy", weight: 5, blurb: "Plant a fake piece on an empty square for 15 moves. A piece that captures it is destroyed too. A king captures it and stays." },
    gamble: { name: "Gamble", weight: 5, blurb: "A pawn spins through pieces, slower and slower, then becomes one at random. Sometimes the pawn is deleted." },
    spark: { name: "Firework", weight: 5, blurb: "Strap a firework to one of your pawns. It flies in a straight line toward the enemy. If it hits a piece, both are destroyed in a burst. If the path is empty, only the pawn is lost." },
    dash: { name: "Dash", weight: 0.2, blurb: "Legendary, and rarer than the rare powers. Choose a pawn, then a direction: forward, up, or down. It dashes up to three squares that way, taking every piece in the way. A board edge or a hole is a wall, and the dash ends there." },
    puppet: { name: "Puppet", weight: 5, blurb: "Choose an enemy pawn, then move it one step with that pawn's own moves. Captures and promotion count. This spends your turn." },
    feather: { name: "Feather", weight: 5, blurb: "A feather sits on the piece you choose for 5 moves. That piece can jump over any piece, yours or the enemy's. A king or a pawn shows a circle on the square just past a piece in its way." },
    storm: { name: "Storm", weight: 5, blurb: "Every pawn of yours steps one square forward when the square ahead is empty." },
    curse: { name: "Curse", weight: 5, blurb: "An enemy piece, not a king or a pawn, moves as a king or a pawn for 4 moves. The game does not tell you which." },
    banish: { name: "Banish", weight: 5, blurb: "Send an enemy piece, not the king, back to the square where it started. If that square is taken, it goes to the nearest empty square." },
    combo: { name: "Combo", weight: 5, blurb: "Mark one of your pawns or knights for 4 of your moves. This does not spend your turn. After a pawn captures, it steps forward and can capture again, up to 3 pieces. After a knight captures, it steps one square forward, then captures in an L, and can keep doing that, up to 3 pieces." },
    misfile: { name: "Misfile", weight: 5, blurb: "Swap two of your pieces. Kings stay where they are." },
    flood: { name: "Flood", weight: 1, blurb: "Hide a 2 by 3 patch. It cannot cover a king. After 1 to 6 moves a flood warning flashes over it. Both players get one more move, then the flood destroys everything there." },
    smoke: { name: "Smoke", weight: 5, blurb: "Cover a 2 by 2 patch in smoke for 5 moves. You can see the pieces inside it. The other player cannot." },
  };
  const POWER_IDS = Object.keys(POWER);

  function pickWeighted(ids, count) {
    const bag = ids.slice();
    const out = [];
    while (out.length < count && bag.length) {
      const weights = bag.map((id) => POWER[id].weight);
      let roll = Math.random() * weights.reduce((sum, n) => sum + n, 0);
      let index = bag.length - 1;
      for (let i = 0; i < bag.length; i += 1) {
        roll -= weights[i];
        if (roll <= 0) {
          index = i;
          break;
        }
      }
      out.push(bag.splice(index, 1)[0]);
    }
    return out;
  }

  function held(piece, state) {
    return !!(piece && piece.hold && piece.hold > state.ply);
  }

  function actingType(piece, boardState) {
    if (piece && piece.curse && piece.curse.until > boardState.ply) return piece.curse.type;
    return piece ? piece.type : "";
  }

  function hasFeather(piece, boardState) {
    return !!(piece && piece.feather && piece.feather > boardState.ply);
  }

  function holeAt(state, f, r) {
    return (state.holes || []).some((hole) => state.ply < hole.until && f >= hole.f && f < hole.f + 2 && r >= hole.r && r < hole.r + 2);
  }

  function fieldAt(state, f, r) {
    return (state.mines || []).find((field) => state.ply < field.until && f >= field.f && f < field.f + 4 && r >= field.r && r < field.r + 4) || null;
  }

  function decoyAt(boardState, f, r) {
    return (boardState.decoys || []).find((decoy) => boardState.ply < decoy.until && decoy.f === f && decoy.r === r) || null;
  }

  function viewerSide() {
    if (mode === "cpu") return "w";
    return state && state.turn ? state.turn : "w";
  }

  function smokeAt(boardState, f, r) {
    return (boardState.smokes || []).find((smoke) => boardState.ply < smoke.until && f >= smoke.f && f < smoke.f + 2 && r >= smoke.r && r < smoke.r + 2) || null;
  }

  function smokeHides(f, r) {
    if (!state) return false;
    const smoke = smokeAt(state, f, r);
    return !!(smoke && smoke.side !== viewerSide());
  }

  function expireDecoys(boardState, live) {
    if (!boardState.decoys || !boardState.decoys.length) return;
    const keep = [];
    boardState.decoys.forEach((decoy) => {
      if (boardState.ply < decoy.until) {
        keep.push(decoy);
        return;
      }
      if (live) bursts.push({ f: decoy.f, r: decoy.r, t: performance.now(), kind: "poof", life: 480 });
    });
    boardState.decoys = keep;
  }

  function bodyAt(boardState, f, r) {
    return (boardState.board[f] && boardState.board[f][r]) || decoyAt(boardState, f, r);
  }

  function mineCount(field, f, r) {
    let n = 0;
    for (let df = -1; df <= 1; df += 1) {
      for (let dr = -1; dr <= 1; dr += 1) {
        if (!df && !dr) continue;
        if (field.mines.has(`${f + df},${r + dr}`)) n += 1;
      }
    }
    return n;
  }

  function openMine(field, f, r) {
    const key = `${f},${r}`;
    if (f < field.f || r < field.r || f >= field.f + 4 || r >= field.r + 4) return;
    if (field.open.has(key) || field.mines.has(key)) return;
    field.open.add(key);
    if (mineCount(field, f, r) === 0) {
      for (let df = -1; df <= 1; df += 1) {
        for (let dr = -1; dr <= 1; dr += 1) openMine(field, f + df, r + dr);
      }
    }
  }

  function holeOk(side, f, r) {
    const n = boardN();
    if (f < 0 || r < 0 || f > n - 2 || r > n - 2) return false;
    const covers = (axis, a, b) => {
      const cells = axis === "f" ? [f, f + 1] : [r, r + 1];
      return cells.some((cell) => cell === a || cell === b);
    };
    return seatList().every((seat) => {
      if (seat === side) return true;
      const [df, dr] = stepOf(seat);
      if (df === 1) return !covers("f", 0, 1);
      if (df === -1) return !covers("f", n - 2, n - 1);
      if (dr === 1) return !covers("r", 0, 1);
      return !covers("r", n - 2, n - 1);
    });
  }

  function snapBoard(state) {
    return {
      board: state.board.map((col) => col.map((piece) => (piece ? { ...piece } : null))),
      ep: state.ep ? { ...state.ep } : null,
      turn: state.turn,
      ply: state.ply,
      mines: state.mines.map((field) => ({
        f: field.f,
        r: field.r,
        until: field.until,
        side: field.side,
        mines: new Set(field.mines),
        open: new Set(field.open),
      })),
      takeGen,
      holes: state.holes.map((hole) => ({ ...hole })),
      decoys: (state.decoys || []).map((decoy) => ({ ...decoy })),
      floods: (state.floods || []).map((flood) => ({ ...flood })),
      smokes: (state.smokes || []).map((smoke) => ({ ...smoke })),
    };
  }

  function remember() {
    state.past.push(snapBoard(state));
    takeGen += 1;
  }

  function shoveOff(state, f, r) {
    const piece = state.board[f][r];
    if (!piece) return;
    state.board[f][r] = null;
    if (piece.type === "pawn") return;
    let best = null;
    let bestD = 99;
    const span = state.board.length;
    for (let nf = 0; nf < span; nf += 1) {
      for (let nr = 0; nr < span; nr += 1) {
        if (state.board[nf][nr] || holeAt(state, nf, nr) || decoyAt(state, nf, nr)) continue;
        const dist = Math.abs(nf - f) + Math.abs(nr - r);
        if (dist < bestD) {
          bestD = dist;
          best = { nf, nr };
        }
      }
    }
    if (best) state.board[best.nf][best.nr] = piece;
  }

  function landHazard(boardState, f, r) {
    const piece = boardState.board[f][r];
    if (!piece) return;
    if (piece.type === "pawn" && holeAt(boardState, f, r)) {
      boardState.board[f][r] = null;
      return;
    }
    const field = fieldAt(boardState, f, r);
    if (!field) return;
    const key = `${f},${r}`;
    if (field.mines.has(key)) {
      boardState.board[f][r] = null;
      field.open.add(key);
    } else openMine(field, f, r);
  }

  function scramblePieces(state) {
    const bag = [];
    eachPiece(state, (piece, f, r) => bag.push({ piece, f, r }));
    if (bag.length < 5) return false;
    for (let attempt = 0; attempt < 90; attempt += 1) {
      const next = cloneState(state);
      const picks = bag.slice().sort(() => Math.random() - 0.5).slice(0, 5);
      picks.forEach((item) => { next.board[item.f][item.r] = null; });
      const empties = [];
      for (let f = 0; f < next.board.length; f += 1) {
        for (let r = 0; r < next.board[0].length; r += 1) {
          if (!next.board[f][r] && !decoyAt(next, f, r)) empties.push({ f, r });
        }
      }
      empties.sort(() => Math.random() - 0.5);
      let stuck = false;
      const landed = [];
      picks.forEach((item) => {
        const spot = empties.find((sq) => sq.f !== item.f || sq.r !== item.r);
        if (!spot) {
          stuck = true;
          return;
        }
        empties.splice(empties.indexOf(spot), 1);
        next.board[spot.f][spot.r] = item.piece;
        landed.push(spot);
      });
      landed.forEach((sq) => landHazard(next, sq.f, sq.r));
      if (stuck || inCheck(next, next.turn)) continue;
      remember();
      state.board = next.board;
      state.mines = next.mines;
      return true;
    }
    return false;
  }

  function findKing(state, side) {
    let found = null;
    eachPiece(state, (piece, f, r) => {
      if (piece.side === side && piece.type === "king") found = { f, r, piece };
    });
    return found;
  }

  function rayHits(state, f, r, tf, tr, dirs, max, canCap, leap, side) {
    for (let d = 0; d < dirs.length; d += 1) {
      const df = dirs[d][0];
      const dr = dirs[d][1];
      for (let i = 1; i <= max; i += 1) {
        const nf = f + df * i;
        const nr = r + dr * i;
        if (!onBoard(nf, nr) || holeAt(state, nf, nr)) break;
        const occ = state.board[nf][nr] || decoyAt(state, nf, nr);
        if (nf === tf && nr === tr) return canCap(i);
        if (occ) {
          if (leap) continue;
          break;
        }
      }
    }
    return false;
  }

  function lancerFollowHits(state, f, r, piece, tf, tr) {
    for (let i = 0; i < KNIGHT.length; i += 1) {
      const nf = f + KNIGHT[i][0];
      const nr = r + KNIGHT[i][1];
      if (!onBoard(nf, nr) || (nf === tf && nr === tr)) continue;
      const mid = state.board[nf][nr];
      if (!mid || mid.side === piece.side) continue;
      if (Math.abs(nf - tf) + Math.abs(nr - tr) === 1) return true;
    }
    return false;
  }

  function pieceAttacksSquare(state, f, r, piece, tf, tr) {
    if (!piece || piece.frozen) return false;
    const type = actingType(piece, state);
    const leap = hasFeather(piece, state);
    const df = tf - f;
    const dr = tr - r;
    if (df === 0 && dr === 0) return false;
    switch (type) {
      case "king": {
        if (Math.max(Math.abs(df), Math.abs(dr)) === 1) return true;
        if (!leap || Math.abs(df) > 2 || Math.abs(dr) > 2 || df % 2 || dr % 2) return false;
        if (!df && !dr) return false;
        return !!bodyAt(state, f + df / 2, r + dr / 2);
      }
      case "pawn":
      case "wisp": {
        const [sf, sr] = pawnFace(piece);
        if (sf !== 0) {
          if (tf === f + sf && Math.abs(tr - r) === 1) return true;
        } else if (tr === r + sr && Math.abs(tf - f) === 1) return true;
        if (leap && tf === f + sf * 2 && tr === r + sr * 2) return !!bodyAt(state, f + sf, r + sr);
        return false;
      }
      case "cannon": {
        if (state.cannonCd[piece.side] !== 0) return false;
        const dir = forward(piece.side);
        const gap = f + dir;
        return tf === f + dir * 2 && tr === r && onBoard(gap, r) && !state.board[gap][r];
      }
      case "knight":
      case "twin":
        return isKnightDelta(df, dr);
      case "lancer":
        return isKnightDelta(df, dr) || lancerFollowHits(state, f, r, piece, tf, tr);
      case "rook":
        return rayHits(state, f, r, tf, tr, ORTHO, boardN() - 1, () => true, leap, piece.side);
      case "ram":
        return rayHits(state, f, r, tf, tr, ORTHO, 7, (dist) => dist >= 2, leap, piece.side);
      case "pillar":
        return rayHits(state, f, r, tf, tr, ORTHO, 5, () => true, leap, piece.side);
      case "bishop":
        return rayHits(state, f, r, tf, tr, DIAG, boardN() - 1, () => true, leap, piece.side);
      case "archer":
        return rayHits(state, f, r, tf, tr, DIAG, 7, (dist) => dist <= 4, leap, piece.side);
      case "glass":
        return rayHits(state, f, r, tf, tr, DIAG, 4, () => true, leap, piece.side);
      case "queen":
        return rayHits(state, f, r, tf, tr, ALL, boardN() - 1, () => true, leap, piece.side);
      case "banner":
        return rayHits(state, f, r, tf, tr, ALL, 5, () => true, leap, piece.side);
      case "prism":
        return isKnightDelta(df, dr) || rayHits(state, f, r, tf, tr, ALL, 4, () => true, leap, piece.side);
      default:
        return false;
    }
  }

  function squareAttacked(state, tf, tr, bySide) {
    let hit = false;
    eachPiece(state, (piece, f, r) => {
      if (!hit && piece.side === bySide && pieceAttacksSquare(state, f, r, piece, tf, tr)) hit = true;
    });
    return hit;
  }

  function enemyHits(boardState, f, r, side) {
    const sides = seatList();
    for (let i = 0; i < sides.length; i += 1) {
      if (sides[i] !== side && squareAttacked(boardState, f, r, sides[i])) return true;
    }
    return false;
  }

  function inCheck(state, side) {
    const king = findKing(state, side);
    if (!king) return true;
    return enemyHits(state, king.f, king.r, side);
  }

  function slideMoves(state, f, r, piece, dirs, max, canCap, leap) {
    const moves = [];
    for (let d = 0; d < dirs.length; d += 1) {
      const df = dirs[d][0];
      const dr = dirs[d][1];
      for (let i = 1; i <= max; i += 1) {
        const nf = f + df * i;
        const nr = r + dr * i;
        if (!onBoard(nf, nr)) break;
        if (holeAt(state, nf, nr)) break;
        const occ = state.board[nf][nr] || decoyAt(state, nf, nr);
        if (!occ) moves.push({ fromF: f, fromR: r, toF: nf, toR: nr, kind: "move" });
        else {
          if (occ.side !== piece.side && canCap(i)) {
            moves.push({ fromF: f, fromR: r, toF: nf, toR: nr, kind: "move" });
          }
          if (leap) continue;
          break;
        }
      }
    }
    return moves;
  }

  function leapMoves(state, f, r, piece) {
    const moves = [];
    for (let i = 0; i < KNIGHT.length; i += 1) {
      const nf = f + KNIGHT[i][0];
      const nr = r + KNIGHT[i][1];
      if (!onBoard(nf, nr) || holeAt(state, nf, nr)) continue;
      const occ = state.board[nf][nr] || decoyAt(state, nf, nr);
      if (occ && occ.side === piece.side) continue;
      moves.push({ fromF: f, fromR: r, toF: nf, toR: nr, kind: "move" });
    }
    return moves;
  }

  function pawnMoves(state, f, r, piece) {
    const moves = [];
    const dir = forward(piece.side);
    const type = actingType(piece, state);
    if (type === "cannon") {
      const tf = f + dir;
      if (piece.walks < 3 && onBoard(tf, r) && !bodyAt(state, tf, r)) {
        moves.push({ fromF: f, fromR: r, toF: tf, toR: r, kind: "cannonwalk" });
      }
      if (state.cannonCd[piece.side] === 0) {
        const gap = f + dir;
        const shot = f + dir * 2;
        if (onBoard(shot, r) && onBoard(gap, r) && !bodyAt(state, gap, r)) {
          const victim = state.board[shot][r];
          if (victim && victim.side !== piece.side) {
            moves.push({ fromF: f, fromR: r, toF: shot, toR: r, kind: "shot" });
          }
        }
      }
      return moves;
    }
    if (seats > 2 && type === "pawn" && piece.moved) {
      pawnPlus(piece).forEach(([cf, cr]) => {
        const tf = f + cf;
        const tr = r + cr;
        if (!onBoard(tf, tr) || holeAt(state, tf, tr) || bodyAt(state, tf, tr)) return;
        moves.push({ fromF: f, fromR: r, toF: tf, toR: tr, kind: "move" });
      });
      const [faceF, faceR] = pawnFace(piece);
      const caps = faceF !== 0 ? [[faceF, -1], [faceF, 1]] : [[-1, faceR], [1, faceR]];
      caps.forEach(([cf, cr]) => {
        const tf = f + cf;
        const tr = r + cr;
        if (!onBoard(tf, tr) || holeAt(state, tf, tr)) return;
        const occ = state.board[tf][tr] || decoyAt(state, tf, tr);
        if (occ && occ.side !== piece.side) {
          moves.push({ fromF: f, fromR: r, toF: tf, toR: tr, kind: "move" });
        }
      });
      if (state.ep) {
        caps.forEach(([cf, cr]) => {
          const tf = f + cf;
          const tr = r + cr;
          if (tf === state.ep.landF && tr === state.ep.landR && onBoard(tf, tr) && !bodyAt(state, tf, tr)) {
            moves.push({
              fromF: f,
              fromR: r,
              toF: tf,
              toR: tr,
              kind: "ep",
              ep: true,
              vicF: state.ep.vicF,
              vicR: state.ep.vicR,
            });
          }
        });
      }
      return moves;
    }
    const [df, dr] = pawnFace(piece);
    const oneF = f + df;
    const oneR = r + dr;
    if (onBoard(oneF, oneR) && !bodyAt(state, oneF, oneR)) {
      moves.push({ fromF: f, fromR: r, toF: oneF, toR: oneR, kind: "move" });
      const twoF = f + df * 2;
      const twoR = r + dr * 2;
      if (!piece.moved && onBoard(twoF, twoR) && !bodyAt(state, twoF, twoR) && !holeAt(state, oneF, oneR) && !holeAt(state, twoF, twoR)) {
        moves.push({ fromF: f, fromR: r, toF: twoF, toR: twoR, kind: "move" });
      }
    }
    const caps = df !== 0 ? [[df, -1], [df, 1]] : [[-1, dr], [1, dr]];
    caps.forEach(([cf, cr]) => {
      const tf = f + cf;
      const tr = r + cr;
      if (!onBoard(tf, tr)) return;
      const occ = state.board[tf][tr] || decoyAt(state, tf, tr);
      if (occ && occ.side !== piece.side) {
        moves.push({ fromF: f, fromR: r, toF: tf, toR: tr, kind: "move" });
      }
    });
    if (state.ep) {
      caps.forEach(([cf, cr]) => {
        const tf = f + cf;
        const tr = r + cr;
        if (tf === state.ep.landF && tr === state.ep.landR && onBoard(tf, tr) && !bodyAt(state, tf, tr)) {
          moves.push({
            fromF: f,
            fromR: r,
            toF: tf,
            toR: tr,
            kind: "ep",
            ep: true,
            vicF: state.ep.vicF,
            vicR: state.ep.vicR,
          });
        }
      });
    }
    if (type === "wisp") {
      const backF = f - df;
      const backR = r - dr;
      if (onBoard(backF, backR) && !bodyAt(state, backF, backR)) {
        moves.push({ fromF: f, fromR: r, toF: backF, toR: backR, kind: "move" });
      }
    }
    return moves;
  }

  function castleMoves(state, f, r, piece) {
    if (piece.moved || f !== homeFile(piece.side) || inCheck(state, piece.side)) return [];
    const enemy = other(piece.side);
    const wings = [
      { id: "k", rookRank: 0, kingTo: 1, rookTo: 2, empty: [1, 2], pass: [2, 1] },
      { id: "q", rookRank: 7, kingTo: 5, rookTo: 4, empty: [4, 5, 6], pass: [4, 5] },
    ];
    const moves = [];
    for (let i = 0; i < wings.length; i += 1) {
      const wing = wings[i];
      const rook = state.board[f][wing.rookRank];
      if (!rook || rook.side !== piece.side || !rookish(rook.type) || rook.moved) continue;
      if (wing.empty.some((rank) => bodyAt(state, f, rank) || holeAt(state, f, rank))) continue;
      if (wing.pass.some((rank) => squareAttacked(state, f, rank, enemy))) continue;
      moves.push({
        fromF: f,
        fromR: r,
        toF: f,
        toR: wing.kingTo,
        kind: "castle",
        castle: wing.id,
        rookFromF: f,
        rookFromR: wing.rookRank,
        rookToF: f,
        rookToR: wing.rookTo,
      });
    }
    return moves;
  }

  function shortHops(state, f, r, piece, type) {
    const moves = [];
    const [sf, sr] = pawnFace(piece);
    const dirs = type === "king" ? ALL : [[sf, sr]];
    dirs.forEach(([df, dr]) => {
      const nf = f + df;
      const nr = r + dr;
      const tf = f + df * 2;
      const tr = r + dr * 2;
      if (!onBoard(nf, nr) || !onBoard(tf, tr) || holeAt(state, tf, tr)) return;
      const mid = bodyAt(state, nf, nr);
      if (!mid) return;
      const far = bodyAt(state, tf, tr);
      if (far && far.side === piece.side) return;
      moves.push({ fromF: f, fromR: r, toF: tf, toR: tr, kind: "move", leap: true });
    });
    return moves;
  }

  function rawMoves(state, f, r, piece) {
    if (piece.frozen) return [];
    const type = actingType(piece, state);
    const leap = hasFeather(piece, state);
    let moves = [];
    if (type === "pawn" || type === "wisp" || type === "cannon") moves = pawnMoves(state, f, r, piece);
    else if (type === "knight" || type === "lancer" || type === "twin" || type === "prism") {
      const leaps = leapMoves(state, f, r, piece);
      moves = type === "prism" ? leaps.concat(slideMoves(state, f, r, piece, ALL, 4, () => true, leap)) : leaps;
    } else if (type === "king") {
      const steps = [];
      for (let i = 0; i < ALL.length; i += 1) {
        const nf = f + ALL[i][0];
        const nr = r + ALL[i][1];
        if (!onBoard(nf, nr) || holeAt(state, nf, nr)) continue;
        const occ = state.board[nf][nr] || decoyAt(state, nf, nr);
        if (occ && occ.side === piece.side) continue;
        steps.push({ fromF: f, fromR: r, toF: nf, toR: nr, kind: "move" });
      }
      moves = piece.type === "king" ? steps.concat(castleMoves(state, f, r, piece)) : steps;
    } else if (type === "rook") moves = slideMoves(state, f, r, piece, ORTHO, boardN() - 1, () => true, leap);
    else if (type === "ram") moves = slideMoves(state, f, r, piece, ORTHO, 7, (dist) => dist >= 2, leap);
    else if (type === "pillar") moves = slideMoves(state, f, r, piece, ORTHO, 5, () => true, leap);
    else if (type === "bishop") moves = slideMoves(state, f, r, piece, DIAG, boardN() - 1, () => true, leap);
    else if (type === "archer") moves = slideMoves(state, f, r, piece, DIAG, 7, (dist) => dist <= 4, leap);
    else if (type === "glass") moves = slideMoves(state, f, r, piece, DIAG, 4, () => true, leap);
    else if (type === "queen") moves = slideMoves(state, f, r, piece, ALL, boardN() - 1, () => true, leap);
    else if (type === "banner") moves = slideMoves(state, f, r, piece, ALL, 5, () => true, leap);
    else return [];
    if (leap && (type === "king" || type === "pawn" || type === "wisp")) moves = moves.concat(shortHops(state, f, r, piece, type));
    return moves;
  }

  function expandLancer(state, piece, move) {
    if (piece.type !== "lancer" || move.kind === "castle") return [move];
    const dest = state.board[move.toF][move.toR];
    if (!dest || dest.side === piece.side) return [move];
    const out = [{ ...move }];
    for (let i = 0; i < ORTHO.length; i += 1) {
      const nf = move.toF + ORTHO[i][0];
      const nr = move.toR + ORTHO[i][1];
      if (!onBoard(nf, nr)) continue;
      const occ = state.board[nf][nr];
      if (occ && occ.side === piece.side) continue;
      out.push({ ...move, extra: { f: nf, r: nr } });
    }
    return out;
  }

  function expandTwin(state, piece, f, r, move) {
    if (piece.type !== "twin" || move.kind === "castle") return [move];
    if (state.board[move.toF][move.toR]) return [move];
    const out = [{ ...move }];
    eachPiece(state, (otherPiece, of, orr) => {
      if (otherPiece.side !== piece.side || otherPiece.type !== "twin" || otherPiece.uid === piece.uid || otherPiece.frozen) return;
      for (let i = 0; i < ALL.length; i += 1) {
        const nf = of + ALL[i][0];
        const nr = orr + ALL[i][1];
        if (!onBoard(nf, nr)) continue;
        if (nf === move.toF && nr === move.toR) continue;
        const occ = state.board[nf][nr];
        if (occ && !(nf === f && nr === r)) continue;
        out.push({ ...move, echo: { f: of, r: orr, toF: nf, toR: nr } });
      }
    });
    return out;
  }

  function expandPromo(state, piece, move) {
    const type = actingType(piece, state);
    if ((type !== "pawn" && type !== "wisp") || !isPromo(piece, move.toF, move.toR, move)) return [move];
    return KITS[state.kits[piece.side]].promo.map((type) => ({ ...move, promo: type }));
  }

  function applyCore(state, move) {
    const piece = state.board[move.fromF][move.fromR];
    const side = piece.side;
    if (move.kind === "shot") {
      state.board[move.toF][move.toR] = null;
      state.cannonCd[side] = 8;
    } else {
      const dest = state.board[move.toF][move.toR];
      state.board[move.fromF][move.fromR] = null;
      if (move.ep) state.board[move.vicF][move.vicR] = null;
      let placed = piece;
      if (move.promo) {
        placed = makePiece(side, move.promo);
        placed.homeF = piece.homeF;
        placed.homeR = piece.homeR;
      }
      placed.moved = true;
      lockPawn(placed, move.fromF, move.fromR, move.toF, move.toR);
      if (move.kind === "cannonwalk") placed.walks += 1;
      if (piece.type === "glass" && dest && dest.side !== side) placed.rests = true;
      state.board[move.toF][move.toR] = placed;
      if (move.castle) {
        const rook = state.board[move.rookFromF][move.rookFromR];
        state.board[move.rookFromF][move.rookFromR] = null;
        rook.moved = true;
        state.board[move.rookToF][move.rookToR] = rook;
      }
      if (move.extra) {
        const mover = state.board[move.toF][move.toR];
        state.board[move.toF][move.toR] = null;
        state.board[move.extra.f][move.extra.r] = mover;
      }
      if (move.echo) {
        const twin = state.board[move.echo.f][move.echo.r];
        state.board[move.echo.f][move.echo.r] = null;
        twin.moved = true;
        state.board[move.echo.toF][move.echo.toR] = twin;
      }
    }
    state.ep = null;
    const [stepF, stepR] = pawnFace(piece);
    if (!move.promo && (piece.type === "pawn" || piece.type === "wisp") && move.toF - move.fromF === stepF * 2 && move.toR - move.fromR === stepR * 2) {
      state.ep = {
        landF: move.fromF + stepF,
        landR: move.fromR + stepR,
        vicF: move.toF,
        vicR: move.toR,
      };
    }
    if (piece && move.kind !== "shot") {
      const landF = move.extra ? move.extra.f : move.toF;
      const landR = move.extra ? move.extra.r : move.toR;
      const decoy = decoyAt(state, move.toF, move.toR);
      if (decoy && decoy.side !== piece.side) {
        state.decoys = state.decoys.filter((item) => item.uid !== decoy.uid);
        const landed = state.board[landF] && state.board[landF][landR];
        if (landed && landed.type !== "king") state.board[landF][landR] = null;
      }
    }
    return side;
  }

  function beginSide(state) {
    const side = state.turn;
    if (state.cannonCd[side] > 0) state.cannonCd[side] -= 1;
    eachPiece(state, (piece) => {
      if (piece.side === side && piece.rests) {
        piece.frozen = true;
        piece.rests = false;
      }
    });
  }

  function finishTurn(state, side) {
    eachPiece(state, (piece) => {
      if (piece.side === side && piece.frozen) piece.frozen = false;
    });
    if (seats === 2) {
      state.turn = other(side);
      beginSide(state);
      return;
    }
    const order = seatList();
    let i = order.indexOf(side);
    for (let n = 0; n < order.length; n += 1) {
      i = (i + 1) % order.length;
      if (findKing(state, order[i])) {
        state.turn = order[i];
        beginSide(state);
        return;
      }
    }
    state.turn = other(side);
    beginSide(state);
  }

  function spendCombo(side) {
    eachPiece(state, (piece) => {
      if (!piece.combo || piece.side !== side) return;
      piece.comboLeft = (piece.comboLeft || 4) - 1;
      if (piece.comboLeft <= 0) {
        piece.combo = false;
        piece.comboLeft = 0;
      }
    });
  }

  function kingSafe(state, move) {
    const next = cloneState(state);
    const side = applyCore(next, move);
    const landF = move.extra ? move.extra.f : move.toF;
    const landR = move.extra ? move.extra.r : move.toR;
    settleSquare(next, landF, landR, false);
    if (move.castle) settleSquare(next, move.rookToF, move.rookToR, false);
    const king = findKing(next, side);
    if (!king) return false;
    return !enemyHits(next, king.f, king.r, side);
  }

  function legalMoves(state) {
    const out = [];
    eachPiece(state, (piece, f, r) => {
      if (piece.side !== state.turn || piece.frozen || held(piece, state)) return;
      const batch = rawMoves(state, f, r, piece);
      for (let i = 0; i < batch.length; i += 1) {
        let expanded = expandLancer(state, piece, batch[i]);
        const twinned = [];
        for (let t = 0; t < expanded.length; t += 1) twinned.push(...expandTwin(state, piece, f, r, expanded[t]));
        expanded = twinned;
        const promoted = [];
        for (let p = 0; p < expanded.length; p += 1) promoted.push(...expandPromo(state, piece, expanded[p]));
        for (let m = 0; m < promoted.length; m += 1) {
          if (kingSafe(state, promoted[m])) out.push(promoted[m]);
        }
      }
    });
    return out;
  }

  function outcome(state) {
    if (seats === 2) {
      if (!findKing(state, state.turn)) return { kind: "mate", winner: other(state.turn) };
      const moves = legalMoves(state);
      const checked = inCheck(state, state.turn);
      if (moves.length === 0 && checked) return { kind: "mate", winner: other(state.turn) };
      if (moves.length === 0) return { kind: "stale" };
      if (checked) return { kind: "check" };
      return { kind: "play" };
    }
    const living = seatList().filter((side) => findKing(state, side));
    if (living.length <= 1) {
      if (living.length === 1) return { kind: "mate", winner: living[0] };
      return { kind: "stale" };
    }
    if (!findKing(state, state.turn)) return { kind: "play" };
    const moves = legalMoves(state);
    const checked = inCheck(state, state.turn);
    if (moves.length === 0 && checked) return { kind: "out" };
    if (moves.length === 0) return { kind: "skip" };
    if (checked) return { kind: "check" };
    return { kind: "play" };
  }

  function playFull(state, move) {
    const side = applyCore(state, move);
    finishTurn(state, side);
    return outcome(state);
  }

  function captureGain(state, move) {
    let gain = 0;
    const dest = state.board[move.toF][move.toR];
    if (dest && move.kind !== "castle") gain += VALUE[dest.type] || 0;
    if (move.ep) gain += VALUE[state.board[move.vicF][move.vicR].type] || 0;
    if (move.chain) move.chain.forEach((step) => {
      if (step.victim) gain += VALUE[step.victim.type] || 0;
    });
    if (move.extra) {
      const extra = state.board[move.extra.f][move.extra.r];
      if (extra) gain += VALUE[extra.type] || 0;
    }
    return gain;
  }

  function botMove(state) {
    const moves = legalMoves(state);
    if (!moves.length) return null;
    let best = -Infinity;
    let bag = [];
    for (let i = 0; i < moves.length; i += 1) {
      const move = moves[i];
      const chain = planCombo(state, move) || [];
      const planned = chain.length ? { ...move, chain } : move;
      const next = cloneState(state);
      const side = applyCore(next, planned);
      if (chain.length) applyChain(next, planned, false);
      finishTurn(next, side);
      const gain = captureGain(state, planned);
      let score = gain * 10 + Math.random() * 0.2;
      if (move.promo) score += ((VALUE[move.promo] || 0) - 1) * 6;
      else if (chain.some((step) => step.promo)) score += ((VALUE.queen || 0) - 1) * 6;
      const king = findKing(next, next.turn);
      if (!king) score += 800;
      else if (inCheck(next, next.turn)) {
        score += legalMoves(next).length === 0 ? 800 : 14;
      }
      const end = chain.length ? chain[chain.length - 1] : null;
      const landF = end ? end.f : (move.extra ? move.extra.f : move.toF);
      const landR = end ? end.r : (move.extra ? move.extra.r : move.toR);
      const landed = next.board[landF] && next.board[landF][landR];
      const mover = state.board[move.fromF][move.fromR];
      if (move.kind !== "shot" && mover && mover.type !== "king" && !landed) {
        score -= (VALUE[mover.type] || 1) * 12;
      }
      if (move.castle && !next.board[move.rookToF][move.rookToR]) score -= 50;
      if (landed && landed.side === side && landed.type !== "king" && squareAttacked(next, landF, landR, next.turn)) {
        const lost = VALUE[landed.type] || 0;
        if (lost > gain) score -= (lost - gain) * 5;
      }
      const spot = move.extra ? move.extra.f : move.toF;
      score += 0.05 * (3.5 - Math.abs(spot - 3.5));
      if (score > best + 0.35) {
        best = score;
        bag = [move];
      } else if (score >= best - 0.35) bag.push(move);
    }
    return bag[Math.floor(Math.random() * bag.length)];
  }

  const openButton = document.querySelector("#open-chess");
  const rootEl = document.querySelector("#chess");
  const canvas = document.querySelector("#chess-canvas");
  const ui = document.querySelector("#chess-root");
  if (!openButton || !rootEl || !canvas || !ui) return;

  const ctx = canvas.getContext("2d");
  const loungeCanvas = document.createElement("canvas");
  loungeCanvas.className = "chess-lounge";
  canvas.parentNode.insertBefore(loungeCanvas, canvas);
  const loungeCtx = loungeCanvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let phase = "menu";
  let mode = "pvp";
  let taken = [];
  let takeGen = 0;
  let lastCapturePly = 0;
  let faceGen = 0;
  let faceShift = 0;
  let kitW = null;
  let kitB = null;
  let state = null;
  let running = false;
  let loopOn = false;
  let selected = null;
  let follow = null;
  let promo = null;
  let trail = [];
  let marks = [];
  let anim = null;
  let think = 0;
  let wipeGen = 0;
  let aim = null;
  let gambleReel = null;
  let detailId = null;
  let freshDeal = {};
  let arriving = null;
  let dealTimer = 0;
  let dealClocks = [];
  let ghost = null;
  let busy = false;
  let poolPick = [];
  let bursts = [];
  let botUsed = false;
  let wheelGen = 0;
  let audioCtx = null;
  let rulesOpen = false;
  let drawVotes = { w: false, b: false, r: false, u: false };
  let drawTimers = [];
  let finale = null;
  let endHow = null;

  const tone = (freq, dur) => {
    try {
      audioCtx = audioCtx || new AudioContext();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.value = 0.11;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.stop(audioCtx.currentTime + dur);
    } catch (err) {
      /* ignore locked audio */
    }
  };

  function sfx(name) {
    try {
      audioCtx = audioCtx || new AudioContext();
      const ctx = audioCtx;
      if (ctx.state === "suspended") ctx.resume();
      const now = ctx.currentTime;
      const out = ctx.createGain();
      out.gain.value = 1.65;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-12, now);
      comp.knee.setValueAtTime(14, now);
      comp.ratio.setValueAtTime(4, now);
      comp.attack.setValueAtTime(0.003, now);
      comp.release.setValueAtTime(0.24, now);
      out.connect(comp);
      comp.connect(ctx.destination);
      const env = (node, start, peak, dur, attack) => {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + (attack || 0.01));
        g.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(dur, (attack || 0.01) + 0.02));
        node.connect(g);
        g.connect(out);
      };
      const osc = (freq, start, dur, type, peak, attack, endFreq) => {
        const o = ctx.createOscillator();
        o.type = type || "sine";
        o.frequency.setValueAtTime(Math.max(1, freq), start);
        if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), start + dur);
        env(o, start, peak, dur, attack);
        o.start(start);
        o.stop(start + dur + 0.03);
      };
      const buzz = (start, dur, freq, peak, filterType, endFreq) => {
        const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = filterType || "lowpass";
        filter.Q.value = filterType === "bandpass" ? 7 : 0.8;
        filter.frequency.setValueAtTime(Math.max(40, freq), start);
        if (endFreq) filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + dur);
        src.connect(filter);
        env(filter, start, peak, dur, 0.008);
        src.start(start);
        src.stop(start + dur + 0.03);
      };
      if (name === "bolt") {
        buzz(now, 0.06, 2800, 0.22, "bandpass");
        osc(1240, now, 0.08, "square", 0.08, 0.003, 320);
        osc(180, now, 0.12, "sine", 0.1, 0.004, 60);
      } else if (name === "slide") {
        buzz(now, 0.28, 900, 0.16, "lowpass", 180);
        osc(240, now, 0.22, "triangle", 0.05, 0.01, 90);
      } else if (name === "riser") {
        osc(70, now, 1.05, "sine", 0.12, 0.06, 320);
        buzz(now, 1.05, 420, 0.1, "bandpass", 2200);
        osc(140, now + 0.35, 0.7, "triangle", 0.06, 0.04, 520);
      } else if (name === "shot") {
        buzz(now, 0.08, 2600, 0.48, "highpass");
        osc(96, now, 0.28, "sine", 0.36, 0.003, 36);
        buzz(now + 0.03, 0.42, 380, 0.26, "lowpass", 90);
        buzz(now + 0.16, 0.36, 1100, 0.1, "lowpass", 160);
      } else if (name === "fuse") {
        buzz(now, 0.85, 3200, 0.1, "bandpass", 1200);
        osc(1800, now, 0.2, "square", 0.03, 0.01, 900);
      } else if (name === "whoosh") {
        buzz(now, 0.72, 160, 0.2, "lowpass", 1900);
        osc(180, now, 0.5, "sine", 0.08, 0.02, 720);
      } else if (name === "boom") {
        osc(86, now, 0.62, "sine", 0.46, 0.004, 28);
        osc(46, now, 0.8, "sine", 0.32, 0.01, 24);
        buzz(now, 0.7, 260, 0.42, "lowpass", 50);
        buzz(now, 0.1, 2800, 0.28, "highpass", 500);
        osc(640, now, 0.14, "triangle", 0.1, 0.002, 120);
      } else if (name === "mine") {
        osc(84, now, 0.36, "sine", 0.34, 0.003, 32);
        buzz(now, 0.4, 1100, 0.28, "lowpass", 120);
        osc(980, now + 0.02, 0.1, "square", 0.08, 0.003, 180);
        buzz(now, 0.08, 2400, 0.16, "highpass");
      } else if (name === "blip") {
        osc(620, now, 0.09, "square", 0.09, 0.004, 980);
        osc(920, now + 0.08, 0.12, "triangle", 0.07, 0.004);
      } else if (name === "crack") {
        buzz(now, 0.2, 340, 0.34, "lowpass", 70);
        osc(48, now, 0.42, "sine", 0.3, 0.008, 26);
        buzz(now, 0.06, 2200, 0.12, "highpass");
      } else if (name === "pop") {
        osc(210, now, 0.08, "sine", 0.2, 0.002, 48);
        buzz(now, 0.06, 1600, 0.14, "lowpass", 220);
      } else if (name === "freeze") {
        osc(1560, now, 0.28, "triangle", 0.12, 0.01, 2400);
        osc(2080, now + 0.04, 0.34, "sine", 0.08, 0.02, 760);
        buzz(now, 0.18, 4200, 0.08, "highpass");
      } else if (name === "tess") {
        osc(196, now, 0.4, "sine", 0.1, 0.02, 420);
        osc(294, now + 0.28, 0.45, "triangle", 0.09, 0.02, 640);
        osc(466, now + 0.7, 0.55, "sine", 0.1, 0.04, 980);
        buzz(now + 1.15, 0.45, 2000, 0.16, "highpass", 360);
      } else if (name === "tick") {
        osc(260, now, 0.06, "square", 0.12, 0.002, 80);
        buzz(now, 0.04, 2000, 0.1, "bandpass");
      } else if (name === "heart") {
        osc(52, now, 0.18, "sine", 0.32, 0.005, 28);
        osc(78, now + 0.16, 0.14, "sine", 0.16, 0.004, 34);
      } else if (name === "rewind") {
        osc(720, now, 0.9, "sine", 0.1, 0.02, 120);
        osc(480, now + 0.12, 0.7, "triangle", 0.06, 0.03, 90);
        buzz(now, 0.85, 2600, 0.1, "highpass", 400);
      } else if (name === "chime") {
        osc(660, now, 0.24, "triangle", 0.14, 0.008, 990);
        osc(990, now + 0.07, 0.28, "sine", 0.1, 0.01);
        osc(1320, now + 0.14, 0.22, "sine", 0.05, 0.01);
      } else if (name === "sparkle") {
        osc(1560, now, 0.2, "sine", 0.14, 0.004, 2600);
        osc(1980, now + 0.05, 0.26, "triangle", 0.1, 0.004, 1100);
        osc(2640, now + 0.1, 0.22, "sine", 0.07, 0.004, 3400);
        buzz(now, 0.32, 3800, 0.1, "highpass", 700);
      }
    } catch (err) {
      /* ignore locked audio */
    }
  }

  function kick(ms) {
    const board = document.querySelector("#chess");
    if (!board) return;
    board.classList.remove("is-kick");
    void board.offsetWidth;
    board.classList.add("is-kick");
    window.setTimeout(() => board.classList.remove("is-kick"), ms || 320);
  }

  const SIDE_NAME = { w: "White", b: "Black", r: "Red", u: "Blue" };
  const SIDE_TITLE = { w: "Player 1", b: "Player 2", r: "Player 3", u: "Player 4" };
  const SIDE_INK = { w: "#2ee7ff", b: "#ff2ea6", r: "#ff3b3b", u: "#3d7dff" };
  const sideLabel = (side) => {
    if (seats > 2) return bots[side] ? `${SIDE_NAME[side] || side} bot` : (SIDE_NAME[side] || side);
    if (mode === "cpu" && side === "w") return "You";
    if (mode === "cpu" && side === "b") return "Computer";
    return SIDE_NAME[side] || side;
  };
  function resetBots() {
    bots = { w: false, b: false, r: false, u: false };
    if (mode === "cpu") seatList().forEach((side) => { if (side !== "w") bots[side] = true; });
  }
  function seatRole(side) {
    return bots[side] ? "Bot" : "Player";
  }
  function paintSeat(side) {
    const face = rootEl.querySelector(`.face[data-side="${side}"]`);
    if (!face) return;
    face.classList.toggle("is-bot", !!bots[side]);
    const role = face.querySelector("em");
    if (role) role.textContent = seatRole(side);
  }
  function toggleSeat(side) {
    if (seats < 3 || !state || phase !== "play" || !Object.prototype.hasOwnProperty.call(bots, side)) return;
    bots[side] = !bots[side];
    paintSeat(side);
    sfx("blip");
    window.clearTimeout(think);
    if (!busy && !anim && botTurn()) think = window.setTimeout(cpuPlay, 280);
    syncHud();
  }
  const playerTitle = (side) => SIDE_TITLE[side] || side;

  function pieceFace(side, type) {
    const svg = PIECE_ART[side] && PIECE_ART[side][type];
    if (!svg) return "";
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function noteTake(by, type, how, owner) {
    if (!by || !type) return;
    const ply = state && state.ply != null ? state.ply : 0;
    taken.push({ by, type, how, owner: owner || other(by), gen: takeGen, ply });
    if (ply > lastCapturePly) lastCapturePly = ply;
  }

  function noteMoveTakes(move, how) {
    const piece = state.board[move.fromF] && state.board[move.fromF][move.fromR];
    if (!piece || move.kind === "castle") return;
    const label = how || (move.ep ? "En passant" : "Capture");
    if (move.kind === "shot") {
      const victim = state.board[move.toF][move.toR];
      if (victim && victim.side !== piece.side) noteTake(piece.side, victim.type, "Shot", victim.side);
      return;
    }
    if (move.ep) {
      const victim = state.board[move.vicF][move.vicR];
      if (victim) noteTake(piece.side, victim.type, "En passant", victim.side);
    } else {
      const dest = state.board[move.toF][move.toR];
      if (dest && dest.side !== piece.side) noteTake(piece.side, dest.type, label, dest.side);
    }
    if (move.extra) {
      const extra = state.board[move.extra.f][move.extra.r];
      if (extra && extra.side !== piece.side) noteTake(piece.side, extra.type, label, extra.side);
    }
    const trap = decoyAt(state, move.toF, move.toR);
    if (trap && trap.side !== piece.side && piece.type !== "king") noteTake(trap.side, piece.type, "Decoy");
    if (move.chain) {
      move.chain.forEach((step) => {
        if (step.victim && !step.decoy) noteTake(piece.side, step.victim.type, "Combo", step.victim.side);
        if (step.decoy && step.victim) noteTake(step.victim.side, piece.type, "Decoy");
      });
    }
  }

  function spoilSide(side) {
    const rows = taken.filter((item) => item.by === side);
    const win = state.result && state.result.kind === "mate" && state.result.winner === side;
    const draw = state.result && state.result.kind !== "mate";
    const resigned = win && state.result.how === "resign";
    const list = rows.length
      ? `<ul class="spoil-list">${rows.map((item) => `<li><img alt="" src="${pieceFace(item.owner || other(side), item.type)}"><span>${NAME[item.type] || item.type}</span><em>${item.how}</em></li>`).join("")}</ul>`
      : `<p class="spoil-empty">No pieces taken</p>`;
    return `<section class="spoil spoil-${side}${win ? " is-win" : ""}">
      <p class="chess-kicker">${resigned ? "Resign" : win ? "Checkmate" : draw ? "Draw" : "Defeated"}</p>
      <h2>${win ? `${playerTitle(side)} wins` : playerTitle(side)}</h2>
      <p class="spoil-role">${sideLabel(side)} · ${rows.length} taken</p>
      ${list}
    </section>`;
  }

  const fit = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    [canvas, loungeCanvas].forEach((cvs) => {
      const w = cvs.clientWidth || canvas.clientWidth;
      const h = cvs.clientHeight || canvas.clientHeight;
      cvs.width = Math.max(1, Math.floor(w * dpr));
      cvs.height = Math.max(1, Math.floor(h * dpr));
    });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    loungeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const layout = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const top = Math.max(136, faceShift * h * 0.5);
    const bottom = state && state.hands && state.hands.w && phase === "play" ? 214 : 24;
    const n = boardN();
    const size = Math.max(160, Math.min(w - 28, h - top - bottom));
    return {
      ox: (w - size) / 2,
      oy: top + Math.max(0, (h - top - bottom - size) / 2),
      cell: size / n,
      size,
      files: n,
      ranks: n,
    };
  };

  const center = (f, r, lay) => ({
    x: lay.ox + f * lay.cell + lay.cell / 2,
    y: lay.oy + ((lay.ranks || 8) - 1 - r) * lay.cell + lay.cell / 2,
  });

  const cellY = (r, lay) => lay.oy + ((lay.ranks || 8) - 1 - r) * lay.cell;

  const PIECE_ART = {"w":{"king":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linejoin=\"miter\" d=\"M22.5 11.63V6M20 8h5\"/><path fill=\"#fff\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5\"/><path fill=\"#fff\" d=\"M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z\"/><path d=\"M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0\"/></g></svg>","queen":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"#fff\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path d=\"M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0m16.5-4.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0\"/><path stroke-linecap=\"butt\" d=\"M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14z\"/><path stroke-linecap=\"butt\" d=\"M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z\"/><path fill=\"none\" d=\"M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0\"/></g></svg>","rook":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"#fff\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linecap=\"butt\" d=\"M9 39h27v-3H9zm3-3v-4h21v4zm-1-22V9h4v2h5V9h5v2h5V9h4v5\"/><path d=\"m34 14-3 3H14l-3-3\"/><path stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M31 17v12.5H14V17\"/><path d=\"m31 29.5 1.5 2.5h-20l1.5-2.5\"/><path fill=\"none\" stroke-linejoin=\"miter\" d=\"M11 14h23\"/></g></svg>","bishop":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g fill=\"#fff\" stroke-linecap=\"butt\"><path d=\"M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z\"/><path d=\"M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z\"/><path d=\"M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z\"/></g><path stroke-linejoin=\"miter\" d=\"M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5\"/></g></svg>","knight":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path fill=\"#fff\" d=\"M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21\"/><path fill=\"#fff\" d=\"M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3\"/><path fill=\"#000\" d=\"M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.433-9.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5\"/></g></svg>","pawn":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><path fill=\"#fff\" stroke=\"#000\" stroke-linecap=\"round\" stroke-width=\"1.5\" d=\"M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z\"/></svg>"},"b":{"king":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linejoin=\"miter\" d=\"M22.5 11.6V6\"/><path fill=\"#000\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5\"/><path fill=\"#000\" d=\"M11.5 37a22.3 22.3 0 0 0 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z\"/><path stroke-linejoin=\"miter\" d=\"M20 8h5\"/><path stroke=\"#ececec\" d=\"M32 29.5s8.5-4 6-9.7C34.1 14 25 18 22.5 24.6v2.1-2.1C20 18 9.9 14 7 19.9c-2.5 5.6 4.8 9 4.8 9\"/><path stroke=\"#ececec\" d=\"M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0\"/></g></svg>","queen":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g stroke=\"none\"><circle cx=\"6\" cy=\"12\" r=\"2.75\"/><circle cx=\"14\" cy=\"9\" r=\"2.75\"/><circle cx=\"22.5\" cy=\"8\" r=\"2.75\"/><circle cx=\"31\" cy=\"9\" r=\"2.75\"/><circle cx=\"39\" cy=\"12\" r=\"2.75\"/></g><path stroke-linecap=\"butt\" d=\"M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5z\"/><path stroke-linecap=\"butt\" d=\"M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z\"/><path fill=\"none\" stroke-linecap=\"butt\" d=\"M11 38.5a35 35 1 0 0 23 0\"/><path fill=\"none\" stroke=\"#ececec\" d=\"M11 29a35 35 1 0 1 23 0m-21.5 2.5h20m-21 3a35 35 1 0 0 22 0m-23 3a35 35 1 0 0 24 0\"/></g></svg>","rook":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linecap=\"butt\" d=\"M9 39h27v-3H9zm3.5-7 1.5-2.5h17l1.5 2.5zm-.5 4v-4h21v4z\"/><path stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M14 29.5v-13h17v13z\"/><path stroke-linecap=\"butt\" d=\"M14 16.5 11 14h23l-3 2.5zM11 14V9h4v2h5V9h5v2h5V9h4v5z\"/><path fill=\"none\" stroke=\"#ececec\" stroke-linejoin=\"miter\" stroke-width=\"1\" d=\"M12 35.5h21m-20-4h19m-18-2h17m-17-13h17M11 14h23\"/></g></svg>","bishop":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g fill=\"#000\" stroke-linecap=\"butt\"><path d=\"M9 36c3.4-1 10.1.4 13.5-2 3.4 2.4 10.1 1 13.5 2 0 0 1.6.5 3 2-.7 1-1.6 1-3 .5-3.4-1-10.1.5-13.5-1-3.4 1.5-10.1 0-13.5 1-1.4.5-2.3.5-3-.5 1.4-2 3-2 3-2z\"/><path d=\"M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z\"/><path d=\"M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z\"/></g><path stroke=\"#ececec\" stroke-linejoin=\"miter\" d=\"M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5\"/></g></svg>","knight":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path fill=\"#000\" d=\"M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21\"/><path fill=\"#000\" d=\"M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-1-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-2 2.5-3c1 0 1 3 1 3\"/><path fill=\"#ececec\" stroke=\"#ececec\" d=\"M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.43-9.75a.5 1.5 30 1 1-.86-.5.5 1.5 30 1 1 .86.5\"/><path fill=\"#ececec\" stroke=\"none\" d=\"m24.55 10.4-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34s-5.79-6.64-9.19-7.16z\"/></g></svg>","pawn":"<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"color-scheme:light only\" width=\"45\" height=\"45\" viewBox=\"0 0 45 45\"><path fill=\"#000\" stroke=\"#000\" stroke-linecap=\"round\" stroke-width=\"1.5\" d=\"M22.5 9a4 4 0 0 0-3.22 6.38 6.48 6.48 0 0 0-.87 10.65c-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47a6.46 6.46 0 0 0-.87-10.65A4.01 4.01 0 0 0 22.5 9z\"/></svg>"}};
  const pieceImg = {};
  (function tintArmies() {
    const tint = (svg, fill) => svg.replace(/#fff/g, fill);
    PIECE_ART.r = {};
    PIECE_ART.u = {};
    Object.keys(PIECE_ART.w).forEach((type) => {
      PIECE_ART.r[type] = tint(PIECE_ART.w[type], "#e23b4a");
      PIECE_ART.u[type] = tint(PIECE_ART.w[type], "#3d7dff");
    });
  })();
  function artFor(side, type) {
    const key = side + ":" + type;
    if (pieceImg[key]) return pieceImg[key];
    const svg = PIECE_ART[side] && PIECE_ART[side][type];
    if (!svg) return null;
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    pieceImg[key] = img;
    return img;
  }
  ["w", "b", "r", "u"].forEach((side) => {
    Object.keys(PIECE_ART[side]).forEach((type) => artFor(side, type));
  });

  function drawPiece(x, y, piece, lay, alpha, pen, spin, scale) {
    const img = artFor(piece.side, piece.type);
    const size = lay.cell * 0.92 * (scale || 1);
    const c = pen || ctx;
    c.save();
    c.globalAlpha = alpha == null ? 1 : alpha;
    if (img && img.complete && img.naturalWidth) {
      if (spin) {
        c.translate(x, y);
        c.rotate(spin);
        c.drawImage(img, -size / 2, -size / 2, size, size);
      } else {
        c.drawImage(img, x - size / 2, y - size / 2, size, size);
      }
    }
    c.restore();
  }

  function drawBoard() {
    const lay = layout();
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    ctx.fillStyle = "#5c3a22";
    ctx.fillRect(lay.ox - 12, lay.oy - 12, lay.size + 24, lay.size + 24);
    ctx.fillStyle = "#3a2416";
    ctx.fillRect(lay.ox - 5, lay.oy - 5, lay.size + 10, lay.size + 10);
    for (let f = 0; f < lay.files; f += 1) {
      for (let r = 0; r < lay.ranks; r += 1) {
        const x = lay.ox + f * lay.cell;
        const y = cellY(r, lay);
        ctx.fillStyle = (f + r) % 2 === 0 ? "#f3e6c8" : "#b58863";
        ctx.fillRect(x, y, lay.cell + 0.5, lay.cell + 0.5);
      }
    }
    trail.forEach((sq) => {
      ctx.fillStyle = "rgba(255, 214, 110, 0.28)";
      ctx.fillRect(lay.ox + sq.f * lay.cell, cellY(sq.r, lay), lay.cell, lay.cell);
    });
    ctx.strokeStyle = "#6b4423";
    ctx.lineWidth = 4;
    ctx.strokeRect(lay.ox + 1.5, lay.oy + 1.5, lay.cell * lay.files - 3, lay.cell * lay.ranks - 3);
    if (!state) return lay;
    drawTerrain(lay);
    drawFloodTint(lay);
    const hide = anim ? anim.hide : new Set();
    eachPiece(state, (piece, f, r) => {
      if (hide.has(piece.uid)) return;
      if (smokeHides(f, r)) return;
      if (gambleReel && gambleReel.f === f && gambleReel.r === r) return;
      const spot = center(f, r, lay);
      if (held(piece, state)) {
        ctx.strokeStyle = "#9fd7ff";
        ctx.lineWidth = 3;
        ctx.strokeRect(lay.ox + f * lay.cell + 3, cellY(r, lay) + 3, lay.cell - 6, lay.cell - 6);
        drawIceCap(spot, lay);
      }
      if (piece.type === "king" && inCheck(state, piece.side) && state.turn === piece.side) {
        ctx.beginPath();
        ctx.strokeStyle = "#ff3355";
        ctx.lineWidth = 4;
        ctx.arc(spot.x, spot.y, lay.cell * 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (finale && finale.kind === "draw" && piece.type === "king") {
        const age = Math.min(1, (performance.now() - finale.t0) / finale.life);
        const nod = Math.sin(Math.min(1, age / 0.42) * Math.PI);
        ctx.save();
        ctx.translate(spot.x, spot.y + lay.cell * 0.28);
        ctx.scale(1 + nod * 0.06, 1 - nod * 0.2);
        ctx.translate(-spot.x, -(spot.y + lay.cell * 0.28));
        drawPiece(spot.x, spot.y + nod * lay.cell * 0.06, piece, lay, 1);
        ctx.restore();
      } else {
        drawPiece(spot.x, spot.y, piece, lay, 1);
      }
      if (hasFeather(piece, state)) drawFeatherMark(spot, lay, piece);
      if (piece.combo && (piece.type === "pawn" || piece.type === "knight")) drawComboMark(spot, lay, piece.comboLeft);
      if (piece.curse && piece.curse.until > state.ply) {
        const age = piece.curse.at ? Math.min(1, (performance.now() - piece.curse.at) / 480) : 1;
        ctx.save();
        ctx.globalAlpha = 0.35 + age * 0.5;
        ctx.fillStyle = `rgba(48, 16, 28, ${0.22 * age})`;
        ctx.strokeStyle = "rgba(36, 14, 20, 0.8)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(spot.x, spot.y + lay.cell * 0.22, lay.cell * 0.26, lay.cell * 0.07, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    });
    (state.decoys || []).forEach((decoy) => {
      if (state.ply >= decoy.until || smokeHides(decoy.f, decoy.r)) return;
      const spot = center(decoy.f, decoy.r, lay);
      let dy = 0;
      let sc = 1;
      if (decoy.placed) {
        const u = Math.min(1, (performance.now() - decoy.placed) / 320);
        const e = 1 - Math.pow(1 - u, 3);
        dy = (1 - e) * -lay.cell * 0.62;
        sc = 0.84 + e * 0.16;
        ctx.save();
        ctx.fillStyle = `rgba(30, 18, 8, ${0.22 * e})`;
        ctx.beginPath();
        ctx.ellipse(spot.x, spot.y + lay.cell * 0.32, lay.cell * 0.16 * e, lay.cell * 0.05, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawPiece(spot.x, spot.y + dy, decoy, lay, 1, ctx, 0, sc);
    });
    drawSmoke(lay);
    drawFloodBanner(lay);
    drawMarks(lay);
    drawAim(lay);
    if (gambleReel) {
      const spot = center(gambleReel.f, gambleReel.r, lay);
      if (gambleReel.type === "gone") {
        ctx.strokeStyle = "rgba(48, 28, 16, 0.9)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(spot.x - lay.cell * 0.16, spot.y - lay.cell * 0.16);
        ctx.lineTo(spot.x + lay.cell * 0.16, spot.y + lay.cell * 0.16);
        ctx.moveTo(spot.x + lay.cell * 0.16, spot.y - lay.cell * 0.16);
        ctx.lineTo(spot.x - lay.cell * 0.16, spot.y + lay.cell * 0.16);
        ctx.stroke();
      } else {
        const rush = gambleReel.land ? 0.04 : 0.35 * (1 - (gambleReel.spin || 0));
        const wobble = Math.sin(performance.now() / (gambleReel.land ? 180 : 42)) * rush;
        drawPiece(spot.x, spot.y, { side: gambleReel.side, type: gambleReel.type }, lay, 1, ctx, wobble, gambleReel.land ? 1 : 1.04);
      }
    }
    if (anim) {
      const elapsed = anim.t * anim.dur;
      if (anim.wind) drawGust(lay, anim.wind, elapsed);
      anim.parts.forEach((part) => {
        if (part.kind === "fade") {
          drawTake(part, lay, elapsed);
          return;
        }
        if (part.kind === "swap") {
          drawSwap(part, lay, elapsed);
          return;
        }
        if (part.kind === "appear") {
          if (part.tEnd && elapsed >= part.tEnd) return;
          const span = Math.max(1, part.t1 - part.t0);
          const alpha = elapsed <= part.t0 ? 0 : Math.min(1, (elapsed - part.t0) / span);
          if (alpha > 0) {
            const back = center(part.f, part.r, lay);
            drawPiece(back.x, back.y, part.piece, lay, alpha);
          }
          return;
        }
        if (part.kind === "ball") {
          const spot = sampleKeys(part.keys, elapsed);
          const p = center(spot.f, spot.r, lay);
          ctx.beginPath();
          ctx.fillStyle = "#f6d56a";
          ctx.arc(p.x, p.y, lay.cell * 0.1, 0, Math.PI * 2);
          ctx.fill();
          return;
        }
        if (part.kind === "rocket") {
          drawRocket(part, lay, elapsed);
          return;
        }
        if (part.kind === "dash") {
          drawDash(part, lay, elapsed);
          return;
        }
        if (part.drop && elapsed >= part.drop.t) {
          const ghost = {
            piece: part.piece,
            f: part.drop.f,
            r: part.drop.r,
            hit: part.drop.t,
            life: part.drop.life || 460,
            fx: part.drop.fx,
            bits: part.drop.bits,
          };
          drawTake(ghost, lay, elapsed);
          part.drop.bits = ghost.bits;
          return;
        }
        if (part.t0 && elapsed < part.t0) return;
        drawTraveler(ctx, part, lay, elapsed);
      });
    }
    drawFinale(lay);
    return lay;
  }

  function sampleKeys(keys, elapsed) {
    const still = (key) => ({ f: key.f, r: key.r, u: 1, moving: false, style: key.style || "hop", df: 0, dr: 0 });
    if (!keys || !keys.length) return { f: 0, r: 0, u: 1, moving: false, style: "hop", df: 0, dr: 0 };
    if (elapsed <= keys[0].t) return { f: keys[0].f, r: keys[0].r, u: 0, moving: false, style: keys[0].style || "hop", df: 0, dr: 0 };
    for (let i = 0; i < keys.length - 1; i += 1) {
      const a = keys[i];
      const b = keys[i + 1];
      if (elapsed <= b.t || i === keys.length - 2) {
        const span = Math.max(1, b.t - a.t);
        const u = Math.min(1, Math.max(0, (elapsed - a.t) / span));
        const e = u * u * u * (u * (u * 6 - 15) + 10);
        return {
          f: a.f + (b.f - a.f) * e,
          r: a.r + (b.r - a.r) * e,
          u,
          moving: a.f !== b.f || a.r !== b.r,
          style: b.style || a.style || "hop",
          df: b.f - a.f,
          dr: b.r - a.r,
        };
      }
    }
    return still(keys[keys.length - 1]);
  }

  function motionStyle(dist) {
    if (dist >= 4) return "slide";
    if (dist >= 2) return "jump";
    return "hop";
  }

  function keysFor(piece, fromF, fromR, toF, toR, pace) {
    const speed = pace || 1;
    const df = toF - fromF;
    const dr = toR - fromR;
    const dist = Math.max(Math.abs(df), Math.abs(dr), 1);
    if (reduceMotion) {
      return { keys: [{ t: 0, f: fromF, r: fromR, style: "hop" }, { t: 1, f: toF, r: toR, style: "hop" }] };
    }
    const knight = piece.type === "knight" || piece.type === "lancer" || piece.type === "twin";
    if (knight && (Math.abs(df) === 2 || Math.abs(dr) === 2) && Math.abs(df) + Math.abs(dr) === 3) {
      const mid = Math.abs(df) === 2 ? { f: toF, r: fromR } : { f: fromF, r: toR };
      const jump = 500 * speed;
      const pause = 250 * speed;
      const hop = 360 * speed;
      return {
        keys: [
          { t: 0, f: fromF, r: fromR, style: "jump" },
          { t: jump, f: mid.f, r: mid.r, style: "jump" },
          { t: jump + pause, f: mid.f, r: mid.r, style: "hop" },
          { t: jump + pause + hop, f: toF, r: toR, style: "hop" },
        ],
      };
    }
    const style = motionStyle(dist);
    const dur = (style === "hop" ? 460 : (style === "jump" ? 680 : Math.min(1280, 560 + dist * 80))) * speed;
    return {
      keys: [
        { t: 0, f: fromF, r: fromR, style },
        { t: dur, f: toF, r: toR, style },
      ],
    };
  }

  function keysAlong(piece, squares) {
    if (squares.length < 2) return { keys: squares.map((sq) => ({ t: 0, f: sq.f, r: sq.r, style: "hop" })) };
    const keys = keysFor(piece, squares[0].f, squares[0].r, squares[1].f, squares[1].r).keys.slice();
    for (let i = 1; i < squares.length - 1; i += 1) {
      const next = keysFor(piece, squares[i].f, squares[i].r, squares[i + 1].f, squares[i + 1].r);
      const shift = keys[keys.length - 1].t;
      for (let k = 1; k < next.keys.length; k += 1) {
        keys.push({
          t: shift + next.keys[k].t,
          f: next.keys[k].f,
          r: next.keys[k].r,
          style: next.keys[k].style,
        });
      }
    }
    return { keys };
  }

  function drawSparks(pen, x, y, df, dr, cell, elapsed) {
    const ang = Math.atan2(-dr, df || 0.0001);
    const trail = cell * 1.45;
    const behindX = Math.cos(ang);
    const behindY = Math.sin(ang);
    const sideX = Math.cos(ang + Math.PI / 2);
    const sideY = Math.sin(ang + Math.PI / 2);
    pen.save();
    pen.globalCompositeOperation = "lighter";
    const gx = pen.createLinearGradient(x - behindX * trail, y - behindY * trail, x, y);
    gx.addColorStop(0, "rgba(255, 170, 40, 0)");
    gx.addColorStop(0.35, "rgba(255, 196, 80, 0.45)");
    gx.addColorStop(1, "rgba(255, 250, 220, 1)");
    pen.strokeStyle = gx;
    pen.lineWidth = Math.max(3, cell * 0.09);
    pen.lineCap = "round";
    pen.beginPath();
    pen.moveTo(x - behindX * trail, y - behindY * trail);
    pen.lineTo(x, y);
    pen.stroke();
    for (let i = 0; i < 12; i += 1) {
      const back = ((i + 0.25) / 12) * trail;
      const flick = Math.sin(elapsed * 0.034 + i * 1.8) * cell * 0.14;
      const side = Math.cos(elapsed * 0.022 + i * 1.1) * cell * 0.07;
      const sx = x - behindX * back + sideX * (flick + side);
      const sy = y - behindY * back + sideY * (flick + side);
      const rad = Math.max(2.2, cell * (0.045 + (i % 3) * 0.02) * (1 - i / 16));
      pen.fillStyle = i % 3 === 0 ? "rgba(255,255,255,1)" : (i % 3 === 1 ? "rgba(255, 198, 60, 0.98)" : "rgba(120, 236, 255, 0.9)");
      pen.beginPath();
      pen.arc(sx, sy, rad, 0, Math.PI * 2);
      pen.fill();
      if (i % 4 === 0) {
        pen.strokeStyle = "rgba(255, 244, 200, 0.95)";
        pen.lineWidth = Math.max(1.4, cell * 0.02);
        pen.beginPath();
        pen.moveTo(sx - cell * 0.08, sy);
        pen.lineTo(sx + cell * 0.08, sy);
        pen.moveTo(sx, sy - cell * 0.08);
        pen.lineTo(sx, sy + cell * 0.08);
        pen.stroke();
      }
    }
    pen.restore();
  }

  function drawTraveler(pen, part, lay, elapsed) {
    const spot = sampleKeys(part.keys, elapsed);
    if (pen === ctx && smokeHides(Math.round(spot.f), Math.round(spot.r))) return;
    const p = center(spot.f, spot.r, lay);
    const style = spot.style || "hop";
    let lift = 0;
    let spin = 0;
    let scale = 1;
    if (spot.moving && style === "hop") {
      lift = Math.sin(spot.u * Math.PI) * 0.58 * lay.cell;
      scale = 1 + Math.sin(spot.u * Math.PI) * 0.06;
    } else if (spot.moving && style === "cast") {
      lift = Math.sin(spot.u * Math.PI) * 1.05 * lay.cell;
      scale = 1 + Math.sin(spot.u * Math.PI) * 0.05;
    } else if (spot.moving && style === "jump") {
      lift = Math.sin(spot.u * Math.PI) * 1.4 * lay.cell;
      spin = spot.u * Math.PI * 2;
      scale = 1 + Math.sin(spot.u * Math.PI) * 0.22;
    }
    if (spot.moving && style !== "slide") {
      const air = Math.sin(spot.u * Math.PI);
      const shade = 1 - air * (style === "jump" ? 0.65 : 0.32);
      pen.beginPath();
      pen.fillStyle = `rgba(40, 22, 10, ${0.32 * shade})`;
      pen.ellipse(p.x, p.y + lay.cell * 0.32, lay.cell * 0.22 * shade, lay.cell * 0.07 * shade, 0, 0, Math.PI * 2);
      pen.fill();
    }
    if (spot.moving && style === "slide") drawSparks(pen, p.x, p.y, spot.df, spot.dr, lay.cell, elapsed);
    drawPiece(p.x, p.y - lift, part.piece, lay, 1, pen, spin, scale);
  }

  const TAKE_FX = ["boom", "bolt", "glass", "vortex", "slash", "ink", "pixels", "brand", "bubbles", "scan", "confetti", "hearts", "stars", "web", "coins", "bars", "petals", "nest", "skull", "portal", "smash", "cards", "flame", "ribbon", "snow"];

  function takeLife(fx) {
    if (fx === "boom" || fx === "bolt" || fx === "glass" || fx === "vortex" || fx === "slash") return 920;
    return 360;
  }

  function takeBits(part) {
    if (part.bits) return part.bits;
    part.bits = Array.from({ length: 18 }, (_, i) => ({
      a: (Math.PI * 2 * i) / 18 + Math.random() * 0.35,
      d: 0.4 + Math.random() * 1.05,
      s: 0.35 + Math.random() * 0.75,
      spin: (Math.random() - 0.5) * 9,
      jag: (Math.random() - 0.5) * 0.55,
    }));
    return part.bits;
  }

  function drawFirework(pen, x, y, cell, u) {
    const colors = ["#ffe566", "#ff4d6a", "#7af0ff", "#ff9a3c", "#d7ff6a", "#fff", "#ff7ad9"];
    pen.save();
    pen.globalCompositeOperation = "lighter";
    const flash = Math.max(0, 1 - u * 2.4);
    pen.fillStyle = `rgba(255, 244, 210, ${flash})`;
    pen.beginPath();
    pen.arc(x, y, cell * (0.16 + u * 0.7), 0, Math.PI * 2);
    pen.fill();
    pen.strokeStyle = `rgba(255, 220, 140, ${Math.max(0, 1 - u)})`;
    pen.lineWidth = Math.max(2, cell * 0.06 * (1 - u));
    pen.beginPath();
    pen.arc(x, y, cell * (0.2 + u * 1.55), 0, Math.PI * 2);
    pen.stroke();
    pen.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, 0.8 - u * 1.3)})`;
    pen.lineWidth = Math.max(1, cell * 0.025);
    pen.beginPath();
    pen.arc(x, y, cell * (0.08 + u * 0.9), 0, Math.PI * 2);
    pen.stroke();
    for (let i = 0; i < 28; i += 1) {
      const a = (Math.PI * 2 * i) / 28 + u * 0.35;
      const reach = 0.55 + (i % 5) * 0.22;
      const dist = cell * (0.08 + u * reach);
      const drop = u * u * cell * 0.72;
      const sx = x + Math.cos(a) * dist;
      const sy = y + Math.sin(a) * dist + drop;
      pen.strokeStyle = colors[i % colors.length];
      pen.globalAlpha = Math.max(0, 1 - u * 0.85);
      pen.lineWidth = Math.max(1.6, cell * 0.045 * (1 - u * 0.55));
      pen.beginPath();
      pen.moveTo(x + Math.cos(a) * dist * 0.22, y + Math.sin(a) * dist * 0.22);
      pen.lineTo(sx, sy);
      pen.stroke();
      pen.fillStyle = colors[i % colors.length];
      pen.beginPath();
      pen.arc(sx, sy, Math.max(1.4, cell * 0.045 * (1 - u * 0.35)), 0, Math.PI * 2);
      pen.fill();
    }
    pen.globalCompositeOperation = "source-over";
    pen.globalAlpha = Math.max(0, 0.35 * (1 - u));
    pen.fillStyle = "rgba(70, 70, 74, 0.55)";
    pen.beginPath();
    pen.arc(x, y - cell * u * 0.2, cell * (0.2 + u * 0.7), 0, Math.PI * 2);
    pen.fill();
    pen.restore();
  }

  function drawRocket(part, lay, elapsed) {
    const spot = sampleKeys(part.keys, elapsed);
    const here = center(spot.f, spot.r, lay);
    const end = part.keys[part.keys.length - 1];
    const start = part.keys[0];
    const df = end.f - start.f;
    const dr = end.r - start.r;
    const vertical = Math.abs(dr) > Math.abs(df);
    let x = here.x;
    let y = here.y;
    let backX = Math.sign(df || 1);
    let backY = 0;
    if (vertical) {
      const dir = Math.sign(dr || 1);
      x += Math.sin(elapsed * 0.05) * lay.cell * 0.1;
      backX = 0;
      backY = -dir;
    } else {
      y += Math.sin(elapsed * 0.05) * lay.cell * 0.2 - Math.abs(Math.sin(elapsed * 0.032)) * lay.cell * 0.18;
    }
    if (part.boom && elapsed >= part.hitT) {
      if (!part.quiet) {
        const boom = center(part.hitF, part.hitR, lay);
        drawFirework(ctx, boom.x, boom.y, lay.cell, Math.min(1, (elapsed - part.hitT) / 780));
      }
      return;
    }
    const flight = Math.max(1, part.hitT || 1);
    const fade = !part.boom && elapsed > flight * 0.72 ? Math.max(0, 1 - (elapsed - flight * 0.72) / (flight * 0.28)) : 1;
    ctx.save();
    const trail = lay.cell * 0.62;
    const gx = ctx.createLinearGradient(x - backX * trail, y - backY * trail, x, y);
    gx.addColorStop(0, "rgba(60, 60, 60, 0)");
    gx.addColorStop(0.4, "rgba(255, 110, 24, 0.28)");
    gx.addColorStop(1, "rgba(255, 236, 190, 0.95)");
    ctx.strokeStyle = gx;
    ctx.globalAlpha = fade;
    ctx.lineWidth = Math.max(3, lay.cell * 0.07);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - backX * trail, y - backY * trail);
    ctx.lineTo(x, y);
    ctx.stroke();
    for (let i = 1; i <= 6; i += 1) {
      const back = i * lay.cell * 0.09;
      const wob = Math.sin(elapsed * 0.028 + i) * lay.cell * 0.035;
      ctx.globalAlpha = fade * Math.max(0, 0.5 - i * 0.06);
      ctx.fillStyle = i < 3 ? "rgba(255, 214, 130, 0.9)" : "rgba(80, 80, 84, 0.75)";
      ctx.beginPath();
      ctx.arc(
        x - backX * back + (vertical ? wob : 0),
        y - backY * back + (vertical ? 0 : wob),
        lay.cell * (0.045 + i * 0.012),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
    const spin = vertical
      ? Math.atan2(-dr, df || 0.0001) + Math.PI / 2 + Math.sin(elapsed / 140) * 0.06
      : Math.sin(elapsed / 160) * 0.18;
    drawPiece(x, y, part.piece, lay, Math.max(0, fade), ctx, spin, 1 + Math.sin(elapsed * 0.045) * (vertical ? 0.06 : 0.1));
  }

  function drawDash(part, lay, elapsed) {
    const squares = part.squares;
    const wind = part.wind || 260;
    const flight = part.flight || 240;
    const travel = elapsed <= wind ? 0 : Math.min(1, (elapsed - wind) / flight);
    const snap = 1 - Math.pow(1 - travel, 4);
    const span = Math.max(1, squares.length - 1);
    const pos = snap * span;
    const index = Math.min(span - 1, Math.floor(pos));
    const local = squares.length < 2 ? 1 : pos - index;
    const a = squares[Math.min(index, squares.length - 1)];
    const b = squares[Math.min(index + 1, squares.length - 1)];
    const f = a.f + (b.f - a.f) * local;
    const r = a.r + (b.r - a.r) * local;
    const here = center(f, r, lay);
    const ang = Math.atan2(-(part.dr || 0), part.df || 0.0001);
    const home = center(squares[0].f, squares[0].r, lay);
    if (elapsed < wind) {
      const u = elapsed / wind;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const glow = ctx.createRadialGradient(home.x, home.y, 2, home.x, home.y, lay.cell * (0.25 + u * 0.7));
      glow.addColorStop(0, `rgba(255, 255, 255, ${0.55 * u})`);
      glow.addColorStop(0.35, `rgba(150, 190, 255, ${0.4 * u})`);
      glow.addColorStop(1, "rgba(120, 60, 255, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(home.x, home.y, lay.cell * (0.3 + u * 0.7), 0, Math.PI * 2);
      ctx.fill();
      for (let s = 0; s < 10; s += 1) {
        const orbit = u * 9 + s * 0.7;
        const rad = lay.cell * (0.18 + (s % 3) * 0.12);
        ctx.fillStyle = s % 2 ? "#fff" : "#d7b3ff";
        ctx.globalAlpha = 0.35 + u * 0.65;
        ctx.beginPath();
        ctx.arc(home.x + Math.cos(orbit) * rad, home.y + Math.sin(orbit) * rad * 0.62, s % 3 === 0 ? 2.4 : 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      drawPiece(home.x, home.y, part.piece, lay, 1);
      return;
    }
    const age = elapsed - wind - flight;
    const trailAlpha = age <= 0 ? 1 : Math.max(0, 1 - age / 420);
    ctx.save();
    ctx.globalAlpha = 0.95 * trailAlpha;
    const ribbon = ctx.createLinearGradient(home.x, home.y, here.x, here.y);
    ribbon.addColorStop(0, "rgba(88, 28, 180, 0)");
    ribbon.addColorStop(0.4, "rgba(124, 58, 237, 0.72)");
    ribbon.addColorStop(0.75, "rgba(34, 211, 238, 0.85)");
    ribbon.addColorStop(1, "rgba(255, 255, 255, 0.95)");
    ctx.strokeStyle = ribbon;
    ctx.lineWidth = lay.cell * 0.38;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(home.x, home.y);
    ctx.lineTo(here.x, here.y);
    ctx.stroke();
    ctx.lineWidth = Math.max(2, lay.cell * 0.08);
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.stroke();
    ctx.globalCompositeOperation = "lighter";
    for (let g = 6; g >= 1; g -= 1) {
      const back = g * 0.22;
      const ghost = center(f - (part.df || 0) * back, r - (part.dr || 0) * back, lay);
      ctx.globalAlpha = 0.28 * trailAlpha;
      ctx.fillStyle = g % 2 ? "#22d3ee" : "#c084fc";
      ctx.beginPath();
      ctx.ellipse(ghost.x, ghost.y, lay.cell * 0.34, lay.cell * 0.16, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.85 * trailAlpha;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    for (let s = 0; s < 9; s += 1) {
      const side = (s - 4) * lay.cell * 0.075;
      const ox = Math.cos(ang + Math.PI / 2) * side;
      const oy = Math.sin(ang + Math.PI / 2) * side;
      ctx.strokeStyle = s % 2 ? "rgba(255,255,255,0.9)" : "rgba(125, 211, 252, 0.8)";
      ctx.beginPath();
      ctx.moveTo(home.x + ox, home.y + oy);
      ctx.lineTo(here.x - Math.cos(ang) * lay.cell * 0.15 + ox * 0.2, here.y - Math.sin(ang) * lay.cell * 0.15 + oy * 0.2);
      ctx.stroke();
    }
    const end = squares[squares.length - 1];
    for (let s = 0; s < 14; s += 1) {
      const t = (snap * 0.9 + s * 0.07) % 1;
      if (t > snap + 0.02) continue;
      const sf = squares[0].f + (end.f - squares[0].f) * t;
      const sr = squares[0].r + (end.r - squares[0].r) * t;
      const star = center(sf, sr, lay);
      const wob = Math.sin(elapsed * 0.05 + s) * lay.cell * 0.1;
      ctx.globalAlpha = (0.55 + 0.45 * Math.abs(Math.sin(elapsed * 0.03 + s))) * trailAlpha;
      ctx.fillStyle = s % 3 === 0 ? "#fff" : (s % 3 === 1 ? "#67e8f9" : "#e9d5ff");
      ctx.fillRect(star.x + wob - 1.2, star.y - 6, 2.4, 12);
      ctx.fillRect(star.x + wob - 6, star.y - 1.2, 12, 2.4);
    }
    (part.hits || []).forEach((hit) => {
      const at = wind + (hit.step / span) * flight;
      if (elapsed < at) return;
      const u = Math.min(1, (elapsed - at) / 280);
      const spot = center(hit.f, hit.r, lay);
      ctx.globalAlpha = (1 - u) * trailAlpha;
      ctx.strokeStyle = "#f5f3ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, lay.cell * (0.16 + u * 0.85), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = u < 0.3 ? "#fff" : "#7c3aed";
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, lay.cell * (0.1 + u * 0.22), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    ctx.save();
    const stretch = 1 + 0.7 * (age <= 0 ? 1 : Math.max(0, 1 - age / 220));
    const squash = 1 - (stretch - 1) * 0.4;
    const vertical = Math.abs(part.dr || 0) > Math.abs(part.df || 0);
    ctx.translate(here.x, here.y);
    ctx.scale(vertical ? squash : stretch, vertical ? stretch : squash);
    ctx.translate(-here.x, -here.y);
    drawPiece(here.x, here.y, part.piece, lay, 1);
    ctx.restore();
  }

  function drawTake(part, lay, elapsed) {
    if (!part.piece) return;
    const spot = center(part.f, part.r, lay);
    const cell = lay.cell;
    const hit = part.hit || 0;
    if (elapsed < hit) {
      drawPiece(spot.x, spot.y, part.piece, lay, 1);
      return;
    }
    const u = Math.max(0, Math.min(1, (elapsed - hit) / (part.life || 920)));
    const bits = takeBits(part);
    const fx = part.fx || "boom";
    const pen = ctx;
    const ease = u * u;

    if (fx === "firework") {
      drawFirework(pen, spot.x, spot.y, cell, u);
      return;
    }

    if (fx === "bolt") {
      const show = Math.sin(u * 48) > -0.15 && u < 0.72;
      if (u < 0.55) drawPiece(spot.x, spot.y, part.piece, lay, 1 - Math.max(0, (u - 0.2) / 0.4));
      if (show) {
        pen.save();
        pen.lineCap = "round";
        pen.lineJoin = "round";
        const pts = [[spot.x, spot.y - cell * 2.6]];
        for (let i = 1; i <= 6; i += 1) {
          const t = i / 6;
          pts.push([
            spot.x + bits[i].jag * cell * (1 - t),
            spot.y - cell * 2.6 + t * cell * 2.6,
          ]);
        }
        pts[pts.length - 1] = [spot.x, spot.y];
        pen.strokeStyle = "rgba(180, 220, 255, 0.45)";
        pen.lineWidth = cell * 0.16;
        pen.beginPath();
        pts.forEach((p, i) => (i ? pen.lineTo(p[0], p[1]) : pen.moveTo(p[0], p[1])));
        pen.stroke();
        pen.strokeStyle = "#f7fbff";
        pen.lineWidth = Math.max(2, cell * 0.035);
        pen.stroke();
        pen.fillStyle = `rgba(255,255,255,${0.85 - u})`;
        pen.beginPath();
        pen.arc(spot.x, spot.y, cell * 0.22, 0, Math.PI * 2);
        pen.fill();
        pen.restore();
      }
      return;
    }

    if (fx === "glass") {
      if (u < 0.22) {
        drawPiece(spot.x, spot.y, part.piece, lay, 1);
        pen.save();
        pen.strokeStyle = `rgba(255,255,255,${0.35 + u})`;
        pen.lineWidth = 1.4;
        bits.slice(0, 6).forEach((bit) => {
          pen.beginPath();
          pen.moveTo(spot.x, spot.y);
          pen.lineTo(spot.x + Math.cos(bit.a) * cell * 0.28 * (u / 0.22), spot.y + Math.sin(bit.a) * cell * 0.28 * (u / 0.22));
          pen.stroke();
        });
        pen.restore();
        return;
      }
      const fly = (u - 0.22) / 0.78;
      bits.slice(0, 12).forEach((bit) => {
        const x = spot.x + Math.cos(bit.a) * cell * fly * bit.d * 1.3;
        const y = spot.y + Math.sin(bit.a) * cell * fly * bit.d + fly * fly * cell * 0.45;
        pen.save();
        pen.translate(x, y);
        pen.rotate(bit.spin * fly);
        pen.globalAlpha = 1 - fly;
        pen.fillStyle = part.piece.side === "w" ? "#f4f1ea" : "#1a1a1a";
        pen.strokeStyle = "rgba(255,255,255,0.7)";
        pen.lineWidth = 1;
        pen.beginPath();
        pen.moveTo(0, -cell * 0.08 * bit.s);
        pen.lineTo(cell * 0.07 * bit.s, cell * 0.05);
        pen.lineTo(-cell * 0.05, cell * 0.06 * bit.s);
        pen.closePath();
        pen.fill();
        pen.stroke();
        pen.restore();
      });
      return;
    }

    if (fx === "vortex") {
      pen.save();
      pen.translate(spot.x, spot.y);
      pen.rotate(u * 7);
      pen.strokeStyle = `rgba(120, 80, 255, ${1 - u * 0.3})`;
      pen.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        pen.beginPath();
        pen.arc(0, 0, cell * (0.15 + i * 0.16) * (1 - u * 0.45), u * 4, u * 4 + 2.2);
        pen.stroke();
      }
      pen.restore();
      const sink = 1 - u;
      pen.save();
      pen.translate(spot.x, spot.y);
      pen.rotate(u * 5);
      pen.scale(sink, sink);
      pen.translate(-spot.x, -spot.y);
      drawPiece(spot.x, spot.y, part.piece, lay, Math.max(0, 1 - u * 1.15));
      pen.restore();
      bits.slice(0, 10).forEach((bit) => {
        const orbit = (1 - u) * bit.d;
        const ang = bit.a + u * 8;
        pen.fillStyle = `rgba(190, 170, 255, ${1 - u})`;
        pen.beginPath();
        pen.arc(spot.x + Math.cos(ang) * cell * orbit, spot.y + Math.sin(ang) * cell * orbit * 0.72, 2.5, 0, Math.PI * 2);
        pen.fill();
      });
      return;
    }

    if (fx === "slash") {
      const cut = Math.min(1, u / 0.45);
      if (cut < 1) drawPiece(spot.x, spot.y, part.piece, lay, 1);
      else {
        const split = (u - 0.45) / 0.55;
        pen.save();
        pen.beginPath();
        pen.rect(spot.x - cell, spot.y - cell, cell, cell * 2);
        pen.clip();
        drawPiece(spot.x - cell * 0.18 * split, spot.y + cell * 0.05 * split, part.piece, lay, 1 - split);
        pen.restore();
        pen.save();
        pen.beginPath();
        pen.rect(spot.x, spot.y - cell, cell, cell * 2);
        pen.clip();
        drawPiece(spot.x + cell * 0.18 * split, spot.y - cell * 0.02 * split, part.piece, lay, 1 - split);
        pen.restore();
      }
      const x1 = spot.x - cell * 0.85;
      const y1 = spot.y - cell * 0.7;
      const x2 = spot.x + cell * 0.85;
      const y2 = spot.y + cell * 0.7;
      const tip = cut;
      pen.save();
      pen.lineCap = "round";
      pen.strokeStyle = `rgba(255, 236, 180, ${1 - u})`;
      pen.lineWidth = cell * 0.12;
      pen.beginPath();
      pen.moveTo(x1, y1);
      pen.lineTo(x1 + (x2 - x1) * tip, y1 + (y2 - y1) * tip);
      pen.stroke();
      pen.strokeStyle = "#fff";
      pen.lineWidth = Math.max(2, cell * 0.03);
      pen.stroke();
      pen.restore();
      return;
    }

    if (fx === "ink") {
      pen.save();
      const blots = [[0, 0, 0.42], [0.28, -0.12, 0.22], [-0.3, 0.16, 0.2], [0.1, 0.3, 0.16], [-0.08, -0.28, 0.14]];
      blots.forEach((blot, i) => {
        pen.fillStyle = i % 2 ? `rgba(255, 46, 166, ${1 - u})` : `rgba(12, 8, 16, ${1 - u})`;
        pen.beginPath();
        pen.ellipse(
          spot.x + blot[0] * cell,
          spot.y + blot[1] * cell,
          cell * blot[2] * (1 - u * 0.15),
          cell * blot[2] * 0.72 * (1 - u * 0.15),
          bits[i].a,
          0,
          Math.PI * 2,
        );
        pen.fill();
      });
      pen.restore();
      return;
    }

    if (fx === "pixels") {
      const cols = 4;
      for (let i = 0; i < cols * cols; i += 1) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const ox = (col - 1.5) * cell * 0.22;
        const oy = (row - 1.5) * cell * 0.22;
        const kick = bits[i];
        const x = spot.x + ox + Math.cos(kick.a) * cell * u * 0.85;
        const y = spot.y + oy + Math.sin(kick.a) * cell * u * 0.85;
        pen.save();
        pen.globalAlpha = 1 - u;
        pen.fillStyle = part.piece.side === "w" ? (i % 2 ? "#fff" : "#d9d2c5") : (i % 2 ? "#1a1a1a" : "#4a4a4a");
        pen.fillRect(x - cell * 0.08, y - cell * 0.08, cell * 0.16, cell * 0.16);
        pen.restore();
      }
      return;
    }

    if (fx === "brand") {
      pen.save();
      pen.translate(spot.x, spot.y);
      pen.rotate(0.8);
      pen.globalAlpha = 1 - u;
      pen.strokeStyle = "#f2d56b";
      pen.lineWidth = Math.max(4, cell * 0.12);
      pen.lineCap = "round";
      const arm = cell * 0.42;
      pen.beginPath();
      pen.moveTo(-arm, -arm);
      pen.lineTo(arm, arm);
      pen.moveTo(arm, -arm);
      pen.lineTo(-arm, arm);
      pen.stroke();
      pen.strokeStyle = "#2ee7ff";
      pen.lineWidth = Math.max(1.5, cell * 0.035);
      pen.stroke();
      pen.restore();
      return;
    }

    if (fx === "bubbles") {
      bits.slice(0, 9).forEach((bit, i) => {
        const rise = u * cell * (0.15 + (i % 3) * 0.12);
        const x = spot.x + Math.cos(bit.a) * cell * (0.12 + bit.d * 0.28);
        const y = spot.y + Math.sin(bit.a) * cell * 0.2 - rise;
        const radius = cell * (0.06 + bit.s * 0.12) * (1 - u * 0.85);
        if (radius <= 0.5) return;
        pen.save();
        pen.globalAlpha = 1 - u;
        pen.strokeStyle = i % 2 ? "#7af0ff" : "#ffd0ef";
        pen.lineWidth = 2;
        pen.beginPath();
        pen.arc(x, y, radius, 0, Math.PI * 2);
        pen.stroke();
        pen.restore();
      });
      return;
    }

    if (fx === "scan") {
      pen.save();
      pen.beginPath();
      pen.rect(spot.x - cell * 0.46, spot.y - cell * 0.46, cell * 0.92, cell * 0.92);
      pen.clip();
      for (let i = 0; i < 8; i += 1) {
        const on = ((i + Math.floor(u * 10)) % 2) === 0;
        pen.fillStyle = on ? `rgba(46, 231, 255, ${0.85 - u})` : `rgba(255, 46, 166, ${0.35 * (1 - u)})`;
        pen.fillRect(spot.x - cell * 0.46, spot.y - cell * 0.46 + i * cell * 0.115, cell * 0.92, cell * 0.1);
      }
      pen.restore();
      return;
    }

    if (fx === "confetti") {
      const colors = ["#ff4d6a", "#ffe566", "#7af0ff", "#d7ff6a", "#ff7ad9", "#fff"];
      bits.slice(0, 12).forEach((bit, i) => {
        pen.save();
        pen.translate(spot.x + Math.cos(bit.a) * cell * (0.15 + u * 0.7), spot.y + Math.sin(bit.a) * cell * (0.1 + u * 0.55));
        pen.rotate(bit.spin * u);
        pen.globalAlpha = 1 - u;
        pen.fillStyle = colors[i % colors.length];
        pen.fillRect(-cell * 0.06, -cell * 0.03, cell * 0.14, cell * 0.06);
        pen.restore();
      });
      return;
    }

    if (fx === "hearts") {
      bits.slice(0, 5).forEach((bit, i) => {
        const s = cell * (0.1 + bit.s * 0.08);
        const x = spot.x + Math.cos(bit.a) * cell * 0.28;
        const y = spot.y - u * cell * 0.35 + Math.sin(bit.a) * cell * 0.12;
        pen.save();
        pen.globalAlpha = 1 - u;
        pen.fillStyle = i % 2 ? "#ff4d6a" : "#ffd0ef";
        pen.beginPath();
        pen.moveTo(x, y + s * 0.35);
        pen.bezierCurveTo(x - s, y - s * 0.2, x - s * 0.35, y - s, x, y - s * 0.35);
        pen.bezierCurveTo(x + s * 0.35, y - s, x + s, y - s * 0.2, x, y + s * 0.35);
        pen.fill();
        pen.restore();
      });
      return;
    }

    if (fx === "stars") {
      bits.slice(0, 6).forEach((bit, i) => {
        const r = cell * (0.08 + bit.s * 0.08) * (1 - u * 0.4);
        const x = spot.x + Math.cos(bit.a) * cell * (0.2 + u * 0.45);
        const y = spot.y + Math.sin(bit.a) * cell * (0.2 + u * 0.45);
        pen.save();
        pen.globalAlpha = 1 - u;
        pen.fillStyle = i % 2 ? "#fff6c2" : "#2ee7ff";
        pen.beginPath();
        for (let k = 0; k < 10; k += 1) {
          const rad = k % 2 ? r * 0.42 : r;
          const a = -Math.PI / 2 + k * Math.PI / 5;
          const px = x + Math.cos(a) * rad;
          const py = y + Math.sin(a) * rad;
          if (k) pen.lineTo(px, py);
          else pen.moveTo(px, py);
        }
        pen.closePath();
        pen.fill();
        pen.restore();
      });
      return;
    }

    if (fx === "web") {
      pen.save();
      pen.globalAlpha = 1 - u;
      pen.strokeStyle = "#e8e8e8";
      pen.lineWidth = 1.5;
      for (let i = 0; i < 8; i += 1) {
        const a = (Math.PI * 2 * i) / 8;
        pen.beginPath();
        pen.moveTo(spot.x, spot.y);
        pen.lineTo(spot.x + Math.cos(a) * cell * 0.48, spot.y + Math.sin(a) * cell * 0.48);
        pen.stroke();
      }
      pen.beginPath();
      pen.arc(spot.x, spot.y, cell * 0.28, 0, Math.PI * 2);
      pen.stroke();
      pen.restore();
      return;
    }

    if (fx === "coins") {
      bits.slice(0, 7).forEach((bit) => {
        const x = spot.x + Math.cos(bit.a) * cell * (0.12 + u * 0.5);
        const y = spot.y + Math.sin(bit.a) * cell * (0.08 + u * 0.35) + u * cell * 0.15;
        pen.save();
        pen.globalAlpha = 1 - u;
        pen.fillStyle = "#f2d56b";
        pen.beginPath();
        pen.ellipse(x, y, cell * 0.1, cell * 0.1 * (0.55 + bit.s * 0.2), bit.a, 0, Math.PI * 2);
        pen.fill();
        pen.strokeStyle = "#8a6a20";
        pen.lineWidth = 1.5;
        pen.stroke();
        pen.restore();
      });
      return;
    }

    if (fx === "bars") {
      pen.save();
      pen.globalAlpha = 1 - u;
      for (let i = 0; i < 5; i += 1) {
        const x = spot.x - cell * 0.36 + i * cell * 0.18;
        pen.fillStyle = i % 2 ? "#f4f1ea" : "#1c1c1c";
        pen.fillRect(x, spot.y - cell * 0.42, cell * 0.08, cell * 0.84);
      }
      pen.restore();
      return;
    }

    if (fx === "petals") {
      pen.save();
      pen.translate(spot.x, spot.y);
      pen.globalAlpha = 1 - u;
      for (let i = 0; i < 6; i += 1) {
        pen.save();
        pen.rotate((Math.PI * 2 * i) / 6);
        pen.fillStyle = i % 2 ? "#ff7ad9" : "#ffd0ef";
        pen.beginPath();
        pen.ellipse(0, -cell * 0.22, cell * 0.1, cell * 0.2, 0, 0, Math.PI * 2);
        pen.fill();
        pen.restore();
      }
      pen.fillStyle = "#ffe566";
      pen.beginPath();
      pen.arc(0, 0, cell * 0.08, 0, Math.PI * 2);
      pen.fill();
      pen.restore();
      return;
    }

    if (fx === "nest") {
      pen.save();
      pen.globalAlpha = 1 - u;
      pen.translate(spot.x, spot.y);
      pen.strokeStyle = "#2ee7ff";
      for (let i = 1; i <= 3; i += 1) {
        const s = cell * 0.16 * i;
        pen.lineWidth = i === 2 ? 3 : 1.5;
        pen.strokeRect(-s, -s, s * 2, s * 2);
      }
      pen.restore();
      return;
    }

    if (fx === "skull") {
      pen.save();
      pen.globalAlpha = 1 - u;
      pen.translate(spot.x, spot.y);
      pen.fillStyle = "#f7f4ee";
      pen.beginPath();
      pen.arc(0, -cell * 0.06, cell * 0.22, 0, Math.PI * 2);
      pen.fill();
      pen.fillRect(-cell * 0.14, cell * 0.02, cell * 0.28, cell * 0.16);
      pen.fillStyle = "#141414";
      pen.beginPath();
      pen.arc(-cell * 0.08, -cell * 0.08, cell * 0.05, 0, Math.PI * 2);
      pen.arc(cell * 0.08, -cell * 0.08, cell * 0.05, 0, Math.PI * 2);
      pen.fill();
      pen.fillRect(-cell * 0.08, cell * 0.08, cell * 0.04, cell * 0.08);
      pen.fillRect(cell * 0.02, cell * 0.08, cell * 0.04, cell * 0.08);
      pen.restore();
      return;
    }

    if (fx === "portal") {
      pen.save();
      pen.globalAlpha = 1 - u;
      const g = pen.createRadialGradient(spot.x, spot.y, cell * 0.02, spot.x, spot.y, cell * 0.36);
      g.addColorStop(0, "#14081c");
      g.addColorStop(0.7, "#3a1460");
      g.addColorStop(1, "rgba(46, 231, 255, 0)");
      pen.fillStyle = g;
      pen.beginPath();
      pen.ellipse(spot.x, spot.y, cell * 0.22, cell * 0.4, 0, 0, Math.PI * 2);
      pen.fill();
      pen.strokeStyle = "#c9a6ff";
      pen.lineWidth = 3;
      pen.stroke();
      pen.restore();
      return;
    }

    if (fx === "smash") {
      pen.save();
      pen.globalAlpha = 1 - u;
      pen.strokeStyle = "#fff";
      pen.lineCap = "round";
      pen.lineWidth = 3;
      for (let i = 0; i < 12; i += 1) {
        const a = (Math.PI * 2 * i) / 12;
        pen.beginPath();
        pen.moveTo(spot.x + Math.cos(a) * cell * 0.18, spot.y + Math.sin(a) * cell * 0.18);
        pen.lineTo(spot.x + Math.cos(a) * cell * 0.5, spot.y + Math.sin(a) * cell * 0.5);
        pen.stroke();
      }
      pen.restore();
      return;
    }

    if (fx === "cards") {
      const faces = ["#f7f4ee", "#1c1c1c", "#f2d56b"];
      [-0.5, 0, 0.5].forEach((tilt, i) => {
        pen.save();
        pen.translate(spot.x + i * cell * 0.04, spot.y);
        pen.rotate(tilt);
        pen.globalAlpha = 1 - u;
        pen.fillStyle = faces[i];
        pen.fillRect(-cell * 0.12, -cell * 0.18, cell * 0.24, cell * 0.36);
        pen.strokeStyle = "#2ee7ff";
        pen.lineWidth = 1.5;
        pen.strokeRect(-cell * 0.12, -cell * 0.18, cell * 0.24, cell * 0.36);
        pen.restore();
      });
      return;
    }

    if (fx === "flame") {
      const colors = ["#ff4d2e", "#ff9a3c", "#ffe566"];
      for (let i = 0; i < 5; i += 1) {
        const x = spot.x + (i - 2) * cell * 0.14;
        const h = cell * (0.28 + (i % 2) * 0.12);
        pen.save();
        pen.globalAlpha = 1 - u;
        pen.fillStyle = colors[i % 3];
        pen.beginPath();
        pen.moveTo(x, spot.y + cell * 0.2 - u * cell * 0.15);
        pen.quadraticCurveTo(x - cell * 0.1, spot.y - h * 0.2, x, spot.y - h);
        pen.quadraticCurveTo(x + cell * 0.1, spot.y - h * 0.2, x, spot.y + cell * 0.2 - u * cell * 0.15);
        pen.fill();
        pen.restore();
      }
      return;
    }

    if (fx === "ribbon") {
      pen.save();
      pen.globalAlpha = 1 - u;
      pen.lineCap = "round";
      pen.lineWidth = cell * 0.08;
      ["#ff2ea6", "#2ee7ff"].forEach((color, pass) => {
        pen.strokeStyle = color;
        pen.beginPath();
        pen.moveTo(spot.x - cell * 0.46, spot.y + (pass ? cell * 0.08 : -cell * 0.08));
        pen.quadraticCurveTo(spot.x - cell * 0.15, spot.y - cell * 0.35, spot.x, spot.y);
        pen.quadraticCurveTo(spot.x + cell * 0.15, spot.y + cell * 0.35, spot.x + cell * 0.46, spot.y + (pass ? -cell * 0.08 : cell * 0.08));
        pen.stroke();
      });
      pen.restore();
      return;
    }

    if (fx === "snow") {
      bits.slice(0, 8).forEach((bit) => {
        const x = spot.x + Math.cos(bit.a) * cell * bit.d * 0.4;
        const y = spot.y + Math.sin(bit.a) * cell * 0.3 + u * cell * 0.2;
        const s = cell * 0.08;
        pen.save();
        pen.globalAlpha = 1 - u;
        pen.strokeStyle = "#f7fbff";
        pen.lineWidth = 1.6;
        pen.beginPath();
        pen.moveTo(x - s, y);
        pen.lineTo(x + s, y);
        pen.moveTo(x, y - s);
        pen.lineTo(x, y + s);
        pen.moveTo(x - s * 0.7, y - s * 0.7);
        pen.lineTo(x + s * 0.7, y + s * 0.7);
        pen.moveTo(x + s * 0.7, y - s * 0.7);
        pen.lineTo(x - s * 0.7, y + s * 0.7);
        pen.stroke();
        pen.restore();
      });
      return;
    }

    const pop = Math.max(0, 1 - u * 1.35);
    if (pop > 0) {
      pen.save();
      pen.translate(spot.x, spot.y);
      pen.scale(1 + u * 0.55, 1 + u * 0.55);
      pen.translate(-spot.x, -spot.y);
      drawPiece(spot.x, spot.y, part.piece, lay, pop);
      pen.restore();
    }
    pen.save();
    pen.fillStyle = `rgba(255, 244, 220, ${Math.max(0, 1 - u * 2.2)})`;
    pen.beginPath();
    pen.arc(spot.x, spot.y, cell * (0.12 + ease * 0.45), 0, Math.PI * 2);
    pen.fill();
    pen.strokeStyle = `rgba(255, 140, 40, ${1 - u})`;
    pen.lineWidth = 4;
    pen.beginPath();
    pen.arc(spot.x, spot.y, cell * (0.16 + u * 1.35), 0, Math.PI * 2);
    pen.stroke();
    pen.strokeStyle = `rgba(255, 220, 120, ${Math.max(0, 1 - u * 1.3)})`;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.arc(spot.x, spot.y, cell * (0.1 + u * 0.85), 0, Math.PI * 2);
    pen.stroke();
    bits.forEach((bit) => {
      const dist = cell * u * bit.d * 1.45;
      pen.fillStyle = bit.s > 0.7 ? `rgba(255,255,255,${1 - u})` : `rgba(255, 170, 50, ${1 - u})`;
      pen.beginPath();
      pen.arc(spot.x + Math.cos(bit.a) * dist, spot.y + Math.sin(bit.a) * dist, 2 + bit.s * 2.4, 0, Math.PI * 2);
      pen.fill();
    });
    pen.restore();
  }

  function loop(now) {
    if (!running) {
      loopOn = false;
      return;
    }
    const faceWant = rootEl.querySelector(".chess-faceoff:not(.is-pick)") ? 1 : 0;
    faceShift += (faceWant - faceShift) * (reduceMotion ? 1 : 0.16);
    if (Math.abs(faceShift - faceWant) < 0.012) faceShift = faceWant;
    pumpFinale(now);
    if (anim) {
      if (!anim.start) anim.start = now;
      anim.t = Math.min(1, (now - anim.start) / anim.dur);
      if (anim.t >= 1) {
        const done = anim.onDone;
        anim = null;
        if (done) done();
        afterAnim();
      }
    }
    try {
      if (phase === "play" || phase === "end") drawBoard();
      else ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      drawLounge(now);
    } catch (err) {
      /* a bad frame must not stop the loop */
    }
    requestAnimationFrame(loop);
  }

  let lounge = [];
  let loungeFiles = 8;
  let loungeRanks = 8;

  function loungeGrid(w, h) {
    const cell = Math.min(w, h) * 0.58 / 8;
    const files = Math.max(8, Math.ceil(w / cell) + 4);
    const ranks = Math.max(8, Math.ceil(h / cell) + 4);
    return {
      cell,
      files,
      ranks,
      ox: (w - files * cell) / 2,
      oy: (h - ranks * cell) / 2,
    };
  }

  function seedLounge() {
    const roster = [
      ["w", "king"], ["b", "queen"], ["w", "knight"], ["b", "knight"],
      ["w", "bishop"], ["b", "bishop"], ["w", "rook"], ["b", "rook"],
      ["w", "pawn"], ["b", "pawn"], ["w", "pawn"], ["b", "pawn"],
      ["b", "king"], ["w", "queen"], ["b", "rook"], ["w", "knight"],
      ["b", "pawn"], ["w", "bishop"],
    ];
    const squares = [];
    for (let f = 0; f < loungeFiles; f += 1) {
      for (let r = 0; r < loungeRanks; r += 1) squares.push({ f, r });
    }
    for (let i = squares.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const swap = squares[i];
      squares[i] = squares[j];
      squares[j] = swap;
    }
    lounge = roster.map(([side, type], i) => ({
      side,
      type,
      f: squares[i].f,
      r: squares[i].r,
      keys: null,
      begun: 0,
      dur: 0,
      until: 0,
    }));
  }

  function wanderDest(piece) {
    const taken = new Set(lounge.map((p) => `${p.f},${p.r}`));
    const options = [];
    const push = (f, r) => {
      if (f < 0 || r < 0 || f >= loungeFiles || r >= loungeRanks) return;
      if (taken.has(`${f},${r}`)) return;
      options.push({ f, r });
    };
    if (piece.type === "knight") {
      [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]
        .forEach(([df, dr]) => push(piece.f + df, piece.r + dr));
    } else if (piece.type === "king") {
      for (let df = -1; df <= 1; df += 1) {
        for (let dr = -1; dr <= 1; dr += 1) if (df || dr) push(piece.f + df, piece.r + dr);
      }
    } else if (piece.type === "pawn") {
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([df, dr]) => push(piece.f + df, piece.r + dr));
    } else {
      const rays = piece.type === "bishop"
        ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
        : (piece.type === "rook"
          ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
          : [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]);
      const reach = Math.max(loungeFiles, loungeRanks);
      for (let i = 1; i < reach; i += 1) {
        rays.forEach(([df, dr]) => push(piece.f + df * i, piece.r + dr * i));
      }
    }
    if (!options.length) return null;
    return options[Math.floor(Math.random() * options.length)];
  }

  function drawLounge(now) {
    const w = loungeCanvas.clientWidth || canvas.clientWidth;
    const h = loungeCanvas.clientHeight || canvas.clientHeight;
    const grid = loungeGrid(w, h);
    if (!lounge.length || loungeFiles !== grid.files || loungeRanks !== grid.ranks) {
      loungeFiles = grid.files;
      loungeRanks = grid.ranks;
      seedLounge();
    }
    const { cell, files, ranks, ox, oy } = grid;
    const lay = { cell, ox, oy, ranks };
    const pen = loungeCtx;
    pen.clearRect(0, 0, w, h);
    for (let f = 0; f < files; f += 1) {
      for (let r = 0; r < ranks; r += 1) {
        pen.fillStyle = (f + r) % 2 === 0 ? "#f3e6c8" : "#b58863";
        pen.fillRect(ox + f * cell, oy + (ranks - 1 - r) * cell, cell + 0.5, cell + 0.5);
      }
    }
    if (!reduceMotion) {
      lounge.forEach((piece) => {
        if (piece.until && now < piece.until) return;
        const dest = wanderDest(piece);
        if (!dest) {
          piece.until = now + 700;
          return;
        }
        const built = keysFor(piece, piece.f, piece.r, dest.f, dest.r, 4.5);
        piece.keys = built.keys;
        piece.begun = now;
        piece.dur = built.keys[built.keys.length - 1].t;
        piece.f = dest.f;
        piece.r = dest.r;
        piece.until = now + piece.dur + 2800 + Math.random() * 5200;
      });
    }
    lounge.forEach((piece) => {
      if (piece.keys && piece.begun && now < piece.begun + piece.dur) {
        drawTraveler(pen, { keys: piece.keys, piece }, lay, now - piece.begun);
        return;
      }
      drawPiece(center(piece.f, piece.r, lay).x, center(piece.f, piece.r, lay).y, piece, lay, 1, pen);
    });
  }

  function statusText() {
    if (!state) return "";
    const who = sideLabel(state.turn);
    if (state.result && state.result.kind === "mate") return `${sideLabel(state.result.winner)} wins`;
    if (state.result && state.result.kind === "stale") return "Stalemate. Nobody wins.";
    if (follow) return `${who} · take the gold step, or tap the landing square to stay`;
    if (promo) return `${who} · choose a piece`;
    if (aim) return `${who} · ${aimHint()}`;
    const living = livingSides();
    const votes = living.filter((side) => drawVotes[side]).length;
    const vote = votes ? ` · draw ${votes}/${living.length}` : "";
    if (inCheck(state, state.turn)) return `${who} · check${vote}`;
    return `${who} to move${vote}`;
  }

  function shotText() {
    if (!state) return "";
    return ["w", "b"].map((side) => {
      if (state.kits[side] !== "breach") return "";
      const cd = state.cannonCd[side];
      const label = sideLabel(side);
      return cd === 0 ? `${label} shot ready` : `${label} shot in ${cd}`;
    }).filter(Boolean).join(" · ");
  }

  function cardSide() {
    if (!state || phase !== "play" || !state.hands || !state.hands.w) return "wait";
    if (botTurn()) return "off";
    return state.turn;
  }

  function render() {
    if (phase === "wheel" || phase === "mode" || phase === "count") return;
    if (phase === "menu") {
      ui.innerHTML = `
        <section class="chess-panel">
          <button type="button" class="chess-back" data-act="close">Back</button>
          <p class="chess-kicker">Chess</p>
          <h2>A normal board</h2>
          <p>White sits on the left and moves first. Next you pick how many are playing, up to four. Three and four use a bigger board, each side a different color. Checkmate wins. With more than two, the last king left wins. Draw needs every side, and each bot has its own vote. Resign removes your king. If every side has only a king, the game draws.</p>
          <button type="button" class="chess-go" data-act="pvp">Local</button>
          <button type="button" class="chess-go chess-ghost" data-act="cpu">Versus computer</button>
        </section>`;
    dressRings();
    clearDeal();
    freshDeal = {};
    arriving = null;
    return;
  }
    const end = phase === "end";
    ui.innerHTML = `
      <div class="chess-hud">
        <button type="button" class="chess-back" data-act="menu">Back</button>
        <p class="chess-live" data-status></p>
        <button type="button" class="chess-back" data-act="rules">${rulesOpen ? "Hide" : "Rules"}</button>
      </div>
      ${rulesOpen ? `<section class="chess-rules">${rulesBody()}</section>` : ""}
      ${phase === "play" && state ? pactBar() : ""}
      ${promoMenu()}
      ${end ? `<div class="chess-spoils${seats > 2 ? " is-crowd" : ""}" style="--seats:${seatList().length}">${seatList().map((side) => spoilSide(side)).join("")}<div class="spoil-actions"><button type="button" class="chess-go" data-act="rematch">Rematch</button><button type="button" class="chess-go chess-ghost" data-act="menu">Menu</button></div></div>` : ""}
      ${cardBar()}`;
    const status = ui.querySelector("[data-status]");
    if (status) status.textContent = statusText();
    dressRings();
    queueDeal();
  }

  function promoMenu() {
    if (!promo || !promo.choices.length) return "";
    const lay = layout();
    const seen = new Set();
    const choices = [];
    promo.choices.forEach((move) => {
      if (seen.has(move.promo)) return;
      seen.add(move.promo);
      choices.push(move);
    });
    const dest = choices[0];
    const piece = state.board[dest.fromF] && state.board[dest.fromF][dest.fromR];
    const side = piece ? piece.side : state.turn;
    const growUp = ((lay.ranks || 8) - 1 - dest.toR) >= choices.length - 1;
    const buttons = choices.map((move, i) => {
      const rank = growUp ? dest.toR + i : dest.toR - i;
      const x = lay.ox + dest.toF * lay.cell;
      const y = cellY(rank, lay);
      const edge = i === 0 ? "is-base" : "";
      const tip = i === choices.length - 1 ? "is-tip" : "";
      return `<button type="button" class="promo-piece ${growUp ? "is-up" : "is-down"} ${edge} ${tip}" data-act="promo" data-type="${move.promo}" style="left:${x}px;top:${y}px;width:${lay.cell}px;height:${lay.cell}px" aria-label="${NAME[move.promo] || move.promo}"><img alt="" src="${pieceFace(side, move.promo)}"></button>`;
    }).join("");
    return `<div class="chess-promo"><button type="button" class="promo-shade" data-act="promo-cancel" aria-label="Cancel promotion"></button>${buttons}</div>`;
  }

  function rulesBody() {
    const lines = RULES.classic.map(([name, copy]) => `<li><strong>${name}.</strong> ${copy}</li>`).join("");
    return `<h3>The pieces</h3><ul>${lines}</ul><p>You cannot leave your own king in check. A pawn that reaches the far side becomes a queen, a rook, a bishop, or a knight. Only checkmate wins. With three or four players the board is bigger, each army has its own color, and the last king left wins. In those games a pawn's first move is one or two squares straight forward, the same as a normal pawn. After that it moves one square forward or to either side, and it cannot step back toward its own side. It still captures diagonally forward, like a normal pawn. Before those games start, the board pauses. Left click a color to switch it between a player and a bot, then press ready. Draw, above the board, goes through when every side has pressed it. Each bot has its own vote. A bot keeps playing toward check, so a draw is rare. It can offer one when few pieces are left and nobody has captured for 8 moves, and even then it often keeps playing. It can press first. Resign removes your own king. A bot can resign at any time, but almost never does. If every side has only a king, the game draws on its own.</p><p>After both sides have moved, three powers sit at the bottom. With three players they arrive after each side has moved once. With four players they arrive after two full rounds. Using one spends your turn, and the other two lock. Four moves later, three different powers from the powers in this game arrive. In a four player game that wait is eight moves. Right click a card to read it. Dash is legendary and much rarer than Sniper or Flood. Choose a pawn. It streaks up to three squares forward, up, or down, takes every piece in the way, and stops early if the next square is off the board or a hole.</p><p>Decoy leaves a fake piece for 15 moves. Taking it destroys the taker too, unless the taker is a king. Gamble spins a pawn into a random piece, and sometimes removes it. Firework straps a rocket to your pawn and sends it straight at the enemy. Dash is legendary and very rare. A pawn streaks three squares forward, takes every piece in the way, and stops early at the edge of the board or a hole. Puppet moves an enemy pawn. Feather lets a piece jump over any piece for five moves. Storm steps every pawn forward. Curse turns a piece, not a pawn, into a king or a pawn for four moves. Banish sends a piece home. Combo does not spend your turn. It marks a pawn or a knight for 4 of that side's moves. A pawn keeps capturing forward, up to three pieces. A knight steps forward, then captures in an L, and can do that again, up to three pieces. Misfile swaps two of your pieces, not the king. Flood hides a 2 by 3 patch that cannot cover a king, warns after 1 to 6 moves, gives both players one more move, then destroys everything there. Smoke covers a 2 by 2 patch for 5 moves. The player who placed it can see inside. The other player cannot.</p>`;
  }

  function syncHud() {
    const status = ui.querySelector("[data-status]");
    const bar = ui.querySelector(".power-bar");
    paintPact();
    if (!status || rulesOpen || promo || phase === "end" || !bar || bar.dataset.side !== cardSide()) {
      render();
      return;
    }
    status.textContent = statusText();
  }

  function beginMatch() {
    window.clearTimeout(think);
    state = startGame();
    selected = null;
    follow = null;
    promo = null;
    marks = [];
    trail = [];
    anim = null;
    rulesOpen = false;
    aim = null;
    ghost = null;
    busy = false;
    botUsed = false;
    phase = "play";
    taken = [];
    takeGen = 0;
    lastCapturePly = 0;
    busy = true;
    drawVotes = { w: false, b: false, r: false, u: false };
    clearDrawTimers();
    finale = null;
    endHow = null;
    freshDeal = {};
    arriving = null;
    clearDeal();
    resetBots();
    if (poolPick.length >= 6) state.pool = poolPick.slice();
    render();
    showFaceoff().then(() => {
      if (phase !== "play" || !state) return;
      busy = false;
      paintPact();
      if (botTurn()) think = window.setTimeout(cpuPlay, 400);
    });
  }

  function clearFaceoff() {
    faceGen += 1;
    rootEl.querySelectorAll(".chess-faceoff").forEach((node) => node.remove());
  }

  function showFaceoff() {
    clearFaceoff();
    const gen = faceGen;
    return new Promise((resolve) => {
      const layer = document.createElement("div");
      const crowd = seatList();
      const stay = crowd.length > 2;
      layer.className = stay ? "chess-faceoff is-pick" : "chess-faceoff";
      const blackRole = mode === "cpu" ? "Computer" : "Black";
      layer.innerHTML = stay
        ? `<div class="pick-card">
          <p class="chess-kicker">Paused</p>
          <h2>Who plays?</h2>
          <p>Left click a color to switch it between a player and a bot. Nothing moves until you press ready.</p>
          <div class="pick-seats" style="--seats:${crowd.length}">
            ${crowd.map((side) => `
            <button type="button" class="face face-${side}${bots[side] ? " is-bot" : ""}" data-side="${side}">
              <div class="face-bust"><img alt="" src="${pieceFace(side, "king")}"></div>
              <div class="face-copy"><p>${SIDE_NAME[side]}</p><em>${seatRole(side)}</em></div>
            </button>`).join("")}
          </div>
          <button type="button" class="chess-go" data-act="ready">Ready</button>
        </div>`
        : `
        <div class="face face-w">
          <div class="face-bust"><img alt="" src="${pieceFace("w", "king")}"></div>
          <div class="face-copy"><p>Player 1</p><em>White</em></div>
        </div>
        <div class="face face-b">
          <div class="face-bust"><img alt="" src="${pieceFace("b", "king")}"></div>
          <div class="face-copy"><p>Player 2</p><em>${blackRole}</em></div>
        </div>
        <b class="face-vs">VS</b>`;
      rootEl.appendChild(layer);
      sfx("chime");
      if (stay) {
        layer.addEventListener("pointerdown", (event) => {
          if (gen !== faceGen) return;
          const ready = event.target.closest("[data-act='ready']");
          if (ready) {
            event.preventDefault();
            event.stopPropagation();
            faceGen += 1;
            layer.classList.add("is-out");
            window.setTimeout(() => {
              layer.remove();
              resolve();
            }, reduceMotion ? 0 : 280);
            return;
          }
          const face = event.target.closest(".face");
          if (!face || !face.dataset.side) return;
          event.preventDefault();
          event.stopPropagation();
          toggleSeat(face.dataset.side);
        });
        return;
      }
      let settled = false;
      const finish = () => {
        rootEl.removeEventListener("pointerdown", skip);
        if (settled || gen !== faceGen) {
          resolve();
          return;
        }
        settled = true;
        faceGen += 1;
        layer.classList.add("is-out");
        window.setTimeout(() => {
          layer.remove();
          resolve();
        }, reduceMotion ? 0 : 460);
      };
      const skip = (event) => {
        if (event.button != null && event.button !== 0) return;
        if (event.target.closest("[data-act]")) return;
        finish();
      };
      rootEl.addEventListener("pointerdown", skip);
      window.setTimeout(finish, reduceMotion ? 40 : 1680);
    });
  }

  function snapshot(move) {
    const hide = new Set();
    const parts = [];
    const piece = state.board[move.fromF][move.fromR];
    if (move.kind === "shot") {
      const victim = state.board[move.toF][move.toR];
      parts.push({
        kind: "ball",
        keys: [
          { t: 0, f: move.fromF, r: move.fromR },
          { t: 240, f: move.toF, r: move.toR },
        ],
      });
      parts.push({ kind: "fade", f: move.toF, r: move.toR, piece: { ...victim } });
    } else {
      const squares = [{ f: move.fromF, r: move.fromR }, { f: move.toF, r: move.toR }];
      if (move.extra) squares.push({ f: move.extra.f, r: move.extra.r });
      if (move.chain) move.chain.forEach((step) => squares.push({ f: step.f, r: step.r }));
      const shown = { ...piece, type: move.promo || piece.type };
      const travel = keysAlong(shown, squares);
      const trap = decoyAt(state, move.toF, move.toR);
      const doomed = !!(trap && trap.side !== piece.side && piece.type !== "king");
      parts.push({ kind: "slide", keys: travel.keys, piece: shown, drop: doomed ? { f: move.toF, r: move.toR } : null });
      hide.add(piece.uid);
      if (move.castle) {
        const rook = state.board[move.rookFromF][move.rookFromR];
        const rookTravel = keysAlong(rook, [
          { f: move.rookFromF, r: move.rookFromR },
          { f: move.rookToF, r: move.rookToR },
        ]);
        parts.push({ kind: "slide", keys: rookTravel.keys, piece: { ...rook } });
        hide.add(rook.uid);
      }
      if (move.ep) {
        parts.push({ kind: "fade", f: move.vicF, r: move.vicR, piece: { ...state.board[move.vicF][move.vicR] } });
      } else if (state.board[move.toF][move.toR]) {
        parts.push({ kind: "fade", f: move.toF, r: move.toR, piece: { ...state.board[move.toF][move.toR] } });
      } else {
        const decoy = decoyAt(state, move.toF, move.toR);
        if (decoy && decoy.side !== piece.side) {
          parts.push({ kind: "fade", f: move.toF, r: move.toR, piece: { side: decoy.side, type: decoy.type, uid: decoy.uid } });
        }
      }
      if (move.extra && state.board[move.extra.f][move.extra.r]) {
        parts.push({ kind: "fade", f: move.extra.f, r: move.extra.r, piece: { ...state.board[move.extra.f][move.extra.r] } });
      }
      if (move.echo) {
        const twin = state.board[move.echo.f][move.echo.r];
        const twinTravel = keysAlong(twin, [
          { f: move.echo.f, r: move.echo.r },
          { f: move.echo.toF, r: move.echo.toR },
        ]);
        parts.push({ kind: "slide", keys: twinTravel.keys, piece: { ...twin } });
        hide.add(twin.uid);
      }
      if (move.chain && move.chain.length) {
        const stamp = (f, r) => {
          const key = travel.keys.find((item) => item.t > 0 && item.f === f && item.r === r);
          return key ? key.t : null;
        };
        const first = stamp(move.toF, move.toR);
        if (first != null) {
          parts.forEach((part) => {
            if (part.kind === "fade" && part.f === move.toF && part.r === move.toR && part.when == null) part.when = first;
          });
        }
        move.chain.forEach((step) => {
          if (!step.victim) return;
          parts.push({ kind: "fade", f: step.f, r: step.r, piece: step.victim, when: stamp(step.f, step.r) });
        });
      }
    }
    const arrive = reduceMotion ? 1 : Math.max(240, ...parts.map((part) => {
      if (!part.keys || !part.keys.length) return 0;
      return part.keys[part.keys.length - 1].t;
    }));
    parts.forEach((part) => {
      if (part.drop) {
        part.drop.t = arrive;
        part.drop.fx = TAKE_FX[Math.floor(Math.random() * TAKE_FX.length)];
        part.drop.life = reduceMotion ? 1 : takeLife(part.drop.fx);
      }
      if (part.kind !== "fade" || !part.piece) return;
      if (!part.fx) part.fx = TAKE_FX[Math.floor(Math.random() * TAKE_FX.length)];
      part.hit = part.when != null ? part.when : arrive;
      part.life = reduceMotion ? 1 : takeLife(part.fx);
    });
    const dur = reduceMotion ? 1 : Math.max(arrive, ...parts.map((part) => {
      if (part.life) return (part.hit || 0) + part.life;
      if (part.drop) return part.drop.t + (part.drop.life || 460);
      return 0;
    }));
    return { t: 0, start: 0, dur, parts, hide };
  }

  function trailFrom(move) {
    const squares = [{ f: move.fromF, r: move.fromR }, { f: move.toF, r: move.toR }];
    if (move.extra) squares.push({ f: move.extra.f, r: move.extra.r });
    if (move.echo) squares.push({ f: move.echo.f, r: move.echo.r }, { f: move.echo.toF, r: move.echo.toR });
    if (move.castle) squares.push({ f: move.rookFromF, r: move.rookFromR }, { f: move.rookToF, r: move.rookToR });
    if (move.chain) move.chain.forEach((step) => squares.push({ f: step.f, r: step.r }));
    return squares;
  }

  function settleSquare(boardState, f, r, live) {
    const piece = boardState.board[f] && boardState.board[f][r];
    if (!piece) return;
    if (piece.type === "pawn" && holeAt(boardState, f, r)) {
      if (boardState === state) {
        const hole = (state.holes || []).find((item) => state.ply < item.until && f >= item.f && f < item.f + 2 && r >= item.r && r < item.r + 2);
        if (hole && hole.side && hole.side !== piece.side) noteTake(hole.side, piece.type, "Hole");
      }
      boardState.board[f][r] = null;
      return;
    }
    const field = fieldAt(boardState, f, r);
    if (!field) return;
    const key = `${f},${r}`;
    if (field.mines.has(key)) {
      if (boardState === state && field.side && field.side !== piece.side) noteTake(field.side, piece.type, "Mine");
      boardState.board[f][r] = null;
      field.open.add(key);
      if (live !== false) {
        bursts.push({ f, r, t: performance.now(), kind: "mine", life: 760 });
        sfx("mine");
        kick(260);
      }
    } else {
      openMine(field, f, r);
    }
  }

  function firstPowersAt() {
    if (seats === 4) return 8;
    if (seats === 3) return 3;
    return 2;
  }

  function nextPowersIn() {
    return seats === 4 ? 8 : 4;
  }

  function refreshHands() {
    if (!state.pool || state.pool.length < 6) return;
    seatList().forEach((side) => {
      const seal = state.seal[side];
      if (seal && state.ply >= seal.until) {
        const rest = state.pool.filter((id) => !seal.prev.includes(id));
        state.hands[side] = rest.length >= 3 ? pickWeighted(rest, 3) : pickWeighted(state.pool, 3);
        state.seal[side] = null;
        freshDeal[side] = state.hands[side].join("|");
      }
    });
    if (state.ply >= firstPowersAt() && !state.hands.w) {
      seatList().forEach((side) => {
        state.hands[side] = pickWeighted(state.pool, 3);
        freshDeal[side] = state.hands[side].join("|");
      });
    }
  }

  function clearDeal() {
    dealClocks.forEach((id) => window.clearTimeout(id));
    dealClocks = [];
    window.clearTimeout(dealTimer);
    dealTimer = 0;
    const layer = document.querySelector(".deal-flight");
    if (layer) layer.remove();
  }

  function dealLater(ms, fn) {
    const id = window.setTimeout(() => {
      dealClocks = dealClocks.filter((item) => item !== id);
      fn();
    }, ms);
    dealClocks.push(id);
  }

  function dealRarity(id) {
    const weight = POWER[id] ? POWER[id].weight : 5;
    if (weight <= 0.25) return "legend";
    if (weight <= 1) return "rare";
    return "";
  }

  function queueDeal() {
    if (!arriving || phase !== "play") return;
    const key = `${arriving.side}:${arriving.key}`;
    if (reduceMotion) {
      delete freshDeal[arriving.side];
      arriving = null;
      return;
    }
    const live = document.querySelector(".deal-flight");
    if (live && live.dataset.key === key) return;
    clearDeal();
    const cards = [...ui.querySelectorAll(".power-card.is-inbound")];
    if (!cards.length || !cards[0].getBoundingClientRect().width) return;
    const spots = cards.map((card) => ({
      rect: card.getBoundingClientRect(),
      html: card.innerHTML,
      className: card.className.replace(" is-inbound", ""),
      id: card.dataset.id,
      rarity: dealRarity(card.dataset.id),
    }));
    const layer = document.createElement("div");
    layer.className = "deal-flight";
    layer.dataset.key = key;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const fanGap = Math.min(164, Math.max(112, (window.innerWidth - 164) / 2));
    const duration = 2360;
    const stack = [
      { x: -11, y: 5, tilt: -8, z: 1 },
      { x: 0, y: 0, tilt: 1.5, z: 2 },
      { x: 9, y: -4, tilt: 7, z: 3 },
    ];
    const ghosts = spots.map((spot, i) => {
      const card = document.createElement("div");
      const pile = stack[i] || stack[1];
      card.className = `deal-card${spot.rarity ? ` is-${spot.rarity}` : ""}`;
      card.style.zIndex = String(pile.z);
      card.style.width = `${spot.rect.width}px`;
      card.style.height = `${spot.rect.height}px`;
      card.innerHTML = `<div class="deal-flip"><div class="deal-face deal-front ${spot.className}">${spot.html}<span class="deal-flash"></span></div><div class="deal-face deal-back"><span class="deal-crest">U.G.</span></div></div><span class="deal-streak"></span><span class="deal-burst"><b></b><em></em>${"<i></i>".repeat(12)}</span><span class="deal-lock"></span>`;
      card.style.transform = `translate(-50%, -50%) translateY(-78vh) translate(${pile.x}px, ${pile.y}px) rotate(${pile.tilt}deg) scale(0.94)`;
      card.querySelector(".deal-flip").style.transform = "rotateY(180deg)";
      layer.appendChild(card);
      return card;
    });
    document.body.appendChild(layer);
    const clips = [];
    ghosts.forEach((ghost, i) => {
      const spot = spots[i];
      const pile = stack[i] || stack[1];
      const fan = (i - (ghosts.length - 1) / 2) * fanGap;
      const dx = (spot.rect.left + spot.rect.width / 2) - cx;
      const dy = (spot.rect.top + spot.rect.height / 2) - cy;
      const pose = (shift, scale) => `translate(-50%, -50%) ${shift} translate(${pile.x}px, ${pile.y}px) rotate(${pile.tilt}deg) scale(${scale})`;
      ghost.style.transform = pose("translateY(-78vh)", "0.94");
      const flip = ghost.querySelector(".deal-flip");
      flip.style.transform = "rotateY(180deg)";
      clips.push(ghost.animate([
        { transform: pose("translateY(-78vh)", "0.94"), offset: 0, easing: "cubic-bezier(0.42, 0, 0.78, 0.35)" },
        { transform: pose("translateY(18px)", "1.04"), offset: 0.30, easing: "cubic-bezier(0.2, 0.85, 0.28, 1)" },
        { transform: pose("", "1"), offset: 0.40, easing: "cubic-bezier(0.16, 0.78, 0.2, 1)" },
        { transform: `translate(-50%, -50%) translate(${fan}px, 0px) rotate(0deg) scale(1.14)`, offset: 0.68, easing: "linear" },
        { transform: `translate(-50%, -50%) translate(${fan}px, 0px) rotate(0deg) scale(1.14)`, offset: 0.76, easing: "cubic-bezier(0.62, 0.02, 0.18, 1)" },
        { transform: `translate(-50%, -50%) translate(${dx}px, ${dy + 8}px) scale(0.94)`, offset: 0.93, easing: "cubic-bezier(0.16, 0.9, 0.28, 1)" },
        { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(1)`, offset: 1 },
      ], { duration, fill: "both", easing: "linear" }));
      clips.push(flip.animate([
        { transform: "rotateY(180deg)", offset: 0 },
        { transform: "rotateY(180deg)", offset: 0.40, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
        { transform: "rotateY(-14deg)", offset: 0.60 },
        { transform: "rotateY(0deg)", offset: 0.70 },
        { transform: "rotateY(0deg)", offset: 1 },
      ], { duration, fill: "both", easing: "linear" }));
      const streak = ghost.querySelector(".deal-streak");
      clips.push(streak.animate([
        { opacity: 0, transform: "scaleY(0.35)" },
        { opacity: 0.9, transform: "scaleY(1.05)", offset: 0.42 },
        { opacity: 0, transform: "scaleY(1.35)" },
      ], { duration: 460, delay: duration * 0.76, fill: "both", easing: "ease-out" }));
      const lock = ghost.querySelector(".deal-lock");
      clips.push(lock.animate([
        { opacity: 0, transform: "scale(1.4)" },
        { opacity: 1, transform: "scale(0.96)", offset: 0.38 },
        { opacity: 0, transform: "scale(1.18)" },
      ], { duration: 420, delay: duration * 0.90, fill: "both", easing: "cubic-bezier(0.16, 0.84, 0.24, 1)" }));
      if (!spot.rarity) return;
      const burstAt = duration * 0.56;
      const reach = spot.rarity === "legend" ? 132 : 92;
      dealLater(burstAt, () => {
        if (!ghost.isConnected) return;
        const core = ghost.querySelector(".deal-burst b");
        const boom = spot.rarity === "legend" ? 560 : 440;
        core.animate([
          { opacity: 0.2, transform: "scale(0.15)" },
          { opacity: 1, transform: "scale(1.7)", offset: 0.2 },
          { opacity: 0, transform: spot.rarity === "legend" ? "scale(4.2)" : "scale(3.1)" },
        ], { duration: boom, fill: "both", easing: "cubic-bezier(0.1, 0.7, 0.2, 1)" });
        ghost.querySelector(".deal-burst em").animate([
          { opacity: 0.95, transform: "scale(0.2)" },
          { opacity: 0, transform: spot.rarity === "legend" ? "scale(3.4)" : "scale(2.5)" },
        ], { duration: boom, fill: "both", easing: "cubic-bezier(0.12, 0.6, 0.2, 1)" });
        ghost.querySelectorAll(".deal-burst i").forEach((shard, n) => {
          const count = spot.rarity === "legend" ? 12 : 8;
          if (n >= count) return;
          const ang = (Math.PI * 2 * n) / count + (n % 2 ? 0.18 : 0);
          const dist = reach + (n % 3) * 18;
          shard.animate([
            { opacity: 1, transform: "translate(0px, 0px) scale(1) rotate(0deg)" },
            { opacity: 0, transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px) scale(0.25) rotate(${220 + n * 28}deg)` },
          ], { duration: spot.rarity === "legend" ? 560 : 460, fill: "both", easing: "cubic-bezier(0.12, 0.72, 0.18, 1)" });
        });
        const flash = ghost.querySelector(".deal-flash");
        flash.animate([
          { opacity: 0 },
          { opacity: spot.rarity === "legend" ? 0.95 : 0.72, offset: 0.18 },
          { opacity: 0 },
        ], { duration: 380, fill: "both" });
      });
    });
    sfx("whoosh");
    dealLater(700, () => { if (layer.isConnected) sfx("pop"); });
    dealLater(1040, () => { if (layer.isConnected) sfx("blip"); });
    dealLater(duration * 0.56, () => {
      if (!layer.isConnected) return;
      if (spots.some((spot) => spot.rarity === "rare")) sfx("boom");
      if (spots.some((spot) => spot.rarity === "legend")) sfx("sparkle");
    });
    dealLater(duration * 0.76, () => { if (layer.isConnected) sfx("slide"); });
    dealLater(duration * 0.92, () => { if (layer.isConnected) sfx("bolt"); });
    dealTimer = window.setTimeout(() => {
      clips.forEach((clip) => clip.cancel());
      if (layer.isConnected) layer.remove();
      if (!arriving || `${arriving.side}:${arriving.key}` !== key) return;
      delete freshDeal[arriving.side];
      arriving = null;
      render();
    }, duration + 50);
  }

  function minedSquare(boardState, f, r) {
    const field = fieldAt(boardState, f, r);
    return !!(field && field.mines.has(`${f},${r}`));
  }

  function knightComboSteps(next, f, r, knight) {
    const side = knight.side;
    const [df, dr] = stepOf(side);
    const steps = [];
    let takes = 1;
    while (takes < 3) {
      const nf = f + df;
      const nr = r + dr;
      if (!onBoard(nf, nr) || holeAt(next, nf, nr) || bodyAt(next, nf, nr)) break;
      const trial = cloneState(next);
      const walker = trial.board[f][r];
      trial.board[f][r] = null;
      trial.board[nf][nr] = walker;
      walker.moved = true;
      if (inCheck(trial, side)) break;
      next.board[f][r] = null;
      next.board[nf][nr] = knight;
      knight.moved = true;
      f = nf;
      r = nr;
      steps.push({ f, r, victim: null });
      if (minedSquare(next, f, r)) break;
      let pick = null;
      for (let i = 0; i < KNIGHT.length; i += 1) {
        const tf = f + KNIGHT[i][0];
        const tr = r + KNIGHT[i][1];
        if (!onBoard(tf, tr) || holeAt(next, tf, tr)) continue;
        const occ = next.board[tf][tr];
        const decoy = decoyAt(next, tf, tr);
        if (occ && occ.side !== side) {
          const value = VALUE[occ.type] || 1;
          if (!pick || value > pick.value) pick = { f: tf, r: tr, value, victim: { ...occ }, decoy: false };
        } else if (!occ && decoy && decoy.side !== side) {
          const value = VALUE[decoy.type] || 1;
          if (!pick || value > pick.value) pick = { f: tf, r: tr, value, victim: { side: decoy.side, type: decoy.type, uid: decoy.uid }, decoy: true };
        }
      }
      if (!pick) break;
      const strike = cloneState(next);
      const striker = strike.board[f][r];
      strike.board[f][r] = null;
      if (pick.decoy) strike.decoys = strike.decoys.filter((item) => item.uid !== pick.victim.uid);
      else {
        strike.board[pick.f][pick.r] = striker;
        striker.moved = true;
      }
      if (inCheck(strike, side)) break;
      next.board[f][r] = null;
      takes += 1;
      if (pick.decoy) {
        next.decoys = next.decoys.filter((item) => item.uid !== pick.victim.uid);
        steps.push({ f: pick.f, r: pick.r, victim: pick.victim, decoy: true });
        break;
      }
      next.board[pick.f][pick.r] = knight;
      knight.moved = true;
      f = pick.f;
      r = pick.r;
      steps.push({ f, r, victim: pick.victim });
      if (minedSquare(next, f, r)) break;
    }
    return steps.length ? steps : null;
  }

  function planCombo(boardState, move) {
    const piece = boardState.board[move.fromF] && boardState.board[move.fromF][move.fromR];
    if (!piece || !piece.combo || move.kind === "shot" || move.kind === "castle") return null;
    const acting = actingType(piece, boardState);
    const comboPawn = piece.type === "pawn" && acting === "pawn";
    const comboKnight = piece.type === "knight" && acting === "knight";
    if (!comboPawn && !comboKnight) return null;
    const dest = boardState.board[move.toF][move.toR];
    const trap = decoyAt(boardState, move.toF, move.toR);
    const capturing = !!(move.ep || (dest && dest.side !== piece.side) || (trap && trap.side !== piece.side));
    if (!capturing) return null;
    const next = cloneState(boardState);
    applyCore(next, move);
    settleSquare(next, move.toF, move.toR, false);
    let f = move.toF;
    let r = move.toR;
    let pawn = next.board[f][r];
    if (!pawn) return null;
    if (comboKnight) return knightComboSteps(next, f, r, pawn);
    if (pawn.type !== "pawn") return null;
    const side = piece.side;
    const [df, dr] = pawnFace(pawn);
    const steps = [];
    let takes = 1;
    while (takes < 3) {
      const nf = f + df;
      const nr = r + dr;
      if (!onBoard(nf, nr) || holeAt(next, nf, nr) || bodyAt(next, nf, nr)) break;
      const trial = cloneState(next);
      const walker = trial.board[f][r];
      trial.board[f][r] = null;
      const promotes = isPromo(pawn, nf, nr);
      if (promotes) {
        const born = makePiece(side, "queen");
        born.homeF = walker.homeF;
        born.homeR = walker.homeR;
        born.moved = true;
        trial.board[nf][nr] = born;
      } else {
        trial.board[nf][nr] = walker;
        walker.moved = true;
      }
      if (inCheck(trial, side)) break;
      next.board[f][r] = null;
      if (promotes) {
        const born = makePiece(side, "queen");
        born.homeF = pawn.homeF;
        born.homeR = pawn.homeR;
        born.moved = true;
        next.board[nf][nr] = born;
        steps.push({ f: nf, r: nr, victim: null, promo: true });
        break;
      }
      next.board[nf][nr] = pawn;
      pawn.moved = true;
      f = nf;
      r = nr;
      const steppedMine = minedSquare(next, f, r);
      steps.push({ f, r, victim: null });
      if (steppedMine) break;
      let pick = null;
      const caps = df !== 0 ? [[df, -1], [df, 1]] : [[-1, dr], [1, dr]];
      for (let c = 0; c < caps.length; c += 1) {
        const tf = f + caps[c][0];
        const tr = r + caps[c][1];
        if (!onBoard(tf, tr) || holeAt(next, tf, tr)) continue;
        const occ = next.board[tf][tr];
        const decoy = decoyAt(next, tf, tr);
        if (occ && occ.side !== side) {
          const value = VALUE[occ.type] || 1;
          if (!pick || value > pick.value) pick = { f: tf, r: tr, value, victim: { ...occ }, decoy: false };
        } else if (!occ && decoy && decoy.side !== side) {
          const value = VALUE[decoy.type] || 1;
          if (!pick || value > pick.value) pick = { f: tf, r: tr, value, victim: { side: decoy.side, type: decoy.type, uid: decoy.uid }, decoy: true };
        }
      }
      if (!pick) break;
      const strike = cloneState(next);
      const striker = strike.board[f][r];
      strike.board[f][r] = null;
      const crowning = isPromo(pawn, pick.f, pick.r);
      if (pick.decoy) strike.decoys = strike.decoys.filter((item) => item.uid !== pick.victim.uid);
      else if (crowning) {
        const born = makePiece(side, "queen");
        born.homeF = striker.homeF;
        born.homeR = striker.homeR;
        born.moved = true;
        strike.board[pick.f][pick.r] = born;
      } else {
        strike.board[pick.f][pick.r] = striker;
        striker.moved = true;
      }
      if (inCheck(strike, side)) break;
      next.board[f][r] = null;
      takes += 1;
      if (pick.decoy) {
        next.decoys = next.decoys.filter((item) => item.uid !== pick.victim.uid);
        steps.push({ f: pick.f, r: pick.r, victim: pick.victim, decoy: true });
        break;
      }
      if (crowning) {
        const born = makePiece(side, "queen");
        born.homeF = pawn.homeF;
        born.homeR = pawn.homeR;
        born.moved = true;
        next.board[pick.f][pick.r] = born;
        steps.push({ f: pick.f, r: pick.r, victim: pick.victim, promo: true });
        break;
      }
      next.board[pick.f][pick.r] = pawn;
      pawn.moved = true;
      f = pick.f;
      r = pick.r;
      steps.push({ f, r, victim: pick.victim });
      if (minedSquare(next, f, r)) break;
    }
    return steps.length ? steps : null;
  }

  function applyChain(boardState, move, live) {
    if (!move.chain || !move.chain.length) return;
    let f = move.extra ? move.extra.f : move.toF;
    let r = move.extra ? move.extra.r : move.toR;
    let pawn = boardState.board[f] && boardState.board[f][r];
    for (let i = 0; i < move.chain.length; i += 1) {
      const step = move.chain[i];
      if (!pawn) return;
      lockPawn(pawn, f, r, step.f, step.r);
      boardState.board[f][r] = null;
      if (step.decoy) {
        boardState.decoys = (boardState.decoys || []).filter((item) => item.uid !== step.victim.uid);
        return;
      }
      if (step.promo) {
        const born = makePiece(pawn.side, "queen");
        born.homeF = pawn.homeF;
        born.homeR = pawn.homeR;
        born.moved = true;
        boardState.board[step.f][step.r] = born;
        settleSquare(boardState, step.f, step.r, live);
        return;
      }
      boardState.board[step.f][step.r] = pawn;
      pawn.moved = true;
      settleSquare(boardState, step.f, step.r, live);
      f = step.f;
      r = step.r;
      pawn = boardState.board[f][r];
    }
  }

  function playMove(move) {
    if (busy) return;
    remember();
    const chain = planCombo(state, move);
    if (chain && chain.length) move.chain = chain;
    noteMoveTakes(move);
    const picture = snapshot(move);
    const kind = move.kind;
    const side = applyCore(state, move);
    const landF = move.extra ? move.extra.f : move.toF;
    const landR = move.extra ? move.extra.r : move.toR;
    settleSquare(state, landF, landR);
    if (move.castle) settleSquare(state, move.rookToF, move.rookToR);
    if (state.board[landF] && state.board[landF][landR]) applyChain(state, move, true);
    finishTurn(state, side);
    state.ply += 1;
    spendCombo(side);
    expireDecoys(state, true);
    tickFloods(true);
    refreshHands();
    const tail = move.chain && move.chain.length ? move.chain[move.chain.length - 1] : { f: move.toF, r: move.toR };
    const placed = state.board[tail.f] && state.board[tail.f][tail.r];
    if (placed && (move.promo || (move.chain && move.chain.some((step) => step.promo)))) picture.hide.add(placed.uid);
    trail = trailFrom(move);
    selected = null;
    follow = null;
    promo = null;
    marks = [];
    tone(kind === "shot" ? 180 : (kind === "ep" || picture.parts.some((part) => part.kind === "fade") ? 240 : 520), 0.12);
    anim = picture;
    if (reduceMotion) {
      anim = null;
      afterAnim();
    }
  }

  function afterAnim() {
    settleBoard((end) => {
      if (!state || phase === "menu") return;
      if (end.kind === "stale") {
        state.result = end;
        beginFinale("draw");
        return;
      }
      if (end.kind === "mate") {
        state.result = end;
        if (endHow === "resign") state.result.how = "resign";
        endHow = null;
        phase = "end";
        tone(660, 0.2);
        render();
        return;
      }
      endHow = null;
      syncHud();
      if (botTurn() && phase === "play") think = window.setTimeout(cpuPlay, 320);
    });
  }

  function livingSides() {
    if (!state) return [];
    return seatList().filter((side) => findKing(state, side));
  }

  function onlyKing(side) {
    let n = 0;
    let king = false;
    eachPiece(state, (piece) => {
      if (piece.side !== side) return;
      n += 1;
      if (piece.type === "king") king = true;
    });
    return king && n === 1;
  }

  function allKingsLeft() {
    const living = livingSides();
    return living.length >= 2 && living.every((side) => onlyKing(side));
  }

  function drawNeeded() {
    return livingSides();
  }

  function drawReady() {
    const need = drawNeeded();
    return need.length > 0 && need.every((side) => drawVotes[side]);
  }

  function clearDrawTimers() {
    drawTimers.forEach((id) => window.clearTimeout(id));
    drawTimers = [];
  }

  function canPact() {
    return phase === "play" && state && !busy && !anim && !promo && !aim && !botTurn() && !!findKing(state, state.turn);
  }

  function pactBar() {
    const living = livingSides();
    const votes = living.filter((side) => drawVotes[side]);
    const mine = !!(state && drawVotes[state.turn]);
    const off = canPact() ? "" : "disabled";
    const who = votes.map((side) => sideLabel(side)).join(", ");
    return `<div class="chess-pact">
      <button type="button" class="pact-btn${mine ? " is-on" : ""}" data-act="draw" ${off} title="${who ? `Voted: ${who}` : "Every player presses this to draw"}">Draw ${votes.length}/${living.length}</button>
      <button type="button" class="pact-btn pact-resign" data-act="resign" ${off}>Resign</button>
    </div>`;
  }

  function paintPact() {
    const box = ui.querySelector(".chess-pact");
    if (!box || !state || phase !== "play") return;
    box.style.top = "";
    const living = livingSides();
    const votes = living.filter((side) => drawVotes[side]);
    const drawBtn = box.querySelector("[data-act='draw']");
    const resignBtn = box.querySelector("[data-act='resign']");
    const off = !canPact();
    if (drawBtn) {
      drawBtn.textContent = `Draw ${votes.length}/${living.length}`;
      drawBtn.classList.toggle("is-on", !!drawVotes[state.turn]);
      drawBtn.disabled = off;
      const who = votes.map((side) => sideLabel(side)).join(", ");
      drawBtn.title = who ? `Voted: ${who}` : "Every player presses this to draw";
    }
    if (resignBtn) resignBtn.disabled = off;
  }

  function showEnd() {
    if (!state) return;
    busy = false;
    phase = "end";
    tone(140, 0.2);
    render();
  }

  function beginFinale(kind, side, done) {
    if (!state || phase === "menu") return;
    window.clearTimeout(think);
    busy = true;
    if (reduceMotion) {
      if (done) done();
      else showEnd();
      return;
    }
    finale = {
      kind,
      side: side || null,
      t0: performance.now(),
      life: kind === "resign" ? 1500 : 1880,
      done: done || null,
      finished: false,
      hit: false,
      bits: Array.from({ length: 20 }, (_, i) => ({
        a: (Math.PI * 2 * i) / 20 + Math.random() * 0.2,
        d: 0.45 + Math.random() * 0.9,
        s: 0.6 + Math.random() * 0.7,
      })),
    };
    sfx(kind === "resign" ? "crack" : "chime");
    if (kind === "draw") sfx("sparkle");
  }

  function pumpFinale(now) {
    if (!finale || finale.finished) return;
    if (phase === "menu") {
      finale = null;
      return;
    }
    const u = (now - finale.t0) / finale.life;
    if (finale.kind === "resign" && u > 0.46 && !finale.hit) {
      finale.hit = true;
      tone(78, 0.28);
    }
    if (u < 1) return;
    finale.finished = true;
    const done = finale.done;
    finale = null;
    if (done) done();
    else showEnd();
  }

  function drawFinale(lay) {
    if (!finale) return;
    const now = performance.now();
    const u = Math.min(1, (now - finale.t0) / finale.life);
    const cx = lay.ox + lay.size / 2;
    const cy = lay.oy + lay.size / 2;
    ctx.save();
    ctx.fillStyle = `rgba(3, 8, 12, ${0.38 * Math.min(1, u * 2.4)})`;
    ctx.fillRect(lay.ox - 16, lay.oy - 16, lay.size + 32, lay.size + 32);
    if (finale.kind === "resign") drawResignFinale(lay, u, now, cx, cy);
    else drawStaleFinale(lay, u, now, cx, cy);
    ctx.restore();
  }

  function drawStaleFinale(lay, u, now, cx, cy) {
    const grow = 1 - Math.pow(1 - Math.min(1, u / 0.62), 3);
    ctx.strokeStyle = `rgba(242, 213, 107, ${0.9 * (1 - u * 0.55)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, lay.cell * (0.35 + grow * 3.1), 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.65 * (1 - u * 0.4)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, lay.cell * (0.15 + grow * 2.1), 0, Math.PI * 2);
    ctx.stroke();
    finale.bits.forEach((bit, i) => {
      const dist = lay.cell * (0.25 + u * bit.d * 2.5);
      const x = cx + Math.cos(bit.a + now * 0.0004) * dist;
      const y = cy + Math.sin(bit.a) * dist * 0.7 - u * u * lay.cell * 0.9;
      ctx.globalAlpha = Math.max(0, 1 - u * 0.85);
      ctx.fillStyle = i % 2 ? "#fff8df" : "#f2d56b";
      ctx.beginPath();
      ctx.arc(x, y, 2.2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = Math.min(1, u / 0.22);
    const title = Math.min(40, lay.cell * 0.62);
    ctx.font = `700 ${title}px Orbitron, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const width = Math.min(lay.size - 24, ctx.measureText("STALEMATE").width + 56);
    ctx.translate(cx, cy);
    const pop = 0.86 + 0.14 * (1 - Math.pow(1 - Math.min(1, u / 0.3), 3));
    ctx.scale(pop, pop);
    ctx.fillStyle = "rgba(8, 12, 16, 0.82)";
    ctx.fillRect(-width / 2, -title * 0.85, width, title * 1.85);
    ctx.strokeStyle = "#f2d56b";
    ctx.lineWidth = 2;
    ctx.strokeRect(-width / 2, -title * 0.85, width, title * 1.85);
    ctx.fillStyle = "#f2d56b";
    ctx.fillText("STALEMATE", 0, -title * 0.12);
    ctx.font = `600 ${Math.max(12, title * 0.34)}px Orbitron, sans-serif`;
    ctx.fillStyle = "#f7f1e4";
    ctx.fillText("NOBODY WINS", 0, title * 0.48);
  }

  function drawResignFinale(lay, u, now, cx, cy) {
    const ink = SIDE_INK[finale.side] || "#ff3355";
    const name = (SIDE_NAME[finale.side] || "White").toUpperCase();
    const drop = 1 - Math.pow(1 - Math.min(1, u / 0.42), 3);
    const poleX = cx - lay.cell * 0.15;
    const poleTop = lay.oy - lay.cell * 0.2 + drop * lay.cell * 0.85;
    const wave = Math.sin(now / 150) * 8;
    ctx.fillStyle = "#efe8dc";
    ctx.fillRect(poleX - 3, poleTop, 6, lay.cell * 2.15);
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(poleX + 3, poleTop + 12);
    ctx.quadraticCurveTo(poleX + lay.cell * 0.85, poleTop + wave, poleX + lay.cell * 1.55, poleTop + 16);
    ctx.lineTo(poleX + lay.cell * 1.35, poleTop + lay.cell * 0.78);
    ctx.quadraticCurveTo(poleX + lay.cell * 0.7, poleTop + lay.cell * 0.58 + wave, poleX + 3, poleTop + lay.cell * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 2;
    ctx.stroke();
    if (u > 0.4) {
      const ring = (u - 0.4) / 0.6;
      ctx.globalAlpha = 1 - ring;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(poleX, poleTop + lay.cell * 2.15, lay.cell * (0.2 + ring * 1.4), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    finale.bits.forEach((bit, i) => {
      const fall = Math.min(1, u * bit.s);
      const x = cx + Math.cos(bit.a) * lay.cell * (0.4 + bit.d);
      const y = lay.oy + fall * (lay.size * 0.75) + Math.sin(bit.a) * 10;
      ctx.globalAlpha = Math.max(0, 1 - fall);
      ctx.fillStyle = i % 2 ? ink : "#fff";
      ctx.fillRect(x, y, 3 + (i % 3), 7);
    });
    ctx.globalAlpha = Math.min(1, u / 0.25);
    const title = Math.min(34, lay.cell * 0.52);
    ctx.font = `700 ${title}px Orbitron, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = ink;
    ctx.fillText(name, cx, cy + lay.cell * 0.35);
    ctx.fillStyle = "#f7f1e4";
    ctx.fillText("RESIGNS", cx, cy + lay.cell * 0.35 + title * 0.95);
  }

  function endDraw() {
    if (!state || phase !== "play" || finale) return;
    window.clearTimeout(think);
    clearDrawTimers();
    aim = null;
    selected = null;
    follow = null;
    marks = [];
    state.result = { kind: "stale" };
    beginFinale("draw");
  }

  function armySize(side) {
    let n = 0;
    eachPiece(state, (piece) => {
      if (piece.side === side) n += 1;
    });
    return n;
  }

  function boardPieces() {
    let n = 0;
    eachPiece(state, (piece) => { n += 1; });
    return n;
  }

  function botCanCheck() {
    if (!state) return false;
    const moves = legalMoves(state);
    for (let i = 0; i < moves.length; i += 1) {
      const move = moves[i];
      const chain = planCombo(state, move) || [];
      const planned = chain.length ? { ...move, chain } : move;
      const next = cloneState(state);
      const side = applyCore(next, planned);
      if (chain.length) applyChain(next, planned, false);
      finishTurn(next, side);
      if (findKing(next, next.turn) && inCheck(next, next.turn)) return true;
    }
    return false;
  }

  function botDrawChance() {
    if (!state || state.ply - lastCapturePly < 8) return 0;
    const total = boardPieces();
    if (total > 10) return 0;
    if (total <= 4) return 0.22;
    if (total <= 7) return 0.14;
    return 0.08;
  }

  function botResignChance(side) {
    const n = armySize(side);
    if (n <= 1) return 0.025;
    if (n <= 3) return 0.008;
    return 0.002;
  }

  function castDraw(side) {
    if (!state || phase !== "play" || !bots[side] || drawVotes[side]) return;
    if (!findKing(state, side)) return;
    drawVotes[side] = true;
    sfx("blip");
    if (drawReady() || allKingsLeft()) {
      endDraw();
      return;
    }
    paintPact();
    const status = ui.querySelector("[data-status]");
    if (status && phase === "play") status.textContent = statusText();
  }

  function nudgeDrawBots() {
    if (!state || phase !== "play") return;
    livingSides().filter((side) => bots[side] && !drawVotes[side]).forEach((side, i) => {
      const id = window.setTimeout(() => {
        if (!state || phase !== "play" || drawVotes[side] || !findKing(state, side)) return;
        if (Math.random() < botDrawChance()) castDraw(side);
      }, 480 + i * 520);
      drawTimers.push(id);
    });
  }

  function pressDraw() {
    if (!canPact()) return;
    const side = state.turn;
    drawVotes[side] = !drawVotes[side];
    sfx("blip");
    if (drawVotes[side] && (drawReady() || allKingsLeft())) {
      endDraw();
      return;
    }
    paintPact();
    const status = ui.querySelector("[data-status]");
    if (status) status.textContent = statusText();
    if (drawVotes[side]) nudgeDrawBots();
  }

  function resignSide(side) {
    if (!state || phase !== "play" || busy || anim || !findKing(state, side)) return;
    busy = true;
    window.clearTimeout(think);
    clearDrawTimers();
    selected = null;
    follow = null;
    promo = null;
    marks = [];
    aim = null;
    ghost = null;
    drawVotes[side] = false;
    explodeSide(side, wipeGen, () => {
      if (!state || phase !== "play") return;
      finishTurn(state, side);
      beginFinale("resign", side, () => {
        endHow = "resign";
        afterAnim();
      });
    });
  }

  function cpuPlay() {
    if (phase !== "play" || !state || !botTurn() || anim || busy) return;
    if (allKingsLeft()) {
      endDraw();
      return;
    }
    const side = state.turn;
    if (Math.random() < botResignChance(side)) {
      resignSide(side);
      return;
    }
    if (!drawVotes[side] && !botCanCheck() && Math.random() < botDrawChance()) {
      castDraw(side);
      if (phase !== "play") return;
    }
    if (!botUsed && tryBotPower()) return;
    botUsed = false;
    const move = botMove(state);
    if (!move) {
      afterAnim();
      return;
    }
    playMove(move);
  }

  function movesFrom(f, r) {
    return legalMoves(state).filter((move) => move.fromF === f && move.fromR === r);
  }

  function onSquare(f, r) {
    if (phase !== "play" || anim || busy || !state || state.result || promo) return;
    if (aim) {
      takeAim(f, r);
      return;
    }
    if (botTurn()) return;
    const piece = state.board[f][r];
    if (follow) {
      const stay = follow.find((move) => !move.extra && !move.echo);
      const extra = follow.find((move) => (move.extra && move.extra.f === f && move.extra.r === r) || (move.echo && move.echo.toF === f && move.echo.toR === r));
      if (f === selected.f && r === selected.r) {
        follow = null;
        marks = movesFrom(selected.f, selected.r);
        syncHud();
        return;
      }
      if (stay && f === stay.toF && r === stay.toR) {
        playMove(stay);
        return;
      }
      if (extra) {
        playMove(extra);
        return;
      }
      follow = null;
      marks = [];
    }
    if (piece && piece.side === state.turn && !piece.frozen && !held(piece, state)) {
      selected = { f, r };
      follow = null;
      marks = movesFrom(f, r);
      syncHud();
      return;
    }
    if (!selected) return;
    const choices = marks.filter((move) => move.toF === f && move.toR === r && !move.extra && !move.echo);
    const aimed = choices.length ? choices : marks.filter((move) => move.toF === f && move.toR === r);
    if (!aimed.length) {
      selected = null;
      follow = null;
      marks = [];
      syncHud();
      return;
    }
    const promos = new Set(aimed.map((move) => move.promo || ""));
    if (promos.size > 1) {
      promo = { choices: aimed };
      render();
      return;
    }
    if (aimed.some((move) => move.extra || move.echo) || marks.some((move) => move.toF === f && move.toR === r && (move.extra || move.echo))) {
      follow = marks.filter((move) => move.toF === f && move.toR === r);
      syncHud();
      return;
    }
    playMove(aimed[0]);
  }

  const CARD_RING = [
    ["w", "king", 18, 0, 0, -8, -28],
    ["b", "queen", 50, 0, 0, -10, 16],
    ["w", "knight", 82, 0, 0, -8, -16],
    ["b", "bishop", 100, 50, 10, 0, 22],
    ["w", "rook", 82, 100, 0, 10, -18],
    ["b", "pawn", 50, 100, 0, 12, 12],
    ["w", "bishop", 18, 100, 0, 10, 26],
    ["b", "knight", 0, 50, -10, 0, -22],
  ];

  const MENU_RING = [
    ["w", "king", 14, 0, 0, -8, -28],
    ["b", "queen", 38, 0, 0, -10, 18],
    ["w", "knight", 62, 0, 0, -10, -14],
    ["b", "bishop", 100, 24, 10, -2, 24],
    ["w", "rook", 100, 76, 10, 2, -18],
    ["b", "pawn", 86, 0, 0, -8, 12],
    ["w", "bishop", 0, 24, -10, -2, -24],
    ["b", "knight", 0, 76, -10, 2, 16],
  ];

  const ringFor = (button) => (button.classList.contains("chess-go") ? MENU_RING : CARD_RING);

  function dressRing(button) {
    if (!button || button.querySelector(".piece-ring")) return;
    const ring = document.createElement("span");
    ring.className = "piece-ring";
    ring.setAttribute("aria-hidden", "true");
    ringFor(button).forEach((spot, i) => {
      const bit = document.createElement("i");
      const img = document.createElement("img");
      const art = artFor(spot[0], spot[1]);
      img.alt = "";
      if (art) img.src = art.src;
      const ox = spot[4];
      const oy = spot[5];
      bit.style.left = `${spot[2]}%`;
      bit.style.top = `${spot[3]}%`;
      bit.style.setProperty("--ox", `${ox}px`);
      bit.style.setProperty("--oy", `${oy}px`);
      bit.style.setProperty("--tilt", `${spot[6]}deg`);
      bit.style.setProperty("--i", String(i));
      bit.appendChild(img);
      ring.appendChild(bit);
    });
    button.appendChild(ring);
  }

  function dressRings() {
    dressRing(openButton);
    ui.querySelectorAll(".chess-go[data-act='pvp'], .chess-go[data-act='cpu'], .chess-go[data-act='rematch'], .chess-go[data-act='mode-normal'], .chess-go[data-act='mode-all'], .chess-go[data-act='seats']").forEach(dressRing);
  }

  let burstTimer = 0;
  function burstFrom(button) {
    if (reduceMotion || !button) return;
    window.clearTimeout(burstTimer);
    document.querySelectorAll(".piece-burst").forEach((node) => node.remove());
    const layer = document.createElement("div");
    layer.className = "piece-burst";
    const rect = button.getBoundingClientRect();
    const kinds = ["king", "queen", "rook", "bishop", "knight", "pawn"];
    const count = 18;
    for (let i = 0; i < count; i += 1) {
      const spots = ringFor(button);
      const spot = spots[i % spots.length];
      const bit = document.createElement("i");
      const img = document.createElement("img");
      const art = artFor(i % 2 === 0 ? "w" : "b", kinds[i % kinds.length]);
      img.alt = "";
      if (art) img.src = art.src;
      const sx = rect.left + (spot[2] / 100) * rect.width + spot[4];
      const sy = rect.top + (spot[3] / 100) * rect.height + spot[5];
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const reach = Math.hypot(window.innerWidth, window.innerHeight) * (0.42 + Math.random() * 0.48);
      const dx = Math.cos(angle) * reach;
      const dy = Math.sin(angle) * reach;
      const bend = (i % 2 === 0 ? 1 : -1) * reach * 0.16;
      const rot = (220 + Math.random() * 420) * (i % 2 === 0 ? 1 : -1);
      const size = 42 + Math.random() * 34;
      bit.style.left = `${sx}px`;
      bit.style.top = `${sy}px`;
      bit.style.width = `${size}px`;
      bit.style.height = `${size}px`;
      bit.appendChild(img);
      layer.appendChild(bit);
      bit.animate([
        { transform: `translate(-50%, -50%) rotate(${spot[6]}deg) scale(0.45)`, opacity: 0 },
        { transform: `translate(-50%, -50%) rotate(${spot[6]}deg) scale(1)`, opacity: 1, offset: 0.1 },
        { transform: `translate(calc(-50% + ${dx * 0.46 + bend}px), calc(-50% + ${dy * 0.46}px)) rotate(${rot * 0.42}deg) scale(1.06)`, opacity: 1, offset: 0.46 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${rot}deg) scale(0.68)`, opacity: 0 },
      ], {
        duration: 860 + Math.random() * 160,
        delay: i * 18,
        easing: "cubic-bezier(0.12, 0.72, 0.16, 1)",
        fill: "forwards",
      });
    }
    document.body.appendChild(layer);
    burstTimer = window.setTimeout(() => layer.remove(), 1200);
  }

  function arrive() {
    if (reduceMotion) return;
    rootEl.classList.remove("is-opening");
    void rootEl.offsetWidth;
    rootEl.classList.add("is-opening");
  }

  function fxNode() {
    return document.querySelector("#chess-fx");
  }

  function clearFx() {
    const fx = fxNode();
    if (!fx) return;
    fx.hidden = true;
    fx.innerHTML = "";
    fx.classList.remove("is-rewinding");
  }

  function wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, reduceMotion ? 24 : ms));
  }

  function glyph(id) {
    const paths = {
      mine: '<circle cx="16" cy="18" r="6"/><path d="M16 6v5M10 10l4 4M22 10l-4 4M16 24v3"/>',
      tess: '<path d="M16 5l9 5v8l-9 5-9-5v-8z"/><path d="M16 11l6 3.2v5.6L16 23l-6-3.2v-5.6z"/>',
      boom: '<path d="M11 24l10-14"/><path d="M18 8h4l2 3-3 1"/><path d="M9 24h10"/>',
      hole: '<circle cx="16" cy="16" r="8"/><circle cx="16" cy="16" r="3"/>',
      frost: '<path d="M16 4v24M6 9l20 14M26 9L6 23M8 16h16"/>',
      rewind: '<circle cx="16" cy="16" r="8"/><path d="M16 11v6l4 2M10 8l2 3"/>',
      snipe: '<circle cx="16" cy="16" r="6"/><path d="M16 4v4M16 24v4M4 16h4M24 16h4"/>',
      decoy: '<circle cx="16" cy="12" r="5"/><path d="M8 26c1.4-6 14.6-6 16 0"/><path d="M21 7l5-4"/>',
      gamble: '<rect x="5" y="7" width="6" height="18" rx="1"/><rect x="13" y="7" width="6" height="18" rx="1"/><rect x="21" y="7" width="6" height="18" rx="1"/>',
      spark: '<path d="M16 2l2.2 7.2H26l-6 4.6 2.3 7.2L16 17.2 9.7 21l2.3-7.2-6-4.6h7.8z"/>',
      dash: '<path d="M4 16h10M18 8l8 8-8 8"/><path d="M8 10l4 6-4 6M12 7l5 9-5 9"/>',
      puppet: '<circle cx="16" cy="8" r="3"/><path d="M16 11v4M10 16h12M12 16l-3 8M20 16l3 8M16 15v8"/>',
      feather: '<path d="M8 24c8-2 12-10 16-18"/><path d="M14 20c2-4 6-8 12-12M12 16c3-2 7-4 12-6"/>',
      storm: '<path d="M6 20h14a5 5 0 0 0 0-10 6 6 0 0 0-11-2A4 4 0 0 0 6 20z"/><path d="M10 24h8M12 28h4"/>',
      curse: '<circle cx="16" cy="16" r="7"/><path d="M16 12v5M16 20.5v.5"/>',
      banish: '<path d="M8 16h12M16 10l6 6-6 6"/><path d="M22 8v16"/>',
      combo: '<path d="M7 9l8 7-8 7M17 9l8 7-8 7"/>',
      misfile: '<path d="M6 11h12M14 7l4 4-4 4M26 21H14M18 17l-4 4 4 4"/>',
      flood: '<path d="M4 13c2.4 0 2.4-3.2 5-3.2S11.4 13 14 13s2.6-3.2 5-3.2S21.6 13 24 13s2.6-3.2 5-3.2M4 21c2.4 0 2.4-3.2 5-3.2S11.4 21 14 21s2.6-3.2 5-3.2S21.6 21 24 21"/>',
      smoke: '<path d="M9 23h14a4.5 4.5 0 0 0 .4-9 5.2 5.2 0 0 0-9.6-1.2A4 4 0 0 0 9 23z"/><path d="M7 24h18"/>',
    };
    return `<svg viewBox="0 0 32 32" aria-hidden="true">${paths[id] || ""}</svg>`;
  }

  function aimHint() {
    if (!aim) return "";
    if (aim.id === "mine") return "click the bottom-left of a 4 by 4";
    if (aim.id === "hole") return "click the bottom-left of a 2 by 2";
    if (aim.id === "boom") return "choose an enemy pawn";
    if (aim.id === "frost") return "freeze an enemy piece, not the king";
    if (aim.id === "snipe") return "choose a piece. Not a king.";
    if (aim.id === "decoy") return "plant a fake piece on an empty square";
    if (aim.id === "gamble") return "choose one of your pawns";
    if (aim.id === "spark") return "strap a firework to one of your pawns";
    if (aim.id === "dash") return aim.from ? "click forward, up, or down" : "choose a pawn, then a direction";
    if (aim.id === "puppet") return aim.from ? "move that pawn" : "choose an enemy pawn";
    if (aim.id === "feather") return "choose one of your pieces";
    if (aim.id === "curse") return "curse an enemy piece, not a king or a pawn";
    if (aim.id === "banish") return "send an enemy piece home, not the king";
    if (aim.id === "combo") return "choose one of your pawns or knights";
    if (aim.id === "misfile") return aim.from ? "choose another of your pieces, not a king" : "choose one of your pieces, not a king";
    if (aim.id === "flood") {
      const turned = seats > 2 && aim.rot;
      return turned
        ? "click the bottom-left of a hidden 3 by 2. Press R to turn it. Not on a king."
        : (seats > 2
          ? "click the bottom-left of a hidden 2 by 3. Press R to turn it. Not on a king."
          : "click the bottom-left of a hidden 2 by 3. Not on a king.");
    }
    if (aim.id === "smoke") return "click the bottom-left of a 2 by 2";
    return "";
  }

  function armySpots(side) {
    const spots = [];
    eachPiece(state, (piece, f, r) => {
      if (piece.side === side) spots.push({ f, r, king: piece.type === "king", decoy: false });
    });
    (state.decoys || []).forEach((decoy) => {
      if (decoy.side === side && state.ply < decoy.until) spots.push({ f: decoy.f, r: decoy.r, king: false, decoy: true, uid: decoy.uid });
    });
    const origin = spots.find((spot) => spot.king) || spots[0];
    if (!origin) return spots;
    spots.sort((a, b) => {
      if (a.king !== b.king) return a.king ? -1 : 1;
      const da = Math.abs(a.f - origin.f) + Math.abs(a.r - origin.r);
      const db = Math.abs(b.f - origin.f) + Math.abs(b.r - origin.r);
      return da - db;
    });
    return spots;
  }

  function clearArmySpot(spot, side) {
    if (spot.decoy) {
      state.decoys = (state.decoys || []).filter((decoy) => decoy.uid !== spot.uid);
      return;
    }
    const piece = state.board[spot.f] && state.board[spot.f][spot.r];
    if (piece && piece.side === side) state.board[spot.f][spot.r] = null;
  }

  function explodeSide(side, gen, done) {
    const spots = armySpots(side);
    if (!spots.length) {
      done();
      return;
    }
    if (reduceMotion) {
      spots.forEach((spot) => clearArmySpot(spot, side));
      done();
      return;
    }
    selected = null;
    marks = [];
    let i = 0;
    const tick = () => {
      if (gen !== wipeGen || !state || phase === "menu") return;
      const spot = spots[i];
      clearArmySpot(spot, side);
      bursts.push({ f: spot.f, r: spot.r, t: performance.now(), kind: "boom", life: spot.king ? 640 : 400 });
      if (spot.king) {
        sfx("boom");
        kick(140);
      } else sfx("pop");
      i += 1;
      if (i < spots.length) window.setTimeout(tick, 62);
      else done();
    };
    tick();
  }

  function settleBoard(done) {
    const gen = (wipeGen += 1);
    busy = true;
    let guard = 0;
    const step = () => {
      if (gen !== wipeGen || !state || phase === "menu") return;
      guard += 1;
      if (guard > 8) {
        busy = false;
        done({ kind: "stale" });
        return;
      }
      const fallen = seatList().filter((side) => !findKing(state, side) && armySpots(side).length);
      if (fallen.length) {
        explodeSide(fallen[0], gen, step);
        return;
      }
      seatList().forEach((side) => {
        if (!findKing(state, side)) drawVotes[side] = false;
      });
      if (allKingsLeft()) {
        busy = false;
        done({ kind: "stale" });
        return;
      }
      if (seats === 2) {
        const deadW = !findKing(state, "w");
        const deadB = !findKing(state, "b");
        busy = false;
        if (deadW && deadB) done({ kind: "stale" });
        else if (deadW) done({ kind: "mate", winner: "b" });
        else if (deadB) done({ kind: "mate", winner: "w" });
        else done(outcome(state));
        return;
      }
      const end = outcome(state);
      if (end.kind === "skip") {
        finishTurn(state, state.turn);
        step();
        return;
      }
      if (end.kind === "out") {
        const side = state.turn;
        explodeSide(side, gen, () => {
          if (gen !== wipeGen || !state) return;
          finishTurn(state, side);
          step();
        });
        return;
      }
      busy = false;
      done(end);
    };
    step();
  }

  function sealed(side) {
    const seal = state.seal && state.seal[side];
    return !!(seal && state.ply < seal.until);
  }

  function closePower(side) {
    const hand = state.hands && state.hands[side] ? state.hands[side].slice() : null;
    state.ply += 1;
    expireDecoys(state, true);
    tickFloods(true);
    finishTurn(state, side);
    spendCombo(side);
    if (hand) state.seal[side] = { until: state.ply + nextPowersIn(), prev: hand };
    aim = null;
    ghost = null;
    selected = null;
    follow = null;
    promo = null;
    marks = [];
    gambleReel = null;
    detailId = null;
    busy = false;
    botUsed = false;
    refreshHands();
    settleBoard((end) => {
      if (!state || phase === "menu") return;
      if (end.kind === "stale") {
        state.result = end;
        beginFinale("draw");
        return;
      }
      if (end.kind === "mate") {
        state.result = end;
        phase = "end";
        render();
        return;
      }
      render();
      if (botTurn() && phase === "play") think = window.setTimeout(cpuPlay, 360);
    });
  }

  function rewindSteps() {
    return seats === 3 || seats === 4 ? seats : 2;
  }

  function rewindOk() {
    const steps = rewindSteps();
    if (!state.past || state.past.length < steps) return false;
    return state.past[state.past.length - steps].turn === state.turn;
  }

  function cardBar() {
    const side = cardSide();
    if (side === "wait" || side === "off" || !state || !state.hands[side]) {
      return `<div class="power-bar" data-side="${side}"></div>`;
    }
    const lock = sealed(side);
    const left = lock ? state.seal[side].until - state.ply : 0;
    const key = state.hands[side].join("|");
    const inbound = !reduceMotion && freshDeal[side] === key;
    if (inbound) arriving = { side, key };
    const cards = state.hands[side].map((id) => {
      const armed = aim && aim.id === id ? " is-armed" : "";
      const open = detailId === id ? " is-open" : "";
      const cold = id === "rewind" && !rewindOk();
      const hint = !lock && cold ? (seats > 2 ? `Need ${seats} moves` : "No moves to undo") : "Right click for details";
      return `<button type="button" class="power-card pow-${id}${armed}${open}${inbound ? " is-inbound" : ""}" data-act="card" data-id="${id}" ${lock || cold ? "disabled" : ""}><span class="pow-seal">${glyph(id)}</span><strong>${POWER[id].name}</strong><em>${hint}</em></button>`;
    }).join("");
    const note = lock ? `New powers in ${left}` : "Use one. It spends the turn.";
    const shown = detailId && POWER[detailId] ? POWER[detailId] : null;
    const sheet = shown ? `<div class="power-sheet"><article class="power-detail"><span class="pow-seal">${glyph(detailId)}</span><h2>${shown.name}</h2><p>${shown.blurb}</p><em>Right click to close</em></article></div>` : "";
    return `${sheet}<div class="power-bar${lock ? " is-locked" : ""}" data-side="${side}"><p class="power-note">${note}</p>${cards}</div>`;
  }

  function drawFeatherMark(spot, lay, piece) {
    const now = performance.now();
    const sway = Math.sin(now / 680) * 0.1;
    let drop = 0;
    if (piece && piece.featherAt) {
      const u = Math.min(1, (now - piece.featherAt) / 420);
      const e = 1 - Math.pow(1 - u, 3);
      drop = (1 - e) * -lay.cell * 0.55;
    }
    ctx.save();
    ctx.translate(spot.x + lay.cell * 0.18, spot.y - lay.cell * 0.3 + drop);
    ctx.rotate(-0.6 + sway);
    const len = lay.cell * 0.46;
    ctx.strokeStyle = "rgba(86, 104, 122, 0.9)";
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(0, len * 0.42);
    ctx.quadraticCurveTo(len * 0.02, 0, 0, -len * 0.52);
    ctx.stroke();
    ctx.fillStyle = "rgba(248, 252, 255, 0.94)";
    ctx.strokeStyle = "rgba(168, 194, 212, 0.95)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, len * 0.36);
    ctx.bezierCurveTo(len * 0.24, len * 0.1, len * 0.18, -len * 0.22, 0, -len * 0.48);
    ctx.bezierCurveTo(-len * 0.06, -len * 0.12, -len * 0.1, len * 0.08, 0, len * 0.36);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(186, 208, 222, 0.8)";
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 5; i += 1) {
      const t = -0.32 + i * 0.13;
      ctx.beginPath();
      ctx.moveTo(0, len * t);
      ctx.lineTo(len * (0.1 + (i % 2) * 0.04), len * (t - 0.05));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawComboMark(spot, lay, left) {
    ctx.save();
    ctx.translate(spot.x - lay.cell * 0.28, spot.y - lay.cell * 0.3);
    ctx.strokeStyle = "#f2d56b";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-5, 1);
    ctx.lineTo(0, -4);
    ctx.lineTo(5, 1);
    ctx.moveTo(-5, 7);
    ctx.lineTo(0, 2);
    ctx.lineTo(5, 7);
    ctx.stroke();
    if (left) {
      ctx.font = `700 ${Math.max(11, lay.cell * 0.22)}px Orbitron, sans-serif`;
      ctx.fillStyle = "#f2d56b";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(String(left), 8, 4);
    }
    ctx.restore();
  }

  function drawIceCap(spot, lay) {
    const now = performance.now() / 1000;
    ctx.save();
    ctx.translate(spot.x, spot.y);
    const glaze = ctx.createRadialGradient(0, -lay.cell * 0.1, lay.cell * 0.04, 0, 0, lay.cell * 0.46);
    glaze.addColorStop(0, "rgba(255, 255, 255, 0.34)");
    glaze.addColorStop(0.5, "rgba(186, 226, 246, 0.16)");
    glaze.addColorStop(1, "rgba(140, 190, 220, 0)");
    ctx.fillStyle = glaze;
    ctx.beginPath();
    ctx.ellipse(0, lay.cell * 0.02, lay.cell * 0.32, lay.cell * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(232, 248, 255, 0.8)";
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 7; i += 1) {
      const a = -2.2 + i * 0.52 + Math.sin(now * 0.45 + i) * 0.03;
      const len = lay.cell * (0.12 + (i % 3) * 0.045);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * lay.cell * 0.2, Math.sin(a) * lay.cell * 0.18);
      ctx.lineTo(Math.cos(a) * (lay.cell * 0.2 + len), Math.sin(a) * (lay.cell * 0.18 + len * 0.85));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBursts(lay) {
    const now = performance.now();
    bursts = bursts.filter((burst) => now - burst.t < (burst.life || 680));
    bursts.forEach((burst) => {
      const life = burst.life || 680;
      const u = (now - burst.t) / life;
      const spot = center(burst.f, burst.r, lay);
      if (!burst.bits) {
        burst.bits = Array.from({ length: 22 }, (_, i) => ({
          a: (Math.PI * 2 * i) / 22 + Math.random() * 0.35,
          d: 0.55 + Math.random() * 1.15,
        }));
      }
      ctx.save();
      if (burst.kind === "firework") {
        drawFirework(ctx, spot.x, spot.y, lay.cell, u);
      } else if (burst.kind === "flood") {
        const rise = Math.min(1, u / 0.42);
        const top = spot.y + lay.cell / 2 - lay.cell * rise;
        ctx.fillStyle = `rgba(28, 98, 158, ${0.62 * (1 - u * 0.35)})`;
        ctx.fillRect(spot.x - lay.cell / 2, top, lay.cell, lay.cell * rise);
        ctx.fillStyle = `rgba(226, 244, 255, ${0.75 * (1 - u)})`;
        ctx.fillRect(spot.x - lay.cell / 2, top - 3, lay.cell, 5);
        burst.bits.forEach((bit, i) => {
          const arc = u * lay.cell * (0.25 + bit.d * 0.35);
          const fall = u * u * lay.cell * 0.55;
          ctx.fillStyle = i % 2 ? `rgba(190, 230, 255, ${1 - u})` : `rgba(255,255,255,${0.9 * (1 - u)})`;
          ctx.beginPath();
          ctx.arc(spot.x + Math.cos(bit.a) * arc, spot.y - lay.cell * 0.15 * rise + fall, 1.6 + (1 - u) * 2.2, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (burst.kind === "ice") {
        ctx.fillStyle = `rgba(226, 244, 255, ${0.28 * (1 - u)})`;
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, lay.cell * (0.2 + u * 0.55), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(236, 248, 255, ${1 - u})`;
        ctx.lineWidth = 1.4;
        burst.bits.slice(0, 10).forEach((bit) => {
          const len = lay.cell * (0.08 + u * bit.d * 0.55);
          ctx.beginPath();
          ctx.moveTo(spot.x + Math.cos(bit.a) * lay.cell * 0.12, spot.y + Math.sin(bit.a) * lay.cell * 0.12);
          ctx.lineTo(spot.x + Math.cos(bit.a) * (lay.cell * 0.12 + len), spot.y + Math.sin(bit.a) * (lay.cell * 0.12 + len));
          ctx.stroke();
        });
      } else if (burst.kind === "hole") {
        ctx.fillStyle = `rgba(20, 12, 8, ${0.45 * (1 - u)})`;
        ctx.beginPath();
        ctx.ellipse(spot.x, spot.y, lay.cell * (0.2 + u * 0.7), lay.cell * (0.12 + u * 0.4), 0, 0, Math.PI * 2);
        ctx.fill();
        burst.bits.forEach((bit) => {
          const dist = lay.cell * (0.1 + u * bit.d * 0.45);
          const fall = u * u * lay.cell * 0.35;
          ctx.fillStyle = `rgba(168, 132, 90, ${1 - u})`;
          ctx.fillRect(spot.x + Math.cos(bit.a) * dist, spot.y + Math.sin(bit.a) * dist * 0.4 + fall, 3, 2);
        });
      } else if (burst.kind === "boom") {
        ctx.fillStyle = `rgba(255, 236, 200, ${Math.max(0, 1 - u * 1.6)})`;
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, lay.cell * (0.12 + u * 0.7), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 120, 30, ${Math.max(0, 0.8 - u)})`;
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, lay.cell * (0.2 + u * 1.05), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(60, 60, 64, ${0.35 * (1 - u * 0.4)})`;
        ctx.beginPath();
        ctx.arc(spot.x, spot.y - u * lay.cell * 0.45, lay.cell * (0.18 + u * 0.7), 0, Math.PI * 2);
        ctx.fill();
        burst.bits.forEach((bit) => {
          const dist = lay.cell * u * bit.d * 1.15;
          const fall = u * u * lay.cell * 0.4;
          ctx.fillStyle = `rgba(255, 150, 40, ${1 - u})`;
          ctx.beginPath();
          ctx.arc(spot.x + Math.cos(bit.a) * dist, spot.y + Math.sin(bit.a) * dist + fall, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (burst.kind === "poof" || burst.kind === "glint") {
        const gold = burst.kind === "glint";
        burst.bits.slice(0, 12).forEach((bit) => {
          const dist = lay.cell * u * bit.d * (gold ? 0.7 : 0.55);
          const rise = u * lay.cell * (gold ? 0.15 : 0.35);
          ctx.fillStyle = gold
            ? `rgba(242, 213, 107, ${1 - u})`
            : `rgba(150, 146, 140, ${0.85 * (1 - u)})`;
          ctx.beginPath();
          ctx.arc(spot.x + Math.cos(bit.a) * dist, spot.y + Math.sin(bit.a) * dist * 0.6 - rise, gold ? 2 : 3.2 + (1 - u) * 2, 0, Math.PI * 2);
          ctx.fill();
        });
      } else {
        const hot = burst.kind === "snipe" ? "255, 48, 42" : "255, 168, 48";
        ctx.globalCompositeOperation = "lighter";
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - u * 1.4)})`;
        ctx.arc(spot.x, spot.y, lay.cell * (0.12 + u * 0.55), 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.strokeStyle = `rgba(${hot}, ${1 - u})`;
        ctx.lineWidth = 4;
        ctx.arc(spot.x, spot.y, lay.cell * (0.16 + u * 1.45), 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.7 - u)})`;
        ctx.arc(spot.x, spot.y, lay.cell * (0.08 + u * 0.85), 0, Math.PI * 2);
        ctx.stroke();
        burst.bits.forEach((bit) => {
          const dist = lay.cell * u * bit.d * 1.7;
          ctx.fillStyle = `rgba(${hot}, ${1 - u})`;
          ctx.beginPath();
          ctx.arc(spot.x + Math.cos(bit.a) * dist, spot.y + Math.sin(bit.a) * dist + u * u * 8, 2.4, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
    });
  }

  function drawFloodTint(lay) {
    (state.floods || []).forEach((flood) => {
      if (flood.hidden > 0) return;
      const on = Math.floor(performance.now() / 260) % 2 === 0;
      const pulse = on ? 0.42 : 0.16;
      const box = floodBox(flood.rot);
      for (let df = 0; df < box.w; df += 1) {
        for (let dr = 0; dr < box.h; dr += 1) {
          const x = lay.ox + (flood.f + df) * lay.cell;
          const y = cellY(flood.r + dr, lay);
          ctx.fillStyle = `rgba(255, 32, 48, ${pulse})`;
          ctx.fillRect(x, y, lay.cell, lay.cell);
        }
      }
    });
  }

  function drawFloodBanner(lay) {
    (state.floods || []).forEach((flood) => {
      if (flood.hidden > 0) return;
      const on = Math.floor(performance.now() / 260) % 2 === 0;
      const box = floodBox(flood.rot);
      const topR = flood.r + box.h - 1;
      const x = lay.ox + flood.f * lay.cell;
      const y = cellY(topR, lay);
      const w = lay.cell * box.w;
      const h = lay.cell * box.h;
      ctx.save();
      ctx.strokeStyle = on ? "rgba(255, 40, 56, 1)" : "rgba(255, 40, 56, 0.35)";
      ctx.lineWidth = on ? 4 : 2;
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
      ctx.restore();
      if (!on) return;
      const bannerY = y - lay.cell * 0.52;
      const bh = lay.cell * 0.42;
      ctx.save();
      ctx.fillStyle = "#ff2438";
      ctx.fillRect(x, bannerY, w, bh);
      ctx.strokeStyle = "#fff4f4";
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, bannerY + 2, w - 4, bh - 4);
      ctx.fillStyle = "#fff";
      ctx.font = `700 ${Math.max(12, Math.floor(lay.cell * 0.22))}px Orbitron, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("FLOOD", x + w / 2, bannerY + bh / 2 + 1);
      ctx.restore();
    });
  }

  function drawSmoke(lay) {
    const now = performance.now() / 1000;
    (state.smokes || []).forEach((smoke) => {
      if (state.ply >= smoke.until) return;
      const own = smoke.side === viewerSide();
      const x0 = lay.ox + smoke.f * lay.cell;
      const y0 = cellY(smoke.r + 1, lay);
      const w = lay.cell * 2;
      const h = lay.cell * 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 - 2, y0 - 2, w + 4, h + 4);
      ctx.clip();
      if (!own) {
        ctx.fillStyle = "rgba(22, 24, 30, 0.62)";
        ctx.fillRect(x0, y0, w, h);
      }
      const puffs = own ? 5 : 8;
      for (let i = 0; i < puffs; i += 1) {
        const drift = now * (0.12 + (i % 3) * 0.04);
        const px = x0 + w * (0.18 + (i * 0.17) % 0.7) + Math.sin(drift * 2 + i) * lay.cell * 0.1;
        const py = y0 + h * (0.3 + (i * 0.19) % 0.55) - ((drift * 18 + i * 11) % (h * 0.28));
        const rad = lay.cell * (own ? 0.26 : 0.4) + (i % 3) * lay.cell * 0.05;
        const g = ctx.createRadialGradient(px, py, rad * 0.08, px, py, rad);
        if (own) {
          g.addColorStop(0, `rgba(255, 255, 255, ${0.06 + (i % 2) * 0.03})`);
          g.addColorStop(1, "rgba(255, 255, 255, 0)");
        } else {
          g.addColorStop(0, `rgba(214, 218, 226, ${0.5 - i * 0.03})`);
          g.addColorStop(0.5, "rgba(62, 66, 76, 0.78)");
          g.addColorStop(1, "rgba(16, 18, 24, 0)");
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawSwap(part, lay, elapsed) {
    const span = Math.max(1, part.t1 - part.t0);
    const u = Math.min(1, Math.max(0, (elapsed - part.t0) / span));
    const e = u * u * u * (u * (u * 6 - 15) + 10);
    const a = center(part.fromF, part.fromR, lay);
    const b = center(part.toF, part.toR, lay);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const bulge = Math.sin(Math.PI * u) * lay.cell * 0.72 * part.bend;
    const px = a.x + dx * e + nx * bulge;
    const py = a.y + dy * e + ny * bulge - Math.sin(Math.PI * u) * lay.cell * 0.85;
    ctx.save();
    ctx.fillStyle = "rgba(40, 24, 12, 0.28)";
    ctx.beginPath();
    ctx.ellipse(a.x + dx * e, a.y + dy * e + lay.cell * 0.32, lay.cell * 0.16, lay.cell * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(90, 70, 48, 0.35)";
    ctx.lineWidth = Math.max(2, lay.cell * 0.04);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= 8; i += 1) {
      const t = (i / 8) * u;
      const te = t * t * t * (t * (t * 6 - 15) + 10);
      const lift = Math.sin(Math.PI * t) * lay.cell * 0.72 * part.bend;
      const sx = a.x + dx * te + nx * lift;
      const sy = a.y + dy * te + ny * lift - Math.sin(Math.PI * t) * lay.cell * 0.85;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();
    drawPiece(px, py, part.piece, lay, 1, ctx, u * Math.PI * 0.45 * part.bend, 1 + Math.sin(Math.PI * u) * 0.08);
  }

  function drawGust(lay, wind, elapsed) {
    const df = wind[0] || 0;
    const dr = wind[1] || 0;
    ctx.save();
    ctx.strokeStyle = "rgba(236, 226, 204, 0.45)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < 16; i += 1) {
      const travel = (elapsed * 0.55 + i * 48) % (lay.size + 60);
      const across = (i * 67) % lay.size;
      const x = df ? lay.ox + (df > 0 ? travel - 30 : lay.size - travel) : lay.ox + across;
      const y = dr ? lay.oy + (dr < 0 ? travel - 30 : lay.size - travel) : lay.oy + across;
      ctx.globalAlpha = 0.18 + (i % 3) * 0.08;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - df * 26, y + dr * 26);
      ctx.stroke();
    }
    ctx.restore();
  }

  function jag(n) {
    const x = Math.sin(n * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  function squarePaint(f, r) {
    return (f + r) % 2 === 0 ? "#f3e6c8" : "#b58863";
  }

  function traceRim(pts) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
  }

  function drawBrokenHole(lay, hole) {
    const cell = lay.cell;
    const x0 = lay.ox + hole.f * cell;
    const y0 = cellY(hole.r + 1, lay);
    const w = cell * 2;
    const h = cell * 2;
    const cx = x0 + w / 2;
    const cy = y0 + h / 2;
    const seed = hole.f * 19 + hole.r * 37 + 3;
    const pts = [];
    for (let i = 0; i < 22; i += 1) {
      const a = (Math.PI * 2 * i) / 22 - Math.PI / 2;
      const n = jag(seed + i * 4.7);
      const rx = cell * (0.58 + n * 0.5);
      const ry = cell * (0.52 + jag(seed + i * 2.2) * 0.46);
      const x = Math.max(x0 + cell * 0.05, Math.min(x0 + w - cell * 0.05, cx + Math.cos(a) * rx));
      const y = Math.max(y0 + cell * 0.05, Math.min(y0 + h - cell * 0.05, cy + Math.sin(a) * ry));
      pts.push({ x, y });
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();
    for (let df = 0; df < 2; df += 1) {
      for (let dr = 0; dr < 2; dr += 1) {
        const file = hole.f + df;
        const rank = dr === 0 ? hole.r + 1 : hole.r;
        ctx.fillStyle = squarePaint(file, rank);
        ctx.fillRect(x0 + df * cell, y0 + dr * cell, cell + 0.5, cell + 0.5);
      }
    }
    ctx.strokeStyle = "rgba(92, 60, 38, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0 + cell, y0);
    ctx.lineTo(x0 + cell, y0 + h);
    ctx.moveTo(x0, y0 + cell);
    ctx.lineTo(x0 + w, y0 + cell);
    ctx.stroke();
    const pit = ctx.createRadialGradient(cx, cy - cell * 0.05, cell * 0.05, cx, cy, cell * 1.2);
    pit.addColorStop(0, "#040302");
    pit.addColorStop(0.5, "#120c09");
    pit.addColorStop(1, "#24160f");
    ctx.fillStyle = pit;
    traceRim(pts);
    ctx.fill();
    ctx.lineJoin = "bevel";
    ctx.strokeStyle = "#4a2e1c";
    ctx.lineWidth = Math.max(5, cell * 0.11);
    traceRim(pts);
    ctx.stroke();
    ctx.strokeStyle = "#efe2c8";
    ctx.lineWidth = Math.max(1.4, cell * 0.03);
    traceRim(pts);
    ctx.stroke();
    pts.forEach((p, i) => {
      if (i % 2) return;
      const n = jag(seed + i * 8);
      const file = p.x < cx ? hole.f : hole.f + 1;
      const rank = p.y < cy ? hole.r + 1 : hole.r;
      const s = cell * (0.07 + n * 0.09);
      ctx.fillStyle = squarePaint(file, rank);
      ctx.strokeStyle = "#5c3a22";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + (cx - p.x) * 0.16 + s * 0.4, p.y + (cy - p.y) * 0.05);
      ctx.lineTo(p.x + (p.x - cx) * 0.08, p.y + (p.y - cy) * 0.1 + s * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    ctx.strokeStyle = "rgba(36, 18, 10, 0.92)";
    ctx.lineWidth = Math.max(1.3, cell * 0.03);
    ctx.lineCap = "round";
    for (let i = 0; i < pts.length; i += 2) {
      const p = pts[i];
      const ang = Math.atan2(p.y - cy, p.x - cx);
      const len = cell * (0.16 + jag(seed + i * 3) * 0.34);
      const x2 = p.x + Math.cos(ang) * len;
      const y2 = p.y + Math.sin(ang) * len;
      const bend = jag(seed + i + 6) - 0.5;
      ctx.beginPath();
      ctx.moveTo(p.x - Math.cos(ang) * cell * 0.04, p.y - Math.sin(ang) * cell * 0.04);
      ctx.quadraticCurveTo((p.x + x2) / 2 + bend * cell * 0.14, (p.y + y2) / 2 - bend * cell * 0.1, x2, y2);
      ctx.stroke();
      if (jag(seed + i * 7) > 0.45) {
        const side = ang + (bend > 0 ? 0.7 : -0.7);
        ctx.beginPath();
        ctx.moveTo((p.x + x2) / 2, (p.y + y2) / 2);
        ctx.lineTo((p.x + x2) / 2 + Math.cos(side) * cell * 0.14, (p.y + y2) / 2 + Math.sin(side) * cell * 0.14);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawMarks(lay) {
    if (!selected || !state) return;
    if (!smokeHides(selected.f, selected.r)) {
      ctx.strokeStyle = "#f2d56b";
      ctx.lineWidth = 3;
      ctx.strokeRect(lay.ox + selected.f * lay.cell + 2, cellY(selected.r, lay) + 2, lay.cell - 4, lay.cell - 4);
    }
    const seen = new Set();
    marks.forEach((move) => {
      const fancy = Boolean(follow && (move.extra || move.echo));
      const target = fancy
        ? (move.extra ? { f: move.extra.f, r: move.extra.r } : { f: move.echo.toF, r: move.echo.toR })
        : { f: move.toF, r: move.toR };
      const key = `${target.f},${target.r}`;
      if (seen.has(key)) return;
      seen.add(key);
      const occ = state.board[target.f][target.r] || decoyAt(state, target.f, target.r);
      if (smokeHides(target.f, target.r) && occ) return;
      const spot = center(target.f, target.r, lay);
      const hop = marks.some((step) => step.leap && step.toF === target.f && step.toR === target.r);
      const color = fancy ? "#ffd66e" : (SIDE_INK[state.turn] || "#2ee7ff");
      ctx.beginPath();
      if (hop) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.arc(spot.x, spot.y, lay.cell * 0.3, 0, Math.PI * 2);
        ctx.stroke();
      } else if (occ && occ.side !== state.turn) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.arc(spot.x, spot.y, lay.cell * 0.46, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = color;
        ctx.arc(spot.x, spot.y, lay.cell * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      if (move.fork) {
        ctx.fillStyle = "#fff8e8";
        ctx.font = `700 ${Math.max(10, Math.floor(lay.cell * 0.18))}px Orbitron, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(move.fork, spot.x, spot.y - lay.cell * 0.28);
      }
    });
  }

  function drawTerrain(lay) {
    if (!state) return;
    (state.holes || []).forEach((hole) => {
      if (state.ply >= hole.until) return;
      drawBrokenHole(lay, hole);
    });
    (state.mines || []).forEach((field) => {
      if (state.ply >= field.until) return;
      const cell = lay.cell;
      const bevel = Math.max(5, cell * 0.16);
      for (let df = 0; df < 4; df += 1) {
        for (let dr = 0; dr < 4; dr += 1) {
          const f = field.f + df;
          const r = field.r + dr;
          const key = `${f},${r}`;
          const x = lay.ox + f * cell;
          const y = cellY(r, lay);
          const open = field.open.has(key);
          if (!open) {
            ctx.fillStyle = "#c0c0c0";
            ctx.fillRect(x, y, cell, cell);
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + cell, y);
            ctx.lineTo(x + cell - bevel, y + bevel);
            ctx.lineTo(x + bevel, y + bevel);
            ctx.lineTo(x + bevel, y + cell - bevel);
            ctx.lineTo(x, y + cell);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#808080";
            ctx.beginPath();
            ctx.moveTo(x + cell, y);
            ctx.lineTo(x + cell, y + cell);
            ctx.lineTo(x, y + cell);
            ctx.lineTo(x + bevel, y + cell - bevel);
            ctx.lineTo(x + cell - bevel, y + cell - bevel);
            ctx.lineTo(x + cell - bevel, y + bevel);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#bdbdbd";
            ctx.fillRect(x + bevel, y + bevel, cell - bevel * 2, cell - bevel * 2);
          } else {
            ctx.fillStyle = "#c0c0c0";
            ctx.fillRect(x, y, cell, cell);
            ctx.strokeStyle = "#808080";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x, y + cell);
            ctx.lineTo(x, y);
            ctx.lineTo(x + cell, y);
            ctx.stroke();
          }
          if (open && field.mines.has(key)) {
            const cx = x + cell / 2;
            const cy = y + cell / 2;
            const rad = cell * 0.13;
            ctx.strokeStyle = "#111";
            ctx.lineWidth = Math.max(2, cell * 0.055);
            ctx.lineCap = "round";
            ctx.beginPath();
            for (let i = 0; i < 8; i += 1) {
              const a = (Math.PI / 4) * i;
              ctx.moveTo(cx + Math.cos(a) * rad * 0.85, cy + Math.sin(a) * rad * 0.85);
              ctx.lineTo(cx + Math.cos(a) * rad * 1.85, cy + Math.sin(a) * rad * 1.85);
            }
            ctx.stroke();
            ctx.fillStyle = "#161616";
            ctx.beginPath();
            ctx.arc(cx, cy, rad, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#fff";
            ctx.beginPath();
            ctx.arc(cx - rad * 0.32, cy - rad * 0.32, rad * 0.28, 0, Math.PI * 2);
            ctx.fill();
          } else if (open) {
            const n = mineCount(field, f, r);
            if (n) {
              ctx.fillStyle = ["#0000ff", "#008000", "#ff0000", "#000080", "#800000", "#008080", "#000000", "#808080"][n - 1];
              ctx.font = `700 ${Math.floor(cell * 0.52)}px "Segoe UI", Rajdhani, sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(String(n), x + cell / 2, y + cell / 2 + 1);
            }
          }
        }
      }
    });
    drawBursts(lay);
  }

  function aimLegal(f, r) {
    if (!state || !aim || !onBoard(f, r)) return false;
    if (aim.id === "mine") return f <= boardN() - 4 && r <= boardN() - 4;
    if (aim.id === "hole") return holeOk(state.turn, f, r);
    if (aim.id === "flood") {
      const box = floodBox(aim.rot);
      return f <= boardN() - box.w && r <= boardN() - box.h && !floodHitsKing(f, r, aim.rot);
    }
    if (aim.id === "smoke") return f <= boardN() - 2 && r <= boardN() - 2;
    const piece = state.board[f][r];
    if (aim.id === "boom") return !!(piece && piece.side !== state.turn && piece.type === "pawn");
    if (aim.id === "frost") return !!(piece && piece.side !== state.turn && piece.type !== "king");
    if (aim.id === "snipe") return !!(piece && piece.type !== "king");
    if (aim.id === "decoy") return !piece && !holeAt(state, f, r) && !decoyAt(state, f, r);
    if (aim.id === "gamble" || aim.id === "spark") return !!(piece && piece.side === state.turn && piece.type === "pawn");
    if (aim.id === "dash") {
      if (aim.from) return (aim.lanes || []).some((lane) => lane.steps.some((sq) => sq.f === f && sq.r === r));
      return !!(piece && piece.side === state.turn && piece.type === "pawn" && dashOptions(piece, f, r).length);
    }
    if (aim.id === "puppet") {
      if (aim.from) return (aim.moves || []).some((move) => move.toF === f && move.toR === r);
      return !!(piece && piece.side !== state.turn && piece.type === "pawn");
    }
    if (aim.id === "feather") return !!(piece && piece.side === state.turn);
    if (aim.id === "curse") return !!(piece && piece.side !== state.turn && piece.type !== "king" && piece.type !== "pawn");
    if (aim.id === "banish") return !!(piece && piece.side !== state.turn && piece.type !== "king");
    if (aim.id === "combo") return !!(piece && piece.side === state.turn && (piece.type === "pawn" || piece.type === "knight") && !piece.combo);
    if (aim.id === "misfile") return !!(piece && piece.side === state.turn && piece.type !== "king");
    return false;
  }

  function drawDashArrow(x, y, df, dr, cell, hot) {
    const ang = Math.atan2(-(dr || 0), df || 0.0001);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = hot ? "rgba(245, 243, 255, 0.95)" : "rgba(216, 180, 254, 0.92)";
    ctx.strokeStyle = hot ? "#f5f3ff" : "#7c3aed";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cell * 0.2, 0);
    ctx.lineTo(-cell * 0.1, cell * 0.16);
    ctx.lineTo(-cell * 0.1, -cell * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawDashAim(lay) {
    const from = aim.from;
    ctx.strokeStyle = "#c084fc";
    ctx.lineWidth = 3;
    ctx.strokeRect(lay.ox + from.f * lay.cell + 3, cellY(from.r, lay) + 3, lay.cell - 6, lay.cell - 6);
    (aim.lanes || []).forEach((lane) => {
      const hot = !!(ghost && lane.steps.some((sq) => sq.f === ghost.f && sq.r === ghost.r));
      const start = center(from.f, from.r, lay);
      const tip = center(lane.steps[lane.steps.length - 1].f, lane.steps[lane.steps.length - 1].r, lay);
      ctx.strokeStyle = hot ? "rgba(224, 196, 255, 0.95)" : "rgba(168, 85, 247, 0.7)";
      ctx.lineWidth = hot ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      lane.steps.forEach((sq) => {
        const spot = center(sq.f, sq.r, lay);
        const occ = state.board[sq.f][sq.r] || decoyAt(state, sq.f, sq.r);
        ctx.beginPath();
        if (occ) {
          ctx.strokeStyle = hot ? "#f5f3ff" : "#c084fc";
          ctx.lineWidth = 4;
          ctx.arc(spot.x, spot.y, lay.cell * 0.4, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = hot ? "rgba(245, 243, 255, 0.95)" : "rgba(192, 132, 252, 0.9)";
          ctx.arc(spot.x, spot.y, lay.cell * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      const first = center(lane.steps[0].f, lane.steps[0].r, lay);
      const last = lane.steps[lane.steps.length - 1];
      const end = center(last.f, last.r, lay);
      drawDashArrow(first.x, first.y, lane.df, lane.dr, lay.cell, hot);
      if (lane.steps.length > 1) drawDashArrow(end.x, end.y, lane.df, lane.dr, lay.cell * 1.15, hot);
    });
  }

  function drawAim(lay) {
    if (!aim) return;
    if (aim.id === "dash" && aim.from) {
      drawDashAim(lay);
      return;
    }
    if (!ghost && !(aim.id === "misfile" && aim.from)) return;
    const spots = [];
    if (aim.id === "mine" && ghost && ghost.f <= boardN() - 4 && ghost.r <= boardN() - 4) {
      for (let df = 0; df < 4; df += 1) for (let dr = 0; dr < 4; dr += 1) spots.push({ f: ghost.f + df, r: ghost.r + dr, ok: true });
    } else if (aim.id === "hole" && ghost && ghost.f <= boardN() - 2 && ghost.r <= boardN() - 2) {
      const ok = holeOk(state.turn, ghost.f, ghost.r);
      for (let df = 0; df < 2; df += 1) for (let dr = 0; dr < 2; dr += 1) spots.push({ f: ghost.f + df, r: ghost.r + dr, ok });
    } else if (aim.id === "flood" && ghost) {
      const box = floodBox(aim.rot);
      if (ghost.f <= boardN() - box.w && ghost.r <= boardN() - box.h) {
        const ok = !floodHitsKing(ghost.f, ghost.r, aim.rot);
        for (let df = 0; df < box.w; df += 1) for (let dr = 0; dr < box.h; dr += 1) spots.push({ f: ghost.f + df, r: ghost.r + dr, ok });
      }
    } else if (aim.id === "smoke" && ghost && ghost.f <= boardN() - 2 && ghost.r <= boardN() - 2) {
      for (let df = 0; df < 2; df += 1) for (let dr = 0; dr < 2; dr += 1) spots.push({ f: ghost.f + df, r: ghost.r + dr, ok: true });
    } else if (aim.id === "misfile") {
      if (aim.from) spots.push({ f: aim.from.f, r: aim.from.r, ok: true });
      if (ghost && onBoard(ghost.f, ghost.r)) spots.push({ f: ghost.f, r: ghost.r, ok: aimLegal(ghost.f, ghost.r) });
    } else if (ghost && onBoard(ghost.f, ghost.r)) {
      spots.push({ f: ghost.f, r: ghost.r, ok: aimLegal(ghost.f, ghost.r) });
    }
    spots.forEach((sq) => {
      if (!onBoard(sq.f, sq.r)) return;
      ctx.fillStyle = sq.ok ? "rgba(242, 213, 107, 0.38)" : "rgba(255, 60, 70, 0.32)";
      ctx.fillRect(lay.ox + sq.f * lay.cell, cellY(sq.r, lay), lay.cell, lay.cell);
    });
  }

  function boardPoint(f, r) {
    const rect = canvas.getBoundingClientRect();
    const lay = layout();
    const spot = center(f, r, lay);
    const sx = rect.width / Math.max(1, canvas.clientWidth);
    const sy = rect.height / Math.max(1, canvas.clientHeight);
    return { x: rect.left + spot.x * sx, y: rect.top + spot.y * sy };
  }

  function patchBox(f, r, cols, rows) {
    const cell = Math.abs(boardPoint(f + 1, r).x - boardPoint(f, r).x) || 40;
    const tl = boardPoint(f, r + rows - 1);
    return { left: tl.x - cell / 2, top: tl.y - cell / 2, size: cell * cols, tall: cell * rows };
  }

  async function mineScene(f, r) {
    sfx("blip");
    const fx = fxNode();
    if (!fx || reduceMotion) {
      await wait(16);
      return;
    }
    const box = patchBox(f, r, 4, 4);
    fx.hidden = false;
    fx.innerHTML = `<div class="mine-scan" style="left:${box.left}px;top:${box.top}px;width:${box.size}px;height:${box.tall}px"></div>`;
    sfx("tick");
    await wait(280);
    sfx("tick");
    await wait(420);
    clearFx();
  }

  async function placeMine(f, r, bot) {
    if (f > boardN() - 4 || r > boardN() - 4) {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    remember();
    await mineScene(f, r);
    const mines = new Set();
    while (mines.size < 4) mines.add(`${f + Math.floor(Math.random() * 4)},${r + Math.floor(Math.random() * 4)}`);
    state.mines.push({ f, r, until: state.ply + 16, side, mines, open: new Set() });
    closePower(side);
    return true;
  }

  async function holeScene(f, r) {
    sfx("crack");
    const fx = fxNode();
    if (!fx || reduceMotion) {
      await wait(16);
      return;
    }
    const box = patchBox(f, r, 2, 2);
    const shards = [];
    for (let dr = 0; dr < 2; dr += 1) {
      for (let df = 0; df < 2; df += 1) {
        const file = f + df;
        const rank = r + 1 - dr;
        const dx = (df === 0 ? 1 : -1) * (10 + Math.round(jag(f + dr * 3 + df) * 8));
        const rot = (df === 0 ? -1 : 1) * (6 + Math.round(jag(r + df * 5) * 8));
        shards.push(`<i class="hole-shard" style="background:${squarePaint(file, rank)};--dx:${dx}px;--rot:${rot}deg"></i>`);
      }
    }
    const cracks = [
      [50, 52, 8, 18],
      [50, 50, 92, 12],
      [48, 50, 6, 78],
      [52, 48, 94, 84],
      [50, 50, 18, 96],
      [50, 50, 84, 6],
      [46, 54, 28, 4],
      [54, 46, 74, 98],
    ].map((line, i) => {
      const [x0, y0, x1, y1] = line;
      const mx = (x0 + x1) / 2 + (jag(f * 3 + i) - 0.5) * 22;
      const my = (y0 + y1) / 2 + (jag(r * 5 + i) - 0.5) * 20;
      return `<path style="animation-delay:${i * 0.045}s" d="M ${x0} ${y0} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x1} ${y1}"/>`;
    }).join("");
    fx.hidden = false;
    fx.innerHTML = `<div class="hole-break" style="left:${box.left}px;top:${box.top}px;width:${box.size}px;height:${box.tall}px"><div class="hole-pit"></div><div class="hole-floor">${shards.join("")}</div><svg class="hole-cracks" viewBox="0 0 100 100" preserveAspectRatio="none">${cracks}</svg></div>`;
    await wait(520);
    sfx("crack");
    await wait(680);
    clearFx();
  }

  async function placeHole(f, r, bot) {
    if (!holeOk(state.turn, f, r)) {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    remember();
    await holeScene(f, r);
    state.holes.push({ f, r, until: state.ply + 6, side });
    for (let df = 0; df < 2; df += 1) for (let dr = 0; dr < 2; dr += 1) {
      const fallen = state.board[f + df][r + dr];
      if (fallen && fallen.type === "pawn" && fallen.side !== side) noteTake(side, fallen.type, "Hole");
      shoveOff(state, f + df, r + dr);
    }
    bursts.push({ f: f + 0.5, r: r + 0.5, t: performance.now(), kind: "hole", life: 640 });
    closePower(side);
    return true;
  }

  async function frostScene(f, r) {
    sfx("freeze");
    const fx = fxNode();
    if (!fx || reduceMotion) {
      await wait(16);
      return;
    }
    const spot = boardPoint(f, r);
    fx.hidden = false;
    fx.innerHTML = `<div class="frost-burst" style="left:${spot.x}px;top:${spot.y}px"><b></b><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
    await wait(700);
    clearFx();
  }

  async function freezePiece(f, r, bot) {
    const piece = state.board[f] && state.board[f][r];
    if (!piece || piece.side === state.turn || piece.type === "king") {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    remember();
    await frostScene(f, r);
    if (state.board[f][r] === piece) piece.hold = state.ply + 5;
    bursts.push({ f, r, t: performance.now(), kind: "ice", life: 780 });
    closePower(side);
    return true;
  }

  async function boomScene(f, r) {
    const fx = fxNode();
    const spot = boardPoint(f, r);
    sfx("fuse");
    if (!fx || reduceMotion) {
      await wait(16);
      sfx("boom");
      return;
    }
    const startX = spot.x < window.innerWidth / 2 ? -40 : window.innerWidth + 40;
    const startY = Math.max(24, spot.y - 240);
    fx.hidden = false;
    fx.innerHTML = `<div class="dynamite" style="left:${startX}px;top:${startY}px"><b></b><s></s></div>`;
    const stick = fx.querySelector(".dynamite");
    sfx("whoosh");
    stick.animate([
      { left: `${startX}px`, top: `${startY}px`, transform: "rotate(-16deg)" },
      { left: `${(startX + spot.x) / 2}px`, top: `${Math.min(startY, spot.y) - 90}px`, transform: "rotate(36deg)", offset: 0.46 },
      { left: `${spot.x}px`, top: `${spot.y + 6}px`, transform: "rotate(118deg)" },
    ], { duration: 640, easing: "cubic-bezier(.2,.65,.28,1)", fill: "forwards" });
    await wait(640);
    await wait(220);
    fx.insertAdjacentHTML("beforeend", `<div class="boom-hit" style="left:${spot.x}px;top:${spot.y}px"></div>`);
    sfx("boom");
    kick(420);
    await wait(620);
    clearFx();
  }

  async function fireBoom(f, r, bot) {
    const piece = state.board[f] && state.board[f][r];
    if (!piece || piece.type !== "pawn" || piece.side === state.turn) {
      if (bot) botUsed = false;
      return;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    remember();
    await boomScene(f, r);
    if (state.board[f][r] && state.board[f][r].type === "pawn") {
      noteTake(side, "pawn", "Dynamite");
      state.board[f][r] = null;
    }
    bursts.push({ f, r, t: performance.now(), kind: "boom", life: 720 });
    closePower(side);
  }

  function interventionGun() {
    return `<svg class="iv" viewBox="0 0 700 220" aria-hidden="true">
      <defs>
        <linearGradient id="ivBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#667182"/>
          <stop offset="38%" stop-color="#2b3340"/>
          <stop offset="100%" stop-color="#10141b"/>
        </linearGradient>
        <linearGradient id="ivSteel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f4f7fb"/>
          <stop offset="46%" stop-color="#9aa3b3"/>
          <stop offset="100%" stop-color="#3c4553"/>
        </linearGradient>
        <linearGradient id="ivBarrel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#737c8e"/>
          <stop offset="30%" stop-color="#262d38"/>
          <stop offset="100%" stop-color="#090c11"/>
        </linearGradient>
        <radialGradient id="ivGlass" cx="34%" cy="32%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="36%" stop-color="#b7e4ff"/>
          <stop offset="100%" stop-color="#163044"/>
        </radialGradient>
      </defs>
      <path d="M16 78h18v80H16c-6 0-8-4-8-10V88c0-6 2-10 8-10z" fill="#141820"/>
      <path d="M34 70l0 96 86-8 40-30-8-42-56-22z" fill="url(#ivBody)"/>
      <path d="M78 66l52-12 8 18-54 10z" fill="#414b5c"/>
      <path d="M42 96h78" stroke="#a8b2c2" stroke-width="1.3" opacity="0.5"/>
      <path d="M148 126c10 40 6 70 38 72 28 2 30-36 12-72z" fill="url(#ivBody)"/>
      <path d="M166 150h20M166 162h16M166 174h14" stroke="#0c1016" stroke-width="2.2"/>
      <path d="M154 128h30v24h-8l-7 12h-8z" fill="#10141b"/>
      <path d="M170 132v18" stroke="#d5dbe6" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M198 128h30l5 48h-40z" fill="#151a22" stroke="#556070"/>
      <path d="M128 84h236v48H128z" fill="url(#ivBody)" stroke="#0d1116"/>
      <path d="M146 92h168v10H146z" fill="#0c1016" opacity="0.55"/>
      <path d="M136 88h214" stroke="#c5cedb" stroke-width="1.6" opacity="0.7"/>
      <g class="iv-bolt">
        <rect x="176" y="98" width="52" height="12" rx="2" fill="#1b212b"/>
        <path d="M196 98V58l-26-16" fill="none" stroke="url(#ivSteel)" stroke-width="8" stroke-linecap="round"/>
        <circle cx="164" cy="38" r="13" fill="url(#ivSteel)"/>
        <circle cx="159" cy="33" r="3.5" fill="#fff"/>
      </g>
      <rect x="184" y="60" width="12" height="26" fill="#1a202a"/>
      <rect x="308" y="60" width="12" height="26" fill="#1a202a"/>
      <rect x="156" y="34" width="236" height="28" rx="14" fill="url(#ivBody)" stroke="#090d12"/>
      <path d="M170 42h196" stroke="#d0d7e2" stroke-width="1.6" opacity="0.55"/>
      <rect x="236" y="18" width="18" height="18" rx="2" fill="#2c3442" stroke="#0d1116"/>
      <rect x="276" y="20" width="16" height="16" rx="2" fill="#2c3442" stroke="#0d1116"/>
      <ellipse cx="154" cy="48" rx="18" ry="20" fill="#10141c" stroke="#7d8798"/>
      <ellipse cx="154" cy="48" rx="8" ry="11" fill="#1a242c"/>
      <path d="M372 38h36l24 10-24 10h-36z" fill="url(#ivBody)"/>
      <ellipse cx="438" cy="48" rx="28" ry="24" fill="#0b0f14" stroke="#9aa6b8" stroke-width="2"/>
      <ellipse class="iv-lens" cx="438" cy="48" rx="17" ry="15" fill="url(#ivGlass)"/>
      <ellipse class="iv-glare" cx="430" cy="42" rx="6" ry="3.5" fill="#fff" opacity="0.45"/>
      <rect x="462" y="36" width="30" height="24" fill="#12171f" stroke="#3c4656"/>
      <rect x="364" y="98" width="248" height="18" fill="url(#ivBarrel)"/>
      <path d="M372 103h232" stroke="#d5dce8" stroke-width="1.4" opacity="0.6"/>
      <path d="M386 108h210M386 113h210" stroke="#05070b" stroke-width="1.2" opacity="0.7"/>
      <rect x="612" y="90" width="70" height="32" rx="3" fill="url(#ivBarrel)" stroke="#aeb6c4"/>
      <rect x="626" y="95" width="7" height="22" fill="#05070b"/>
      <rect x="642" y="95" width="7" height="22" fill="#05070b"/>
      <rect x="658" y="95" width="7" height="22" fill="#05070b"/>
      <g class="iv-bipod">
        <path d="M508 116 L474 184" stroke="#2a3240" stroke-width="6" stroke-linecap="round"/>
        <path d="M522 116 L562 184" stroke="#2a3240" stroke-width="6" stroke-linecap="round"/>
        <path d="M464 184h18M552 184h18" stroke="#111" stroke-width="5" stroke-linecap="round"/>
        <rect x="496" y="110" width="34" height="10" rx="2" fill="#465062"/>
      </g>
    </svg>`;
  }

  function slideBolt(bolt, from, to, ms, feel) {
    const t0 = performance.now();
    return new Promise((resolve) => {
      const step = (now) => {
        const u = Math.min(1, (now - t0) / ms);
        let e = u;
        if (feel === "pull") {
          e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        } else if (feel === "slam") {
          e = 1 - Math.pow(1 - u, 3);
          if (u > 0.82 && u < 1) e = 1 + Math.sin((u - 0.82) / 0.18 * Math.PI) * 0.045;
          if (u >= 1) e = 1;
        } else {
          e = 1 - Math.pow(1 - u, 3);
        }
        bolt.setAttribute("transform", `translate(${from + (to - from) * e} 0)`);
        if (u < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  async function sniperScene(f, r, onFire) {
    const fx = fxNode();
    const spot = boardPoint(f, r);
    if (!fx || reduceMotion) {
      sfx("shot");
      if (onFire) onFire();
      await wait(16);
      return;
    }
    fx.hidden = false;
    const box = fx.getBoundingClientRect();
    const viewW = Math.max(box.width, window.innerWidth || 320);
    const viewH = Math.max(box.height, window.innerHeight || 320);
    const localX = spot.x - box.left;
    const localY = spot.y - box.top;
    const fromLeft = localX > viewW * 0.45;
    const gunW = Math.min(640, Math.max(260, viewW * 0.56), viewW - 24);
    const gunH = gunW * (220 / 700);
    const margin = 16;
    const minTop = Math.max(margin, viewH * 0.16);
    const gunLeft = Math.max(margin, Math.min(fromLeft ? margin : viewW - margin - gunW, viewW - gunW - margin));
    const gunTop = Math.max(minTop, Math.min(localY - gunH * 0.46, viewH - gunH - Math.max(margin, viewH * 0.14)));
    const muzzleX = box.left + (fromLeft ? gunLeft + gunW * (650 / 700) : gunLeft + gunW * (50 / 700));
    const muzzleY = box.top + gunTop + gunH * (106 / 220);
    const ang = Math.atan2(spot.y - muzzleY, spot.x - muzzleX) * 180 / Math.PI;
    const len = Math.hypot(spot.x - muzzleX, spot.y - muzzleY);
    fx.innerHTML = `<div class="sniper-scene">
      <div class="letterbox top"></div>
      <div class="letterbox bot"></div>
      <div class="sniper-dim"></div>
      <div class="scope-view" style="left:${spot.x}px;top:${spot.y}px"><div class="scope-glass"></div><div class="scope-cross"></div></div>
      <div class="sniper ${fromLeft ? "from-left" : "from-right"}" style="left:${gunLeft}px;right:auto;top:${gunTop}px;width:${gunW}px">${interventionGun()}<i class="sniper-shell"></i></div>
      <div class="sniper-laser" style="left:${muzzleX}px;top:${muzzleY}px;width:${len}px;transform:rotate(${ang}deg)"></div>
      <div class="sniper-flash" style="left:${spot.x}px;top:${spot.y}px"></div>
      <div class="sniper-smoke" style="left:${muzzleX}px;top:${muzzleY}px"></div>
    </div>`;
    const scene = fx.querySelector(".sniper-scene");
    const bolt = scene.querySelector(".iv-bolt");
    sfx("slide");
    await wait(90);
    scene.classList.add("is-in");
    await wait(860);
    scene.classList.add("is-cock");
    sfx("bolt");
    await slideBolt(bolt, 0, -46, 720, "pull");
    await wait(180);
    scene.classList.add("is-aim");
    sfx("bolt");
    await slideBolt(bolt, -46, 0, 280, "slam");
    await wait(520);
    scene.classList.add("is-scope");
    sfx("blip");
    await wait(700);
    sfx("heart");
    await wait(620);
    scene.classList.add("is-charge");
    sfx("riser");
    await wait(1040);
    sfx("heart");
    await wait(860);
    scene.classList.add("is-fire");
    sfx("shot");
    kick(520);
    if (onFire) onFire();
    await wait(920);
    clearFx();
  }

  async function fireSnipe(f, r, bot) {
    const piece = state.board[f] && state.board[f][r];
    if (!piece || piece.type === "king") {
      if (bot) botUsed = false;
      return;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    remember();
    await sniperScene(f, r, () => {
      const hit = state.board[f] && state.board[f][r];
      if (hit && hit.type !== "king") {
        if (hit.side !== side) noteTake(side, hit.type, "Sniper");
        state.board[f][r] = null;
      }
      bursts.push({ f, r, t: performance.now(), kind: "snipe", life: 860 });
    });
    closePower(side);
  }

  function drawTesseract(cvs, angle) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = cvs.clientWidth;
    const h = cvs.clientHeight;
    if (cvs.width !== Math.floor(w * dpr)) {
      cvs.width = Math.max(1, Math.floor(w * dpr));
      cvs.height = Math.max(1, Math.floor(h * dpr));
    }
    const pen = cvs.getContext("2d");
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, w, h);
    const verts = [];
    for (let i = 0; i < 16; i += 1) {
      let x = (i & 1) ? 1 : -1;
      let y = (i & 2) ? 1 : -1;
      let z = (i & 4) ? 1 : -1;
      let w4 = (i & 8) ? 1 : -1;
      const c1 = Math.cos(angle);
      const s1 = Math.sin(angle);
      const x1 = x * c1 - w4 * s1;
      const w1 = x * s1 + w4 * c1;
      const c2 = Math.cos(angle * 0.73);
      const s2 = Math.sin(angle * 0.73);
      const y1 = y * c2 - z * s2;
      const z1 = y * s2 + z * c2;
      const depth = 3.15 / (3.15 - w1);
      verts.push({ x: x1 * depth, y: y1 * depth, z: z1 });
    }
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) * 0.18;
    const proj = verts.map((v) => ({ x: cx + v.x * scale, y: cy + v.y * scale }));
    for (let a = 0; a < 16; a += 1) {
      for (let b = a + 1; b < 16; b += 1) {
        const diff = a ^ b;
        if (diff !== 1 && diff !== 2 && diff !== 4 && diff !== 8) continue;
        pen.strokeStyle = diff === 8 ? "rgba(255,255,255,0.9)" : "rgba(150, 230, 255, 0.78)";
        pen.lineWidth = diff === 8 ? 2.2 : 1.4;
        pen.beginPath();
        pen.moveTo(proj[a].x, proj[a].y);
        pen.lineTo(proj[b].x, proj[b].y);
        pen.stroke();
      }
    }
    proj.forEach((p) => {
      pen.beginPath();
      pen.fillStyle = "#f3fdff";
      pen.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
      pen.fill();
    });
  }

  async function tessScene() {
    const fx = fxNode();
    sfx("tess");
    if (!fx || reduceMotion) {
      await wait(16);
      return;
    }
    fx.hidden = false;
    fx.innerHTML = `<div class="tess"><canvas class="tess-canvas"></canvas><div class="tess-flash"></div></div>`;
    const cvs = fx.querySelector(".tess-canvas");
    let alive = true;
    const started = performance.now();
    const frame = (now) => {
      if (!alive) return;
      const t = (now - started) / 1000;
      drawTesseract(cvs, t * (1.1 + t * 2.4));
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    await wait(1680);
    fx.querySelector(".tess-flash").classList.add("is-on");
    sfx("boom");
    kick(280);
    await wait(520);
    alive = false;
    clearFx();
  }

  async function runTess(bot) {
    const side = state.turn;
    busy = true;
    aim = null;
    await tessScene();
    const worked = scramblePieces(state);
    if (!worked) {
      busy = false;
      render();
      if (bot) {
        botUsed = true;
        think = window.setTimeout(cpuPlay, 200);
      }
      return;
    }
    closePower(side);
  }

  async function clockScene() {
    const fx = fxNode();
    if (!fx || reduceMotion) {
      sfx("rewind");
      await wait(16);
      return;
    }
    fx.hidden = false;
    fx.innerHTML = `<div class="clock-dim"></div><div class="big-clock"><div class="clock-gear"></div><div class="clock-ticks"></div><div class="clock-hand"></div><div class="clock-hand clock-hand-b"></div></div><div class="rewind-wash"></div>`;
    const steps = rewindSteps();
    if (steps > 2) {
      await wait(260);
      const hand = fx.querySelector(".clock-hand");
      const handB = fx.querySelector(".clock-hand-b");
      for (let i = 0; i < steps; i += 1) {
        sfx("tick");
        const deg = -16 - i * 20;
        (i % 2 === 0 ? hand : handB).style.transform = `rotate(${deg}deg)`;
        await wait(i === steps - 1 ? 320 : 240);
      }
      fx.querySelector(".rewind-wash").classList.add("is-on");
      fx.classList.add("is-rewinding");
      sfx("rewind");
      await wait(240);
      return;
    }
    await wait(320);
    sfx("tick");
    fx.querySelector(".clock-hand").style.transform = "rotate(-32deg)";
    await wait(460);
    sfx("tick");
    fx.querySelector(".clock-hand").style.transform = "rotate(-70deg)";
    fx.querySelector(".clock-hand-b").style.transform = "rotate(-22deg)";
    await wait(380);
    fx.querySelector(".rewind-wash").classList.add("is-on");
    fx.classList.add("is-rewinding");
    sfx("rewind");
    await wait(280);
  }

  function boardIndex(board) {
    const map = new Map();
    board.forEach((col, f) => col.forEach((piece, r) => {
      if (piece) map.set(piece.uid, { f, r, piece });
    }));
    return map;
  }

  function reverseKeys(keys) {
    const end = keys[keys.length - 1].t || 1;
    return [...keys].reverse().map((key) => ({ ...key, t: end - key.t }));
  }

  function rewindAnim(nowBoard, midBoard, oldBoard) {
    const nowMap = boardIndex(nowBoard);
    const midMap = boardIndex(midBoard);
    const oldMap = boardIndex(oldBoard);
    const ids = new Set([...nowMap.keys(), ...midMap.keys(), ...oldMap.keys()]);
    const first = [];
    const second = [];
    const parts = [];
    ids.forEach((uid) => {
      const live = nowMap.get(uid);
      const mid = midMap.get(uid);
      const old = oldMap.get(uid);
      const piece = (old || mid || live).piece;
      if (live && mid && (live.f !== mid.f || live.r !== mid.r)) {
        const keys = reverseKeys(keysFor({ ...piece }, mid.f, mid.r, live.f, live.r).keys);
        if (old && (mid.f !== old.f || mid.r !== old.r)) {
          const earlier = reverseKeys(keysFor({ ...piece }, old.f, old.r, mid.f, mid.r).keys);
          const end = keys[keys.length - 1].t;
          earlier.forEach((key) => keys.push({ ...key, t: key.t + end }));
        }
        first.push({ kind: "slide", keys, piece: { ...(old || mid).piece } });
      } else if (mid && old && (mid.f !== old.f || mid.r !== old.r)) {
        const earlier = reverseKeys(keysFor({ ...piece }, old.f, old.r, mid.f, mid.r).keys);
        second.push({ kind: "slide", keys: earlier, piece: { ...old.piece }, hold: { f: mid.f, r: mid.r } });
      }
      if (!live && mid) {
        parts.push({ kind: "appear", f: mid.f, r: mid.r, piece: { ...mid.piece }, t0: 60, t1: 420 });
      } else if (!live && !mid && old) {
        parts.push({ kind: "appear", f: old.f, r: old.r, piece: { ...old.piece }, t0: 0, t1: 420, late: true });
      }
    });
    const firstDur = Math.max(560, ...first.map((part) => part.keys[part.keys.length - 1].t), 0);
    second.forEach((part) => {
      const held = { t: 0, f: part.hold.f, r: part.hold.r, style: part.keys[0].style || "hop" };
      part.keys = [held, ...part.keys.map((key) => ({ ...key, t: key.t + firstDur }))];
      parts.push({ kind: "slide", keys: part.keys, piece: part.piece });
    });
    first.forEach((part) => parts.push(part));
    parts.forEach((part) => {
      if (part.late) {
        part.t0 += firstDur;
        part.t1 += firstDur;
      }
    });
    const hide = new Set();
    nowMap.forEach((spot, uid) => {
      const past = oldMap.get(uid);
      const mid = midMap.get(uid);
      if (!past || spot.f !== past.f || spot.r !== past.r || (mid && (spot.f !== mid.f || spot.r !== mid.r))) hide.add(uid);
    });
    const dur = Math.max(firstDur + 560, ...parts.map((part) => {
      if (part.keys && part.keys.length) return part.keys[part.keys.length - 1].t;
      return part.t1 || 0;
    }));
    return { t: 0, start: 0, dur: reduceMotion ? 1 : dur, parts, hide };
  }

  function rewindAnimChain(boards) {
    const maps = boards.map(boardIndex);
    const ids = new Set();
    maps.forEach((map) => map.forEach((_, uid) => ids.add(uid)));
    const steps = maps.length - 1;
    const pace = 0.82;
    const stepDur = [];
    for (let step = 0; step < steps; step += 1) {
      let dur = 480;
      ids.forEach((uid) => {
        const a = maps[step].get(uid);
        const b = maps[step + 1].get(uid);
        if (!a || !b || (a.f === b.f && a.r === b.r)) return;
        const keys = reverseKeys(keysFor({ ...b.piece }, b.f, b.r, a.f, a.r, pace).keys);
        dur = Math.max(dur, keys[keys.length - 1].t);
      });
      stepDur.push(dur);
    }
    const stepAt = [0];
    for (let i = 0; i < stepDur.length - 1; i += 1) stepAt.push(stepAt[i] + stepDur[i]);
    const parts = [];
    const hide = new Set();
    ids.forEach((uid) => {
      let first = -1;
      for (let i = 0; i < maps.length; i += 1) {
        if (maps[i].has(uid)) {
          first = i;
          break;
        }
      }
      if (first < 0) return;
      const live = maps[0].get(uid);
      const piece = maps[first].get(uid).piece;
      const keys = [];
      let slideFrom = 0;
      for (let step = first; step < steps; step += 1) {
        const a = maps[step].get(uid);
        const b = maps[step + 1].get(uid);
        if (!a || !b || (a.f === b.f && a.r === b.r)) continue;
        const back = reverseKeys(keysFor({ ...b.piece }, b.f, b.r, a.f, a.r, pace).keys);
        const shift = stepAt[step];
        if (!keys.length) {
          slideFrom = shift;
          if (live && shift > 0) {
            keys.push({ t: 0, f: back[0].f, r: back[0].r, style: back[0].style || "hop" });
          }
          back.forEach((key) => keys.push({ ...key, t: key.t + shift }));
        } else {
          const last = keys[keys.length - 1];
          if (shift > last.t + 1) keys.push({ t: shift, f: last.f, r: last.r, style: last.style || "hop" });
          back.forEach((key, i) => {
            const t = key.t + shift;
            if (i === 0 && Math.abs(t - keys[keys.length - 1].t) < 1.5) return;
            keys.push({ ...key, t });
          });
        }
      }
      if (!live) {
        const spot = maps[first].get(uid);
        const reveal = first - 1;
        const appearAt = stepAt[reveal] + (reveal === 0 ? 60 : 0);
        parts.push({
          kind: "appear",
          f: spot.f,
          r: spot.r,
          piece: { ...spot.piece },
          t0: appearAt,
          t1: appearAt + 360,
          tEnd: keys.length ? slideFrom : 0,
        });
      }
      if (keys.length > 1) {
        const part = { kind: "slide", keys, piece: { ...piece } };
        if (!live) part.t0 = slideFrom;
        parts.push(part);
      }
      if (live) {
        const end = maps[maps.length - 1].get(uid);
        if (!end || live.f !== end.f || live.r !== end.r || keys.length > 1) hide.add(uid);
      }
    });
    const lastEnd = stepAt[stepAt.length - 1] + stepDur[stepDur.length - 1];
    const dur = Math.max(lastEnd, ...parts.map((part) => {
      if (part.keys && part.keys.length) return part.keys[part.keys.length - 1].t;
      return part.t1 || 0;
    }), 0);
    return { t: 0, start: 0, dur: reduceMotion ? 1 : dur, parts, hide };
  }

  async function runRewind(bot) {
    if (!rewindOk()) {
      if (bot) botUsed = false;
      return;
    }
    const side = state.turn;
    const steps = rewindSteps();
    busy = true;
    aim = null;
    await clockScene();
    const snap = state.past[state.past.length - steps];
    let picture;
    if (steps === 2) {
      picture = rewindAnim(state.board, state.past[state.past.length - 1].board, snap.board);
    } else {
      const boards = [state.board];
      for (let i = 1; i <= steps; i += 1) boards.push(state.past[state.past.length - i].board);
      picture = rewindAnimChain(boards);
    }
    await new Promise((resolve) => {
      picture.onDone = () => {
        state.board = snap.board.map((col) => col.map((piece) => (piece ? { ...piece } : null)));
        state.ep = snap.ep ? { ...snap.ep } : null;
        state.mines = snap.mines.map((field) => ({
          f: field.f,
          r: field.r,
          until: field.until,
          mines: new Set(field.mines),
          open: new Set(field.open),
          side: field.side,
        }));
        state.holes = snap.holes.map((hole) => ({ ...hole }));
        state.decoys = (snap.decoys || []).map((decoy) => ({ ...decoy }));
        state.floods = (snap.floods || []).map((flood) => ({ ...flood }));
        state.smokes = (snap.smokes || []).map((smoke) => ({ ...smoke }));
        state.past = state.past.slice(0, -steps);
        taken = taken.filter((item) => item.gen <= (snap.takeGen || 0));
        lastCapturePly = taken.reduce((max, item) => Math.max(max, item.ply || 0), 0);
        trail = [];
        resolve();
      };
      anim = picture;
    });
    clearFx();
    closePower(side);
  }

  async function placeDecoy(f, r, bot) {
    if (!onBoard(f, r) || state.board[f][r] || holeAt(state, f, r) || decoyAt(state, f, r)) {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    remember();
    const look = ["queen", "rook", "bishop", "knight", "pawn"][Math.floor(Math.random() * 5)];
    const tag = makePiece(side, look);
    state.decoys.push({ uid: tag.uid, side, type: look, f, r, until: state.ply + 16, placed: performance.now() });
    sfx("blip");
    await wait(160);
    closePower(side);
    return true;
  }

  async function runGamble(f, r, bot) {
    const pawn = state.board[f] && state.board[f][r];
    if (!pawn || pawn.side !== state.turn || pawn.type !== "pawn") {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    remember();
    const faces = ["queen", "rook", "bishop", "knight", "gone"];
    const result = Math.random() < 0.18 ? "gone" : faces[Math.floor(Math.random() * 4)];
    let delay = 48;
    for (let step = 0; step < 13; step += 1) {
      gambleReel = {
        f,
        r,
        side,
        type: step === 12 ? result : faces[Math.floor(Math.random() * faces.length)],
        spin: step / 12,
        land: step === 12,
      };
      sfx("blip");
      await wait(delay);
      delay = Math.round(delay * 1.26);
    }
    await wait(380);
    gambleReel = null;
    if (result === "gone") {
      state.board[f][r] = null;
      bursts.push({ f, r, t: performance.now(), kind: "poof", life: 640 });
      sfx("crack");
    } else {
      const born = makePiece(side, result);
      born.moved = true;
      born.homeF = pawn.homeF;
      born.homeR = pawn.homeR;
      state.board[f][r] = born;
      sfx("chime");
    }
    closePower(side);
    return true;
  }

  async function launchSpark(f, r, bot) {
    const pawn = state.board[f] && state.board[f][r];
    if (!pawn || pawn.side !== state.turn || pawn.type !== "pawn") {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    const [df, dr] = pawnFace(pawn);
    busy = true;
    aim = null;
    ghost = null;
    remember();
    const path = [{ f, r }];
    let hit = null;
    let cf = f + df;
    let cr = r + dr;
    while (onBoard(cf, cr)) {
      path.push({ f: cf, r: cr });
      if (bodyAt(state, cf, cr)) {
        hit = { f: cf, r: cr };
        break;
      }
      cf += df;
      cr += dr;
    }
    const lastOn = path[path.length - 1];
    if (!hit) path.push({ f: lastOn.f + df, r: lastOn.r + dr });
    const victim = hit && state.board[hit.f][hit.r] ? { ...state.board[hit.f][hit.r] } : null;
    if (victim && victim.side !== side) noteTake(side, victim.type, "Firework");
    const decoy = hit ? decoyAt(state, hit.f, hit.r) : null;
    state.board[f][r] = null;
    if (hit) {
      if (state.board[hit.f][hit.r]) state.board[hit.f][hit.r] = null;
      if (decoy) state.decoys = state.decoys.filter((item) => item.uid !== decoy.uid);
    }
    const stepMs = 140;
    const keys = path.map((sq, i) => ({ t: i * stepMs, f: sq.f, r: sq.r, style: "slide" }));
    const hitT = (path.length - 1) * stepMs;
    const parts = [{
      kind: "rocket",
      piece: { ...pawn },
      keys,
      boom: !!hit,
      quiet: !!(victim || decoy),
      hitF: hit ? hit.f : lastOn.f,
      hitR: hit ? hit.r : lastOn.r,
      hitT,
    }];
    if (victim) parts.push({ kind: "fade", f: hit.f, r: hit.r, piece: victim, fx: "firework", hit: hitT, life: 780 });
    else if (decoy) parts.push({ kind: "fade", f: hit.f, r: hit.r, piece: { side: decoy.side, type: decoy.type, uid: decoy.uid }, fx: "firework", hit: hitT, life: 780 });
    sfx("whoosh");
    if (!reduceMotion) {
      await new Promise((resolve) => {
        anim = {
          t: 0,
          start: 0,
          dur: hitT + (hit ? 780 : 60),
          hide: new Set([pawn.uid]),
          parts,
          onDone: () => {
            if (hit) {
              sfx("boom");
              sfx("sparkle");
            }
            resolve();
          },
        };
      });
    } else if (hit) {
      bursts.push({ f: hit.f, r: hit.r, t: performance.now(), kind: "firework", life: 780 });
      sfx("boom");
    }
    closePower(side);
    return true;
  }

  function dashSteps(piece, f, r, dir) {
    const [df, dr] = dir || pawnFace(piece);
    const steps = [];
    let cf = f;
    let cr = r;
    for (let i = 0; i < 3; i += 1) {
      const nf = cf + df;
      const nr = cr + dr;
      if (!onBoard(nf, nr) || holeAt(state, nf, nr)) break;
      steps.push({ f: nf, r: nr });
      cf = nf;
      cr = nr;
    }
    return { df, dr, steps };
  }

  function dashOptions(piece, f, r) {
    return pawnPlus(piece).map(([df, dr]) => dashSteps(piece, f, r, [df, dr])).filter((lane) => lane.steps.length);
  }

  function aimDash(f, r) {
    if (aim.from) {
      const lane = (aim.lanes || []).find((item) => item.steps.some((sq) => sq.f === f && sq.r === r));
      if (lane) {
        runDash(aim.from.f, aim.from.r, false, [lane.df, lane.dr]);
        return;
      }
      if (f === aim.from.f && r === aim.from.r) {
        aim = { id: "dash" };
        selected = null;
        render();
        return;
      }
    }
    const piece = state.board[f] && state.board[f][r];
    if (!piece || piece.side !== state.turn || piece.type !== "pawn") return;
    const lanes = dashOptions(piece, f, r);
    if (!lanes.length) return;
    aim = { id: "dash", from: { f, r }, lanes };
    selected = { f, r };
    marks = [];
    render();
  }

  async function runDash(f, r, bot, dir) {
    const pawn = state.board[f] && state.board[f][r];
    if (!pawn || pawn.side !== state.turn || pawn.type !== "pawn") {
      if (bot) botUsed = false;
      return false;
    }
    const { df, dr, steps } = dashSteps(pawn, f, r, dir);
    if (!steps.length) {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    selected = null;
    marks = [];
    remember();
    const victims = [];
    steps.forEach((sq, i) => {
      const occ = state.board[sq.f][sq.r];
      const decoy = decoyAt(state, sq.f, sq.r);
      if (occ) {
        if (occ.side !== side) noteTake(side, occ.type, "Dash", occ.side);
        victims.push({ f: sq.f, r: sq.r, piece: { ...occ }, step: i + 1 });
        state.board[sq.f][sq.r] = null;
      } else if (decoy) {
        victims.push({
          f: sq.f,
          r: sq.r,
          piece: { side: decoy.side, type: decoy.type, uid: decoy.uid },
          step: i + 1,
        });
        state.decoys = state.decoys.filter((item) => item.uid !== decoy.uid);
      }
    });
    state.board[f][r] = null;
    pawn.moved = true;
    const end = steps[steps.length - 1];
    let placed = pawn;
    if (isPromo(pawn, end.f, end.r)) {
      placed = makePiece(side, "queen");
      placed.moved = true;
      placed.homeF = pawn.homeF;
      placed.homeR = pawn.homeR;
    }
    state.board[end.f][end.r] = placed;
    state.ep = null;
    const squares = [{ f, r }, ...steps];
    const wind = 320;
    const flight = Math.max(420, steps.length * 150);
    const parts = [{
      kind: "dash",
      piece: { ...pawn, type: "pawn" },
      squares,
      df,
      dr,
      hits: victims,
      wind,
      flight,
    }];
    victims.forEach((hit) => {
      parts.push({
        kind: "fade",
        f: hit.f,
        r: hit.r,
        piece: hit.piece,
        fx: "firework",
        hit: wind + (hit.step / steps.length) * flight,
        life: 520,
      });
    });
    sfx("riser");
    if (!reduceMotion) {
      const done = new Promise((resolve) => {
        anim = {
          t: 0,
          start: 0,
          dur: wind + flight + 620,
          hide: new Set([pawn.uid, placed.uid]),
          parts,
          onDone: () => {
            if (victims.length) sfx("sparkle");
            resolve();
          },
        };
      });
      wait(wind).then(() => {
        if (state) sfx("whoosh");
      });
      await done;
    } else if (victims.length) {
      victims.forEach((hit) => bursts.push({ f: hit.f, r: hit.r, t: performance.now(), kind: "firework", life: 520 }));
      sfx("sparkle");
    }
    closePower(side);
    return true;
  }

  function nearestEmpty(boardState, f, r, skipF, skipR) {
    let best = null;
    let bestD = 99;
    const span = boardState.board.length;
    for (let nf = 0; nf < span; nf += 1) {
      for (let nr = 0; nr < span; nr += 1) {
        if (nf === skipF && nr === skipR) continue;
        if (boardState.board[nf][nr] || holeAt(boardState, nf, nr) || decoyAt(boardState, nf, nr)) continue;
        const dist = Math.abs(nf - f) + Math.abs(nr - r);
        if (dist < bestD) {
          bestD = dist;
          best = { f: nf, r: nr };
        }
      }
    }
    return best;
  }

  function banishDest(piece, f, r) {
    if (piece.homeF == null || piece.homeR == null) return null;
    if (piece.homeF === f && piece.homeR === r) return null;
    const homeOpen = !state.board[piece.homeF][piece.homeR] && !holeAt(state, piece.homeF, piece.homeR) && !decoyAt(state, piece.homeF, piece.homeR);
    if (homeOpen) return { f: piece.homeF, r: piece.homeR };
    return nearestEmpty(state, piece.homeF, piece.homeR, f, r);
  }

  function aimPuppet(f, r) {
    if (aim.from) {
      const hit = (aim.moves || []).find((move) => move.toF === f && move.toR === r);
      if (hit) {
        runPuppet(hit, false);
        return;
      }
    }
    const piece = state.board[f] && state.board[f][r];
    if (!piece || piece.side === state.turn || piece.type !== "pawn") return;
    const ghost = cloneState(state);
    ghost.turn = piece.side;
    const moves = legalMoves(ghost).filter((move) => move.fromF === f && move.fromR === r && (!move.promo || move.promo === "queen"));
    aim = { id: "puppet", from: { f, r }, moves };
    selected = { f, r };
    marks = moves;
    render();
  }

  async function runPuppet(move, bot) {
    if (!move) {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    selected = null;
    follow = null;
    remember();
    noteMoveTakes(move, "Puppet");
    const picture = snapshot(move);
    applyCore(state, move);
    const landF = move.extra ? move.extra.f : move.toF;
    const landR = move.extra ? move.extra.r : move.toR;
    settleSquare(state, landF, landR);
    marks = [];
    sfx("blip");
    if (!reduceMotion) {
      await new Promise((resolve) => {
        picture.onDone = resolve;
        anim = picture;
      });
    }
    closePower(side);
    return true;
  }

  async function grantFeather(f, r, bot) {
    const piece = state.board[f] && state.board[f][r];
    if (!piece || piece.side !== state.turn) {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    remember();
    piece.feather = state.ply + 6;
    piece.featherAt = performance.now();
    sfx("blip");
    await wait(160);
    closePower(side);
    return true;
  }

  async function grantCurse(f, r, bot) {
    const piece = state.board[f] && state.board[f][r];
    if (!piece || piece.side === state.turn || piece.type === "king" || piece.type === "pawn") {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    const kinds = ["king", "pawn"];
    busy = true;
    aim = null;
    ghost = null;
    remember();
    piece.curse = { type: kinds[Math.floor(Math.random() * kinds.length)], until: state.ply + 5, at: performance.now() };
    sfx("blip");
    await wait(160);
    closePower(side);
    return true;
  }

  async function runBanish(f, r, bot) {
    const piece = state.board[f] && state.board[f][r];
    const dest = piece ? banishDest(piece, f, r) : null;
    if (!piece || piece.side === state.turn || piece.type === "king" || !dest) {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    remember();
    const shown = { ...piece };
    state.board[f][r] = null;
    state.board[dest.f][dest.r] = piece;
    piece.moved = true;
    const dist = Math.max(Math.abs(dest.f - f), Math.abs(dest.r - r), 1);
    const dur = Math.min(920, 380 + dist * 64);
    const keys = [
      { t: 0, f, r, style: "cast" },
      { t: reduceMotion ? 1 : dur, f: dest.f, r: dest.r, style: "cast" },
    ];
    sfx("whoosh");
    if (!reduceMotion) {
      await new Promise((resolve) => {
        anim = {
          t: 0,
          start: 0,
          dur: keys[keys.length - 1].t,
          hide: new Set([piece.uid]),
          parts: [{ kind: "slide", keys, piece: shown }],
          onDone: resolve,
        };
      });
    }
    settleSquare(state, dest.f, dest.r);
    closePower(side);
    return true;
  }

  async function runStorm(bot) {
    const side = state.turn;
    const pawns = [];
    eachPiece(state, (piece, f, r) => {
      if (piece.side === side && piece.type === "pawn" && !piece.frozen && !held(piece, state)) pawns.push({ piece, f, r });
    });
    pawns.sort((a, b) => {
      const [adf, adr] = pawnFace(a.piece);
      const [bdf, bdr] = pawnFace(b.piece);
      return (b.f * bdf + b.r * bdr) - (a.f * adf + a.r * adr);
    });
    const next = cloneState(state);
    const plan = [];
    pawns.forEach(({ f, r }) => {
      const piece = next.board[f][r];
      if (!piece) return;
      const [df, dr] = pawnFace(piece);
      const tf = f + df;
      const tr = r + dr;
      if (!onBoard(tf, tr) || bodyAt(next, tf, tr) || holeAt(next, tf, tr)) return;
      next.board[f][r] = null;
      lockPawn(piece, f, r, tf, tr);
      if (isPromo(piece, tf, tr)) {
        const queen = makePiece(side, "queen");
        queen.moved = true;
        queen.homeF = piece.homeF;
        queen.homeR = piece.homeR;
        next.board[tf][tr] = queen;
        plan.push({ fromF: f, fromR: r, toF: tf, toR: tr, piece: { ...piece, type: "pawn" }, hide: queen.uid });
      } else {
        piece.moved = true;
        next.board[tf][tr] = piece;
        plan.push({ fromF: f, fromR: r, toF: tf, toR: tr, piece, hide: piece.uid });
      }
    });
    plan.forEach((step) => settleSquare(next, step.toF, step.toR, false));
    if (!plan.length || inCheck(next, side) || !findKing(next, side)) {
      if (bot) botUsed = false;
      return false;
    }
    plan.forEach((step) => {
      const field = fieldAt(next, step.toF, step.toR);
      const key = `${step.toF},${step.toR}`;
      if (field && field.mines.has(key) && field.side && field.side !== step.piece.side) noteTake(field.side, step.piece.type, "Mine");
    });
    busy = true;
    aim = null;
    ghost = null;
    selected = null;
    marks = [];
    remember();
    state.board = next.board;
    state.mines = next.mines;
    const hide = new Set(plan.map((step) => step.hide));
    const parts = plan.map((step) => {
      const built = keysFor(step.piece, step.fromF, step.fromR, step.toF, step.toR);
      return { kind: "slide", keys: built.keys, piece: step.piece };
    });
    sfx("whoosh");
    if (!reduceMotion) {
      const dur = Math.max(360, ...parts.map((part) => part.keys[part.keys.length - 1].t));
      await new Promise((resolve) => {
        anim = { t: 0, start: 0, dur, hide, parts, wind: stepOf(side), onDone: resolve };
      });
    }
    closePower(side);
    return true;
  }

  function floodHitsKing(f, r, rot) {
    const box = floodBox(rot);
    for (let df = 0; df < box.w; df += 1) {
      for (let dr = 0; dr < box.h; dr += 1) {
        const piece = state.board[f + df] && state.board[f + df][r + dr];
        if (piece && piece.type === "king") return true;
      }
    }
    return false;
  }

  function drown(flood, live) {
    const box = floodBox(flood.rot);
    for (let df = 0; df < box.w; df += 1) {
      for (let dr = 0; dr < box.h; dr += 1) {
        const f = flood.f + df;
        const r = flood.r + dr;
        const piece = state.board[f] && state.board[f][r];
        if (piece) {
          if (live && flood.side && piece.side !== flood.side) noteTake(flood.side, piece.type, "Flood");
          state.board[f][r] = null;
        }
        if (live) bursts.push({ f, r, t: performance.now(), kind: "flood", life: 720 });
      }
    }
    state.decoys = (state.decoys || []).filter((decoy) => {
      const inside = decoy.f >= flood.f && decoy.f < flood.f + box.w && decoy.r >= flood.r && decoy.r < flood.r + box.h && state.ply < decoy.until;
      return !inside;
    });
    if (live) {
      sfx("whoosh");
      kick(280);
    }
  }

  function tickFloods(live) {
    if (!state) return;
    const keep = [];
    (state.floods || []).forEach((flood) => {
      if (flood.fresh) {
        flood.fresh = false;
        keep.push(flood);
        return;
      }
      if (flood.hidden > 0) {
        flood.hidden -= 1;
        if (flood.hidden === 0) {
          flood.warn = 2;
          if (live) sfx("riser");
        }
        keep.push(flood);
        return;
      }
      flood.warn -= 1;
      if (flood.warn > 0) {
        keep.push(flood);
        return;
      }
      drown(flood, live);
    });
    state.floods = keep;
    state.smokes = (state.smokes || []).filter((smoke) => state.ply < smoke.until);
  }

  async function floodScene() {
    sfx("whoosh");
    const fx = fxNode();
    if (!fx || reduceMotion) {
      await wait(16);
      return;
    }
    fx.hidden = false;
    fx.innerHTML = `<div class="flood-cast"></div>`;
    await wait(640);
    clearFx();
  }

  async function placeFlood(f, r, bot, rot) {
    const turned = seats > 2 && !!(rot != null ? rot : (aim && aim.rot));
    const box = floodBox(turned);
    if (f < 0 || r < 0 || f > boardN() - box.w || r > boardN() - box.h || floodHitsKing(f, r, turned)) {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    remember();
    const hidden = 1 + Math.floor(Math.random() * 6);
    state.floods.push({ f, r, side, hidden, warn: 0, fresh: true, rot: turned ? 1 : 0 });
    await floodScene();
    closePower(side);
    return true;
  }

  async function placeSmoke(f, r, bot) {
    if (f < 0 || r < 0 || f > boardN() - 2 || r > boardN() - 2) {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    remember();
    state.smokes.push({ f, r, side, until: state.ply + 6 });
    for (let df = 0; df < 2; df += 1) {
      for (let dr = 0; dr < 2; dr += 1) {
        bursts.push({ f: f + df, r: r + dr, t: performance.now(), kind: "poof", life: 520 });
      }
    }
    sfx("whoosh");
    await wait(280);
    closePower(side);
    return true;
  }

  function swapSafe(a, b) {
    const next = cloneState(state);
    const first = next.board[a.f][a.r];
    const second = next.board[b.f][b.r];
    if (!first || !second) return false;
    next.board[a.f][a.r] = second;
    next.board[b.f][b.r] = first;
    return !inCheck(next, state.turn);
  }

  async function runMisfile(from, to, bot) {
    const first = state.board[from.f] && state.board[from.f][from.r];
    const second = state.board[to.f] && state.board[to.f][to.r];
    if (!first || !second || first.side !== state.turn || second.side !== state.turn || first.type === "king" || second.type === "king" || (from.f === to.f && from.r === to.r) || !swapSafe(from, to)) {
      if (bot) botUsed = false;
      return false;
    }
    const side = state.turn;
    busy = true;
    aim = null;
    ghost = null;
    selected = null;
    marks = [];
    remember();
    const hide = new Set([first.uid, second.uid]);
    const dur = reduceMotion ? 1 : 860;
    const parts = [
      { kind: "swap", piece: { ...first }, fromF: from.f, fromR: from.r, toF: to.f, toR: to.r, t0: 0, t1: dur, bend: 1 },
      { kind: "swap", piece: { ...second }, fromF: to.f, fromR: to.r, toF: from.f, toR: from.r, t0: 0, t1: dur, bend: -1 },
    ];
    state.board[from.f][from.r] = second;
    state.board[to.f][to.r] = first;
    sfx("whoosh");
    if (!reduceMotion) {
      const mid = wait(400).then(() => sfx("pop"));
      await new Promise((resolve) => {
        anim = { t: 0, start: 0, dur, hide, parts, onDone: resolve };
      });
      await mid;
      sfx("chime");
    }
    closePower(side);
    return true;
  }

  async function grantCombo(f, r, bot) {
    const piece = state.board[f] && state.board[f][r];
    if (!piece || piece.side !== state.turn || (piece.type !== "pawn" && piece.type !== "knight") || piece.combo) {
      if (bot) botUsed = false;
      return false;
    }
    busy = true;
    aim = null;
    ghost = null;
    piece.combo = true;
    piece.comboLeft = 4;
    if (state.hands && state.hands[piece.side]) {
      state.hands[piece.side] = state.hands[piece.side].filter((id) => id !== "combo");
    }
    bursts.push({ f, r, t: performance.now(), kind: "glint", life: 480 });
    sfx("sparkle");
    await wait(180);
    busy = false;
    botUsed = false;
    render();
    if (bot && botTurn() && phase === "play") think = window.setTimeout(cpuPlay, 180);
    return true;
  }

  function takeAim(f, r) {
    if (!aim) return;
    if (aim.id === "mine") {
      placeMine(f, r, false);
      return;
    }
    if (aim.id === "hole") {
      placeHole(f, r, false);
      return;
    }
    if (aim.id === "boom") {
      fireBoom(f, r, false);
      return;
    }
    if (aim.id === "frost") {
      freezePiece(f, r, false);
      return;
    }
    if (aim.id === "snipe") fireSnipe(f, r, false);
    if (aim.id === "decoy") placeDecoy(f, r, false);
    if (aim.id === "gamble") runGamble(f, r, false);
    if (aim.id === "spark") launchSpark(f, r, false);
    if (aim.id === "dash") aimDash(f, r);
    if (aim.id === "puppet") aimPuppet(f, r);
    if (aim.id === "feather") grantFeather(f, r, false);
    if (aim.id === "curse") grantCurse(f, r, false);
    if (aim.id === "banish") runBanish(f, r, false);
    if (aim.id === "combo") grantCombo(f, r, false);
    if (aim.id === "flood") placeFlood(f, r, false);
    if (aim.id === "smoke") placeSmoke(f, r, false);
    if (aim.id === "misfile") {
      if (!aimLegal(f, r)) return;
      if (!aim.from) {
        aim = { id: "misfile", from: { f, r } };
        render();
        return;
      }
      if (aim.from.f === f && aim.from.r === r) {
        aim = { id: "misfile" };
        render();
        return;
      }
      runMisfile(aim.from, { f, r }, false);
    }
  }

  function armCard(id) {
    if (busy || anim || phase !== "play" || !state || state.result) return;
    if (botTurn()) return;
    const side = state.turn;
    if (!state.hands[side] || !state.hands[side].includes(id) || sealed(side)) return;
    if (id === "tess") {
      runTess(false);
      return;
    }
    if (id === "rewind") {
      if (!rewindOk()) return;
      runRewind(false);
      return;
    }
    if (id === "storm") {
      runStorm(false);
      return;
    }
    aim = aim && aim.id === id ? null : { id };
    ghost = null;
    render();
  }

  function botQueenLost() {
    if (!rewindOk()) return false;
    const snap = state.past[state.past.length - rewindSteps()];
    let then = 0;
    let now = 0;
    snap.board.forEach((col) => col.forEach((piece) => {
      if (piece && piece.side === state.turn && piece.type === "queen") then += 1;
    }));
    eachPiece(state, (piece) => {
      if (piece.side === state.turn && piece.type === "queen") now += 1;
    });
    return then > now;
  }

  function ownPawn(side) {
    let found = null;
    eachPiece(state, (piece, f, r) => {
      if (!found && piece.side === side && piece.type === "pawn") found = { f, r };
    });
    return found;
  }

  function sparkLane(side) {
    let best = null;
    eachPiece(state, (piece, f, r) => {
      if (piece.side !== side || piece.type !== "pawn") return;
      const [df, dr] = pawnFace(piece);
      let cf = f + df;
      let cr = r + dr;
      while (onBoard(cf, cr)) {
        const occ = bodyAt(state, cf, cr);
        if (occ) {
          if (occ.side !== side) {
            const value = VALUE[occ.type] || 1;
            if (!best || value > best.value) best = { f, r, value };
          }
          return;
        }
        cf += df;
        cr += dr;
      }
    });
    return best;
  }

  function dashLane(side) {
    let best = null;
    eachPiece(state, (piece, f, r) => {
      if (piece.side !== side || piece.type !== "pawn") return;
      dashOptions(piece, f, r).forEach((lane) => {
        let value = 0;
        let took = false;
        lane.steps.forEach((sq) => {
          const occ = state.board[sq.f][sq.r];
          if (!occ) return;
          const worth = VALUE[occ.type] || 1;
          if (occ.side === side) value -= worth;
          else {
            value += worth;
            took = true;
          }
        });
        if (!took || value <= 0) return;
        if (!best || value > best.value) best = { f, r, value, df: lane.df, dr: lane.dr };
      });
    });
    return best;
  }

  function emptyDecoySquare() {
    const bag = [];
    const span = boardN();
    for (let f = 0; f < span; f += 1) {
      for (let r = 0; r < span; r += 1) {
        if (!state.board[f][r] && !holeAt(state, f, r) && !decoyAt(state, f, r)) bag.push({ f, r });
      }
    }
    const band = Math.floor(span / 4);
    const mid = bag.filter((sq) => sq.f >= band && sq.f < span - band);
    const pool = mid.length ? mid : bag;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }

  function bestPiece(side, enemy, skipKing) {
    let best = null;
    eachPiece(state, (piece, f, r) => {
      if (enemy ? piece.side === side : piece.side !== side) return;
      if (skipKing && piece.type === "king") return;
      const value = VALUE[piece.type] || 0;
      if (!best || value > best.value) best = { f, r, piece, value };
    });
    return best;
  }

  function botPuppet() {
    let best = null;
    eachPiece(state, (piece, f, r) => {
      if (piece.side === state.turn || piece.type !== "pawn") return;
      const ghost = cloneState(state);
      ghost.turn = piece.side;
      legalMoves(ghost).filter((move) => move.fromF === f && move.fromR === r && (!move.promo || move.promo === "queen")).forEach((move) => {
        const gain = captureGain(state, move);
        if (!best || gain > best.gain) best = { move, gain };
      });
    });
    return best ? best.move : null;
  }

  function botComboPiece() {
    const moves = legalMoves(state);
    let readyKnight = null;
    let readyPawn = null;
    let anyKnight = null;
    let anyPawn = null;
    eachPiece(state, (piece, f, r) => {
      if (piece.side !== state.turn || piece.combo) return;
      if (piece.type !== "knight" && piece.type !== "pawn") return;
      const ready = moves.some((move) => move.fromF === f && move.fromR === r && captureGain(state, move) > 0);
      if (piece.type === "knight") {
        if (!anyKnight) anyKnight = { f, r };
        if (ready && !readyKnight) readyKnight = { f, r };
      } else {
        if (!anyPawn) anyPawn = { f, r };
        if (ready && !readyPawn) readyPawn = { f, r };
      }
    });
    return readyKnight || readyPawn || anyKnight || anyPawn;
  }

  function bestFloodOrigin() {
    let best = null;
    const span = boardN();
    const shapes = seats > 2 ? [0, 1] : [0];
    shapes.forEach((rot) => {
      const box = floodBox(rot);
      for (let f = 0; f <= span - box.w; f += 1) {
        for (let r = 0; r <= span - box.h; r += 1) {
          let enemies = 0;
          let friends = 0;
          let king = false;
          for (let df = 0; df < box.w; df += 1) {
            for (let dr = 0; dr < box.h; dr += 1) {
              const piece = state.board[f + df][r + dr];
              if (!piece) continue;
              if (piece.type === "king") king = true;
              else if (piece.side === state.turn) friends += VALUE[piece.type] || 1;
              else enemies += VALUE[piece.type] || 1;
            }
          }
          if (king || enemies <= 0) continue;
          const score = enemies - friends * 2;
          if (!best || score > best.score) best = { f, r, rot, score };
        }
      }
    });
    return best;
  }

  function botSmokeSquare() {
    let piece = null;
    eachPiece(state, (item, f, r) => {
      if (item.side !== state.turn || item.type === "king") return;
      const value = VALUE[item.type] || 0;
      if (!piece || value > piece.value) piece = { f, r, value };
    });
    if (!piece) return null;
    return { f: Math.min(piece.f, boardN() - 2), r: Math.min(piece.r, boardN() - 2) };
  }

  function botMisfile() {
    const ours = [];
    eachPiece(state, (piece, f, r) => {
      if (piece.side !== state.turn || piece.type === "king") return;
      ours.push({ f, r, attacked: enemyHits(state, f, r, state.turn) });
    });
    const hot = ours.filter((item) => item.attacked);
    const cool = ours.filter((item) => !item.attacked);
    for (let i = 0; i < hot.length; i += 1) {
      for (let j = 0; j < cool.length; j += 1) {
        if (swapSafe(hot[i], cool[j])) return [hot[i], cool[j]];
      }
    }
    return null;
  }

  function tryBotPower() {
    if (!state.hands || !state.hands[state.turn] || sealed(state.turn)) return false;
    const hand = state.hands[state.turn];
    if (hand.includes("combo")) {
      const target = botComboPiece();
      if (target) {
        state.board[target.f][target.r].combo = true;
        state.board[target.f][target.r].comboLeft = 4;
        hand.splice(hand.indexOf("combo"), 1);
        bursts.push({ f: target.f, r: target.r, t: performance.now(), kind: "poof", life: 420 });
        sfx("sparkle");
      }
    }
    const foes = [];
    eachPiece(state, (piece, f, r) => {
      if (piece.side !== state.turn) foes.push({ piece, f, r });
    });
    const ranked = foes.filter((item) => item.piece.type !== "king").sort((a, b) => (VALUE[b.piece.type] || 0) - (VALUE[a.piece.type] || 0));
    const pawn = foes.find((item) => item.piece.type === "pawn");
    const streak = hand.includes("dash") ? dashLane(state.turn) : null;
    if (streak && streak.value >= 9) {
      botUsed = true;
      runDash(streak.f, streak.r, true, [streak.df, streak.dr]);
      return true;
    }
    if (hand.includes("snipe") && ranked[0]) {
      botUsed = true;
      fireSnipe(ranked[0].f, ranked[0].r, true);
      return true;
    }
    if (hand.includes("boom") && pawn) {
      botUsed = true;
      fireBoom(pawn.f, pawn.r, true);
      return true;
    }
    if (hand.includes("flood")) {
      const spot = bestFloodOrigin();
      if (spot) {
        botUsed = true;
        placeFlood(spot.f, spot.r, true, spot.rot);
        return true;
      }
    }
    if (streak) {
      botUsed = true;
      runDash(streak.f, streak.r, true, [streak.df, streak.dr]);
      return true;
    }
    const lane = hand.includes("spark") ? sparkLane(state.turn) : null;
    if (lane) {
      botUsed = true;
      launchSpark(lane.f, lane.r, true);
      return true;
    }
    if (hand.includes("banish")) {
      let foe = null;
      eachPiece(state, (piece, f, r) => {
        if (piece.side === state.turn || piece.type === "king" || !banishDest(piece, f, r)) return;
        const value = VALUE[piece.type] || 0;
        if (!foe || value > foe.value) foe = { f, r, value };
      });
      if (foe) {
        botUsed = true;
        runBanish(foe.f, foe.r, true);
        return true;
      }
    }
    if (hand.includes("puppet")) {
      const move = botPuppet();
      if (move) {
        botUsed = true;
        runPuppet(move, true);
        return true;
      }
    }
    if (hand.includes("frost") && ranked[0]) {
      botUsed = true;
      freezePiece(ranked[0].f, ranked[0].r, true);
      return true;
    }
    if (hand.includes("curse")) {
      const foe = ranked.find((item) => item.piece.type !== "pawn");
      if (foe) {
        botUsed = true;
        grantCurse(foe.f, foe.r, true);
        return true;
      }
    }
    if (hand.includes("rewind") && botQueenLost()) {
      botUsed = true;
      runRewind(true);
      return true;
    }
    if (hand.includes("gamble")) {
      const own = ownPawn(state.turn);
      if (own) {
        botUsed = true;
        runGamble(own.f, own.r, true);
        return true;
      }
    }
    if (hand.includes("feather")) {
      const own = bestPiece(state.turn, false, true) || bestPiece(state.turn, false, false);
      if (own) {
        botUsed = true;
        grantFeather(own.f, own.r, true);
        return true;
      }
    }
    if (hand.includes("misfile")) {
      const pair = botMisfile();
      if (pair) {
        botUsed = true;
        runMisfile(pair[0], pair[1], true);
        return true;
      }
    }
    if (hand.includes("storm") && ownPawn(state.turn)) {
      botUsed = true;
      runStorm(true);
      if (botUsed) return true;
    }
    if (hand.includes("decoy")) {
      const spot = emptyDecoySquare();
      if (spot) {
        botUsed = true;
        placeDecoy(spot.f, spot.r, true);
        return true;
      }
    }
    if (hand.includes("smoke")) {
      const spot = botSmokeSquare();
      if (spot) {
        botUsed = true;
        placeSmoke(spot.f, spot.r, true);
        return true;
      }
    }
    if (hand.includes("mine")) {
      botUsed = true;
      placeMine(2, 2, true);
      return true;
    }
    if (hand.includes("hole")) {
      botUsed = true;
      placeHole(3, 3, true);
      return true;
    }
    if (hand.includes("tess")) {
      botUsed = true;
      runTess(true);
      return true;
    }
    return false;
  }

  function mountWheel(rotor, slices) {
    const n = slices.length;
    const slice = 360 / n;
    const stops = slices.map((_, i) => {
      const color = i % 2 ? "#5c3a22" : "#e6d3a8";
      return `${color} ${i * slice}deg ${(i + 1) * slice}deg`;
    }).join(", ");
    rotor.style.background = `conic-gradient(from ${-slice / 2}deg, ${stops})`;
    rotor.innerHTML = slices.map((trio, i) => `
      <div class="wheel-slice${i % 2 ? " is-dark" : ""}" style="transform: rotate(${i * slice}deg)">
        <div class="wheel-icons">${trio.map((id) => `<span>${glyph(id)}</span>`).join("")}</div>
      </div>`).join("") + `<div class="wheel-cap"></div>`;
  }

  function wheelSlices(winner, slices) {
    const list = slices.slice();
    const win = Math.floor(Math.random() * list.length);
    list[win] = winner.slice();
    return { slices: list, win };
  }

  function spinRotor(rotor, n, win, turns) {
    return new Promise((resolve) => {
      const slice = 360 / n;
      const current = rotor._deg || 0;
      const targetMod = (((-win * slice) % 360) + 360) % 360;
      const curMod = ((current % 360) + 360) % 360;
      let delta = targetMod - curMod;
      if (delta < 12) delta += 360;
      const next = current + turns * 360 + delta;
      rotor._deg = next;
      if (reduceMotion) {
        rotor.style.transition = "none";
        rotor.style.transform = `rotate(${next}deg)`;
        resolve();
        return;
      }
      let done = false;
      const finish = (event) => {
        if (event && event.target !== rotor) return;
        if (done) return;
        done = true;
        rotor.removeEventListener("transitionend", finish);
        resolve();
      };
      rotor.addEventListener("transitionend", finish);
      window.requestAnimationFrame(() => {
        rotor.style.transition = "transform 3.15s cubic-bezier(0.12, 0.8, 0.08, 1)";
        rotor.style.transform = `rotate(${next}deg)`;
      });
      window.setTimeout(finish, 3600);
    });
  }

  function revealSpin(gen, ids) {
    return new Promise((resolve) => {
      if (gen !== wheelGen) {
        resolve();
        return;
      }
      const stage = document.createElement("div");
      stage.className = "spin-reveal";
      stage.innerHTML = `<div class="spin-reveal-row">${ids.map((id, i) => `<article class="power-card spin-card" style="--i:${i}"><span class="pow-seal">${glyph(id)}</span><strong>${POWER[id].name}</strong></article>`).join("")}</div><p class="spin-reveal-hint">Click to continue</p>`;
      rootEl.appendChild(stage);
      let settled = false;
      let timer = 0;
      const finish = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        if (!stage.isConnected || gen !== wheelGen || reduceMotion) {
          stage.remove();
          resolve();
          return;
        }
        stage.classList.add("is-out");
        let closed = false;
        const done = (event) => {
          if (event && (event.target !== stage || event.animationName !== "spin-reveal-out")) return;
          if (closed) return;
          closed = true;
          stage.remove();
          resolve();
        };
        stage.addEventListener("animationend", done);
        window.setTimeout(done, 520);
      };
      stage.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        const back = [...document.elementsFromPoint(event.clientX, event.clientY)].find((node) => node.classList && node.classList.contains("chess-back"));
        if (back) back.click();
        finish();
      });
      timer = window.setTimeout(finish, 5000);
    });
  }

  function showCount() {
    window.clearTimeout(think);
    phase = "count";
    wheelGen += 1;
    aim = null;
    ghost = null;
    busy = false;
    const cpu = mode === "cpu";
    const swatch = (sides) => sides.map((side) => `<i class="seat-dot seat-${side}"></i>`).join("");
    ui.innerHTML = `
      <section class="chess-panel">
        <button type="button" class="chess-back" data-act="menu">Back</button>
        <p class="chess-kicker">${cpu ? "Versus computer" : "Local"}</p>
        <h2>${cpu ? "How many bots?" : "How many players?"}</h2>
        <p>${cpu ? "You play White. Each bot has its own color." : "Each player has a color. White moves first."}</p>
        <button type="button" class="chess-go" data-act="seats" data-seats="2">${swatch(cpu ? ["w", "b"] : ["w", "b"])}<span>${cpu ? "1 bot" : "2 players"}</span></button>
        <button type="button" class="chess-go" data-act="seats" data-seats="3">${swatch(cpu ? ["w", "b", "r"] : ["w", "b", "r"])}<span>${cpu ? "2 bots" : "3 players"}</span></button>
        <button type="button" class="chess-go" data-act="seats" data-seats="4">${swatch(["w", "b", "r", "u"])}<span>${cpu ? "3 bots" : "4 players"}</span></button>
      </section>`;
    dressRings();
  }

  function showModes() {
    window.clearTimeout(think);
    phase = "mode";
    wheelGen += 1;
    aim = null;
    ghost = null;
    busy = false;
    ui.innerHTML = `
      <section class="chess-panel">
        <button type="button" class="chess-back" data-act="count-back">Back</button>
        <h2>Which powers?</h2>
        <p>Normal spins the wheel and keeps six powers. All abilities skips the wheel. Every power can be drawn.</p>
        <button type="button" class="chess-go" data-act="mode-normal">Normal</button>
        <button type="button" class="chess-go chess-ghost" data-act="mode-all">All abilities</button>
      </section>`;
    dressRings();
  }

  function startWheel() {
    window.clearTimeout(think);
    phase = "wheel";
    aim = null;
    ghost = null;
    busy = true;
    const gen = (wheelGen += 1);
    const first = pickWeighted(POWER_IDS, 3);
    const rest = POWER_IDS.filter((id) => !first.includes(id));
    const second = pickWeighted(rest, 3);
    poolPick = first.concat(second);
    ui.innerHTML = `
      <section class="chess-panel wheel-panel">
        <button type="button" class="chess-back" data-act="menu">Back</button>
        <p class="chess-kicker">The six powers</p>
        <h2>Spin</h2>
        <div class="wheel-stage">
          <div class="wheel-pointer"></div>
          <div class="wheel-rotor"></div>
        </div>
        <p class="wheel-read" data-read>The wheel is choosing.</p>
      </section>`;
    runSpins(gen, ui.querySelector(".wheel-rotor"), ui.querySelector("[data-read]"), first, second, rest);
  }

  async function runSpins(gen, rotor, read, first, second, rest) {
    const decoys = [];
    while (decoys.length < 7) decoys.push(pickWeighted(POWER_IDS, 3));
    const firstPack = wheelSlices(first, decoys);
    mountWheel(rotor, firstPack.slices);
    read.textContent = "First spin";
    await spinRotor(rotor, firstPack.slices.length, firstPack.win, 2);
    if (gen !== wheelGen) return;
    read.textContent = first.map((id) => POWER[id].name).join(" · ");
    await revealSpin(gen, first);
    if (gen !== wheelGen) return;
    const options = [];
    while (options.length < 7) options.push(pickWeighted(rest, 3));
    const secondPack = wheelSlices(second, options);
    rotor._deg = 0;
    rotor.style.transition = "none";
    rotor.style.transform = "rotate(0deg)";
    mountWheel(rotor, secondPack.slices);
    void rotor.offsetWidth;
    read.textContent = "Second spin";
    await spinRotor(rotor, secondPack.slices.length, secondPack.win, 2);
    if (gen !== wheelGen || phase !== "wheel") return;
    read.textContent = poolPick.map((id) => POWER[id].name).join(" · ");
    await revealSpin(gen, second);
    if (gen !== wheelGen || phase !== "wheel") return;
    busy = false;
    beginMatch();
  }

  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    if (event.key !== "r" && event.key !== "R") return;
    if (phase !== "play" || busy || seats < 3 || !aim || aim.id !== "flood") return;
    event.preventDefault();
    aim.rot = aim.rot ? 0 : 1;
    sfx("blip");
  });

  rootEl.addEventListener("contextmenu", (event) => {
    const card = event.target.closest(".power-card");
    if (!card && !detailId) return;
    event.preventDefault();
    detailId = detailId ? null : card.dataset.id;
    render();
  });

  ui.addEventListener("click", (event) => {
    const act = event.target.closest("[data-act]");
    if (!act) return;
    if (act.dataset.act === "close") {
      running = false;
      wheelGen += 1;
      wipeGen += 1;
      clearFaceoff();
      busy = false;
      window.clearTimeout(think);
      clearDrawTimers();
      finale = null;
      rootEl.hidden = true;
      document.body.style.overflow = "";
      phase = "menu";
      return;
    }
    if (act.dataset.act === "menu") {
      wheelGen += 1;
      wipeGen += 1;
      clearFaceoff();
      busy = false;
      window.clearTimeout(think);
      clearDrawTimers();
      finale = null;
      phase = "menu";
      state = null;
      kitW = null;
      kitB = null;
      selected = null;
      follow = null;
      promo = null;
      marks = [];
      rulesOpen = false;
      render();
      return;
    }
    if (act.dataset.act === "pvp" || act.dataset.act === "cpu") {
      mode = act.dataset.act;
      burstFrom(act);
      showCount();
      arrive();
      return;
    }
    if (act.dataset.act === "count-back") {
      burstFrom(act);
      showCount();
      return;
    }
    if (act.dataset.act === "seats") {
      seats = Number(act.dataset.seats) || 2;
      if (seats < 2) seats = 2;
      if (seats > 4) seats = 4;
      burstFrom(act);
      showModes();
      arrive();
      return;
    }
    if (act.dataset.act === "mode-normal") {
      burstFrom(act);
      startWheel();
      return;
    }
    if (act.dataset.act === "mode-all") {
      burstFrom(act);
      poolPick = POWER_IDS.slice();
      beginMatch();
      return;
    }
    if (act.dataset.act === "card") {
      armCard(act.dataset.id);
      return;
    }
    if (act.dataset.act === "rules") {
      rulesOpen = !rulesOpen;
      render();
      return;
    }
    if (act.dataset.act === "promo-cancel") {
      promo = null;
      render();
      return;
    }
    if (act.dataset.act === "promo") {
      const move = promo && promo.choices.find((choice) => choice.promo === act.dataset.type);
      if (move) playMove(move);
      return;
    }
    if (act.dataset.act === "draw") {
      pressDraw();
      return;
    }
    if (act.dataset.act === "resign") {
      if (canPact()) resignSide(state.turn);
      return;
    }
    if (act.dataset.act === "rematch") {
      burstFrom(act);
      showModes();
      return;
    }
  });

  function squareAt(event) {
    const rect = canvas.getBoundingClientRect();
    const lay = layout();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    return { f: Math.floor((x - lay.ox) / lay.cell), r: (lay.ranks - 1) - Math.floor((y - lay.oy) / lay.cell) };
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (phase !== "play" || busy) return;
    try { audioCtx = audioCtx || new AudioContext(); audioCtx.resume(); } catch (err) { /* ignore */ }
    const hit = squareAt(event);
    const f = hit.f;
    const r = hit.r;
    if (!onBoard(f, r)) {
      selected = null;
      follow = null;
      marks = [];
      syncHud();
      return;
    }
    onSquare(f, r);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!aim || phase !== "play") return;
    const hit = squareAt(event);
    if (!onBoard(hit.f, hit.r)) {
      ghost = null;
      return;
    }
    ghost = hit;
  });

  window.addEventListener("resize", () => {
    fit();
    if (promo) render();
  });
  dressRings();
  openButton.addEventListener("click", () => {
    if (openButton.hidden) return;
    burstFrom(openButton);
    rootEl.hidden = false;
    document.body.style.overflow = "hidden";
    phase = "menu";
    state = null;
    const startLoop = !loopOn;
    running = true;
    loopOn = true;
    fit();
    render();
    arrive();
    if (startLoop) requestAnimationFrame(loop);
  });
})();
