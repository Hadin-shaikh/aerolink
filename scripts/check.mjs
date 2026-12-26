import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const sites=JSON.parse(readFileSync('scripts/sites.json')), s=sites[process.argv[2]];
if(!s){console.error('Use: node scripts/check.mjs hub|airline_a|airline_b|airline_c|airport|directory');process.exit(1);}
const args=s.live?[s.live]:[`http://localhost:${s.port}/`,'--local-site'];
process.exit(spawnSync('node',['vendor/agentic-web/conformance/check_site.mjs',...args],{stdio:'inherit'}).status??1);
