import fs from 'node:fs';
import path from 'node:path';
const root=process.env.PROFILE_ROOT||process.cwd();
const headers={'User-Agent':'ouma-bg-profile','Accept':'application/vnd.github+json'};
if(process.env.GITHUB_TOKEN)headers.Authorization=`Bearer ${process.env.GITHUB_TOKEN}`;
async function api(route){const r=await fetch(`https://api.github.com/${route}`,{headers,signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error(`GitHub API ${r.status}`);return r.json();}
const repos=(await api('users/ouma-bg/repos?per_page=100&type=owner')).filter(r=>!r.private&&!r.fork);
const languageBytes={};
for(const repo of repos){const languages=await api(`repos/ouma-bg/${repo.name}/languages`);for(const [name,bytes] of Object.entries(languages))languageBytes[name]=(languageBytes[name]||0)+bytes;}
const stars=repos.reduce((n,r)=>n+r.stargazers_count,0),forks=repos.reduce((n,r)=>n+r.forks_count,0),date=new Date().toISOString().slice(0,10);
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');
const top=Object.entries(languageBytes).sort((a,b)=>b[1]-a[1]).slice(0,5),total=Object.values(languageBytes).reduce((a,b)=>a+b,0);
for(const dark of [false,true]){const bg=dark?'#2B2220':'#fffdf9',ink=dark?'#F5F0E9':'#352722',muted=dark?'#C9BDB7':'#786963',line=dark?'#765451':'#e9b5b4',accent=dark?'#CE888C':'#aa555e',suffix=dark?'dark':'light';
const head=title=>`<svg xmlns="http://www.w3.org/2000/svg" width="520" height="205" viewBox="0 0 520 205"><rect x="1" y="1" width="518" height="203" rx="18" fill="${bg}" stroke="${line}"/><g font-family="Inter,Segoe UI,Arial,sans-serif"><text x="25" y="39" fill="${ink}" font-size="19" font-weight="650">${title}</text>`;
const end=`<text x="25" y="186" fill="${muted}" font-size="11">Public repositories · GitHub API · ${date}</text></g></svg>`;
const stats=head('GitHub at a glance')+[[repos.length,'Repositories'],[stars,'Stars'],[forks,'Forks']].map(([n,label],i)=>`<text x="${28+i*166}" y="105" font-size="40" font-weight="700" fill="${accent}">${n}</text><text x="${28+i*166}" y="133" font-size="14" fill="${muted}">${label}</text>`).join('')+end;
const colors=['#cf797e','#b1857b','#e4aaa8','#7a8f8c','#b199aa'];
let cursor=25;const bars=top.map(([name,n],i)=>{const w=470*n/total;const out=`<rect x="${cursor}" y="61" width="${w}" height="12" fill="${colors[i]}"/>`;cursor+=w;return out;}).join('');
const languages=head('Languages in public repositories')+bars+top.map(([name,n],i)=>`<circle cx="${30+(i%2)*245}" cy="${99+Math.floor(i/2)*25}" r="4" fill="${colors[i]}"/><text x="${42+(i%2)*245}" y="${104+Math.floor(i/2)*25}" fill="${muted}" font-size="13">${escape(name)} · ${(n/total*100).toFixed(1)}%</text>`).join('')+end;
fs.mkdirSync(path.join(root,'assets'),{recursive:true});fs.writeFileSync(path.join(root,`assets/stats-${suffix}.svg`),stats);fs.writeFileSync(path.join(root,`assets/languages-${suffix}.svg`),languages);}
fs.writeFileSync(path.join(root,'assets/stats-data.json'),JSON.stringify({updated:date,publicRepositories:repos.length,stars,forks,languages:languageBytes},null,2)+'\n');
console.log(`Updated public GitHub statistics (${date}).`);
