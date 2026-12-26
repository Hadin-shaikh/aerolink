import { cpSync, copyFileSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const SITES = [
  { name: 'airline_a', network: 'air_a_desk' },
  { name: 'airline_b', network: 'air_b_desk' },
  { name: 'airline_c', network: 'air_c_desk' },
  { name: 'airport', network: 'airport_desk' },
  { name: 'directory', network: 'aviation_directory' },
  { name: 'hub', network: 'aerolink_hub' },
];

const RUNTIME_SRC = 'vendor/agentic-web/skills/agentify-website/runtime';
const BUILD_SCRIPT = 'vendor/agentic-web/skills/agentify-website/scripts/build_network.mjs';

if (!existsSync(RUNTIME_SRC)) {
  console.error('Missing vendor/agentic-web. Run: node scripts/setup.mjs');
  process.exit(1);
}

for (const { name, network } of SITES) {
  const out = `dist/${name}`;
  console.log(`\n=== Building ${name} (${network}) -> ${out} ===`);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(name, out, { recursive: true });
  copyFileSync('shared/theme.css', `${out}/theme.css`);
  copyFileSync('shared/editorial.css', `${out}/editorial.css`);
  copyFileSync('shared/india_flight_engine.js', `${out}/india_flight_engine.js`);
  copyFileSync('shared/india_map_widget.js', `${out}/india_map_widget.js`);
  copyFileSync('shared/airline_ui.js', `${out}/airline_ui.js`);
  cpSync('shared/assets', `${out}/shared_assets`, { recursive: true });
  if (name === 'airline_a' || name === 'airline_b' || name === 'airline_c') {
    copyFileSync('shared/airline-kit/aerolink-airlines-ui-v2.css', `${out}/aerolink-airlines-ui-v2.css`);
    copyFileSync('shared/airline_kit_app.js', `${out}/airline_kit_app.js`);
  }
  if (name === 'directory') {
    copyFileSync('airline_a/assets/aircraft_aira.png', `${out}/shared_assets/aircraft_aira.png`);
    copyFileSync('airline_b/assets/aircraft_airb.png', `${out}/shared_assets/aircraft_airb.png`);
    copyFileSync('airline_c/assets/aircraft_airc.png', `${out}/shared_assets/aircraft_airc.png`);
  }
  copyFileSync('shared/_headers', `${out}/_headers`);
  cpSync(RUNTIME_SRC, `${out}/runtime`, { recursive: true });

  const buildRes = spawnSync(
    'node',
    [BUILD_SCRIPT, `${out}/${network}.hocon`, '--manifest', `${out}/agent-manifest.json`],
    { stdio: 'inherit' }
  );
  if (buildRes.status !== 0) {
    console.error(`Build failed for ${name}`);
    process.exit(buildRes.status ?? 1);
  }
  const res = spawnSync(
    'node',
    [BUILD_SCRIPT, `${out}/${network}.hocon`, '--manifest', `${out}/agent-manifest.json`, '--check'],
    { stdio: 'inherit' }
  );
  if (res.status !== 0) {
    console.error(`Build/check failed for ${name}`);
    process.exit(res.status ?? 1);
  }
}

console.log(`\nAll ${SITES.length} sites built cleanly into dist/!`);
