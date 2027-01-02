// Pagina aperta dal link "Confirm email" dell'email di registrazione (email-confirmed.html).
// Il link porta QUI (aurixapp.it, non supabase.co: i filtri antispam preferiscono link dello stesso dominio del
// mittente) con ?token_hash=…&type=email. La pagina chiede a Supabase di confermare, con la chiave Publishable
// (pubblica, la stessa dell'app), e dice com'è andata davvero. Non salva nessun dato.
// Va caricato dopo js/texts.js e js/site.js (usa applyTexts e askServer).
(function () {
  const SUPABASE_URL = 'https://gdklnpmhmcuwzluiefiy.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_-g7edxATepXDiR61QODiOg_lGa4nY1y';
  const TITLES = { checking: 'ok.pageTitle', success: 'ok.title', error: 'ok.errorTitle', wait: 'ok.waitTitle', open: 'ok.openTitle' };

  function show(state) {
    document.querySelectorAll('[data-state]').forEach((el) => { el.hidden = el.dataset.state !== state; });
    document.body.dataset.title = TITLES[state];
    applyTexts();
  }
  // Risposta definitiva: il codice non serve più e non resta nella barra degli indirizzi.
  function finish(state) {
    history.replaceState(null, '', location.pathname);
    show(state);
  }

  const query = new URLSearchParams(location.search);
  const hash = new URLSearchParams(location.hash.slice(1)); // vecchi link, passati da supabase.co: il risultato arriva qui
  const token = query.get('token_hash');

  async function check() {
    show('checking');
    try {
      const res = await askServer(SUPABASE_URL + '/auth/v1/verify', { apikey: PUBLISHABLE_KEY }, { type: query.get('type') || 'email', token_hash: token });
      if (res.ok) finish('success');
      else if ([400, 403, 404, 410, 422].includes(res.status)) finish('error'); // scaduto, già usato o rovinato
      else show('wait'); // server occupato o in manutenzione: il link vale ancora, si può riprovare
    } catch {
      show('wait'); // rete caduta o nessuna risposta in tempo
    }
  }

  document.getElementById('ok-retry').addEventListener('click', check);
  if (token) check();
  else if (query.has('error') || hash.has('error') || hash.has('error_code')) finish('error');
  else if (query.has('code') || hash.has('access_token')) finish('success');
  else show('open'); // aperta senza link (o ricaricata dopo la conferma)
})();
