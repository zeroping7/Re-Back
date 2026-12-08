// Comprobación rápida con salida corta (una línea por prueba). Uso: npm run check  ·  npm run check -- --full
// Pasa: economía, trazados sin solaparse y carreras IA contra IA en todos los circuitos (todos deben terminar).
// --full añade El volcán (largo) y los sentidos al revés. Para ver el detalle de un fallo, lanza la prueba suelta.
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';

const full = process.argv.includes('--full');
const sim = (t, rivals, laps, car, env = {}) => ({ name: `racesim ${t} ${car}`, args: ['tests/racesim.mjs', t, rivals, laps, car], env, kind: 'race' });
const jobs = [
  { name: 'economy', args: ['tests/economy.mjs'], kind: 'eco' },
  { name: 'overlap', args: ['tests/overlap.mjs', 'salon', 'super', 'jardin', 'museo', 'muelle', 'parque', 'cocina', 'garaje'], kind: 'overlap' },
  ...['salon', 'super', 'jardin', 'museo', 'muelle', 'parque'].map((t) => sim(t, 3, 2, 'pulga')),
  sim('cocina', 3, 2, 'patin'), sim('garaje', 3, 2, 'patin'),
  sim('senda', 3, 1, 'cabra', { TMAX: '600' }),
  ...(full ? [sim('salon:rev', 3, 2, 'pulga'), sim('senda:rev', 3, 1, 'cabra', { TMAX: '600' }), sim('volcan', 1, 1, 'cabra', { TMAX: '1200' })] : []),
];

function run(j) {
  return new Promise((res) => {
    const t0 = Date.now();
    const p = spawn(process.execPath, j.args, { env: { ...process.env, ...j.env } });
    let out = '';
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
    p.on('close', (code) => {
      const s = ((Date.now() - t0) / 1000).toFixed(0) + 's';
      let ok = code === 0, info = '';
      if (j.kind === 'eco') ok = ok && /✓/.test(out);
      if (j.kind === 'overlap') { const bad = out.split('\n').filter((l) => /❌/.test(l)); ok = ok && !bad.length; info = bad.map((l) => l.split(':')[0]).join(' '); }
      if (j.kind === 'race') {
        const rows = out.split('\n').filter((l) => / fin=/.test(l));
        const nf = rows.filter((l) => /fin=false/.test(l)).length, resp = rows.reduce((a, l) => a + +(l.match(/resp=(\d+)/)?.[1] || 0), 0);
        ok = ok && rows.length > 0 && nf === 0;
        info = rows.length ? `${rows.length - nf}/${rows.length} terminan, recolocaciones ${resp}` : 'sin resultados';
      }
      if (!ok && !info) info = out.trim().split('\n').slice(-2).join(' | ').slice(0, 200);
      res({ ok, line: `${ok ? '✓' : '✗'} ${j.name} ${info} (${s})` });
    });
  });
}

const N = Math.max(1, cpus().length), queue = [...jobs], results = [];
await Promise.all(Array.from({ length: N }, async () => { while (queue.length) { const j = queue.shift(); const r = await run(j); console.log(r.line); results.push(r); } }));
const fails = results.filter((r) => !r.ok).length;
console.log(fails ? `✗ ${fails} prueba(s) fallan` : `✓ todo bien (${results.length} pruebas)`);
process.exit(fails ? 1 : 0);
