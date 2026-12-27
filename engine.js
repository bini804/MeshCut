'use strict';
// Directed edges retain their input order so paths are reproducible.
function parse(text) {
  const lines=text.trim().split(/\n/).filter(row=>row.trim());
  if(!lines.length || lines.length>40) throw Error('Enter 1–40 directed links.');
  const seen=new Set();
  return lines.map((line,i)=>{
    const [from,to,n,...extra]=line.trim().split(/\s+/);
    const valid=s=>typeof s==='string' && /^[A-Za-z0-9_-]{1,6}$/.test(s);
    if(!valid(from)||!valid(to)||from===to||extra.length||!/^\d+$/.test(n)||+n<1||+n>999)
      throw Error('Check link '+(i+1)+'. Use two distinct short IDs and capacity 1–999.');
    const key=from+' '+to;
    if(seen.has(key)) throw Error('Combine duplicate links for '+key+'.');
    seen.add(key);
    return {from,to,capacity:+n};
  });
}

function solve(text,source='S',sink='T') {
  const edges=parse(text);
  const nodes=Array.from(new Set(edges.flatMap(e=>[e.from,e.to])));
  if(nodes.length>12 || source===sink || !nodes.includes(source)||!nodes.includes(sink))
    throw Error('Use at most 12 nodes and two distinct endpoints in the network.');
  const outgoing=new Map(nodes.map(v=>[v,[]]));
  edges.forEach(({from,to},id)=>{
    outgoing.get(from).push({id,to,dir:1});
    outgoing.get(to).push({id,to:from,dir:-1});
  });
  const flow=edges.map(()=>0);
  const residual=a=>a.dir===1?edges[a.id].capacity-flow[a.id]:flow[a.id];
  const frames=[{total:0,flow:flow.slice(),path:[],gain:0}];
  let total=0;
  while(true) {
    // Breadth-first search on the residual graph (Edmonds–Karp).
    const queue=[source],prev=new Map([[source,null]]);
    for(const v of queue) {
      for(const a of outgoing.get(v)) {
        if(prev.has(a.to)||residual(a)<=0) continue;
        prev.set(a.to,{...a,from:v});
        queue.push(a.to);
      }
    }
    if(!prev.has(sink)) {
      const cut=[];
      edges.forEach((e,i)=>{if(prev.has(e.from)&&!prev.has(e.to)) cut.push(i);});
      return {edges,nodes,source,sink,frames,total,reachable:queue,cut,
        capacity:cut.reduce((sum,i)=>sum+edges[i].capacity,0)};
    }
    const path=[];
    for(let v=sink;v!==source;v=prev.get(v).from) path.unshift(prev.get(v));
    const gain=Math.min(...path.map(residual));
    for(const a of path) flow[a.id]+=gain*a.dir;
    total+=gain;
    frames.push({total,gain,path,flow:flow.slice()});
  }
}
if(typeof module!=='undefined') module.exports={parse,solve};
