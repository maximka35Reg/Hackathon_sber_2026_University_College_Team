// ===== История игр, рейтинг и просмотр записи партии (часть 5) =====
const fmt = d => new Date(d).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
function mk(tag, text, cls) { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }

async function loadHistory() {
  try {
    const [h, r] = await Promise.all([fetch('/api/history').then(x => x.json()), fetch('/api/rating').then(x => x.json())]);
    const hb = $('history'), rb = $('rating'); hb.innerHTML = ''; rb.innerHTML = '';
    if (!h.length) hb.textContent = 'Сыгранных игр пока нет';
    h.forEach(g => {
      const row = mk('div', null, 'row col'), who = g.winner === 'B' ? g.black : g.red;
      row.appendChild(mk('span', `${fmt(g.date)} · ${g.black} (чёрные) — ${g.red} (красные)`));
      row.appendChild(mk('span', (g.forfeit ? `соперник вышел, победил ${who}` : `${g.scoreB} : ${g.scoreR}, ` + (g.winner === 'D' ? 'ничья' : 'победил ' + who)) + (g.treasures && g.treasures.length ? ' · клады' : ''), 'sub'));
      const b = mk('button', 'Смотреть'); b.onclick = () => watch(g.id); row.appendChild(b); hb.appendChild(row);
    });
    if (!r.length) rb.textContent = 'Рейтинг пока пуст';
    r.slice(0, 10).forEach((p, i) => {
      const row = mk('div', null, 'row'); row.appendChild(mk('span', `${i + 1}. ${p.name}`));
      row.appendChild(mk('i', `${p.points} оч. (${p.wins}-${p.draws}-${p.losses})`)); rb.appendChild(row);
    });
  } catch (e) { $('history').textContent = 'История доступна при запущенном сервере'; }
}
async function watch(id) {
  try { startReplay(await fetch('/api/history/' + id).then(x => x.json())); } catch (e) { alert('Не удалось загрузить запись'); }
}

function applyAction(a) {
  if (a.t === 'click') handleClick(a.x, a.y); else if (a.t === 'cancel') doCancel();
  else if (a.t === 'finish') finish(); else if (a.t === 'timeout' && a.n === turnNo) timeoutPass();
}
function startReplay(rec) {
  if (online) { if (!over) return alert('Сначала завершите онлайн-игру'); leaveOnline(); }
  leaveReplay(); vsAI = false; demo = false; aiBusy = false; aiToken++;
  replay = { rec, i: 0, auto: false, tid: 0, prevTime: $('time').value };
  $('size').value = rec.N; $('time').value = 0; $('treasure').checked = !!(rec.treasures && rec.treasures.length);
  newGame(rec.N, rec.treasures || []);
  $('replaybar').style.display = 'flex'; $('rauto').textContent = '▶ Авто';
  $('rtitle').textContent = `Запись: ${rec.black} (чёрные) — ${rec.red} (красные)`;
  msg('Нажмите «Авто» или «Шаг»; скорость регулируется ползунком.');
}
function leaveReplay() {
  if (!replay) return;
  clearTimeout(replay.tid); $('time').value = replay.prevTime; replay = null; $('replaybar').style.display = 'none';
}
function replayStep() {
  if (!replay || over) return false;
  const a = replay.rec.actions[replay.i];
  if (!a) { msg('Запись закончилась'); return false; }
  replay.i++; applyAction(a); return !over;
}
function autoLoop() {
  if (!replay || !replay.auto) return;
  if (!replayStep()) { replay.auto = false; $('rauto').textContent = '▶ Авто'; return; }
  replay.tid = setTimeout(autoLoop, 1500 / (+$('speed').value || 5));
}
$('rauto').onclick = () => {
  if (!replay) return; replay.auto = !replay.auto; clearTimeout(replay.tid);
  $('rauto').textContent = replay.auto ? '⏸ Пауза' : '▶ Авто'; if (replay.auto) autoLoop();
};
$('rstep').onclick = () => { if (!replay) return; replay.auto = false; clearTimeout(replay.tid); $('rauto').textContent = '▶ Авто'; replayStep(); };
$('rexit').onclick = () => { leaveReplay(); newGame(); };

loadHistory();
if (socket) socket.on('historyUpdated', loadHistory);
