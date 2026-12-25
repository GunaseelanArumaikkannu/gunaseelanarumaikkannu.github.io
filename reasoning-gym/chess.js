/* Chess for Reasoning gym: the rules, a small computer player, and board drawing.
   Squares are 0x88 indexes (rank * 16 + file, a1 = 0). White pieces are positive, Black negative:
   1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king. The side to move is 1 or -1. */
(function (root) {
  const NAME = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], PTS = [0, 1, 3, 3, 5, 9, 0], LET = '.PNBRQK';
  const KN = [31, 33, 14, 18, -31, -33, -14, -18], DI = [15, 17, -15, -17], ST = [16, -16, 1, -1], AL = DI.concat(ST);
  const sq = s => (s.charCodeAt(1) - 49) * 16 + s.charCodeAt(0) - 97;
  const sn = i => 'abcdefgh'[i & 7] + ((i >> 4) + 1);
  const SQ = []; for (let i = 0; i < 128; i++) if (!(i & 0x88)) SQ.push(i);

  /* ---------- positions ---------- */
  // c: castling rights (1 White short, 2 White long, 4 Black short, 8 Black long); ep: en passant square or -1; h: moves since a capture or pawn move
  function parse(fen) {
    const [bd, t, c, ep, h, n] = fen.split(' '), p = { b: new Int8Array(128), t: t === 'b' ? -1 : 1, c: 0, ep: -1, h: +h || 0, n: +n || 1, k: [-1, -1], st: [] };
    let r = 7, f = 0;
    for (const ch of bd) {
      if (ch === '/') { r--; f = 0; } else if (ch >= '1' && ch <= '8') f += +ch;
      else { const v = LET.indexOf(ch.toUpperCase()), s = ch < 'a' ? 1 : -1; p.b[r * 16 + f] = v * s; if (v === 6) p.k[s > 0 ? 0 : 1] = r * 16 + f; f++; }
    }
    if (c) for (const ch of c) p.c |= { K: 1, Q: 2, k: 4, q: 8 }[ch] || 0;
    if (ep && ep !== '-') p.ep = sq(ep);
    return p;
  }
  function place(p) {
    let o = '';
    for (let r = 7; r >= 0; r--) {
      let e = 0;
      for (let f = 0; f < 8; f++) { const v = p.b[r * 16 + f]; if (!v) { e++; continue; } if (e) o += e; e = 0; const ch = LET[Math.abs(v)]; o += v > 0 ? ch : ch.toLowerCase(); }
      if (e) o += e; if (r) o += '/';
    }
    return o;
  }
  const rights = p => (p.c & 1 ? 'K' : '') + (p.c & 2 ? 'Q' : '') + (p.c & 4 ? 'k' : '') + (p.c & 8 ? 'q' : '') || '-';
  const fen = p => `${place(p)} ${p.t > 0 ? 'w' : 'b'} ${rights(p)} ${p.ep >= 0 ? sn(p.ep) : '-'} ${p.h} ${p.n}`;
  // What has to match for a position to count as repeated.
  const key = p => `${place(p)}${p.t}${p.c}${p.ep >= 0 && legal(p).some(m => m >> 17 & 1) ? p.ep : ''}`;
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  function hit(p, s, by) { // is square s attacked by side `by`?
    const b = p.b;
    for (const d of [15, 17]) { const x = s - by * d; if (!(x & 0x88) && b[x] === by) return true; }
    for (const d of KN) { const x = s + d; if (!(x & 0x88) && b[x] === 2 * by) return true; }
    for (let i = 0; i < 8; i++) {
      const d = AL[i]; let x = s + d;
      if (!(x & 0x88) && b[x] === 6 * by) return true;
      while (!(x & 0x88)) { const v = b[x]; if (v) { if (v === 5 * by || v === (i < 4 ? 3 : 4) * by) return true; break; } x += d; }
    }
    return false;
  }
  // Every square holding a piece of side `by` that attacks s.
  function attackers(p, s, by) {
    const out = [], b = p.b;
    for (const d of [15, 17]) { const x = s - by * d; if (!(x & 0x88) && b[x] === by) out.push(x); }
    for (const d of KN) { const x = s + d; if (!(x & 0x88) && b[x] === 2 * by) out.push(x); }
    for (let i = 0; i < 8; i++) for (let x = s + AL[i], n = 1; !(x & 0x88); x += AL[i], n++) { const v = b[x] * by; if (!v) continue; if ((n === 1 && v === 6) || v === 5 || v === (i < 4 ? 3 : 4)) out.push(x); break; }
    return out;
  }
  const inCheck = (p, t = p.t) => hit(p, p.k[t > 0 ? 0 : 1], -t);

  /* ---------- moves: from | to << 7 | promotion << 14 | flag << 17 (1 en passant, 2 castling, 4 double step) ---------- */
  const mk = (f, t, pr = 0, fl = 0) => f | t << 7 | pr << 14 | fl << 17;
  const from = m => m & 127, to = m => m >> 7 & 127, promo = m => m >> 14 & 7;
  function pseudo(p, caps) {
    const { b, t } = p, out = [];
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const v = b[s] * t; if (v <= 0) continue;
      if (v === 1) {
        const last = t > 0 ? 7 : 0, add = (x, fl) => { if (x >> 4 === last) { out.push(mk(s, x, 5)); if (!caps) out.push(mk(s, x, 4), mk(s, x, 3), mk(s, x, 2)); } else out.push(mk(s, x, 0, fl)); };
        const u = s + 16 * t;
        if (!b[u]) { if (!caps || u >> 4 === last) add(u, 0); if (!caps && s >> 4 === (t > 0 ? 1 : 6) && !b[u + 16 * t]) add(u + 16 * t, 4); }
        for (const d of [15, 17]) { const x = s + d * t; if (x & 0x88) continue; if (b[x] * t < 0) add(x, 0); else if (x === p.ep) add(x, 1); }
      } else if (v === 2 || v === 6) {
        for (const d of v === 2 ? KN : AL) { const x = s + d; if (!(x & 0x88) && (caps ? b[x] * t < 0 : b[x] * t <= 0)) out.push(mk(s, x)); }
        if (v === 6 && !caps) {
          const [sh, lo] = t > 0 ? [1, 2] : [4, 8];
          if (p.c & sh && !b[s + 1] && !b[s + 2] && !hit(p, s, -t) && !hit(p, s + 1, -t)) out.push(mk(s, s + 2, 0, 2));
          if (p.c & lo && !b[s - 1] && !b[s - 2] && !b[s - 3] && !hit(p, s, -t) && !hit(p, s - 1, -t)) out.push(mk(s, s - 2, 0, 2));
        }
      } else {
        for (let i = v === 4 ? 4 : 0, n = v === 3 ? 4 : 8; i < n; i++) for (let x = s + AL[i]; !(x & 0x88); x += AL[i]) { if (!b[x]) { if (!caps) out.push(mk(s, x)); continue; } if (b[x] * t < 0) out.push(mk(s, x)); break; }
      }
    }
    return out;
  }
  const KEEP = new Uint8Array(128).fill(15); KEEP[0] = 13; KEEP[4] = 12; KEEP[7] = 14; KEEP[112] = 7; KEEP[116] = 3; KEEP[119] = 11;
  function play(p, m) {
    const b = p.b, f = from(m), x = to(m), fl = m >> 17, t = p.t, v = b[f], cs = fl === 1 ? x - 16 * t : x, cap = b[cs];
    p.st.push([m, v, cap, cs, p.c, p.ep, p.h]);
    b[f] = 0; b[cs] = 0; b[x] = promo(m) ? promo(m) * t : v;
    if (fl === 2) { const lo = x < f; b[lo ? x - 2 : x + 1] = 0; b[lo ? x + 1 : x - 1] = 4 * t; }
    if (v === 6 * t) p.k[t > 0 ? 0 : 1] = x;
    p.c &= KEEP[f] & KEEP[x]; p.ep = fl === 4 ? f + 16 * t : -1; p.h = cap || v === t ? 0 : p.h + 1; if (t < 0) p.n++; p.t = -t;
  }
  function undo(p) {
    const [m, v, cap, cs, c, ep, h] = p.st.pop(), b = p.b, f = from(m), x = to(m), t = -p.t;
    if (m >> 17 === 2) { const lo = x < f; b[lo ? x + 1 : x - 1] = 0; b[lo ? x - 2 : x + 1] = 4 * t; }
    b[x] = 0; b[cs] = cap; b[f] = v; if (v === 6 * t) p.k[t > 0 ? 0 : 1] = f;
    p.c = c; p.ep = ep; p.h = h; p.t = t; if (t < 0) p.n--;
  }
  function legal(p, caps) { const t = p.t; return pseudo(p, caps).filter(m => { play(p, m); const ok = !inCheck(p, t); undo(p); return ok; }); }
  const uci = m => sn(from(m)) + sn(to(m)) + (promo(m) ? LET[promo(m)].toLowerCase() : '');
  const find = (p, u) => legal(p).find(m => uci(m) === u);
  const isMate = p => inCheck(p) && !legal(p).length;
  const matesIn1 = p => legal(p).filter(m => { play(p, m); const ok = isMate(p); undo(p); return ok; });
  const material = p => SQ.reduce((a, s) => a + Math.sign(p.b[s]) * PTS[Math.abs(p.b[s])], 0);
  function bare(p) { // not enough material left for anyone to give mate
    const m = SQ.filter(s => p.b[s] && Math.abs(p.b[s]) !== 6);
    if (m.some(s => ![2, 3].includes(Math.abs(p.b[s])))) return false;
    return m.length < 2 || (m.every(s => Math.abs(p.b[s]) === 3) && new Set(m.map(s => (s >> 4) + s & 1)).size === 1);
  }

  /* ---------- names for moves ---------- */
  const twins = (p, m, list) => (list || legal(p)).filter(x => to(x) === to(m) && from(x) !== from(m) && p.b[from(x)] === p.b[from(m)]);
  function words(p, m) { // "Knight takes e5"
    const f = from(m), x = to(m), v = Math.abs(p.b[f]), n = NAME[v][0].toUpperCase() + NAME[v].slice(1);
    if (m >> 17 === 2) return x > f ? 'Castle kingside' : 'Castle queenside';
    return n + (twins(p, m).length ? ` on ${sn(f)}` : '') + (p.b[x] || m >> 17 === 1 ? ' takes ' : ' to ') + sn(x) + (promo(m) ? `, becoming a ${NAME[promo(m)]}` : '');
  }
  function san(p, m) { // "Nxe5+"
    const f = from(m), x = to(m), v = Math.abs(p.b[f]), cap = p.b[x] || m >> 17 === 1; let o;
    if (m >> 17 === 2) o = x > f ? 'O-O' : 'O-O-O';
    else if (v === 1) o = (cap ? sn(f)[0] + 'x' : '') + sn(x) + (promo(m) ? '=' + LET[promo(m)] : '');
    else { const tw = twins(p, m); o = LET[v] + (!tw.length ? '' : tw.every(y => (from(y) & 7) !== (f & 7)) ? sn(f)[0] : tw.every(y => from(y) >> 4 !== f >> 4) ? sn(f)[1] : sn(f)) + (cap ? 'x' : '') + sn(x); }
    play(p, m); const ck = inCheck(p); o += ck ? (legal(p).length ? '+' : '#') : ''; undo(p);
    return o;
  }

  /* ---------- the computer player: iterative deepening alpha-beta with a capture search at the end ---------- */
  const VAL = [0, 100, 320, 330, 500, 900, 0], INF = 1e6, MATE = 1e5;
  const PST = [[], [], [], [], [], [], [], []]; // bonus by piece and square, seen from White; 7 is the king in an endgame
  for (let s = 0; s < 128; s++) {
    const f = s & 7, r = s >> 4 & 7, cf = 3.5 - Math.abs(f - 3.5), cr = 3.5 - Math.abs(r - 3.5), c = cf + cr;
    PST[1][s] = [0, 0, 4, 10, 20, 40, 75, 0][r] + (r > 1 && r < 5 ? cf * 5 - 4 : 0) - (r === 1 && cf === 3 ? 14 : 0);
    PST[2][s] = c * 9 - 32 - (r === 0 ? 8 : 0);
    PST[3][s] = c * 5 - 14 - (r === 0 ? 10 : 0);
    PST[4][s] = (r === 6 ? 16 : 0) + cf * 2 - 3;
    PST[5][s] = c * 2 - 7 - (r > 1 && r < 5 ? 0 : 1);
    PST[6][s] = r === 0 ? (f === 6 || f === 2 ? 32 : f === 3 || f === 4 || f === 5 ? -4 : 18) : -18 * r;
    PST[7][s] = c * 9 - 28;
  }
  function evaluate(p) {
    const b = p.b; let e = 0, big = 0, wb = 0, bb = 0; const wp = [0, 0, 0, 0, 0, 0, 0, 0], bp = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const v = b[s]; if (!v || v === 6 || v === -6) continue;
      if (v > 0) { e += VAL[v] + PST[v][s]; if (v > 1) big += VAL[v]; if (v === 3) wb++; if (v === 1) wp[s & 7]++; if (v === 4 && !wp[s & 7]) e += 8; }
      else { e -= VAL[-v] + PST[-v][s ^ 112]; if (v < -1) big += VAL[-v]; if (v === -3) bb++; if (v === -1) bp[s & 7]++; }
    }
    for (let f = 0; f < 8; f++) { if (wp[f] > 1) e -= 14 * (wp[f] - 1); if (bp[f] > 1) e += 14 * (bp[f] - 1); }
    if (wb > 1) e += 30; if (bb > 1) e -= 30;
    const kt = big < 2700 ? 7 : 6; e += PST[kt][p.k[0]] - PST[kt][p.k[1] ^ 112];
    if (big < 2700 && Math.abs(e) > 350) { // winning an endgame: drive the losing king to the edge and bring ours closer
      const s = Math.sign(e), l = p.k[s > 0 ? 1 : 0], w = p.k[s > 0 ? 0 : 1], d = Math.abs((l & 7) - (w & 7)) + Math.abs((l >> 4) - (w >> 4));
      e += s * (Math.max(Math.abs((l & 7) - 3.5), Math.abs((l >> 4) - 3.5)) * 12 + (14 - d) * 5);
    }
    return Math.round(e) * p.t;
  }
  let dead = 0, nodes = 0, KL = [], HI = new Int32Array(128 * 128);
  const gain = (p, m) => { const c = m >> 17 === 1 ? 1 : Math.abs(p.b[to(m)]); return c || promo(m) ? VAL[c] * 10 + VAL[promo(m)] * 10 - VAL[Math.abs(p.b[from(m)])] / 10 + 1e6 : 0; };
  function order(p, ms, ply, first) {
    const k = KL[ply] || 0, sc = new Map();
    for (const m of ms) sc.set(m, m === first ? 1e9 : gain(p, m) || (m === k ? 5e5 : HI[m & 16383]));
    return ms.sort((a, b) => sc.get(b) - sc.get(a));
  }
  const tick = () => { if (!(++nodes & 1023) && dead && Date.now() > dead) throw tick; };
  function quiet(p, a, b, ply) {
    tick();
    const ck = ply < 40 && inCheck(p);
    if (!ck) { const e = evaluate(p); if (e >= b) return e; if (e > a) a = e; if (ply >= 40) return a; }
    const t = p.t; let any = false;
    for (const m of order(p, pseudo(p, !ck), ply)) {
      play(p, m); if (inCheck(p, t)) { undo(p); continue; }
      any = true; let v; try { v = -quiet(p, -b, -a, ply + 1); } finally { undo(p); }
      if (v >= b) return v; if (v > a) a = v;
    }
    return ck && !any ? -MATE + ply : a;
  }
  function search(p, d, a, b, ply, pv) {
    pv.length = 0;
    if (p.h >= 100) return 0;
    const ck = inCheck(p); if (ck) d++;
    if (d <= 0) return quiet(p, a, b, ply);
    tick();
    const t = p.t; let any = false; const kid = [];
    for (const m of order(p, pseudo(p), ply)) {
      const cap = p.b[to(m)] || promo(m);
      play(p, m); if (inCheck(p, t)) { undo(p); continue; }
      let v; try { v = !any ? -search(p, d - 1, -b, -a, ply + 1, kid) : -search(p, d - 1, -a - 1, -a, ply + 1, kid); if (any && v > a && v < b) v = -search(p, d - 1, -b, -a, ply + 1, kid); } finally { undo(p); }
      any = true;
      if (v >= b) { if (!cap) { KL[ply] = m; HI[m & 16383] += d * d; } return v; }
      if (v > a) { a = v; pv.length = 0; pv.push(m, ...kid); }
    }
    return any ? a : ck ? -MATE + ply : 0;
  }
  // Checking puzzles: the best line at a fixed depth, and whether some other move scores at least x.
  function best(p, d) { dead = 0; KL = []; HI.fill(0); const pv = [], v = search(p, d, -INF, INF, 0, pv); return { v, pv: pv.slice() }; }
  function rival(p, m0, d, x) {
    dead = 0;
    return order(p, legal(p), 0).some(m => { if (m === m0) return false; play(p, m); const v = -search(p, d - 1, -x, -x + 1, 1, []); undo(p); return v >= x; });
  }
  /* Pick a move. lv 1-3; seen: keys of earlier positions, so a winning side doesn't drift into a draw by repetition. */
  const SLIP = [0, [.72, 1200, 160], [.4, 900, 45]]; // per level: how often it slips, how badly, and its usual misjudgement (hundredths of a pawn)
  function think(p, lv, seen = [], ms = 700, rnd = Math.random) {
    const L = legal(p); if (L.length < 2) return L[0];
    const cnt = {}; for (const k of seen) cnt[k] = (cnt[k] || 0) + 1;
    const rep = new Set(L.filter(m => { play(p, m); const k = key(p); undo(p); return cnt[k]; }));
    KL = []; HI.fill(0); nodes = 0; dead = 0;
    const kid = [], W = SLIP[lv], noise = W ? (rnd() < W[0] ? W[1] : W[2]) : 0;
    if (noise) { // weaker levels look less far ahead, misjudge moves a little and now and then slip up
      let best = -INF * 2, mv = L[0];
      for (const m of L) {
        play(p, m); const mate = isMate(p); let v; v = mate ? MATE : -(lv === 1 ? quiet(p, -INF, INF, 1) : search(p, 2, -INF, INF, 1, kid)); undo(p);
        if (rep.has(m)) v = Math.min(v, 0); v += mate ? 0 : (rnd() + rnd() - 1) * noise;
        if (v > best) { best = v; mv = m; }
      }
      return mv;
    }
    dead = Date.now() + ms; let mv = L[0], ord = order(p, L.slice(), 0), n = p.st.length;
    try {
      for (let d = 1; d <= 12; d++) {
        let a = -INF, cur = ord[0];
        for (const m of ord) {
          play(p, m); let v; try { v = rep.has(m) ? 0 : a === -INF ? -search(p, d - 1, -INF, INF, 1, kid) : -search(p, d - 1, -a - 1, -a, 1, kid); if (!rep.has(m) && a !== -INF && v > a) v = -search(p, d - 1, -INF, -a, 1, kid); } finally { undo(p); }
          if (v > a) { a = v; cur = m; }
        }
        mv = cur; ord = [cur, ...ord.filter(x => x !== cur)];
        if (Math.abs(a) > MATE - 100) break;
      }
    } catch (e) { if (e !== tick) throw e; while (p.st.length > n) undo(p); }
    dead = 0; return mv;
  }

  /* ---------- drawing ---------- */
  const base = '<path d="M10.5 32h19a1.5 1.5 0 0 1 1.5 1.5V36H9v-2.5a1.5 1.5 0 0 1 1.5-1.5z"/>';
  const ART = ['',
    '<path d="M14 32c4-4 4.200-8 4-12h4c-.2 4 0 8 4 12z"/><path d="M14.500 18.500h11a1.200 1.200 0 0 1 0 2.600h-11a1.200 1.200 0 0 1 0-2.600z"/><circle cx="20" cy="13" r="5.500"/>',
    '<path d="M12.500 32c-.3-6.500 7-9 6.800-13.300-2 1.600-3.600 1.600-5.100 2.600-1.300.9-1.700 2.300-3.300 2.200-1.800-.1-3.200-2-2.500-3.800 1.500-3.500 4.200-6.300 5.400-9.700L13 5.300l4.700 2.600C25.500 8 30.500 15 29.500 32z"/><circle cx="16" cy="13.200" r="1.100" style="fill:var(--ps);stroke:none"/><path d="M22.500 11.500c3 3.300 4 8.500 3.700 15" fill="none"/>',
    '<path d="M14.500 32c1-2 1.700-3.500 1.700-5.500h7.600c0 2 .7 3.500 1.700 5.500z"/><path d="M20 7.500c4.500 3.800 7.500 7.600 7.500 11.700 0 3.300-1.800 5.700-4 7.300h-7c-2.200-1.600-4-4-4-7.300 0-4.100 3-7.900 7.500-11.700z"/><circle cx="20" cy="5.600" r="2.100"/><path d="M20 14v8M16.500 17.500h7" fill="none"/>',
    '<path d="M14 32l1-13h10l1 13z"/><path d="M10.500 7h4.600v3h2.900V7h4v3h2.900V7h4.600v8.500L26 19H14l-3.500-3.500z"/>',
    '<path d="M13 32c.8-2.500.8-4.500-.5-7h15c-1.300 2.500-1.300 4.500-.5 7z"/><path d="M12.200 25.500 7.500 12.500l6.300 6 1.200-10 5 9 5-9 1.200 10 6.300-6-4.700 13z"/><circle cx="7.300" cy="11" r="2"/><circle cx="14.800" cy="7" r="2"/><circle cx="25.200" cy="7" r="2"/><circle cx="32.700" cy="11" r="2"/>',
    '<path d="M13.500 32c.8-2.500.6-4.500-.8-6.800h14.600c-1.400 2.300-1.600 4.300-.8 6.800z"/><path d="M12.700 25.500c-4-3-5.700-6-4.700-9 1.200-3.400 6.400-4 9.500-1 1.200-2 3.800-2 5 0 3.100-3 8.300-2.400 9.500 1 1 3-.7 6-4.700 9z"/><path d="M18.500 13.500V9.700h-3V6.900h3V4h3v2.900h3v2.800h-3v3.800z"/>'];
  const COL = { w: '--pf:#fff;--ps:#0b1f4b', b: '--pf:#16224d;--ps:#dfe6fb' };
  const defs = () => '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + [1, 2, 3, 4, 5, 6].map(v => `<symbol id="cp-${v}" viewBox="2.7 2.3 34.8 34.8"><g fill="var(--pf)" stroke="var(--ps)" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round">${ART[v]}${base}</g></symbol>`).join('') + '</svg>';
  const who = t => t > 0 ? 'White' : 'Black';
  const listing = p => [1, -1].map(t => `${who(t)}: ${[6, 5, 4, 3, 2, 1].flatMap(v => SQ.filter(s => p.b[s] === v * t).map(s => `${NAME[v]} ${sn(s)}`)).join(', ') || 'nothing'}`).join('. ') + '.';
  /* A still board. o.arrows: moves to draw; o.marks: squares to tint; o.flip: Black at the bottom. */
  function board(p, o = {}) {
    const S = 40, M = 17, X = s => M + (o.flip ? 7 - (s & 7) : s & 7) * S, Y = s => (o.flip ? s >> 4 : 7 - (s >> 4)) * S;
    let h = `<svg viewBox="0 0 ${M + 8 * S + 1} ${8 * S + M}" role="img" aria-label="Chess board. ${listing(p)}"><g>`;
    for (const s of SQ) h += `<rect x="${X(s)}" y="${Y(s)}" width="${S}" height="${S}" fill="${(s >> 4) + s & 1 ? 'var(--sq1,#e9edf9)' : 'var(--sq2,#8ea4dc)'}"/>`;
    for (const s of o.marks || []) h += `<rect x="${X(s) + 1.5}" y="${Y(s) + 1.5}" width="${S - 3}" height="${S - 3}" fill="none" stroke="var(--acc,#e0115f)" stroke-width="3"/>`;
    for (let i = 0; i < 8; i++) h += `<text x="${M / 2 - 1}" y="${Y(i * 16) + S / 2 + 4.5}" text-anchor="middle" class="cx">${i + 1}</text><text x="${X(i) + S / 2}" y="${8 * S + M - 3}" text-anchor="middle" class="cx">${'abcdefgh'[i]}</text>`;
    for (const s of SQ) if (p.b[s]) h += `<use href="#cp-${Math.abs(p.b[s])}" x="${X(s) + 1}" y="${Y(s) + 1}" width="${S - 2}" height="${S - 2}" style="${COL[p.b[s] > 0 ? 'w' : 'b']}"/>`;
    for (const m of o.arrows || []) {
      const ax = X(from(m)) + S / 2, ay = Y(from(m)) + S / 2, bx = X(to(m)) + S / 2, by = Y(to(m)) + S / 2, L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, f = v => v.toFixed(1);
      const tx = bx - ux * 4, ty = by - uy * 4, hx = tx - ux * 15, hy = ty - uy * 15;
      h += `<g opacity=".88"><line x1="${f(ax + ux * 9)}" y1="${f(ay + uy * 9)}" x2="${f(hx)}" y2="${f(hy)}" stroke="var(--acc,#e0115f)" stroke-width="6" stroke-linecap="round"/><path d="M${f(tx)} ${f(ty)}L${f(hx - uy * 9)} ${f(hy + ux * 9)}L${f(hx + uy * 9)} ${f(hy - ux * 9)}z" fill="var(--acc,#e0115f)"/></g>`;
    }
    return h + '</g></svg>';
  }
  const piece = v => `<svg viewBox="0 0 40 40" aria-hidden="true" style="${COL[v > 0 ? 'w' : 'b']}"><use href="#cp-${Math.abs(v)}"/></svg>`;

  root.CHESS = { NAME, PTS, SQ, START, sq, sn, parse, fen, key, hit, attackers, inCheck, legal, pseudo, play, undo, uci, find, from, to, promo, isMate, matesIn1, material, bare, words, san, best, rival, evaluate, think, who, listing, defs, board, piece, KN, AL, DI, ST };
  if (typeof module !== 'undefined') module.exports = root.CHESS;
})(typeof window !== 'undefined' ? window : globalThis);
