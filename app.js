import { Memory, encode, decode, distort } from './hpvc.js';
const $ = id => document.getElementById(id), NAMES = ['低Sol', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', '高Do'], HZ = [196, 261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25], BOLD = .7;
const SONGS = { 歡樂頌: '334554321123322', 小星星: '11556654433221', 瑪莉有隻小綿羊: '32123332223553212333322321' };
SONGS.兩隻老虎 = '12311231345345565431565431101101';
const parse = s => [...s].map(Number), wait = ms => new Promise(r => setTimeout(r, ms));
const chip = (c, kind = '') => `<span class="n ${kind}">${NAMES[c]}</span>`;
let brain = { rest() {}, pulse() {} }, mem = new Memory(), kept = [], draft = parse(SONGS.瑪莉有隻小綿羊), draftName = '瑪莉有隻小綿羊', sel = 0, run = 0, count = 1;

// sound: a soft plucked tone, made only after a click
let audio; const tone = c => { try { audio ||= new AudioContext(); audio.resume(); const t = audio.currentTime, o = audio.createOscillator(), o2 = audio.createOscillator(), g = audio.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = HZ[c]; o2.frequency.value = HZ[c] * 2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.24, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + .55); o.connect(g); o2.connect(g); g.connect(audio.destination); o.start(t); o2.start(t); o.stop(t + .6); o2.stop(t + .6); } catch { /* no sound here */ } };
const say = t => { $('say').textContent = t; };
const flash = c => { const k = $('keys').children[c]; k?.classList.add('on'); setTimeout(() => k?.classList.remove('on'), 150); };

function save() { try { localStorage.setItem('hpvc-1', JSON.stringify(state())); } catch { /* private window */ } }
const state = () => ({ kept, draft, draftName, sel, count });
function rebuild() { mem = new Memory(); kept.forEach(k => mem.store(k.name, k.seq)); }
function shine() { const it = mem.items[sel], m = new Map(); mem.items.forEach(i => i.path.flat().forEach(u => m.set(u, BOLD * .5))); it?.path.flat().forEach(u => m.set(u, .8)); brain.rest(m); }
function owner(item) { const o = []; item.path[0].forEach(u => { for (let k = 0; k < mem.units[u].length; k++) o.push(u); }); return o; }

function drawDraft() { $('draft').innerHTML = draft.length ? draft.map(c => chip(c)).join('') : '<span class="dim">按琴鍵開始彈</span>'; $('store').disabled = draft.length < 4; $('play').disabled = $('undo').disabled = $('clear').disabled = !draft.length; }
function drawList() {
  $('list').innerHTML = mem.items.map((it, i) => `<li class="${i === sel ? 'sel' : ''}"><button class="pick" data-i="${i}" aria-pressed="${i === sel}"></button><button data-r="${i}">唱回來</button><button data-d="${i}" aria-label="刪除" ${mem.items.length < 2 ? 'disabled' : ''}>✕</button></li>`).join('');
  mem.items.forEach((it, i) => { const b = $('list').children[i].firstChild; b.textContent = it.name; const s = document.createElement('span'); s.textContent = it.length + ' 個音'; b.append(s); $('list').children[i].lastChild.ariaLabel = '刪除' + it.name; });
  $('askname').textContent = mem.items[sel].name;
}
function drawUnits() {
  const it = mem.items[sel]; $('units').innerHTML = it.path[0].map((u, i) => { const { weights, length } = mem.units[u];
    return `<div class="u"><p>第 ${i * 4 + 1}–${i * 4 + length} 個音</p>${[...weights].sort((a, b) => b[1] - a[1]).map(([c, w]) => { const v = Math.round(w * 16); return `<div><span>${NAMES[c]}</span>${[0, 1, 2, 3].map(k => v >> (3 - k) & 1 ? `<i style="width:${20 - k * 4}px;height:${20 - k * 4}px"></i>` : '<i class="no"></i>').join('')}<span>${w}</span></div>`; }).join('')}</div>`; }).join('');
}
function drawNoise(fresh = true) {
  const it = mem.items[sel], seq = kept[sel].seq, e = $('err').value / 100; $('errv').textContent = '±' + (+$('err').value).toFixed(2).replace(/0$/, '') + '%'; const err = () => (2 * Math.random() - 1) * e;
  const a = decode(encode(seq), seq.length, err), b = mem.recall(it, err);
  for (const [box, tag, r] of [['flat', 'flats', a], ['hier', 'hiers', b]]) { const ok = r.filter((c, i) => c === seq[i]).length; $(box).innerHTML = r.map((c, i) => chip(c, c === seq[i] ? '' : 'wrong')).join(''); $(tag).textContent = ok === seq.length ? '全對' : `${seq.length} 個音對了 ${ok} 個`; $(tag).className = ok === seq.length ? 'good' : 'poor'; }
}
function select(i, quiet) { sel = Math.min(i, mem.items.length - 1); drawList(); drawUnits(); drawNoise(); shine(); $('out').innerHTML = kept[sel].seq.map(c => chip(c)).join(''); $('outmsg').textContent = ''; if (!quiet) { $('cue').innerHTML = $('bars').innerHTML = ''; $('verdict').textContent = ''; say('金光所在，就是「' + mem.items[sel].name + '」的記憶'); } save(); }

async function perform(seq, box, units, gap = 210) {                    // play notes, light chips and columns together
  const me = ++run, el = [...$(box).children];
  for (let i = 0; i < seq.length; i++) { if (me !== run) break; tone(seq[i]); flash(seq[i]); if (units) brain.pulse(units[i], 1 - (i % 4) * .13); el[i]?.classList.add('on'); await wait(gap); el[i]?.classList.remove('on'); }
  return me === run;
}
function key(c) { if (draft.length >= 48) return say('最多 48 個音'); run++; if (draftName) { draft = []; draftName = ''; } draft.push(c); tone(c); flash(c); drawDraft(); save(); }

async function store() {
  const seq = [...draft], again = kept.findIndex(k => k.seq.join() === seq.join()); if (seq.length < 4) return;
  if (again >= 0) { select(again); return say('這段旋律已經記得了：' + kept[again].name); }
  const before = mem.units.length, name = draftName || '我的旋律 ' + count++; kept.push({ name, seq }); mem.store(name, seq); sel = kept.length - 1; const it = mem.items[sel];
  drawList(); drawUnits(); drawNoise(); $('out').innerHTML = ''; $('outmsg').textContent = ''; save(); say('只聽一次，正在寫入…');
  brain.rest(new Map(mem.items.slice(0, -1).flatMap(i => i.path.flat().map(u => [u, BOLD * .5]))));
  const done = await perform(seq, 'draft', owner(it), 170); if (!done) return;
  it.path.slice(1).flat().forEach(u => brain.pulse(u, 1)); shine(); $('out').innerHTML = seq.map(c => chip(c)).join('');
  say(`記住了「${name}」。用了 ${mem.units.length - before} 個新單元，舊的旋律沒有更動`);
}
async function recall(i) {
  select(i); const it = mem.items[sel], seq = kept[sel].seq, got = mem.recall(it); $('out').innerHTML = got.map(c => chip(c)).join(''); say('從最上層開始，逐層展開記憶…'); brain.rest(new Map());
  for (const lv of [...it.path].reverse().slice(0, -1)) { lv.forEach(u => brain.pulse(u, 1)); await wait(260); }
  if (!await perform(got, 'out', owner(it))) return shine(); shine();
  const ok = got.filter((c, k) => c === seq[k]).length; $('outmsg').textContent = `從權重讀回 ${got.length} 個音，${ok === seq.length ? '和原來的旋律完全相同' : '對了 ' + ok + ' 個'}。`; say('唱回來了，一個音都沒少');
}
async function ask() {
  const truth = sel, shown = distort(kept[truth].seq, $('rate').value / 100, NAMES.length), cue = shown.filter(s => s.kind !== 'missing').map(s => s.c); if (!cue.length) return ask();
  $('cue').innerHTML = shown.map(s => chip(s.c, s.kind === 'ok' ? '' : s.kind)).join(''); $('bars').innerHTML = ''; $('verdict').textContent = '聽聽看…'; say('正在聽弄亂後的旋律…'); brain.rest(new Map(mem.items.flatMap(i => i.path.flat().map(u => [u, BOLD * .5]))));
  const me = ++run, el = [...$('cue').children]; for (let i = 0; i < shown.length; i++) { if (me !== run) return; if (shown[i].kind === 'missing') continue; tone(shown[i].c); el[i].classList.add('on'); await wait(150); el[i].classList.remove('on'); }
  if (me !== run) return;
  const score = mem.items.map((it, i) => [i, mem.similarity(it, cue)]).sort((a, b) => b[1] - a[1]), win = score[0][0], tie = score[1] && score[1][1] === score[0][1];
  $('bars').innerHTML = score.slice(0, 6).map(([, v], k) => `<div class="bar ${k ? '' : 'top'}"><span></span><div><i style="width:${v * 100}%"></i></div><span>${Math.round(v * 100)}%</span></div>`).join(''); score.slice(0, 6).forEach(([i], k) => { $('bars').children[k].firstChild.textContent = mem.items[i].name; });
  const right = win === truth && !tie; $('verdict').textContent = tie ? '有兩首一樣像，這次分不出來。' : right ? `認出來了，是「${mem.items[win].name}」。` : `這次認錯了，它以為是「${mem.items[win].name}」。`;
  const m = new Map(mem.items.flatMap(i => i.path.flat().map(u => [u, .08]))); mem.items[win].path.flat().forEach(u => { m.set(u, .9); brain.pulse(u, 1); }); brain.rest(m); say(right ? '認出來了：' + mem.items[win].name : tie ? '分不出來' : '認錯了：錯誤太多時，它也會出錯');
}

function start(old) {
  try { old = old?.kept ? old : JSON.parse(localStorage.getItem('hpvc-1')); } catch { /* first visit */ }
  if (old?.kept?.length) ({ kept, draft, draftName, sel, count } = old); else kept = ['歡樂頌', '小星星', '兩隻老虎'].map(name => ({ name, seq: parse(SONGS[name]) }));
  rebuild(); $('keys').innerHTML = NAMES.map(n => `<button>${n}</button>`).join(''); drawDraft(); select(sel, true);
  $('keys').addEventListener('click', e => { const i = [...$('keys').children].indexOf(e.target.closest('button')); if (i >= 0) key(i); });
  addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input')) return; if (/^[0-8]$/.test(e.key)) key(+e.key); });
  $('play').onclick = () => perform([...draft], 'draft'); $('undo').onclick = () => { draft.pop(); draftName = ''; drawDraft(); save(); }; $('clear').onclick = () => { run++; draft = []; draftName = ''; drawDraft(); save(); }; $('store').onclick = store; $('ask').onclick = ask;
  $('list').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i) { run++; select(+b.dataset.i); } else if (b.dataset.r) recall(+b.dataset.r); else if (b.dataset.d) { run++; const i = +b.dataset.d; kept.splice(i, 1); rebuild(); select(i < sel ? sel - 1 : Math.min(sel, kept.length - 1)); } });
  $('rate').oninput = () => { $('ratev').textContent = $('rate').value + '%'; }; $('err').oninput = () => drawNoise();
  import('./brain.js').then(m => m.makeBrain($('brain'))).then(b => { brain = b; shine(); say('拖曳可以旋轉大腦'); window.ready3d = true; }).catch(e => { console.error(e); $('brain').hidden = true; const i = new Image(); i.src = 'brain.jpg'; i.alt = '由細柱組成的大腦，其中一處發出金光'; $('stage').prepend(i); say('這台裝置無法顯示立體模型，其他功能照常運作'); });
}
const hot = window.claude?.hot; hot?.snapshot?.(state); hot?.ready ? hot.ready(start) : start(hot?.data);
