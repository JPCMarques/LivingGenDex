global.window={};require(__dirname+"/../../data.js");require(__dirname+"/../../travel.js");
const used={};for(const g in window.DEX){const T=window.TRAVEL[g],M={};for(const k in T.mon)k.split(", ").forEach(n=>M[n]=k);
for(const r of window.DEX[g].rows){let k=M[r[1]];if(k){used[g+k+"/"+r[1]]=1;continue}
k=r[4] in T.where?r[4]:Object.keys(T.where).find(x=>x.endsWith("*")&&r[4].startsWith(x.slice(0,-1)));if(k)used[g+k]=1;else console.log("MISSING",g,r[1],"|",r[4])}
for(const k in T.mon)k.split(", ").forEach(n=>{if(!used[g+k+"/"+n])console.log("unused mon",g,n)});for(const k in T.where)if(!used[g+k])console.log("unused where",g,k)}
