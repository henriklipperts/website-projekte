(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), qIn = $('#q'), sug = $('#suggest'), langSel = $('#lang');
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let lang = store.get('lang') || 'de';
langSel.value = lang;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const api = (params, l = lang) => fetch(`https://${l}.wikipedia.org/w/api.php?` + new URLSearchParams({ format: 'json', origin: '*', ...params }))
  .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });

// Theme
const root = document.documentElement;
const savedTheme = store.get('theme'); if (savedTheme) root.dataset.theme = savedTheme;
$('#themeBtn').onclick = () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark'; store.set('theme', root.dataset.theme);
};

// Language
langSel.onchange = () => { lang = langSel.value; store.set('lang', lang); const r = parseRoute(); go(r.name === 'home' ? '/' : r.name === 'search' ? '/suche/' + r.arg : '/suche/' + r.arg); };

// Routing: #/  #/suche/<q>  #/wiki/<titel>
const parseRoute = () => {
  const h = decodeURIComponent((location.hash || '#/').slice(1));
  const [, kind, ...rest] = h.split('/'); const arg = rest.join('/');
  if (kind === 'suche') return { name: 'search', arg };
  if (kind === 'wiki') return { name: 'article', arg };
  return { name: 'home', arg: '' };
};
const go = p => { const t = '#' + p.split('/').map((s, i) => i < 2 ? s : encodeURIComponent(s)).join('/'); if (location.hash === t) route(); else location.hash = t; };
const href = (kind, arg) => `#/${kind}/${encodeURIComponent(arg)}`;
addEventListener('hashchange', route);

$('#searchForm').addEventListener('submit', e => { e.preventDefault(); const v = qIn.value.trim(); hideSug(); if (v) go('/suche/' + v); });

// Autocomplete
let sugItems = [], sugIdx = -1, sugTimer, sugSeq = 0;
const hideSug = () => { sug.hidden = true; sugIdx = -1; };
qIn.addEventListener('input', () => {
  clearTimeout(sugTimer); const v = qIn.value.trim();
  if (v.length < 2) return hideSug();
  sugTimer = setTimeout(async () => {
    const seq = ++sugSeq;
    try {
      const d = await api({ action: 'query', generator: 'prefixsearch', gpssearch: v, gpslimit: 7, prop: 'pageimages|description', piprop: 'thumbnail', pithumbsize: 80 });
      if (seq !== sugSeq) return;
      sugItems = Object.values(d.query?.pages || {}).sort((a, b) => a.index - b.index);
      sug.innerHTML = sugItems.map((p, i) => `<li role="option" data-i="${i}">${p.thumbnail ? `<img src="${esc(p.thumbnail.source)}" alt="">` : '<span class="ph"></span>'}<div><b>${esc(p.title)}</b><small>${esc(p.description || '')}</small></div></li>`).join('');
      sug.hidden = !sugItems.length; sugIdx = -1;
    } catch { hideSug(); }
  }, 180);
});
sug.addEventListener('mousedown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); pick(+li.dataset.i); } });
const pick = i => { const p = sugItems[i]; if (!p) return; qIn.value = p.title; hideSug(); go('/wiki/' + p.title); };
qIn.addEventListener('keydown', e => {
  if (sug.hidden) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); sugIdx = (sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + sugItems.length) % sugItems.length;
    [...sug.children].forEach((li, i) => li.setAttribute('aria-selected', i === sugIdx));
  } else if (e.key === 'Enter' && sugIdx >= 0) { e.preventDefault(); pick(sugIdx); }
  else if (e.key === 'Escape') hideSug();
});
qIn.addEventListener('blur', () => setTimeout(hideSug, 120));
addEventListener('keydown', e => { if (e.key === '/' && document.activeElement !== qIn && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); qIn.focus(); } });

// Reading progress
addEventListener('scroll', () => {
  const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
  $('#progress').style.width = (p * 100) + '%';
}, { passive: true });

// Views
let spy;
function route() {
  spy?.disconnect(); window.scrollTo(0, 0);
  const r = parseRoute();
  if (r.name === 'search') { qIn.value = r.arg; return searchView(r.arg); }
  if (r.name === 'article') return articleView(r.arg);
  qIn.value = ''; document.title = 'Wissen – Wikipedia neu gedacht'; homeView();
}
const errorView = (e) => { app.innerHTML = `<div class="empty"><h2>Das hat leider nicht geklappt</h2><p>${esc(e.message)} – Bitte Verbindung prüfen und erneut versuchen.</p></div>`; };

const TOPICS = { de: ['Albert Einstein', 'Künstliche Intelligenz', 'Weltall', 'Klimawandel', 'Römisches Reich', 'Quantenphysik', 'Berlin', 'Mount Everest'], en: ['Albert Einstein', 'Artificial intelligence', 'Universe', 'Climate change', 'Roman Empire', 'Quantum mechanics', 'London', 'Mount Everest'] };
async function homeView() {
  const topics = TOPICS[lang] || TOPICS.en;
  app.innerHTML = `<section class="hero"><h1>Alles Wissen. <span>Klar geordnet.</span></h1><p>Durchsuche Wikipedia mit Vorschau, Inhaltsverzeichnis und Lesemodus – ohne Linkwüste.</p>
  <div class="chips">${topics.map(t => `<a class="chip" href="${href('wiki', t)}">${esc(t)}</a>`).join('')}</div></section>
  <h2 class="sec">Zufällige Entdeckungen</h2><div class="grid" id="rand">${'<div class="tile"><div class="img"></div><div class="b"><div class="skel"></div><div class="skel"></div></div></div>'.repeat(4)}</div>`;
  try {
    const d = await api({ action: 'query', generator: 'random', grnnamespace: 0, grnlimit: 8, prop: 'pageimages|extracts', piprop: 'thumbnail', pithumbsize: 500, exintro: 1, explaintext: 1, exlimit: 'max', exchars: 160 });
    if (parseRoute().name !== 'home') return;
    const pages = Object.values(d.query.pages).sort((a, b) => (b.thumbnail ? 1 : 0) - (a.thumbnail ? 1 : 0)).slice(0, 8);
    $('#rand').innerHTML = pages.map(p => `<a class="tile" href="${href('wiki', p.title)}"><div class="img" ${p.thumbnail ? `style="background-image:url('${esc(p.thumbnail.source)}')"` : ''}></div><div class="b"><h3>${esc(p.title)}</h3><p>${esc(p.extract || '')}</p></div></a>`).join('');
  } catch (e) { $('#rand').innerHTML = ''; }
}

const PAGE = 20;
async function searchView(q) {
  document.title = `${q} – Suche`;
  app.innerHTML = `<p class="meta" id="meta">Suche nach „${esc(q)}" …</p><div class="results" id="res">${'<div class="res"><div class="th"></div><div style="flex:1"><div class="skel"></div><div class="skel"></div></div></div>'.repeat(4)}</div>`;
  let offset = 0, total = 0;
  const load = async () => {
    const d = await api({ action: 'query', generator: 'search', gsrsearch: q, gsrlimit: PAGE, gsroffset: offset, prop: 'pageimages|extracts|description', piprop: 'thumbnail', pithumbsize: 250, exintro: 1, explaintext: 1, exlimit: 'max', exchars: 260 });
    total = d.query?.searchinfo?.totalhits ?? total;
    if (d.query?.searchinfo?.totalhits === undefined) {
      // searchinfo nur bei list=search verfügbar; Näherung
    }
    return Object.values(d.query?.pages || {}).sort((a, b) => a.index - b.index);
  };
  try {
    const first = await load();
    if (parseRoute().arg !== q) return;
    const res = $('#res');
    if (!first.length) { res.innerHTML = ''; $('#meta').textContent = ''; app.insertAdjacentHTML('beforeend', `<div class="empty"><h2>Keine Treffer</h2><p>Zu „${esc(q)}" wurde nichts gefunden. Probiere einen anderen Suchbegriff oder eine andere Sprache.</p></div>`); return; }
    $('#meta').textContent = `Ergebnisse für „${q}"`;
    const card = p => `<a class="res" href="${href('wiki', p.title)}"><div class="th" ${p.thumbnail ? `style="background-image:url('${esc(p.thumbnail.source)}')"` : ''}>${p.thumbnail ? '' : esc(p.title[0])}</div><div><h3>${esc(p.title)}</h3>${p.description ? `<span class="desc">${esc(p.description)}</span>` : ''}<p>${esc(p.extract || '')}</p></div></a>`;
    res.innerHTML = first.map(card).join('');
    if (first.length >= PAGE) {
      const btn = document.createElement('button'); btn.className = 'more'; btn.textContent = 'Mehr Ergebnisse laden';
      btn.onclick = async () => { offset += PAGE; btn.disabled = true; try { const more = await load(); res.insertAdjacentHTML('beforeend', more.map(card).join('')); if (more.length < PAGE) btn.remove(); else btn.disabled = false; } catch { btn.disabled = false; } };
      app.appendChild(btn);
    }
  } catch (e) { errorView(e); }
}

// Artikel
const CLEAN = '.mw-editsection,.navbox,.navbox-styles,.vertical-navbox,.metadata,.ambox,.noprint,.mw-empty-elt,.sistersitebox,.portal,style,script,link,.mw-authority-control,.catlinks,.hatnote.navigation-not-searchable';
async function articleView(title) {
  document.title = title + ' – Wissen';
  app.innerHTML = `<div class="paper"><div class="head"><div class="skel" style="height:40px;width:50%"></div></div><div class="body">${'<div class="skel"></div>'.repeat(8)}</div></div>`;
  try {
    const [d, s] = await Promise.all([
      api({ action: 'parse', page: title, redirects: 1, prop: 'text|sections|displaytitle', disableeditsection: 1, disabletoc: 1 }),
      fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}?redirect=true`).then(r => r.ok ? r.json() : null).catch(() => null)
    ]);
    if (d.error) throw new Error(d.error.info || 'Artikel nicht gefunden');
    if (parseRoute().arg !== title) return;
    const p = d.parse, doc = new DOMParser().parseFromString(p.text['*'], 'text/html');
    doc.querySelectorAll(CLEAN).forEach(n => n.remove());
    doc.querySelectorAll('a[href]').forEach(a => {
      const h = a.getAttribute('href');
      if (h.startsWith('#')) return;
      const m = h.match(/^\/wiki\/([^#?]*)(#.*)?$/);
      if (m && !/^(Datei|File|Bild|Spezial|Special|Hilfe|Help|Kategorie|Category|Wikipedia|Portal):/i.test(decodeURIComponent(m[1]))) a.setAttribute('href', href('wiki', decodeURIComponent(m[1]).replace(/_/g, ' ')));
      else { a.setAttribute('href', h.startsWith('//') ? 'https:' + h : h.startsWith('/') ? `https://${lang}.wikipedia.org${h}` : h); a.target = '_blank'; a.rel = 'noopener'; if (a.querySelector('img')) a.removeAttribute('href'); }
    });
    doc.querySelectorAll('img').forEach(i => { i.loading = 'lazy'; const ss = i.getAttribute('src'); if (ss?.startsWith('//')) i.src = 'https:' + ss; i.removeAttribute('srcset'); });
    doc.querySelectorAll('table').forEach(t => { if (t.classList.contains('infobox')) return; const w = doc.createElement('div'); w.className = 'tablewrap'; t.replaceWith(w); w.appendChild(t); });
    // Einleitung = erste Absätze vor erstem h2
    const out = doc.querySelector('.mw-parser-output') || doc.body;
    const toc = (p.sections || []).filter(x => x.toclevel <= 2 && x.index).map(x => ({ id: x.anchor, t: x.line.replace(/<[^>]+>/g, ''), l: x.toclevel }));
    const lead = s?.extract ? `<div class="lead">${esc(s.extract)}</div>` : '';
    const cover = s?.originalimage?.source || s?.thumbnail?.source;
    const wikiUrl = s?.content_urls?.desktop?.page || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`;
    app.innerHTML = `<div class="article"><nav class="toc" id="toc" aria-label="Inhalt"><h4>Inhalt</h4><a href="#" class="on" data-top>Einleitung</a>${toc.map(x => `<a href="#${esc(x.id)}" class="l${x.l}" data-id="${esc(x.id)}">${esc(x.t)}</a>`).join('')}</nav>
    <article class="paper">${cover ? `<div class="cover" style="background-image:url('${esc(cover)}')"></div>` : ''}
    <div class="head"><h1>${p.displaytitle}</h1>${s?.description ? `<p class="tag">${esc(s.description)}</p>` : ''}
    <div class="actions"><button class="btn toc-toggle" id="tocBtn">☰ Inhalt</button><a class="btn pri" href="${esc(wikiUrl)}" target="_blank" rel="noopener">Auf Wikipedia ↗</a><button class="btn" id="shareBtn">Link kopieren</button><button class="btn" onclick="print()">Drucken</button></div></div>
    ${lead}<div class="body"></div></article></div>`;
    $('.body').appendChild(out);
    document.title = p.title + ' – Wissen';
    $('#tocBtn').onclick = () => $('#toc').classList.toggle('open');
    $('#shareBtn').onclick = e => { navigator.clipboard?.writeText(location.href); e.target.textContent = 'Kopiert ✓'; setTimeout(() => e.target.textContent = 'Link kopieren', 1500); };
    // In-Page-Anker (Quellen, Inhaltsverzeichnis)
    app.addEventListener('click', ev => {
      const a = ev.target.closest('a[href^="#"]'); if (!a) return;
      const h = a.getAttribute('href');
      if (h.startsWith('#/')) return;
      ev.preventDefault();
      if (a.dataset.top !== undefined || h === '#') { scrollTo({ top: 0 }); return; }
      const el = document.getElementById(decodeURIComponent(h.slice(1))); el?.scrollIntoView({ block: 'start' });
      $('#toc')?.classList.remove('open');
    });
    // Scrollspy
    const links = new Map([...document.querySelectorAll('#toc a[data-id]')].map(a => [a.dataset.id, a]));
    spy = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { document.querySelectorAll('#toc a').forEach(a => a.classList.remove('on')); const id = en.target.dataset.sid; (links.get(id) || $('#toc a[data-top]'))?.classList.add('on'); } }), { rootMargin: '-80px 0px -75% 0px' });
    links.forEach((_, id) => { const el = document.getElementById(id); const h = el?.closest('.mw-heading') || el; if (h) { h.dataset.sid = id; spy.observe(h); } });
  } catch (e) {
    app.innerHTML = `<div class="empty"><h2>Artikel nicht gefunden</h2><p>${esc(e.message)}</p><p><a href="${href('suche', title)}">Stattdessen nach „${esc(title)}" suchen →</a></p></div>`;
  }
}
route();
})();
