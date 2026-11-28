//Геометрия и проверка границы (общая для части 1 и игры)
function nb(a, b) { const dx = Math.abs(a[0]-b[0]), dy = Math.abs(a[1]-b[1]); return dx <= 1 && dy <= 1 && dx + dy > 0; }
function onSeg(px, py, ax, ay, bx, by) {
  return (bx-ax)*(py-ay) - (by-ay)*(px-ax) === 0 &&
    px >= Math.min(ax,bx) && px <= Math.max(ax,bx) && py >= Math.min(ay,by) && py <= Math.max(ay,by);
}
// 0 - снаружи, 1 - на границе, 2 - строго внутри. k=2: координаты точки удвоены (для середин рёбер)
function locate(px, py, P, k) {
  k = k || 1; let ins = false; const n = P.length;
  for (let i = 0; i < n; i++) {
    const ax = P[i][0]*k, ay = P[i][1]*k, bx = P[(i+1)%n][0]*k, by = P[(i+1)%n][1]*k;
    if (onSeg(px, py, ax, ay, bx, by)) return 1;
    if ((ay > py) !== (by > py) && px < (bx-ax)*(py-ay)/(by-ay) + ax) ins = !ins;
  }
  return ins ? 2 : 0;
}
function cr(a, b, c) { return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]); }
function segX(a, b, c, d) {
  const d1 = cr(a,b,c), d2 = cr(a,b,d), d3 = cr(c,d,a), d4 = cr(c,d,b);
  if (((d1>0&&d2<0)||(d1<0&&d2>0)) && ((d3>0&&d4<0)||(d3<0&&d4>0))) return true;
  return onSeg(c[0],c[1],a[0],a[1],b[0],b[1]) || onSeg(d[0],d[1],a[0],a[1],b[0],b[1]) ||
         onSeg(a[0],a[1],c[0],c[1],d[0],d[1]) || onSeg(b[0],b[1],c[0],c[1],d[0],d[1]);
}
function selfX(P) {
  const n = P.length, seen = new Set();
  for (const p of P) { const k = p[0]+','+p[1]; if (seen.has(k)) return true; seen.add(k); }
  for (let i = 0; i < n; i++) for (let j = i+2; j < n; j++) {
    if (i === 0 && j === n-1) continue;
    if (segX(P[i], P[(i+1)%n], P[j], P[(j+1)%n])) return true;
  }
  return false;
}
function sameCycle(P, Q) {
  const n = P.length; if (Q.length !== n) return false;
  for (let s = 0; s < n; s++) {
    if (Q[s][0] !== P[0][0] || Q[s][1] !== P[0][1]) continue;
    for (const d of [1, n-1]) {
      let ok = true;
      for (let i = 0; i < n && ok; i++) { const q = Q[(s+i*d)%n]; ok = q[0] === P[i][0] && q[1] === P[i][1]; }
      if (ok) return true;
    }
  }
  return false;
}
// g[y][x] in '.', 'R', 'B'; T = [{poly:[[x,y],..]}]. Возвращает строку-ошибку или {ins:[индексы территорий внутри]}
function validate(g, T, P) {
  const n = P.length;
  for (let i = 0; i < n; i++) if (!nb(P[i], P[(i+1)%n])) return 'Not neighbors';
  for (const p of P) { const c = g[p[1]] && g[p[1]][p[0]]; if (c !== 'R' && c !== 'B') return 'No point'; }
  const c0 = g[P[0][1]][P[0][0]];
  if (P.some(p => g[p[1]][p[0]] !== c0)) return 'Different colors';
  if (selfX(P)) return 'Self-intersection';
  if (T.some(t => sameCycle(P, t.poly))) return 'Duplicate';
  for (const t of T) for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i+1)%n];
    if (locate(a[0], a[1], t.poly) === 2 || locate(a[0]+b[0], a[1]+b[1], t.poly, 2) === 2) return 'Inside';
  }
  const ins = [];
  T.forEach((t, i) => {
    const m = t.poly.length;
    if (t.poly.every((a, j) => { const b = t.poly[(j+1)%m];
      return locate(a[0], a[1], P) > 0 && locate(a[0]+b[0], a[1]+b[1], P, 2) > 0; })) ins.push(i);
  });
  return { ins };
}
//Ввод-вывод для Codeforces (JavaScript V8) и Node.js
var _L = (typeof readline === 'function') ? null : require('fs').readFileSync(0, 'utf8').split('\n'), _li = 0, _tk = [];
function next() {
  while (!_tk.length) { const s = _L ? _L[_li++] : readline(); if (s === undefined || s === null) return undefined; _tk = s.trim().split(/\s+/).filter(Boolean).reverse(); }
  return _tk.pop();
}
var out = (typeof print === 'function') ? print : console.log;
function readPoly() { const m = +next(), P = []; for (let i = 0; i < m; i++) { const x = +next(); P.push([x, +next()]); } return P; }
const N = +next(), g = [];
for (let i = 0; i <= N; i++) g.push(next().split(''));
const K = +next(), T = [];
for (let i = 0; i < K; i++) T.push({ poly: readPoly() });
const r = validate(g, T, readPoly());
if (typeof r === 'string') out(r); else { out('OK'); out(r.ins.map(i => i+1).join(' ')); }