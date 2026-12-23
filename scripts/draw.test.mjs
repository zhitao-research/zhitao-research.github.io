import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../assets/draw.js',import.meta.url),'utf8');

function visit(session, lang, random) {
  const events = {};
  const nodes = {
    button: {addEventListener(type, fn) { events[type] = fn; }},
    '.eyebrow span': {}, h2: {}, '#draw-rule': {}
  };
  const card = {hidden:true, querySelector:selector=>nodes[selector], classList:{add(){}}};
  runInNewContext(script, {
    document: {documentElement:{lang}, querySelector:()=>card},
    window: {addEventListener(type,fn){ events[type]=fn; }},
    sessionStorage: {getItem:k=>session.get(k), setItem:(k,v)=>session.set(k,v)},
    Math:{floor:Math.floor,random}
  });
  assert.equal(card.hidden,false);
  return { ...events, button:nodes.button, tier:nodes['.eyebrow span'], wish:nodes.h2 };
}

test('four equal intervals, including boundaries, with no participation draw',()=>{
  const tiers=['特等奖','一等奖','二等奖','三等奖'];
  for(const [i,tier] of tiers.entries()){
    for(const value of [i/4,(i+1)/4-Number.EPSILON]){
      const page=visit(new Map(),'zh-CN',()=>value);
      page.click();
      assert.equal(page.tier.textContent,tier);
      assert.ok(page.wish.textContent);
      if(i===2)assert.match(page.wish.textContent,/基金高中/);
    }
  }
});

test('one result survives double clicks, reloads, language changes and back navigation',()=>{
  const session=new Map();
  const unexpected=()=>assert.fail('unexpected second draw');
  const prior=visit(session,'en',unexpected);
  let calls=0;
  const zh=visit(session,'zh-CN',()=>{calls++;return 0.5;});
  zh.click();
  zh.click();
  assert.equal(calls,1);
  assert.equal(zh.button.disabled,true);
  assert.equal(visit(session,'zh-CN',unexpected).wish.textContent,zh.wish.textContent);
  const en=visit(session,'en',unexpected);
  assert.equal(en.tier.textContent,'Second prize');
  assert.match(en.wish.textContent,/grant/);
  prior.pageshow();
  assert.equal(prior.wish.textContent,en.wish.textContent);
  const next=visit(new Map(),'zh-CN',()=>0);
  next.click();
  assert.equal(next.tier.textContent,'特等奖');
});
