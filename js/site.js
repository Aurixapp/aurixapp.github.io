// Sito Aurix – barra in alto con menu delle lingue, piè di pagina e animazioni.
// Ogni testo della pagina ha data-i18n="chiave": i testi veri stanno in js/texts.js.

// I testi stanno in js/texts.js (va caricato prima di questo file).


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

// Lingua: quella chiesta nell'indirizzo (?lang=xx, la usa l'app), se no quella scelta prima
// (salvata nel browser), se no quella del browser, se no inglese.
function pickLang() {
  const asked = new URLSearchParams(location.search).get('lang');
  if (asked && TEXTS[asked]) return asked;
  const saved = localStorage.getItem('aurix-lang');
  if (saved && TEXTS[saved]) return saved;
  const browser = (navigator.languages || [navigator.language || 'en']).map((l) => l.slice(0, 2).toLowerCase());
  return browser.find((l) => TEXTS[l]) || 'en';
}
let lang = pickLang();
const t = (key) => TEXTS[lang][key] ?? TEXTS.en[key] ?? key;

function applyTexts() {
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle('cyr', lang === 'ru');
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  const titleKey = document.body.dataset.title;
  if (titleKey) document.title = t(titleKey);
  // Link email con oggetto tradotto (es. Segnala un problema)
  document.querySelectorAll('[data-mail-subject]').forEach((a) => { a.href = 'mailto:support@aurixapp.it?subject=' + encodeURIComponent('Aurix – ' + t(a.dataset.mailSubject)); });
  // Menu delle lingue: bandiera e nome della lingua attuale
  const cur = langInfo(lang);
  const btn = document.querySelector('.lang-btn');
  if (btn) btn.innerHTML = `${flagSvg(cur.flag)}<span>${cur.label}</span><svg class="chev" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
  document.querySelectorAll('.lang-menu [data-code]').forEach((b) => b.classList.toggle('on', b.dataset.code === lang));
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

// Menu a tendina delle lingue
function setupLangMenu(root) {
  const box = root.querySelector('.lang');
  const btn = box.querySelector('.lang-btn');
  const menu = box.querySelector('.lang-menu');
  menu.innerHTML = LANGS.map((l) => `<button type="button" role="menuitem" data-code="${l.code}">${flagSvg(l.flag)}<span>${l.label}</span></button>`).join('');
  const close = () => { box.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = box.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-code]');
    if (!b) return;
    lang = b.dataset.code;
    localStorage.setItem('aurix-lang', lang);
    // Toglie ?lang=… dall'indirizzo, così ricaricando resta la lingua scelta
    if (location.search.includes('lang=')) {
      const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null, '', u);
    }
    applyTexts();
    close();
  });
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

// Barra in alto e piè di pagina, uguali in tutte le pagine.
function buildChrome() {
  const home = document.body.dataset.page === 'home';
  const top = document.getElementById('topbar');
  if (top) {
    top.className = 'topbar';
    top.innerHTML = `
      <div class="wrap">
        <a class="brand" href="index.html" aria-label="Aurix"><img src="img/aurix-logo.svg?v=20261216b" alt="Aurix"></a>
        <nav>
          ${home ? '<a class="hide-sm" href="#how" data-i18n="nav.how"></a><a class="hide-sm" href="#safety" data-i18n="nav.safety"></a>' : ''}
          <a class="hide-sm" href="privacy.html" data-i18n="nav.privacy"></a>
          <div class="lang"><button class="lang-btn" type="button" aria-haspopup="true" aria-expanded="false"></button><div class="lang-menu" role="menu"></div></div>
        </nav>
      </div>`;
    setupLangMenu(top);
  }
  const foot = document.getElementById('footer');
  if (foot) {
    foot.innerHTML = `
      <div class="wrap">
        <img src="img/aurix-logo.svg?v=20261216b" alt="Aurix">
        <nav>
          <a href="privacy.html" data-i18n="nav.privacy"></a>
          <a href="terms.html" data-i18n="nav.terms"></a>
          <a href="guidelines.html" data-i18n="nav.guidelines"></a>
          <a href="support.html" data-i18n="nav.support"></a>
          <a href="delete-account.html" data-i18n="nav.delete"></a>
          <a href="child-safety.html" data-i18n="nav.childSafety"></a>
        </nav>
        <span data-i18n="footer.rights"></span>
      </div>`;
  }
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
    <div class="pcard${hot ? ' hot' : ''}" style="background-image:url('img/people/${file}.jpg?v=20261216b')">
      ${hot ? '<span class="heart">♥</span>' : ''}
      <div class="pinfo"><b>${name}, ${age}</b><small><i class="flag ${country.toLowerCase()}"></i><span data-i18n="c.${country}"></span></small></div>
    </div>`;
  track.innerHTML = PEOPLE.map(card).join('') + PEOPLE.map(card).join('');
  track.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
}

// Gli elementi con class="reveal" compaiono con una dissolvenza quando arrivano sullo schermo.
function setupReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  items.forEach((el) => io.observe(el));
}

// Modulo "Elimina account": manda la richiesta alla Edge Function "deletion-request" di Supabase,
// che la salva nel database e avvisa il titolare per email.
const DELETION_ENDPOINT = 'https://gdklnpmhmcuwzluiefiy.supabase.co/functions/v1/deletion-request';

function setupDeleteForm() {
  const form = document.getElementById('delete-form');
  if (!form) return;
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const msg = form.querySelector('.form-msg');
    const button = form.querySelector('button[type=submit]');
    const show = (cls, key) => { msg.className = 'form-msg ' + cls; msg.textContent = t(key); };
    const email = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !form.confirm.checked) return show('err', 'del.missing');

    button.disabled = true;
    show('', 'del.sending');
    try {
      const res = await fetch(DELETION_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          nickname: form.nickname.value,
          reason: form.reason.value,
          website: form.website.value, // campo nascosto contro i robot
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status === 'saved') { show('ok', 'del.sent'); form.reset(); return; }
      if (data.status === 'too_many') return show('err', 'del.tooMany');
      if (data.status === 'invalid') return show('err', 'del.missing');
      show('err', 'del.error');
    } catch {
      show('err', 'del.error');
    } finally {
      button.disabled = false;
    }
  });
}

buildChrome();
applyTexts();
setupPeople();
setupReveal();
setupDeleteForm();
