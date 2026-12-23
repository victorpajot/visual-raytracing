/**
 * Test de parité CPU / GPU dans un vrai navigateur (Chrome headless, WebGPU via SwiftShader
 * en CI). Lance Vite, ouvre le banc d'essai en mode automatique et vérifie les seuils.
 *
 *   npm run test:gpu                       (paramètres par défaut)
 *   CHROME_PATH=/chemin/chrome npm run test:gpu
 *   PARITY_WIDTH=320 PARITY_SPP=16 npm run test:gpu
 *   PARITY_ONLY=osl npm run test:gpu      (une seule passe)
 */
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const width = Number(process.env.PARITY_WIDTH ?? 160);
const spp = Number(process.env.PARITY_SPP ?? 16);
const depth = Number(process.env.PARITY_DEPTH ?? 50);

// Seuils : voir bench/parity.ts pour la signification de chaque mesure.
const THRESHOLDS = {
  meanAbsDiff8: 1.0, // écart moyen < 1 niveau sur 255
  within1Min: 0.9, // au moins 90 % des pixels identiques à 1 niveau près
  maxAbsBias: 0.01, // pas de biais global de luminance
};

const server = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const { port } = server.httpServer.address();

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  headless: true,
  args: [
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    '--use-angle=swiftshader',
    '--use-webgpu-adapter=swiftshader',
    '--no-sandbox',
  ],
});

let failed = false;

// Le path tracing complet, puis les intégrateurs des premiers chapitres (un seul rayon, sans jitter).
const allRuns = [
  { label: 'path', query: '', spp },
  // Les surfaces mates deviennent un shader à deux lobes (70 % diffus, 30 % reflet) : le choix du lobe.
  { label: 'matte_metal', query: '&shader=matte_metal', spp },
  // Un motif OSL qui lit P et I : le GPU exécute le WGSL généré par le lecteur OSL.
  { label: 'osl', query: '&shader=osl', spp },
  // Tome 2 : la scène de chaque leçon qui ajoute quelque chose au moteur.
  { label: 'mouvement', query: '&step=mouvement', spp },
  { label: 'bvh', query: '&step=bvh', spp },
  { label: 'textures', query: '&step=textures', spp },
  { label: 'perlin', query: '&step=perlin', spp },
  { label: 'perlin cases', query: '&step=perlin&values=noise:cells', spp },
  { label: 'perlin adouci', query: '&step=perlin&values=noise:smooth', spp },
  { label: 'quads', query: '&step=quads', spp },
  { label: 'quads disques', query: '&step=quads&values=shape:disk', spp },
  { label: 'lampes', query: '&step=lampes', spp },
  { label: 'lampes marbre', query: '&step=lampes&values=scene:two', spp },
  { label: 'instances', query: '&step=instances', spp },
  { label: 'volumes', query: '&step=volumes', spp },
  { label: 'scene finale', query: '&step=scene-finale', spp },
  { label: 'monte-carlo', query: '&step=monte-carlo', spp },
  { label: 'lumière renvoyée', query: '&step=lumiere-renvoyee', spp },
  { label: 'directions', query: '&step=directions', spp },
  { label: 'viser la lampe', query: '&step=viser-lampe', spp },
  { label: 'mélange', query: '&step=melange', spp },
  { label: 'scène finale 3', query: '&step=scene-finale-3', spp },
  { label: 'bloc miroir', query: '&step=scene-finale-3&values=content:metal', spp },
  { label: 'tome 3 uniforme', query: '&book3=uniform', spp },
  { label: 'tome 3 cosinus', query: '&book3=cosine&stratify', spp },
  { label: 'tome 3 lampe', query: '&book3=lights&content=empty', spp },
  { label: 'tome 3 mélange', query: '&book3=mixture', spp },
  { label: 'tome 3 verre', query: '&book3=mixture&content=glass&targets=2', spp },
  { label: 'tome 3 métal', query: '&book3=mixture&content=metal', spp },
  { label: 'normals', query: '&integrator=normals&jitter=0' },
  { label: 'flat', query: '&integrator=flat&jitter=0' },
  { label: 'flat t<0', query: '&integrator=flat&jitter=0&tmin=-inf' },
  { label: 'gradient', query: '&integrator=gradient' },
  { label: 'random', query: '&integrator=random' },
];

// PARITY_ONLY=osl,path : ne lancer que ces passes.
const only = process.env.PARITY_ONLY?.split(',');
const runs = only ? allRuns.filter((r) => only.includes(r.label)) : allRuns;

for (const run of runs) try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => process.stdout.write(`[page error] ${e}\n`));
  const url = `http://127.0.0.1:${port}/bench.html?auto=parity&width=${width}&spp=${run.spp ?? 1}&depth=${depth}&seed=0${run.query}`;
  await page.goto(url);
  await page.waitForFunction(() => window.__benchResult !== undefined, null, { timeout: 15 * 60_000 });
  const r = await page.evaluate(() => window.__benchResult);
  if (r.error) throw new Error(r.error);

  const checks = [
    ['écart moyen (niveaux 8 bits)', r.meanAbsDiff8, r.meanAbsDiff8 < THRESHOLDS.meanAbsDiff8],
    ['pixels à ±1 niveau', r.within1, r.within1 >= THRESHOLDS.within1Min],
    ['biais global max (linéaire)', Math.max(...r.meanBias.map(Math.abs)), Math.max(...r.meanBias.map(Math.abs)) < THRESHOLDS.maxAbsBias],
  ];
  console.log(`\nParité CPU/GPU [${run.label}] — ${width} px, ${run.spp ?? 1} spp, profondeur ${depth}`);
  for (const [name, value, ok] of checks) {
    console.log(`${ok ? '✓' : '✗'} ${name} : ${typeof value === 'number' ? value.toFixed(4) : value}`);
    if (!ok) failed = true;
  }
  console.log(`  écart max ${r.maxAbsDiff8}, pixels > 8 niveaux ${(100 * r.over8).toFixed(2)} %, PSNR ${r.psnr.toFixed(1)} dB`);
  await page.close();
} catch (e) {
  console.error(e);
  failed = true;
}
// Le WGSL généré par le lecteur OSL, comparé lobe par lobe à l'interpréteur CPU (bench/osl.ts).
if (!only || only.includes('osl-wgsl')) try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => process.stdout.write(`[page error] ${e}\n`));
  await page.goto(`http://127.0.0.1:${port}/bench.html?auto=osl`);
  await page.waitForFunction(() => window.__benchResult !== undefined, null, { timeout: 5 * 60_000 });
  const r = await page.evaluate(() => window.__benchResult);
  if (r.error) throw new Error(r.error);
  const ok = r.bad === 0;
  console.log(`\nWGSL généré par le lecteur OSL — ${r.cases} impacts comparés à l'interpréteur CPU`);
  console.log(`${ok ? '✓' : '✗'} lobes identiques (float32) : ${r.cases - r.bad}/${r.cases}, écart relatif max ${r.maxRel.toExponential(2)}`);
  if (!ok) {
    console.log(`  ${r.firstBad}`);
    failed = true;
  }
  await page.close();
} catch (e) {
  console.error(e);
  failed = true;
}

await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
