'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const percent = n => (100*n).toFixed(1)+'%';
let report;

function metrics(stats) {
  $('metrics').innerHTML = Object.entries(stats).map(([title,number]) =>
    '<div><small>'+esc(title)+'</small><strong>'+esc(number)+'</strong></div>').join('');
}
function run(action) {
  $('notice').textContent = '';
  try {
    report = action();
    $('save').disabled = false;
  } catch (error) {
    report = null;
    $('save').disabled = true;
    $('notice').textContent = error.message+' The last results remain on screen.';
  }
}
$('save').onclick = () => {
  if (!report) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.download = document.title+'.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),2000);
};
function pending() {
  $('notice').textContent = 'Inputs changed. Run again to refresh the results.';
  $('save').disabled = true;
}
const sample = `S A 12
S B 10
A C 8
A D 3
B D 7
C T 9
D T 12`;

function layout(r) {
  // Group by shortest forward distance. Reserve outer columns for endpoints.
  const distance=new Map([[r.source,0]]);
  for(const [u,d] of distance)
    for(const edge of r.edges)
      if(edge.from===u&&!distance.has(edge.to)&&edge.to!==r.sink)
        distance.set(edge.to,d+1);
  const levels=new Map();
  for(const v of r.nodes) {
    if(v===r.sink||v===r.source) continue;
    const d=distance.get(v)||1;
    if(!levels.has(d)) levels.set(d,[]);
    levels.get(d).push(v);
  }
  const columns=[[r.source],...Array.from(levels.keys()).sort((a,b)=>a-b).map(d=>levels.get(d)),[r.sink]];
  const width=Math.max(700,columns.length*160);
  const height=Math.max(295,...columns.map(c=>c.length*108));
  const points=new Map();
  columns.forEach((col,x)=>col.forEach((id,y)=>points.set(id,
    [50+(width-100)*x/(columns.length-1),height*(y+.5)/col.length])));
  return {width,height,points};
}
function show(r,k) {
  const frame=r.frames[k],last=r.frames.length-1,final=k===last;
  const {width,height,points}=layout(r);
  const lines=[],labels=[];
  r.edges.forEach(({from,to,capacity},i)=>{
    const [x,y]=points.get(from),[u,v]=points.get(to);
    const length=Math.hypot(u-x,v-y),dx=(u-x)/length,dy=(v-y)/length;
    const shift=r.edges.some(e=>e.from===to&&e.to===from)?14:0;
    const color=final?(r.cut.includes(i)?'#bf382e':'#536985'):
      (frame.path.some(a=>a.id===i)?'#008875':'#8a9db3');
    const p=x-dy*shift,q=y+dx*shift,tx=p+dx*(length-31),ty=q+dy*(length-31);
    lines.push('<path stroke="'+color+'" stroke-width="3" d="M'+p+' '+q+'L'+tx+' '+ty+'"/>'+
      '<path fill="'+color+'" transform="translate('+tx+' '+ty+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')" d="M0 0L-12 -6V6Z"/>');
    labels.push('<g transform="translate('+(p+dx*length*.5)+' '+(q+dy*length*.5)+')"><rect x="-34" y="-14" width="68" height="28" rx="7" fill="white" stroke="'+color+'"/><text fill="'+color+'" y="5">'+frame.flow[i]+'/'+capacity+'</text></g>');
  });
  const nodes=Array.from(points,([id,[x,y]])=>'<g transform="translate('+x+' '+y+')"><circle r="29" fill="'+
    (final&&r.reachable.includes(id)?'#006d65':'#233553')+'"/><text fill="white" font-size="'+(id.length>4?11:16)+'" y="5">'+id+'</text></g>');
  $('plot').innerHTML='<svg style="min-width:'+width*.8+'px" viewBox="0 0 '+width+' '+height+'" text-anchor="middle" font-weight="bold" font-size="14">'+lines.concat(labels,nodes).join('')+'</svg>';
  $('status').textContent=frame.total+' units routed';
  $('step').textContent='Step '+k+' of '+last;
  $('prev').disabled=k===0;
  $('next').disabled=final;
  $('slider').max=last;
  $('slider').value=k;
  const route=frame.path.map(a=>a.from).concat(r.sink).join(' → ');
  const cut=r.cut.map(i=>r.edges[i].from+' → '+r.edges[i].to).join('   ·   ');
  $('detail').innerHTML='<b>'+(final?'Minimum cut · '+(cut||'No route'):k?'Augmenting path':'Initial network')+'</b><p>'+
    (k?route+' adds '+frame.gain+' units. ':'')+(final?'Cut capacity equals maximum flow.':'Use Next to replay the search.')+'</p>';
  $('links').innerHTML='<table><tr><th>Link</th><th>Flow</th><th>Remaining</th><th>Used</th></tr>'+
    r.edges.map((e,i)=>'<tr><td>'+e.from+' → '+e.to+'</td><td>'+frame.flow[i]+'</td><td>'+(e.capacity-frame.flow[i])+'</td><td>'+percent(frame.flow[i]/e.capacity)+'</td></tr>').join('')+'</table>';
}
$('go').onclick=()=>run(()=>{
  const r=solve($('data').value,$('src').value.trim(),$('dst').value.trim());
  metrics({'Max flow':r.total,'Cut capacity':r.capacity,'Paths added':r.frames.length-1});
  show(r,r.frames.length-1);
  return r;
});
$('slider').oninput=()=>{if(report) show(report,+$('slider').value);};
$('prev').onclick=()=>{if(report) show(report,+$('slider').value-1);};
$('next').onclick=()=>{if(report) show(report,+$('slider').value+1);};
for(const id of ['src','dst','data']) $(id).oninput=pending;
$('reset').onclick=()=>{
  $('data').value=sample;
  $('src').value='S';
  $('dst').value='T';
  $('go').click();
};
$('reset').click();
