/* Question generators for Reasoning gym.
   Every generator takes a level (1-3) and returns a fresh question:
   { text, lines?, seq?, svg?, options[], optSvg?[], answer, explain, hint, fixed? } */
(function (root) {
  let rnd = Math.random;
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = a => a[Math.floor(rnd() * a.length)];
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const lcm = (a, b) => a / gcd(a, b) * b;
  const fmt = n => (Math.round(n * 100) / 100).toLocaleString('en-US');
  const AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const s = (n, w) => n === 1 ? w : w + 's';
  const seeded = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // Build four shuffled options from the correct value and likely mistakes.
  function mc(correct, wrongs, f = fmt, step, neg = false) {
    const c = f(correct), out = [c];
    for (const w of wrongs) {
      if (w == null || (typeof w === 'number' && (!isFinite(w) || (!neg && w <= 0 && correct > 0)))) continue;
      const v = f(w);
      if (!out.includes(v) && out.length < 4) out.push(v);
    }
    if (typeof correct === 'number') {
      const st = step || Math.max(1, Math.round(Math.abs(correct) * 0.1));
      for (let k = 1; out.length < 4 && k < 60; k++) {
        const v = correct + (k % 2 ? 1 : -1) * st * Math.ceil(k / 2);
        if (!neg && v <= 0 && correct > 0) continue;
        const t = f(v);
        if (!out.includes(t)) out.push(t);
      }
    }
    const options = shuf(out);
    return { options, answer: options.indexOf(c) };
  }

  /* ---------------- Aptitude ---------------- */
  const percent = l => {
    if (l === 1) {
      const p = pick([5, 10, 15, 20, 25, 40, 50, 75]), n = ri(2, 40) * 20, a = p * n / 100;
      return { text: `What is ${p}% of ${fmt(n)}?`, ...mc(a, [p * n / 10, n - a, a + p]),
        hint: `${p}% means ${p} out of every 100. Multiply ${fmt(n)} by ${p}/100.`,
        explain: `${p}% of ${fmt(n)} = ${fmt(n)} × ${p}/100 = ${fmt(a)}.` };
    }
    if (l === 2) {
      const p = pick([10, 12.5, 20, 25, 30, 40, 60, 75, 80, 120, 150]), y = ri(1, 15) * 40, x = p * y / 100;
      return { text: `${fmt(x)} is what percent of ${fmt(y)}?`, ...mc(p, [Math.round(y / x * 100), 100 - p, p + 10, p / 2], v => fmt(v) + '%', 5),
        hint: 'Divide the part by the whole, then multiply by 100.',
        explain: `(${fmt(x)} ÷ ${fmt(y)}) × 100 = ${fmt(p)}%.` };
    }
    const a = pick([10, 20, 25, 30, 40, 50]), b = pick([10, 20, 25, 30, 40, 50]), net = a - b - a * b / 100;
    const sf = v => Math.abs(v) < 1e-9 ? 'No change' : (v > 0 ? '+' : '−') + fmt(Math.abs(v)) + '%';
    return { text: `A price rises by ${a}% and then falls by ${b}%. What is the overall change?`,
      ...mc(net, [a - b, -(a * b / 100), a - b + a * b / 100, net + 5], sf, 2, true),
      hint: `Multiply the factors: (1 + ${a}/100) × (1 − ${b}/100).`,
      explain: `${fmt(1 + a / 100)} × ${fmt(1 - b / 100)} = ${fmt((1 + a / 100) * (1 - b / 100))}, so the overall change is ${sf(net)}. Shortcut: a − b − ab/100 = ${a} − ${b} − ${fmt(a * b / 100)} = ${net < 0 ? '−' : ''}${fmt(Math.abs(net))}.` };
  };

  const profit = l => {
    if (l === 1) {
      const cp = ri(5, 50) * 20, p = pick([10, 15, 20, 25, 30, 40, 50]), pr = cp * p / 100, sp = cp + pr;
      return { text: `An item bought for ${fmt(cp)} is sold at a ${p}% profit. What is the selling price?`,
        ...mc(sp, [cp + p, cp - pr, pr, sp + 10]),
        hint: 'Find the profit first, then add it to the cost.',
        explain: `Profit = ${p}% of ${fmt(cp)} = ${fmt(pr)}. Selling price = ${fmt(cp)} + ${fmt(pr)} = ${fmt(sp)}.` };
    }
    if (l === 2) {
      const cp = ri(5, 40) * 20, p = pick([10, 20, 25, 40]), sp = cp * (100 - p) / 100;
      return { text: `After a ${p}% loss, an item sells for ${fmt(sp)}. What did it cost?`,
        ...mc(cp, [Math.round(sp * (100 + p) / 100), sp + p, cp + 20, cp - 20]),
        hint: `The selling price is ${100 - p}% of the cost, not the cost minus ${p}% of the selling price.`,
        explain: `Selling price = ${100 - p}% of cost, so cost = ${fmt(sp)} × 100/${100 - p} = ${fmt(cp)}.` };
    }
    const m = pick([20, 25, 40, 50, 60]), d = pick([10, 20, 25]), net = (100 + m) * (100 - d) / 100 - 100;
    const pf = v => Math.abs(v) < 1e-9 ? 'No profit, no loss' : v > 0 ? `${fmt(v)}% profit` : `${fmt(-v)}% loss`;
    return { text: `A shop marks goods ${m}% above cost, then gives a ${d}% discount on the marked price. What is the profit or loss?`,
      ...mc(net, [m - d, m + d, net + 5, -net], pf, 2, true),
      hint: 'Take the cost as 100 and work out the final price.',
      explain: `Take cost = 100. Marked price = ${100 + m}. After ${d}% off: ${100 + m} × ${fmt((100 - d) / 100)} = ${fmt(100 + net)}. That is ${pf(net)}.` };
  };

  const ratio = l => {
    if (l === 1) {
      let a, b; do { a = ri(1, 9); b = ri(1, 9); } while (a === b || gcd(a, b) !== 1);
      const k = ri(4, 25), tot = (a + b) * k, big = a > b ? 'Asha' : 'Ben';
      return { text: `Divide ${fmt(tot)} between Asha and Ben in the ratio ${a}:${b}. How much does ${big} get?`,
        ...mc(Math.max(a, b) * k, [Math.min(a, b) * k, tot / 2, k * (Math.max(a, b) + 1), k]),
        hint: `Add the ratio parts: ${a} + ${b} = ${a + b}. Find what one part is worth.`,
        explain: `${a} + ${b} = ${a + b} parts. One part = ${fmt(tot)} ÷ ${a + b} = ${k}. ${big} gets ${Math.max(a, b)} × ${k} = ${fmt(Math.max(a, b) * k)}.` };
    }
    if (l === 2) {
      let a, b, k, n, P, Q, g, c, d;
      do { a = ri(1, 6); b = ri(2, 7); k = ri(3, 8); n = ri(2, 12); P = a * k; Q = b * k; g = gcd(P + n, Q + n); c = (P + n) / g; d = (Q + n) / g; }
      while (a >= b || gcd(a, b) !== 1 || d > 15);
      return { text: `The ages of P and Q are in the ratio ${a}:${b}. In ${n} years the ratio will be ${c}:${d}. How old is P now?`,
        ...mc(P, [Q, P + n, c, P - n], v => fmt(v) + ' years'),
        hint: `Write the ages as ${a}x and ${b}x, add ${n} to each, and set the ratio equal to ${c}:${d}.`,
        explain: `Ages are ${a}x and ${b}x. (${a}x + ${n}) : (${b}x + ${n}) = ${c}:${d} gives ${d}(${a}x + ${n}) = ${c}(${b}x + ${n}), so x = ${k}. P is ${a} × ${k} = ${P} years old.` };
    }
    let a, b; do { a = ri(2, 6); b = ri(1, 5); } while (gcd(a, b) !== 1);
    const k = ri(2, 8), m = ri(1, 4), tot = (a + b) * k, x = m * k, g = gcd(a, b + m);
    return { text: `${tot} litres of a milk and water mix are in the ratio ${a}:${b}. How much water must be added to make the ratio ${a / g}:${(b + m) / g}?`,
      ...mc(x, [x + k, b * k, (b + m) * k, x - k], v => fmt(v) + ' L', k),
      hint: 'The amount of milk does not change. Work out how much water goes with it in the new ratio.',
      explain: `Milk = ${a}/${a + b} × ${tot} = ${a * k} L, water = ${b * k} L. Milk stays ${a * k} L, so water must become ${a * k} × ${(b + m) / g}/${a / g} = ${(b + m) * k} L. Add ${(b + m) * k} − ${b * k} = ${x} L.` };
  };

  const WORK = [[12, 24], [10, 15], [20, 30], [6, 12], [30, 60], [18, 36], [24, 8], [40, 10], [21, 42], [20, 5], [36, 12], [45, 90], [4, 12], [15, 10]];
  const PIPE = [[4, 6], [3, 4], [6, 9], [5, 10], [8, 12], [10, 15], [2, 3], [12, 20], [6, 10], [9, 18]];
  const work = l => {
    if (l < 3) {
      const [a, b] = pick(WORK), c = a * b / (a + b);
      if (l === 1) return { text: `A can finish a job in ${a} days and B in ${b} days. Working together, how many days will they take?`,
        ...mc(c, [(a + b) / 2, Math.abs(a - b), a + b, c + 2], v => fmt(v) + ' days'),
        hint: 'Add what each does in one day: 1/a + 1/b.',
        explain: `In a day A does 1/${a} of the job and B does 1/${b}. Together 1/${a} + 1/${b} = 1/${c}, so ${c} days. Shortcut: ab ÷ (a + b) = ${a * b} ÷ ${a + b} = ${c}.` };
      return { text: `A and B together finish a job in ${c} days. A alone takes ${a} days. How long would B take alone?`,
        ...mc(b, [Math.abs(a - c), a + c, c * 2, b + c], v => fmt(v) + ' days'),
        hint: 'B’s daily share is the joint daily share minus A’s.',
        explain: `B’s rate = 1/${c} − 1/${a} = ${a - c}/${a * c} = 1/${b}. So B alone takes ${b} days.` };
    }
    const [a, b] = pick(PIPE), c = a * b / (b - a);
    return { text: `A pipe fills a tank in ${a} hours and a leak empties it in ${b} hours. With both working, how long does the tank take to fill?`,
      ...mc(c, [Math.round(a * b / (a + b) * 10) / 10, b - a, a + b, c + a], v => fmt(v) + ' hours'),
      hint: 'The leak works against the pipe: subtract its rate.',
      explain: `Net rate = 1/${a} − 1/${b} = ${b - a}/${a * b} = 1/${c}. The tank fills in ${c} hours.` };
  };

  const AVG = [[40, 60], [30, 60], [60, 90], [20, 30], [30, 70], [45, 90], [36, 45], [50, 75], [40, 120], [60, 120]];
  const speed = l => {
    const sp = pick([36, 54, 72, 90, 108]), v = sp * 5 / 18;
    if (l === 1) {
      const t = ri(6, 20), len = v * t;
      return { text: `A train ${len} m long runs at ${sp} km/h. How long does it take to pass a pole?`,
        ...mc(t, [Math.round(len / sp), t * 2, t + 3], v2 => fmt(v2) + ' seconds'),
        hint: 'Convert km/h to m/s by multiplying by 5/18.',
        explain: `${sp} km/h = ${sp} × 5/18 = ${v} m/s. Time = ${len} ÷ ${v} = ${t} seconds.` };
    }
    if (l === 2) {
      const t = ri(12, 40), D = v * t, L = Math.max(50, Math.round(D * pick([0.3, 0.4, 0.5]) / 10) * 10), P = D - L;
      return { text: `A train ${L} m long at ${sp} km/h crosses a platform ${P} m long. How long does it take?`,
        ...mc(t, [Math.round(L / v), Math.round(P / v), t + 5], v2 => fmt(v2) + ' seconds'),
        hint: 'The train has to cover its own length plus the platform.',
        explain: `Distance = ${L} + ${P} = ${D} m. Speed = ${sp} × 5/18 = ${v} m/s. Time = ${D} ÷ ${v} = ${t} seconds.` };
    }
    const [x, y] = pick(AVG), a = 2 * x * y / (x + y);
    return { text: `A car drives to a town at ${x} km/h and returns the same way at ${y} km/h. What is its average speed for the round trip?`,
      ...mc(a, [(x + y) / 2, a + 4, a - 6], v2 => fmt(v2) + ' km/h', 3),
      hint: 'More time is spent at the slower speed, so it is not the simple mean.',
      explain: `For equal distances, average speed = 2xy ÷ (x + y) = 2 × ${x} × ${y} ÷ ${x + y} = ${fmt(a)} km/h. The simple mean, ${fmt((x + y) / 2)}, ignores that the slow leg takes longer.` };
  };

  const interest = l => {
    if (l === 1) {
      const P = ri(2, 20) * 500, R = pick([4, 5, 6, 8, 10, 12]), T = ri(2, 5), I = P * R * T / 100;
      return { text: `What is the simple interest on ${fmt(P)} at ${R}% a year for ${T} years?`,
        ...mc(I, [P * R / 100, I + P, I * 2, I / 10]),
        hint: 'Simple interest = principal × rate × time ÷ 100.',
        explain: `SI = ${fmt(P)} × ${R} × ${T} ÷ 100 = ${fmt(I)}.` };
    }
    const P = ri(1, 25) * 400, R = pick([5, 10, 20]);
    if (l === 2) {
      const CI = P * (200 * R + R * R) / 10000, SI = P * 2 * R / 100;
      return { text: `What is the compound interest on ${fmt(P)} at ${R}% a year for 2 years, compounded yearly?`,
        ...mc(CI, [SI, CI + P, P * R / 100, CI + P * R * R / 10000]),
        hint: `Grow the principal twice by ${R}%, then subtract the principal.`,
        explain: `Amount = ${fmt(P)} × ${fmt(1 + R / 100)}² = ${fmt(P + CI)}. Interest = ${fmt(P + CI)} − ${fmt(P)} = ${fmt(CI)}. Simple interest would be ${fmt(SI)}; the extra ${fmt(CI - SI)} is interest earned on the first year’s interest.` };
    }
    const d = P * R * R / 10000;
    return { text: `Over 2 years at ${R}% a year, compound interest beats simple interest by ${fmt(d)}. What is the principal?`,
      ...mc(P, [d * 100 / R, P * 2, P / 2, d * 100]),
      hint: 'For 2 years, CI − SI = P × (R/100)².',
      explain: `CI − SI for 2 years = P × (R/100)². So P = ${fmt(d)} × (100/${R})² = ${fmt(d)} × ${(100 / R) ** 2} = ${fmt(P)}.` };
  };

  const average = l => {
    if (l === 1) {
      let A, xs;
      do { A = ri(15, 60); const dv = [0, 0, 0, 0].map(() => ri(-12, 12)); dv.push(-dv.reduce((p, c) => p + c, 0)); xs = dv.map(d => A + d); }
      while (xs.some(x => x <= 0) || Math.abs(xs[4] - A) > 20 || new Set(xs).size < 5);
      const sum = xs.reduce((p, c) => p + c, 0);
      return { text: `What is the average of ${xs.join(', ')}?`, ...mc(A, [A + 1, A - 1, Math.round(sum / 4), A + 2]),
        hint: 'Add them up and divide by how many there are.',
        explain: `Sum = ${sum}. Average = ${sum} ÷ 5 = ${A}.` };
    }
    if (l === 2) {
      let n, A, B, x;
      do { n = ri(5, 12); A = ri(20, 60); B = A + pick([-3, -2, -1, 1, 2, 3]); x = n * A - (n - 1) * B; } while (x <= 0);
      return { text: `The average of ${n} numbers is ${A}. One number is removed and the average of the rest is ${B}. What number was removed?`,
        ...mc(x, [Math.abs(A - B), A, n * Math.abs(A - B), x + 2 * (A - B)]),
        hint: 'Compare the totals before and after, not the averages.',
        explain: `Total before = ${n} × ${A} = ${n * A}. Total after = ${n - 1} × ${B} = ${(n - 1) * B}. Removed number = ${n * A} − ${(n - 1) * B} = ${x}.` };
    }
    const k = ri(8, 20), A = ri(25, 50), r = pick([1, 2, 3, 4]), need = A + r * (k + 1);
    return { text: `A batter averages ${A} runs over ${k} innings. How many runs in the next innings will raise the average by ${r}?`,
      ...mc(need, [A + r, A + r * k, need + r, need - r]),
      hint: `Work out the total needed after ${k + 1} innings.`,
      explain: `Needed total = ${k + 1} × ${A + r} = ${(k + 1) * (A + r)}. Current total = ${k} × ${A} = ${k * A}. Runs needed = ${(k + 1) * (A + r)} − ${k * A} = ${need}.` };
  };

  const POW = [[2, 5], [2, 7], [3, 7], [7, 5], [3, 5], [4, 7], [2, 9], [3, 8]];
  const numbers = l => {
    if (l === 1) {
      const g = ri(2, 15); let a, b; do { a = ri(2, 9); b = ri(2, 9); } while (a === b || gcd(a, b) !== 1);
      return { text: `What is the HCF (highest common factor) of ${g * a} and ${g * b}?`, ...mc(g, [g * 2, g * a * b, Math.min(a, b), g + 1]),
        hint: 'Break both numbers into factors and keep what they share.',
        explain: `${g * a} = ${g} × ${a} and ${g * b} = ${g} × ${b}. ${a} and ${b} share no factor, so the HCF is ${g}. (The LCM would be ${g * a * b}.)` };
    }
    if (l === 2) {
      let a, b, c, m;
      do { [a, b, c] = shuf([4, 5, 6, 8, 9, 10, 12, 15, 18]).slice(0, 3); m = lcm(lcm(a, b), c); } while (m > 400);
      const r = ri(1, Math.min(a, b, c) - 1);
      return { text: `What is the smallest number that leaves a remainder of ${r} when divided by ${a}, ${b} or ${c}?`,
        ...mc(m + r, [m, m - r, 2 * m + r, a * b * c + r]),
        hint: 'Find the LCM of the divisors, then add the remainder.',
        explain: `LCM of ${a}, ${b} and ${c} is ${m}. Add the remainder: ${m} + ${r} = ${m + r}.` };
    }
    const [b, m] = pick(POW), n = ri(20, 99), cyc = [];
    let v = b % m; while (!cyc.includes(v)) { cyc.push(v); v = v * b % m; }
    const k = cyc.length, rr = n % k, rem = cyc[(rr + k - 1) % k];
    const pool = shuf([...Array(m).keys()].filter(x => x !== rem)).slice(0, 3);
    return { text: `What is the remainder when ${b}<sup>${n}</sup> is divided by ${m}?`, ...mc(rem, pool, String, 1, true),
      hint: `Write out ${b}¹, ${b}², ${b}³… divided by ${m} and look for a repeating cycle.`,
      explain: `Remainders of ${b}¹, ${b}², ${b}³… by ${m} repeat every ${k}: ${cyc.join(', ')}. ${n} = ${k} × ${Math.floor(n / k)} + ${rr}, so the remainder matches ${b}<sup>${rr || k}</sup>, which is ${rem}.` };
  };

  /* ---------------- Problem solving ---------------- */
  const WORDS = ['CAT', 'DOG', 'SUN', 'PEN', 'MAP', 'BOOK', 'TREE', 'LAMP', 'FISH', 'DESK', 'ROAD', 'STAR', 'MILK', 'RAIN', 'GOLD', 'CAKE', 'SHIP', 'KITE', 'BELL', 'LEAF', 'WORD', 'MIND', 'PLAN', 'FARM', 'CLOUD', 'RIVER', 'PLANT', 'BRAIN'];
  const sh = (w, k) => [...w].map(c => AL[((AL.indexOf(c) + k) % 26 + 26) % 26]).join('');
  const rev = w => [...w].reverse().join('');
  const atb = w => [...w].map(c => AL[25 - AL.indexOf(c)]).join('');
  const alt = (w, k) => [...w].map((c, i) => sh(c, i % 2 ? -k : k)).join('');
  const pos = w => [...w].reduce((p, c) => p + AL.indexOf(c) + 1, 0);
  const coding = l => {
    let ex, tg; do { ex = pick(WORDS); tg = pick(WORDS); } while (ex === tg || ex === rev(ex));
    const strs = (c, w) => mc(c, w, x => x);
    if (l === 1) {
      const k = pick([1, 2, 3, -1, -2]), dir = `${Math.abs(k)} ${s(Math.abs(k), 'place')} ${k > 0 ? 'forward' : 'back'}`;
      return { text: `If ${ex} is coded as ${sh(ex, k)}, how is ${tg} coded?`, ...strs(sh(tg, k), [sh(tg, -k), sh(tg, k + (k > 0 ? 1 : -1)), rev(sh(tg, k))]),
        hint: `Compare the first letters: ${ex[0]} and ${sh(ex, k)[0]}.`,
        explain: `Each letter moves ${dir}: ${[...ex].map(c => c + '→' + sh(c, k)).join(', ')}. So ${tg} becomes ${sh(tg, k)}.` };
    }
    if (l === 2) {
      if (rnd() < 0.5) {
        const k = pick([1, 2, -1]), c = sh(rev(tg), k);
        return { text: `If ${ex} is coded as ${sh(rev(ex), k)}, how is ${tg} coded?`, ...strs(c, [sh(tg, k), rev(tg), sh(rev(tg), -k), sh(rev(tg), k + 1)]),
          hint: 'Try reading the code backwards.',
          explain: `The word is written backwards (${ex} → ${rev(ex)}), then each letter moves ${Math.abs(k)} ${s(Math.abs(k), 'place')} ${k > 0 ? 'forward' : 'back'}. ${tg} → ${rev(tg)} → ${c}.` };
      }
      const k = pick([1, 2]), c = alt(tg, k);
      return { text: `If ${ex} is coded as ${alt(ex, k)}, how is ${tg} coded?`, ...strs(c, [sh(tg, k), alt(tg, -k), alt(tg, k + 1), rev(c)]),
        hint: 'Look at the letters in odd and even positions separately.',
        explain: `Letters in odd positions move ${k} forward and letters in even positions move ${k} back. ${tg} becomes ${c}.` };
    }
    if (rnd() < 0.5) {
      const c = atb(tg);
      return { text: `If ${ex} is coded as ${atb(ex)}, how is ${tg} coded?`, ...strs(c, [rev(c), sh(c, 1), sh(tg, 13) === c ? sh(c, -1) : sh(tg, 13), sh(c, -1)]),
        hint: `${ex[0]} is letter ${AL.indexOf(ex[0]) + 1}; ${atb(ex)[0]} is letter ${AL.indexOf(atb(ex)[0]) + 1}. They add up to 27.`,
        explain: `Each letter swaps with its mirror in the alphabet (A↔Z, B↔Y, C↔X…): letter number p becomes 27 − p. ${tg} becomes ${c}.` };
    }
    const v = pos(tg);
    return { text: `If A = 1, B = 2 … Z = 26 and ${ex} = ${pos(ex)}, what is ${tg}?`, ...mc(v, [v + 1, v - 1, v + 2, tg.length * 10]),
      hint: 'Add up the alphabet positions of the letters.',
      explain: `${ex}: ${[...ex].map(c => AL.indexOf(c) + 1).join(' + ')} = ${pos(ex)}. ${tg}: ${[...tg].map(c => AL.indexOf(c) + 1).join(' + ')} = ${v}.` };
  };

  const NAMES = ['Asha', 'Ben', 'Chen', 'Dev', 'Ella', 'Farid', 'Gita', 'Hugo', 'Iris', 'Jon', 'Kai', 'Lena', 'Mia', 'Noor', 'Omar', 'Priya', 'Ravi', 'Sara', 'Tom', 'Uma', 'Vik', 'Zoe'];
  const ATTR = [['taller than', 'shorter than', 'tallest', 'shortest'], ['older than', 'younger than', 'oldest', 'youngest'], ['heavier than', 'lighter than', 'heaviest', 'lightest'], ['faster than', 'slower than', 'fastest', 'slowest']];
  const ranking = l => {
    const n = l + 3, o = shuf(NAMES).slice(0, n), [mo, le, top, bot] = pick(ATTR), cl = [];
    for (let i = 0; i < n - 1; i++) cl.push(rnd() < 0.5 ? `${o[i]} is ${mo} ${o[i + 1]}.` : `${o[i + 1]} is ${le} ${o[i]}.`);
    if (l === 3) { const i = ri(0, n - 3); cl.push(`${o[i + 2]} is ${le} ${o[i]}.`); }
    let qn, ans;
    if (l === 1) { if (rnd() < 0.5) { qn = `Who is the ${top}?`; ans = o[0]; } else { qn = `Who is the ${bot}?`; ans = o[n - 1]; } }
    else if (l === 2) { if (rnd() < 0.5) { qn = `Who is the second ${top}?`; ans = o[1]; } else { qn = 'Who is in the middle?'; ans = o[2]; } }
    else { const k = pick([2, 3]); qn = `Who is the ${k === 2 ? 'third' : 'fourth'} ${top}?`; ans = o[k]; }
    return { text: qn, lines: shuf(cl), ...mc(ans, shuf(o.filter(x => x !== ans)), x => x),
      hint: `Start with someone nobody is ${mo}, then follow the chain.`,
      explain: `Chaining the clues gives: ${o.join(' > ')} (${top} first). So the answer is ${ans}.` };
  };

  const REL = [
    [1, '{A} is the father of {B}. {B} is the father of {C}. How is {A} related to {C}?', 'Grandfather', ['Father', 'Uncle', 'Great-grandfather'], '{A} is the father of {C}’s father, so {A} is {C}’s grandfather.'],
    [1, '{A} is the daughter of {B}. {C} is the son of {B}. How is {C} related to {A}?', 'Brother', ['Cousin', 'Father', 'Uncle'], '{A} and {C} are both children of {B}, and {C} is a son, so {C} is {A}’s brother.'],
    [1, '{A} is the son of {B}. {B} is the wife of {C}. How is {C} related to {A}?', 'Father', ['Uncle', 'Brother', 'Grandfather'], '{B} is {A}’s mother and {C} is her husband, so {C} is {A}’s father.'],
    [2, '{A} is the son of {B}. {B} is the sister of {C}. How is {A} related to {C}?', 'Nephew', ['Son', 'Brother', 'Cousin'], '{A}’s mother {B} is {C}’s sister, so {A} is {C}’s nephew.'],
    [2, '{A} is the mother of {B}. {C} is the brother of {A}. How is {C} related to {B}?', 'Uncle', ['Father', 'Grandfather', 'Cousin'], '{C} is the brother of {B}’s mother, so {C} is {B}’s (maternal) uncle.'],
    [2, '{A} is the brother of {B}. {B} is the daughter of {C}. {C} is the husband of {D}. How is {A} related to {D}?', 'Son', ['Nephew', 'Brother', 'Grandson'], '{A} and {B} are children of {C}, and {D} is {C}’s wife, so {A} is {D}’s son.'],
    [2, '{A} and {B} are sisters. {C} is the son of {B}. How is {A} related to {C}?', 'Aunt', ['Mother', 'Cousin', 'Grandmother'], '{A} is the sister of {C}’s mother, so {A} is {C}’s aunt.'],
    [3, '{A} is the wife of {B}. {C} is the son of {A} and {B}. {D} is the daughter of {C}. How is {A} related to {D}?', 'Grandmother', ['Mother', 'Aunt', 'Great-aunt'], '{A} is the mother of {D}’s father {C}, so {A} is {D}’s grandmother.'],
    [3, '{A} is the sister of {B}. {B} is the son of {C}. {C} is the daughter of {D}. How is {A} related to {D}?', 'Granddaughter', ['Daughter', 'Niece', 'Grandson'], '{A} is a daughter of {C}, and {C} is {D}’s daughter, so {A} is {D}’s granddaughter.'],
    [3, 'Pointing to a man, {A}, a woman, says: “His mother is the only daughter of my mother.” How is {A} related to the man?', 'Mother', ['Aunt', 'Sister', 'Grandmother'], 'The only daughter of {A}’s mother is {A} herself. So the man’s mother is {A}.'],
    [3, 'Pointing to a photo, {A}, a man, says: “He is the son of my father’s only son.” Who is in the photo?', '{A}’s son', ['{A}’s nephew', '{A}’s brother', '{A} himself'], 'The only son of {A}’s father is {A} himself, so the person in the photo is {A}’s son.'],
  ];
  const relations = l => {
    const t = pick(REL.filter(r => r[0] === l)), nm = shuf([...'PQRSTMNK']).slice(0, 4);
    const f = x => x.replace(/\{([A-D])\}/g, (_, c) => nm['ABCD'.indexOf(c)]);
    return { text: f(t[1]), ...mc(f(t[2]), t[3].map(f), x => x),
      hint: 'Draw a tiny family tree: one line per clue, then read off the link.', explain: f(t[4]) };
  };

  const NOUNS = ['pens', 'books', 'lamps', 'chairs', 'clocks', 'kites', 'boxes', 'cups', 'coins', 'stones', 'bells', 'maps', 'keys', 'shells', 'rings', 'tiles'];
  const SYL = [
    [1, ['All {a} are {b}.', 'All {b} are {c}.'], ['All {a} are {c}.', 'Some {c} are {a}.'], 2, 'Every {a-} is a {b-} and every {b-} is a {c-}, so all {a} are {c} (I). That also means some {c} are {a} (II).'],
    [1, ['All {a} are {b}.', 'No {b} are {c}.'], ['No {a} are {c}.', 'Some {b} are {a}.'], 2, 'All {a} sit inside {b}, which shares nothing with {c}, so no {a} are {c} (I). Since all {a} are {b}, some {b} are {a} (II).'],
    [2, ['All {a} are {b}.', 'Some {b} are {c}.'], ['Some {a} are {c}.', 'Some {c} are {b}.'], 1, 'The {b} that are {c} need not include any {a}, so I is not certain. II just reverses “Some {b} are {c}”, so it follows.'],
    [2, ['Some {a} are {b}.', 'No {b} are {c}.'], ['Some {a} are not {c}.', 'No {a} are {c}.'], 0, 'The {a} that are {b} cannot be {c}, so some {a} are not {c} (I). Other {a} might still be {c}, so II is not certain.'],
    [2, ['All {a} are {b}.', 'All {a} are {c}.'], ['Some {b} are {c}.', 'All {b} are {c}.'], 0, 'Every {a-} is both a {b-} and a {c-}, so some {b} are {c} (I). There may be {b} that are not {c}, so II is not certain.'],
    [3, ['No {a} are {b}.', 'All {c} are {b}.'], ['No {c} are {a}.', 'Some {a} are {c}.'], 0, 'All {c} sit inside {b}, which shares nothing with {a}. So no {c} are {a} (I), and II cannot be true.'],
    [3, ['Some {a} are {b}.', 'Some {b} are {c}.'], ['Some {a} are {c}.', 'All {c} are {a}.'], 3, 'The {b} that are {a} and the {b} that are {c} may be different ones, so neither conclusion is certain.'],
    [3, ['All {a} are {b}.', 'Some {c} are not {b}.'], ['Some {c} are not {a}.', 'Some {a} are not {c}.'], 0, 'Every {a-} is a {b-}, so the {c} outside {b} are outside {a} too: I follows. Nothing tells us about {a} outside {c}, so II is not certain.'],
  ];
  SYL.push(
    [1, ['All {a} are {b}.', 'All {b} are {c}.'], ['All {c} are {a}.', 'Some {a} are {c}.'], 1, 'All {a} are {c}, so some {a} are {c} (II). But {c} may hold things that are not {a}, so I is not certain.'],
    [1, ['No {a} are {b}.', 'All {b} are {c}.'], ['Some {c} are not {a}.', 'No {a} are {c}.'], 0, 'Every {b-} is a {c-}, and none of those are {a}, so some {c} are not {a} (I). {a} could still overlap the rest of {c}, so II is not certain.']);
  const SYLO = ['Only I follows', 'Only II follows', 'Both follow', 'Neither follows'];
  const syllogism = l => {
    const pool = SYL.filter(x => x[0] === l || (l === 3 && x[0] === 2)), t = pick(pool), [a, b, c] = shuf(NOUNS).slice(0, 3);
    const sg = w => w.endsWith('xes') ? w.slice(0, -2) : w.slice(0, -1);
    const f = x => x.replace(/\{a\}/g, a).replace(/\{b\}/g, b).replace(/\{c\}/g, c).replace(/\{a-\}/g, sg(a)).replace(/\{b-\}/g, sg(b)).replace(/\{c-\}/g, sg(c));
    return { text: 'Assume the statements are true. Which conclusions must follow?',
      lines: [...t[1].map(f), 'I. ' + f(t[2][0]), 'II. ' + f(t[2][1])], options: SYLO.slice(), answer: t[3], fixed: true,
      hint: 'Draw circles for each group. A conclusion follows only if every possible drawing makes it true.', explain: f(t[4]) };
  };

  const W = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const clock = l => {
    if (l < 3) {
      let h, m, a, H, M, d;
      do { h = ri(1, 12); m = l === 1 ? pick([0, 30]) : ri(1, 11) * 5; H = 30 * (h % 12) + m / 2; M = 6 * m; d = Math.abs(H - M); a = Math.min(d, 360 - d); } while (a === 0 || a === 180);
      return { text: `What is the smaller angle between the hands of a clock at ${h}:${String(m).padStart(2, '0')}?`,
        ...mc(a, [(30 * h) % 360, 360 - a, Math.abs(30 * h - 6 * m), a + 15], v => fmt(v) + '°', 5),
        hint: 'The hour hand moves 30° per hour plus 0.5° per minute. The minute hand moves 6° per minute.',
        explain: `Hour hand: 30 × ${h % 12} + 0.5 × ${m} = ${fmt(H)}°. Minute hand: 6 × ${m} = ${M}°. Gap: ${fmt(d)}°${d > 180 ? `, so the smaller angle is 360 − ${fmt(d)} = ${fmt(a)}°` : ''}.` };
    }
    const m1 = ri(2, 8), m2 = m1 + ri(1, 3), d1 = ri(1, 28), d2 = ri(1, 28), w1 = ri(0, 6);
    let days = -d1 + d2; for (let i = m1; i < m2; i++) days += MD[i];
    const od = days % 7, ans = W[(w1 + od) % 7];
    return { text: `If ${d1} ${MON[m1]} is a ${W[w1]}, what day of the week is ${d2} ${MON[m2]} that year?`,
      ...mc(ans, [W[(w1 + od + 1) % 7], W[(w1 + od + 6) % 7], W[(w1 + od + 2) % 7]], x => x),
      hint: 'Count the days between the dates and keep only the remainder after dividing by 7.',
      explain: `From ${d1} ${MON[m1]} to ${d2} ${MON[m2]} is ${days} days. ${days} = 7 × ${Math.floor(days / 7)} + ${od}, so move ${od} ${s(od, 'day')} on from ${W[w1]}: ${ans}.` };
  };

  const puzzles = l => {
    if (l === 1) {
      const c = ri(3, 25), h = ri(3, 30), heads = c + h, legs = 4 * c + 2 * h;
      return { text: `A farm has hens and cows. Together they have ${heads} heads and ${legs} legs. How many cows are there?`,
        ...mc(c, [h, Math.round(legs / 4), Math.round(heads / 2)]),
        hint: 'Pretend every animal is a hen. Where do the extra legs come from?',
        explain: `If all ${heads} were hens there would be ${2 * heads} legs. The extra ${legs - 2 * heads} legs come from cows, 2 extra each: ${legs - 2 * heads} ÷ 2 = ${c} cows.` };
    }
    if (l === 2) {
      const ch = ri(4, 14), n = pick([3, 4, 5]), k = ch * (n - 2);
      return { text: `A parent is ${n} times as old as their child. In ${k} years the parent will be twice as old as the child. How old is the child now?`,
        ...mc(ch, [n * ch, ch + k, ch * 2, ch + 2], v => fmt(v) + ' years'),
        hint: `Call the child’s age x, so the parent is ${n}x. Write the equation for ${k} years from now.`,
        explain: `${n}x + ${k} = 2(x + ${k}) gives ${n - 2}x = ${k}, so x = ${ch}. The child is ${ch} and the parent ${n * ch}.` };
    }
    if (rnd() < 0.5) {
      const n = ri(6, 20), H = n * (n - 1) / 2;
      return { text: `Everyone at a meeting shook hands with everyone else exactly once. There were ${H} handshakes. How many people were there?`,
        ...mc(n, [n + 1, n - 1, Math.round(H / 2), n + 2]),
        hint: 'n people make n(n − 1) ÷ 2 handshakes.',
        explain: `n(n − 1) ÷ 2 = ${H} means n(n − 1) = ${2 * H} = ${n} × ${n - 1}. So there were ${n} people.` };
    }
    const k = ri(3, 7), parts = []; let tot = 0;
    for (let i = k; i >= 1; i--) { parts.push(i * i); tot += i * i; }
    return { text: `How many squares of any size are there on a ${k} × ${k} grid?`, ...mc(tot, [k * k, tot + k, (k * (k + 1) / 2) ** 2, tot - 1]),
      hint: 'Count 1×1 squares, then 2×2, then 3×3, and so on.',
      explain: `${[...Array(k)].map((_, i) => `${i + 1}×${i + 1}: ${(k - i) ** 2}`).join(', ')}. Total = ${parts.slice().reverse().join(' + ')} = ${tot}.` };
  };

  /* ---------------- Pattern recognition ---------------- */
  const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113];
  const series = l => {
    const R = {
      1: [() => { const a = ri(2, 30), d = ri(3, 12), t = [0, 1, 2, 3, 4].map(i => a + i * d); return [t, a + 5 * d, `Each term adds ${d}.`, [a + 6 * d, a + 5 * d + 1, a + 5 * d - 2]]; },
        () => { const a = ri(1, 5), r = pick([2, 3]), t = [0, 1, 2, 3, 4].map(i => a * r ** i), n = a * r ** 5; return [t, n, `Each term is multiplied by ${r}.`, [t[4] + (t[4] - t[3]), n + r, n - r]]; },
        () => { const k = ri(1, 6), t = [0, 1, 2, 3, 4].map(i => (k + i) ** 2); return [t, (k + 5) ** 2, `These are square numbers: ${k}², ${k + 1}², ${k + 2}²… Next is ${k + 5}².`, [(k + 5) ** 2 + 1, t[4] + (t[4] - t[3]), (k + 5) ** 2 - 1]]; }],
      2: [() => { const a = ri(1, 20), d = ri(1, 6), e = ri(1, 4), t = [a]; for (let i = 1; i < 6; i++) t.push(t[i - 1] + d + (i - 1) * e); const nd = d + 5 * e, n = t[5] + nd; return [t, n, `The gaps are ${t.slice(1).map((x, i) => x - t[i]).join(', ')}, growing by ${e}. The next gap is ${nd}, so ${t[5]} + ${nd} = ${n}.`, [t[5] + nd - e, n + e, n - 1]]; },
        () => { const a = ri(1, 15), b = ri(20, 60), d1 = ri(2, 6), d2 = -ri(1, 5), t = []; for (let i = 0; i < 7; i++) t.push(i % 2 ? b + (i >> 1) * d2 : a + (i >> 1) * d1); const n = b + 3 * d2; return [t, n, `Two series alternate: ${a}, ${a + d1}, ${a + 2 * d1}… (+${d1}) and ${b}, ${b + d2}, ${b + 2 * d2}… (−${-d2}). The next term belongs to the second series: ${n}.`, [a + 4 * d1, n - d2 * 2, n + 1]]; },
        () => { const c = pick([1, -1, 2, 3]), t = [ri(2, 5)]; for (let i = 1; i < 5; i++) t.push(t[i - 1] * 2 + c); const n = t[4] * 2 + c; return [t, n, `Each term is doubled, then ${c > 0 ? 'add' : 'subtract'} ${Math.abs(c)}: ${t[4]} × 2 ${c > 0 ? '+' : '−'} ${Math.abs(c)} = ${n}.`, [t[4] * 2, n + 2 * c, n + 1]]; },
        () => { const k = ri(1, 4), t = [0, 1, 2, 3, 4].map(i => (k + i) ** 3); return [t, (k + 5) ** 3, `These are cubes: ${k}³, ${k + 1}³, ${k + 2}³… Next is ${k + 5}³ = ${(k + 5) ** 3}.`, [(k + 5) ** 2 * (k + 4), t[4] + (t[4] - t[3]), (k + 5) ** 3 + 1]]; },
        () => { const k = ri(1, 6), c = pick([1, -1, 2]), t = [0, 1, 2, 3, 4].map(i => (k + i) ** 2 + c); return [t, (k + 5) ** 2 + c, `Each term is n² ${c > 0 ? '+' : '−'} ${Math.abs(c)} for n = ${k}, ${k + 1}, ${k + 2}… Next: ${k + 5}² ${c > 0 ? '+' : '−'} ${Math.abs(c)} = ${(k + 5) ** 2 + c}.`, [(k + 5) ** 2, (k + 5) ** 2 + c + 2, t[4] + (t[4] - t[3])]]; }],
      3: [() => { const t = [ri(1, 5), ri(2, 7)]; for (let i = 2; i < 6; i++) t.push(t[i - 1] + t[i - 2]); const n = t[5] + t[4]; return [t, n, `Each term is the sum of the two before it: ${t[4]} + ${t[5]} = ${n}.`, [t[5] + (t[5] - t[4]), n + 1, t[5] * 2]]; },
        () => { const m = pick([2, 3]), c = ri(1, 5), t = [ri(1, 6)]; for (let i = 1; i < 6; i++) t.push(i % 2 ? t[i - 1] * m : t[i - 1] + c); const n = t[5] + c; return [t, n, `The rule alternates: ×${m}, +${c}, ×${m}, +${c}… The next step is +${c}: ${t[5]} + ${c} = ${n}.`, [t[5] * m, n + c, n - 1]]; },
        () => { const i0 = ri(3, 18), t = PRIMES.slice(i0, i0 + 6), n = PRIMES[i0 + 6]; return [t, n, `These are consecutive prime numbers. The next prime after ${t[5]} is ${n}.`, [n + 2, n - 2 === t[5] ? n + 4 : n - 2, t[5] + (t[5] - t[4])]]; },
        () => { const k = ri(1, 3), t = [ri(1, 10)]; for (let i = 0; i < 5; i++) t.push(t[i] + (k + i) ** 2); const n = t[5] + (k + 5) ** 2; return [t, n, `The gaps are square numbers: ${t.slice(1).map((x, i) => x - t[i]).join(', ')}. The next gap is ${(k + 5) ** 2}, giving ${n}.`, [t[5] + (k + 4) ** 2, n + 1, t[5] + (k + 6) ** 2]]; },
        () => { const k = ri(1, 5), t = [0, 1, 2, 3, 4].map(i => (k + i) * (k + i + 1)); return [t, (k + 5) * (k + 6), `Each term is n × (n + 1) for n = ${k}, ${k + 1}… Next: ${k + 5} × ${k + 6} = ${(k + 5) * (k + 6)}.`, [(k + 5) ** 2, t[4] + (t[4] - t[3]), (k + 5) * (k + 6) + 2]]; },
        () => { const a = ri(1, 4), t = [a]; for (let i = 1; i < 6; i++) t.push(t[i - 1] * i); const n = t[5] * 6; return [t, n, `Multiply by 1, 2, 3, 4, 5… The next step is ×6: ${t[5]} × 6 = ${n}.`, [t[5] * 5, t[5] * 7, n + t[5]]]; }],
    };
    const [t, n, ex, wr] = pick(R[l])();
    return { text: 'What number comes next?', seq: [...t.map(String), '?'], ...mc(n, wr),
      hint: 'Write the gaps between neighbouring terms. If those don’t settle it, try ratios or two interleaved series.', explain: ex };
  };

  const letters = l => {
    const near = (c, ws) => mc(c, ws.filter(w => w && !w.includes('undefined')), x => x);
    if (l === 1) {
      const k = ri(2, 5), st = ri(0, 25 - 5 * k), t = [0, 1, 2, 3, 4].map(i => AL[st + i * k]), n = AL[st + 5 * k];
      return { text: 'Which letter comes next?', seq: [...t, '?'], ...near(n, [AL[st + 5 * k - 1], AL[st + 5 * k + 1] || AL[st + 4 * k + 1], AL[st + 4 * k + 2], AL[st + 5 * k - 2]]),
        hint: 'Count how many letters are skipped each step.',
        explain: `Each letter moves ${k} places forward: ${t.join(', ')}, then ${n}.` };
    }
    if (l === 2) {
      if (rnd() < 0.5) {
        const st = ri(0, 10), t = []; let p = st; for (let i = 0; i < 5; i++) { t.push(AL[p]); p += i + 1; }
        return { text: 'Which letter comes next?', seq: [...t, '?'], ...near(AL[p], [AL[p - 1], AL[p + 1], AL[p - 2], AL[p + 2]]),
          hint: 'The jumps get bigger each time.',
          explain: `The jumps are +1, +2, +3, +4, so the next is +5: ${t[4]} → ${AL[p]}.` };
      }
      const k = pick([1, 2]), st = ri(0, 4), pr = i => AL[st + i * k] + AL[25 - st - i * k];
      return { text: 'Which pair comes next?', seq: [0, 1, 2, 3].map(pr).concat('?'),
        ...near(pr(4), [AL[st + 4 * k] + AL[25 - st - 4 * k + 1], AL[st + 4 * k + 1] + AL[25 - st - 4 * k], AL[st + 4 * k] + AL[st + 4 * k + 1], AL[25 - st - 4 * k] + AL[st + 4 * k]]),
        hint: 'Read the first letters as one series and the second letters as another.',
        explain: `First letters move forward by ${k} from ${AL[st]}; second letters move back by ${k} from ${AL[25 - st]}. Next pair: ${pr(4)}.` };
    }
    if (rnd() < 0.5) {
      const a = ri(0, 4), b = ri(21, 25), k1 = ri(1, 3), k2 = ri(1, 3), t = [];
      for (let i = 0; i < 6; i++) t.push(i % 2 ? AL[b - (i >> 1) * k2] : AL[a + (i >> 1) * k1]);
      const n = AL[a + 3 * k1];
      return { text: 'Which letter comes next?', seq: [...t, '?'], ...near(n, [AL[b - 3 * k2], AL[a + 3 * k1 + 1], AL[a + 3 * k1 - 1], AL[b - 4 * k2]]),
        hint: 'Split the list into odd and even positions.',
        explain: `Two series alternate: ${t.filter((_, i) => i % 2 === 0).join(', ')} (forward ${k1}) and ${t.filter((_, i) => i % 2).join(', ')} (back ${k2}). The next letter continues the first series: ${n}.` };
    }
    let k, g, st; do { k = pick([1, 2]); g = ri(2, 4); st = ri(0, 5); } while (st + 4 * g + 2 * k > 25);
    const gr = i => AL[st + i * g] + AL[st + i * g + k] + AL[st + i * g + 2 * k], n = gr(4);
    const sw = n[0] + n[2] + n[1], up = AL[st + 4 * g + 1] + AL[st + 4 * g + 1 + k] + AL[st + 4 * g + 1 + 2 * k], dn = AL[st + 4 * g - 1] + AL[st + 4 * g - 1 + k] + AL[st + 4 * g - 1 + 2 * k];
    return { text: 'Which group comes next?', seq: [0, 1, 2, 3].map(gr).concat('?'), ...near(n, [sw, up, dn, AL[st + 4 * g] + AL[st + 4 * g + k + 1] + AL[st + 4 * g + 2 * k + 2]]),
      hint: 'Look inside one group, then look at how the first letters of the groups move.',
      explain: `Inside each group the letters step by ${k}. Each group starts ${g} letters after the last one began (${[0, 1, 2, 3].map(i => AL[st + i * g]).join(', ')}, ${AL[st + 4 * g]}). Next: ${n}.` };
  };

  const COMP = { 51: '3 × 17', 57: '3 × 19', 87: '3 × 29', 91: '7 × 13', 93: '3 × 31', 111: '3 × 37', 119: '7 × 17', 133: '7 × 19', 143: '11 × 13', 161: '7 × 23' };
  const oddone = l => {
    const out = (odd, others, ex, hint, f = String) => { const opts = shuf([odd, ...others].map(f)); return { text: 'Which is the odd one out?', options: opts, answer: opts.indexOf(f(odd)), explain: ex, hint }; };
    if (l === 1) {
      if (rnd() < 0.5) {
        const ks = shuf([3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15]).slice(0, 4), sq = ks.slice(0, 3).map(k => k * k), odd = ks[3] * ks[3] + pick([-2, -1, 1, 2]);
        return out(odd, sq, `${sq.join(', ')} are perfect squares (${ks.slice(0, 3).map(k => k + '²').join(', ')}). ${odd} is not.`, 'Three of these share a simple property.');
      }
      const k = pick([6, 7, 8, 9, 11, 13]), ms = shuf([3, 4, 5, 6, 7, 8, 9]).slice(0, 4), others = ms.slice(0, 3).map(m => m * k), odd = ms[3] * k + pick([-1, 1, 2]);
      return out(odd, others, `${others.join(', ')} are all multiples of ${k}. ${odd} is not.`, 'Look for a number that divides three of them.');
    }
    if (l === 2) {
      if (rnd() < 0.6) {
        const c = +pick(Object.keys(COMP)), ps = shuf(PRIMES.filter(p => p > 30)).slice(0, 3);
        return out(c, ps, `${ps.join(', ')} are prime. ${c} = ${COMP[c]}, so it is not.`, 'Try dividing each by 3, 7, 11 and 13.');
      }
      const cs = shuf([8, 27, 125, 216, 343, 512, 1000, 1331]).slice(0, 3), odd = pick([81, 100, 144, 256, 625, 400, 900]);
      return out(odd, cs, `${cs.join(', ')} are cubes (${cs.map(c => Math.round(Math.cbrt(c)) + '³').join(', ')}). ${odd} is a square, not a cube.`, 'Three of them are n × n × n.');
    }
    if (rnd() < 0.5) {
      const RL = [[n => n * n, 'n²'], [n => n * (n + 1), 'n × (n + 1)'], [n => n * n + 1, 'n² + 1'], [n => 3 * n + 2, '3n + 2']], [fn, d] = pick(RL);
      const ns = shuf([3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, 4), bad = fn(ns[3]) + pick([-1, 1]);
      const pairs = ns.slice(0, 3).map(n => `${n} → ${fn(n)}`), odd = `${ns[3]} → ${bad}`;
      return out(odd, pairs, `In the others the second number is ${d}: e.g. ${pairs[0]}. For ${ns[3]} it should be ${fn(ns[3])}, not ${bad}.`, 'Find the rule that turns the first number into the second.', x => x);
    }
    const k = pick([1, 2, 3]), gr = (st, a, b) => AL[st] + AL[st + a] + AL[st + a + b], sts = shuf([0, 2, 4, 6, 8, 10, 12, 14, 16, 18]).slice(0, 4);
    const oth = sts.slice(0, 3).map(st => gr(st, k, k)), odd = gr(sts[3], k, k + 1);
    return out(odd, oth, `In ${oth.join(', ')} the letters step by ${k} each time. In ${odd} the steps are ${k} then ${k + 1}.`, 'Count the gaps between letters inside each group.', x => x);
  };

  const analogy = l => {
    const R = {
      1: [[n => n * n, n => `${n} × ${n}`], [n => 2 * n + 1, n => `2 × ${n} + 1`], [n => 3 * n, n => `3 × ${n}`], [n => n + 7, n => `${n} + 7`]],
      2: [[n => n ** 3, n => `${n}³`], [n => n * n + 1, n => `${n}² + 1`], [n => n * (n + 1), n => `${n} × ${n + 1}`], [n => n * n - 1, n => `${n}² − 1`], [n => 2 * n * n, n => `2 × ${n}²`]],
    };
    if (l < 3) {
      const rules = R[l], i = ri(0, rules.length - 1), [f, d] = rules[i]; let a, b; do { a = ri(3, 9); b = ri(2, 12); } while (a === b);
      const others = rules.filter((_, j) => j !== i).map(r => r[0](b));
      return { text: 'Find the missing number.', seq: [String(a), ':', String(f(a)), '::', String(b), ':', '?'], ...mc(f(b), [...others, f(b) + 1]),
        hint: `What turns ${a} into ${f(a)}? Apply the same to ${b}.`,
        explain: `${f(a)} = ${d(a)}. Apply the same rule: ${d(b)} = ${f(b)}.` };
    }
    const v = ri(0, 2);
    if (v === 0) {
      let a, b; do { a = ri(2, 15); b = ri(2, 15); } while (a === b);
      return { text: 'Find the missing number.', seq: [AL[a], ':', String((a + 1) ** 2), '::', AL[b], ':', '?'], ...mc((b + 1) ** 2, [b + 1, 2 * (b + 1), (b + 1) ** 2 + 1, b * b]),
        hint: 'Think of each letter as its position in the alphabet.',
        explain: `${AL[a]} is letter ${a + 1} and ${a + 1}² = ${(a + 1) ** 2}. ${AL[b]} is letter ${b + 1}, so ${b + 1}² = ${(b + 1) ** 2}.` };
    }
    if (v === 1) {
      let a, b; do { a = ri(0, 12); b = ri(0, 12); } while (a === b);
      return { text: 'Find the missing letter.', seq: [AL[a], ':', AL[25 - a], '::', AL[b], ':', '?'], ...mc(AL[25 - b], [AL[24 - b], AL[26 - b], AL[b + 13], AL[b]], x => x),
        hint: `${AL[a]} is ${a + 1} letters from the start. Where is ${AL[25 - a]}?`,
        explain: `${AL[25 - a]} is the mirror of ${AL[a]}: as far from Z as ${AL[a]} is from A. The mirror of ${AL[b]} is ${AL[25 - b]}.` };
    }
    const k = pick([1, 2, 3]), g = st => AL[st] + AL[st + 2] + AL[st + 4]; let a, b; do { a = ri(0, 18); b = ri(0, 18); } while (Math.abs(a - b) < 3);
    const sh3 = w => sh(w, k), ans = sh3(g(b));
    return { text: 'Find the missing group.', seq: [g(a), ':', sh3(g(a)), '::', g(b), ':', '?'], ...mc(ans, [sh(g(b), k + 1), sh(g(b), k - 1 || -1), rev(ans)], x => x),
      hint: 'Compare the first letters of the first pair.',
      explain: `Every letter moves ${k} ${s(k, 'place')} forward: ${g(a)} → ${sh3(g(a))}. So ${g(b)} → ${ans}.` };
  };

  /* --- visual puzzles (SVG) --- */
  let hid = 0;
  const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'hexagon'];
  const FILLS = ['solid', 'outline', 'striped'];
  const shapeEl = (sp, x, y, r, fill) => {
    const fa = fill === 'solid' ? 'currentColor' : fill === 'outline' ? 'none' : `url(#h${hid})`, at = `fill="${fa}" stroke="currentColor" stroke-width="3" stroke-linejoin="round"`;
    const P = pts => `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" ${at}/>`;
    if (sp === 'circle') return `<circle cx="${x}" cy="${y}" r="${r * 0.92}" ${at}/>`;
    if (sp === 'square') return `<rect x="${x - r * 0.8}" y="${y - r * 0.8}" width="${r * 1.6}" height="${r * 1.6}" ${at}/>`;
    if (sp === 'triangle') return P([[x, y - r], [x + r * 0.95, y + r * 0.7], [x - r * 0.95, y + r * 0.7]]);
    if (sp === 'diamond') return P([[x, y - r], [x + r * 0.85, y], [x, y + r], [x - r * 0.85, y]]);
    return P([0, 1, 2, 3, 4, 5].map(i => [x + r * Math.cos(Math.PI / 3 * i), y + r * Math.sin(Math.PI / 3 * i)]));
  };
  const LAY = { 1: [[50, 50, 26]], 2: [[29, 50, 17], [71, 50, 17]], 3: [[50, 29, 15], [28, 70, 15], [72, 70, 15]] };
  const cell = c => LAY[c.n].map(([x, y, r]) => shapeEl(c.s, x, y, r, c.f)).join('');
  const defs = () => `<defs><pattern id="h${hid}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="7" fill="currentColor"/></pattern></defs>`;
  const one = c => { hid++; return `<svg viewBox="0 0 100 100" role="img" aria-label="${lab(c)}">${defs()}${cell(c)}</svg>`; };
  const lab = c => `${['one', 'two', 'three'][c.n - 1]} ${c.f === 'solid' ? 'solid' : c.f === 'outline' ? 'outlined' : 'striped'} ${c.s}${c.n > 1 ? 's' : ''}`;
  const matrix = l => {
    const S = shuf(SHAPES).slice(0, 3), F = shuf(FILLS), C = shuf([1, 2, 3]), at = (r, c) =>
      l === 1 ? { s: S[r], n: c + 1, f: F[0] } : l === 2 ? { s: S[r], n: c + 1, f: F[(r + c) % 3] } : { s: S[(r + c) % 3], n: C[(2 * r + c) % 3], f: F[(r + 2 * c) % 3] };
    hid++;
    let g = `<svg viewBox="0 0 306 306" role="img" aria-label="Three by three grid of shapes with the last cell missing">${defs()}`;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      g += `<g transform="translate(${3 + c * 100},${3 + r * 100})"><rect x="2" y="2" width="96" height="96" rx="10" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="2"/>`;
      g += r === 2 && c === 2 ? `<text x="50" y="66" text-anchor="middle" font-size="48" font-weight="800" fill="var(--acc)">?</text>` : cell(at(r, c));
      g += '</g>';
    }
    g += '</svg>';
    const ans = at(2, 2), key = c => c.s + c.n + c.f;
    const alts = [{ ...ans, s: pick(S.filter(x => x !== ans.s)) }, { ...ans, n: ans.n === 3 ? 2 : ans.n + 1 }, { ...ans, f: pick(FILLS.filter(x => x !== ans.f)) }];
    const all = shuf([ans, ...alts]).filter((c, i, a) => a.findIndex(d => key(d) === key(c)) === i);
    const rule = l === 1 ? `Each row keeps one shape and the count grows 1, 2, 3 across the columns. Row 3 uses ${ans.s}s and column 3 holds three.`
      : l === 2 ? `Each row keeps one shape and the count grows 1, 2, 3 across. The fills (solid, outlined, striped) each appear once per row and column, so the last cell is ${ans.f === 'outline' ? 'outlined' : ans.f}.`
        : (() => { const r3 = [at(2, 0), at(2, 1)], nm = c => c.f === 'outline' ? 'outlined' : c.f; return `Every row and column uses each shape, each count and each fill exactly once. Row 3 already has ${r3.map(c => c.s + 's').join(' and ')}, ${r3.map(c => c.n).join(' and ')} ${s(2, 'shape')}, and ${r3.map(nm).join(' and ')} fills, so the missing cell needs the remaining one of each.`; })();
    return { text: 'Which piece completes the grid?', svg: g, optSvg: all.map(one), options: all.map(lab), answer: all.findIndex(c => key(c) === key(ans)),
      hint: 'Track one feature at a time: shape, then number, then fill.', explain: `${rule} Answer: ${lab(ans)}.` };
  };

  const PN = ['top', 'top right', 'right', 'bottom right', 'bottom', 'bottom left', 'left', 'top left'];
  const frame = st => {
    const xy = (p, r) => { const a = (-90 + 45 * p) * Math.PI / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; };
    let o = '<rect x="4" y="4" width="92" height="92" rx="12" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/>';
    if (st.ar != null) {
      const [x, y] = xy(st.ar, 24), a = (-90 + 45 * st.ar) * Math.PI / 180, hx = 50 + 31 * Math.cos(a), hy = 50 + 31 * Math.sin(a), px = -Math.sin(a), py = Math.cos(a);
      o += `<line x1="50" y1="50" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><polygon points="${hx.toFixed(1)},${hy.toFixed(1)} ${(x + px * 7).toFixed(1)},${(y + py * 7).toFixed(1)} ${(x - px * 7).toFixed(1)},${(y - py * 7).toFixed(1)}" fill="currentColor"/>`;
    }
    o += '<circle cx="50" cy="50" r="4" fill="currentColor"/>';
    const [dx, dy] = xy(st.d, 34); o += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="9" fill="var(--acc)"/>`;
    if (st.h != null) { const [x, y] = xy(st.h, 34); o += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" fill="none" stroke="currentColor" stroke-width="3"/>`; }
    return o;
  };
  const rlab = st => `pink dot ${PN[st.d]}` + (st.h != null ? `, ring ${PN[st.h]}` : '') + (st.ar != null ? `, arrow pointing ${PN[st.ar]}` : '');
  const rotation = l => {
    const m8 = x => ((x % 8) + 8) % 8, k = pick([1, 2, 3]) * pick([1, -1]), d0 = ri(0, 7), a0 = ri(0, 7), ka = pick([2, -2, 1]), h0 = ri(0, 7), kh = pick([-1, 1, 3]) ;
    const st = i => ({ d: m8(d0 + k * i), ar: l >= 2 ? m8(a0 + ka * i) : null, h: l === 3 ? m8(h0 + kh * i) : null });
    let g = '<svg viewBox="0 0 540 100" role="img" aria-label="Four frames of a moving figure, then a question mark">';
    for (let i = 0; i < 4; i++) g += `<g transform="translate(${i * 110},0)">${frame(st(i))}</g>`;
    g += '<g transform="translate(440,0)"><rect x="4" y="4" width="92" height="92" rx="12" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-dasharray="6 5"/><text x="50" y="66" text-anchor="middle" font-size="44" font-weight="800" fill="var(--acc)">?</text></g></svg>';
    const ans = st(4), key = x => `${x.d}|${x.ar}|${x.h}`;
    const alts = [{ ...ans, d: m8(ans.d + (k > 0 ? 1 : -1)) }, { ...ans, d: m8(ans.d - k) }];
    if (l >= 2) alts.unshift({ ...ans, ar: m8(ans.ar + 2) }); else alts.push({ ...ans, d: m8(ans.d + 4) });
    if (l === 3) alts.unshift({ ...ans, h: m8(ans.h - kh) });
    const all = [ans]; for (const a of alts) if (all.length < 4 && !all.some(b => key(b) === key(a))) all.push(a);
    for (let j = 1; all.length < 4 && j < 8; j++) { const a = { ...ans, d: m8(ans.d + j) }; if (!all.some(b => key(b) === key(a))) all.push(a); }
    const opts = shuf(all), dir = n => `${Math.abs(n)} ${s(Math.abs(n), 'step')} ${n > 0 ? 'clockwise' : 'anticlockwise'}`;
    const parts = [`the pink dot moves ${dir(k)}`]; if (l >= 2) parts.push(`the arrow turns ${dir(ka)} (45° per step)`); if (l === 3) parts.push(`the ring moves ${dir(kh)}`);
    return { text: 'Which frame comes next?', svg: g, optSvg: opts.map(o => `<svg viewBox="0 0 100 100" role="img" aria-label="${rlab(o)}">${frame(o)}</svg>`), options: opts.map(rlab), answer: opts.findIndex(o => key(o) === key(ans)),
      hint: 'Follow one piece at a time across the four frames.',
      explain: `Each frame, ${parts.join('; ')}. So frame 5 shows the ${rlab(ans)}.` };
  };

  /* ---------------- Data interpretation ---------------- */
  const bars = (cap, labels, series, key) => {
    const mx = Math.max(...series.flat());
    const k = key ? `<span class="key">${key.map((t, i) => `<span><i class="s${i}"></i>${t}</span>`).join('')}</span>` : '';
    return `<figure class="dx"><figcaption>${cap}${k}</figcaption><div class="hb">${labels.map((l, i) => `<div class="hr${series.length > 1 ? ' g' : ''}"><span>${l}</span><div>${series.map((sr, j) => `<em class="s${j}"><u style="width:${(sr[i] / mx * 100).toFixed(1)}%"></u><b>${fmt(sr[i])}</b></em>`).join('')}</div></div>`).join('')}</div></figure>`;
  };
  const table = (cap, head, rows) => `<figure class="dx"><figcaption>${cap}</figcaption><div class="scroll"><table class="dt"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${fmt(c)}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div></figure>`;
  const PIEC = ['var(--acc)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)'];
  const pie = (cap, labels, ps) => {
    let cum = 0;
    const segs = ps.map((p, i) => { const o = `<circle r="15.915" cx="21" cy="21" fill="none" stroke="${PIEC[i]}" stroke-width="8" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${(125 - cum) % 100}"/>`; cum += p; return o; }).join('');
    return `<figure class="dx pie"><figcaption>${cap}</figcaption><div class="pw"><svg viewBox="0 0 42 42" role="img" aria-label="Pie chart of the shares listed beside it">${segs}</svg><ul>${labels.map((l, i) => `<li><i style="background:${PIEC[i]}"></i>${l}<b>${ps[i]}%</b></li>`).join('')}</ul></div></figure>`;
  };
  const DS1 = [['Cars sold by a dealer', 'cars sold'], ['Visitors to a science museum', 'visitors'], ['Laptops repaired by a service centre', 'laptops repaired'], ['Trees planted by a school club', 'trees planted']];
  const dinterp = l => {
    if (l === 1) {
      const [cap, nn] = pick(DS1), y0 = ri(2017, 2020), ys = [0, 1, 2, 3, 4].map(i => String(y0 + i));
      let v; do { v = ys.map(() => ri(12, 50) * 10); } while (new Set(v).size < 5);
      const tot = v.reduce((a, b) => a + b, 0), k = ri(0, 3);
      const base = { html: bars(cap, ys, [v]), note: `${cap}: ${ys.map((y, i) => `${y} ${v[i]}`).join(', ')}.`, hint: 'Read the number at the end of each bar.' };
      if (k === 0) {
        const hi = rnd() < 0.5, ix = v.indexOf(hi ? Math.max(...v) : Math.min(...v));
        return { ...base, text: `In which year was the number of ${nn} ${hi ? 'highest' : 'lowest'}?`, ...mc(ys[ix], shuf(ys.filter((_, i) => i !== ix)), x => x),
          hint: `Find the ${hi ? 'longest' : 'shortest'} bar.`, explain: `${ys[ix]} has the ${hi ? 'longest' : 'shortest'} bar, at ${v[ix]}.` };
      }
      if (k === 1) { const m = ri(0, 4); return { ...base, text: `What was the total number of ${nn} over the five years?`, ...mc(tot, [tot - v[m], tot + 20, tot - 30, tot + v[m]], fmt, 10), explain: `${v.join(' + ')} = ${fmt(tot)}.` }; }
      if (k === 2) {
        let a, b; do { a = ri(0, 4); b = ri(0, 4); } while (a >= b);
        const d = Math.abs(v[b] - v[a]);
        return { ...base, text: `What is the difference between the number of ${nn} in ${ys[a]} and in ${ys[b]}?`, ...mc(d, [v[a] + v[b], d + 10, d + 20, d - 10], fmt, 10),
          explain: `${ys[a]}: ${v[a]}. ${ys[b]}: ${v[b]}. Difference = ${Math.max(v[a], v[b])} − ${Math.min(v[a], v[b])} = ${d}.` };
      }
      const avg = tot / 5, srt = v.slice().sort((x, y) => x - y);
      return { ...base, text: `What was the average number of ${nn} per year?`, ...mc(avg, [tot / 4, srt[2], avg + 10, avg - 6], fmt, 4),
        explain: `Total = ${v.join(' + ')} = ${fmt(tot)}. Average = ${fmt(tot)} ÷ 5 = ${fmt(avg)}.` };
    }
    if (l === 2) {
      if (rnd() < 0.5) {
        const it = shuf(['Pens', 'Bags', 'Lamps', 'Mugs', 'Caps', 'Kites']).slice(0, 4), cap = 'Units made by a workshop, in thousands';
        const v = it.map(() => [0, 1, 2].map(() => ri(2, 20) * 5)), k = ri(0, 2), r = ri(0, 3), lo = x => x.toLowerCase();
        let q;
        if (k === 0) {
          const b = pick([20, 40, 60, 80]), p = pick([10, 20, 25, 30, 40, 50, 75]); v[r][0] = b; v[r][2] = b * (100 + p) / 100;
          q = { text: `By what percent did the output of ${lo(it[r])} grow from 2021 to 2023?`, ...mc(p, [v[r][2] - b, Math.round((v[r][2] - b) / v[r][2] * 1000) / 10, p + 5], x => fmt(x) + '%', 5),
            hint: 'Percent change uses the earlier year as the base.', explain: `Growth = (${v[r][2]} − ${b}) ÷ ${b} × 100 = ${p}%.` };
        } else if (k === 1) {
          let c; do { c = [0, 1, 2].map(() => ri(2, 8) * 10); c.push(200 - c[0] - c[1] - c[2]); } while (c[3] < 20 || c[3] > 90);
          c.forEach((x, i) => { v[i][1] = x; });
          q = { text: `What percent of all 2022 output came from ${lo(it[r])}?`, ...mc(c[r] / 2, [c[r], c[r] / 4, c[r] / 2 + 5], x => fmt(x) + '%', 5),
            hint: 'Add up the 2022 column first.', explain: `2022 total = ${c.join(' + ')} = 200. Share = ${c[r]} ÷ 200 × 100 = ${c[r] / 2}%.` };
        } else {
          const [m, n] = pick([[2, 3], [3, 4], [4, 5], [3, 5], [5, 6], [5, 7], [4, 7], [2, 5]]), K = ri(3, 8) * 5, s2 = (r + 1 + ri(0, 2)) % 4;
          const sp = T => { for (;;) { const a = 5 * ri(2, 20), b = 5 * ri(2, 20), c = T - a - b; if (c >= 10 && c <= 100) return [a, b, c]; } };
          v[r] = sp(m * K); v[s2] = sp(n * K);
          const cand = [[n, m], [m + 1, n], [m, n + 1], [m + 1, n + 1], [m - 1, n]].filter(([x, y]) => x > 0 && gcd(x, y) === 1).map(([x, y]) => `${x}:${y}`);
          q = { text: `What is the ratio of total ${lo(it[r])} made to total ${lo(it[s2])} made over the three years?`, ...mc(`${m}:${n}`, cand, x => x),
            hint: 'Total each row, then simplify the ratio.', explain: `${it[r]}: ${v[r].join(' + ')} = ${m * K}. ${it[s2]}: ${v[s2].join(' + ')} = ${n * K}. ${m * K}:${n * K} simplifies to ${m}:${n}.` };
        }
        return { html: table(cap, ['Item', '2021', '2022', '2023'], it.map((x, i) => [x, ...v[i]])), note: `${cap} (2021/2022/2023): ${it.map((x, i) => `${x} ${v[i].join('/')}`).join('; ')}.`, ...q };
      }
      const cats = ['Rent', 'Food', 'Travel', 'Education', 'Bills']; let ps;
      do { ps = [0, 1, 2, 3].map(() => ri(2, 7) * 5); ps.push(100 - ps.reduce((a, b) => a + b, 0)); } while (ps[4] < 5 || new Set(ps).size < 5);
      const T = pick([40000, 50000, 60000, 80000]), k = ri(0, 2), i = ri(0, 4), cap = `How a household spends ${fmt(T)} a month`, lo = x => x.toLowerCase();
      const base = { html: pie(cap, cats, ps), note: `${cap}: ${cats.map((c, j) => `${c} ${ps[j]}%`).join(', ')}.` };
      if (k === 0) {
        const a = T * ps[i] / 100;
        return { ...base, text: `How much does the household spend on ${lo(cats[i])} each month?`, ...mc(a, [T * ps[(i + 1) % 5] / 100, a * 2, ps[i] * 100, a + 1000], fmt, 1000),
          hint: 'Take that slice’s percent of the monthly total.', explain: `${ps[i]}% of ${fmt(T)} = ${fmt(a)}.` };
      }
      if (k === 1) {
        let j; do { j = ri(0, 4); } while (j === i);
        const [hi, lw] = ps[i] > ps[j] ? [i, j] : [j, i], d = T * (ps[hi] - ps[lw]) / 100;
        return { ...base, text: `How much more is spent on ${lo(cats[hi])} than on ${lo(cats[lw])} each month?`, ...mc(d, [T * ps[hi] / 100, d * 2, (ps[hi] - ps[lw]) * 100, d + 2000], fmt, 1000),
          hint: 'Subtract the percents first, then turn the gap into money.', explain: `${ps[hi]}% − ${ps[lw]}% = ${ps[hi] - ps[lw]}%, and ${ps[hi] - ps[lw]}% of ${fmt(T)} = ${fmt(d)}.` };
      }
      return { ...base, text: `What angle does the ${lo(cats[i])} slice make at the centre of the pie chart?`, ...mc(ps[i] * 3.6, [ps[i], ps[i] * 3, ps[i] * 3.6 + 18], x => fmt(x) + '°', 18),
        hint: 'The whole pie is 360°, so each 1% is 3.6°.', explain: `${ps[i]}% × 3.6° = ${fmt(ps[i] * 3.6)}°.` };
    }
    const y0 = ri(2017, 2019), ys = [0, 1, 2, 3, 4].map(i => String(y0 + i));
    let E, p, I, tries = 0;
    do { E = ys.map(() => ri(3, 15) * 20); p = shuf([10, 15, 20, 25, 30, 40, 50]).slice(0, 5); I = E.map((e, i) => e * (100 + p[i]) / 100); tries++; }
    while (tries < 40 && p.indexOf(Math.max(...p)) === I.map((x, i) => x - E[i]).indexOf(Math.max(...I.map((x, i) => x - E[i]))));
    const cap = 'Income and expenditure of a company, in thousands', k = ri(0, 3);
    const base = { html: bars(cap, ys, [I, E], ['Income', 'Expenditure']), note: `${cap} (income/expenditure): ${ys.map((y, i) => `${y} ${I[i]}/${E[i]}`).join(', ')}.` };
    if (k === 0) {
      const ix = p.indexOf(Math.max(...p)), pr = I.map((x, i) => x - E[i]), jx = pr.indexOf(Math.max(...pr));
      return { ...base, text: 'In which year was the profit percentage highest?', ...mc(ys[ix], [jx !== ix ? ys[jx] : null, ...shuf(ys.filter((_, i) => i !== ix && i !== jx))].filter(Boolean), x => x),
        hint: 'Profit % = (income − expenditure) ÷ expenditure × 100. The biggest gap isn’t always the biggest percent.',
        explain: `Profit percentages: ${ys.map((y, i) => `${y} ${p[i]}%`).join(', ')}. The highest is ${ys[ix]}, at ${p[ix]}%${jx !== ix ? `, even though ${ys[jx]} has the biggest gap in money` : ''}.` };
    }
    if (k === 1) {
      const i = ri(0, 4);
      return { ...base, text: `What was the profit percentage in ${ys[i]}?`, ...mc(p[i], [Math.round((I[i] - E[i]) / I[i] * 1000) / 10, I[i] - E[i], p[i] + 5], x => fmt(x) + '%', 5),
        hint: 'Divide the profit by the expenditure, not by the income.', explain: `Profit = ${I[i]} − ${E[i]} = ${I[i] - E[i]}. Profit % = ${I[i] - E[i]} ÷ ${E[i]} × 100 = ${p[i]}%.` };
    }
    if (k === 2) {
      const t = E.reduce((a, b) => a + b, 0), a = t / 5;
      return { ...base, text: 'What was the average yearly expenditure, in thousands?', ...mc(a, [I.reduce((x, y) => x + y, 0) / 5, t / 4, a + 12], fmt, 4),
        hint: 'Use the expenditure bars only.', explain: `${E.join(' + ')} = ${t}, and ${t} ÷ 5 = ${fmt(a)}.` };
    }
    const avg = I.reduce((a, b) => a + b, 0) / 5, cnt = I.filter(x => x > avg).length;
    return { ...base, text: 'In how many years was income above its five-year average?', options: ['1', '2', '3', '4'], answer: cnt - 1, fixed: true,
      hint: 'Work out the average income, then count the income bars above it.',
      explain: `Average income = (${I.join(' + ')}) ÷ 5 = ${fmt(avg)}. Years above it: ${ys.filter((_, i) => I[i] > avg).join(', ')}, so ${cnt}.` };
  };

  /* ---------------- Probability ---------------- */
  const frac = (a, b) => { const g = gcd(a, b); return b / g === 1 ? String(a / g) : `${a / g}/${b / g}`; };
  const okf = x => { const [a, b] = String(x).split('/').map(Number); return b > 0 && a > 0 && a < b; };
  const fq = (c, ws) => mc(c, ws.filter(okf), x => x);
  const fact = n => n <= 1 ? 1 : n * fact(n - 1);
  const Cn = (n, k) => k < 0 || k > n ? 0 : fact(n) / (fact(k) * fact(n - k));
  const CARDS = [['a king or a heart', 16, '13 hearts + 4 kings − 1 (the king of hearts, counted twice) = 16'], ['a face card (jack, queen or king)', 12, '3 face cards in each of 4 suits = 12'],
    ['a red king', 2, 'the kings of hearts and diamonds = 2'], ['not a spade', 39, '52 − 13 spades = 39'], ['an ace or a king', 8, '4 aces + 4 kings = 8'], ['a black card below 5 (ace counts as 1)', 8, 'ace, 2, 3, 4 in clubs and spades = 8']];
  const prob = l => {
    if (l === 1) {
      if (rnd() < 0.5) {
        const r = ri(2, 7), b = ri(2, 7), g = ri(1, 6), n = r + b + g, [cl, k] = pick([['red', r], ['blue', b], ['green', g]]);
        return { text: `A bag holds ${r} red, ${b} blue and ${g} green balls. One ball is drawn at random. What is the probability that it is ${cl}?`,
          ...fq(frac(k, n), [frac(n - k, n), frac(k, n - k), frac(k + 1, n), frac(k, n + 1), frac(1, 3)]),
          hint: 'Probability = favourable outcomes ÷ all outcomes.', explain: `${k} of the ${n} balls are ${cl}, so the probability is ${k}/${n}${frac(k, n) !== `${k}/${n}` ? ` = ${frac(k, n)}` : ''}.` };
      }
      const [d, k, f] = pick([['a number greater than 4', 2, '5 and 6'], ['an even number', 3, '2, 4 and 6'], ['a prime number', 3, '2, 3 and 5'], ['a multiple of 3', 2, '3 and 6'], ['a number less than 3', 2, '1 and 2'], ['a number greater than 1', 5, '2 to 6']]);
      return { text: `A fair six-sided die is rolled. What is the probability of getting ${d}?`, ...fq(frac(k, 6), [frac(6 - k, 6), frac(k + 1, 6), frac(1, 6), frac(k, 5)]),
        hint: 'Count the faces that qualify, out of six.', explain: `${k} faces qualify (${f}), so the probability is ${k}/6${frac(k, 6) !== `${k}/6` ? ` = ${frac(k, 6)}` : ''}.` };
    }
    if (l === 2) {
      if (rnd() < 0.5) {
        const sm = pick([3, 4, 5, 6, 8, 9, 10, 11]), w = 6 - Math.abs(sm - 7), prs = [];
        for (let a = 1; a <= 6; a++) if (sm - a >= 1 && sm - a <= 6) prs.push(`${a}+${sm - a}`);
        return { text: `Two fair dice are rolled. What is the probability that the total is ${sm}?`, ...fq(frac(w, 36), [frac(w + 1, 36), frac(w > 1 ? w - 1 : w + 2, 36), frac(1, 11), frac(w, 12)]),
          hint: 'There are 36 equally likely pairs. Count the pairs that add up.', explain: `${w} of the 36 pairs give ${sm} (${prs.join(', ')}), so the probability is ${w}/36${frac(w, 36) !== `${w}/36` ? ` = ${frac(w, 36)}` : ''}.` };
      }
      const [d, k, f] = pick([['at least one head', 7, 'every outcome except TTT'], ['exactly two heads', 3, 'HHT, HTH, THH'], ['all three the same', 2, 'HHH and TTT'], ['no heads', 1, 'only TTT'], ['at least two tails', 4, 'TTH, THT, HTT, TTT']]);
      return { text: `Three fair coins are tossed. What is the probability of ${d}?`, ...fq(frac(k, 8), [frac(k, 6), frac(8 - k, 8), frac(k + 1, 8), frac(1, 3)]),
        hint: 'Three coins give 8 equally likely outcomes, from HHH to TTT.', explain: `${k} of the 8 outcomes count (${f}), so the probability is ${frac(k, 8)}.` };
    }
    if (rnd() < 0.5) {
      const r = ri(3, 7), b = ri(2, 6), n = r + b, both = rnd() < 0.5, c = both ? frac(Cn(r, 2), Cn(n, 2)) : frac(r * b, Cn(n, 2));
      return { text: `A bag holds ${r} red and ${b} blue balls. Two are drawn at random, without putting the first back. What is the probability that ${both ? 'both are red' : 'one is red and one is blue'}?`,
        ...fq(c, both ? [frac(r * r, n * n), frac(r, n), frac(r - 1, n - 1), frac(Cn(r, 2), n * n)] : [frac(r * b, n * n), frac(2 * r * b, n * n), frac(r * b, n * (n - 1)), frac(1, 2)]),
        hint: `Count pairs: there are ${n} × ${n - 1} ÷ 2 ways to pick any 2 balls.`,
        explain: both ? `Ways to pick 2 red: C(${r}, 2) = ${Cn(r, 2)}. Ways to pick any 2: C(${n}, 2) = ${Cn(n, 2)}. Probability = ${Cn(r, 2)}/${Cn(n, 2)} = ${c}.`
          : `Ways to pick one red and one blue: ${r} × ${b} = ${r * b}. Ways to pick any 2: C(${n}, 2) = ${Cn(n, 2)}. Probability = ${r * b}/${Cn(n, 2)} = ${c}.` };
    }
    const [d, k, f] = pick(CARDS);
    return { text: `A card is drawn from a well-shuffled deck of 52. What is the probability that it is ${d}?`, ...fq(frac(k, 52), [frac(k + 1, 52), frac(k > 1 ? k - 1 : k + 2, 52), frac(52 - k, 52), frac(k, 13)]),
      hint: 'A deck has 4 suits of 13 cards. Watch for cards counted twice.', explain: `Favourable cards: ${f}. ${k}/52 = ${frac(k, 52)}.` };
  };

  /* ---------------- Permutations and combinations ---------------- */
  const REPW = ['LEVEL', 'APPLE', 'BANANA', 'LETTER', 'COFFEE', 'BALLOON', 'PEPPER', 'TOOTH', 'STREET', 'ACCESS', 'PUZZLE', 'COOKIE', 'RABBIT', 'DOODLE', 'GARAGE'];
  const UNIQ = ['PLAN', 'MIND', 'CLOUD', 'PRINT', 'BRAIN', 'FACE', 'NIGHT', 'PLANET', 'GARDEN', 'MOTHER'];
  const perm = l => {
    if (l === 1) {
      if (rnd() < 0.5) {
        const n = ri(4, 7);
        return { text: `In how many different orders can ${n} people stand in a line?`, ...mc(fact(n), [n * n, n * (n - 1), fact(n - 1), 2 ** n]),
          hint: 'The first spot has n choices, the next n − 1, and so on.', explain: `${n}! = ${[...Array(n)].map((_, i) => n - i).join(' × ')} = ${fmt(fact(n))}.` };
      }
      const w = pick(UNIQ), n = w.length;
      return { text: `How many different arrangements can be made from all the letters of ${w}?`, ...mc(fact(n), [fact(n - 1), n * n, fact(n) / 2, n ** 3]),
        hint: 'All the letters are different, so count the orders of n items.', explain: `${w} has ${n} different letters, so there are ${n}! = ${fmt(fact(n))} arrangements.` };
    }
    if (l === 2) {
      if (rnd() < 0.5) {
        const w = pick(REPW), cnt = {}; for (const ch of w) cnt[ch] = (cnt[ch] || 0) + 1;
        const rep = Object.entries(cnt).filter(([, k]) => k > 1), div = rep.reduce((a, [, k]) => a * fact(k), 1), n = fact(w.length) / div;
        return { text: `How many different arrangements can be made from all the letters of ${w}?`, ...mc(n, [fact(w.length), n * 2, n / 2, fact(w.length) / 2]),
          hint: 'Divide by the number of ways each repeated letter could swap with itself.',
          explain: `${w.length}! ÷ (${rep.map(([ch, k]) => `${k}! for ${ch}`).join(', ')}) = ${fmt(fact(w.length))} ÷ ${div} = ${fmt(n)}.` };
      }
      const n = ri(6, 10), k = ri(2, 4), c = Cn(n, k);
      return { text: `In how many ways can a team of ${k} be chosen from ${n} players?`, ...mc(c, [fact(n) / fact(n - k), Cn(n, k - 1), c + n, n * k]),
        hint: 'Order doesn’t matter in a team, so use combinations.', explain: `C(${n}, ${k}) = ${n}! ÷ (${k}! × ${n - k}!) = ${c}.` };
    }
    const v = ri(0, 2);
    if (v === 0) {
      const a = ri(5, 8), b = ri(3, 5), c = Cn(a, 2) * Cn(b, 2);
      return { text: `A team of 4 is picked from ${a} engineers and ${b} designers. In how many ways can it have exactly 2 designers?`, ...mc(c, [Cn(a + b, 4), Cn(a, 2) + Cn(b, 2), Cn(a, 2) * b, c * 2]),
        hint: 'Choose the designers and the engineers separately, then multiply.', explain: `Designers: C(${b}, 2) = ${Cn(b, 2)}. Engineers: C(${a}, 2) = ${Cn(a, 2)}. Total = ${Cn(b, 2)} × ${Cn(a, 2)} = ${c}.` };
    }
    if (v === 1) {
      const a = ri(5, 8), b = ri(2, 4), c = Cn(a + b, 3) - Cn(a, 3);
      return { text: `A group of 3 is picked from ${a} engineers and ${b} designers. In how many ways can it include at least one designer?`, ...mc(c, [Cn(a + b, 3), b * Cn(a + b - 1, 2), Cn(a, 3), c + b]),
        hint: 'Count all groups, then subtract the groups with no designer.', explain: `All groups: C(${a + b}, 3) = ${Cn(a + b, 3)}. Groups with no designer: C(${a}, 3) = ${Cn(a, 3)}. ${Cn(a + b, 3)} − ${Cn(a, 3)} = ${c}.` };
    }
    const n = ri(5, 7), c = 2 * fact(n - 1);
    return { text: `${n} friends sit in a row. In how many ways can they sit if two particular friends must sit together?`, ...mc(c, [fact(n - 1), fact(n), fact(n) - c, 2 * fact(n - 2)]),
      hint: 'Glue the pair into one block, then remember the pair can swap.', explain: `Treat the pair as one block: ${n - 1}! = ${fact(n - 1)} orders. The pair can swap inside the block, so × 2 = ${fmt(c)}.` };
  };

  /* ---------------- Seating arrangement ---------------- */
  const PERMS = {};
  const perms = n => PERMS[n] || (PERMS[n] = (function go(a) { if (a.length <= 1) return [a]; const o = []; a.forEach((x, i) => go([...a.slice(0, i), ...a.slice(i + 1)]).forEach(q => o.push([x, ...q]))); return o; })([...Array(n).keys()]));
  const NUMW = ['no', 'one', 'two', 'three', 'four'];
  const seating = l => {
    const n = l + 3, nm = [];
    for (const x of shuf(NAMES)) if (!nm.some(y => y[0] === x[0])) { nm.push(x); if (nm.length === n) break; }
    const P = perms(n), t = P[ri(0, P.length - 1)], pool = []; // t[person] = seat, 0 = left end
    for (let i = 0; i < n; i++) {
      if (t[i] === 0) pool.push([`${nm[i]} sits at the left end.`, q => q[i] === 0, 2, 'L']);
      if (t[i] === n - 1) pool.push([`${nm[i]} sits at the right end.`, q => q[i] === n - 1, 2, 'R']);
      if (t[i] === 0 || t[i] === n - 1) pool.push([`${nm[i]} sits at one of the ends.`, q => q[i] === 0 || q[i] === n - 1, 1, 'E']);
      if (n % 2 && t[i] === (n - 1) / 2) pool.push([`${nm[i]} sits in the middle.`, q => q[i] === (n - 1) / 2, 2, 'M']);
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const d = t[j] - t[i], g = Math.abs(d) - 1;
        if (d === 1) pool.push([`${nm[i]} sits immediately to the left of ${nm[j]}.`, q => q[j] - q[i] === 1, 2, `A${i}:${j}`]);
        if (d === 2) pool.push([`${nm[j]} sits second to the right of ${nm[i]}.`, q => q[j] - q[i] === 2, 1, '']);
        if (i < j && Math.abs(d) === 1) pool.push([`${nm[i]} sits next to ${nm[j]}.`, q => Math.abs(q[i] - q[j]) === 1, 1, '']);
        if (i < j && g >= 1) pool.push([`${g === 1 ? 'Exactly one person sits' : `Exactly ${NUMW[g]} people sit`} between ${nm[i]} and ${nm[j]}.`, q => Math.abs(q[i] - q[j]) === g + 1, 1, '']);
        if (i < j && g >= 1) pool.push([`${nm[i]} does not sit next to ${nm[j]}.`, q => Math.abs(q[i] - q[j]) > 1, 0, '']);
        if (d > 1) pool.push([`${nm[j]} sits somewhere to the right of ${nm[i]}.`, q => q[j] > q[i], 0, '']);
      }
    }
    const pref = l === 1 ? c => c[2] : l === 3 ? c => -c[2] : () => 0;
    const use = []; let cand = P;
    for (const c of shuf(pool).sort((a, b) => pref(b) - pref(a))) {
      const nx = cand.filter(c[1]);
      if (nx.length < cand.length) { use.push(c); cand = nx; }
      if (cand.length === 1) break;
    }
    if (cand.length !== 1) return null;
    for (const c of shuf(use.slice())) { const rest = use.filter(x => x !== c); if (P.filter(q => rest.every(x => x[1](q))).length === 1) use.splice(use.indexOf(c), 1); }
    const at = s => nm[t.indexOf(s)], keys = use.map(c => c[3]), qs = [];
    if (!keys.includes('L')) qs.push(['Who sits at the left end?', at(0)]);
    if (!keys.includes('R')) qs.push(['Who sits at the right end?', at(n - 1)]);
    if (n % 2 && !keys.includes('M')) qs.push(['Who sits in the middle?', at((n - 1) / 2)]);
    for (let s2 = 0; s2 < n - 1; s2++) if (!keys.includes(`A${t.indexOf(s2)}:${t.indexOf(s2 + 1)}`)) qs.push([`Who sits immediately to the right of ${at(s2)}?`, at(s2 + 1)]);
    qs.push([`Who sits second from the left?`, at(1)]);
    const [qq, ans] = pick(qs), order = [...Array(n).keys()].map(at);
    return { text: qq, lines: [`${['Four', 'Five', 'Six'][n - 4]} friends, ${nm.slice(0, -1).join(', ')} and ${nm[n - 1]}, sit in a row facing north. Left and right are their own.`, ...shuf(use).map(c => c[0])],
      ...mc(ans, shuf(nm.filter(x => x !== ans)), x => x),
      hint: 'Fix anyone at an end or in the middle first, then attach the pairs that sit side by side.',
      explain: `Only one order fits every clue. From left to right: ${order.join(', ')}. So the answer is ${ans}.` };
  };

  /* ---------------- Direction sense ---------------- */
  const D8 = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const VEC = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
  const TRI = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25]];
  const dirOf = (x, y) => D8[VEC.findIndex(([a, b]) => a === Math.sign(x) && b === Math.sign(y))];
  const directions = l => {
    const who = pick(NAMES);
    if (l === 3 && rnd() < 0.4) {
      const st = pick([0, 2, 4, 6]), steps = []; let h = st, net = 0;
      for (let i = 0; i < 3; i++) { const dg = pick([45, 90, 135, 180, 225, 270]), cw = rnd() < 0.5, k = (cw ? 1 : -1) * dg / 45; net += k; h = ((h + k) % 8 + 8) % 8; steps.push([dg, cw, k]); }
      const flip = ((st + net - 2 * steps[0][2]) % 8 + 8) % 8;
      return { text: `${who} faces ${D8[st]}, then turns ${steps.map(([dg, cw]) => `${dg}° ${cw ? 'clockwise' : 'anticlockwise'}`).join(', then ')}. Which way does ${who} face now?`,
        ...mc(D8[h], [D8[flip], D8[(h + 4) % 8], D8[(h + 1) % 8], D8[(h + 7) % 8]], x => x),
        hint: 'Count in 45° steps: clockwise adds, anticlockwise subtracts.',
        explain: `In 45° steps the turns are ${steps.map(s3 => (s3[2] > 0 ? '+' : '−') + Math.abs(s3[2])).join(', ')}: a net ${net > 0 ? '+' : net < 0 ? '−' : ''}${Math.abs(net)}. From ${D8[st]} that ends at ${D8[h]}.` };
    }
    let x = 0, y = 0, parts = [], walked = 0, legs;
    if (l === 1) {
      const [a, b] = shuf(pick(TRI).slice(0, 2)), h0 = pick([0, 2, 4, 6]), right = rnd() < 0.5, h1 = (h0 + (right ? 2 : 6)) % 8;
      x = VEC[h0][0] * a + VEC[h1][0] * b; y = VEC[h0][1] * a + VEC[h1][1] * b; walked = a + b;
      parts = [`${who} walks ${a} km ${D8[h0]}`, `turns ${right ? 'right' : 'left'} and walks ${b} km`];
    } else {
      const nl = l === 2 ? 3 : 5; let ok = false;
      for (let tr = 0; tr < 4000 && !ok; tr++) {
        let h = pick([0, 2, 4, 6]); x = 0; y = 0; walked = 0; parts = []; legs = [];
        for (let i = 0; i < nl; i++) {
          const d = ri(2, 12); let txt;
          if (i) { const right = rnd() < 0.5; h = (h + (right ? 2 : 6)) % 8; txt = `turns ${right ? 'right' : 'left'} and walks ${d} km`; } else txt = `${who} walks ${d} km ${D8[h]}`;
          x += VEC[h][0] * d; y += VEC[h][1] * d; walked += d; parts.push(txt);
        }
        const ax = Math.abs(x), ay = Math.abs(y);
        ok = ax && ay && TRI.some(([a, b]) => (a === ax && b === ay) || (a === ay && b === ax));
      }
      if (!ok) return null;
    }
    const ax = Math.abs(x), ay = Math.abs(y), c = Math.round(Math.hypot(x, y)), story = parts.join(', then ') + '.';
    const pos = `${ax} km ${x > 0 ? 'east' : 'west'} and ${ay} km ${y > 0 ? 'north' : 'south'} of the start`;
    if (rnd() < 0.5) {
      return { text: `How far is ${who} from the starting point?`, lines: [story], ...mc(c, [ax + ay, walked, c + 2, c - 1], v => v + ' km'),
        hint: 'Add up the east–west and north–south moves separately, then use Pythagoras.',
        explain: `${who} ends ${pos}. Distance = √(${ax}² + ${ay}²) = √${ax * ax + ay * ay} = ${c} km.` };
    }
    const dI = D8.indexOf(dirOf(x, y));
    return { text: `In which direction is ${who} from the starting point?`, lines: [story], ...mc(D8[dI], [D8[(dI + 4) % 8], D8[(dI + 2) % 8], D8[(dI + 6) % 8]], v => v),
      hint: 'Track the net east–west and north–south moves; their signs give the direction.',
      explain: `${who} ends ${pos}, so ${who} is ${D8[dI]} of the starting point.` };
  };

  /* ---------------- Mirror images ---------------- */
  const T8 = { id: (r, c) => [r, c], h: (r, c, n) => [r, n - 1 - c], v: (r, c, n) => [n - 1 - r, c], r180: (r, c, n) => [n - 1 - r, n - 1 - c],
    cw: (r, c, n) => [c, n - 1 - r], ccw: (r, c, n) => [n - 1 - c, r], tr: (r, c) => [c, r], atr: (r, c, n) => [n - 1 - c, n - 1 - r] };
  const TNAME = { id: 'the figure unchanged', h: 'the figure flipped left to right', v: 'the figure flipped top to bottom', r180: 'the figure turned 180°',
    cw: 'the figure turned 90° clockwise', ccw: 'the figure turned 90° anticlockwise', tr: 'the figure flipped across its top-left to bottom-right diagonal', atr: 'the figure flipped across its other diagonal' };
  const mirror = l => {
    const n = l === 1 ? 3 : 4, k = l === 1 ? 3 : 5, cells = shuf([...Array(n * n).keys()]).slice(0, k + 1).map(i => [Math.floor(i / n), i % n]);
    const keyOf = tf => cells.map(([r, c], i) => T8[tf](r, c, n).join(',') + (i ? '' : '*')).sort().join('|');
    if (new Set(Object.keys(T8).map(keyOf)).size < 8) return null;
    const S2 = 26, draw = (tf, line) => {
      const w = n * S2 + 8 + (line === 'r' ? 16 : 0), h = n * S2 + 8 + (line === 'b' ? 16 : 0);
      let o = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Grid figure">`;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) o += `<rect x="${4 + c * S2}" y="${4 + r * S2}" width="${S2}" height="${S2}" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="1.5"/>`;
      cells.forEach(([r, c], i) => { const [a, b] = T8[tf](r, c, n); o += `<rect x="${6 + b * S2}" y="${6 + a * S2}" width="${S2 - 4}" height="${S2 - 4}" rx="3" fill="${i ? 'currentColor' : 'var(--acc)'}"/>`; });
      if (line === 'r') o += `<line x1="${n * S2 + 16}" y1="2" x2="${n * S2 + 16}" y2="${h - 2}" stroke="var(--acc)" stroke-width="3" stroke-dasharray="6 5"/>`;
      if (line === 'b') o += `<line x1="2" y1="${n * S2 + 16}" x2="${w - 2}" y2="${n * S2 + 16}" stroke="var(--acc)" stroke-width="3" stroke-dasharray="6 5"/>`;
      return o + '</svg>';
    };
    let ask, ans, wr, line = '', ex;
    if (l === 1) { ask = 'A mirror stands along the dashed line. Which option is the mirror image of the figure?'; ans = 'h'; wr = ['id', 'v', 'r180']; line = 'r'; ex = 'A mirror on the right swaps left and right; top and bottom stay where they are.'; }
    else if (l === 2 && rnd() < 0.5) { ask = 'A mirror lies along the dashed line below the figure. Which option is its reflection?'; ans = 'v'; wr = ['h', 'r180', 'id']; line = 'b'; ex = 'A mirror below swaps top and bottom; left and right stay where they are.'; }
    else if (l === 2) { ask = 'Which option shows the figure turned 90° clockwise?'; ans = 'cw'; wr = ['ccw', 'h', 'tr']; ex = 'Turning 90° clockwise sends the top row to the right-hand column and the left column to the top row.'; }
    else if (rnd() < 0.5) { ask = 'The figure is turned 90° clockwise, then reflected in a mirror on its right. Which option shows the result?'; ans = 'tr'; wr = ['cw', 'h', 'atr']; ex = 'Turning 90° clockwise and then mirroring left to right is the same as flipping across the top-left to bottom-right diagonal: row r, column c moves to row c, column r.'; }
    else { ask = 'The figure is turned 180°, then reflected in a mirror on its right. Which option shows the result?'; ans = 'v'; wr = ['r180', 'h', 'id']; ex = 'Turning 180° flips the figure both ways. The mirror then undoes the left-right flip, so only a top-to-bottom flip is left.'; }
    const opts = shuf([ans, ...wr]);
    return { text: ask, svg: draw('id', line), optSvg: opts.map(tf => draw(tf)), options: opts.map(tf => TNAME[tf]), aria: opts.map((_, i) => `Figure ${'ABCD'[i]}`), answer: opts.indexOf(ans),
      hint: 'Follow the pink square first, then check one black square.', explain: `${ex} The answer is ${TNAME[ans]}.` };
  };

  /* ---------------- Number grids ---------------- */
  const NG = {
    1: [[(a, b) => a + b, (a, b) => `${a} + ${b}`], [(a, b) => a * b, (a, b) => `${a} × ${b}`], [(a, b) => a - b, (a, b) => `${a} − ${b}`], [(a, b) => 2 * a + b, (a, b) => `2 × ${a} + ${b}`]],
    2: [[(a, b) => (a + b) * 2, (a, b) => `(${a} + ${b}) × 2`], [(a, b) => a * a + b, (a, b) => `${a}² + ${b}`], [(a, b) => a * b - a, (a, b) => `${a} × ${b} − ${a}`], [(a, b) => a * b + 1, (a, b) => `${a} × ${b} + 1`], [(a, b) => a * b - b, (a, b) => `${a} × ${b} − ${b}`]],
    3: [[(a, b) => a * a + b * b, (a, b) => `${a}² + ${b}²`], [(a, b) => (a + b) ** 2, (a, b) => `(${a} + ${b})²`], [(a, b) => a * a - b * b, (a, b) => `${a}² − ${b}²`], [(a, b) => a * b - (a + b), (a, b) => `${a} × ${b} − (${a} + ${b})`], [(a, b) => a ** 3 - b, (a, b) => `${a}³ − ${b}`]],
  };
  const numgrid = l => {
    const R = NG[l], ix = ri(0, R.length - 1), [f, d] = R[ix], rows = [];
    while (rows.length < 3) { const a = ri(3, 9), b = ri(2, a - 1); if (!rows.some(r => r[0] === a || r[1] === b)) rows.push([a, b]); }
    if (R.some((g, j) => j !== ix && rows.slice(0, 2).every(([a, b]) => g[0](a, b) === f(a, b)))) return null;
    const [a3, b3] = rows[2], ans = f(a3, b3);
    const cells = rows.flatMap(([a, b], i) => [a, b, i === 2 ? '?' : f(a, b)]);
    return { text: 'Each row follows the same rule. What number replaces the question mark?', html: `<div class="ng" role="img" aria-label="Grid: ${cells.join(', ')}">${cells.map(c => `<span class="${c === '?' ? 'q' : ''}">${c}</span>`).join('')}</div>`,
      note: `Grid rows: ${rows.map(([a, b], i) => `${a}, ${b}, ${i === 2 ? '?' : f(a, b)}`).join(' / ')}.`,
      ...mc(ans, [...R.filter((_, j) => j !== ix).map(g => g[0](a3, b3)), ans + 1]),
      hint: 'Use the first two numbers in a row to make the third. Test your rule on both complete rows.',
      explain: `The third number is made from the first two: ${rows.slice(0, 2).map(([a, b]) => `${d(a, b)} = ${f(a, b)}`).join(' and ')}. So ${d(a3, b3)} = ${ans}.` };
  };

  /* ---------------- Trading ---------------- */
  // Chart questions are for learning to read charts: patterns describe what traders usually expect, not what will happen.
  const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
  const flipA = a => a.map(([t, v, g]) => [t, 1 - v, g]);
  // Chart pattern templates: anchor points [time 0-1, level 0-1, group]. Anchors in one group sit at about the same level.
  const HS = [[0, .15], [.14, .62, 's'], [.26, .45, 'n'], [.42, .9], [.57, .45, 'n'], [.71, .62, 's'], [.83, .45, 'n'], [1, .12]];
  const DT = [[0, .12], [.25, .85, 'p'], [.45, .5], [.66, .85, 'p'], [.82, .5], [1, .18]];
  const TT = [[0, .12], [.18, .82, 'p'], [.32, .55, 'n'], [.48, .82, 'p'], [.62, .55, 'n'], [.77, .82, 'p'], [.88, .55, 'n'], [1, .2]];
  const AT = [[0, .1], [.15, .78, 'r'], [.27, .42], [.41, .78, 'r'], [.52, .55], [.64, .78, 'r'], [.73, .66], [.82, .78, 'r'], [1, 1]];
  const BF = [[0, .05], [.3, .8], [.38, .68], [.45, .76], [.53, .62], [.6, .7], [.68, .57], [.75, .64], [1, 1]];
  const RW = [[0, .05], [.12, .45], [.22, .3], [.36, .62], [.46, .48], [.58, .74], [.67, .62], [.77, .82], [.85, .74], [1, .3]];
  const art = s => /^[aeiou8]/i.test(String(s)) ? 'an' : 'a';
  const CP = [
    { k: 'hs', name: 'Head and shoulders', lv: 1, sig: 'Bearish reversal', a: HS, near: ['tt', 'dt'], ex: 'Three peaks with the middle one highest, and the troughs between them forming a neckline. After a rise it usually marks a top, and a break below the neckline is read as bearish.' },
    { k: 'ihs', name: 'Inverse head and shoulders', lv: 1, sig: 'Bullish reversal', a: flipA(HS), near: ['tb', 'db'], ex: 'Three troughs with the middle one lowest, and the peaks between them forming a neckline. After a fall it usually marks a bottom, and a break above the neckline is read as bullish.' },
    { k: 'dt', name: 'Double top', lv: 1, sig: 'Bearish reversal', a: DT, near: ['tt', 'hs'], ex: 'Two peaks at about the same level with a trough between them, after a rise. A break below that trough is read as a bearish reversal.' },
    { k: 'db', name: 'Double bottom', lv: 1, sig: 'Bullish reversal', a: flipA(DT), near: ['tb', 'ihs'], ex: 'Two lows at about the same level with a peak between them, after a fall. A break above that peak is read as a bullish reversal.' },
    { k: 'tt', name: 'Triple top', lv: 2, sig: 'Bearish reversal', a: TT, near: ['dt', 'hs'], ex: 'Three peaks at about the same level, after a rise: buyers fail three times at the same price. A break below the troughs is read as bearish.' },
    { k: 'tb', name: 'Triple bottom', lv: 2, sig: 'Bullish reversal', a: flipA(TT), near: ['db', 'ihs'], ex: 'Three lows at about the same level, after a fall: sellers fail three times at the same price. A break above the peaks is read as bullish.' },
    { k: 'at', name: 'Ascending triangle', lv: 1, sig: 'Bullish continuation', a: AT, near: ['rw', 'st'], ex: 'A flat ceiling with rising lows: buyers keep stepping in at higher prices. It usually breaks upward and continues the rise.' },
    { k: 'dsc', name: 'Descending triangle', lv: 1, sig: 'Bearish continuation', a: flipA(AT), near: ['fw', 'st'], ex: 'A flat floor with falling highs: sellers keep pressing at lower prices. It usually breaks downward and continues the fall.' },
    { k: 'st', name: 'Symmetrical triangle', lv: 2, sig: null, a: [[0, .1], [.15, .85], [.27, .3], [.4, .75], [.52, .42], [.63, .66], [.73, .5], [.82, .6], [1, .95]], near: ['at', 'dsc'], ex: 'Falling highs and rising lows that squeeze together. It can break either way, though most often in the direction of the trend before it.' },
    { k: 'bf', name: 'Bull flag', lv: 1, sig: 'Bullish continuation', a: BF, near: ['fw', 'at'], ex: 'A sharp rise (the pole), then a small channel drifting down (the flag). It usually breaks upward and continues the rise.' },
    { k: 'brf', name: 'Bear flag', lv: 1, sig: 'Bearish continuation', a: flipA(BF), near: ['rw', 'dsc'], ex: 'A sharp fall (the pole), then a small channel drifting up (the flag). It usually breaks downward and continues the fall.' },
    { k: 'rw', name: 'Rising wedge', lv: 2, sig: 'Bearish reversal', a: RW, near: ['at', 'brf'], ex: 'Highs and lows both rising but squeezing together, so the rise is losing strength. It usually breaks downward.' },
    { k: 'fw', name: 'Falling wedge', lv: 2, sig: 'Bullish reversal', a: flipA(RW), near: ['dsc', 'bf'], ex: 'Highs and lows both falling but squeezing together, so the fall is losing strength. It usually breaks upward.' },
    { k: 'ch', name: 'Cup and handle', lv: 2, sig: 'Bullish continuation', smooth: true, a: [[0, .2], [.12, .78, 'r'], [.22, .52], [.32, .36], [.4, .32], [.48, .36], [.58, .52], [.68, .78, 'r'], [.74, .7], [.8, .65], [.86, .7], [.91, .78], [1, 1]], near: ['rb', 'db'], ex: 'A rounded dip back to an earlier high (the cup), then a small pullback (the handle). A break above the rim is read as bullish.' },
    { k: 'rb', name: 'Rounding bottom', lv: 2, sig: 'Bullish reversal', smooth: true, a: [[0, .95], [.14, .62], [.27, .38], [.39, .25], [.5, .22], [.61, .25], [.73, .38], [.86, .62], [1, .88]], near: ['ch', 'db'], ex: 'A slow, rounded turn from falling to rising, with no sharp low: control passes gradually from sellers to buyers. It is read as a bullish reversal.' }
  ];
  const CPK = Object.fromEntries(CP.map(p => [p.k, p]));
  const CPS = ['Bullish reversal', 'Bearish reversal', 'Bullish continuation', 'Bearish continuation'];
  const cr = (p0, p1, p2, p3, f) => .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f);
  // Turn anchors into a noisy price path of n points.
  function pricePath(an, n, noise, jit, smooth) {
    const g = {}, last = an[an.length - 1][0];
    const A = an.map(([t, v, k], i) => {
      const dt = i && i < an.length - 1 ? (rnd() - .5) * .03 : 0;
      const dv = k ? (k in g ? g[k] : (g[k] = (rnd() - .5) * jit)) + (rnd() - .5) * jit * .3 : (rnd() - .5) * jit * 2;
      return [(t + dt) / last, v + dv];
    });
    const out = []; let nz = 0, j = 0;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      while (j < A.length - 2 && t > A[j + 1][0]) j++;
      const [t1, p1] = A[j], [t2, p2] = A[j + 1], f = Math.min(1, Math.max(0, (t - t1) / (t2 - t1)));
      const v = smooth ? cr((A[j - 1] || A[j])[1], p1, p2, (A[j + 2] || A[j + 1])[1], f) : p1 + (p2 - p1) * f;
      nz = nz * .55 + gauss() * noise;
      out.push(v + nz);
    }
    return out;
  }
  function lineSvg(vals, levels = []) {
    const W = 600, H = 300, L = 12, R = 12, T = levels.length ? 36 : 18, B = 18;
    const all = vals.concat(levels.map(x => x.p)), lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * .06 || 1;
    const X = i => L + (W - L - R) * i / (vals.length - 1), Y = v => T + (H - T - B) * (hi + pad - v) / (hi - lo + 2 * pad);
    let o = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of a share price${levels.length ? ', with dashed lines at ' + levels.map(x => x.t).join(' and ') : ''}">`;
    for (let k = 0; k <= 4; k++) { const y = (T + (H - T - B) * k / 4).toFixed(1); o += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="var(--line)" stroke-width="1.5"/>`; }
    o += `<path d="${vals.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('')}" fill="none" stroke="var(--c2)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    for (const lv of levels) {
      const y = Y(lv.p);
      o += `<line x1="${L}" x2="${W - R}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--acc)" stroke-width="2.5" stroke-dasharray="9 6"/><text x="${L + 6}" y="${(y - 9).toFixed(1)}" font-size="22" font-weight="700" fill="var(--ink)" stroke="var(--panel)" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${lv.t}</text>`;
    }
    return o + '</svg>';
  }
  const signed = x => (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(x));
  // Measured-move targets: [pattern, level of key 1, level of key 2, question, answer, wrong answers, explanation]
  function target() {
    const k = pick(['hs', 'ihs', 'dt', 'db', 'at', 'dsc', 'bf', 'ch']), P = CPK[k];
    const N = ri(24, 180) * 5, d = ri(2, 9) * 10, vals = pricePath(P.a, ri(54, 66), .008, 0, P.smooth);
    const lv = { hs: [.45, .9], ihs: [.55, .1], dt: [.5, .85], db: [.5, .15], at: [.78, .42], dsc: [.22, .58], ch: [.78, .32], bf: [.05, .8] }[k];
    const k2 = k === 'bf' || ['hs', 'dt', 'dsc'].includes(k) ? N + d : N - d; // price at the second key level
    const map = v => N + (v - lv[0]) / (lv[1] - lv[0]) * (k2 - N), px = vals.map(map);
    const hint = 'Measure the height of the pattern, then project it from the breakout level in the direction of the breakout.';
    const caveat = ' Measured moves are rules of thumb, not promises.';
    if (k === 'bf') {
      const A = N, Bp = N + d, C = Math.round(map(.66) / 5) * 5, ans = C + d;
      return { text: `A bull flag has formed. The pole rose from ${fmt(A)} to ${fmt(Bp)}, and price has just broken out of the flag at ${fmt(C)}. What target does the measured move give?`,
        svg: lineSvg(px, [{ p: Bp, t: `Pole top ${fmt(Bp)}` }, { p: A, t: `Pole start ${fmt(A)}` }]), ...mc(ans, [Bp + d, C + d / 2, Bp, C + 2 * d]), hint,
        explain: `The pole is ${fmt(d)} tall (${fmt(Bp)} − ${fmt(A)}). Add it to the breakout price: ${fmt(C)} + ${fmt(d)} = ${fmt(ans)}.${caveat}` };
    }
    const T = {
      hs: [`A head and shoulders has formed. The head peaked at ${fmt(N + d)} and the neckline is at ${fmt(N)}. If price breaks below the neckline, what target does the measured move give?`, -1, 'Head', 'Neckline'],
      ihs: [`An inverse head and shoulders has formed. The head bottomed at ${fmt(N - d)} and the neckline is at ${fmt(N)}. If price breaks above the neckline, what target does the measured move give?`, 1, 'Neckline', 'Head'],
      dt: [`A double top has formed, with both peaks near ${fmt(N + d)} and the trough between them at ${fmt(N)}. If price breaks below that trough, what target does the measured move give?`, -1, 'Peaks', 'Trough'],
      db: [`A double bottom has formed, with both lows near ${fmt(N - d)} and the peak between them at ${fmt(N)}. If price breaks above that peak, what target does the measured move give?`, 1, 'Peak', 'Lows'],
      at: [`An ascending triangle has resistance at ${fmt(N)}, and its first low inside the triangle was ${fmt(N - d)}. If price breaks above resistance, what target does the measured move give?`, 1, 'Resistance', 'First low'],
      dsc: [`A descending triangle has support at ${fmt(N)}, and its first high inside the triangle was ${fmt(N + d)}. If price breaks below support, what target does the measured move give?`, -1, 'First high', 'Support'],
      ch: [`A cup and handle has its rim at ${fmt(N)} and the bottom of the cup at ${fmt(N - d)}. If price breaks above the rim, what target does the measured move give?`, 1, 'Rim', 'Cup bottom']
    }[k];
    // hiName labels the upper key level and loName the lower one.
    const [text, dir, hiName, loName] = T, ans = N + dir * d, other = N - dir * d, top = Math.max(N, other), bot = Math.min(N, other);
    const levels = [{ p: top, t: `${hiName} ${fmt(top)}` }, { p: bot, t: `${loName} ${fmt(bot)}` }];
    return { text, svg: lineSvg(px, levels), ...mc(ans, [other, N + dir * d / 2, N + dir * 2 * d]), hint,
      explain: `The pattern is ${fmt(d)} tall (${hiName.toLowerCase()} ${fmt(top)} − ${loName.toLowerCase()} ${fmt(bot)}). Project it ${dir > 0 ? 'up' : 'down'} from the breakout level: ${fmt(N)} ${dir > 0 ? '+' : '−'} ${fmt(d)} = ${fmt(ans)}.${caveat}` };
  }
  const chartp = l => {
    const r = rnd(), type = l === 1 ? 'name' : l === 2 ? (r < .55 ? 'name' : r < .8 ? 'signal' : 'target') : (r < .4 ? 'name' : r < .7 ? 'signal' : 'target');
    if (type === 'target') return target();
    const pool = CP.filter(p => p.lv <= l && (type !== 'signal' || p.sig)), p = pick(pool), cut = type === 'signal' || l === 3;
    const noise = [0, .012, .022, .032][l], jit = [0, .03, .05, .06][l];
    const svg = lineSvg(pricePath(cut ? p.a.slice(0, -1) : p.a, ri(40, 52) + l * 6, noise, jit, p.smooth));
    if (type === 'signal') return { text: 'This pattern has just formed. What does it usually signal?', svg, ...mc(p.sig, CPS.filter(x => x !== p.sig), x => x),
      hint: 'Name the pattern first, then check the trend that came before it.', explain: `This is ${art(p.name)} ${p.name.toLowerCase()}. ${p.ex} Patterns fail often, so traders wait for the breakout and set a stop-loss.` };
    const names = CP.filter(q => q.lv <= (l === 1 ? 1 : 2));
    const wr = shuf(p.near.filter(k => names.includes(CPK[k]))).concat(shuf(names.filter(q => q !== p && !p.near.includes(q.k))).map(q => q.k)).map(k => CPK[k].name);
    return { text: cut ? 'Which chart pattern is forming here?' : 'Which chart pattern is this?', svg, ...mc(p.name, wr, x => x),
      hint: 'Count the peaks and troughs, compare their heights, and check whether the lines through them are flat, rising or squeezing together.', explain: p.ex };
  };

  // Candlesticks. Each shape returns candles as [open, close, upper wick, lower wick], relative to the previous close.
  const flipC = cs => cs.map(([o, c, u, w]) => [-o, -c, w, u]);
  const SH = {
    doji: () => { const o = gauss() * .1; return [[o, o + (rnd() - .5) * .06, 1 + rnd() * .8, 1 + rnd() * .8]]; },
    spin: () => { const o = gauss() * .1, b = .42 + rnd() * .15; return [[o, o + (rnd() < .5 ? b : -b), .9 + rnd() * .5, .9 + rnd() * .5]]; },
    low: () => { const o = -.1 + gauss() * .08, b = .45 + rnd() * .2; return [[o, o + (rnd() < .6 ? b : -b), rnd() * .06, b * (2.4 + rnd() * .8)]]; },
    up: () => { const o = .1 + gauss() * .08, b = .45 + rnd() * .2; return [[o, o + (rnd() < .6 ? -b : b), b * (2.4 + rnd() * .8), rnd() * .06]]; },
    maru: () => { const o = gauss() * .1; return [[o, o + 2.4 + rnd() * .6, rnd() * .03, rnd() * .03]]; },
    engulf: () => { const o1 = .1, c1 = o1 - (.5 + rnd() * .2), o2 = c1 - .15 - rnd() * .1; return [[o1, c1, .15, .15], [o2, o1 + .3 + rnd() * .4, .1 + rnd() * .15, .1]]; },
    harami: () => { const o1 = .1, c1 = o1 - (1.8 + rnd() * .4), o2 = c1 + .35; return [[o1, c1, .12, .12], [o2, o2 + .5 + rnd() * .2, .1, .1]]; },
    pierce: () => { const o1 = .1, b = 1.6 + rnd() * .3, c1 = o1 - b, o2 = c1 - .3 - rnd() * .15; return [[o1, c1, .1, .1], [o2, c1 + b * (.62 + rnd() * .14), .1, .1]]; },
    star: () => { const o1 = .1, b = 1.8 + rnd() * .3, c1 = o1 - b, o2 = c1 - .35, c2 = o2 + (rnd() - .5) * .25; return [[o1, c1, .1, .1], [o2, c2, .15, .15], [Math.max(o2, c2) + .1, c1 + b * (.68 + rnd() * .2), .1, .1]]; },
    soldiers: () => { const out = []; let c = -.2, b0 = 0; for (let i = 0; i < 3; i++) { const b = 1.2 + rnd() * .4, o = i ? c - b0 * (.3 + rnd() * .2) : c; out.push([o, o + b, .1 + rnd() * .1, .1 + rnd() * .1]); c = o + b; b0 = b; } return out; }
  };
  const CDL = [
    { k: 'doji', name: 'Doji', a: 'a doji', lv: 1, sh: SH.doji, ctx: 'any', sig: 'Indecision', near: ['spin'], ex: 'Open and close are almost equal, with wicks on both sides: buyers and sellers ended level. It signals indecision.' },
    { k: 'spin', name: 'Spinning top', a: 'a spinning top', lv: 2, sh: SH.spin, ctx: 'any', sig: 'Indecision', near: ['doji'], ex: 'A small body with wicks of similar length on both sides. Neither side took control, so it signals indecision.' },
    { k: 'ham', name: 'Hammer', a: 'a hammer', lv: 1, sh: SH.low, ctx: 'down', sig: 'Bullish reversal', near: ['hang', 'invh'], ex: 'A small body at the top of a long lower wick, after a fall. Sellers pushed price down, but buyers drove it back up: a possible bullish reversal.' },
    { k: 'hang', name: 'Hanging man', a: 'a hanging man', lv: 2, sh: SH.low, ctx: 'up', sig: 'Bearish reversal', near: ['ham', 'star'], ex: 'The same shape as a hammer, a small body on a long lower wick, but after a rise. It warns that sellers are getting active: a possible bearish reversal.' },
    { k: 'invh', name: 'Inverted hammer', a: 'an inverted hammer', lv: 2, sh: SH.up, ctx: 'down', sig: 'Bullish reversal', near: ['star', 'ham'], ex: 'A small body at the bottom of a long upper wick, after a fall. Buyers tried to push up: a possible bullish reversal if the next candle confirms it.' },
    { k: 'star', name: 'Shooting star', a: 'a shooting star', lv: 1, sh: SH.up, ctx: 'up', sig: 'Bearish reversal', near: ['invh', 'hang'], ex: 'A small body at the bottom of a long upper wick, after a rise. Buyers pushed up, but sellers drove price back down: a possible bearish reversal.' },
    { k: 'bmaru', name: 'Bullish marubozu', a: 'a bullish marubozu', lv: 1, sh: SH.maru, ctx: 'any', sig: null, near: ['beng'], ex: 'A long rising candle with almost no wicks: buyers were in control from the open to the close.' },
    { k: 'smaru', name: 'Bearish marubozu', a: 'a bearish marubozu', lv: 1, sh: () => flipC(SH.maru()), ctx: 'any', sig: null, near: ['seng'], ex: 'A long falling candle with almost no wicks: sellers were in control from the open to the close.' },
    { k: 'beng', name: 'Bullish engulfing', a: 'a bullish engulfing pattern', lv: 2, sh: SH.engulf, ctx: 'down', sig: 'Bullish reversal', near: ['bhar', 'pierce'], ex: 'After a fall, a small falling candle is followed by a rising candle whose body completely covers it. It is read as a bullish reversal.' },
    { k: 'seng', name: 'Bearish engulfing', a: 'a bearish engulfing pattern', lv: 2, sh: () => flipC(SH.engulf()), ctx: 'up', sig: 'Bearish reversal', near: ['shar', 'cloud'], ex: 'After a rise, a small rising candle is followed by a falling candle whose body completely covers it. It is read as a bearish reversal.' },
    { k: 'bhar', name: 'Bullish harami', a: 'a bullish harami', lv: 2, sh: SH.harami, ctx: 'down', sig: 'Bullish reversal', near: ['beng', 'pierce'], ex: 'After a fall, a long falling candle is followed by a small rising candle that sits inside its body. Selling is slowing: a possible bullish reversal.' },
    { k: 'shar', name: 'Bearish harami', a: 'a bearish harami', lv: 2, sh: () => flipC(SH.harami()), ctx: 'up', sig: 'Bearish reversal', near: ['seng', 'cloud'], ex: 'After a rise, a long rising candle is followed by a small falling candle that sits inside its body. Buying is slowing: a possible bearish reversal.' },
    { k: 'pierce', name: 'Piercing line', a: 'a piercing line', lv: 2, sh: SH.pierce, ctx: 'down', sig: 'Bullish reversal', near: ['beng', 'bhar'], ex: 'After a fall, a rising candle opens below the previous close and closes above the middle of the previous falling candle. It is read as a bullish reversal.' },
    { k: 'cloud', name: 'Dark cloud cover', a: 'a dark cloud cover', lv: 2, sh: () => flipC(SH.pierce()), ctx: 'up', sig: 'Bearish reversal', near: ['seng', 'shar'], ex: 'After a rise, a falling candle opens above the previous close and closes below the middle of the previous rising candle. It is read as a bearish reversal.' },
    { k: 'morn', name: 'Morning star', a: 'a morning star', lv: 3, sh: SH.star, ctx: 'down', sig: 'Bullish reversal', near: ['bhar', 'pierce'], ex: 'A long falling candle, then a small candle that gaps lower, then a long rising candle that closes well into the first. It is read as a bullish reversal at the end of a fall.' },
    { k: 'even', name: 'Evening star', a: 'an evening star', lv: 3, sh: () => flipC(SH.star()), ctx: 'up', sig: 'Bearish reversal', near: ['shar', 'cloud'], ex: 'A long rising candle, then a small candle that gaps higher, then a long falling candle that closes well into the first. It is read as a bearish reversal at the end of a rise.' },
    { k: 'tws', name: 'Three white soldiers', a: 'the three white soldiers pattern', lv: 3, sh: SH.soldiers, ctx: 'down', sig: 'Bullish reversal', near: ['bmaru', 'morn'], ex: 'Three long rising candles in a row, each opening inside the previous body and closing higher. It shows strong buying after a fall.' },
    { k: 'tbc', name: 'Three black crows', a: 'the three black crows pattern', lv: 3, sh: () => flipC(SH.soldiers()), ctx: 'up', sig: 'Bearish reversal', near: ['smaru', 'even'], ex: 'Three long falling candles in a row, each opening inside the previous body and closing lower. It shows strong selling after a rise.' }
  ];
  const CDK = Object.fromEntries(CDL.map(c => [c.k, c]));
  const SIGC = ['Bullish reversal', 'Bearish reversal', 'Indecision', 'Trend continuation'];
  function candleSvg(cs, hl) {
    const W = 600, H = 300, T = 18, B = 18, n = cs.length, slot = (W - 16) / n, bw = Math.max(8, slot * .58);
    const lo = Math.min(...cs.map(c => c.l)), hi = Math.max(...cs.map(c => c.h)), pad = (hi - lo) * .05;
    const Y = v => T + (H - T - B) * (hi + pad - v) / (hi - lo + 2 * pad), X = i => 8 + slot * (i + .5), f = v => v.toFixed(1);
    let o = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Candlestick chart with the last ${hl === 1 ? 'candle' : hl + ' candles'} highlighted">`;
    o += `<rect x="${f(8 + slot * (n - hl) + 2)}" y="4" width="${f(slot * hl - 4)}" height="${H - 8}" rx="10" fill="var(--soft)" stroke="var(--acc)" stroke-width="2" stroke-dasharray="7 5"/>`;
    cs.forEach((c, i) => {
      const up = c.c > c.o, col = up ? 'var(--c3)' : 'var(--ink)', x = X(i), yt = Y(Math.max(c.o, c.c)), yb = Y(Math.min(c.o, c.c));
      o += `<line x1="${f(x)}" x2="${f(x)}" y1="${f(Y(c.h))}" y2="${f(Y(c.l))}" stroke="${col}" stroke-width="2.5"/><rect x="${f(x - bw / 2)}" y="${f(yt)}" width="${f(bw)}" height="${f(Math.max(2.5, yb - yt))}" fill="${up ? 'var(--panel)' : col}" stroke="${col}" stroke-width="2.5"/>`;
    });
    return o + '</svg>';
  }
  // Candles leading into a pattern. A rising or falling lead-in is redrawn until
  // both the whole run and its last four candles clearly move that way.
  function trend(n, dir) {
    for (;;) {
      const cs = []; let c = 0;
      for (let i = 0; i < n; i++) {
        const up = dir ? rnd() < (dir > 0 ? .8 : .2) : rnd() < .5, b = .35 + rnd() * .9, o = c + gauss() * .12, cl = o + (up ? b : -b);
        cs.push({ o, c: cl, h: Math.max(o, cl) + rnd() * .45, l: Math.min(o, cl) - rnd() * .45 });
        c = cl;
      }
      if (!dir || ((c - cs[0].o) * dir > n * .3 && (c - cs[n - 4].o) * dir > .8)) return cs;
    }
  }
  const candle = l => {
    const pool = CDL.filter(c => c.lv <= l), p = pick(pool);
    const sigQ = l > 1 && p.sig && rnd() < (l === 2 ? .25 : .35);
    const cs = trend(ri(7, 10), p.ctx === 'up' ? 1 : p.ctx === 'down' ? -1 : pick([1, -1, 0])), c0 = cs[cs.length - 1].c, pc = p.sh();
    pc.forEach(([o, c, u, w]) => cs.push({ o: o + c0, c: c + c0, h: Math.max(o, c) + c0 + u, l: Math.min(o, c) + c0 - w }));
    const svg = candleSvg(cs, pc.length), html = '<p class="cap">Hollow candles closed higher than they opened; filled candles closed lower.</p>';
    if (sigQ) return { text: `What does the highlighted ${pc.length > 1 ? 'pattern' : 'candle'} usually signal?`, svg, html, ...mc(p.sig, SIGC.filter(x => x !== p.sig), x => x),
      hint: 'Name the pattern first, then look at the trend leading into it.', explain: `This is ${p.a}. ${p.ex}` };
    const wr = shuf(p.near.filter(k => CDK[k].lv <= l)).concat(shuf(pool.filter(c => c !== p && !p.near.includes(c.k))).map(c => c.k)).map(k => CDK[k].name);
    return { text: pc.length > 1 ? 'What is the highlighted candlestick pattern?' : 'What is the highlighted candle called?', svg, html, ...mc(p.name, wr, x => x),
      hint: pc.length > 1 ? 'Compare each highlighted body with the one before it, and check the trend leading in.' : 'Where does the body sit, which wick is long, and was price rising or falling before it?', explain: p.ex };
  };

  // Risk and reward: the arithmetic of a trade.
  const risk = l => {
    const T = l === 1 ? pick(['ratio', 'recover']) : l === 2 ? pick(['size', 'breakeven', 'target', 'ratio']) : pick(['expect', 'chain', 'size', 'target']);
    if (T === 'ratio') {
      const r = pick(l === 1 ? [5, 10, 20, 25] : [4, 6, 8, 12, 15]), k = pick(l === 1 ? [2, 3, 4] : [1.5, 2.5, 3, 3.5]), E = ri(20, 180) * 5, f = x => `1 : ${fmt(x)}`;
      return { text: `You buy a share at ${fmt(E)} with a stop-loss at ${fmt(E - r)} and a target of ${fmt(E + r * k)}. What is the risk-to-reward ratio?`,
        ...mc(f(k), [`${fmt(k)} : 1`, f(k + 1), f(k > 1.5 ? k - 1 : k + 2), f(k + .5)], x => x), hint: 'Risk is entry minus stop-loss; reward is target minus entry.',
        explain: `Risk = ${fmt(E)} − ${fmt(E - r)} = ${fmt(r)}. Reward = ${fmt(E + r * k)} − ${fmt(E)} = ${fmt(r * k)}. That is ${fmt(k)} times the risk, so the ratio is 1 : ${fmt(k)}.` };
    }
    if (T === 'recover') {
      const p = pick([10, 20, 25, 40, 50, 60, 75, 80]), need = p / (100 - p) * 100, f = x => fmt(x) + '%';
      return { text: `A share falls ${p}%. What percentage gain does it need to get back to where it started?`, ...mc(need, [p, 100 - p, p * 1.5, need * 1.5], f),
        hint: 'Start from 100. After the fall, the gain is measured on the smaller amount.', explain: `After ${art(p)} ${p}% fall, 100 becomes ${100 - p}. Getting back to 100 needs ${p} more, and ${p} ÷ ${100 - p} = ${fmt(need)}%.` };
    }
    if (T === 'size') {
      const C = pick([50000, 100000, 200000, 500000]), rp = pick([.5, 1, 2]), A = C * rp / 100, r = pick([2, 4, 5, 8, 10, 20, 25].filter(x => A % x === 0)), q = A / r, E = ri(30, 300) * 5;
      return { text: `You risk ${fmt(rp)}% of a ${fmt(C)} account on each trade. You buy at ${fmt(E)} with a stop-loss at ${fmt(E - r)}. How many shares should you buy?`,
        ...mc(q, [Math.floor(C / E), q * 2, Math.round(q / 2), Math.floor(A / E)]), hint: 'First find how much money you can lose, then divide by the loss per share.',
        explain: `${fmt(rp)}% of ${fmt(C)} is ${fmt(A)} you can afford to lose. Each share loses ${fmt(E)} − ${fmt(E - r)} = ${fmt(r)} if the stop is hit. ${fmt(A)} ÷ ${fmt(r)} = ${fmt(q)} shares.` };
    }
    if (T === 'breakeven') {
      const k = pick([1, 1.5, 2, 3, 4]), ans = 100 / (1 + k), f = x => fmt(x) + '%';
      return { text: `Your trades risk 1 to make ${fmt(k)} (a risk-to-reward of 1 : ${fmt(k)}). Ignoring costs, what win rate do you need just to break even?`,
        ...mc(ans, [100 / k, 50, 100 * k / (1 + k), 100 / (2 + k)], f), hint: 'One win pays for several losses. How many trades does it take to come out even?',
        explain: `Each win earns ${fmt(k)} and each loss costs 1, so one win covers ${fmt(k)} losses. You break even winning 1 trade in every ${fmt(1 + k)}: 1 ÷ ${fmt(1 + k)} = ${fmt(ans)}%.` };
    }
    if (T === 'target') {
      const r = ri(2, 12) * (l === 3 ? 3 : 2), k = pick(l === 3 ? [1.5, 2.5, 3.5] : [2, 3, 4]), E = ri(30, 200) * 5, ans = E + r * k;
      return { text: `You buy at ${fmt(E)} with a stop-loss at ${fmt(E - r)}. Where should the target be for a risk-to-reward of 1 : ${fmt(k)}?`,
        ...mc(ans, [E + r, E - r * k, E + r * (k + 1), E - r + r * k]), hint: 'Find the risk per share, multiply it by the reward figure, and add it to the entry.',
        explain: `Risk = ${fmt(E)} − ${fmt(E - r)} = ${fmt(r)}. Reward = ${fmt(k)} × ${fmt(r)} = ${fmt(r * k)}. Target = ${fmt(E)} + ${fmt(r * k)} = ${fmt(ans)}.` };
    }
    if (T === 'expect') {
      const w = pick([30, 40, 50, 60]), W = ri(4, 12) * 500, Lo = ri(2, 8) * 500, ans = w / 100 * W - (100 - w) / 100 * Lo;
      return { text: `A strategy wins ${w}% of its trades. The average win is ${fmt(W)} and the average loss is ${fmt(Lo)}. What is the expected profit per trade?`,
        ...mc(ans, [w / 100 * W, W - Lo, (W - Lo) * w / 100, w / 100 * (W - Lo) - Lo / 10], signed, 50, true), hint: 'Weight the average win by the win rate and the average loss by the loss rate.',
        explain: `${w}% × ${fmt(W)} = ${fmt(w / 100 * W)} from wins, and ${100 - w}% × ${fmt(Lo)} = ${fmt((100 - w) / 100 * Lo)} lost. ${fmt(w / 100 * W)} − ${fmt((100 - w) / 100 * Lo)} = ${signed(ans)} per trade${ans < 0 ? ', so the strategy loses money' : ''}.` };
    }
    const S = pick([[20, -20], [50, -50], [-30, 30], [10, 10], [-10, -10, -10], [25, -20], [-20, 25], [40, -25]]);
    const net = (S.reduce((m, x) => m * (1 + x / 100), 1) - 1) * 100, sum = S.reduce((a, b) => a + b, 0), f = x => signed(x) + '%';
    const desc = S.length === 3 ? `falls ${-S[0]}% on three days in a row` : `${S[0] > 0 ? 'rises' : 'falls'} ${Math.abs(S[0])}% one week and ${S[1] > 0 ? 'rises' : 'falls'} ${Math.abs(S[1])}% the next`;
    return { text: `A share ${desc}. What is the overall change?`, ...mc(net, [sum, net / 2, sum - 1, net * 2, sum + 4], f, 1, true),
      hint: 'Percentage moves multiply: each one applies to the new price, not the starting price.',
      explain: `Start at 100. ${S.map(x => `${x > 0 ? '+' : '−'}${Math.abs(x)}%`).join(', then ')} gives ${fmt(S.reduce((m, x) => m * (1 + x / 100), 100))}, so the overall change is ${signed(net)}%.` };
  };

  /* ---------------- Areas and volumes ---------------- */
  const TRIP = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25], [15, 20, 25]];
  const geom = l => {
    const T = l === 1 ? pick(['rect', 'side', 'tri', 'fence']) : l === 2 ? pick(['ell', 'circle', 'path', 'ladder']) : pick(['cyl', 'scale', 'wire', 'cubes']);
    const u2 = v => fmt(v) + ' cm²', cm = v => fmt(v) + ' cm';
    if (T === 'rect') {
      const a = ri(6, 20), b = ri(3, a - 1), P = 2 * (a + b);
      return { text: `A rectangle has a perimeter of ${P} cm and is ${a} cm long. What is its area?`, ...mc(a * b, [a * (P - a), P * a / 2, a * b * 2, a * (b + 2)], u2),
        hint: 'Half the perimeter is length plus width.', explain: `Length + width = ${P} ÷ 2 = ${P / 2}, so the width is ${P / 2} − ${a} = ${b} cm. Area = ${a} × ${b} = ${a * b} cm².` };
    }
    if (T === 'side') {
      const a = ri(5, 25);
      return { text: `A square has an area of ${a * a} cm². What is its perimeter?`, ...mc(4 * a, [2 * a, a, a * a / 4, 4 * a + 4], cm), hint: 'Find the side first: which number times itself gives the area?',
        explain: `The side is √${a * a} = ${a} cm. Perimeter = 4 × ${a} = ${4 * a} cm.` };
    }
    if (T === 'tri') {
      const b = ri(3, 12) * 2, h = ri(4, 15);
      return { text: `A triangle has a base of ${b} cm and a height of ${h} cm. What is its area?`, ...mc(b * h / 2, [b * h, b + h, b * h / 4, (b + 2) * h / 2], u2), hint: 'A triangle is half of the rectangle around it.',
        explain: `Area = ½ × base × height = ½ × ${b} × ${h} = ${b * h / 2} cm².` };
    }
    if (T === 'fence') {
      const a = ri(8, 30), b = ri(5, a - 2), c = pick([12, 15, 20, 25, 40]), P = 2 * (a + b);
      return { text: `Fencing costs ${c} per metre. What does it cost to fence a field ${a} m long and ${b} m wide?`, ...mc(P * c, [(a + b) * c, a * b * c, a * b, P + c]), hint: 'Fencing goes around the edge, so use the perimeter.',
        explain: `Perimeter = 2 × (${a} + ${b}) = ${P} m. Cost = ${P} × ${c} = ${fmt(P * c)}.` };
    }
    if (T === 'ell') {
      const W = ri(9, 16), H = ri(8, 14), w = ri(3, W - 4), h = ri(3, H - 4), k = 200 / Math.max(W, H), x = v => (30 + v * k).toFixed(1), y = v => (14 + v * k).toFixed(1), A = W * H - w * h;
      const t = (px, py, s, an = 'middle') => `<text x="${px}" y="${py}" text-anchor="${an}" font-size="16" font-weight="700" fill="currentColor">${s}</text>`;
      const svg = `<svg viewBox="0 0 ${(W * k + 74).toFixed(0)} ${(H * k + 44).toFixed(0)}" role="img" aria-label="L-shape: ${W} by ${H} cm with a ${w} by ${h} cm corner removed"><path d="M${x(0)} ${y(0)}H${x(W - w)}V${y(h)}H${x(W)}V${y(H)}H${x(0)}z" fill="var(--soft)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M${x(W - w)} ${y(0)}H${x(W)}V${y(h)}" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="2" stroke-dasharray="6 5"/>${t(x(W / 2), +y(H) + 22, W)}${t(+x(0) - 8, +y(H / 2) + 5, H, 'end')}${t(x(W - w / 2), +y(h) - 8, w)}${t(+x(W) + 8, +y(h / 2) + 5, h, 'start')}</svg>`;
      return { text: 'A corner is cut from a rectangle. All lengths are in cm. What is the area of the shape that’s left?', svg, fw: 250, two: true, note: `Rectangle ${W} by ${H} cm; the corner removed is ${w} by ${h} cm.`, ...mc(A, [W * H, W * H - w - h, W * h + w * H, (W - w) * (H - h)], u2),
        hint: 'Take the missing corner away from the full rectangle.', explain: `The full rectangle is ${W} × ${H} = ${W * H} cm² and the missing corner is ${w} × ${h} = ${w * h} cm². ${W * H} − ${w * h} = ${A} cm².` };
    }
    if (T === 'circle') {
      const r = pick([7, 14, 21, 28, 35]), area = rnd() < .5, A = 22 * r * r / 7, C = 44 * r / 7;
      return area ? { text: `A circle has a circumference of ${C} cm. What is its area? (Use π = 22/7.)`, ...mc(A, [C * r, A * 4, 22 * r / 7, A / 2], u2), hint: 'Use 2πr to find the radius, then πr² for the area.', explain: `2 × 22/7 × r = ${C}, so r = ${r} cm. Area = 22/7 × ${r} × ${r} = ${fmt(A)} cm².` }
        : { text: `A wheel has a diameter of ${2 * r} cm. How far does it roll in 50 turns? (Use π = 22/7.)`, ...mc(C * 50 / 100, [C * 25 / 100, C, A * 50 / 10000, C * 5], v => fmt(v) + ' m'), hint: 'One turn covers one circumference.', explain: `Circumference = 22/7 × ${2 * r} = ${C} cm. 50 turns cover 50 × ${C} = ${fmt(50 * C)} cm = ${fmt(C / 2)} m.` };
    }
    if (T === 'path') {
      const a = ri(8, 20) * 2, b = ri(5, 14) * 2, w = pick([1, 2, 3]), A = (a + 2 * w) * (b + 2 * w) - a * b;
      return { text: `A garden is ${a} m by ${b} m. A path ${w} m wide runs around the outside. What is the area of the path?`, ...mc(A, [(a + w) * (b + w) - a * b, 2 * (a + b) * w, (a + 2 * w) * (b + 2 * w), A - 2 * w * w], v => fmt(v) + ' m²'), hint: 'The path adds its width on both sides, so each length grows by twice the width.',
        explain: `Outer rectangle: ${a + 2 * w} × ${b + 2 * w} = ${fmt((a + 2 * w) * (b + 2 * w))} m². Take away the garden, ${a} × ${b} = ${fmt(a * b)} m²: ${fmt(A)} m².` };
    }
    if (T === 'ladder') {
      const [a, b, c] = pick(TRIP), leg = rnd() < .5;
      return leg ? { text: `A ${c} m ladder leans against a wall with its foot ${a} m from the wall. How high up the wall does it reach?`, ...mc(b, [c - a, c + a, b - 1, b + 1], v => fmt(v) + ' m'), hint: 'The ladder is the longest side of a right-angled triangle.', explain: `Height² = ${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b}, so the height is ${b} m.` }
        : { text: `You walk ${a} km east and then ${b} km north. How far are you from the start in a straight line?`, ...mc(c, [a + b, b - a, c + 1, c - 1], v => fmt(v) + ' km'), hint: 'The two walks are the short sides of a right-angled triangle.', explain: `Distance² = ${a}² + ${b}² = ${a * a + b * b}, so the distance is ${c} km.` };
    }
    if (T === 'cyl') {
      const r = pick([3.5, 7, 14]), h = ri(3, 12) * 5, V = 22 / 7 * r * r * h;
      return { text: `A cylinder has a radius of ${r} cm and a height of ${h} cm. What is its volume? (Use π = 22/7.)`, ...mc(V, [44 / 7 * r * h, V * 4, V / 3, V / 2], v => fmt(v) + ' cm³'), hint: 'Volume is the area of the circular base times the height.',
        explain: `Base area = 22/7 × ${r} × ${r} = ${fmt(V / h)} cm². Times ${h} cm gives ${fmt(V)} cm³.` };
    }
    if (T === 'scale') {
      const p = pick([10, 20, 30, 40, 50]), q = pick([-10, -20, -25, 10, 20, 50]), net = p + q + p * q / 100, f = v => Math.abs(v) < 1e-9 ? 'No change' : (v > 0 ? '+' : '−') + fmt(Math.abs(v)) + '%';
      return { text: `A rectangle’s length grows by ${p}% and its width ${q > 0 ? 'grows' : 'shrinks'} by ${Math.abs(q)}%. How does its area change?`, ...mc(net, [p + q, p * q / 100, p + q - p * q / 100, net + 5], f, 5, true), hint: 'Multiply the two factors.',
        explain: `New area = ${fmt(1 + p / 100)} × ${fmt(1 + q / 100)} = ${fmt((1 + p / 100) * (1 + q / 100))} times the old one: ${f(net)}.` };
    }
    if (T === 'wire') {
      const r = pick([7, 14, 21, 28]), L = 44 * r / 7, a = L / 4, A = 22 * r * r / 7;
      return { text: `A wire bent into a square encloses ${fmt(a * a)} cm². The same wire is bent into a circle. What area does it enclose? (Use π = 22/7.)`, ...mc(A, [a * a, a * a * 22 / 7, A / 2, A * 4], u2), hint: 'The length of the wire stays the same.',
        explain: `The square’s side is ${a} cm, so the wire is ${L} cm long. 2πr = ${L} gives r = ${r} cm, and the area is 22/7 × ${r}² = ${fmt(A)} cm².` };
    }
    const n = pick([3, 4, 5, 6]), a = pick([2, 3, 5]);
    return { text: `A solid cube with ${n * a} cm sides is cut into cubes with ${a} cm sides. How many times the original surface area is the total surface area of the small cubes?`, ...mc(n, [n * n, n ** 3, n + 1, 2 * n], v => fmt(v) + ' times'),
      hint: 'Count the small cubes, then compare total surface areas.', explain: `There are ${n}³ = ${n ** 3} small cubes, each with 6 × ${a * a} = ${6 * a * a} cm² of surface: ${fmt(n ** 3 * 6 * a * a)} cm² in all. The big cube had 6 × ${(n * a) ** 2} = ${fmt(6 * (n * a) ** 2)} cm². That is ${n} times as much.` };
  };

  /* ---------------- Ages and equations ---------------- */
  const ages = l => {
    const [A, B] = shuf(NAMES), yr = v => fmt(v) + ' years';
    if (l === 1) {
      if (rnd() < .5) {
        const y = ri(6, 30), d = ri(2, 12), S = 2 * y + d;
        return { text: `${A} is ${d} years older than ${B}. Their ages add up to ${S}. How old is ${B}?`, ...mc(y, [y + d, S / 2, S - d, y - 1], yr), hint: 'Take the extra years off the total. What is left is two equal ages.',
          explain: `${S} − ${d} = ${2 * y} is twice ${B}’s age, so ${B} is ${y} (and ${A} is ${y + d}).` };
      }
      const k = pick([2, 3, 4, 5]), x = ri(4, 20), c = ri(3, 20);
      return { text: `Think of a number, multiply it by ${k} and add ${c}. The result is ${k * x + c}. What was the number?`, ...mc(x, [k * x, x + c, (k * x + c) / k, x + 2]), hint: 'Undo the steps in reverse order.', explain: `${k * x + c} − ${c} = ${k * x}, and ${k * x} ÷ ${k} = ${x}.` };
    }
    if (l === 2) {
      if (rnd() < .35) {
        const a = ri(4, 20), b = ri(4, 20), p = pick([20, 50]), q = pick([100, 10]), N = a + b, V = a * p + b * q;
        if (a === b) return null;
        return { text: `A box holds ${N} notes, all ${p}s and ${q}s, worth ${fmt(V)} in total. How many ${p}s are there?`, ...mc(a, [b, Math.round(N / 2), a + 2, a - 1]), hint: `Suppose every note were a ${q}. How far off is the total?`,
          explain: `If all ${N} were ${q}s they would be worth ${fmt(N * q)}, which is ${fmt(Math.abs(N * q - V))} too ${N * q > V ? 'much' : 'little'}. Each ${p} changes that by ${Math.abs(q - p)}, so there are ${fmt(Math.abs(N * q - V))} ÷ ${Math.abs(q - p)} = ${a} notes of ${p}.` };
      }
      for (let i = 0; i < 200; i++) {
        const s = ri(4, 18), k = pick([3, 4, 5, 6]), m = pick([2, 3, 4]), y = (k * s - m * s) / (m - 1);
        if (m >= k || !Number.isInteger(y) || y < 3 || y > 25 || k * s < s + 20 || k * s > 70) continue;
        return { text: `${A} is ${k} times as old as ${B}. In ${y} years, ${A} will be ${m === 2 ? 'twice' : m + ' times'} as old as ${B}. How old is ${B} now?`, ...mc(s, [s + y, k * s, s + 2, s - 1], yr), hint: `Call ${B}’s age x. Then ${A} is ${k}x.`,
          explain: `${k}x + ${y} = ${m}(x + ${y}), so ${k - m === 1 ? '' : k - m}x = ${m * y - y} and x = ${s}. ${B} is ${s} and ${A} is ${k * s}.` };
      }
      return null;
    }
    for (let i = 0; i < 400; i++) {
      const [p, q] = pick([[3, 2], [4, 3], [5, 3], [5, 4], [7, 5], [7, 4], [2, 1], [3, 1]]), x = ri(3, 10), y = ri(3, 15), a = p * x, b = q * x, back = rnd() < .5, a2 = back ? a - y : a + y, b2 = back ? b - y : b + y;
      if (b2 < 2 || a > 75) continue; const g = gcd(a2, b2), r = a2 / g, t = b2 / g; if (r > 12 || g < 2) continue;
      const askSum = rnd() < .5, ans = askSum ? a + b : a;
      return { text: `The ages of ${A} and ${B} are in the ratio ${p} : ${q}. ${back ? `The ratio was ${r} : ${t} exactly ${y} years ago.` : `In ${y} years the ratio will be ${r} : ${t}.`} ${askSum ? 'What is the sum of their ages now?' : `How old is ${A} now?`}`,
        ...mc(ans, [askSum ? a2 + b2 : a2, askSum ? a : b, ans + p, ans - q], yr), hint: `Write the ages as ${p}x and ${q > 1 ? q : ''}x, then use the second ratio.`,
        explain: `(${p}x ${back ? '−' : '+'} ${y}) : (${q > 1 ? q : ''}x ${back ? '−' : '+'} ${y}) = ${r} : ${t} gives x = ${x}. ${A} is ${a} and ${B} is ${b}${askSum ? `, which add up to ${a + b}` : ''}.` };
    }
    return null;
  };

  /* ---------------- Inequalities ---------------- */
  const OPS = ['>', '≥', '=', '≤', '<'], FLIP = { '>': '<', '<': '>', '≥': '≤', '≤': '≥', '=': '=' };
  const ineq = l => {
    const n = l + 3, v = shuf([...'ABCDEFGHJKLMNRSTVWXYZ']).slice(0, n), up = rnd() < .5, strong = up ? ['>', '≥'] : ['<', '≤'], turn = l === 1 ? -1 : ri(1, n - 3), r = [];
    for (let i = 0; i < n - 1; i++) { const o = rnd() < .2 ? '=' : pick(strong); r.push(i > turn && turn >= 0 ? FLIP[o] : o); }
    // What must hold between v[i] and v[j]: a chain gives a certain answer only if every link points the same way.
    const rel = (i, j) => { const a = r.slice(i, j), g = a.some(o => '>≥'.includes(o)), s2 = a.some(o => '<≤'.includes(o)); return g && s2 ? null : g ? (a.includes('>') ? '>' : '≥') : s2 ? (a.includes('<') ? '<' : '≤') : '='; };
    const holds = (R, o) => R != null && (R === o || (R === '>' && o === '≥') || (R === '<' && o === '≤') || (R === '=' && (o === '≥' || o === '≤')));
    const good = [], bad = [];
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { const R = rel(i, j); if (R && R !== '=') good.push([i, j, R]); for (const o of OPS) if (!holds(R, o)) bad.push([i, j, o, R]); }
    if (!good.length) return null;
    const g = l === 3 ? good.reduce((a, b) => b[1] - b[0] > a[1] - a[0] ? b : a) : pick(good), fl = () => rnd() < .5;
    const show = ([i, j, o]) => fl() ? `${v[i]} ${o} ${v[j]}` : `${v[j]} ${FLIP[o]} ${v[i]}`, near = shuf(bad).sort((a, b) => (b[3] === '≥' && b[2] === '>' || b[3] === '≤' && b[2] === '<' || !b[3] ? 1 : 0) - (a[3] === '≥' && a[2] === '>' || a[3] === '≤' && a[2] === '<' || !a[3] ? 1 : 0));
    const wr = []; for (const b of near) if (!wr.some(w => w[0] === b[0] && w[1] === b[1])) wr.push(b); for (const b of near) if (!wr.includes(b)) wr.push(b);
    const chain = (i, j, ops = r) => { let o = v[i]; for (let k = i; k < j; k++) o += ` ${ops[k]} ${v[k + 1]}`; return o; };
    let lines;
    if (l === 3) {
      const sym = shuf(['@', '#', '$', '%', '&']), code = o => sym[OPS.indexOf(o)], mean = { '>': 'greater than', '≥': 'greater than or equal to', '=': 'equal to', '≤': 'less than or equal to', '<': 'less than' };
      lines = [shuf([...new Set(r)]).map(o => `P ${code(o)} Q means P is ${mean[o]} Q.`).join(' '), 'Statement: ' + chain(0, n - 1, r.map(code)).replace(/&/g, '&amp;')];
    } else lines = [l === 2 && fl() ? `Statements: ${chain(0, turn + 1)}, and ${chain(turn + 1, n - 1)}` : `Statement: ${chain(0, n - 1)}`];
    const q = mc(show(g), wr.map(show), x => x);
    return { text: 'Which conclusion must be true?', lines, two: true, ...q, hint: 'Trace the letters between the two in each option. You can only join signs that point the same way.',
      explain: `${l === 3 ? `Decoded, the statement is ${chain(0, n - 1)}. ` : ''}From ${v[g[0]]} to ${v[g[1]]} it reads ${chain(g[0], g[1])}, and every sign points the same way, so ${v[g[0]]} ${g[2]} ${v[g[1]]} is certain${q.options[q.answer].startsWith(v[g[0]]) ? '' : ` (the same as ${q.options[q.answer]})`}. In each other option the signs either point both ways or allow another result.` };
  };

  /* ---------------- Truth and lies ---------------- */
  const DEED = [['Someone ate the last cake.', 'ate it'], ['Someone broke the vase.', 'broke it'], ['Someone hid the keys.', 'hid them'], ['Someone left the gate open.', 'left it open'], ['Someone took the map.', 'took it']];
  const truth = l => {
    const nm = shuf(NAMES).slice(0, 4), [ev, did] = pick(DEED), K = l === 1 ? 3 : l === 2 ? 1 : 2, oth = i => pick([0, 1, 2, 3].filter(j => j !== i));
    for (let t = 0; t < 300; t++) {
      const st = nm.map((_, i) => { // [who counts as true, words]
        const T = rnd(), a = oth(i); let b; do b = oth(i); while (b === a);
        if (l === 3 && T < .45) return [[a, b], `“It was ${nm[a]} or ${nm[b]}.”`];
        if (T < .6) return [[a], `“It was ${nm[a]}.”`];
        if (T < .82) return [[0, 1, 2, 3].filter(j => j !== a), `“It wasn’t ${nm[a]}.”`];
        return [[0, 1, 2, 3].filter(j => j !== i), '“It wasn’t me.”'];
      });
      const n = nm.map((_, c) => st.filter(s => s[0].includes(c)).length), fit = n.map((x, c) => x === K ? c : -1).filter(c => c >= 0);
      if (fit.length !== 1 || new Set(st.map(s => s[1])).size < 3) continue;
      const c = fit[0], tr = st.map((s, i) => s[0].includes(c) ? nm[i] : '').filter(Boolean), li = nm.filter(x => !tr.includes(x)), and = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
      return { text: `${ev} Exactly ${K === 3 ? 'three of these four people are telling the truth' : K === 1 ? 'one of these four people is telling the truth' : 'two of these four people are telling the truth'}. Who ${did}?`, lines: st.map((s, i) => `${nm[i]}: ${s[1]}`), two: true,
        options: nm.slice(), answer: c, hint: 'Suppose each person did it in turn, and count how many statements would be true.',
        explain: `Test each person. True statements if it was ${nm.map((x, i) => `${x}: ${n[i]}`).join('; ')}. Only ${nm[c]} gives exactly ${K}: ${and(tr)} told the truth and ${and(li)} lied.` };
    }
    return null;
  };

  /* ---------------- Paper folding ---------------- */
  const FOLDS = { L: 'left half over to the right', R: 'right half over to the left', T: 'top half down', B: 'bottom half up', D: 'bottom-left corner up to the top-right' };
  const fold = l => {
    const N = 4, U = 20, seq = l === 1 ? [pick('LRTB'.split(''))] : l === 2 ? [pick(['L', 'R']), pick(['T', 'B'])] : pick([[pick(['L', 'R']), pick(['T', 'B']), 'D'], ['D'], [pick(['L', 'R']), pick(['L', 'R'])], [pick(['T', 'B']), pick(['T', 'B'])]]);
    if (l < 3 && rnd() < .5) seq.reverse();
    let bx = [0, N, 0, N], tri = false, lay = new Map(); const ST = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) lay.set(x + ',' + y, [[x, y]]);
    // Each fold sends cells of the moving half onto the half that stays; `wrong` slides them instead of flipping them.
    const mv = (f, [x0, x1, y0, y1], x, y, wrong) => {
      const hx = (x1 - x0) / 2, hy = (y1 - y0) / 2;
      if (f === 'L' && x < x0 + hx) return [wrong ? x + hx : x0 + x1 - 1 - x, y]; if (f === 'R' && x >= x0 + hx) return [wrong ? x - hx : x0 + x1 - 1 - x, y];
      if (f === 'T' && y < y0 + hy) return [x, wrong ? y + hy : y0 + y1 - 1 - y]; if (f === 'B' && y >= y0 + hy) return [x, wrong ? y - hy : y0 + y1 - 1 - y];
      if (f === 'D' && y - y0 > x - x0) return [x0 + y - y0, y0 + x - x0];
      return [x, y];
    };
    const run = (skip, wrong) => { // unfold: which cells of the sheet lie under each cell of the folded paper
      let b = [0, N, 0, N], m = new Map(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m.set(x + ',' + y, [[x, y]]);
      seq.forEach((f, i) => {
        const z = new Map(); for (const [k, v] of m) { const [x, y] = k.split(',').map(Number), t = mv(f, b, x, y, wrong === i).join(); if (skip === i && t !== k) continue; z.set(t, (z.get(t) || []).concat(v)); }
        m = z; const [x0, x1, y0, y1] = b, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2;
        b = f === 'L' ? [x0 + hx, x1, y0, y1] : f === 'R' ? [x0, x0 + hx, y0, y1] : f === 'T' ? [x0, x1, y0 + hy, y1] : f === 'B' ? [x0, x1, y0, y0 + hy] : b;
      });
      return [m, b];
    };
    for (const f of seq) { ST.push([bx, f]); const [x0, x1, y0, y1] = bx, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2; if (f === 'D') tri = true; else bx = f === 'L' ? [x0 + hx, x1, y0, y1] : f === 'R' ? [x0, x0 + hx, y0, y1] : f === 'T' ? [x0, x1, y0 + hy, y1] : [x0, x1, y0, y0 + hy]; }
    lay = run()[0];
    const spots = shuf([...lay.keys()].filter(k => { const [x, y] = k.split(',').map(Number); return !tri || y - bx[2] < x - bx[0]; })), pn = spots.slice(0, l === 1 ? 2 : l === 2 ? pick([1, 2]) : seq.length > 2 || (seq.length === 1 && rnd() < .4) ? 1 : 2);
    const holes = m => [...new Set(pn.flatMap(k => (m.get(k) || [k.split(',').map(Number)]).map(String)))].sort(), key = h => h.join('|'), ans = holes(lay);
    const turn = h => h.map(s => { const [x, y] = s.split(',').map(Number); return [N - 1 - y, x].join(); }).sort(), flip = (h, a) => h.map(s => { const [x, y] = s.split(',').map(Number); return (a ? [N - 1 - x, y] : [x, N - 1 - y]).join(); }).sort();
    const cand = [...seq.map((f, i) => f === 'D' ? null : holes(run(-1, i)[0])).filter(Boolean), ...shuf([turn(ans), flip(ans, 0), flip(ans, 1), turn(turn(ans))]), ...seq.map((_, i) => holes(run(i)[0]))];
    const all = [ans]; for (const c of cand) if (c.length && all.length < 4 && !all.some(a => key(a) === key(c))) all.push(c);
    for (let i = 0; all.length < 4 && i < 40; i++) { const c = ans.slice(); c[ri(0, c.length - 1)] = [ri(0, 3), ri(0, 3)].join(); const h = [...new Set(c)].sort(); if (h.length === ans.length && !all.some(a => key(a) === key(h))) all.push(h); }
    if (all.length < 4) return null;
    const P = 10, X = v => P + v * U, sheet = 'fill="var(--soft)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"', dash = 'fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="4 4"', cr = 'stroke="var(--acc)" stroke-width="2.5" stroke-dasharray="5 4"';
    const rect = ([x0, x1, y0, y1], at) => `<rect x="${X(x0)}" y="${X(y0)}" width="${(x1 - x0) * U}" height="${(y1 - y0) * U}" ${at}/>`, hole = (x, y) => `<circle cx="${X(x) + U / 2}" cy="${X(y) + U / 2}" r="6" fill="var(--panel)" stroke="currentColor" stroke-width="2.5"/>`;
    const arrow = (x, y, a, b) => { const L = Math.hypot(a - x, b - y), p = (a - x) / L, q = (b - y) / L; return `<path d="M${x} ${y}L${(a - p * 6).toFixed(1)} ${(b - q * 6).toFixed(1)}" stroke="var(--acc)" stroke-width="3.5" stroke-linecap="round"/><path d="M${a} ${b}L${(a - p * 11 - q * 6).toFixed(1)} ${(b - q * 11 + p * 6).toFixed(1)}L${(a - p * 11 + q * 6).toFixed(1)} ${(b - q * 11 - p * 6).toFixed(1)}z" fill="var(--acc)"/>`; };
    let g = `<svg viewBox="0 0 ${(ST.length + 1) * 112 - 12} 100" role="img" aria-label="A square sheet is folded: ${seq.map(f => FOLDS[f]).join(', then ')}. Then ${pn.length === 1 ? 'one hole is' : 'two holes are'} punched.">`;
    ST.forEach(([b, f], i) => {
      const [x0, x1, y0, y1] = b, mx = X((x0 + x1) / 2), my = X((y0 + y1) / 2), qx = (x1 - x0) * U / 4, qy = (y1 - y0) * U / 4;
      g += `<g transform="translate(${i * 112},0)">${rect([0, N, 0, N], dash)}${rect(b, sheet)}${f === 'L' || f === 'R' ? `<path d="M${mx} ${X(y0)}V${X(y1)}" ${cr}/>${f === 'L' ? arrow(mx - qx, my, mx + qx, my) : arrow(mx + qx, my, mx - qx, my)}` : f === 'D' ? `<path d="M${X(x0)} ${X(y0)}L${X(x1)} ${X(y1)}" ${cr}/>${arrow(mx - qx, my + qy, mx + qx, my - qy)}` : `<path d="M${X(x0)} ${my}H${X(x1)}" ${cr}/>${f === 'T' ? arrow(mx, my - qy, mx, my + qy) : arrow(mx, my + qy, mx, my - qy)}`}</g>`;
    });
    g += `<g transform="translate(${ST.length * 112},0)">${rect([0, N, 0, N], dash)}${tri ? `<path d="M${X(bx[0])} ${X(bx[2])}H${X(bx[1])}V${X(bx[3])}z" ${sheet}/>` : rect(bx, sheet)}${pn.map(k => hole(...k.split(',').map(Number))).join('')}</g></svg>`;
    const lab2 = h => { const R = {}; h.forEach(s => { const [x, y] = s.split(',').map(Number); (R[y] = R[y] || []).push(x + 1); }); return `${h.length} ${s(h.length, 'hole')}: ` + Object.keys(R).sort().map(y => `row ${+y + 1} ${s(R[y].length, 'column')} ${R[y].sort().join(', ').replace(/, (\d)$/, ' and $1')}`).join('; '); };
    const opt = h => `<svg viewBox="0 0 100 100" role="img" aria-label="${lab2(h)}">${rect([0, N, 0, N], sheet)}<path d="M${X(2)} ${X(0)}V${X(4)}M${X(0)} ${X(2)}H${X(4)}" stroke="currentColor" stroke-opacity=".2" stroke-width="1.5"/>${h.map(k => hole(...k.split(',').map(Number))).join('')}</svg>`, opts = shuf(all);
    return { text: `The paper is folded, then punched through every layer. How does it look opened out?`, svg: g, fw: (ST.length + 1) * 150, optSvg: opts.map(opt), options: opts.map(lab2), answer: opts.findIndex(o => key(o) === key(ans)),
      hint: 'Undo the folds one at a time, last fold first. Each fold line works like a mirror.',
      explain: `Open the folds in reverse order and mirror every hole across each fold line. ${seq.length > 1 ? `The folds were: ${seq.map(f => FOLDS[f]).join(', then ')}. ` : ''}${pn.length === 1 ? 'One punch' : 'Two punches'} through ${lay.get(pn[0]).length} layers ${pn.length === 1 ? 'makes' : 'make'} ${lab2(ans)}.` };
  };

  /* ---------------- Cubes and dice ---------------- */
  const NETS = ['#...|####|#...', '#...|####|.#..', '#...|####|..#.', '#...|####|...#', '.#..|####|.#..', '.#..|####|..#.', '##..|.###|.#..', '##..|.###|..#.', '##..|.###|...#', '##..|.##.|..##', '###..|..###'];
  // Roll a cube over a net and note which side of the cube each square lands on.
  const wrap = cells => {
    const at = {}, go = (r, c, d) => { const k = r + ',' + c; if (at[k] || !cells.some(x => x[0] === r && x[1] === c)) return; at[k] = d[0]; const [b, t, n, u, w, e] = d; go(r, c + 1, [e, w, n, u, b, t]); go(r, c - 1, [w, e, n, u, t, b]); go(r - 1, c, [n, u, t, b, w, e]); go(r + 1, c, [u, n, b, t, w, e]); };
    go(cells[0][0], cells[0][1], ['bottom', 'top', 'north', 'south', 'west', 'east']); return cells.map(([r, c]) => at[r + ',' + c]);
  };
  const OPP = { bottom: 'top', top: 'bottom', north: 'south', south: 'north', west: 'east', east: 'west' };
  const net = l => {
    let cells = pick(l === 1 ? NETS.slice(0, 6) : NETS.slice(4)).split('|').flatMap((r, y) => [...r].map((c, x) => c === '#' ? [y, x] : null).filter(Boolean));
    for (let i = ri(0, 3); i > 0; i--) cells = cells.map(([r, c]) => [c, -r]); if (rnd() < .5) cells = cells.map(([r, c]) => [r, -c]);
    const r0 = Math.min(...cells.map(c => c[0])), c0 = Math.min(...cells.map(c => c[1])); cells = cells.map(([r, c]) => [r - r0, c - c0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const lt = shuf([...'ABCDEF']), side = wrap(cells), i = ri(0, 5), j = side.indexOf(OPP[side[i]]), H = Math.max(...cells.map(c => c[0])) + 1, W = Math.max(...cells.map(c => c[1])) + 1, U = 44;
    const touch = cells.map((c, k) => k !== i && Math.abs(c[0] - cells[i][0]) + Math.abs(c[1] - cells[i][1]) === 1 ? lt[k] : null).filter(Boolean);
    const svg = `<svg viewBox="0 0 ${W * U + 6} ${H * U + 6}" role="img" aria-label="Cube net: ${cells.map(([r, c], k) => `${lt[k]} at row ${r + 1}, column ${c + 1}`).join('; ')}">${cells.map(([r, c], k) => `<rect x="${3 + c * U}" y="${3 + r * U}" width="${U}" height="${U}" fill="${k === i ? 'var(--acc)' : 'var(--soft)'}" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><text x="${3 + c * U + U / 2}" y="${3 + r * U + U / 2 + 7.5}" text-anchor="middle" font-size="22" font-weight="800" fill="${k === i ? '#fff' : 'currentColor'}">${lt[k]}</text>`).join('')}</svg>`;
    const line = cells.findIndex((c, k) => k !== i && ((c[0] === cells[i][0] && Math.abs(c[1] - cells[i][1]) === 2) || (c[1] === cells[i][1] && Math.abs(c[0] - cells[i][0]) === 2)) && cells.some(d => d[0] === (c[0] + cells[i][0]) / 2 && d[1] === (c[1] + cells[i][1]) / 2));
    return { text: `This net folds into a cube. Which face ends up opposite ${lt[i]}?`, svg, fw: W * 50, two: true, note: `Net: ${cells.map(([r, c], k) => `${lt[k]} at row ${r + 1}, column ${c + 1}`).join('; ')}.`, ...mc(lt[j], [...touch, ...shuf(lt)].filter(x => x !== lt[i] && x !== lt[j]), x => x),
      hint: 'Faces that share an edge in the net can’t be opposite. In a straight run of three squares, the two ends are opposite.',
      explain: line === j ? `${lt[i]} and ${lt[j]} are the two ends of a straight run of three squares, so they fold up to face each other.` : `Keep ${lt[i]} flat as the base and fold the rest up around it. ${touch.length ? `${touch.join(' and ')} ${touch.length > 1 ? 'share edges' : 'shares an edge'} with it, so ${touch.length > 1 ? 'they become sides' : 'it becomes a side'}. ` : ''}Following the net round, ${lt[j]} closes the cube on the far side.` };
  };
  const die = (n, x) => { // one cube seen from a corner, with a number on the top, left and right faces
    const f = (m, v, op) => `<g transform="matrix(${m.join()})"><rect width="50" height="50" fill="var(--soft)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><rect width="50" height="50" fill="currentColor" fill-opacity="${op}"/><text x="25" y="36" text-anchor="middle" font-size="31" font-weight="800" fill="currentColor">${v}</text></g>`;
    return `<g transform="translate(${x},4)">${f([.87, .5, -.87, .5, 43.5, 0], n[0], 0)}${f([.87, .5, 0, 1, 0, 25], n[1], .07)}${f([.87, -.5, 0, 1, 43.5, 50], n[2], .15)}</g>`;
  };
  const dice = () => {
    // Faces: 0 top, 1 bottom, 2 left, 3 right-back, 4 right, 5 left-back. A view is the three faces at one corner, in turning order.
    const N = shuf([1, 2, 3, 4, 5, 6]), op = [1, 0, 3, 2, 5, 4], C8 = [[0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2], [1, 4, 2], [1, 3, 4], [1, 5, 3], [1, 2, 5]], view = () => { const c = pick(C8), k = ri(0, 2); return [0, 1, 2].map(i => c[(i + k) % 3]); };
    const a = view(), b = view(), both = a.filter(f => b.includes(f)); let x, why;
    if (both.length === 1 && new Set([...a, ...b]).size === 5) { x = both[0]; why = `Together the two views show ${N[x]} touching ${[...a, ...b].filter(f => f !== x).map(f => N[f]).join(', ').replace(/, (\d)$/, ' and $1')}. A face touches every other face except its opposite, so ${N[op[x]]} is opposite ${N[x]}.`; }
    else if (both.length === 2) { x = a.find(f => !b.includes(f)); const y = b.find(f => !a.includes(f)); why = `${N[both[0]]} and ${N[both[1]]} meet along an edge in both views. The third face is ${N[x]} in one view and ${N[y]} in the other, so ${N[x]} and ${N[y]} sit at the two ends of that edge, on opposite sides.`; }
    else return null;
    const svg = `<svg viewBox="0 0 224 110" role="img" aria-label="Two views of one cube. View 1 shows ${a.map(f => N[f]).join(', ')}. View 2 shows ${b.map(f => N[f]).join(', ')}.">${die(a.map(f => N[f]), 6)}${die(b.map(f => N[f]), 130)}</svg>`;
    return { text: `These are two views of the same cube, numbered 1 to 6. Which number is opposite ${N[x]}?`, svg, fw: 300, two: true, note: `View 1 shows ${a.map(f => N[f]).join(', ')}; view 2 shows ${b.map(f => N[f]).join(', ')}.`, ...mc(String(N[op[x]]), shuf([1, 2, 3, 4, 5, 6].filter(v => v !== N[x] && v !== N[op[x]])).map(String), v => v),
      hint: 'Faces you can see together share an edge, so they can’t be opposite.', explain: why };
  };
  const cube = l => {
    const T = l === 1 ? 'net' : pick(['net', 'dice', 'paint']);
    if (T === 'net') return net(l); if (T === 'dice') return dice();
    const n = l === 2 ? ri(3, 5) : ri(5, 8), k = pick(l === 2 ? [2, 1, 3] : [0, 1, 2]), m = n - 2, cnt = [m ** 3, 6 * m * m, 12 * m, 8], w = ['no painted faces', 'exactly one painted face', 'exactly two painted faces', 'three painted faces'];
    return { text: `A wooden cube is painted on the outside, then cut into ${n} × ${n} × ${n} equal small cubes. How many small cubes have ${w[k]}?`, two: true, ...mc(cnt[k], [...cnt.filter((_, i) => i !== k), 12 * n, 6 * n * n]), hint: 'Corners have three painted faces, edges two, face centres one, and the inside none.',
      explain: [`Peel off the painted layer and a ${m} × ${m} × ${m} block is left inside: ${cnt[0]} ${s(cnt[0], 'cube')}.`, `Each of the 6 faces has a ${m} × ${m} middle that isn’t on an edge: 6 × ${m * m} = ${cnt[1]}.`, `Each of the 12 edges has ${n} − 2 = ${m} ${m === 1 ? 'cube that isn’t a corner' : 'cubes that aren’t corners'}: 12 × ${m} = ${cnt[2]}.`, 'Only the 8 corner cubes show three painted faces.'][k] };
  };

  /* ---------------- Chess ---------------- */
  const CH = root.CHESS || (typeof require !== 'undefined' ? require('./chess.js') : null);
  const BANK = root.CHESS_BANK || (typeof require !== 'undefined' ? require('./chess-bank.js') : null);
  const cap1 = x => x[0].toUpperCase() + x.slice(1), and = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0], pts = n => `${n} ${s(n, 'point')}`;
  const pcAt = (p, q) => `${CH.NAME[Math.abs(p.b[q])]} on ${CH.sn(q)}`, plays = (p, m, f) => { CH.play(p, m); const r = f(); CH.undo(p); return r; };
  // The bank stores positions with White to move. Mirroring left to right, and swapping colours, gives four versions of each.
  const vary = (bd, mvs, swapOk) => {
    const mx = rnd() < .5, sw = swapOk && rnd() < .4;
    let R = bd.split('/'); if (mx) R = R.map(r => [...r].reverse().join('')); if (sw) R = R.reverse().map(r => [...r].map(c => c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()).join(''));
    const q = x => (mx ? 'abcdefgh'[7 - (x.charCodeAt(0) - 97)] : x[0]) + (sw ? 9 - x[1] : x[1]);
    return { p: CH.parse(`${R.join('/')} ${sw ? 'b' : 'w'} - - 0 1`), mv: (mvs.match(/..../g) || []).map(m => q(m.slice(0, 2)) + q(m.slice(2))) };
  };
  const entry = e => e.split(' '), size = bd => (bd.match(/[a-z]/gi) || []).length;
  const see = (p, m) => ({ board: true, two: true, svg: CH.board(p), svg2: m ? CH.board(p, { arrows: [m] }) : null, note: `Position: ${CH.listing(p)}` });
  // Three tempting wrong moves: checks and captures first, then moves by the same piece or to the same square.
  const decoys = (p, good, bad = () => false) => {
    const w = new Set([CH.words(p, good)]), sc = m => (p.b[CH.to(m)] ? 3 : 0) + (plays(p, m, () => CH.inCheck(p)) ? 3 : 0) + (CH.from(m) === CH.from(good) ? 1.5 : 0) + (CH.to(m) === CH.to(good) ? 2.5 : 0) - (Math.abs(p.b[CH.from(m)]) === 6 ? 1.5 : 0) + rnd() * 2;
    const L = CH.legal(p).filter(m => m !== good && !CH.promo(m) && !bad(m)).map(m => [m, sc(m)]).sort((a, b) => b[1] - a[1]), out = [];
    for (const [m] of L) { const t = CH.words(p, m); if (!w.has(t) && out.length < 3) { w.add(t); out.push(m); } }
    return out;
  };
  const choose = (p, good, bad) => { const L = shuf([good, ...decoys(p, good, bad)]); return { options: L.map(m => CH.words(p, m)), answer: L.indexOf(good) }; };
  const whyMate = p => { // p: the position after the mating move
    const k = p.k[p.t > 0 ? 0 : 1], by = -p.t, ck = CH.attackers(p, k, by), c = ck[0], near = Math.max(Math.abs((c & 7) - (k & 7)), Math.abs((c >> 4) - (k >> 4))) === 1, g = CH.attackers(p, c, by).filter(x => x !== c)[0], opp = CH.who(p.t);
    const a = `${cap1(and(ck.map(x => `the ${pcAt(p, x)}`)))} ${ck.length > 1 ? 'both give' : 'gives'} check. `;
    if (ck.length > 1) return a + `${opp} can’t stop two checks at once, and the king has no safe square.`;
    return a + (near && g != null ? `The king can’t take it because the ${pcAt(p, g)} guards it` : `${opp} can’t take it${near ? '' : ' or block the way'}`) + ', and every square around the king is covered or occupied.';
  };
  const chmate = l => {
    if (l < 3) {
      const [bd, u] = entry(pick(BANK.m1.filter(e => l === 1 ? size(entry(e)[0]) <= 14 : size(entry(e)[0]) > 14))), { p, mv } = vary(bd, u, l > 1), m = CH.find(p, mv[0]);
      return { text: `${CH.who(p.t)} to move. Which move is checkmate?`, ...see(p, m), ...choose(p, m), hint: 'Look at every check. Which one leaves the king with no safe square and nothing to block or capture with?',
        explain: `${CH.words(p, m)} is mate (written ${CH.san(p, m)}). ${plays(p, m, () => whyMate(p))}` };
    }
    const [bd, u] = entry(pick(BANK.m2)), { p, mv } = vary(bd, u, true), m = CH.find(p, mv[0]), opp = CH.who(-p.t), q = choose(p, m);
    const rs = plays(p, m, () => { const ck = CH.inCheck(p), L = CH.legal(p); return { ck, L: L.map(r => { const w = CH.words(p, r); return plays(p, r, () => { const x = CH.matesIn1(p)[0]; return [w, CH.words(p, x)]; }); }) }; });
    const fin = [...new Set(rs.L.map(r => r[1]))], one1 = rs.L.length === 1;
    return { text: `${CH.who(p.t)} to move and force checkmate in two moves. What is the first move?`, ...see(p, m), ...q, hint: 'Look for a move that leaves the other side very few replies, then check for mate after each one.',
      explain: `${CH.words(p, m)}${rs.ck ? ' is check' : ''}. ${one1 ? `${opp}’s only legal reply is ${rs.L[0][0]}, and then ${rs.L[0][1]} is mate.` : fin.length === 1 ? `Whatever ${opp} plays, ${fin[0]} is mate next.` : `Every reply allows mate: ${rs.L.slice(0, 3).map(r => `after ${r[0]}, ${r[1]}`).join('; ')}${rs.L.length > 3 ? '; and so on' : ''}.`}` };
  };
  const PTC = () => `<p class="cap ptc" role="img" aria-label="Points: pawn 1, knight 3, bishop 3, rook 5, queen 9">${[1, 2, 3, 4, 5].map(v => `<span>${CH.piece(-v)}${CH.PTS[v]}</span>`).join('')}<span>points</span></p>`;
  const chwin = l => {
    const [bd, u, g] = entry(pick(BANK['t' + l])), { p, mv } = vary(bd, u, l > 1), line = [], me = p.t, m = CH.find(p, mv[0]), val = CH.PTS[Math.abs(p.b[CH.from(m)])];
    const q = choose(p, m), pic = see(p, m), first = CH.words(p, m), got = p.b[CH.to(m)] ? pcAt(p, CH.to(m)) : '', mover = CH.NAME[Math.abs(p.b[CH.from(m)])], you = CH.who(me), opp = CH.who(-me);
    let n = 0, at, free, hits, chk, third = null;
    for (const x of mv) {
      const y = CH.find(p, x), w = CH.words(p, y); line.push(w); if (n === 2) third = p.b[CH.to(y)] ? { from: CH.from(y), sq: CH.to(y), w, name: pcAt(p, CH.to(y)) } : null;
      CH.play(p, y); n++;
      if (n === 1) {
        at = CH.to(y); free = !CH.attackers(p, at, -me).length; chk = CH.inCheck(p);
        hits = CH.SQ.filter(t => p.b[t] * me < 0 && CH.attackers(p, t, me).includes(at) && (Math.abs(p.b[t]) === 6 || CH.PTS[Math.abs(p.b[t])] > val || (CH.PTS[Math.abs(p.b[t])] > 1 && !CH.attackers(p, t, -me).length))).map(t => [t, pcAt(p, t)]);
      }
    }
    while (n--) CH.undo(p);
    const strike = third && third.from === at && hits.some(h => h[0] === third.sq), fork = strike && hits.length > 1;
    const idea = fork ? ` attacks ${and(hits.map(f => 'the ' + f[1]))} at once, and ${opp} can’t save ${hits.length > 2 ? 'them all' : 'both'}` : chk && third ? ` is check. ${opp} has to deal with that, and then ${third.w} wins the ${third.name.split(' on ')[0]}` : strike ? ` attacks the ${third.name}, which can’t be saved` : ' starts the winning line';
    return { text: `${you} to move. What wins the most material?`, ...pic, ...q, html: PTC(),
      hint: l === 1 ? 'Which enemy piece can be taken without losing something of equal value in return?' : fork ? 'Look for one move that attacks two things at once.' : chk ? 'Look at the checks first. What does each one leave undefended?' : 'Look at every check and capture first, even ones that seem to give something up.',
      explain: mv.length === 1 ? `${first} wins the ${got.split(' on ')[0]}. ${free ? `Nothing protects it, so the ${mover} takes it for free` : `${opp} has no recapture that wins the material back`}: ${you} gains ${pts(+g)}.`
        : mv.length === 2 && got ? `${first} wins the ${got.split(' on ')[0]}, and even after ${line[1]} ${you} is ${pts(+g)} better off.`
          : `${first}${idea}. Best play runs: ${line.join('; ')}. ${you} comes out ${pts(+g)} better off.` };
  };
  const STAT = ['Checkmate', 'Check, but not mate', 'Stalemate', 'None of these'];
  const chstat = l => {
    const T = ri(0, 3); let p, svgM = null;
    if (T === 2 || (T === 3 && l === 3)) {
      const pool = BANK.sm.filter(e => l === 1 ? size(e) <= 4 : size(e) > 3); ({ p } = vary(pick(pool), '', false)); p = CH.parse(CH.fen(p).replace(' w ', ' b '));
      if (T === 3) { // take one white piece off a stalemate so that Black has a move after all
        const S = shuf(CH.SQ.filter(q => p.b[q] > 0 && p.b[q] < 6)); let ok = false;
        for (const q of S) { const v = p.b[q]; p.b[q] = 0; if (CH.SQ.some(x => p.b[x] > 0 && p.b[x] < 6) && !CH.inCheck(p) && CH.legal(p).length && CH.legal(p).length < 5) { ok = true; break; } p.b[q] = v; }
        if (!ok) return null;
      }
    } else {
      const [bd, u] = entry(pick(BANK.m1.filter(e => { const n = size(entry(e)[0]); return l === 1 ? n <= 12 : l === 2 ? n <= 20 : n > 12; }))), v = vary(bd, u, l > 1); p = v.p; const m = CH.find(p, v.mv[0]);
      const mv = T === 0 ? m : pick(CH.legal(p).filter(x => x !== m && !CH.promo(x) && plays(p, x, () => CH.legal(p).length && CH.inCheck(p) === (T === 1)))); if (mv == null) return null;
      CH.play(p, mv); p.st = [];
    }
    const me = CH.who(p.t), L = CH.legal(p), ck = CH.attackers(p, p.k[p.t > 0 ? 0 : 1], -p.t), ex = L.slice(0, 1).map(m => CH.words(p, m))[0];
    return { text: `It is ${me}’s turn. What is the position?`, ...see(p), options: STAT.slice(), answer: T, fixed: true, hint: `First: is ${me}’s king attacked? Then: does ${me} have any legal move?`,
      explain: T === 0 ? `Checkmate. ${whyMate(p)}` : T === 1 ? `${cap1(and(ck.map(c => `the ${pcAt(p, c)}`)))} ${ck.length > 1 ? 'give' : 'gives'} check, but ${me} can answer it, for example with ${ex}.` : T === 2 ? `${me}’s king isn’t attacked, but ${me} has no legal move at all. That is stalemate, and the game is a draw.` : `${me}’s king isn’t attacked, and ${me} has a legal move: ${ex}${L.length > 1 ? ', for example' : ' is the only one'}. So it is neither check nor stalemate.` };
  };
  // Fewest knight moves between two squares, going round any blocked ones.
  const hops = (a, b, shut = new Set()) => { const D = { [a]: null }, Q = [a]; for (const x of Q) { if (x === b) break; for (const d of CH.KN) { const y = x + d; if (!(y & 0x88) && !(y in D) && !shut.has(y)) { D[y] = x; Q.push(y); } } } if (!(b in D)) return null; const o = [b]; while (D[o[0]] != null) o.unshift(D[o[0]]); return o; };
  const DOES = { 2: 'A knight moves two squares one way and one square to the side, and it can jump.', 3: 'A bishop moves any distance diagonally until something is in the way.', 4: 'A rook moves any distance along its row or column until something is in the way.', 5: 'A queen moves any distance along a row, column or diagonal until something is in the way.', 6: 'A king moves one square in any direction.' };
  const empty = () => CH.parse('8/8/8/8/8/8/8/8 w - - 0 1');
  const chmove = l => {
    const T = l === 1 ? 'reach' : l === 2 ? pick(['count', 'route']) : pick(['fork', 'route', 'count']), p = empty(), S = shuf(CH.SQ), sn = CH.sn;
    if (T === 'reach' || T === 'count') {
      const v = T === 'reach' ? pick([2, 3, 4, 5, 6]) : l === 2 ? pick([3, 4, 5]) : pick([4, 5]), at = S[0]; p.b[at] = v;
      const lines = v === 2 || v === 6 ? [] : (v === 4 ? CH.ST : v === 3 ? CH.DI : CH.AL), mine = shuf(lines).slice(0, T === 'reach' ? 1 : l);
      for (const d of mine) { const far = []; for (let x = at + d; !(x & 0x88); x += d) far.push(x); if (far.length > 1) { const x = far[ri(0, far.length - (far.length > 2 ? 2 : 1))]; if (x >> 4 && x >> 4 < 7) p.b[x] = rnd() < .5 || T === 'reach' ? 1 : -1; } }
      const go = CH.pseudo(p).filter(m => CH.from(m) === at).map(CH.to), no = CH.SQ.filter(x => x !== at && !go.includes(x) && !p.b[x]);
      if (T === 'reach') {
        if (!go.length) return null; // boxed in: no right answer
        const line = no.filter(x => lines.some(d => { for (let y = at + d; !(y & 0x88); y += d) if (y === x) return true; return false; })), close = no.filter(x => Math.abs((x & 7) - (at & 7)) < 4 && Math.abs((x >> 4) - (at >> 4)) < 4), a = pick(go);
        return { text: `Where can the ${CH.NAME[v]} on ${sn(at)} move?`, ...see(p), svg: CH.board(p, { marks: [at] }), svg2: CH.board(p, { marks: [at], arrows: [at | a << 7] }), ...mc(sn(a), [...shuf(line).slice(0, 1), ...shuf(close)].map(sn), x => x), hint: DOES[v], explain: `${DOES[v]} From ${sn(at)} that includes ${sn(a)}; the other squares are ${line.length ? 'blocked or ' : ''}off its path.` };
      }
      const nc = go.filter(x => p.b[x]).length, own = lines.filter(d => { for (let x = at + d; !(x & 0x88); x += d) if (p.b[x]) return p.b[x] > 0; return false; }).length, open2 = CH.pseudo((() => { const e = empty(); e.b[at] = v; return e; })()).length;
      if (go.length < 3) return null;
      return { text: `How many different squares can the white ${CH.NAME[v]} on ${sn(at)} move to?`, ...see(p), svg: CH.board(p, { marks: [at] }), svg2: null, ...mc(go.length, [go.length + own || null, nc ? go.length - nc : null, open2, go.length + 1, go.length - 1].filter(Boolean), String), hint: 'Go along each line in turn. A white pawn stops it before that square; a black pawn can be taken, so its square counts.',
        explain: `${DOES[v]} ${lines.map(d => { const o = []; for (let x = at + d; !(x & 0x88); x += d) { if (p.b[x] > 0) break; o.push(sn(x) + (p.b[x] ? ' (capture)' : '')); if (p.b[x]) break; } return o; }).filter(o => o.length).map(o => o.length > 2 ? `${o[0]} to ${o[o.length - 1]}: ${o.length}` : `${o.join(' and ')}: ${o.length}`).join('; ')}. That makes ${go.length}.` };
    }
    if (T === 'route') {
      const a = S[0]; p.b[a] = 2; const shut = new Set();
      if (l === 3) for (const x of S.slice(1)) { if (shut.size > 5) break; if (x >> 4 && x >> 4 < 7) { shut.add(x); p.b[x] = 1; } }
      const ends = CH.SQ.filter(x => x !== a && !shut.has(x)).map(x => [x, hops(a, x, shut)]).filter(e => e[1] && e[1].length > 2), hard = l === 3 ? ends.filter(e => e[1].length > hops(a, e[0]).length) : ends; if (!hard.length) return null;
      const [b, r] = pick(hard.filter(e => e[1].length > 3).length && rnd() < .7 ? hard.filter(e => e[1].length > 3) : hard), k = r.length - 1;
      return { text: `What is the fewest moves the knight on ${sn(a)} needs to reach ${sn(b)}${l === 3 ? ' without landing on a white pawn' : ''}?`, ...see(p), svg: CH.board(p, { marks: [b] }), svg2: CH.board(p, { marks: [b], arrows: r.slice(1).map((x, i) => r[i] | x << 7) }), ...mc(k, [k - 1, k + 1, k + 2, k - 2].filter(x => x > 0), n => `${n} ${s(n, 'move')}`),
        hint: `Every knight move changes the colour of its square. ${((a >> 4) + a & 1) === ((b >> 4) + b & 1) ? 'Start and finish are the same colour, so the answer is even.' : 'Start and finish are different colours, so the answer is odd.'}`, explain: `One shortest route is ${r.map(sn).join(' → ')}, which takes ${k} ${s(k, 'move')}. No shorter route gets there${l === 3 ? '; without the pawns it would take ' + (hops(a, b).length - 1) : ''}.` };
    }
    // Where does the knight hit two pieces at once?
    const n = S[0], big = pick([4, 5]), reach = CH.KN.map(d => n + d).filter(x => !(x & 0x88)), t = pick(reach), hit2 = shuf(CH.KN.map(d => t + d).filter(x => !(x & 0x88) && x !== n && !reach.includes(x)));
    if (hit2.length < 2 || reach.length < 4) return null;
    const [k, r] = hit2; p.b[n] = 2; p.b[k] = -6; p.b[r] = -big; p.k[1] = k;
    const both = reach.filter(x => CH.KN.some(d => x + d === k) && CH.KN.some(d => x + d === r)); if (both.length !== 1 || CH.hit(p, t, -1) || reach.filter(x => !p.b[x]).length < 4) return null;
    const m = n | t << 7, half = reach.filter(x => x !== t && CH.KN.some(d => x + d === k || x + d === r));
    return { text: `Where should the white knight jump to attack the black king and ${CH.NAME[big]} at the same time?`, ...see(p, m), ...mc(sn(t), [...shuf(half), ...shuf(reach.filter(x => x !== t))].map(sn), x => x), hint: 'List the squares the knight can reach, then see which of them is a knight’s move from both targets.',
      explain: `From ${sn(t)} the knight attacks the king on ${sn(k)} and the ${CH.NAME[big]} on ${sn(r)}. This is called a fork: the king has to move out of check, and then the knight takes the ${CH.NAME[big]}.` };
  };
  const lead = d => d === 0 ? 'Level' : `${d > 0 ? 'White' : 'Black'} by ${Math.abs(d)}`;
  const chval = l => {
    if (l < 3) {
      const [bd] = entry(pick(BANK.pos.filter(e => l === 1 ? size(e) <= 13 : size(e) > 13))), { p } = vary(bd, '', true), d = CH.material(p);
      const side = t => { const c = [5, 4, 3, 2, 1].map(v => [v, CH.SQ.filter(q => p.b[q] === v * t).length]).filter(x => x[1]); return [c.map(([v, n]) => `${n} ${s(n, CH.NAME[v])}`).join(', ') || 'only the king', c.reduce((a, [v, n]) => a + n * CH.PTS[v], 0)]; }, [w, wn] = side(1), [b, bn] = side(-1);
      const o = shuf([d, ...shuf([d + 1, d - 1, d + 2, d - 2, -d, d + 3, d - 3].filter((x, i, a) => x !== d && a.indexOf(x) === i)).slice(0, 3)]);
      return { text: 'Add up the points. Who is ahead?', ...see(p), html: PTC(), options: o.map(lead), answer: o.indexOf(d), hint: 'Cross off matching pieces on both sides first. Then add up what is left.',
        explain: `White has ${w}: ${pts(wn)}. Black has ${b}: ${pts(bn)}. ${d ? `${d > 0 ? 'White' : 'Black'} is ahead by ${pts(Math.abs(d))}.` : 'They are level.'}` };
    }
    // A run of captures on one square, played as well as both sides can.
    const p = empty(), t = pick(['d5', 'e5', 'd4', 'e4', 'c5', 'f5'].map(CH.sq)), put = (v, t2) => { for (const x of shuf(CH.SQ)) { if (p.b[x] || x === t || (Math.abs(v) === 1 && (!(x >> 4) || x >> 4 === 7))) continue; p.b[x] = v; if (!t2 || CH.attackers(p, t, Math.sign(v)).includes(x)) return x; p.b[x] = 0; } return -1; };
    p.k[0] = CH.sq(pick(['g1', 'h1', 'b1'])); p.k[1] = CH.sq(pick(['g8', 'h8', 'b8'])); p.b[p.k[0]] = 6; p.b[p.k[1]] = -6; p.b[t] = -pick([1, 2, 3, 4]);
    for (const v of shuf([1, 2, 3, 4, 5]).slice(0, ri(2, 3))) if (put(v, true) < 0) return null; for (const v of shuf([1, 2, 3, 4]).slice(0, ri(1, 2))) if (put(-v, true) < 0) return null;
    if (CH.inCheck(p, 1) || CH.inCheck(p, -1)) return null;
    const seq = () => { let best = [0, []]; for (const m of CH.legal(p).filter(x => CH.to(x) === t && !CH.promo(x))) { const g = CH.PTS[Math.abs(p.b[t])], w = `${CH.NAME[Math.abs(p.b[CH.from(m)])]} from ${CH.sn(CH.from(m))}`, r = plays(p, m, seq), v = g - r[0]; if (v > best[0]) best = [v, [[w, g], ...r[1]]]; } return best; };
    let top = null; const all = CH.legal(p).filter(x => CH.to(x) === t).map(m => { const g = CH.PTS[Math.abs(p.b[t])], w = `${CH.NAME[Math.abs(p.b[CH.from(m)])]} from ${CH.sn(CH.from(m))}`, r = plays(p, m, seq); return [g - r[0], [[w, g], ...r[1]], m]; }).sort((a, b) => b[0] - a[0]);
    if (all.length < 2) return null; const pick1 = rnd() < .5 ? all[0] : pick(all), m = pick1[2], d = pick1[0], v0 = CH.PTS[Math.abs(p.b[t])]; top = pick1[1];
    const mv = CH.PTS[Math.abs(p.b[CH.from(m)])], f = x => x > 0 ? `Gains ${pts(x)}` : x < 0 ? `Loses ${pts(-x)}` : 'Comes out even';
    return { text: `White plays ${CH.words(p, m)}. Both sides then keep taking there only while it pays. How does White come out?`, ...see(p, m), html: PTC(), ...mc(d, [v0, v0 - mv, d + 1, d - 1, d + 2, d - 2].filter(x => x !== d), f, 1, true), hint: 'Take with the least valuable piece each time, and stop as soon as the next capture would lose more than it wins.',
      explain: `${top.map(([w, g], i) => `${i % 2 ? 'Black' : 'White'} takes with the ${w} (${i % 2 ? '−' : '+'}${g})`).join(', ')}${top.length === 1 ? `. Black can’t profitably take back` : ''}. White ${f(d).toLowerCase()}.` };
  };

  const TRACKS = [
    { id: 'apt', name: 'Aptitude', blurb: 'Data interpretation, percentages, areas and more', topics: [['di', 'Data interpretation', dinterp], ['percent', 'Percentages', percent], ['profit', 'Profit and loss', profit], ['ratio', 'Ratio and mixtures', ratio], ['work', 'Time and work', work], ['speed', 'Speed and distance', speed], ['interest', 'Interest', interest], ['average', 'Averages', average], ['numbers', 'Number theory', numbers], ['prob', 'Probability', prob], ['perm', 'Permutations and combinations', perm], ['geom', 'Areas and volumes', geom], ['ages', 'Ages and equations', ages]] },
    { id: 'ps', name: 'Problem solving', blurb: 'Seating, directions, codes, truth and lies, logic', topics: [['seating', 'Seating arrangement', seating], ['direction', 'Direction sense', directions], ['coding', 'Coding and decoding', coding], ['ranking', 'Ordering and ranking', ranking], ['relations', 'Family relations', relations], ['syllogism', 'Syllogisms', syllogism], ['clock', 'Clocks and calendars', clock], ['puzzles', 'Word puzzles', puzzles], ['truth', 'Truth and lies', truth], ['ineq', 'Inequalities', ineq]] },
    { id: 'pat', name: 'Pattern recognition', blurb: 'Series, grids, mirrors, paper folding and cubes', topics: [['matrix', 'Shape grids', matrix], ['mirror', 'Mirror images', mirror], ['rotation', 'Rotating figures', rotation], ['numgrid', 'Number grids', numgrid], ['series', 'Number series', series], ['letters', 'Letter series', letters], ['oddone', 'Odd one out', oddone], ['analogy', 'Analogies', analogy], ['fold', 'Paper folding', fold], ['cube', 'Cubes and dice', cube]] },
    { id: 'trd', name: 'Trading', blurb: 'Chart patterns, candlesticks, risk and reward', topics: [['chart', 'Chart patterns', chartp], ['candle', 'Candlesticks', candle], ['risk', 'Risk and reward', risk]] },
    { id: 'chs', name: 'Chess', blurb: 'Checkmates, tactics and a game against the computer', topics: [['chmate', 'Find the checkmate', chmate], ['chwin', 'Win material', chwin], ['chstat', 'Check or stalemate?', chstat], ['chmove', 'Piece moves', chmove], ['chval', 'Counting material', chval]] },
  ];

  function make(track, topic, level, seed) {
    if (seed != null) rnd = seeded(seed);
    const tr = TRACKS.find(t => t.id === track), tp = tr.topics.find(t => t[0] === topic);
    let q = null;
    for (let i = 0; i < 25 && !q; i++) {
      try { const r = tp[2](level); if (r && r.options.length === 4 && r.answer >= 0 && new Set(r.options).size === 4) q = r; } catch (e) { if (i === 24) throw e; }
    }
    rnd = Math.random;
    return Object.assign(q, { track, topic, level, topicName: tp[1], trackName: tr.name });
  }

  root.GYM = { TRACKS, make, seeded };
  if (typeof module !== 'undefined') module.exports = root.GYM;
})(typeof window !== 'undefined' ? window : globalThis);
