// Pagina richieste.html: il moderatore guarda e decide le richieste Ambassador.
// L'accesso è quello dell'app (email e password); chi non è moderatore non riceve niente: lo decide il database
// (ambassador_list e ambassador_decide). La password non si salva: resta solo il gettone per non rientrare ogni volta.
(function () {
  const URL_ = 'https://gdklnpmhmcuwzluiefiy.supabase.co';
  const KEY = 'sb_publishable_-g7edxATepXDiR61QODiOg_lGa4nY1y'; // pubblica, la stessa dell'app
  const STORE = 'aurix-richieste';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const day = (d) => new Date(d).toLocaleDateString('it', { day: 'numeric', month: 'long' });
  const LANG = { en: 'inglese', it: 'italiano', es: 'spagnolo', pt: 'portoghese', fr: 'francese', de: 'tedesco', ru: 'russo' };
  const ACCOUNT = { adult: ['', 'Ha Aurix, 18+'], none: [' no', 'Non si è ancora iscritto ad Aurix'], not_adult: [' bad', 'Il suo account non risulta 18+: non si può accettare'] };
  let token = '';
  let items = [];
  let bonus = { ready: [], bonuses: [] }; // bonus in denaro: da confermare e già confermati
  let tab = 'open';

  const say = (text) => { $('msg').textContent = text || ''; };
  async function post(path, body, auth) {
    const res = await fetch(URL_ + path, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, ...(auth ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) });
    return { ok: res.ok, status: res.status, data: await res.json().catch(() => null) };
  }
  function keep(data) { token = data.access_token; try { localStorage.setItem(STORE, data.refresh_token); } catch { /* si rientra la prossima volta */ } }
  function saved() { try { return localStorage.getItem(STORE); } catch { return null; } }
  function forget() { token = ''; try { localStorage.removeItem(STORE); } catch { /* niente */ } }
  // Gettone scaduto: se ne chiede uno nuovo una volta sola.
  async function refresh() {
    const old = saved();
    if (!old) return false;
    const r = await post('/auth/v1/token?grant_type=refresh_token', { refresh_token: old });
    if (r.ok) keep(r.data); else if (r.status < 500 && r.status !== 429) forget();
    return r.ok;
  }
  async function rpc(name, body) {
    let r = await post('/rest/v1/rpc/' + name, body, true);
    if (r.status === 401 && await refresh()) r = await post('/rest/v1/rpc/' + name, body, true);
    return r;
  }

  function showLogin(text) { $('app').hidden = $('out').hidden = true; $('login').hidden = false; say(text); }

  // L'email di benvenuto parte da sola (Edge Function ambassador-welcome): qui si vede com'è andata e si può rimandare.
  const MAIL = { welcome: 'Email di benvenuto', join: 'Email “Iscriviti ad Aurix”' };
  function mail(x) {
    if (!x.mail) return '<p class="when">Email: nessuna ancora.</p>';
    const text = { sent: `partita il ${day(x.mail.at)} ✓`, waiting: 'sta per partire…', failed: 'non è partita: tocca Rimanda' }[x.mail.state];
    return `<p class="when">${MAIL[x.mail.kind]}: <b>${text}</b></p>`;
  }

  const IN = { open: (x) => x.status === 'open', accepted: (x) => x.status === 'accepted', past: (x) => x.status === 'rejected' || x.status === 'ended' };
  function card(x) {
    const [cls, label] = ACCOUNT[x.account];
    const vip = x.vip_until ? (x.vip_until === 'infinity' ? 'VIP senza scadenza' : `VIP fino al ${day(x.vip_until)}`) : x.status === 'accepted' && !x.month && x.account !== 'not_adult' ? 'VIP: si accende da solo con il profilo' : 'VIP spento';
    const left = x.vip_until && x.vip_until !== 'infinity' ? (new Date(x.vip_until) - Date.now()) / 864e5 : 0;
    const btn = (act, text, c) => `<button type="button" data-id="${x.id}" data-act="${act}" class="${c || ''}">${text}</button>`;
    let row = `<a class="wide" href="https://www.tiktok.com/@${esc(x.tiktok)}" target="_blank" rel="noopener">Apri TikTok</a>`;
    if (x.status === 'open') row += btn('reject', 'Rifiuta') + (x.account === 'not_adult' ? '' : btn('accept', 'Accetta', 'yes'));
    if (x.status === 'accepted') row += (x.mail && x.mail.state === 'waiting' || (!x.vip_until && x.account !== 'none') ? '' : btn('resend', x.mail ? 'Rimanda l’email' : 'Manda l’email', 'wide')) + (x.code ? btn('code', 'Cambia codice', 'wide') : '') + btn('end', 'Termina') + (left > 5 || x.vip_until === 'infinity' || x.account === 'none' || (!x.vip_until && !x.month) ? '' : btn('accept', x.vip_until ? 'Rinnova 30 giorni' : 'Accendi il VIP', 'yes'));
    if (x.code) row = btn('friends', 'Vedi i profili degli amici', 'wide') + row;
    if (x.status === 'rejected') row += btn('reopen', 'Rimetti fra le nuove', 'wide');
    // Video spuntati dall'Ambassador, uno a settimana: ✓ spuntato, ✕ non trovato da te. Toccandoli si cambiano.
    const span = (m, before) => {
      const now = before ? 4 : Math.min(4, 1 + Math.floor((Date.now() - new Date(m.from)) / 6048e5));
      const weeks = m.posts.map((s, i) => `<button type="button" class="wk${s === 'done' ? ' ok' : s ? ' ko' : ''}" data-id="${x.id}" data-act="post" data-week="${i + 1}" data-state="${s || ''}" data-before="${before ? 1 : ''}"${i + 1 > now ? ' disabled' : ''}>Sett. ${i + 1}<b>${s === 'done' ? '✓' : s ? '✕' : '–'}</b></button>`).join('');
      const views = m.views === null ? 'da scrivere' : Number(m.views).toLocaleString('it');
      const need = Number(m.valid) >= 50 ? 'Servono per il bonus.' : Number(m.joined) >= 5 ? 'Non servono: ha già 5 amici con il profilo completo.' : 'Servono: ha meno di 5 amici con il profilo completo.';
      return `<div class="mo"><p class="when">${before ? 'Mese prima' : 'Questo mese'}, dal ${day(m.from)} al ${day(m.to)}: <b>${Number(m.signups ?? m.joined)}</b> iscritti, <b>${Number(m.joined)}</b> con il profilo completo, <b>${Number(m.valid)}</b> validi per il bonus</p><div class="wks">${weeks}</div>
        <button type="button" class="vw" data-id="${x.id}" data-act="views" data-views="${m.views === null ? '' : Number(m.views)}" data-before="${before ? 1 : ''}">Visualizzazioni: <b>${views}</b><small>${need}</small></button></div>`;
    };
    // Mese finito con i requisiti del bonus: si conferma da qui. Chi vive in Italia non lo può avere.
    const r = bonus.ready.find((b) => b.application_id === x.id);
    const early = r && r.eur < 50 && Date.now() - new Date(r.from) < 37 * 864e5; // gli ultimi amici diventano validi una settimana dopo
    const gold = !r ? '' : `<div class="gold"><p><b>Bonus ${Number(r.eur)} € raggiunto</b> (mese dal ${day(r.from)}).${r.italy ? ' Il profilo dice Italia: il bonus in denaro non si può dare.' : early ? ' Gli amici degli ultimi giorni possono ancora diventare validi: se è vicino ai 50 €, aspetta una settimana dalla fine del mese.' : ' Prima guarda che video, visualizzazioni e amici siano veri.'}</p>${r.italy ? '' : `<button type="button" data-id="${x.id}" data-act="bonus">Conferma il bonus di ${Number(r.eur)} €</button>`}</div>`;
    const code = !x.code ? '' : `<p>Codice: <b>${esc(x.code)}</b></p>${x.month ? span(x.month) : ''}${x.month_before ? span(x.month_before, true) : ''}`;
    return `<article class="rq"><h2>${esc(x.name)}</h2><a class="tk" href="https://www.tiktok.com/@${esc(x.tiktok)}" target="_blank" rel="noopener">@${esc(x.tiktok)}</a>
      <p>${esc(x.email)}</p><p class="when">${day(x.created_at)} · ${LANG[x.language] || esc(x.language)} · ${x.repost ? 'possiamo ripubblicare i video' : 'non ripubblicare i video'}</p>
      ${x.others ? `<p class="when">Ha mandato anche altre richieste: ${Number(x.others)}</p>` : ''}
      <span class="st${x.status === 'accepted' ? (x.vip_until ? '' : ' no') : cls}">${x.status === 'accepted' ? vip + (x.account === 'none' ? ' · non ancora iscritto' : '') : x.status === 'ended' ? 'Finito' : label}</span>
      ${x.status === 'accepted' ? mail(x) : ''}${gold}${code}<div class="row">${row}</div><div class="fr" id="fr${x.id}" hidden></div></article>`;
  }
  // Un bonus: i dati per pagarlo a mano, con "Copia", finché non è pagato; poi resta la ricevuta.
  const METHOD = { revolut: 'Revolut', sepa: 'Bonifico europeo', swift: 'Bonifico internazionale' };
  const PAYEE = { user: 'Nome utente Revolut', holder: 'Intestatario', iban: 'IBAN', account: 'Conto e banca' };
  const BONUS = { requested: ['', 'Da pagare'], confirmed: [' no', 'Aspetta la sua richiesta'], expired: [' bad', 'Scaduto: 14 giorni passati'], paid: ['', 'Pagato'], cancelled: [' bad', 'Annullato'] };
  function pay(b) {
    const line = (label, value, copy) => `<div><span><small>${label}</small><b>${esc(value)}</b></span>${copy ? `<button type="button" data-copy="${esc(value)}">Copia</button>` : ''}</div>`;
    const btn = (act, text, c) => `<button type="button" data-bonus="${b.id}" data-set="${act}" class="${c || ''}">${text}</button>`;
    const open = b.status === 'requested', limit = b.requested_at ? new Date(new Date(b.requested_at).getTime() + 30 * 864e5) : null;
    const rows = (open ? Object.entries(b.payee || {}).map(([k, v]) => line(PAYEE[k] || k, v, true)).join('') : '')
      + (b.full_name ? line('Ricevuta firmata da', b.full_name) + line('Indirizzo', b.address) + line('Vive in', country(b.country)) : '');
    return `<article class="rq"><h2>${Number(b.eur)} € · ${esc(b.name)}</h2><p>${esc(b.email)}</p><p class="when">Mese dal ${day(b.month_from)}: ${Number(b.friends)} amici e ${Number(b.views).toLocaleString('it')} visualizzazioni. Confermato il ${day(b.confirmed_at)}.</p>
      <span class="st${BONUS[b.status][0]}">${BONUS[b.status][1]}${open ? ` entro il ${day(limit)}` : b.status === 'confirmed' ? `, fino al ${day(b.expires_at)}` : b.paid_at ? ` il ${day(b.paid_at)}` : ''}</span>
      ${b.method ? `<p>Metodo: <b>${METHOD[b.method]}</b></p>` : ''}${rows ? `<div class="pay">${rows}</div>` : ''}
      <div class="row">${open ? btn('paid', 'Pagato', 'yes wide') + btn('reopen', 'Dati sbagliati') + btn('cancel', 'Annulla') : b.status === 'confirmed' || b.status === 'expired' ? btn('reopen', 'Altri 14 giorni') + btn('cancel', 'Annulla') : ''}</div></article>`;
  }
  function draw() {
    const names = { open: 'Nuove', accepted: 'Ambassador', past: 'Passate', bonus: 'Bonus da pagare' };
    const many = (k) => (k === 'bonus' ? bonus.bonuses.filter((b) => b.status === 'requested') : items.filter(IN[k])).length;
    $('tabs').innerHTML = Object.keys(names).map((k) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${names[k]} (${many(k)})</button>`).join('');
    if (tab === 'bonus') { $('list').innerHTML = bonus.bonuses.map(pay).join('') || '<p class="none">Nessun bonus ancora.</p>'; return; }
    $('list').innerHTML = items.filter(IN[tab]).map(card).join('') || `<p class="none">${tab === 'open' ? 'Nessuna richiesta in attesa 💜' : 'Ancora niente qui.'}</p>`;
  }
  async function load() {
    const r = await rpc('ambassador_list', {});
    if (!r.ok) {
      if (r.status === 401) return showLogin('');
      if (r.data && /not_moderator/.test(r.data.message)) { forget(); return showLogin('Questo account non è moderatore.'); }
      return say('Non riesco a caricare. Ricarica la pagina fra poco.');
    }
    items = r.data;
    const b = await rpc('ambassador_bonus_list', {}).catch(() => null);
    bonus = b && b.ok ? b.data : { ready: [], bonuses: [] };
    $('login').hidden = true; $('app').hidden = $('out').hidden = false;
    draw();
  }

  const ASK = { accept: 'Accetti? Parte subito l’email. Se ha già Aurix si accende anche il VIP per 30 giorni; se no si accende da solo quando si iscrive.', reject: 'Rifiuti questa richiesta?', resend: 'Mandi di nuovo l’email?', end: 'Chiudi la collaborazione? Il VIP resta fino alla sua data.' };
  const ERR = { not_adult: 'Il suo account non risulta 18+: non si può accettare.' };
  // Profili di chi è entrato con il codice. Le foto hanno link che durano 10 minuti: la prima subito, le altre aprendo il profilo.
  const STATUS = { under_review: 'in controllo', banned: 'bannato', age_check_required: 'età da verificare' };
  const ago = (d) => { if (!d) return 'mai'; const n = Math.floor((Date.now() - new Date(d)) / 864e5); return n < 1 ? 'oggi' : n === 1 ? 'ieri' : n + ' giorni fa'; };
  const country = (c) => { try { return new Intl.DisplayNames(['it'], { type: 'region' }).of(c); } catch { return c || ''; } };
  const NET = { instagram: ['Instagram', 'https://www.instagram.com/'], tiktok: ['TikTok', 'https://www.tiktok.com/@'], snapchat: ['Snapchat', 'https://www.snapchat.com/add/'], telegram: ['Telegram', 'https://t.me/'], youtube: ['YouTube', 'https://www.youtube.com/@'], twitch: ['Twitch', 'https://www.twitch.tv/'], discord: ['Discord', ''] };
  // Sotto i 18 anni il server manda solo quali social ci sono, senza il nome.
  function social(s) {
    const [name, url] = NET[s.network] || [s.network, ''];
    if (!s.handle) return `<span>${esc(name)}</span>`;
    const text = `${esc(name)}: @${esc(s.handle)}`;
    return url ? `<a href="${esc(url + encodeURIComponent(s.handle))}" target="_blank" rel="noopener noreferrer">${text}</a>` : `<span>${text}</span>`;
  }
  async function links(paths) {
    const r = paths.length ? await post('/storage/v1/object/sign/profile-photos', { expiresIn: 600, paths }, true) : { ok: false };
    return new Map(r.ok ? r.data.filter((l) => l.signedURL).map((l) => [l.path, URL_ + '/storage/v1' + l.signedURL]) : []);
  }
  function friend(f, i, urls) {
    const first = urls.get(f.photos[0]);
    const [cls, label] = STATUS[f.status] ? [' bad', STATUS[f.status]] : f.valid ? ['', 'Valido'] : f.complete ? [' no', 'Da confermare'] : [' no', 'Profilo a metà'];
    return `<details data-i="${i}"><summary>${first ? `<img class="ph" src="${esc(first)}" alt="" loading="lazy">` : '<span class="ph"></span>'}<span><b>${esc(f.nickname)}, ${Number(f.age)}</b><small>${esc(country(f.country_code))} · dal ${day(f.joined)}</small></span><span class="st${cls}">${label}</span></summary>
      <div class="in"><p class="when">Ultima volta su Aurix: ${ago(f.last_seen)}</p>${f.bio ? `<p>${esc(f.bio)}</p>` : ''}${(f.interests || []).length ? `<p class="when">${f.interests.map(esc).join(' · ')}</p>` : ''}${f.socials.length ? `<div class="so">${f.socials.map(social).join('')}</div>${f.age < 18 ? '<p class="when">Ha meno di 18 anni: si vede solo quali social ha collegato.</p>' : ''}` : '<p class="when">Nessun social collegato.</p>'}<div class="all"></div></div></details>`;
  }
  async function showFriends(b) {
    const box = $('fr' + b.dataset.id);
    if (!box.hidden) { box.hidden = true; box.innerHTML = ''; b.textContent = 'Vedi i profili degli amici'; return; }
    b.disabled = true; say('');
    try {
      const r = await rpc('ambassador_friends', { p_id: Number(b.dataset.id) });
      if (!r.ok) return say('Non riesco a caricare i profili. Riprova.');
      const list = r.data;
      const urls = await links(list.map((f) => f.photos[0]).filter(Boolean));
      box.innerHTML = list.length ? `<p class="when">${list.length === 500 ? 'Gli ultimi 500' : 'In tutto ' + list.length}. Tocca un profilo per aprirlo.</p>` + list.map((f, i) => friend(f, i, urls)).join('') : '<p class="when">Ancora nessuno si è iscritto con questo codice.</p>';
      box.hidden = false; b.textContent = 'Nascondi i profili';
      box.querySelectorAll('details').forEach((d) => d.addEventListener('toggle', async () => {
        const all = d.querySelector('.all');
        if (!d.open || all.innerHTML) return;
        const photos = list[d.dataset.i].photos;
        try { const u = await links(photos); all.innerHTML = photos.map((p) => u.get(p)).filter(Boolean).map((s) => `<img src="${esc(s)}" alt="">`).join(''); } catch { /* senza rete restano i testi */ }
      }));
    } catch { say('Sembra che manchi la rete. Riprova.'); } finally { b.disabled = false; }
  }
  // L'app accetta solo codici di 8 caratteri. Il codice di prima resta valido: può essere già in un video.
  const CODE_ERR = { invalid_code: 'Servono 8 caratteri giusti: solo lettere e numeri.', code_taken: 'Questo codice è già di qualcun altro: provane un altro.', no_account: 'Non ha ancora un account Aurix 18+.' };
  async function changeCode(b) {
    const now = items.find((x) => x.id === Number(b.dataset.id)).code;
    const code = (prompt('Nuovo codice: 8 caratteri, lettere e numeri (es. LENA2027)', now) || '').replace(/\s/g, '').toUpperCase();
    if (!code || code === now) return;
    if (!/^[A-Z0-9]{8}$/.test(code)) return say(CODE_ERR.invalid_code);
    b.disabled = true; say('');
    try {
      const r = await rpc('ambassador_set_code', { p_id: Number(b.dataset.id), p_code: code });
      if (!r.ok) { b.disabled = false; return say(CODE_ERR[r.data && r.data.message] || 'Non è andata. Riprova.'); }
      await load();
      say(`Fatto: il codice è ${code}. Quello di prima vale ancora.`);
    } catch { b.disabled = false; say('Sembra che manchi la rete. Riprova.'); }
  }
  const MAIL_ERR = { too_soon: 'Una email è appena partita o sta per partire: aspetta un minuto.', vip_off: 'Il suo VIP è spento: prima accendilo.' };
  async function resend(b) {
    b.disabled = true; say('');
    try {
      const r = await rpc('ambassador_resend', { p_id: Number(b.dataset.id) });
      if (!r.ok) { b.disabled = false; return say(MAIL_ERR[r.data && r.data.message] || 'Non è andata. Riprova.'); }
      await load();
      say('Fatto: l’email sta partendo.');
    } catch { b.disabled = false; say('Sembra che manchi la rete. Riprova.'); }
  }
  // Un mese di un Ambassador: video trovato o no, e visualizzazioni (le vede anche lui nell'app).
  async function setMonth(b, name, body, done) {
    b.disabled = true; say('');
    try {
      const r = await rpc(name, { p_id: Number(b.dataset.id), p_before: !!b.dataset.before, ...body });
      if (!r.ok) { b.disabled = false; return say('Non è andata. Riprova.'); }
      await load();
      say(done);
    } catch { b.disabled = false; say('Sembra che manchi la rete. Riprova.'); }
  }
  function setPost(b) {
    const found = b.dataset.state !== 'done';
    if (!confirm(found ? 'Segni che il video di questa settimana c’è?' : 'Il video di questa settimana non c’è? Nell’app vedrà che non lo troviamo.')) return;
    setMonth(b, 'ambassador_set_post', { p_week: Number(b.dataset.week), p_found: found }, found ? 'Fatto: video segnato.' : 'Fatto: nell’app vede che manca.');
  }
  function setViews(b) {
    const text = prompt('Visualizzazioni totali dei video di questo mese (solo il numero)', b.dataset.views);
    if (text === null) return;
    const n = Number(text.replace(/[\s.,]/g, ''));
    if (!text.trim() || !Number.isInteger(n) || n < 0 || n > 1e9) return say('Scrivi solo il numero, per esempio 3200.');
    setMonth(b, 'ambassador_set_views', { p_views: n }, 'Fatto: visualizzazioni aggiornate.');
  }
  // Conferma del bonus (parte l'email con il link) e quello che succede dopo.
  const BONUS_ERR = { not_reached: 'Adesso il mese non ha più i numeri per il bonus. Ricarica la pagina.', in_italy: 'Il profilo dice Italia: il bonus in denaro non si può dare.', already: 'Questo mese è già stato confermato.' };
  const SET = { paid: ['Hai già mandato i soldi? I dati del conto si cancellano e parte l’email “sono in arrivo”.', 'Fatto: segnato come pagato. L’email parte da sola.'], reopen: ['Gli ridai 14 giorni? I dati mandati si cancellano e parte una nuova email.', 'Fatto: ha altri 14 giorni.'], cancel: ['Annulli questo bonus? Sparisce dall’app e dal sito, senza email.', 'Fatto: bonus annullato.'] };
  async function setBonus(b, name, body, done) {
    b.disabled = true; say('');
    try {
      const r = await rpc(name, body);
      if (!r.ok) { b.disabled = false; return say(BONUS_ERR[r.data && r.data.message] || 'Non è andata. Ricarica la pagina e riprova.'); }
      await load();
      say(done);
    } catch { b.disabled = false; say('Sembra che manchi la rete. Riprova.'); }
  }
  $('list').addEventListener('click', async (ev) => {
    const own = ev.target.closest('button');
    if (own && own.dataset.copy) { try { await navigator.clipboard.writeText(own.dataset.copy); own.textContent = 'Copiato'; } catch { say('Non riesco a copiare: tieni premuto sul testo.'); } return; }
    if (own && own.dataset.set && !own.disabled) { const [ask, done] = SET[own.dataset.set]; if (confirm(ask)) setBonus(own, 'ambassador_bonus_set', { p_bonus: Number(own.dataset.bonus), p_action: own.dataset.set }, done); return; }
    if (own && own.dataset.act === 'bonus' && !own.disabled) { if (confirm('Confermi il bonus? Parte subito l’email e nell’app appare “Ritira”. Ha 14 giorni per chiederlo.')) setBonus(own, 'ambassador_bonus_confirm', { p_id: Number(own.dataset.id) }, 'Fatto: bonus confermato, l’email sta partendo.'); return; }
    const b = ev.target.closest('button[data-act]');
    if (!b || b.disabled) return;
    if (b.dataset.act === 'code') return changeCode(b);
    if (b.dataset.act === 'friends') return showFriends(b);
    if (b.dataset.act === 'post') return setPost(b);
    if (b.dataset.act === 'views') return setViews(b);
    if (ASK[b.dataset.act] && !confirm(ASK[b.dataset.act])) return;
    if (b.dataset.act === 'resend') return resend(b);
    b.disabled = true; say('');
    try {
      const r = await rpc('ambassador_decide', { p_id: Number(b.dataset.id), p_action: b.dataset.act });
      if (!r.ok) { b.disabled = false; return say(ERR[r.data && r.data.message] || 'Non è andata. Riprova.'); }
      await load();
      if (r.data.vip === 'on') say('Fatto: VIP acceso. L’email di benvenuto parte da sola.');
      if (r.data.vip === 'no_account') say('Accettata. Parte l’email con l’invito a iscriversi; quando ha il profilo, VIP e benvenuto partono da soli.');
      if (r.data.vip === 'already') say('Il suo VIP dura ancora più di 5 giorni: rinnovalo più avanti.');
    } catch { b.disabled = false; say('Sembra che manchi la rete. Riprova.'); }
  });
  $('tabs').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) { tab = b.dataset.tab; say(''); draw(); } });
  $('out').addEventListener('click', () => { if (token) post('/auth/v1/logout?scope=local', {}, true).catch(() => {}); forget(); items = []; bonus = { ready: [], bonuses: [] }; $('list').innerHTML = ''; showLogin(''); });
  $('login').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const button = ev.target.querySelector('button');
    button.disabled = true; say('');
    try {
      const r = await post('/auth/v1/token?grant_type=password', { email: $('em').value.trim(), password: $('pw').value });
      $('pw').value = '';
      if (!r.ok) return say(r.status === 429 ? 'Troppi tentativi: aspetta qualche minuto.' : 'Email o password non giuste.');
      keep(r.data);
      await load();
    } catch { say('Sembra che manchi la rete. Riprova.'); } finally { button.disabled = false; }
  });

  (async () => {
    try { if (await refresh()) await load(); else showLogin(''); } catch { showLogin('Sembra che manchi la rete.'); }
  })();
})();
