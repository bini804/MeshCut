const test = require('node:test');
const assert = require('node:assert/strict');
const {solve}=require('./engine.js');
const links='S A 12\nS B 10\nA C 8\nA D 3\nB D 7\nC T 9\nD T 12';
test('cut certifies maximum',()=>{
  const r=solve(links);
  assert.equal(r.total,18);
  assert.equal(r.capacity,r.total);
  assert.deepEqual(r.cut,[2,3,4]);
});
test('disconnected sink',()=>assert.equal(solve('S X 5\nY T 4').total,0));
test('reverse arcs undo greedy routing',()=>{
  const r=solve('S A 1\nS B 1\nA C 1\nA D 1\nB C 1\nC T 1\nD T 1');
  assert.equal(r.total,2);
  assert.ok(r.frames[2].path.some(a=>a.dir===-1));
});
test('parallel directions stay separate',()=>assert.deepEqual(solve('S T 7\nT S 4').frames[1].flow,[7,0]));
test('custom terminals',()=>assert.equal(solve('x y 9','x','y').total,9));
test('rejects duplicate, loop and malformed links',()=>{
  for(const s of ['S T 1\nS T 2','S S 1','S T 0','S T 1.5','S A 3']) assert.throws(()=>solve(s));
});
test('capacity and flow conservation at every step',()=>{
  const r=solve(links);
  for(const f of r.frames) {
    const net=new Map(r.nodes.map(v=>[v,0]));
    r.edges.forEach(({from,to,capacity},i)=>{
      assert.ok(f.flow[i]>=0&&f.flow[i]<=capacity);
      net.set(from,net.get(from)-f.flow[i]);
      net.set(to,net.get(to)+f.flow[i]);
    });
    for(const [v,n] of net) assert.equal(n,v==='S'?0-f.total:v==='T'?f.total:0);
  }
});
test('all tiny networks agree with exhaustive cuts',()=>{
  for(let mask=0;mask<64;mask++) {
    const pairs=['S A','S B','A B','B A','A T','B T'];
    const links=pairs.map((p,i)=>p+' '+(1+((mask>>i)&1))).join('\n');
    const r=solve(links);
    const costs=['S','SA','SB','SAB'].map(set=>r.edges.reduce((sum,e)=>
      sum+(set.includes(e.from)&&!set.includes(e.to)?e.capacity:0),0));
    assert.equal(r.total,Math.min(...costs));
  }
});
