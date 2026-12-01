global.window={};require('../../data.js');const DEX=window.DEX;
const src=require('fs').readFileSync('../../app.js','utf8');
const a=src.indexOf('  // Serebii PokéArth'),b=src.indexOf('  function esc(');
const state={};eval(src.slice(a,b).replace(/var parts[\s\S]*$/,'}'));// only need helpers
const GENS=Object.keys(DEX);
const NUM={};GENS.forEach(g=>DEX[g].rows.concat(DEX[g].unob).forEach(r=>NUM[r[1]]=+r[0]));
const RE=new RegExp("(?:^|[^\\w])("+Object.keys(NUM).sort((x,y)=>y.length-x.length).map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")(?![\\w])");
const V={3:{Emerald:"emerald",Ruby:"ruby",Sapphire:"sapphire"},4:{Platinum:"platinum",Diamond:"diamond",Pearl:"pearl",Any:"platinum"},
5:{"Black 2":"black-2",Black:"black",White:"white",Any:"black-2"},6:{X:"x",Y:"y"},7:{US:"ultra-sun",UM:"ultra-moon"},
8:{Sword:"sword",Shield:"shield","2nd profile":"sword"}};
function version(g,cart){if(!V[g]||/^(LA|SV)$/.test(cart))return null;let c=cart.split("→")[0].trim();
 const keys=Object.keys(V[g]).sort((x,y)=>y.length-x.length);
 for(const k of keys){const re=new RegExp("(^|[^\\w])"+k.replace(/ /g,"\\s")+"(?![\\w])");if(re.test(c))return V[g][k];}
 return null;}
function places(where){
 const out=[];const add=n=>{if(n&&!out.includes(n))out.push(n)};
 const w=where.replace(/–/g,"-");
 for(const m of w.matchAll(/\bRoutes? ((?:\d+\s*(?:[\/,-]|and|&)?\s*)+)/g)){
  const s=m[1];const rng=s.match(/^(\d+)\s*-\s*(\d+)/);
  if(rng&&+rng[2]-+rng[1]<10)for(let i=+rng[1];i<=+rng[2];i++)add("Route "+i);
  else for(const d of s.match(/\d+/g))add("Route "+d);}
 const parts=w.split(/[;(),]| \/ | or |—|→|:/).map(s=>s.trim());
 for(const p of parts){if(/\bRoutes? \d/.test(p))continue;const n=placeName(p);if(n&&!/^Route \d/.test(n))add(n.replace(/ Area One$/,""));}
 return out;}
const rows=[];const nov={};
for(const g of GENS){for(const r of DEX[g].rows){const v=version(g,r[5]||"");if(!v){nov[g+" "+r[5]]=1;continue;}
 const m=RE.exec(r[3]||"");const sp=m?NUM[m[1]]:+r[0];const pl=places(r[4]||"");if(!pl.length)continue;
 rows.push([g,[r[0],r[1],r[2],r[3]].join("|"),sp,v,pl]);}}
console.error("rows",rows.length,"no version:",Object.keys(nov).join("; "));
const species=[...new Set(rows.map(r=>r[2]))];console.error("species",species.length);
// compact: group by (sp,v,places)
const key={};rows.forEach(r=>{const k=r[2]+"#"+r[3]+"#"+r[4].join("~");(key[k]=key[k]||[]).push(r[1])});
console.error("unique queries",Object.keys(key).length);
require('fs').writeFileSync('queries.json',JSON.stringify(Object.keys(key)));
require('fs').writeFileSync('rowmap.json',JSON.stringify(key));
