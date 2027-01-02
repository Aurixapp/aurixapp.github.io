// Pagina bonus.html: l'Ambassador ritira il bonus in denaro. La chiave personale sta dopo il # (non arriva a nessun server con la pagina)
// e arriva dall'email o dall'app. Chi può, quanto e fino a quando lo decide il database (ambassador_bonus_open e ambassador_bonus_request).
(function () {
  const URL_ = 'https://gdklnpmhmcuwzluiefiy.supabase.co/rest/v1/rpc/';
  const KEY = 'sb_publishable_-g7edxATepXDiR61QODiOg_lGa4nY1y'; // pubblica, la stessa dell'app
  // Tutti i Paesi, sigle ISO: i nomi li scrive il browser nella lingua giusta.
  const CODES = 'AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GH GI GL GM GN GP GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW'.split(' ');
  const IBAN_LANDS = 'AD AT BE BG CH CY CZ DE DK EE ES FI FR GB GI GR HR HU IE IS LI LT LU LV MC MT NL NO PL PT RO SE SI SK SM VA'.split(' '); // area dei bonifici europei
  const LOCALE = { en: 'en-GB', it: 'it', es: 'es', pt: 'pt-BR', fr: 'fr', de: 'de', ru: 'ru' };
  const FIELDS = { revolut: ['user'], sepa: ['holder', 'iban'], swift: ['holder', 'account'] };
  const $ = (id) => document.getElementById(id);
  const key = (location.hash.match(/^#k=([0-9a-f-]{36})$/i) || [])[1];
  let lang = (navigator.languages || []).map((l) => l.slice(0, 2)).find((l) => BONUS_TEXTS[l]) || 'en';
  let bonus = null;
  let method = 'revolut';
  let touched = false; // metodo scelto a mano: il Paese non lo cambia più

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const day = (d) => new Date(d).toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const euro = () => new Intl.NumberFormat(LOCALE[lang], { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(bonus.eur);
  const t = (k) => BONUS_TEXTS[lang][k].replace(/\{(\w+)\}/g, (_, w) => ({ name: () => esc(bonus.name), from: () => day(bonus.from), to: () => day(new Date(bonus.to) - 864e5), date: () => day(bonus.expires), eur: euro })[w]());
  async function rpc(name, body) {
    const res = await fetch(URL_ + name, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  }

  // IBAN: le prime 4 lettere in fondo, lettere = numeri, resto di 97 = 1.
  function ibanOk(text) {
    const s = text.replace(/\s/g, '').toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
    let r = 0;
    for (const c of s.slice(4) + s.slice(0, 4)) for (const d of String(parseInt(c, 36))) r = (r * 10 + Number(d)) % 97;
    return r === 1;
  }

  function end(title, text) { // pagina senza modulo: inviata, pagata, scaduta, link sbagliato
    $('title').textContent = '';
    $('title').innerHTML = t(title);
    $('sub').innerHTML = t(text);
    $('form').hidden = true;
    $('help').hidden = false;
    $('tag').hidden = !bonus;
    window.scrollTo(0, 0);
  }
  function setMethod(m) {
    method = m;
    document.querySelectorAll('input[name=method]').forEach((i) => { i.checked = i.value === m; });
    document.querySelectorAll('[data-field]').forEach((f) => { f.hidden = !FIELDS[m].includes(f.dataset.field); });
  }
  function setCountry() {
    const c = $('country').value;
    $('italy').hidden = c !== 'IT';
    $('abroad').hidden = $('rest').hidden = c === 'IT';
    if (!touched) setMethod(c && !IBAN_LANDS.includes(c) ? 'swift' : 'revolut');
  }
  function say(k, el) {
    $('msg').textContent = k ? t(k) : '';
    if (el) { el.focus(); }
  }

  function draw() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach((el) => { el.innerHTML = t(el.dataset.t); });
    $('tag').textContent = euro();
    $('total').textContent = euro();
    if (bonus.eur === 50) $('paper').src = 'img/bonus/ricevuta50.webp';
    const names = new Intl.DisplayNames([LOCALE[lang]], { type: 'region' });
    const list = CODES.map((c) => [c, names.of(c)]).sort((a, b) => a[1].localeCompare(b[1], LOCALE[lang]));
    $('country').innerHTML = `<option value="">${t('choose')}</option>` + list.map(([c, n]) => `<option value="${c}">${esc(n)}</option>`).join('');
    $('country').setAttribute('aria-label', t('country'));
    setCountry();
    $('form').hidden = false;
  }

  $('country').addEventListener('change', () => { say(''); setCountry(); });
  document.querySelectorAll('input[name=method]').forEach((i) => i.addEventListener('change', () => { touched = true; say(''); setMethod(i.value); }));
  $('form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const button = $('send');
    if (button.disabled) return;
    const country = $('country').value;
    if (country === 'IT') return;
    const wanted = ['country', ...FIELDS[method], 'full', 'address'];
    const empty = wanted.map($).find((el) => !el.value.trim()) || ['c-abroad', 'c-priv', 'c-sign'].map($).find((el) => !el.checked);
    if (empty) return say('missing', empty);
    if (method === 'sepa' && !ibanOk($('iban').value)) return say('badIban', $('iban'));
    if (method === 'revolut' && !/^@?[\w.]{3,30}$/.test($('user').value.trim())) return say('badUser', $('user'));
    const payee = Object.fromEntries(FIELDS[method].map((f) => [f, $(f).value.trim()]));
    button.disabled = true;
    say('sending');
    try {
      const r = await rpc('ambassador_bonus_request', { p_key: key, p_country: country, p_method: method, p_payee: payee, p_name: $('full').value, p_address: $('address').value, p_abroad: true, p_private: true, p_signed: true });
      if (r === 'saved' || r === 'already') { $('form').reset(); return end('doneT', 'done'); }
      if (r === 'expired') return end('lateT', 'late');
      say(r === 'italy' ? 'italy' : 'missing');
    } catch { say('error'); }
    button.disabled = false;
  });

  (async () => {
    try { bonus = key ? await rpc('ambassador_bonus_open', { p_key: key }) : null; } catch {
      $('title').textContent = BONUS_TEXTS[lang].error;
      document.body.classList.add('ready');
      return;
    }
    if (bonus && BONUS_TEXTS[bonus.lang]) lang = bonus.lang;
    document.documentElement.lang = lang;
    $('helpq').textContent = BONUS_TEXTS[lang].help;
    if (!bonus) end('wrongT', 'wrong');
    else if (bonus.status === 'requested') { draw(); end('doneT', 'done'); }
    else if (bonus.status === 'paid') { draw(); end('paidT', 'paid'); }
    else if (bonus.status === 'expired') { draw(); end('lateT', 'late'); }
    else draw();
    document.body.classList.add('ready');
  })();
})();
