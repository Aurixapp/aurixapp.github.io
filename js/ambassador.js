// Modulo della pagina Ambassador: manda l'adesione alla Edge Function "ambassador-apply" di Supabase.
// Va caricato dopo js/site.js (usa t e askServer).
(function () {
  const ENDPOINT = 'https://gdklnpmhmcuwzluiefiy.supabase.co/functions/v1/ambassador-apply';
  const TERMS_VERSION = 5; // versione dell'accordo in js/ambassador-texts.js: si salva insieme all'adesione

  // Accetta "nome", "@nome" e il link del profilo. Restituisce il nome, o '' se non va bene.
  const handle = (text) => {
    const clean = text.trim().replace(/^(https?:\/\/)?(www\.|m\.)?tiktok\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0];
    return /^[\w.]{2,24}$/.test(clean) ? clean.toLowerCase() : '';
  };

  const form = document.getElementById('amb-form');
  const msg = form.querySelector('.form-msg');
  const button = form.querySelector('button[type=submit]');
  // Il messaggio tiene la sua chiave: se si cambia lingua, applyTexts traduce anche lui.
  const show = (cls, key) => { msg.className = 'form-msg ' + cls; msg.dataset.i18n = key; msg.innerHTML = t(key); };
  button.disabled = false; // nell'HTML è spento: senza JavaScript il modulo non potrebbe partire

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (button.disabled) return;
    const f = form.elements;
    const name = f.namedItem('name').value.trim();
    const tiktok = handle(f.namedItem('tiktok').value);
    const email = f.namedItem('email').value.trim();
    const ok = name.length > 1 && tiktok && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && f.namedItem('adult').checked && f.namedItem('terms').checked;
    if (!ok) return show('err', 'amb.missing');

    button.disabled = true;
    show('', 'del.sending');
    try {
      const res = await askServer(ENDPOINT, {}, {
        name, tiktok, email, adult: true, terms: TERMS_VERSION, repost: f.namedItem('repost').checked,
        language: document.documentElement.lang, website: f.namedItem('website').value,
      });
      if (res.ok && res.data.status === 'saved') {
        show('ok', 'amb.sent');
        [...form.children].forEach((el) => { if (el !== msg) el.remove(); }); // resta solo la conferma
        msg.scrollIntoView({ block: 'center' });
        return;
      }
      show('err', { too_many: 'del.tooMany', invalid: 'amb.missing' }[res.data.status] || 'del.error');
    } catch {
      show('err', 'del.error'); // rete caduta o nessuna risposta in tempo
    }
    button.disabled = false;
  });
})();
