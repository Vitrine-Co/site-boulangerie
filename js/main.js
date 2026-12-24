/* La Fournée de Soual : bande au prénom, heures du four, commande. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('js');
  const TEL = '05 36 49 22 71'.replace(/ /g, '\u00a0');
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

  // --- Heure de Soual et horaires (en minutes), jours de fête compris --------------------
  const SEMAINE = [[390, 780], [960, 1170]], S = [[[420, 780]], SEMAINE, SEMAINE, [], SEMAINE, SEMAINE, SEMAINE];
  const ici = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
  };
  const utc = (d) => new Date(`${d}T12:00:00Z`);
  const plus = (d, n) => { const x = utc(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const jourDe = (d) => utc(d).getUTCDay();
  const services = (d) => {
    const mj = d.slice(5);
    if (mj === '12-25' || mj === '01-01') return [];
    if ((mj === '12-24' || mj === '12-31') && jourDe(d) !== 3) return [[jourDe(d) ? 390 : 420, 1020]];
    return S[jourDe(d)];
  };
  const lire = (m) => Math.floor(m / 60) + '\u00a0h' + (m % 60 ? '\u00a0' + String(m % 60).padStart(2, '0') : '');
  const enClair = (d) => utc(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const court = (d) => utc(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(/^(...)\S*/, '$1.').replace(/^./, (c) => c.toUpperCase());
  const euro = (n) => n.toFixed(2).replace('.', ',') + '\u00a0€';
  // Une fournée existe si la boutique est ouverte à ce moment-là
  const fournees = (d) => $$('.grille li').filter((l) => (jourDe(d) || !('semaine' in l.dataset)) && services(d).some(([a, b]) => Math.max(+l.dataset.m, a) < b && +l.dataset.m >= a - 30));

  const habituel = Object.fromEntries($$('.horaires div').map((l) => [l.dataset.jour, $('dd', l).innerHTML]));
  function etat() {
    const { date, min } = ici(), auj = services(date), cours = auj.find(([a, b]) => min >= a && min < b);
    let texte;
    if (cours) texte = `Ouvert jusqu’à ${lire(cours[1])}`;
    else {
      let d = date, s = auj.find(([a]) => a > min), n = 0;
      while (!s) { d = plus(d, 1); n += 1; [s] = services(d); }
      texte = `Fermé, ouvre ${n === 0 ? '' : n === 1 ? 'demain ' : JOURS[jourDe(d)] + ' '}à ${lire(s[0])}`;
    }
    $('#etat').textContent = texte; $('#etat').className = cours ? 'ouvert' : 'ferme';
    $('#etat-long').textContent = texte; $('#etat-long').classList.toggle('est-ouvert', !!cours);
    $('#auj').textContent = auj.length ? `Aujourd’hui, ${auj.map(([a, b]) => `${lire(a)} à ${lire(b)}`).join(' et ')}` : 'Fermé aujourd’hui';
    $$('.horaires div').forEach((l) => l.classList.toggle('auj', +l.dataset.jour === jourDe(date)));
    for (let i = 0; i < 7; i += 1) {
      const d = plus(date, i), s = services(d), mj = d.slice(5);
      if (JSON.stringify(s) === JSON.stringify(S[jourDe(d)])) continue;
      $(`.horaires [data-jour="${jourDe(d)}"] dd`).innerHTML = `<s>${habituel[jourDe(d)]}</s><strong>${s.length ? `${lire(s[0][0])} à ${lire(s[0][1])} ce ${+d.slice(8)} décembre` : `Fermé ce ${mj === '01-01' ? '1er janvier' : '25 décembre'}`}</strong>`;
    }
    // Les heures du four, pour aujourd'hui ou le prochain jour ouvert
    let d = date, l = fournees(d), suite = l.find((x) => +x.dataset.m > min);
    if (!suite) { do { d = plus(d, 1); l = fournees(d); } while (!l.length); [suite] = l; }
    $$('.grille li').forEach((x) => {
      x.hidden = !l.includes(x); x.classList.toggle('suivante', x === suite);
      x.classList.toggle('passee', d === date && +x.dataset.m <= min);
    });
    const quand = d === date ? 'aujourd’hui' : d === plus(date, 1) ? 'demain' : JOURS[jourDe(d)];
    $('#prochaine').textContent = `Prochaine fournée ${quand} à ${lire(+suite.dataset.m)}.`;
  }

  // --- Le gâteau du moment ----------------------------------------------------------------
  const SAISON = { 11: ['Bûche aux marrons', 'Crème de marron, chocolat noir. Jusqu’au 31 décembre.', 26, 'gluten, lait, œuf, soja'], 0: ['Couronne des rois', 'Brioche, fruits confits et une fève. Tout janvier.', 16, 'gluten, lait, œuf'] };
  // À trois jours de la fin du mois, on passe déjà au gâteau suivant : il se commande deux jours avant
  const cle = plus(ici().date, 3).slice(5, 7), mois = SAISON[+cle - 1];
  if (mois) {
    const l = $('[data-id=saison]'), [n, d, p, a] = mois;
    $('#moment').textContent = `${n}, ${p}\u00a0€`;
    l.dataset.nom = n; l.dataset.prix = p; $('h4', l).textContent = n; $('p', l).textContent = d; $('.alg', l).textContent = `Allergènes\u00a0: ${a}`; $('b', l).textContent = `${p}\u00a0€`;
    $('.plus', l).setAttribute('aria-label', `Ajouter\u00a0: ${n}`); $('.moins', l).setAttribute('aria-label', `Retirer\u00a0: ${n}`);
  }

  // --- Sur téléphone, le midi et les gâteaux sont repliés, un raccourci les déplie --------------
  const rayons = $$('.rayon'), grand = matchMedia('(min-width:640px)');
  const plier = () => rayons.forEach((r, i) => { r.open = grand.matches || i < 2; $('summary', r).tabIndex = grand.matches ? -1 : 0; });
  plier(); grand.addEventListener('change', plier);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'), h = a && $(a.getAttribute('href')), r = h && h.closest('.rayon');
    if (r) r.open = true;
  });

  // --- Panier ------------------------------------------------------------------------------
  let suivi = false;
  const panier = new Map(), articles = $$('.articles li[data-id]');
  const jour = $('#jour'), heure = $('#heure'), nom = $('#nom'), nom0 = $('#prenom0'), form = $('#form');
  const total = () => articles.reduce((t, l) => t + (panier.get(l) || 0) * l.dataset.prix, 0);
  function changer(l, n) { const q = Math.min(30, Math.max(0, (panier.get(l) || 0) + n)); if (q) panier.set(l, q); else panier.delete(l); dessiner(); }
  articles.forEach((l) => {
    $('.plus', l).addEventListener('click', () => changer(l, 1));
    $('.moins', l).addEventListener('click', () => { changer(l, -1); if (!panier.has(l)) $('.plus', l).focus(); });
  });
  function dessiner() {
    articles.forEach((l) => {
      const q = panier.get(l) || 0;
      l.classList.toggle('pris', q > 0); $('.moins', l).hidden = !q; $('output', l).hidden = !q; $('output', l).textContent = q; $('.plus', l).textContent = q ? '+' : 'Ajouter'; $('.plus', l).classList.toggle('vide', !q);
    });
    if (panier.size) $('#vide').textContent = '';
    const boite = $('#panier'); boite.textContent = '';
    const lignes = articles.filter((l) => panier.has(l));
    if (!lignes.length) {
      const p = document.createElement('p'); p.textContent = 'Rien pour l’instant. Commencez par la miche, ou choisissez dans les prix.';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'bouton'; b.style.cssText = 'background:#112b55;color:#fff;margin-top:14px'; b.textContent = 'Ajouter une miche, 6,20\u00a0€'; b.addEventListener('click', () => changer(articles[0], 1));
      boite.append(p, b);
    } else {
      const ul = document.createElement('ul');
      lignes.forEach((l) => {
        const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'), x = document.createElement('button'), y = document.createElement('button');
        a.textContent = `${panier.get(l)} × ${l.dataset.nom}`; b.textContent = euro(panier.get(l) * l.dataset.prix);
        x.type = 'button'; x.textContent = '−'; x.setAttribute('aria-label', `Retirer un\u00a0: ${l.dataset.nom}`); x.addEventListener('click', () => { changer(l, -1); ($('#panier button') || jour).focus({ preventScroll: true }); });
        y.type = 'button'; y.textContent = '+'; y.setAttribute('aria-label', `Ajouter un\u00a0: ${l.dataset.nom}`); y.addEventListener('click', () => { changer(l, 1); const i = articles.filter((z) => panier.has(z)).indexOf(l); $$('#panier li')[i].lastChild.focus({ preventScroll: true }); });
        li.append(a, b, x, y); ul.append(li);
      });
      const t = document.createElement('p'); t.className = 'total'; t.innerHTML = '<span>Total</span><span></span>'; t.lastChild.textContent = euro(total());
      boite.append(ul, t);
    }
    $('#resume').value = lignes.map((l) => `${panier.get(l)} × ${l.dataset.nom}`).join(', ');
    $('#b-com').textContent = lignes.length ? `Commander, ${euro(total())}` : 'Commander';
    remplirJours();
  }

  // --- Jours et heures possibles : commande la veille avant 19 h, gâteaux deux jours avant -----
  function remplirJours() {
    const { date, min } = ici(), delai = Math.max(1, ...[...panier.keys()].map((l) => +l.dataset.delai)) + (min >= 1140 ? 1 : 0), garde = jour.value;
    jour.textContent = '';
    for (let i = delai; i < delai + 24; i += 1) { const d = plus(date, i); if (services(d).length && (!mois || !panier.has($('[data-id=saison]')) || d.slice(5, 7) === cle)) jour.add(new Option(court(d), d)); }
    if ([...jour.options].some((o) => o.value === garde)) jour.value = garde;
    remplirHeures();
  }
  function remplirHeures() {
    const garde = heure.value; heure.textContent = '';
    // On ne propose que des heures où tout ce qui est commandé est sorti du four
    const pret = Math.max(0, ...[...panier.keys()].map((l) => +l.dataset.pret));
    services(jour.value).forEach(([a, b]) => { for (let m = a; m <= b - 30; m += 30) if (m >= pret) heure.add(new Option(lire(m), m)); });
    const possible = (v) => [...heure.options].some((o) => o.value === v);
    heure.value = possible(garde) ? garde : possible('540') ? '540' : heure.options[0].value;
    dire();
  }
  function dire() {
    const veille = [...panier.keys()].some((l) => +l.dataset.delai === 2) ? ' Un gâteau se commande deux jours avant.' : '';
    const tard = [...panier.keys()].sort((x, y) => y.dataset.pret - x.dataset.pret)[0];
    const attente = tard ? `${tard.dataset.nom}\u00a0: disponible dès ${lire(+tard.dataset.pret)}.` : '';
    $('#chaud').textContent = panier.size ? attente + veille : 'Choisissez d’abord un pain, les heures possibles s’ajustent.';
    bande(); garder();
  }
  jour.addEventListener('change', remplirHeures); heure.addEventListener('change', dire);

  // --- La bande ------------------------------------------------------------------------------
  const texte = $('#sur-bande'), trace = $('textPath', texte);
  function bande() {
    const n = nom.value.trim();
    trace.textContent = n || 'Votre prénom';
    texte.style.fontSize = '';
    const l = texte.getComputedTextLength(); if (l > 960) texte.style.fontSize = `${Math.floor(158 * 960 / l)}px`;
    $('#quand-bande').textContent = n && jour.value ? `${court(jour.value).toLowerCase()}, ${lire(+heure.value)}` : 'La Fournée de Soual';
    $('#t-quand').textContent = jour.value && panier.size ? `${enClair(jour.value)}, ${lire(+heure.value)}`.replace(/^./, (c) => c.toUpperCase()) : '';
    const miche = panier.has(articles[0]);
    $('#n-heure').textContent = miche ? lire(+heure.value) : '9\u00a0h';
    $('#n-qui').textContent = n && miche ? `${n}, elle vous attend derrière le comptoir.` : 'Elle vous attend derrière le comptoir.';
    $('#t-com').textContent = n ? `Pour ${n}` : 'Votre commande';
  }
  nom0.addEventListener('input', () => { nom.value = nom0.value; bande(); garder(); });
  nom.addEventListener('input', () => { nom0.value = nom.value; bande(); garder(); });
  $('#signer').addEventListener('submit', (e) => {
    e.preventDefault(); if (!panier.size) changer(articles[0], 1);
    $('#commande').scrollIntoView(); jour.focus({ preventScroll: true });
  });
  // La commande en cours survit à un rechargement, dans cet onglet seulement
  function garder() {
    if (!suivi) return;
    try { sessionStorage.setItem('fournee', JSON.stringify({ p: [...panier].map(([l, q]) => [l.dataset.id, q]), j: jour.value, h: heure.value, n: nom.value })); } catch (_) { /* stockage refusé : tant pis */ }
  }
  function reprendre() {
    try {
      const s = JSON.parse(sessionStorage.getItem('fournee')); if (!s) return;
      s.p.forEach(([id, q]) => { const l = articles.find((x) => x.dataset.id === id); if (l && q > 0) panier.set(l, Math.min(30, q)); });
      nom.value = nom0.value = s.n || ''; dessiner();
      if ([...jour.options].some((o) => o.value === s.j)) { jour.value = s.j; remplirHeures(); }
      if ([...heure.options].some((o) => o.value === s.h)) { heure.value = s.h; dire(); }
    } catch (_) { /* rien à reprendre */ }
  }
  dessiner(); reprendre(); suivi = true; etat(); setInterval(etat, 60000);
  if (document.fonts) document.fonts.ready.then(bande);
  $('#alg').addEventListener('change', (e) => $('#prix').classList.toggle('avec-alg', e.target.checked));

  // --- Envoi -----------------------------------------------------------------------------------
  const REGLES = {
    nom: (v) => v.trim() ? '' : 'Indiquez un prénom, il sera sur la bande.',
    telephone: (v) => /^(\+33|0033|0)[1-9]\d{8}$/.test(v.replace(/\(0\)|[\s.\-]/g, '')) ? '' : 'Indiquez un numéro à 10 chiffres, par exemple 06 12 34 56 78.'
  };
  const champs = [nom, $('#telephone')], retour = $('#retour');
  function controler(c) {
    const m = REGLES[c.id](c.value), e = $('#e-' + c.id); e.textContent = m;
    if (m) { c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', e.id); } else { c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); }
    return !m;
  }
  champs.forEach((c) => c.addEventListener('input', () => { if (c.hasAttribute('aria-invalid')) controler(c); }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); retour.textContent = '';
    const annoncer = (m) => { retour.textContent = m; retour.scrollIntoView({ block: 'center' }); };
    // Une fois partie, la commande laisse place à sa confirmation
    const confirmer = (m) => { form.classList.add('partie'); $('#c-titre').textContent = `${nom.value.trim()}, c’est noté`; $('#c-texte').textContent = m; $('#confirme').hidden = false; $('#confirme').focus({ preventScroll: true }); form.scrollIntoView({ block: 'start' }); };
    if (!panier.size) { $('#vide').textContent = 'Votre commande est vide. Ajoutez au moins un article.'; $('#panier button').focus({ preventScroll: true }); $('.ticket').scrollIntoView({ block: 'center' }); return; }
    const faux = champs.filter((c) => !controler(c)); if (faux.length) { faux[0].focus(); return; }
    const recap = `Rendez-vous ${enClair(jour.value)} à ${lire(+heure.value)}, avenue de Castres. Vous paierez ${euro(total())} au comptoir.`;
    if (form.action.includes('VOTRE_ID')) { confirmer(`${recap} Démonstration\u00a0: rien n’a été envoyé. Sur le vrai site, votre commande arriverait directement au fournil.`); return; }
    const b = $('#envoyer'); b.disabled = true;
    try {
      const d = new FormData(form); d.set('jour', enClair(jour.value)); d.set('heure', lire(+heure.value)); d.set('total', euro(total()));
      const r = await fetch(form.action, { method: 'POST', body: d, headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(r.status);
      confirmer(`${recap} Un empêchement\u00a0? Appelez le ${TEL}.`);
    } catch (_) { annoncer(`L’envoi n’a pas marché. Appelez-nous au ${TEL}.`); } finally { b.disabled = false; }
  });

  $('#modifier').addEventListener('click', () => { form.classList.remove('partie'); $('#confirme').hidden = true; jour.focus(); });

  // --- Menu et barre du téléphone ----------------------------------------------------------------
  const menu = $('#menu');
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
  if ('IntersectionObserver' in window) {
    const barre = $('#barre'), vus = new Set(), noter = (l, seuil) => { l.forEach((x) => vus[x.isIntersecting && x.intersectionRatio >= seuil ? 'add' : 'delete'](x.target)); barre.classList.toggle('cachee', vus.size > 0); };
    new IntersectionObserver((l) => noter(l, .99), { threshold: 1 }).observe($('#signer button'));
    new IntersectionObserver((l) => noter(l, 0)).observe(form);
  }
})();
