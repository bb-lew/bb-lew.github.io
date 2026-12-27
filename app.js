(() => {
const S = window.SHOP, P = window.PRICES, C = S.config, $ = id => document.getElementById(id);
const E = Object.fromEntries(S.enchants.map(e => [e.id, e]));
const CLASSES = {warrior:['Warrior','light-dark(#8a5a2b,#C69B6D)'],paladin:['Paladin','light-dark(#b5316d,#F48CBA)'],hunter:['Hunter','light-dark(#47730f,#AAD372)'],rogue:['Rogue','light-dark(#756200,#FFF468)'],priest:['Priest','light-dark(#555555,#F0F0F0)'],shaman:['Shaman','light-dark(#0f62c4,#4DA3FF)'],mage:['Mage','light-dark(#0a6d8a,#3FC7EB)'],warlock:['Warlock','light-dark(#5656c9,#A3A4FF)'],druid:['Druid','light-dark(#ad4d00,#FF9238)']};
const SLOTS = [['Head','Head','🪖'],['Weapon','Weapon','🗡️'],['2H Weapon','Two-handed weapon','⚔️'],['Off-Hand','Off-hand','📖'],['Shield','Shield','🛡️'],['Ranged','Ranged weapon','🏹'],['Necklace','Neck','📿'],['Shoulders','Shoulders','🎽'],['Cloak','Cloak','🧥'],['Chest','Chest','👕'],['Bracer','Bracers','💪'],['Gloves','Gloves','🧤'],['Legs','Legs','👖'],['Boots','Boots','🥾'],['Kit','Chest, gloves, legs or boots','🧵']];
const TAG = {P:'Best pick',A:'Alternative',L:'Leveling'};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap = s => s.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
const date = (t, time) => new Date(t).toLocaleString('en-GB', {day:'numeric',month:'short',...(time ? {hour:'2-digit',minute:'2-digit'} : {})});
const full = e => `${e.slot} - ${e.name}`;

const SPECS = Object.keys(S.specs).map(key => {
  const [cls, spec, role] = key.split('/'), feral = spec === 'feral';
  return {key, cls, slug: feral ? `feral-${role}` : spec, label: cap(spec) + (feral ? (role === 'tank' ? ' (tank)' : ' (DPS)') : ''),
    picks: S.specs[key].map(([slot, role, id, use]) => { const own = typeof id === 'number'; return {e: own ? E[id] : S.items[id.slice(1)], id: own ? id : id.slice(1), own, slot: own ? E[id].slot : slot, role, use}; }), url: `https://www.wowhead.com/forever/guide/classes/${cls}/${spec}/enchants-consumables-pve-${role}`};
});

function money(c) {
  if (c < 100) return c < 1 ? '0c' : Math.round(c) + 'c';
  if (c >= 100000) return Math.round(c / 10000).toLocaleString('en') + 'g';
  const s = Math.round(c / 100), g = Math.floor(s / 100);
  return [g && g + 'g', s % 100 && s % 100 + 's'].filter(Boolean).join(' ');
}
function cost(mats) {
  let sum = 0; const bop = [];
  for (const [id, n] of Object.entries(mats)) { const m = S.mats[id]; m.price == null ? bop.push(`${n}× ${m.name}`) : sum += m.price * n; }
  return {sum, bop};
}

// saved state
const KEY = 'enchant-shop-cart';
let cart = {};
try { for (const [id, n] of Object.entries(JSON.parse(localStorage.getItem(KEY)) || {})) if (E[id]?.have && n > 0) cart[id] = Math.min(20, Math.floor(n)); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} };
const view = {cls: null, spec: null, level: false, avail: false, q: ''};

function readHash() {
  const [cls, slug] = decodeURIComponent(location.hash.slice(1)).split('/');
  view.cls = CLASSES[cls] ? cls : null;
  view.spec = view.cls ? (SPECS.find(s => s.cls === cls && s.slug === slug) || SPECS.find(s => s.cls === cls)) : null;
}

// something from the guide that isn't an enchant: an armor kit, a quest reward...
function other({e, id, role, use}) {
  const price = e.sold ? P.items[id] : null;
  return `<li class="e other"><div><span class="n"><a href="https://www.wowhead.com/forever/item=${id}" target="_blank" rel="noopener">${esc(e.name)}</a></span>${tag(role, use)}<div class="s">${esc(e.stats)}</div></div>${price ? `<div class="p">${money(price)}<small>on the Auction House</small></div>` : '<div></div>'}<div class="na">Not an enchant<small>${esc(e.by)}</small></div></li>`;
}
const tag = (role, use) => (role ? `<span class="tag ${role}">${TAG[role]}</span>` : '') + (use ? `<span class="use">${esc(use)}</span>` : '');
function row(p) {
  if (!p.own) return other(p);
  const {e, role, use} = p;
  const wh = `https://www.wowhead.com/forever/spell=${e.id}`;
  const name = `<div><span class="n"><a href="${wh}" target="_blank" rel="noopener">${esc(e.name)}</a></span>${tag(role, use)}<div class="s">${esc(e.stats)}</div></div>`;
  if (!e.have) return `<li class="e no">${name}<div class="na">Not available yet</div></li>`;
  const c = cost(e.mats), on = !!cart[e.id];
  return `<li class="e">${name}<div class="p">${money(c.sum)}<small>${c.bop.length ? '+ special material' : 'materials'}</small></div><button class="add" type="button" data-add="${e.id}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(full(e))}">${on ? 'Added' : 'Add'}</button></li>`;
}

function render() {
  $('classes').innerHTML = `<button type="button" data-cls="" aria-pressed="${!view.cls}" style="--c:var(--ink)">All enchants</button>` +
    Object.entries(CLASSES).map(([k, [n, c]]) => `<button type="button" data-cls="${k}" aria-pressed="${view.cls === k}" style="--c:${c}">${n}</button>`).join('');
  $('specs').innerHTML = view.cls ? SPECS.filter(s => s.cls === view.cls).map(s => `<button type="button" data-spec="${s.slug}" aria-pressed="${s === view.spec}">${esc(s.label)}</button>`).join('') : '';
  document.documentElement.style.setProperty('--cc', view.cls ? CLASSES[view.cls][1] : 'var(--ink)');
  const sp = view.spec, rank = {P:0, A:1, L:2};
  let head, list;
  if (sp) {
    const main = sp.picks.filter(p => p.own && p.role !== 'L'), got = main.filter(p => p.e.have).length, rest = sp.picks.some(p => !p.own && p.role === 'P');
    head = `<div class="rh"><h2>${esc(sp.label.replace(/ \(.*/, ''))} ${CLASSES[sp.cls][0]}${/\((.*)\)/.test(sp.label) ? ' ' + sp.label.match(/\(.*\)/)[0] : ''}</h2><p>${esc(C.name)} can do <b>${got} of the ${main.length}</b> enchants recommended in <a href="${sp.url}" target="_blank" rel="noopener">Wowhead's guide</a>.${rest ? ' For some slots the guide prefers an armor kit or a quest reward over an enchant. Those are listed too, but you get them elsewhere.' : ''} An item can only hold one of these at a time.</p></div>
    <div class="opts"><label><input type="checkbox" data-opt="avail" ${view.avail ? 'checked' : ''}> Only show what ${esc(C.name)} can do</label>${sp.picks.some(p => p.role === 'L') ? `<label><input type="checkbox" data-opt="level" ${view.level ? 'checked' : ''}> Show leveling options</label>` : ''}</div>`;
    list = sp.picks.filter(p => (view.level || p.role !== 'L') && (!view.avail || p.e.have)).sort((a, b) => rank[a.role] - rank[b.role]); // otherwise in the guide's own order
  } else {
    const all = S.enchants.filter(e => e.have);
    head = `<div class="rh"><h2>All enchants</h2><p>Everything ${esc(C.name)} can do right now: ${all.length} enchants.</p></div><div class="opts"><input type="search" id="q" placeholder="Search, e.g. agility" aria-label="Search enchants" value="${esc(view.q)}"></div>`;
    list = all.sort((a, b) => b.skill - a.skill).map(e => ({e, own: true, slot: e.slot}));
  }
  $('results').innerHTML = head + '<div id="list"></div>';
  view.list = list; renderList();
}
function renderList() {
  const words = view.spec ? [] : view.q.toLowerCase().split(/\s+/).filter(Boolean);
  const l = view.spec ? view.list : view.list.filter(({e}) => { const t = `${full(e)} ${e.stats} ${SLOTS.find(s => s[0] === e.slot)[1]}`.toLowerCase(); return words.every(w => t.includes(w)); });
  $('list').innerHTML = SLOTS.map(([k, label, icon]) => { const h = l.filter(p => p.slot === k), own = h.filter(p => p.own); return h.length ? `<section class="slot"><header><h3><span class="ico" aria-hidden="true">${icon}</span>${label}</h3><span>${view.spec ? own.length ? `${own.filter(p => p.e.have).length}${view.avail ? '' : ` of ${own.length}`} enchant${own.length > 1 ? 's' : ''} available` : 'No enchants' : `${h.length} enchant${h.length > 1 ? 's' : ''}`}</span></header><ul>${h.map(row).join('')}</ul></section>` : ''; }).join('') || '<p class="empty">No enchants match. Try fewer words or another filter.</p>';
}

function totals() {
  const need = {};
  for (const [id, n] of Object.entries(cart)) for (const [m, q] of Object.entries(E[id].mats)) need[m] = (need[m] || 0) + q * n;
  return {need, ...cost(need)};
}
function whisper() {
  const names = Object.entries(cart).map(([id, n]) => (n > 1 ? n + 'x ' : '') + full(E[id])), out = [], to = `/w ${C.name} `;
  let line = to + 'Hi! I would like: ';
  names.forEach((n, i) => { const add = n + (i < names.length - 1 ? ', ' : ''); if ((line + add).length > 250) { out.push(line.trim()); line = to + 'Also: '; } line += add; });
  return [...out, line.trim()];
}
function renderCart() {
  const ids = Object.keys(cart), count = ids.reduce((t, id) => t + cart[id], 0), t = totals();
  $('cartbar').innerHTML = `<span>Shopping list (${count})</span><b>${count ? money(t.sum) : ''}</b>`;
  if (!count) { $('cart').innerHTML = '<h2>Shopping list</h2><p class="note">Add an enchant to see the materials you need and what they cost.</p>'; return; }
  const mats = Object.entries(t.need).map(([id, n]) => ({...S.mats[id], n})).sort((a, b) => (b.price ?? Infinity) * b.n - (a.price ?? Infinity) * a.n || 0);
  const msgs = whisper();
  $('cart').innerHTML = `<h2>Shopping list</h2>
  <h3>Enchants</h3><ul>${ids.map(id => { const e = E[id], c = cost(e.mats); return `<li><span>${esc(full(e))}</span><span class="g">${money(c.sum * cart[id])}</span><span class="qty"><button type="button" data-q="-1" data-id="${id}" aria-label="One less ${esc(full(e))}">−</button><span>${cart[id]}</span><button type="button" data-q="1" data-id="${id}" aria-label="One more ${esc(full(e))}">+</button></span></li>`; }).join('')}</ul>
  <h3>Materials to bring</h3><ul>${mats.map(m => `<li><span>${m.n}× <span class="q${m.q}">${esc(m.name)}</span></span>${m.price == null ? '<span class="u">Ask first</span>' : `<span class="g">${money(m.price * m.n)}</span><span class="u">${money(m.price)} each</span>`}</li>`).join('')}</ul>
  <div class="total"><span>Materials total</span><b>about ${money(t.sum)}</b></div>
  <p class="note">${esc(C.feeNote)}</p>
  ${t.bop.length ? `<p class="warn"><b>${esc(t.bop.join(', '))}</b> can't be bought or traded. ${esc(C.name)} has to have it, so ask before you buy the rest.</p>` : ''}
  <h3>Create an order in game</h3><p class="note" style="margin-bottom:10px">Paste this message into your game chat to send me your order. It shows up in an addon I made myself, so I can see which enchants and materials you need. You're not committing to anything, and you can still change your mind.</p>${msgs.map(m => `<p class="msg">${esc(m)}</p>`).join('')}
  <div class="acts">${msgs.map((m, i) => `<button type="button" class="main" data-copy="msg${i}">${msgs.length > 1 ? `Copy order message ${i + 1} of ${msgs.length}` : 'Copy message to order in game'}</button>`).join('')}
  <p class="note" style="margin:0">${msgs.length > 1 ? 'Paste each message in order, and press Enter after each one' : 'Then paste it into your game chat and press Enter'}. Please don't change the text. If the game says ${esc(C.name)} isn't online, try again later.</p>
  <button type="button" data-copy="list">Copy materials list</button><button type="button" data-copy="auc">Copy for Auctionator</button>
  <p class="note" style="margin:0">Auctionator: open its Shopping tab, choose Import and paste.</p>
  <button type="button" class="clear" data-clear>Clear list</button></div>`;
}
function copyText(kind) {
  const need = Object.entries(totals().need).map(([id, n]) => ({...S.mats[id], n}));
  if (kind === 'hi') return $('hi').textContent;
  if (kind.startsWith('msg')) return whisper()[+kind.slice(3)];
  if (kind === 'auc') return [`${C.name} enchants`, ...need.filter(m => m.price != null).map(m => [`"${m.name}"`, ...Array(10).fill(''), '#', '', m.n].join(';'))].join('^');
  return need.map(m => `${m.n}x ${m.name}`).join('\n');
}
async function copy(btn) {
  const text = copyText(btn.dataset.copy), old = btn.textContent;
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
    const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch (e) {} a.remove();
  }
  btn.textContent = ok ? (btn.dataset.copy.startsWith('msg') ? 'Copied: now paste it in game' : 'Copied') : 'Copy failed: select the text by hand'; setTimeout(() => { btn.textContent = old; }, 2500);
}
function changed() { save(); renderCart(); }

$('classes').addEventListener('click', ev => { const b = ev.target.closest('[data-cls]'); if (b) location.hash = b.dataset.cls; });
$('specs').addEventListener('click', ev => { const b = ev.target.closest('[data-spec]'); if (b) location.hash = `${view.cls}/${b.dataset.spec}`; });
$('results').addEventListener('change', ev => { const o = ev.target.dataset.opt; if (o) { view[o] = ev.target.checked; render(); document.querySelector(`[data-opt=${o}]`)?.focus(); } });
$('results').addEventListener('input', ev => { if (ev.target.id === 'q') { view.q = ev.target.value; renderList(); } });
$('results').addEventListener('click', ev => { const b = ev.target.closest('[data-add]'); if (!b) return; const id = b.dataset.add; cart[id] ? delete cart[id] : cart[id] = 1; changed(); renderList(); document.querySelector(`[data-add="${id}"]`)?.focus({preventScroll: true}); });
$('cart').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.copy) return copy(b);
  if ('clear' in b.dataset) cart = {};
  if (b.dataset.q) { const n = cart[b.dataset.id] + +b.dataset.q; n > 0 ? cart[b.dataset.id] = Math.min(20, n) : delete cart[b.dataset.id]; }
  const {id, q} = b.dataset; changed(); renderList();
  if (id) document.querySelector(`#cart [data-id="${id}"][data-q="${q}"]`)?.focus({preventScroll: true});
});
$('cartbar').addEventListener('click', () => { $('cartbar').setAttribute('aria-expanded', $('cart').classList.toggle('open')); });
addEventListener('hashchange', () => { readHash(); render(); });

const dark = matchMedia('(prefers-color-scheme:dark)'), root = document.documentElement;
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : dark.matches;
const themeLabel = () => { $('theme').textContent = isDark() ? 'Light mode' : 'Dark mode'; };
$('theme').addEventListener('click', () => { root.dataset.theme = isDark() ? 'light' : 'dark'; try { localStorage.setItem('enchant-shop-theme', root.dataset.theme); } catch (e) {} themeLabel(); });
dark.addEventListener('change', themeLabel); themeLabel();
document.querySelector('.contact [data-copy]').addEventListener('click', ev => copy(ev.currentTarget));
const tips = $('tips');
$('tipopen').addEventListener('click', () => tips.showModal());
tips.addEventListener('click', ev => { if (ev.target === tips || ev.target.closest('[data-close]')) tips.close(); });
$('title').textContent = `${C.name}'s enchants`;
for (const id in S.mats) S.mats[id].price = P.items[id] ?? null;
$('lede').textContent = `Pick your class to see the recommended enchants I can do, add what you want, and get a shopping list with material prices. WoW Forever, ${C.region} ${C.realm}, ${C.faction}.`;
$('foot').innerHTML = `<p>Enchants last updated ${date(S.updated * 1000)}. Material prices are the lowest Auction House buyouts on ${date(P.at * 1000, true)}. <a href="https://tradeskillmaster.com">Pricing data from TradeSkillMaster</a>. They change all the time, so treat them as an indication.</p><p>Recommendations come from Wowhead's WoW Forever class guides, read on ${date(S.guidesRead)}. This is a player's own page. It isn't affiliated with Blizzard, Wowhead or TradeSkillMaster.</p>`;
readHash(); render(); renderCart();
})();
