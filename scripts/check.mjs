import assert from 'node:assert/strict';
import {readFile,readdir,stat,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'dist');
const papers=JSON.parse((await readFile(path.join(root,'content/publications.json'),'utf8')).replace(/^\uFEFF/,''));
const profile=JSON.parse(await readFile(path.join(root,'content/profile.json'),'utf8'));
const journals=JSON.parse(await readFile(path.join(root,'content/journals.json'),'utf8'));
const topicIds=profile.topics.map(t=>t.id);
assert.equal(profile.featuredPapers.length,6,'Expected six homepage publications');
assert.equal(new Set(profile.featuredPapers).size,6);
assert.deepEqual([...profile.featuredPapers].sort(),papers.filter(p=>p.featured).map(p=>p.id).sort());
assert.equal(new Set(papers.map(p=>p.doi.toLowerCase())).size,papers.length,'Duplicate DOIs');
assert.equal(new Set(papers.map(p=>p.id)).size,papers.length,'Duplicate paper IDs');
for(const p of papers){for(const key of ['id','title','authors','year','journal','doi','citation','role'])assert.ok(p[key],`Missing ${key}`);assert.match(p.doi,/^10\.\d{4,9}\/\S+$/);assert.ok(['lead','collaborator'].includes(p.role));assert.ok(Number.isInteger(p.year));}
for(const p of papers){
  assert.equal(p.topics?.length,1,`Expected one primary topic: ${p.id}`);
  assert.ok(p.topics.every(t=>topicIds.includes(t)),`Unknown topic: ${p.id}`);
  if (p.role==='lead') {
    const authorship = /(?:Liu, Z\.|刘志涛)#/.test(p.authors) ? 'cofirst'
      : /(?:Liu, Z\.|刘志涛)\*/.test(p.authors) ? 'corresponding'
      : /^(?:Liu, Z\.|刘志涛)/.test(p.authors) ? 'first' : null;
    assert.ok(authorship && p.authorship===authorship, 'Verify lead author credit: '+p.id);
  } else assert.ok(!p.authorship);
  for(const id of Object.values(p.editions ?? {})){
    const alternate=papers.find(other=>other.id===id);
    assert.ok(alternate && alternate.topics[0]===p.topics[0], 'Invalid alternate edition: '+id);
  }
  const journal=journals[p.journal];assert.ok(journal,`Missing journal metadata: ${p.journal}`);
  if(journal.language==='en'){
    if(journal.impactFactor?.value!=null)assert.ok(journal.impactFactor.source,`Unsourced IF: ${p.journal}`);
    for(const q of journal.quartiles||[]){assert.match(q.quartile,/^Q[1-4]$/);assert.ok(q.category&&q.year&&q.source,`Incomplete JCR data: ${p.journal}`);}
    if(journal.naturePortfolio)assert.ok(journal.natureSource,`Unsourced Nature claim: ${p.journal}`);
  }else{assert.equal(journal.language,'zh');for(const idx of journal.indexes||[])assert.ok(idx.name&&idx.status&&idx.source,`Incomplete indexing: ${p.journal}`);}
}
for(const topic of profile.topics){
  assert.equal(topic.papers.length,2,`Expected two featured papers: ${topic.id}`);
  assert.equal(new Set(topic.papers).size,2);
  for(const doi of topic.papers)assert.ok(papers.find(p=>p.doi===doi)?.topics.includes(topic.id));
}
async function walk(dir){const result=[];for(const name of await readdir(dir)){const file=path.join(dir,name);if((await stat(file)).isDirectory())result.push(...await walk(file));else result.push(file);}return result;}
const files=await walk(out);let linkCount=0;
for(const file of files){
  if(!['.html','.css','.js','.md','.txt','.xml'].includes(path.extname(file)))continue;
  const content=await readFile(file,'utf8');
  assert.ok(!/15626099441|liuzht7@foxmail\.com|C:\\Users|待补充确认|42601369/.test(content),`Private or unconfirmed content leaked: ${file}`);
  if(!file.endsWith('.html'))continue;
  assert.ok(!content.includes('resources.html'),'Retired page is still linked');
  assert.ok(!/官网收录说明|publisher listing/.test(content),'Removed indexing suffix returned');
  assert.match(content,/<html lang="(?:en|zh-CN)"/);
  if(path.basename(file)!=='404.html'){
    const zh=path.basename(path.dirname(file))==='zh';
    const footer=content.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1] ?? '';
    assert.ok(footer.includes(`© ${profile.updated.slice(0,4)} ${profile.name[zh?'zh':'en']}`),`Missing copyright owner: ${file}`);
    assert.ok(footer.includes(zh?'本站原创内容保留所有权利。':'All rights reserved for original website content.'),`Missing original content notice: ${file}`);
    assert.ok(footer.includes(zh?'论文及科研图件的使用须遵循原出版物的许可协议。':'Publications and research figures are subject to their respective licensing terms.'),`Missing publication license notice: ${file}`);
  }
  const ids=[...content.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,`Duplicate IDs: ${file}`);
  for(const match of content.matchAll(/(?:href|src)="([^"]+)"/g)){
    const href=match[1];if(/^(https?:|mailto:|data:)/.test(href))continue;
    const [ref,anchor]=href.split('#');
    let target=ref.startsWith('/')?path.join(out,ref):path.resolve(path.dirname(file),ref||path.basename(file));
    if(ref.endsWith('/'))target=path.join(target,'index.html');
    assert.ok(target===out||target.startsWith(out+path.sep),'Path outside public folder');
    await access(target);
    if(anchor)assert.ok((await readFile(target,'utf8')).includes(`id="${anchor}"`),`Broken anchor: ${file} -> ${href}`);
    linkCount++;
  }
}
for(const locale of ['','zh/']){
  const lang=locale?'zh':'en';
  const expectedEdition=p=>p.editions?.[lang] ?? p.id;
  const html=await readFile(path.join(out,locale,'publications.html'),'utf8');
  assert.equal((html.match(/class="pub"/g)||[]).length,papers.length);
  for(const p of papers)assert.ok(html.includes(`id="${p.id}"`));
  assert.equal((html.match(/class="journal-metrics"/g)||[]).length,papers.length);
  const leadArticles=[...html.matchAll(/<article class="pub"[\s\S]*?<\/article>/g)].map(m=>m[0]).filter(a=>a.includes('data-role="lead"'));
  const counts=[papers.length,leadArticles.length,leadArticles.filter(a=>a.includes('>JCR Q1 ·')).length,leadArticles.filter(a=>a.includes('>北大中文核心')).length];
  const summary=html.split('class="publication-summary"')[1].split('</section>')[0];
  const displayed=[...summary.matchAll(/<strong>(\d+)/g)].map(m=>Number(m[1]));
  assert.deepEqual(displayed,counts,'Summary counts must match the displayed bibliography and author-role subset');
  for (const p of papers) {
    const article=html.split(`id="${p.id}"`)[1].split('</article>')[0];
    assert.ok(article.includes('data-topic="'+p.topics[0]+'"') && article.includes('data-role="'+p.role+'"'),'Incorrect filters: '+p.id);
    const quartiles=journals[p.journal].quartiles;
    if (quartiles?.length) {
      const year=Math.max(...quartiles.map(q=>Number(q.year)));
      const best=Math.min(...quartiles.filter(q=>Number(q.year)===year).map(q=>Number(q.quartile.slice(1))));
      const badges=[...article.matchAll(/>JCR (Q[1-4]) · (\d{4})<\/a>/g)];
      assert.equal(badges.length,1,`Expected one JCR badge: ${p.id}`);
      assert.equal(badges[0][1],`Q${best}`);
      assert.equal(Number(badges[0][2]),year);
    }
  }
  const cofirst=html.split('id="p03"')[1].split('</article>')[0];
  assert.ok(cofirst.includes('<strong>Liu, Z.</strong>#, Huang, S.#'),'Missing co-first author markers');
  const research=await readFile(path.join(out,locale,'research.html'),'utf8');
  assert.ok(!research.includes('class="grant-grid"'),'Funding belongs on About');
  assert.equal((research.match(/data-paper=/g)||[]).length,papers.length,'Each paper appears once on Research');
  assert.equal((research.match(/<details class="more-papers">/g)||[]).length,3);
  assert.ok(!/<details[^>]*\bopen\b/.test(research),'Extra publications must start collapsed');
  for(const [i,topic] of profile.topics.entries()){
    const section=research.split(`id="topic-${i+1}"`)[1].split('</section>')[0];
    const expected=papers.filter(p=>p.topics.includes(topic.id)).map(p=>p.id).sort();
    const actual=[...section.matchAll(/data-paper="([^"]+)"/g)].map(m=>m[1]).sort();
    assert.deepEqual(actual,expected,`Missing/duplicate related papers: ${locale}${topic.id}`);
    assert.equal((section.split('<details')[0].match(/data-paper=/g)||[]).length,2);
    const primary=[...section.split('<details')[0].matchAll(/data-paper="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(primary.sort(),topic.papers.map(doi=>expectedEdition(papers.find(p=>p.doi===doi))).sort(),'Incorrect primary editions: '+locale+topic.id);
    const entries=[...section.matchAll(/data-paper="([^"]+)" data-role="([^"]+)"/g)];
    assert.equal(entries.length,expected.length,'Missing role labels');
    let seenCollaborator=false;
    for(const [,id,role] of entries){
      assert.equal(role,papers.find(p=>p.id===id).role);
      if(role==='collaborator')seenCollaborator=true;
      else assert.ok(!seenCollaborator,`Lead paper after collaborator: ${topic.id}/${id}`);
    }
    assert.equal((section.match(/class="contribution"/g)||[]).length,expected.length);
  }
  const about=await readFile(path.join(out,locale,'about.html'),'utf8');
  assert.ok(about.includes(locale?'国家自然科学基金青年项目（C）':'Young Scientists Fund (Category C)'));
  assert.ok(about.includes(locale?'2027年启动':'Starts in 2027'));
  assert.equal((about.match(/class="grant"/g)||[]).length,profile.grants.length);
  assert.ok(about.indexOf('id="funding"')<about.indexOf(locale?'<h2>部分荣誉</h2>':'<h2>Selected honours</h2>'),'Funding precedes honours');
  const home=await readFile(path.join(out,locale,'index.html'),'utf8');
  assert.equal((home.match(/class="feature"/g)||[]).length,6);
  const featured=home.split('class="featured"')[1].split('</section>')[0];
  const cards=featured.split('<article class="feature">').slice(1);
  for(const [i,baseId] of profile.featuredPapers.entries()){
    const id=expectedEdition(papers.find(p=>p.id===baseId));
    const paper=papers.find(p=>p.id===id);
    assert.ok(paper.highlight?.[lang] && paper.figure?.[lang],'Missing localized highlight or caption: '+id);
    assert.ok(cards[i].includes(paper.doi),'Homepage publication order must match profile');
    const folder=(locale?'../':'')+'assets/figures/';
    const {file,preview=file}=paper.figure;
    const img=cards[i].match(/<img [^>]+>/)?.[0] || '';
    assert.ok(img.includes('src="'+folder+preview+'"') && cards[i].includes('href="'+folder+file+'"'),'Mismatched preview or enlarged figure: '+id);
    if(preview!==file){
      const candidates=[740,1110].map(w=>folder+id+'-'+w+'.webp '+w+'w').join(', ');
      assert.ok(img.includes(' sizes="') && img.includes(' '+(i?'data-':'')+'srcset="'+candidates+'"'),'Incorrect responsive sources: '+id);
      if(i===0){
        assert.ok(img.includes(' src="') && !img.includes('hidden') && !img.includes('loading="lazy"'),'First preview must load immediately');
      }else{
        assert.ok(img.includes(' data-src="') && !/\s(src|srcset)=/.test(img),'Deferred image would load early: '+id);
        assert.ok(cards[i].includes('<noscript><img src="'+folder+preview+'"'),'Missing scriptless preview: '+id);
      }
      const dir=path.join(out,'assets','figures');
      let limit=(await stat(path.join(dir,file))).size;
      for(const size of [null,1110,740]){
        const name=size ? id+'-'+size+'.webp' : preview;
        const bytes=await readFile(path.join(dir,name));
        assert.ok(bytes.length<limit,'Preview does not reduce payload: '+name);
        limit=bytes.length;
        assert.equal(bytes.toString('ascii',8,12),'WEBP');
        const lossless=bytes.toString('ascii',12,16)==='VP8L';
        const width=lossless ? (bytes.readUInt16LE(21)&0x3fff)+1 : bytes.readUInt16LE(26)&0x3fff;
        const height=lossless ? ((bytes.readUInt32LE(21)>>>14)&0x3fff)+1 : bytes.readUInt16LE(28)&0x3fff;
        if(size)assert.equal(width,size,'Incorrect srcset width: '+name);
        assert.ok(width>0 && width*20===height*37,'Expected a 1.85:1 preview: '+name);
      }
    }
    assert.ok(!cards[i].includes('undefined'),'Missing homepage metadata: '+id);
  }
  const coupling=cards.find(card=>card.includes(locale?'10.1360/SSTe-2025-0278':'10.1007/s11430-025-1844-7'));
  assert.ok(coupling?.includes(locale?'《中国科学：地球科学》':'Science China Earth Sciences'));
  assert.ok(coupling.includes(locale?'北大中文核心':'JCR Q1') && !coupling.includes(locale?'JCR Q':'北大中文核心'));
  for(const topic of profile.topics)assert.ok(home.includes(topic.title[locale?'zh':'en'].replaceAll('&','&amp;')),'Home and Research share topic names');
  assert.ok(about.includes(locale?'<h1>关于我</h1>':'<h1>About me</h1>'));
  assert.ok(!/Download public CV|下载公开版简历|根据2026年9月个人简历记录|as recorded in my September 2026 CV/.test(about));
  if(locale)assert.ok(!about.includes('表扬'));
  assert.ok(about.includes('class="contact-card"'),'Contact card must remain');
  assert.ok(!/portrait|点击查看照片|Click to view photos|<img\b/.test(about),'Photo section must not be published');
  await assert.rejects(access(path.join(out,locale,'resources.html')));
}
for(const asset of ['portrait.js','images/avatar.png','images/masked-dog.png','images/zhitao-liu.jpg']) await assert.rejects(access(path.join(out,'assets',asset)));
console.log(`PASS: ${papers.length} publication records; ${files.filter(f=>f.endsWith('.html')).length} HTML pages; ${linkCount} local links/anchors; public-content checks.`);
