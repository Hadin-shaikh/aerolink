import {spawn} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
const sites=JSON.parse(readFileSync('scripts/sites.json'));
const server='vendor/agentic-web/skills/agentify-website/scripts/serve_site.mjs';
for(const [name,s] of Object.entries(sites)){
  if(!existsSync(`dist/${name}/index.html`)){console.log(`skip ${name}: not built yet`);continue;}
  spawn('node',[server,`dist/${name}`,'--port',String(s.port)],{stdio:'inherit'});
}
