# On mengem? 🍽️

La meva llista de restaurants: els que vull provar, els que ja he provat i els suggeriments que encara he de revisar. Funciona al mòbil i a l'ordinador, es pot instal·lar com una app i, amb Supabase, és la mateixa llista a tots els dispositius.

És una web estàtica sense pas de compilació: HTML, CSS i JavaScript tal qual.

## Provar-la ara mateix (mode local)

Sense configurar res, la web desa la llista només en el navegador on l'obres, amb els 34 suggeriments inicials.

1. Obre un terminal a aquesta carpeta.
2. Arrenca un servidor:

   ```bash
   python3 -m http.server 8000
   ```

3. Obre <http://localhost:8000>.

També es pot obrir `index.html` amb doble clic, però així no funciona la instal·lació com a app.

## 1. Crear la base de dades a Supabase

1. Entra a <https://supabase.com>, crea un compte i un projecte nou (el pla gratuït és suficient). Tria la regió `West EU` i desa la contrasenya de la base de dades on vulguis: la web no la fa servir.
2. Quan el projecte estigui a punt, ves a **SQL Editor → New query**.
3. Copia tot el contingut de [`supabase/esquema.sql`](supabase/esquema.sql), enganxa'l i prem **Run**.
   Crea les taules `restaurants` i `cuines`, obre-les a la clau `anon`, activa la sincronització en directe i hi posa els 34 suggeriments. Es pot tornar a executar sense duplicar res.
4. Ves a **Project Settings → API** (o **API Keys**, segons la versió del tauler) i copia:
   - **Project URL** (per exemple, `https://abcd1234.supabase.co`)
   - la clau pública: la **anon public** (comença per `eyJ…`) o la **publishable key** (comença per `sb_publishable_…`). Qualsevol de les dues serveix. Mai la `service_role` ni la `secret`.

> ⚠️ Qualsevol persona que tingui l'enllaç de la web pot llegir i modificar la llista: la clau `anon` queda dins del codi de la pàgina. És el que vols per a una llista personal sense inici de sessió, però no hi posis res privat.

## 2. Configurar la web

Obre [`config.js`](config.js) i enganxa-hi les dues dades:

```js
window.CONFIG = {
  supabaseUrl: 'https://abcd1234.supabase.co',
  supabaseAnonKey: 'eyJ…',
};
```

`config.js` va al repositori: la clau `anon` o `publishable` és pública per disseny (la veu qualsevol que obri la web) i GitHub Pages la necessita. La clau `service_role` o `secret` no s'ha de posar mai enlloc d'aquest projecte.

Al peu de la llista hi ha d'aparèixer «☁️ Sincronitzat amb Supabase». Si hi diu «Mode local», les dades no estan ben posades.

Els canvis surten a l'instant als altres dispositius oberts. Si una pestanya ha estat en segon pla, torna a carregar la llista en tornar-hi.

## 3. Publicar-la

### Opció A: Netlify (la més ràpida)

1. Entra a <https://app.netlify.com/drop>.
2. Arrossega-hi **tota la carpeta** `on-mengem`.
3. Netlify et dona una adreça del tipus `https://nom-aleatori.netlify.app`. A **Site configuration → Change site name** la pots canviar per una de més fàcil, per exemple `on-mengem-aleix`.

Per publicar una versió nova, a la pestanya **Deploys** del lloc torna a arrossegar-hi la carpeta.

### Opció B: GitHub Pages

1. Crea un repositori a GitHub (pot ser privat si tens GitHub Pro; si no, ha de ser públic).
2. Aquesta carpeta ja és un repositori git amb la branca `main`. Connecta'l i puja'l:

   ```bash
   git remote add origin https://github.com/EL-TEU-USUARI/on-mengem.git
   git push -u origin main
   ```

3. Al repositori, ves a **Settings → Pages**, tria **Deploy from a branch**, la branca `main` i la carpeta `/ (root)`, i desa.
4. Al cap d'un minut la web és a `https://EL-TEU-USUARI.github.io/on-mengem/`.

Cada `git push` publica la versió nova.

## 4. Afegir-la a la pantalla d'inici del mòbil

**iPhone (Safari):** obre l'adreça de la web, toca el botó **Compartir** (el quadrat amb la fletxa) i després **Afegeix a la pantalla d'inici**.

**Android (Chrome):** obre l'adreça, toca el menú **⋮** i després **Instal·la l'aplicació** (o **Afegeix a la pantalla d'inici**).

S'obre a pantalla completa, amb la seva icona, i també s'obre sense connexió amb l'última còpia de la llista.

## Com s'utilitza

- **Afegir:** escriu el nom a «Nou restaurant» i prem Enter. Si tens filtrada una sola cuina, el restaurant nou l'agafa; amb la zona, igual. Al panell que s'obre també pots triar la cuina i la zona, o crear-ne de noves (les cuines noves, amb el seu emoji).
- **Marcar que hi has anat:** la casella de la dreta. Surt un avís amb «Desfés».
- **Suggeriments (💡 Nou):** ＋ per quedar-te'l, ✕ per treure'l. Tots dos es poden desfer.
- **Editar:** toca un restaurant. La fitxa es desa sola. «🗑️ Esborra» també es pot desfer.
- **Filtrar:** primera fila, cuines; segona fila, zones. Pots marcar-ne diverses: dins d'una fila val qualsevol, entre files s'han de complir totes dues. El número és quants restaurants hi hauria si l'afegeixes. «💡 Per revisar» mostra només els suggeriments.
- **Cercar:** busca al nom, la zona, la cuina, el plat i les notes, sense tenir en compte els accents.
- **🎲 Sorprèn-me:** tria'n un a l'atzar entre els filtrats, sense comptar els suggeriments.
- **Maps:** obre l'enllaç que hagis enganxat (el de «Comparteix» de la fitxa de Google Maps). Si no n'hi ha, fa una cerca amb el nom, la zona i «Osona».
- **Dreceres a l'ordinador:** `/` per cercar, `N` per afegir, `Esc` per tancar.

## Fitxers

| Fitxer | Què és |
| --- | --- |
| `index.html` | La pàgina |
| `estils.css` | Els estils, amb el mode fosc automàtic |
| `js/app.js` | Tota la lògica |
| `js/dades-inicials.js` | Els 34 suggeriments per al mode local |
| `config.js` | La URL i la clau de Supabase |
| `supabase/esquema.sql` | Taules, permisos, Realtime i dades inicials |
| `manifest.webmanifest`, `sw.js`, `icones/` | El que la fa instal·lable com a app |

## Model de dades

Taula `restaurants`:

| Camp | Tipus | Notes |
| --- | --- | --- |
| `id` | text (clau) | UUID |
| `nom` | text | obligatori |
| `cuina` | text[] | una o diverses cuines |
| `zona` | text | poble o barri |
| `preu` | text | `''`, `€`, `€€`, `€€€` o `€€€€` |
| `estat` | text | `suggeriment`, `pendent` (per anar) o `provat` (hi he anat) |
| `demanar` | text | el plat que s'ha de demanar |
| `maps` | text | enllaç de «Comparteix» de Google Maps |
| `notes` | text | text lliure |
| `creat`, `editat` | bigint | marques de temps en mil·lisegons |

Taula `cuines`: les categories que crees tu (`nom`, `emoji`, `creat`). Les 14 predefinides són al codi (`CUINES_BASE` de `js/app.js`).
