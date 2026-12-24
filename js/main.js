/* La Fournée de Soual : bande au prénom, heures du four, horaires. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('js');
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
  // La première fournée sort à l'ouverture : 6 h 30, ou 7 h le dimanche
  const premiere = (d) => { const l = $('.grille li'), s = services(d)[0]; if (s) { l.dataset.m = s[0]; $('time', l).textContent = lire(s[0]); $('time', l).dateTime = `0${Math.floor(s[0] / 60)}:${String(s[0] % 60).padStart(2, '0')}`; } };
  // Une fournée existe si la boutique est ouverte à ce moment-là
  const fournees = (d) => { premiere(d); return fourneesDe(d); };
  const fourneesDe = (d) => $$('.grille li').filter((l) => (jourDe(d) || !('semaine' in l.dataset)) && services(d).some(([a, b]) => Math.max(+l.dataset.m, a) < b && +l.dataset.m >= a - 30));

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
    // Réserver : on appelle un jour ouvert, avant 19 h ou la fermeture, pour le jour ouvert suivant
    const limite = (d) => { const s = services(d); return s.length ? Math.min(1140, s[s.length - 1][1]) : 0; };
    const suivant = (d) => { do d = plus(d, 1); while (!services(d).length); return d; };
    const appel = min < limite(date) ? date : suivant(date), venue = suivant(appel);
    const nommer = (d) => d === date ? 'aujourd’hui' : d === plus(date, 1) ? 'demain' : JOURS[jourDe(d)];
    $('#delai').textContent = `Pour ${nommer(venue)} matin, appelez ${nommer(appel)} avant ${lire(limite(appel))}.`;
    $('#dire-jour').textContent = nommer(venue);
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
    $('#moment').textContent = `${n}, ${p}\u00a0€, à réserver deux jours avant`;
    $('h4', l).textContent = n; $('p', l).textContent = d; $('.alg', l).textContent = `Allergènes\u00a0: ${a}`; $('b', l).textContent = `${p}\u00a0€`;
  }

  // --- Sur téléphone, le midi et les gâteaux sont repliés, un raccourci les déplie --------------
  const rayons = $$('.rayon'), grand = matchMedia('(min-width:640px)');
  const plier = () => rayons.forEach((r, i) => { r.open = grand.matches || i < 2; $('summary', r).tabIndex = grand.matches ? -1 : 0; });
  plier(); grand.addEventListener('change', plier);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'), h = a && $(a.getAttribute('href')), r = h && h.closest('.rayon');
    if (r) r.open = true;
  });

  // --- La bande : le prénom s'écrit sur la miche, au téléphone et dans la nuit de la miche ------
  const prenom = $('#prenom0'), texte = $('#sur-bande'), trace = $('textPath', texte);
  function bande() {
    const n = prenom.value.trim();
    trace.textContent = n || 'Votre prénom';
    // Une majuscule accentuée monte plus haut : on lui laisse la place
    const taille = /[ÀÂÄÇÉÈÊËÎÏÔÖÛÜ]/.test(n) ? 132 : 158;
    texte.style.fontSize = `${taille}px`;
    const l = texte.getComputedTextLength(); if (l > 960) texte.style.fontSize = `${Math.floor(taille * 960 / l)}px`;
    $('#dire-nom').textContent = n || 'Marion';
    $('#n-qui').textContent = n ? `${n}, elle vous attend derrière le comptoir.` : 'Elle vous attend derrière le comptoir.';
  }
  prenom.addEventListener('input', bande);
  prenom.addEventListener('keydown', (e) => { if (e.key === 'Enter') prenom.blur(); });
  bande(); etat(); setInterval(etat, 60000);
  if (document.fonts) document.fonts.ready.then(bande);
  $('#alg').addEventListener('change', (e) => $('#prix').classList.toggle('avec-alg', e.target.checked));

  // --- Menu et barre du téléphone ----------------------------------------------------------------
  const menu = $('#menu');
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
  if ('IntersectionObserver' in window) {
    const barre = $('#barre'), vus = new Set(), noter = (l, seuil) => { l.forEach((x) => vus[x.isIntersecting && x.intersectionRatio >= seuil ? 'add' : 'delete'](x.target)); barre.classList.toggle('cachee', vus.size > 0); };
    new IntersectionObserver((l) => noter(l, .99), { threshold: 1 }).observe($('#appel'));
    new IntersectionObserver((l) => noter(l, 0), { rootMargin: '-90px 0px 0px' }).observe($('#reserver'));
  }
})();
