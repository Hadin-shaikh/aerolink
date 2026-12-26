import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
const mode=process.argv[2];
if(!['live','local'].includes(mode)){console.error('Use: node scripts/urls.mjs live|local');process.exit(1);}
const sites=Object.values(JSON.parse(readFileSync('scripts/sites.json')));
if(sites.some(s=>!s.live)){console.error('Fill in all live URLs in scripts/sites.json first.');process.exit(1);}
const pairs=sites.map(s=>[`http://localhost:${s.port}`,s.live.replace(/\/$/,'')]);
let n=0;
(function walk(dir){
  for(const e of readdirSync(dir,{withFileTypes:true})){
    const p=join(dir,e.name);
    if(e.isDirectory()){if(e.name!=='runtime')walk(p);continue;}
    if(!/\.(hocon|json|js|html)$/.test(e.name))continue;
    const old=readFileSync(p,'utf8');let t=old;
    for(const [a,b] of pairs)t=mode==='live'?t.replaceAll(a,b):t.replaceAll(b,a);
    if(t!==old){writeFileSync(p,t);n++;console.log('updated',p);}
  }
})('dist');
console.log(n+' files. Run check.mjs on each site.');
