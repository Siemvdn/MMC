/**
 * Zet alles klaar om met FileZilla naar de hosting te uploaden (CLAUDE.md §18).
 *
 * Bouwt een map `deploy/` in de projectroot die precies zo is opgebouwd als
 * de webroot op de server. Je sleept dan in één keer de inhoud van die map
 * naar de webroot, in plaats van vier mappen los op de goede plek te zetten
 * en `public/` onderweg te hernoemen naar `api/`.
 *
 *   npm run deploy:prepare                  een update
 *   npm run deploy:prepare -- --eerste-keer  de allereerste upload
 *   npm run deploy:prepare -- --tijdelijk    een upload naar een tijdelijk adres
 *
 * Bij een update zit van `storage/` alleen de `.htaccess` erin, die de map
 * afschermt: de content op de server wordt door de klant via het beheer
 * gewijzigd, en die mag een upload nooit overschrijven. Alleen de eerste keer
 * gaan de contentbestanden mee.
 *
 * Een tijdelijke upload houdt zoekmachines buiten: een robots.txt die alles
 * weert, en een `noindex` op elke pagina. Anders komt het tijdelijke adres in
 * Google te staan en concurreert het later met het echte domein. Hij dwingt
 * ook geen https af, want het tijdelijke adres van Strato kan geen
 * certificaat krijgen. De volgende gewone upload overschrijft dat allemaal
 * weer.
 *
 * Wat er nooit in komt: `.env` (die maak je op de server zelf aan), tests,
 * `tools/`, lokale sessies, logs, inlogpogingen, het beheerwachtwoord en
 * lokaal geüploade foto's.
 */

import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const FRONTEND = dirname(dirname(fileURLToPath(import.meta.url)));
const ROOT = dirname(FRONTEND);
const BACKEND = join(ROOT, 'backend');
const DIST = join(FRONTEND, 'dist');
const DEPLOY = join(ROOT, 'deploy');

const FIRST_DEPLOY = process.argv.includes('--eerste-keer');
const TEMPORARY = process.argv.includes('--tijdelijk');

/**
 * De naam van `backend/public/` op de server. Elke route is `/api/...`, en dat
 * werkt alleen als de map ook zo heet (§18).
 */
const API_FOLDER = 'api';

/** Mappen in `storage/` die op de server moeten bestaan, maar altijd leeg vertrekken. */
const RUNTIME_FOLDERS = ['logs', 'sessions', 'rate-limit', 'auth'];

/** Wat er van de uploadmap mee mag: alleen de beveiliging, nooit lokale testfoto's. */
const UPLOADS_KEEP = '.htaccess';

/** robots.txt voor een tijdelijk adres: geen enkele crawler, ook geen AI-crawler. */
const TEMPORARY_ROBOTS = `# Tijdelijk adres: deze site hoort (nog) in geen enkele index.
User-agent: *
Disallow: /
`;

/** Het stuk van een .htaccess dat https afdwingt, tussen zijn twee markeringen. */
const HTTPS_BLOCK = /^[ \t]*# >>> https-afdwingen[\s\S]*?# <<< https-afdwingen[ \t]*\r?\n/m;

/**
 * Aanvulling op de .htaccess voor een tijdelijk adres. Een crawler die
 * robots.txt negeert of via een link binnenkomt, ziet zo alsnog dat de pagina
 * niet in de index mag.
 */
const TEMPORARY_HTACCESS = `
# ── Tijdelijk adres (npm run deploy:prepare -- --tijdelijk) ──────────────
<IfModule mod_headers.c>
    Header always set X-Robots-Tag "noindex, nofollow"
</IfModule>
`;

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('frontend/dist ontbreekt. Gebruik npm run deploy:prepare, dat bouwt eerst.');
  process.exit(1);
}

rmSync(DEPLOY, { recursive: true, force: true });
mkdirSync(DEPLOY);

// De publieke site, inclusief de .htaccess in de webroot.
cpSync(DIST, DEPLOY, { recursive: true });

// backend/public/ wordt api/.
const backendPublic = join(BACKEND, 'public');
cpSync(backendPublic, join(DEPLOY, API_FOLDER), {
  recursive: true,
  filter: (source) => {
    const path = relative(backendPublic, source);
    const insideUploads = path.startsWith(`uploads${sep}`);

    return !insideUploads || basename(path) === UPLOADS_KEEP;
  },
});

// De PHP-code, naast api/ en niet erin: index.php zoekt hem één map hoger.
cpSync(join(BACKEND, 'src'), join(DEPLOY, 'src'), { recursive: true });

// Altijd de afscherming van storage/, ook bij een update: wie de content met
// de hand naar een nieuwe server kopieert, vergeet hem anders makkelijk, en
// dan zijn de contentbestanden via de browser op te vragen.
mkdirSync(join(DEPLOY, 'storage'));
cpSync(join(BACKEND, 'storage', '.htaccess'), join(DEPLOY, 'storage', '.htaccess'));

if (FIRST_DEPLOY) {
  copyStorageForFirstDeploy();
}

if (TEMPORARY) {
  prepareForTemporaryAddress();
}

printNextSteps();

function copyStorageForFirstDeploy() {
  const storage = join(BACKEND, 'storage');
  const target = join(DEPLOY, 'storage');

  mkdirSync(join(target, 'content'), { recursive: true });

  for (const file of readdirSync(join(storage, 'content'))) {
    if (file.endsWith('.json')) {
      cpSync(join(storage, 'content', file), join(target, 'content', file));
    }
  }

  for (const folder of RUNTIME_FOLDERS) {
    mkdirSync(join(target, folder));
  }
}

function prepareForTemporaryAddress() {
  const siteHtaccess = join(DEPLOY, '.htaccess');

  removeHttpsRedirect(siteHtaccess);
  removeHttpsRedirect(join(DEPLOY, API_FOLDER, '.htaccess'));
  writeFileSync(siteHtaccess, readFileSync(siteHtaccess, 'utf8') + TEMPORARY_HTACCESS);
  writeFileSync(join(DEPLOY, 'robots.txt'), TEMPORARY_ROBOTS);
}

/** Haalt het https-blok uit een .htaccess in deploy/. */
function removeHttpsRedirect(path) {
  const htaccess = readFileSync(path, 'utf8');

  // Hard falen in plaats van stil doorgaan: met dit blok erin stuurt het
  // tijdelijke adres elke bezoeker naar een https-adres dat niet werkt.
  if (!HTTPS_BLOCK.test(htaccess)) {
    console.error(`De https-markeringen ontbreken in ${relative(DEPLOY, path)}; afgebroken.`);
    process.exit(1);
  }

  writeFileSync(path, htaccess.replace(HTTPS_BLOCK, ''));
}

function printNextSteps() {
  const kind = [
    FIRST_DEPLOY ? 'eerste upload, mét content' : 'update, zonder content',
    ...(TEMPORARY ? ['tijdelijk adres: zonder https, buiten Google'] : []),
  ].join(', ');

  console.log(`
deploy/ staat klaar (${kind}).

In FileZilla:
  1. Links:  open ${DEPLOY}
  2. Rechts: open de map waar het domein (of het tijdelijke adres) naar wijst
  3. Selecteer links alles (Ctrl+A) en sleep het naar rechts.
  4. Kies bij "Doelbestand bestaat al": Overschrijven, en vink
     "Altijd deze actie gebruiken" aan.
${
  FIRST_DEPLOY
    ? '\nMaak daarna op de server de .env aan in de webroot (zie backend/.env.example).\n'
    : '\nDe content zit er niet in: wat de klant in het beheer heeft gezet, blijft staan.\n'
}`);
}
