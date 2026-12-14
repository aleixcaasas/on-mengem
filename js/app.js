(() => {
  'use strict';

  // ── Constants ──────────────────────────────────────────────────────────────

  const CUINES_BASE = [
    ['Japonès', '🍣', '#E11D48'],
    ['Xinès', '🥟', '#EA580C'],
    ['Asiàtic', '🍜', '#D97706'],
    ['Bufet', '🍱', '#CA8A04'],
    ['Degustació', '🍽️', '#7C3AED'],
    ['Hamburguesa', '🍔', '#C2410C'],
    ['Pizza', '🍕', '#F59E0B'],
    ['Pasta', '🍝', '#EAB308'],
    ['Cuina catalana', '🥘', '#2563EB'],
    ['Brasa', '🔥', '#DC2626'],
    ['Platillos', '🫒', '#65A30D'],
    ['Vermut', '🍷', '#DB2777'],
    ['Esmorzar de forquilla', '🍳', '#A16207'],
    ['Del món', '🌍', '#0D9488'],
  ];
  const TONS = ['#E11D48', '#EA580C', '#D97706', '#7C3AED', '#2563EB', '#DC2626', '#65A30D', '#DB2777', '#0D9488', '#0891B2'];
  const EMOJI_PER_DEFECTE = '🍴';
  const EMOJIS_SUGGERITS = ['🍣', '🍜', '🍕', '🍔', '🌮', '🥗', '🍝', '🥘', '🍤', '🦞', '🥩', '🍗', '🥟', '🍛', '🥙', '🧆', '🍲', '🍰', '☕', '🍺', '🍷'];
  const PREUS = ['€', '€€', '€€€', '€€€€'];
  const ORDRE_ESTAT = { pendent: 0, suggeriment: 1, provat: 2 };
  const CLAU = {
    restaurants: 'onmengem.restaurants.v1',
    cuines: 'onmengem.cuines.v1',
    copia: 'onmengem.copia-nuvol.v1',
    filtres: 'onmengem.filtres.v1',
  };
  const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';

  const ICONA_X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ICONA_MES = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

  // ── Utilitats ──────────────────────────────────────────────────────────────

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pla = (s) => String(s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const mateix = (a, b) => pla(a) === pla(b);
  const ara = () => Date.now();
  const nouId = () => {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  };
  const hash = (s) => [...pla(s)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);
  const llegeix = (clau, perDefecte) => {
    const text = localStorage.getItem(clau);
    return text ? JSON.parse(text) : perDefecte;
  };
  const primerGrafema = (text) => {
    const t = text.trim();
    if (!t) return '';
    if (window.Intl && Intl.Segmenter) {
      const [primer] = new Intl.Segmenter('ca', { granularity: 'grapheme' }).segment(t);
      return primer.segment;
    }
    return [...t][0];
  };
  const plural = (n, u, p) => `${n} ${n === 1 ? u : p}`;

  // ── Estat ──────────────────────────────────────────────────────────────────

  const app = {
    restaurants: [],
    cuinesPropies: [],
    filtres: { cuines: [], zones: [], revisar: false, ordre: 'recents' },
    cerca: '',
    afegir: { obert: false, cuines: [], zona: '' },
    fitxa: { id: null, mostraCuines: false },
    ultimaSorpresa: null,
  };
  let magatzem;

  // ── Magatzems: local (localStorage) o núvol (Supabase) ─────────────────────

  function magatzemLocal() {
    return {
      mode: 'local',
      async carrega() {
        return {
          restaurants: llegeix(CLAU.restaurants, structuredClone(window.DADES_INICIALS)),
          cuines: llegeix(CLAU.cuines, []),
        };
      },
      async desa() { localStorage.setItem(CLAU.restaurants, JSON.stringify(app.restaurants)); },
      async esborra() { localStorage.setItem(CLAU.restaurants, JSON.stringify(app.restaurants)); },
      async desaCuina() { localStorage.setItem(CLAU.cuines, JSON.stringify(app.cuinesPropies)); },
      subscriu() {
        window.addEventListener('storage', (e) => {
          if (e.key === CLAU.restaurants || e.key === CLAU.cuines) recarrega();
        });
      },
    };
  }

  function carregaScript(src) {
    return new Promise((resol, rebutja) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resol;
      s.onerror = () => rebutja(new Error(`No s'ha pogut carregar ${src}`));
      document.head.append(s);
    });
  }

  async function magatzemNuvol(url, clau) {
    await carregaScript(SUPABASE_JS);
    const sb = window.supabase.createClient(url, clau);
    const comprova = ({ data, error }) => { if (error) throw error; return data; };
    return {
      mode: 'núvol',
      async carrega() {
        const [restaurants, cuines] = await Promise.all([
          sb.from('restaurants').select('*').then(comprova),
          sb.from('cuines').select('*').then(comprova),
        ]);
        return { restaurants, cuines };
      },
      async desa(r) { comprova(await sb.from('restaurants').upsert(r)); },
      async esborra(id) { comprova(await sb.from('restaurants').delete().eq('id', id)); },
      async desaCuina(c) { comprova(await sb.from('cuines').upsert(c)); },
      subscriu() {
        sb.channel('canvis')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'restaurants' }, (p) => aplicaCanviRemot('restaurants', p))
          .on('postgres_changes', { event: '*', schema: 'public', table: 'cuines' }, (p) => aplicaCanviRemot('cuines', p))
          .subscribe();
      },
    };
  }

  function aplicaCanviRemot(taula, p) {
    if (taula === 'restaurants') {
      if (p.eventType === 'DELETE') {
        app.restaurants = app.restaurants.filter((r) => r.id !== p.old.id);
      } else {
        const i = app.restaurants.findIndex((r) => r.id === p.new.id);
        if (i < 0) app.restaurants.push(p.new);
        else if (p.new.editat >= app.restaurants[i].editat) app.restaurants[i] = p.new;
      }
    } else if (p.eventType !== 'DELETE') {
      const i = app.cuinesPropies.findIndex((c) => c.nom === p.new.nom);
      if (i < 0) app.cuinesPropies.push(p.new); else app.cuinesPropies[i] = p.new;
    }
    desaCopia();
    pinta();
  }

  function desaCopia() {
    if (magatzem.mode !== 'núvol') return;
    localStorage.setItem(CLAU.copia, JSON.stringify({ restaurants: app.restaurants, cuines: app.cuinesPropies }));
  }

  let desantsPendents = 0;

  async function persisteix(feina) {
    desantsPendents++;
    try {
      await feina();
    } catch (e) {
      console.error(e);
      avisa("⚠️ No s'ha pogut desar. Revisa la connexió.");
      desantsPendents--;
      recarrega();
      return;
    }
    desantsPendents--;
  }

  async function recarrega() {
    if (desantsPendents > 0 || desatsDiferits.size > 0) return;
    try {
      const dades = await magatzem.carrega();
      app.restaurants = dades.restaurants;
      app.cuinesPropies = dades.cuines;
      desaCopia();
      pinta();
    } catch (e) {
      console.error(e);
      avisa("⚠️ No s'ha pogut carregar la llista. Mostro l'última còpia.");
    }
  }

  // ── Operacions ─────────────────────────────────────────────────────────────

  function busca(id) { return app.restaurants.find((r) => r.id === id); }

  function guarda(r) {
    r.editat = ara();
    const i = app.restaurants.findIndex((x) => x.id === r.id);
    if (i < 0) app.restaurants.push(r); else app.restaurants[i] = r;
    desaCopia();
    pinta();
    persisteix(() => magatzem.desa(r));
  }

  function elimina(id) {
    app.restaurants = app.restaurants.filter((r) => r.id !== id);
    desaCopia();
    pinta();
    persisteix(() => magatzem.esborra(id));
  }

  function canviaEstat(r, nouEstat, missatge) {
    const abans = r.estat;
    guarda({ ...r, estat: nouEstat });
    if (missatge) {
      avisa(missatge, () => {
        const actual = busca(r.id);
        if (actual) guarda({ ...actual, estat: abans });
      });
    }
  }

  function treu(r) {
    const copia = { ...r };
    elimina(r.id);
    avisa(`🗑️ Tret: ${r.nom}`, () => guarda(copia));
  }

  function creaCuina(nom, emoji) {
    const c = { nom, emoji: emoji || EMOJI_PER_DEFECTE, creat: ara() };
    app.cuinesPropies.push(c);
    desaCopia();
    persisteix(() => magatzem.desaCuina(c));
    return c.nom;
  }

  // ── Dades derivades ────────────────────────────────────────────────────────

  function infoCuina(nom) {
    const base = CUINES_BASE.find(([n]) => mateix(n, nom));
    if (base) return { nom: base[0], emoji: base[1], to: base[2] };
    const propia = app.cuinesPropies.find((c) => mateix(c.nom, nom));
    return { nom: propia ? propia.nom : nom, emoji: propia ? propia.emoji : EMOJI_PER_DEFECTE, to: TONS[hash(nom) % TONS.length] };
  }

  function totesCuines() {
    const noms = [...CUINES_BASE.map(([n]) => n), ...app.cuinesPropies.map((c) => c.nom)];
    for (const r of app.restaurants) for (const c of r.cuina) noms.push(c);
    const vistes = new Map();
    for (const n of noms) if (n && !vistes.has(pla(n))) vistes.set(pla(n), n);
    return [...vistes.values()];
  }

  function totesZones() {
    const vistes = new Map();
    for (const r of app.restaurants) if (r.zona && !vistes.has(pla(r.zona))) vistes.set(pla(r.zona), r.zona);
    return [...vistes.values()];
  }

  const teCuina = (r, nom) => r.cuina.some((c) => mateix(c, nom));

  function coincideix(r, { senseCuines = false, senseZones = false, senseRevisar = false } = {}) {
    const f = app.filtres;
    if (!senseRevisar && f.revisar && r.estat !== 'suggeriment') return false;
    if (!senseCuines && f.cuines.length && !f.cuines.some((c) => teCuina(r, c))) return false;
    if (!senseZones && f.zones.length && !f.zones.some((z) => mateix(z, r.zona))) return false;
    const termes = pla(app.cerca).split(/\s+/).filter(Boolean);
    if (termes.length) {
      const text = pla([r.nom, r.zona, r.cuina.join(' '), r.demanar, r.notes].join(' '));
      if (!termes.every((t) => text.includes(t))) return false;
    }
    return true;
  }

  function ordena(a, b) {
    const perNom = a.nom.localeCompare(b.nom, 'ca', { sensitivity: 'base' });
    if (app.filtres.ordre === 'nom') return perNom;
    if (app.filtres.ordre === 'estat') return (ORDRE_ESTAT[a.estat] - ORDRE_ESTAT[b.estat]) || perNom;
    return (b.creat - a.creat) || perNom;
  }

  const filtresActius = () => app.filtres.cuines.length > 0 || app.filtres.zones.length > 0 || app.filtres.revisar || pla(app.cerca) !== '';

  const urlMaps = (r) => (/^https?:\/\//i.test(r.maps.trim())
    ? r.maps.trim()
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([r.nom, r.zona, 'Osona'].filter(Boolean).join(' '))}`);

  // ── Pintar ─────────────────────────────────────────────────────────────────

  function pinta() {
    pintaFiltres();
    pintaLlista();
    if ($('#fitxa').open) pintaFitxa();
    if (app.afegir.obert) pintaAfegir();
  }

  function xip({ text, n, actiu, zero, extra = '', dades }) {
    return `<button type="button" class="xip ${extra} ${zero && !actiu ? 'zero' : ''}" aria-pressed="${actiu}" ${dades}>`
      + `<span>${esc(text)}${actiu ? ' ✕' : ''}${n === undefined || actiu ? '' : ` <span class="n">${n}</span>`}</span></button>`;
  }

  function ordenaXips(noms, actius, totalGlobal) {
    const actiusOrdenats = actius.map((a) => noms.find((n) => mateix(n, a)) ?? a);
    const resta = noms
      .filter((n) => !actius.some((a) => mateix(a, n)) && totalGlobal(n) > 0)
      .sort((a, b) => (totalGlobal(b) - totalGlobal(a)) || a.localeCompare(b, 'ca'));
    return { actius: actiusOrdenats, resta };
  }

  function pintaFila(contenidor, html, tornaAlPrincipi) {
    const x = contenidor.scrollLeft;
    contenidor.innerHTML = html;
    contenidor.scrollLeft = tornaAlPrincipi ? 0 : x;
  }

  function pintaFiltres(tornaAlPrincipi = false) {
    const f = app.filtres;

    const baseCuines = app.restaurants.filter((r) => coincideix(r, { senseCuines: true }));
    const globalCuina = (n) => app.restaurants.filter((r) => teCuina(r, n)).length;
    const { actius: cActius, resta: cResta } = ordenaXips(totesCuines(), f.cuines, globalCuina);
    const xipCuina = (n, actiu) => xip({
      text: `${infoCuina(n).emoji} ${n}`, actiu,
      n: baseCuines.filter((r) => teCuina(r, n)).length,
      zero: baseCuines.filter((r) => teCuina(r, n)).length === 0,
      dades: `data-cuina="${esc(n)}"`,
    });
    const nRevisar = app.restaurants.filter((r) => r.estat === 'suggeriment' && coincideix(r, { senseRevisar: true })).length;
    const totalRevisar = app.restaurants.filter((r) => r.estat === 'suggeriment').length;
    const xipRevisar = (f.revisar || totalRevisar > 0)
      ? xip({ text: '💡 Per revisar', actiu: f.revisar, n: nRevisar, zero: nRevisar === 0, extra: 'revisar', dades: 'data-revisar' })
      : '';
    pintaFila($('#filtres-cuina'),
      (f.revisar ? xipRevisar : '')
      + cActius.map((n) => xipCuina(n, true)).join('')
      + cResta.map((n) => xipCuina(n, false)).join('')
      + (f.revisar ? '' : xipRevisar),
      tornaAlPrincipi);

    const baseZones = app.restaurants.filter((r) => coincideix(r, { senseZones: true }));
    const globalZona = (z) => app.restaurants.filter((r) => mateix(r.zona, z)).length;
    const { actius: zActius, resta: zResta } = ordenaXips(totesZones(), f.zones, globalZona);
    const xipZona = (z, actiu) => {
      const n = baseZones.filter((r) => mateix(r.zona, z)).length;
      return xip({ text: `📍 ${z}`, actiu, n, zero: n === 0, dades: `data-zona="${esc(z)}"` });
    };
    pintaFila($('#filtres-zona'),
      zActius.map((z) => xipZona(z, true)).join('') + zResta.map((z) => xipZona(z, false)).join(''),
      tornaAlPrincipi);
  }

  function pintaLlista() {
    const visibles = app.restaurants.filter((r) => coincideix(r)).sort(ordena);
    $('#recompte').textContent = plural(visibles.length, 'restaurant', 'restaurants');
    $('#neteja').hidden = !filtresActius();
    $('#ordre').value = app.filtres.ordre;

    $('#llista').innerHTML = visibles.map(htmlFila).join('');

    const buit = $('#buit');
    if (visibles.length) {
      buit.hidden = true;
    } else {
      buit.hidden = false;
      buit.innerHTML = app.restaurants.length
        ? '<span class="gran" aria-hidden="true">🔍</span>Cap restaurant amb aquests filtres.<br><button type="button" class="enllac" data-neteja>Neteja filtres</button>'
        : '<span class="gran" aria-hidden="true">🍽️</span>Encara no hi ha cap restaurant.<br>Escriu-ne el nom a baix i prem Enter.';
    }
  }

  function htmlFila(r) {
    const cuina = r.cuina.length ? infoCuina(r.cuina[0]) : { emoji: EMOJI_PER_DEFECTE, to: '#A1A1AA' };
    const detalls = [r.cuina.map((c) => infoCuina(c).nom).join(', '), r.zona].filter(Boolean).join(' · ');
    const etiqueta = r.estat === 'suggeriment'
      ? '<span class="etiqueta-nou">💡 Nou</span>'
      : r.estat === 'provat' ? '<span class="etiqueta-anat">Hi he anat</span>' : '';
    const accions = r.estat === 'suggeriment'
      ? `<button type="button" class="accio" data-accio="treu" aria-label="Treu: ${esc(r.nom)}">${ICONA_X}</button>`
        + `<button type="button" class="accio" data-accio="queda" aria-label="Me'l quedo: ${esc(r.nom)}"><span class="rodo-blau">${ICONA_MES}</span></button>`
      : `<button type="button" class="accio" role="checkbox" aria-checked="${r.estat === 'provat'}" data-accio="anat" aria-label="Hi he anat: ${esc(r.nom)}"><span class="caixeta" aria-hidden="true">${r.estat === 'provat' ? '✓' : ''}</span></button>`;
    return `<li class="fila ${r.estat}" data-id="${esc(r.id)}">`
      + `<button type="button" class="obre" data-accio="obre">`
      + `<span class="rajola" style="--to:${cuina.to}" aria-hidden="true">${esc(cuina.emoji)}</span>`
      + `<span class="textos"><span class="nom">${esc(r.nom)}</span><span class="sub">${etiqueta}<span>${esc(detalls)}</span></span></span>`
      + `</button>${accions}</li>`;
  }

  // ── Filtres: interacció ────────────────────────────────────────────────────

  function desaFiltres() {
    localStorage.setItem(CLAU.filtres, JSON.stringify(app.filtres));
  }

  function commuta(llista, valor) {
    const i = llista.findIndex((x) => mateix(x, valor));
    if (i >= 0) llista.splice(i, 1); else llista.push(valor);
  }

  function enXipDeFiltre(e) {
    const boto = e.target.closest('.xip');
    if (!boto) return;
    if (boto.hasAttribute('data-revisar')) app.filtres.revisar = !app.filtres.revisar;
    else if (boto.dataset.cuina !== undefined) commuta(app.filtres.cuines, boto.dataset.cuina);
    else if (boto.dataset.zona !== undefined) commuta(app.filtres.zones, boto.dataset.zona);
    desaFiltres();
    pintaFiltres(true);
    pintaLlista();
  }

  function netejaFiltres() {
    app.filtres.cuines = [];
    app.filtres.zones = [];
    app.filtres.revisar = false;
    app.cerca = '';
    $('#cerca').value = '';
    desaFiltres();
    pintaFiltres(true);
    pintaLlista();
  }

  // ── Llista: interacció ─────────────────────────────────────────────────────

  function enLlista(e) {
    const boto = e.target.closest('[data-accio]');
    if (!boto) return;
    const r = busca(boto.closest('.fila').dataset.id);
    if (!r) return;
    const accio = boto.dataset.accio;
    if (accio === 'obre') obreFitxa(r.id);
    else if (accio === 'treu') treu(r);
    else if (accio === 'queda') canviaEstat(r, 'pendent', `👍 Te'l quedes: ${r.nom}`);
    else if (accio === 'anat') {
      if (r.estat === 'provat') canviaEstat(r, 'pendent');
      else canviaEstat(r, 'provat', `🎉 ${r.nom}: hi has anat!`);
    }
  }

  // ── Avís amb «Desfés» ──────────────────────────────────────────────────────

  let temporitzadorAvis;

  function avisa(text, desfer) {
    const el = $('#avis');
    el.innerHTML = `<span>${esc(text)}</span>${desfer ? '<button type="button">Desfés</button>' : ''}`;
    if (desfer) {
      el.querySelector('button').addEventListener('click', () => { desfer(); amagaAvis(); }, { once: true });
    }
    el.classList.add('visible');
    clearTimeout(temporitzadorAvis);
    temporitzadorAvis = setTimeout(amagaAvis, desfer ? 6000 : 3500);
  }

  function amagaAvis() {
    $('#avis').classList.remove('visible');
  }

  // ── Afegir ─────────────────────────────────────────────────────────────────

  function obreAfegir() {
    if (app.afegir.obert) return;
    app.afegir = {
      obert: true,
      cuines: app.filtres.cuines.length === 1 ? [...app.filtres.cuines] : [],
      zona: app.filtres.zones.length === 1 ? app.filtres.zones[0] : '',
    };
    $('#afegir').classList.add('obert');
    $('#afegir-panell').hidden = false;
    $('#fons-afegir').hidden = false;
    $('#afegir-boto').hidden = false;
    pintaAfegir();
  }

  function tancaAfegir() {
    app.afegir.obert = false;
    $('#afegir').classList.remove('obert');
    $('#afegir-panell').hidden = true;
    $('#fons-afegir').hidden = true;
    $('#afegir-boto').hidden = true;
    const icona = $('#afegir-icona');
    icona.className = 'afegir-icona';
    icona.style.removeProperty('--to');
    icona.innerHTML = ICONA_MES;
  }

  function pintaAfegir() {
    const { cuines, zona } = app.afegir;
    const globalCuina = (n) => app.restaurants.filter((r) => teCuina(r, n)).length + 1;
    const { actius, resta } = ordenaXips(totesCuines(), cuines, globalCuina);
    pintaFila($('#afegir-cuines'),
      actius.map((n) => xip({ text: `${infoCuina(n).emoji} ${n}`, actiu: true, dades: `data-cuina="${esc(n)}"` })).join('')
      + resta.map((n) => xip({ text: `${infoCuina(n).emoji} ${n}`, actiu: false, dades: `data-cuina="${esc(n)}"` })).join('')
      + xip({ text: '＋ Nova', actiu: false, extra: 'nova', dades: 'data-nova-cuina' }));

    const zones = totesZones();
    if (zona && !zones.some((z) => mateix(z, zona))) zones.unshift(zona);
    const globalZona = (z) => app.restaurants.filter((r) => mateix(r.zona, z)).length + 1;
    const z = ordenaXips(zones, zona ? [zona] : [], globalZona);
    pintaFila($('#afegir-zones'),
      [...z.actius.map((n) => [n, true]), ...z.resta.map((n) => [n, false])]
        .map(([n, actiu]) => xip({ text: `📍 ${n}`, actiu, dades: `data-zona="${esc(n)}"` })).join('')
      + xip({ text: '＋ Nova', actiu: false, extra: 'nova', dades: 'data-nova-zona' }));

    const icona = $('#afegir-icona');
    if (cuines.length) {
      const info = infoCuina(cuines[0]);
      icona.className = 'afegir-icona amb-emoji';
      icona.style.setProperty('--to', info.to);
      icona.textContent = info.emoji;
    } else {
      icona.className = 'afegir-icona';
      icona.style.removeProperty('--to');
      icona.innerHTML = ICONA_MES;
    }
  }

  async function enPanellAfegir(e) {
    const boto = e.target.closest('.xip');
    if (!boto) return;
    if (boto.hasAttribute('data-nova-cuina')) {
      const nom = await demanaNovaCuina();
      if (nom && !app.afegir.cuines.some((c) => mateix(c, nom))) app.afegir.cuines.push(nom);
    } else if (boto.hasAttribute('data-nova-zona')) {
      const nom = await demanaNovaZona();
      if (nom) app.afegir.zona = nom;
    } else if (boto.dataset.cuina !== undefined) {
      commuta(app.afegir.cuines, boto.dataset.cuina);
    } else if (boto.dataset.zona !== undefined) {
      app.afegir.zona = mateix(app.afegir.zona, boto.dataset.zona) ? '' : boto.dataset.zona;
    }
    pintaAfegir();
    $('#afegir-nom').focus();
  }

  function enviaAfegir(e) {
    e.preventDefault();
    const input = $('#afegir-nom');
    const nom = input.value.trim().replace(/\s+/g, ' ');
    if (!nom) { input.focus(); return; }

    const existent = app.restaurants.find((r) => mateix(r.nom, nom));
    if (existent) {
      input.value = '';
      tancaAfegir();
      input.blur();
      avisa(`👀 Ja tenies ${existent.nom} a la llista`);
      obreFitxa(existent.id);
      return;
    }

    const moment = ara();
    const r = {
      id: nouId(), nom, cuina: [...app.afegir.cuines], zona: app.afegir.zona, preu: '',
      estat: 'pendent', demanar: '', maps: '', notes: '', creat: moment, editat: moment,
    };
    input.value = '';
    tancaAfegir();
    input.blur();
    guarda(r);
    const visible = coincideix(r);
    avisa(visible ? `✨ Afegit: ${nom}` : `✨ Afegit: ${nom} (no surt amb aquests filtres)`, () => elimina(r.id));
    if (visible) {
      const fila = document.querySelector(`.fila[data-id="${CSS.escape(r.id)}"]`);
      fila.classList.add('nou');
      fila.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }

  // ── Diàleg «Nova cuina» / «Nova zona» ──────────────────────────────────────

  function demanaNova({ titol, etiqueta, ambEmoji }) {
    const dialeg = $('#nova');
    dialeg.innerHTML = `<form method="dialog" class="dialeg-cos">
      <h2 id="nova-titol">${esc(titol)}</h2>
      <label class="camp-dialeg">${esc(etiqueta)}<input name="nom" required maxlength="40" autocomplete="off"></label>
      ${ambEmoji ? `<label class="camp-dialeg">Emoji (tria'n un o escriu-lo)<input name="emoji" maxlength="16" placeholder="${EMOJI_PER_DEFECTE}" autocomplete="off"></label>
      <div class="emojis" role="group" aria-label="Emojis suggerits">${EMOJIS_SUGGERITS.map((em) => `<button type="button" aria-pressed="false" data-emoji="${em}">${em}</button>`).join('')}</div>` : ''}
      <div class="botons"><button type="button" class="accio-gran" data-cancel>Cancel·la</button><button type="submit" class="accio-gran primaria">Crea</button></div>
    </form>`;
    dialeg.setAttribute('aria-labelledby', 'nova-titol');
    const form = dialeg.querySelector('form');
    const campEmoji = form.elements.emoji;

    return new Promise((resol) => {
      let resultat = null;
      dialeg.querySelector('[data-cancel]').addEventListener('click', () => dialeg.close());
      if (campEmoji) {
        const marca = () => form.querySelectorAll('[data-emoji]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.emoji === primerGrafema(campEmoji.value))));
        form.querySelector('.emojis').addEventListener('click', (e) => {
          const b = e.target.closest('[data-emoji]');
          if (!b) return;
          campEmoji.value = b.dataset.emoji;
          marca();
        });
        campEmoji.addEventListener('input', marca);
      }
      form.addEventListener('submit', () => {
        const nom = form.elements.nom.value.trim().replace(/\s+/g, ' ');
        if (nom) resultat = { nom, emoji: campEmoji ? primerGrafema(campEmoji.value) : '' };
      });
      dialeg.addEventListener('close', () => resol(resultat), { once: true });
      dialeg.showModal();
      form.elements.nom.focus();
    });
  }

  async function demanaNovaCuina() {
    const res = await demanaNova({ titol: 'Nova cuina', etiqueta: 'Nom', ambEmoji: true });
    if (!res) return null;
    const existent = totesCuines().find((n) => mateix(n, res.nom));
    return existent ?? creaCuina(res.nom, res.emoji);
  }

  async function demanaNovaZona() {
    const res = await demanaNova({ titol: 'Nova zona', etiqueta: 'Poble o barri', ambEmoji: false });
    if (!res) return null;
    return totesZones().find((z) => mateix(z, res.nom)) ?? res.nom;
  }

  // ── Fitxa ──────────────────────────────────────────────────────────────────

  const desatsDiferits = new Map();

  function desaDiferit(id) {
    clearTimeout(desatsDiferits.get(id));
    desatsDiferits.set(id, setTimeout(() => buidaDesat(id), 600));
  }

  function buidaDesat(id) {
    if (!desatsDiferits.has(id)) return;
    clearTimeout(desatsDiferits.get(id));
    desatsDiferits.delete(id);
    const r = busca(id);
    if (r && r.nom.trim()) persisteix(() => magatzem.desa(r));
  }

  function obreFitxa(id) {
    app.fitxa = { id, mostraCuines: false };
    const dialeg = $('#fitxa');
    pintaFitxa();
    if (!dialeg.open) dialeg.showModal();
    dialeg.querySelector('.boto-text').focus();
  }

  function pintaFitxa() {
    const dialeg = $('#fitxa');
    const r = busca(app.fitxa.id);
    if (!r) { if (dialeg.open) dialeg.close(); return; }
    const scroll = dialeg.scrollTop;
    const clauFocus = clauDeFocus(dialeg);
    const campActiu = campDeTextActiu(dialeg);
    const cuina = r.cuina.length ? infoCuina(r.cuina[0]) : { emoji: EMOJI_PER_DEFECTE, to: '#A1A1AA' };
    const sugg = r.estat === 'suggeriment';
    const anat = r.estat === 'provat';
    const cuinesSeleccionades = r.cuina.map((n) => xip({ text: `${infoCuina(n).emoji} ${infoCuina(n).nom}`, actiu: true, dades: `data-cuina="${esc(n)}"` })).join('');
    const altres = app.fitxa.mostraCuines
      ? totesCuines().filter((n) => !teCuina(r, n)).map((n) => xip({ text: `${infoCuina(n).emoji} ${n}`, actiu: false, dades: `data-cuina="${esc(n)}"` })).join('')
        + xip({ text: '＋ Nova', actiu: false, extra: 'nova', dades: 'data-nova-cuina' })
      : xip({ text: '＋ Afegeix', actiu: false, extra: 'nova', dades: 'data-mostra-cuines' });

    dialeg.innerHTML = `<form method="dialog" class="fitxa" autocomplete="off">
      <span class="agafador" aria-hidden="true"></span>
      <div class="fitxa-cap">
        <span class="rajola gran" style="--to:${cuina.to}" aria-hidden="true">${esc(cuina.emoji)}</span>
        <div class="textos">
          <h2 class="amagat" id="fitxa-titol">${esc(r.nom)}</h2>
          <input class="fitxa-nom" name="nom" value="${esc(r.nom)}" aria-label="Nom" maxlength="120" required>
          <div class="fitxa-sub" id="fitxa-sub"></div>
        </div>
        <button type="submit" class="boto-text">Fet</button>
      </div>
      <div class="accions">
        ${sugg
    ? '<button type="button" class="accio-gran primaria" data-accio="queda">➕ Me\'l quedo</button>'
    : `<button type="button" class="accio-gran ${anat ? 'anat' : ''}" role="checkbox" aria-checked="${anat}" data-accio="anat"><span class="caixeta" aria-hidden="true">${anat ? '✓' : ''}</span>Hi he anat</button>`}
        <a class="accio-gran blava" href="${esc(urlMaps(r))}" target="_blank" rel="noopener">🗺️ Obre a Maps</a>
      </div>
      <div class="grup">
        <div class="camp cuines">
          <span class="capcal"><span class="icona" aria-hidden="true">🍴</span><span class="etiqueta-camp">Cuina</span></span>
          <div class="xips-fitxa" role="group" aria-label="Cuines">${cuinesSeleccionades}${altres}</div>
        </div>
        <label class="camp"><span class="icona" aria-hidden="true">📍</span><span class="etiqueta-camp">Zona</span>
          <input name="zona" value="${esc(r.zona)}" list="zones-existents" placeholder="Poble o barri"></label>
        <div class="camp"><span class="icona" aria-hidden="true">💶</span><span class="etiqueta-camp">Preu</span>
          <div class="preus" role="group" aria-label="Preu">${PREUS.map((p) => `<button type="button" data-preu="${p}" aria-pressed="${r.preu === p}">${p}</button>`).join('')}</div></div>
        <label class="camp"><span class="icona" aria-hidden="true">😋</span><span class="etiqueta-camp">Què demanar</span>
          <input name="demanar" value="${esc(r.demanar)}" placeholder="Opcional"></label>
        <label class="camp"><span class="icona" aria-hidden="true">🔗</span><span class="etiqueta-camp">Maps</span>
          <input name="maps" type="text" inputmode="url" value="${esc(r.maps)}" placeholder="Enganxa l'enllaç"></label>
      </div>
      <label class="notes">📝 Notes<textarea name="notes" rows="3">${esc(r.notes)}</textarea></label>
      <div class="peu">
        <span>${magatzem.mode === 'núvol' ? '☁️ Es desa sol' : '💾 Es desa sol, en aquest navegador'}</span>
        <button type="button" class="boto-perill" data-accio="${sugg ? 'treu' : 'esborra'}">🗑️ ${sugg ? 'Treu' : 'Esborra'}</button>
      </div>
      <datalist id="zones-existents">${totesZones().map((z) => `<option value="${esc(z)}"></option>`).join('')}</datalist>
    </form>`;
    pintaSubtitolFitxa(r);
    dialeg.scrollTop = scroll;
    if (clauFocus) (dialeg.querySelector(clauFocus) ?? dialeg.querySelector('.boto-text')).focus();
    if (campActiu) {
      const camp = dialeg.querySelector(`[name="${campActiu.nom}"]`);
      camp.focus({ preventScroll: true });
      camp.setSelectionRange(campActiu.inici, campActiu.fi);
    }
  }

  // Safari no dona el focus als botons: si mentre escrius toques el preu, el camp de text continua actiu
  // i s'ha de conservar, amb el cursor on era, després de tornar a pintar la fitxa.
  function campDeTextActiu(dialeg) {
    const el = document.activeElement;
    if (!el || !dialeg.contains(el) || !['INPUT', 'TEXTAREA'].includes(el.tagName) || !el.name) return null;
    return { nom: el.name, inici: el.selectionStart, fi: el.selectionEnd };
  }

  // Tornar a pintar la fitxa destrueix el botó que s'acaba de prémer: es recorda per tornar-hi el focus.
  function clauDeFocus(dialeg) {
    const el = document.activeElement;
    if (!el || !dialeg.contains(el) || el.tagName !== 'BUTTON') return null;
    for (const atribut of ['preu', 'cuina', 'accio']) {
      if (el.dataset[atribut] !== undefined) return `[data-${atribut}="${CSS.escape(el.dataset[atribut])}"]`;
    }
    return null;
  }

  function pintaSubtitolFitxa(r) {
    const sub = $('#fitxa-sub');
    if (sub) sub.textContent = [r.cuina.map((c) => infoCuina(c).nom).join(', '), r.zona].filter(Boolean).join(' · ') || 'Sense cuina ni zona';
  }

  function enEditaFitxa(e) {
    const camp = e.target;
    if (!['nom', 'zona', 'demanar', 'maps', 'notes'].includes(camp.name)) return;
    const r = busca(app.fitxa.id);
    if (!r) return;
    const valor = camp.name === 'notes' ? camp.value : camp.value.replace(/\s+/g, ' ').trimStart();
    if (camp.name === 'nom' && !valor.trim()) return;
    r[camp.name] = valor;
    r.editat = ara();
    desaCopia();
    pintaFiltres();
    pintaLlista();
    pintaSubtitolFitxa(r);
    desaDiferit(r.id);
  }

  async function enClicFitxa(e) {
    const r = busca(app.fitxa.id);
    if (!r) return;
    const boto = e.target.closest('button');
    if (!boto) return;
    if (boto.dataset.preu !== undefined) {
      guarda({ ...r, preu: r.preu === boto.dataset.preu ? '' : boto.dataset.preu });
    } else if (boto.hasAttribute('data-mostra-cuines')) {
      app.fitxa.mostraCuines = true;
      pintaFitxa();
    } else if (boto.hasAttribute('data-nova-cuina')) {
      const nom = await demanaNovaCuina();
      const actual = busca(app.fitxa.id);
      if (nom && actual && !teCuina(actual, nom)) guarda({ ...actual, cuina: [...actual.cuina, nom] });
      else pintaFitxa();
    } else if (boto.dataset.cuina !== undefined) {
      const cuina = r.cuina.some((c) => mateix(c, boto.dataset.cuina))
        ? r.cuina.filter((c) => !mateix(c, boto.dataset.cuina))
        : [...r.cuina, boto.dataset.cuina];
      guarda({ ...r, cuina });
    } else if (boto.dataset.accio === 'anat') {
      if (r.estat === 'provat') canviaEstat(r, 'pendent');
      else canviaEstat(r, 'provat', `🎉 ${r.nom}: hi has anat!`);
    } else if (boto.dataset.accio === 'queda') {
      canviaEstat(r, 'pendent', `👍 Te'l quedes: ${r.nom}`);
    } else if (boto.dataset.accio === 'treu') {
      $('#fitxa').close();
      treu(r);
    } else if (boto.dataset.accio === 'esborra') {
      $('#fitxa').close();
      const copia = { ...r };
      elimina(r.id);
      avisa(`🗑️ Esborrat: ${r.nom}`, () => guarda(copia));
    }
  }

  function enTancaFitxa() {
    const id = app.fitxa.id;
    buidaDesat(id);
    app.fitxa = { id: null, mostraCuines: false };
    pintaLlista();
  }

  // ── Sorprèn-me ─────────────────────────────────────────────────────────────

  function sorprenMe() {
    const candidats = app.restaurants.filter((r) => r.estat !== 'suggeriment' && coincideix(r));
    if (!candidats.length) {
      avisa('🤷 Cap candidat amb aquests filtres (els suggeriments no hi entren)');
      return;
    }
    const opcions = candidats.length > 1 ? candidats.filter((r) => r.id !== app.ultimaSorpresa) : candidats;
    const r = opcions[Math.floor(Math.random() * opcions.length)];
    app.ultimaSorpresa = r.id;
    const cuina = r.cuina.length ? infoCuina(r.cuina[0]) : { emoji: EMOJI_PER_DEFECTE, to: '#A1A1AA' };
    const dialeg = $('#sorpresa-dialeg');
    dialeg.innerHTML = `<div class="dialeg-cos sorpresa">
      <p class="avui">🎲 Avui toca…</p>
      <span class="rajola gran" style="--to:${cuina.to}" aria-hidden="true">${esc(cuina.emoji)}</span>
      <p class="nom-gran">${esc(r.nom)}</p>
      <p class="fitxa-sub">${esc([r.cuina.join(', '), r.zona].filter(Boolean).join(' · '))}</p>
      ${r.demanar ? `<p class="demana">😋 Demana: ${esc(r.demanar)}</p>` : ''}
      <a class="accio-gran blava" style="width:100%" href="${esc(urlMaps(r))}" target="_blank" rel="noopener">🗺️ Obre a Maps</a>
      <div class="botons">
        <button type="button" class="accio-gran" data-un-altre>🎲 Un altre</button>
        <button type="button" class="accio-gran" data-veure>Veure fitxa</button>
      </div>
      <button type="button" class="enllac" data-tanca>Tanca</button>
    </div>`;
    dialeg.querySelector('[data-un-altre]').addEventListener('click', sorprenMe);
    dialeg.querySelector('[data-veure]').addEventListener('click', () => { dialeg.close(); obreFitxa(r.id); });
    dialeg.querySelector('[data-tanca]').addEventListener('click', () => dialeg.close());
    if (!dialeg.open) dialeg.showModal();
    dialeg.querySelector('[data-un-altre]').focus();
  }

  // ── Teclat i pantalla ──────────────────────────────────────────────────────

  function enTecla(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    const etiqueta = e.target.tagName;
    if (e.key === 'Escape' && app.afegir.obert) {
      tancaAfegir();
      $('#afegir-nom').blur();
      return;
    }
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(etiqueta) || e.target.isContentEditable) return;
    if (e.key === '/') {
      e.preventDefault();
      $('#cerca').focus();
    } else if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      $('#afegir-nom').focus();
    }
  }

  function seguixTeclat() {
    const vv = window.visualViewport;
    if (!vv) return;
    const ajusta = () => {
      const tapat = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty('--teclat', `${Math.round(tapat)}px`);
    };
    vv.addEventListener('resize', ajusta);
    vv.addEventListener('scroll', ajusta);
  }

  // ── Inici ──────────────────────────────────────────────────────────────────

  function carregaFiltres() {
    const desats = llegeix(CLAU.filtres, null);
    if (desats) app.filtres = { ...app.filtres, ...desats };
    if (!['recents', 'nom', 'estat'].includes(app.filtres.ordre)) app.filtres.ordre = 'recents';
  }

  function connecta() {
    $('#filtres-cuina').addEventListener('click', enXipDeFiltre);
    $('#filtres-zona').addEventListener('click', enXipDeFiltre);
    $('#neteja').addEventListener('click', netejaFiltres);
    $('#buit').addEventListener('click', (e) => { if (e.target.closest('[data-neteja]')) netejaFiltres(); });
    $('#cerca').addEventListener('input', (e) => { app.cerca = e.target.value; pintaFiltres(); pintaLlista(); });
    $('#ordre').addEventListener('change', (e) => { app.filtres.ordre = e.target.value; desaFiltres(); pintaLlista(); });
    $('#llista').addEventListener('click', enLlista);
    $('#sorpresa').addEventListener('click', sorprenMe);

    $('#afegir-nom').addEventListener('focus', obreAfegir);
    $('#afegir').addEventListener('submit', enviaAfegir);
    $('#afegir-panell').addEventListener('click', enPanellAfegir);
    // Sense això, tocar una cuina o una zona treu el focus del nom i el teclat del mòbil s'amaga i torna a sortir.
    $('#afegir-panell').addEventListener('mousedown', (e) => { if (e.target.closest('.xip')) e.preventDefault(); });
    $('#fons-afegir').addEventListener('click', () => { tancaAfegir(); $('#afegir-nom').blur(); });

    const fitxa = $('#fitxa');
    fitxa.addEventListener('input', enEditaFitxa);
    fitxa.addEventListener('click', enClicFitxa);
    fitxa.addEventListener('close', enTancaFitxa);
    fitxa.addEventListener('click', (e) => { if (e.target === fitxa) fitxa.close(); });
    $('#sorpresa-dialeg').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

    document.addEventListener('keydown', enTecla);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) recarrega(); });
    seguixTeclat();
  }

  async function inicia() {
    carregaFiltres();
    connecta();
    const { supabaseUrl, supabaseAnonKey } = window.CONFIG;
    if (supabaseUrl && supabaseAnonKey) {
      const copia = llegeix(CLAU.copia, null);
      magatzem = { mode: 'núvol' };
      if (copia) {
        app.restaurants = copia.restaurants;
        app.cuinesPropies = copia.cuines;
        pinta();
      }
      try {
        magatzem = await magatzemNuvol(supabaseUrl, supabaseAnonKey);
      } catch (e) {
        console.error(e);
        $('#mode').textContent = "⚠️ No s'ha pogut connectar amb Supabase. Mostro l'última còpia desada.";
        return;
      }
      $('#mode').textContent = '☁️ Sincronitzat amb Supabase en tots els teus dispositius.';
    } else {
      magatzem = magatzemLocal();
      $('#mode').textContent = '💾 Mode local: la llista només es desa en aquest navegador. Configura Supabase (README) per tenir-la a tot arreu.';
    }
    await recarrega();
    magatzem.subscriu();

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch((e) => console.error(e));
    }
  }

  inicia();
})();
