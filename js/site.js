// Sito Aurix – menu delle lingue, testi tradotti, animazioni e modulo "Elimina account".
// Ogni testo della pagina ha data-i18n="chiave": le traduzioni stanno in js/texts.js (va caricato prima di questo file).
// Dentro l'HTML c'è già l'inglese (lo scrive scripts/web-prepara.cjs): serve a chi non ha JavaScript e ai motori di ricerca.

// Lingue del sito: le stesse della scheda App Store. L'inglese è la principale (e la lingua di riserva).
// flag = bandiera disegnata qui sotto; badge = lingua del badge ufficiale dell'App Store.
const LANGS = [
  { code: 'en', label: 'English', flag: 'gb', badge: 'en-us' },
  { code: 'es', label: 'Español', flag: 'es', badge: 'es-es' },
  { code: 'pt', label: 'Português', flag: 'br', badge: 'pt-br' },
  { code: 'fr', label: 'Français', flag: 'fr', badge: 'fr-fr' },
  { code: 'de', label: 'Deutsch', flag: 'de', badge: 'de-de' },
  { code: 'it', label: 'Italiano', flag: 'it', badge: 'it-it' },
  { code: 'ru', label: 'Русский', flag: 'ru', badge: 'ru-ru' },
];
const isLang = (code) => LANGS.some((l) => l.code === code);
const langInfo = (code) => LANGS.find((l) => l.code === code) || LANGS[0];

// Bandiere piccole in SVG (le emoji delle bandiere non si vedono su Windows).
const FLAGS = {
  gb: '<rect width="60" height="40" fill="#012169"/><path d="M0 0 60 40M60 0 0 40" stroke="#fff" stroke-width="8"/><path d="M0 0 60 40M60 0 0 40" stroke="#C8102E" stroke-width="3"/><path d="M30 0v40M0 20h60" stroke="#fff" stroke-width="12"/><path d="M30 0v40M0 20h60" stroke="#C8102E" stroke-width="7"/>',
  es: '<rect width="60" height="40" fill="#AA151B"/><rect y="10" width="60" height="20" fill="#F1BF00"/>',
  br: '<rect width="60" height="40" fill="#009C3B"/><path d="M30 5 55 20 30 35 5 20z" fill="#FFDF00"/><circle cx="30" cy="20" r="8.5" fill="#002776"/>',
  fr: '<rect width="20" height="40" fill="#002395"/><rect x="20" width="20" height="40" fill="#fff"/><rect x="40" width="20" height="40" fill="#ED2939"/>',
  de: '<rect width="60" height="14" fill="#000"/><rect y="13" width="60" height="14" fill="#DD0000"/><rect y="26" width="60" height="14" fill="#FFCE00"/>',
  it: '<rect width="20" height="40" fill="#009246"/><rect x="20" width="20" height="40" fill="#fff"/><rect x="40" width="20" height="40" fill="#CE2B37"/>',
  ru: '<rect width="60" height="14" fill="#fff"/><rect y="13" width="60" height="14" fill="#0039A6"/><rect y="26" width="60" height="14" fill="#D52B1E"/>',
};
const flagSvg = (f) => `<svg class="lflag" viewBox="0 0 60 40" aria-hidden="true">${FLAGS[f]}</svg>`;

// Il browser può vietare ai siti di salvare dati (cookie bloccati): il sito funziona lo stesso, solo non ricorda la lingua.
const savedLang = {
  get() { try { return localStorage.getItem('aurix-lang'); } catch { return null; } },
  set(code) { try { localStorage.setItem('aurix-lang', code); } catch { /* vietato: si va avanti senza */ } },
};

// Lingua: quella chiesta nell'indirizzo (?lang=xx, la usa l'app; se il sito non ce l'ha, inglese), se no quella
// scelta prima (salvata nel browser), se no quella del browser, se no inglese.
function pickLang() {
  const asked = (new URLSearchParams(location.search).get('lang') || '').slice(0, 2).toLowerCase();
  if (asked) return isLang(asked) ? asked : 'en';
  const before = savedLang.get();
  if (isLang(before)) return before;
  const browser = (navigator.languages || [navigator.language || 'en']).map((l) => l.slice(0, 2).toLowerCase());
  return browser.find((l) => isLang(l)) || 'en';
}
let lang = pickLang();
// Con l'app uscita (APP_LIVE in texts.js) si usa la frase "….live", dove c'è.
const t = (key) => (APP_LIVE && TEXTS[lang][key + '.live']) || (TEXTS[lang][key] ?? TEXTS.en[key] ?? key);

function applyTexts() {
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle('cyr', lang === 'ru');
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  document.querySelectorAll('[data-num]').forEach((el) => { el.textContent = Number(el.dataset.num).toLocaleString(lang, { useGrouping: 'always' }); });
  applyHead();
  // Link email con oggetto tradotto (es. Segnala un problema)
  document.querySelectorAll('[data-mail-subject]').forEach((a) => { a.href = 'mailto:support@aurixapp.it?subject=' + encodeURIComponent('Aurix – ' + t(a.dataset.mailSubject)); });
  // Menu delle lingue: bandiera e nome della lingua attuale
  const cur = langInfo(lang);
  const btn = document.querySelector('.lang-btn');
  if (btn) btn.setAttribute('aria-label', `${t('nav.language')}: ${cur.label}`);
  if (btn) btn.innerHTML = `${flagSvg(cur.flag)}<span>${cur.label}</span><svg class="chev" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
  document.querySelectorAll('.lang-menu [data-code]').forEach((b) => {
    b.classList.toggle('on', b.dataset.code === lang);
    if (b.dataset.code === lang) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
  // Testi lunghi (privacy, termini): un blocco per lingua; se manca, si mostra l'inglese.
  const blocks = [...document.querySelectorAll('[data-lang]')];
  const has = blocks.some((el) => el.dataset.lang === lang);
  blocks.forEach((el) => { el.hidden = el.dataset.lang !== (has ? lang : 'en'); });
  // Frase "vale solo la versione inglese" nei testi legali tradotti
  document.querySelectorAll('.binding').forEach((el) => { el.hidden = lang === 'en'; });
  // Badge ufficiale dell'App Store (file SVG di Apple copiati in img/badges, così il browser non chiama Apple prima del consenso)
  document.querySelectorAll('img[data-appstore-badge]').forEach((img) => {
    img.src = `img/badges/appstore-${cur.badge}.svg`;
    img.alt = t('store.appleAlt');
  });
}

// Titolo, descrizione e indirizzo ufficiale della pagina nella lingua scelta (motori di ricerca, schede del browser).
function applyHead() {
  const { title, desc } = document.body.dataset;
  if (title) { const text = t(title); document.title = text.includes('Aurix') ? text : `${text} – Aurix`; }
  const meta = document.querySelector('meta[name=description]');
  if (meta && desc) meta.content = t(desc);
  if (!meta || document.querySelector('meta[name=robots]')) return; // pagine di servizio: fuori dai motori di ricerca
  let link = document.querySelector('link[rel=canonical]');
  if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.append(link); }
  const page = location.pathname.split('/').pop().replace(/(index)?(\.html)?$/, '');
  const own = lang === 'en' || 'onlyEn' in document.body.dataset; // pagine solo in inglese: un indirizzo solo
  link.href = `https://aurixapp.it/${page ? page + '.html' : ''}${own ? '' : '?lang=' + lang}`;
}

// Menu a tendina delle lingue
function setupLangMenu() {
  const box = document.querySelector('.lang');
  if (!box) return;
  const btn = box.querySelector('.lang-btn');
  const menu = box.querySelector('.lang-menu');
  menu.innerHTML = LANGS.map((l) => `<button type="button" data-code="${l.code}" lang="${l.code}">${flagSvg(l.flag)}<span>${l.label}</span></button>`).join('');
  const isOpen = () => box.classList.contains('open');
  const toggle = (open) => { box.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
  btn.addEventListener('click', () => toggle(!isOpen()));
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-code]');
    if (!b) return;
    lang = b.dataset.code;
    savedLang.set(lang);
    // Toglie ?lang=… dall'indirizzo, così ricaricando resta la lingua scelta
    if (location.search.includes('lang=')) {
      const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null, '', u);
    }
    applyTexts();
    toggle(false);
    btn.focus({ preventScroll: true });
  });
  // Si chiude toccando fuori, con Esc (e il cursore torna sul tasto) e quando ci si sposta oltre con la tastiera
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) toggle(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { toggle(false); btn.focus(); } });
  box.addEventListener('focusout', (e) => { if (e.relatedTarget && !box.contains(e.relatedTarget)) toggle(false); });
  box.hidden = false; // senza JavaScript il menu non servirebbe a niente: resta nascosto
}

// Striscia "Persone da tutto il mondo": card con foto generate con IA (persone inventate, maggiorenni).
// La lista è ripetuta due volte così lo scorrimento non si interrompe mai.
const PEOPLE = [
  ['zofia', 'Zofia', 19, 'PL', true], ['jakub', 'Jakub', 19, 'CZ'], ['katya', 'Katya', 18, 'UA'], ['alina', 'Alina', 19, 'UA', true],
  ['nikola', 'Nikola', 18, 'BG'],
];

function setupPeople() {
  const track = document.getElementById('people-track');
  if (!track) return;
  const card = ([file, name, age, country, hot]) => `
    <div class="pcard${hot ? ' hot' : ''}" style="background-image:url('img/people/${file}.jpg')">
      ${hot ? '<span class="heart">♥</span>' : ''}
      <div class="pinfo"><b>${name}, ${age}</b><small><i class="flag ${country.toLowerCase()}"></i><span data-i18n="c.${country}"></span></small></div>
    </div>`;
  track.innerHTML = PEOPLE.map(card).join('') + PEOPLE.map(card).join('');
}

// Gli elementi con class="reveal" compaiono con una dissolvenza quando arrivano sullo schermo.
function setupReveal() {
  const items = document.querySelectorAll('.reveal');
  const late = performance.now() > 2400; // script arrivati tardi: i testi si vedono già (style.css), non si rinascondono
  if (late || !('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  items.forEach((el) => io.observe(el));
}

// Modulo "Elimina account": manda la richiesta alla Edge Function "deletion-request" di Supabase,
// che la salva nel database e avvisa il titolare per email.
const DELETION_ENDPOINT = 'https://gdklnpmhmcuwzluiefiy.supabase.co/functions/v1/deletion-request';

// Una richiesta che non aspetta per sempre: dopo 20 secondi senza risposta si arrende (errore).
async function askServer(url, headers, body) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 20000);
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: stop.signal });
    return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
  } finally {
    clearTimeout(timer);
  }
}

function setupDeleteForm() {
  const form = document.getElementById('delete-form');
  if (!form) return;
  const msg = form.querySelector('.form-msg');
  const button = form.querySelector('button[type=submit]');
  // Il messaggio tiene la sua chiave: se si cambia lingua, applyTexts traduce anche lui.
  const show = (cls, key) => { msg.className = 'form-msg ' + cls; msg.dataset.i18n = key; msg.innerHTML = t(key); };
  button.disabled = false; // nell'HTML è spento: senza JavaScript il modulo non potrebbe partire
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (button.disabled) return;
    const email = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !form.confirm.checked) return show('err', 'del.missing');

    button.disabled = true;
    show('', 'del.sending');
    try {
      const { ok, data } = await askServer(DELETION_ENDPOINT, {}, {
        email,
        nickname: form.nickname.value,
        reason: form.reason.value,
        website: form.website.value, // campo nascosto contro i robot
      });
      if (ok && data.status === 'saved') { show('ok', 'del.sent'); form.reset(); return; }
      if (data.status === 'too_many') return show('err', 'del.tooMany');
      if (data.status === 'invalid') return show('err', 'del.missing');
      show('err', 'del.error');
    } catch {
      show('err', 'del.error'); // rete caduta o nessuna risposta in tempo
    } finally {
      button.disabled = false;
    }
  });
}

setupLangMenu();
setupPeople();
applyTexts();
setupReveal();
setupDeleteForm();
document.documentElement.classList.add('ready'); // da qui i testi si vedono (prima li nasconde style.css)
