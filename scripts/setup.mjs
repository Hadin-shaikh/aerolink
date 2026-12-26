import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
if(!existsSync('vendor/agentic-web'))
  execFileSync('git',['clone','https://github.com/cognizant-ai-labs/agentic-web.git','vendor/agentic-web'],{stdio:'inherit'});
console.log('Ready. Read vendor/agentic-web/skills/agentify-website/SKILL.md');
