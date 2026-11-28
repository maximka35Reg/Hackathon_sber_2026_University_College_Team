//Игра «Точки»: два игрока за одним компьютером (часть 2)
// Первый игрок — чёрный (B), второй — красный (R). Зависит от core.js.
const S = 30, M = 24, NAME = { B: 'Чёрный', R: 'Красный' }, COL = { B: '#222', R: '#e53935' };
const svg = document.getElementById('board'), $ = id => document.getElementById(id);
let N, g, T, cur, extra, path, placed, over;

function newGame() {
  N = +$('size').value;
  if (!(N >= 4 && N <= 20)) return alert('Размер поля — от 4 до 20');
  g = Array.from({ length: N + 1 }, () => Array(N + 1).fill('.'));
  T = []; cur = 'B'; extra = false; path = []; placed = null; over = false;
  msg(''); draw();
}
const msg = t => $('msg').textContent = t;
const inTerr = (x, y) => T.some(t => locate(x, y, t.poly) === 2);
function area(P) { let s = 0; P.forEach((a, i) => { const b = P[(i+1) % P.length]; s += a[0]*b[1] - b[0]*a[1]; }); return Math.abs(s) / 2; }
function score() { const r = { B: 0, R: 0 }; T.forEach(t => r[t.c] += area(t.poly)); return r; }

function pass() {
  cur = cur === 'B' ? 'R' : 'B'; extra = false; path = []; placed = null;
  // конец игры: нет свободных точек вне захваченных территорий
  if (!g.some((row, y) => row.some((c, x) => c === '.' && !inTerr(x, y)))) return finish();
  draw();
}
function finish() {
  over = true; const s = score();
  msg(`Игра окончена. Чёрный: ${s.B}, красный: ${s.R}. ` + (s.B === s.R ? 'Ничья!' : s.B > s.R ? 'Победил чёрный!' : 'Победил красный!'));
  draw();
}
function offerEnd() {
  if (over) return;
  if (confirm(`${NAME[cur]} предлагает закончить игру. Соперник согласен?`)) finish();
}
function cancel() {
  if (over) return;
  if (placed && g[placed[1]][placed[0]] === cur) g[placed[1]][placed[0]] = '.';
  placed = null; path = []; msg(''); draw();
}

function closeWall() {
  const v = validate(g, T, path);
  if (typeof v === 'string') return msg('Стена некорректна: ' + v);
  const P = path.map(a => a.slice());
  T = T.filter((t, i) => !v.ins.includes(i));                 // вложенные территории: остаётся только внешняя стена
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++)   // точки соперника внутри становятся нашими
    if (g[y][x] !== '.' && g[y][x] !== cur && locate(x, y, P) === 2) g[y][x] = cur;
  T.push({ c: cur, poly: P });
  path = []; placed = null;
  if (extra) return pass();                                   // два внеочередных хода подряд нельзя
  extra = true; msg('Стена построена — дополнительный ход!');
}

svg.onclick = e => {
  if (over) return;
  const r = svg.getBoundingClientRect(), k = (N*S + 2*M) / r.width;
  const x = Math.round(((e.clientX - r.left) * k - M) / S), y = Math.round(((e.clientY - r.top) * k - M) / S);
  if (x < 0 || y < 0 || x > N || y > N) return;
  msg(''); const p = [x, y], c = g[y][x];
  if (!path.length) {
    if (c === '.') {
      if (inTerr(x, y)) return msg('Нельзя ставить точку на захваченной территории');
      g[y][x] = cur; placed = p; path = [p];
    } else if (c === cur && !inTerr(x, y)) path = [p];        // строим стену от уже стоящей точки
    else return;
  } else if (x === path[0][0] && y === path[0][1]) {
    if (path.length === 1) { if (placed) return pass(); path = []; }  // повторный клик по новой точке — конец хода
    else if (path.length < 3) return msg('В стене должно быть минимум 3 точки');
    else closeWall();
  } else if (c !== cur) return msg('Нужна точка вашего цвета');
  else if (!nb(path[path.length-1], p)) return msg('Точка не соседняя с последней');
  else if (path.some(q => q[0] === x && q[1] === y)) return msg('Эта точка уже в стене');
  else if (inTerr(x, y)) return msg('Нельзя заходить внутрь территории');
  else path.push(p);
  draw();
};

function draw() {
  const W = N*S + 2*M, pt = P => P.map(a => `${M + a[0]*S},${M + a[1]*S}`).join(' ');
  svg.setAttribute('viewBox', `0 0 ${W} ${W}`);
  let s = '';
  for (let i = 0; i <= N; i++) s += `<path d="M${M + i*S} ${M}V${M + N*S}M${M} ${M + i*S}H${M + N*S}" stroke="#cfd3dc"/>`;
  T.forEach(t => s += `<polygon points="${pt(t.poly)}" fill="${COL[t.c]}" fill-opacity=".18" stroke="${COL[t.c]}" stroke-width="4"
stroke-linejoin="round"/>`);
  if (path.length > 1) s += `<polyline points="${pt(path)}" fill="none" stroke="${COL[cur]}" stroke-width="3" stroke-dasharray="6 4"/>`;
  g.forEach((row, y) => row.forEach((c, x) => { if (c !== '.') s += `<circle cx="${M + x*S}" cy="${M + y*S}" r="5.5" fill="${COL[c]}"/>`; }));
  if (path.length) s += `<circle cx="${M + path[0][0]*S}" cy="${M + path[0][1]*S}" r="10" fill="none" stroke="${COL[cur]}" stroke-width="2"/>`;
  svg.innerHTML = s;
  const sc = score();
  $('status').innerHTML = `<b style="color:${COL[cur]}">Ход: ${NAME[cur].toLowerCase()}${extra ? ' (дополнительный)' : ''}</b>  |  Чёрный: ${sc.B}   Красный: ${sc.R}`;
}
$('new').onclick = newGame; $('cancel').onclick = cancel; $('end').onclick = offerEnd;
newGame();