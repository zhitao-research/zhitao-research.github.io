import { readFile, writeFile, mkdir, copyFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { bestQuartile, publicationStats } from './publication-stats.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const readJSON = async name => JSON.parse((await readFile(path.join(root, 'content', name), 'utf8')).replace(/^\uFEFF/, ''));
const profile = await readJSON('profile.json');
const papers = await readJSON('publications.json');
const papersById = new Map(papers.map(p=>[p.id,p]));
const edition = (p,lang) => papersById.get(p.editions?.[lang] ?? p.id);
const figureFiles = new Set();
// Mirror the card widths in style.css, including the two 1px borders.
const figureSizes = '(max-width: 380px) calc(100vw - 34px), (max-width: 620px) calc(100vw - 42px), (max-width: 760px) calc(50vw - 33px), (max-width: 1040px) calc(50vw - 43px), (max-width: 1276px) calc((100vw - 158px) / 3), 373px';
const journals = await readJSON('journals.json');
const out = path.join(root, 'dist');
await mkdir(path.join(out, 'zh'), { recursive: true });
await mkdir(path.join(out, 'assets'), { recursive: true });
await mkdir(path.join(out, 'files'), { recursive: true });
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const base = 'https://zhitao-research.github.io';
const routes = ['index', 'research', 'publications', 'about'];
// Remove only the two retired, generated pages; preserve other public assets.
for (const retired of ['resources.html', 'zh/resources.html']) await rm(path.join(out, retired), { force: true });
const translations = {
  en: {
    nav: ['Home', 'Research', 'Publications', 'About'],
    skip: 'Skip to content', nameAlt: '刘志涛', language: '中文', langLabel: '切换为中文',
    site: 'Academic website', researchFocus: 'Research focus', focusTitle: 'Urban and rural settlement dynamics &amp; sustainable development',
    explore: 'Explore research', email: 'Email', selected: 'Selected publications', allPapers: 'All publications',
    about: 'About me', more: 'Background & experience', readPaper: 'Read paper',
    researchTitle: 'Research', researchIntro: 'How do changing settlement patterns affect resources, ecosystems and the sustainability of cities and rural areas?',
    funding: 'Research support', publicationsTitle: 'Publications', publicationsIntro: 'Research on settlements, ecological change and sustainability.',
    publicationNote: '* Corresponding author; # Co-first author; IF: Journal Impact Factor; JCR Q1: top 25% by Journal Impact Factor within a subject category. Only the highest quartile is shown for journals in multiple categories.',
    browseYear: 'Browse by year', collaboration: 'Other co-author',
    morePapers: 'More related publications', fewerPapers: 'Show fewer publications',
    metricsLabel: 'Journal metrics and indexing', pendingJcr: 'JCR quartile: verification pending', pendingIf: 'Impact factor: verification pending',
    aboutTitle: 'About me', aboutIntro: 'Human geography · Chinese Academy of Sciences', career: 'Education & appointments', awards: 'Selected honours', service: 'Academic service',
    serviceText: 'Journal reviewer for the following journals.', contact: 'Contact', updated: 'Content updated',
    discipline: 'Human Geography', cvTitle: 'Zhitao Liu — Public academic CV',
    copyright: '. All rights reserved for original website content.',
    publicationRights: 'Publications and research figures are subject to their respective licensing terms.'
  },
  zh: {
    nav: ['首页', '研究方向', '学术论文', '关于我'],
    skip: '跳转至正文', nameAlt: 'Zhitao Liu', language: 'EN', langLabel: 'Switch to English',
    site: '个人学术主页', researchFocus: '研究关注', focusTitle: '城乡聚落演变与可持续发展',
    explore: '了解我的研究', email: '联系我', selected: '代表性论文', allPapers: '全部论文',
    about: '关于我', more: '教育与学术经历', readPaper: '阅读论文',
    researchTitle: '研究方向', researchIntro: '从城乡聚落的空间演变出发，研究其资源环境效应与可持续发展路径。',
    funding: '科研资助', publicationsTitle: '学术论文', publicationsIntro: '围绕城乡聚落、生态环境变化与可持续发展开展研究。',
    publicationNote: '* 表示通讯作者；# 表示共同第一作者；IF 为期刊影响因子；JCR Q1 表示期刊在所属学科中的影响因子排名位于前25%（多学科期刊仅展示最高分区）。',
    browseYear: '按年份浏览', collaboration: '合作论文',
    morePapers: '展开其他相关论文', fewerPapers: '收起其他相关论文',
    metricsLabel: '期刊指标与收录', pendingJcr: 'JCR 分区待核验', pendingIf: '影响因子待核验',
    aboutTitle: '关于我', aboutIntro: '人文地理学 · 中国科学院', career: '教育与工作经历', awards: '部分荣誉', service: '学术服务',
    serviceText: '担任以下期刊审稿人。', contact: '联系我', updated: '内容更新',
    discipline: '人文地理学', cvTitle: '刘志涛｜公开版学术简历',
    copyright: '。本站原创内容保留所有权利。',
    publicationRights: '论文及科研图件的使用须遵循原出版物的许可协议。'
  }
};
const link = (href, text, cls = '') => `<a href="${esc(href)}"${cls ? ` class="${cls}"` : ''}>${esc(text)}</a>`;
const doiURL = p => `https://doi.org/${p.doi}`;
const personNames = value => esc(value).replace(/Liu, Z\.|刘志涛/g, '<strong>$&</strong>');

function journalMetrics(p, lang, t) {
  const journal = journals[p.journal];
  if (!journal) throw new Error(`Missing journal metadata: ${p.journal}`);
  const badges = [];
  const badge = (text, source, title, extra='') => source
    ? `<a class="metric ${extra}" href="${esc(source)}" title="${esc(title || text)}">${esc(text)}</a>`
    : `<span class="metric ${extra}">${esc(text)}</span>`;
  if (journal.language === 'en') {
    if (journal.naturePortfolio) badges.push(badge(lang==='zh'?'Nature 旗下期刊':'Nature Portfolio', journal.natureSource, lang==='zh'?'Nature Portfolio 旗下期刊':'A Nature Portfolio journal','nature'));
    const impact = journal.impactFactor;
    badges.push(impact?.value != null ? badge(`IF ${impact.value} · ${impact.year || (lang==='zh'?'年份待核验':'year unverified')}`, impact.source, impact.note?.[lang] || `${impact.year} Journal Impact Factor`) : badge(t.pendingIf));
    if (journal.quartiles?.length) {
      const best = bestQuartile(journal);
      badges.push(badge(`JCR ${best.quartile} · ${best.year}`, best.source, lang==='zh'?'最高 JCR 分区':'Highest JCR quartile'));
    } else badges.push(badge(t.pendingJcr));
  } else {
    for (const idx of journal.indexes || []) badges.push(badge(`${idx.name}${idx.status ? ` ${idx.status[lang] || idx.status}` : ''}${idx.edition?` · ${idx.edition}`:''}`,idx.source));
  }
  return `<div class="journal-metrics" aria-label="${t.metricsLabel}">${badges.join('')}</div>`;
}

const brandMark = (await readFile(path.join(root, 'assets', 'zhitao-liu.svg'), 'utf8')).trim();
const icons = {
  mail: '<rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m3 6 9 7 9-7"/>',
  external: '<path d="M5 19 19 5M6 5h13v13"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const roles = {
  en: {first:'First author', cofirst:'Co-first author', corresponding:'Corresponding author', collaborator:'Co-author'},
  zh: {first:'第一作者', cofirst:'共同第一作者', corresponding:'通讯作者', collaborator:'合作论文'}
};
const roleLabel = (p,lang) => `<span class="contribution">${roles[lang][p.authorship || p.role]}</span>`;
const journalName = p => journals[p.journal].language==='zh' ? `《${esc(p.journal)}》` : `<em>${esc(p.journal)}</em>`;
const journalLine = (p,lang) => `${journalName(p)} · ${p.year}${p.publicationNote ? ' · '+esc(p.publicationNote[lang]) : ''}`;

function paperRow(p, lang, t) {
  const rest = p.citation.split(p.journal).at(-1).replace(/^》/,'');
  return `<article class="pub" id="${p.id}" data-role="${p.role}" data-topic="${p.topics[0]}">
    <h3>${link(doiURL(p),p.title)}</h3>
    <p class="authors">${personNames(p.authors)}</p>
    <p class="journal">${journalName(p)}${esc(rest)}${p.publicationNote ? ' '+esc(p.publicationNote[lang]) : ''}</p>
    <div class="paper-meta">${roleLabel(p,lang)}${journalMetrics(p,lang,t)}${link(doiURL(p),`DOI: ${p.doi}`,'doi')}</div>
  </article>`;
}

function feature(p,lang,t,prefix,index) {
  const { file, preview = file } = p.figure;
  if (![p.id+'.jpg',p.id+'.png'].includes(file)) throw new Error('Invalid figure filename: '+file);
  if (preview !== file && preview !== p.id+'.webp') throw new Error('Invalid preview filename: '+preview);
  figureFiles.add(file);
  figureFiles.add(preview);
  const folder = `${prefix}assets/figures/`;
  const alt = esc(p.figure[lang]);
  const variants = preview === file ? [] : [740,1110].map(width=>{
    const name = `${p.id}-${width}.webp`;
    figureFiles.add(name);
    return `${folder}${name} ${width}w`;
  });
  const defer = index>0 && variants.length>0;
  const attr = defer ? 'data-' : '';
  const responsive = variants.length ? ` sizes="${figureSizes}" ${attr}srcset="${variants.join(', ')}"` : '';
  const fallback = `<img src="${folder}${preview}" alt="${alt}" loading="lazy">`;
  const thumbnail = variants.length
    ? `<img ${defer?'hidden ':''}${attr}src="${folder}${preview}"${responsive} alt="${alt}" decoding="async">${defer?`<noscript>${fallback}</noscript>`:''}`
    : fallback;
  const subject = esc(p.highlight[lang]);
  const zoom = lang==='zh'?'放大查看':'Enlarge figure';
  return `<article class="feature">
    <a class="figure-link" href="${folder}${file}" aria-label="${zoom} · ${subject}">
      ${thumbnail}
      <span>${icon('expand')}</span>
    </a>
    <div class="feature-copy">
      <div class="byline">${p.year}${p.publicationNote ? (lang==='zh'?' · 已在线发表':' · Published online'):''} · ${roles[lang][p.authorship || p.role]}</div>
      <h3>${link(doiURL(p),p.highlight[lang])}</h3>
      <p class="original-title" lang="${journals[p.journal].language==='zh'?'zh-CN':'en'}">${esc(p.title)}</p>
      <div class="journal">${journalName(p)}</div>
      ${journalMetrics(p,lang,t)}
      <a class="read-paper" href="${esc(doiURL(p))}">${t.readPaper} ${icon('external')}</a>
    </div>
  </article>`;
}
function renderHome(lang,t,prefix) {
  const selected = profile.featuredPapers.map(id=>edition(papersById.get(id),lang));
  return `<section class="hero">
    <div class="identity">
      <p class="eyebrow">${t.site}</p>
      <h1>${esc(profile.name[lang])}<span>${t.nameAlt}</span></h1>
      <p class="role">${esc(profile.role[lang]).replace(' · ', '&nbsp;· ')}</p>
      <p class="institution">${esc(profile.institution[lang])}</p>
      <p class="intro">${esc(profile.intro[lang])}</p>
      <div class="links">
        ${link('research.html',t.explore,'button')}
        <a href="mailto:${profile.email}">${icon('mail')} ${t.email}</a>
        <a href="${profile.orcid}">ORCID ${icon('external')}</a>
      </div>
    </div>
    <aside class="focus-panel">
      <p class="eyebrow">${t.researchFocus}</p><h2>${t.focusTitle}</h2>
      ${profile.topics.map((topic,i)=>`<a class="focus-item" href="research.html#topic-${i+1}">
        <span class="number">0${i+1}</span>
        <div><h3>${esc(topic.title[lang])}</h3><p>${esc(topic.text[lang])}</p></div>${icon('next')}
      </a>`).join('')}
    </aside>
  </section>
  <section class="showcase" id="featured">
    <div class="section-head"><h2>${t.selected}</h2><a href="publications.html">${t.allPapers} ${icon('next')}</a></div>
    <div class="featured">${selected.map((p,i)=>feature(p,lang,t,prefix,i)).join('')}</div>
  </section>
  <dialog class="viewer" aria-labelledby="figure-title">
    <form method="dialog"><h2 id="figure-title"></h2><button aria-label="${lang==='zh'?'关闭':'Close'}">${icon('close')}</button></form>
    <img alt="">
    <p class="journal" id="figure-caption"></p>
    <div class="links">
      <a class="read-paper">${t.readPaper} ${icon('external')}</a>
      <a class="full-image" target="_blank" rel="noopener">${lang==='zh'?'查看原尺寸图片':'View full-size image'} ${icon('external')}</a>
    </div>
  </dialog>
  <section class="home-about"><h2>${t.about}</h2><div><p>${esc(profile.bio[lang])}</p><a href="about.html">${t.more} ${icon('next')}</a></div></section>`;
}
function heading(title,intro,t) {
  return `<header class="page-heading"><p class="eyebrow">${t.site}</p><h1>${title}</h1>${intro ? `<p class="lead">${intro}</p>`:''}</header>`;
}
function research(lang,t) {
  const leadFirst = (a,b) => Number(b.role==='lead') - Number(a.role==='lead');
  const related = (p,main) => `<li data-paper="${p.id}" data-role="${p.role}">
    <div>${main && p.highlight ? `<h3>${esc(p.highlight[lang])}</h3>`:''}
    ${link(doiURL(p),p.title)}<div class="journal">${journalLine(p,lang)}</div></div>
    ${roleLabel(p,lang)}
  </li>`;
  return heading(t.researchTitle,t.researchIntro,t)+profile.topics.map((topic,i)=>{
    const selected=topic.papers.map(doi=>edition(papers.find(p=>p.doi===doi),lang)).sort(leadFirst);
    const more=papers.filter(p=>p.topics.includes(topic.id)&&!selected.includes(p)).sort((a,b)=>leadFirst(a,b)||b.year-a.year);
    return `<section class="research-block" id="topic-${i+1}">
      <div class="topic-heading"><span class="number">0${i+1}</span><h2>${esc(topic.title[lang])}</h2></div>
      <p>${esc(topic.text[lang])}</p>
      <ul class="related primary">${selected.map(p=>related(p,true)).join('')}</ul>
      ${more.length?`<details class="more-papers"><summary><span class="when-closed">${t.morePapers} (${more.length})</span><span class="when-open">${t.fewerPapers}</span></summary>
        <ul class="related">${more.map(p=>related(p,false)).join('')}</ul>
        <button class="collapse" hidden>${t.fewerPapers} ↑</button>
      </details>`:''}
    </section>`;
  }).join('');
}
function publicationSummary(lang) {
  const s = publicationStats(papers,journals);
  const zh = lang==='zh';
  const venues = ['Communications Earth & Environment','Landscape and Urban Planning','Cities','中国科学：地球科学','地理学报']
    .map(name=>journals[name].language==='zh' ? `<span class="venue">《${esc(name)}》</span>` : `<em>${esc(name)}</em>`);
  const venueList = zh ? venues.join('、') : venues.slice(0,-1).join(', ')+', and '+venues.at(-1);
  const count = n => `<span class="stat-value"><strong>${n}</strong>${zh?'篇':''}</span>`;
  return `<section class="publication-summary" aria-label="${zh?'论文统计':'Publication statistics'}">
    <div class="stats">
      <div class="stat-total">${count(s.total)}${zh?'累计发表论文':'Total publications'}</div>
      <span class="stat-join">${zh?'其中':'Of these'}</span>
      <div class="stat-lead">
        <div class="stat-role">${count(s.lead)}<span>${zh?'第一作者（含共同一作）<wbr>或通讯作者':'First, co-first or corresponding author'}</span></div>
        <ul class="stat-details" aria-label="${zh?`这 ${s.lead} 篇论文中`:`Of these ${s.lead} publications`}">
          <li>${count(s.q1)}${zh?'JCR Q1 论文':'In JCR Q1 journals'}</li>
          <li>${count(s.chineseCore)}${zh?'中文核心论文':'In Chinese core journals'}</li>
        </ul>
      </div>
    </div>
    <p>${zh?`以第一（含共一）或通讯作者在 ${venueList} 等期刊发表研究论文。`:`As first, co-first or corresponding author, I have published research in journals including ${venueList}.`}</p>
  </section>`;
}
function publications(lang,t) {
  const years = [...new Set(papers.map(p=>p.year))].sort((a,b)=>b-a);
  const zh = lang==='zh';
  return heading(t.publicationsTitle,'',t)+publicationSummary(lang)+`
  <form class="filters" hidden>
    <label>${zh?'作者角色':'Authorship'}
      <select name="role"><option value="">${zh?'全部角色':'All roles'}</option>
      <option value="lead">${zh?'第一（含共一）或通讯作者':'First, co-first or corresponding'}</option>
      <option value="collaborator">${t.collaboration}</option></select>
    </label>
    <label>${zh?'研究方向':'Research area'}
      <select name="topic"><option value="">${zh?'全部方向':'All areas'}</option>
      ${profile.topics.map(t=>`<option value="${t.id}">${esc(t.title[lang])}</option>`).join('')}</select>
    </label>
    <output aria-live="polite"></output><button type="reset">${zh?'重置':'Reset'}</button>
  </form>
  <div class="note"><p>${t.publicationNote}</p></div>
  <div class="publication-layout"><nav class="year-index" aria-label="${t.browseYear}"><p>${t.browseYear}</p>${years.map(year=>link(`#year-${year}`,year)).join('')}</nav>
    <div>${years.map(year=>`<section class="year-group" id="year-${year}"><h2>${year}</h2>${papers.filter(p=>p.year===year).map(p=>paperRow(p,lang,t)).join('')}</section>`).join('')}</div>
  </div>`;
}
function researchDraw(lang) {
  const zh = lang==='zh';
  return `<section id="research-draw" class="research-draw" aria-labelledby="draw-title" hidden>
    <svg class="draw-map" viewBox="0 0 480 240" aria-hidden="true" focusable="false">
      <defs>
        <path id="contour" d="M-170 -43C-136 -107 -42 -72 -2 -117S93 -176 137 -106S119 -46 164 4S213 91 133 116S59 71 -16 99S-105 145 -138 92S-203 16 -170 -43Z"/>
        <path id="point" d="M0 -65L10 -10L0 0L-10 -10Z"/>
      </defs>
      <g fill="none" stroke="#a0cbb9" stroke-width=".8" transform="translate(300 130) rotate(-20)">
        ${Array.from({length:12},(_,i)=>`<use href="#contour" transform="scale(${(0.38+i*.12).toFixed(2)})"/>`).join('')}
      </g>
      <path d="M43 188C95 118 200 225 187 145S126 127 169 137S207 83 288 106" fill="none" stroke="#397966" stroke-width="1.6" stroke-dasharray="5 6"/>
      <circle cx="43" cy="188" r="5" fill="#11694f"/>
      <g transform="translate(317 119)" fill="#11694f" stroke="#11694f">
        <circle r="72" fill="#f6faf6" stroke-width="1.4"/>
        <circle r="65" fill="none" stroke-width="6" stroke-dasharray="1 4.105"/>
        <circle r="54" fill="none" opacity=".45"/>
        <text y="-81" text-anchor="middle" stroke="none" font-family="Georgia,serif" font-size="16">N</text>
        <g class="draw-needle">
          <g transform="rotate(45) scale(.58)" fill="#c4dfcf">
            ${[0,90,180,270].map(angle=>`<use href="#point" transform="rotate(${angle})"/>`).join('')}
          </g>
          <use href="#point"/><use href="#point" transform="rotate(180)" fill="#d1e7db"/>
          <use href="#point" transform="rotate(90) scale(.78)" fill="#8cbdab"/>
          <use href="#point" transform="rotate(270) scale(.78)" fill="#8cbdab"/>
          <path d="M0 -65V65M-50 0H50" fill="none" stroke="white" stroke-width="1"/>
          <circle r="5" fill="#f6faf6" stroke-width="2"/>
        </g>
      </g>
    </svg>
    <div class="draw-copy">
      <div role="status" aria-atomic="true">
        <p class="eyebrow">${zh?'科研幸运签':'Research fortunes'}<span></span></p>
        <h2 id="draw-title">${zh?'给科研路上的你':'A wish for your research journey'}</h2>
      </div>
      <div class="draw-actions">
        <button type="button" class="button" aria-describedby="draw-rule">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M10 2Q11 11 20 12Q11 13 10 22Q9 13 0 12Q9 11 10 2M19 0Q20 5 24 5Q20 6 19 10Q18 6 14 5Q18 5 19 0"/></svg>
          ${zh?'抽一句祝福':'Draw a wish'}
        </button>
        <p id="draw-rule">${zh?'每次访问可抽一次':'One draw per visit'}</p>
      </div>
    </div>
  </section>`;
}
function about(lang,t) {
  return heading(t.aboutTitle,t.aboutIntro,t)+`<div class="about-layout">
    <p class="intro">${esc(profile.bio[lang])}</p>
    <aside><div class="contact-card"><h2>${t.contact}</h2>
      <p>${esc(profile.institution[lang])}</p>
      <a href="mailto:${profile.email}">${icon('mail')} ${profile.email}</a>
      <div class="links">${link(profile.orcid,'ORCID ↗')}${link(profile.researchgate,'ResearchGate ↗')}${link(profile.github,'GitHub ↗')}</div>
    </div></aside>
    <div class="history">
      <section><h2>${t.career}</h2><ol class="timeline">
        ${profile.career.map(c=>`<li><time>${esc(c.date)}</time><h3>${esc(c.title[lang])}</h3>
          <p>${esc(c.place[lang])}</p><p>${esc(c.detail[lang])}</p>${c.thesisAdvisor ? `<p>${esc(c.thesisAdvisor[lang])}</p>` : ''}</li>`).join('')}
      </ol></section>
      <section id="funding"><h2>${t.funding}</h2>
        ${profile.grants.map(g=>`<article class="grant"><time>${esc(g.date)}</time><div><h3>${esc(g.title[lang])}</h3><p>${esc((g.status || g.role)[lang])}</p></div></article>`).join('')}
      </section>
      <section><h2>${t.awards}</h2><ul class="award-list">${profile.awards.map(a=>`<li><time>${esc(a.date)}</time>${esc(a.title[lang])}</li>`).join('')}</ul></section>
      <section><h2>${t.service}</h2><p>${t.serviceText}</p><ul class="service-list">${profile.reviewJournals.map(j=>`<li><em>${esc(j)}</em></li>`).join('')}</ul></section>
    </div>
  </div>
  ${researchDraw(lang)}`;
}
const renderers = { index: renderHome, research, publications, about };
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#142b3b"/><text x="32" y="43" text-anchor="middle" fill="white" font-family="Georgia,serif" font-size="35">L</text><path d="M14 51h36" stroke="#78c4a3" stroke-width="3"/></svg>`;
for (const lang of ['en','zh']) {
  const t=translations[lang], prefix=lang==='zh'?'../':'';
  for (const route of routes) {
    const index=routes.indexOf(route), title=`${t.nav[index]} | ${profile.name[lang]}`, url=`${base}/${lang==='zh'?'zh/':''}${route==='index'?'':route+'.html'}`;
    const alt=lang==='zh'?`../${route}.html`:`zh/${route}.html`;
    const description=route==='index'?profile.intro[lang]:({research:t.researchIntro,publications:t.publicationsIntro,about:profile.bio[lang]})[route];
    const person={ '@context':'https://schema.org','@type':'Person',name:'Zhitao Liu',alternateName:'刘志涛',url:base,email:profile.email,jobTitle:'Postdoctoral Researcher',affiliation:{'@type':'Organization',name:profile.institution.en},sameAs:[profile.orcid,profile.researchgate,profile.github] };
    const html=`<!doctype html>
<html lang="${lang==='zh'?'zh-CN':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="color-scheme" content="light"><meta name="theme-color" content="#142b3b"><link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${base}/${route==='index'?'':route+'.html'}"><link rel="alternate" hreflang="zh-CN" href="${base}/zh/${route==='index'?'':route+'.html'}"><link rel="alternate" hreflang="x-default" href="${base}/${route==='index'?'':route+'.html'}"><link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(favicon)}"><link rel="stylesheet" href="${prefix}assets/style.css"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}"><meta property="og:type" content="website"><meta property="og:locale" content="${lang==='zh'?'zh_CN':'en_US'}">${route==='index'?`<script type="application/ld+json">${JSON.stringify(person).replace(/</g,'\\u003c')}</script>`:''}<script src="${prefix}assets/site.js" defer></script>${route==='about'?`<link rel="stylesheet" href="${prefix}assets/draw.css"><script src="${prefix}assets/draw.js" defer></script>`:''}</head>
<body><a class="skip" href="#main">${t.skip}</a><header class="site-header"><div class="wrap nav-row"><a class="brand" href="index.html">${brandMark}Zhitao Liu <span>刘志涛</span></a><nav class="main-nav" aria-label="${lang==='zh'?'主导航':'Main navigation'}">${routes.map((r,i)=>`<a href="${r}.html"${r===route?' aria-current="page"':''}>${t.nav[i]}</a>`).join('')}</nav><a class="language" href="${alt}" lang="${lang==='zh'?'en':'zh-CN'}" aria-label="${t.langLabel}">${t.language}</a></div></header><main id="main" class="wrap">${renderers[route](lang,t,prefix)}</main>
<footer class="site-footer">
  <div class="wrap footer-row">
    <p>© ${profile.updated.slice(0,4)} ${esc(profile.name[lang])}${t.copyright}<br>${t.publicationRights}</p>
    <p>${t.discipline} · ${t.updated} ${profile.updated}<br>${link(profile.github,'GitHub')} ${link(`mailto:${profile.email}`,'Email')}</p>
  </div>
</footer></body></html>`;
    await writeFile(path.join(out,lang==='zh'?'zh':'',`${route}.html`),html);
  }
  const cv=`# ${t.cvTitle}\n\n${profile.role[lang]}\n\n${profile.institution[lang]}\n\nEmail: ${profile.email}\n\nORCID: ${profile.orcid}\n\n${profile.bio[lang]}\n\n## ${t.career}\n\n${profile.career.map(c=>`- **${c.date} | ${c.title[lang]}** — ${c.place[lang]}. ${c.detail[lang]}${c.thesisAdvisor ? ` · ${c.thesisAdvisor[lang]}` : ''}`).join('\n')}\n\n## ${t.funding}\n\n${profile.grants.map(g=>`- ${g.date} | ${g.title[lang]} (${(g.status || g.role)[lang]})`).join('\n')}\n\n## ${t.publicationsTitle}\n\n${[...papers].sort((a,b)=>b.year-a.year).map(p=>`- ${p.citation}${p.publicationNote?.[lang] ? ` ${p.publicationNote[lang]}` : ''} https://doi.org/${p.doi}`).join('\n\n')}\n\n## ${t.awards}\n\n${profile.awards.map(a=>`- ${a.date} | ${a.title[lang]}`).join('\n')}\n\n## ${t.service}\n\n${t.serviceText}\n\n${profile.reviewJournals.join('; ')}.\n\n${t.updated}: ${profile.updated}\n`;
  await writeFile(path.join(out,'files',`cv-${lang}.md`),cv);
}
await mkdir(path.join(out,'assets','figures'),{recursive:true});
for(const file of ['style.css','site.js','draw.css','draw.js',...Array.from(figureFiles,file=>'figures/'+file)]){
  await copyFile(path.join(root,'assets',file),path.join(out,'assets',file));
}
// Remove retired generated photo assets, including after rebuilding an older checkout.
for (const file of ['portrait.js','images/avatar.png','images/masked-dog.png','images/zhitao-liu.jpg']) await rm(path.join(out,'assets',file),{force:true});
await writeFile(path.join(out,'.nojekyll'),'');
await writeFile(path.join(out,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
await writeFile(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['','zh/'].flatMap(lang=>routes.map(r=>`<url><loc>${base}/${lang}${r==='index'?'':r+'.html'}</loc><lastmod>${profile.updated}</lastmod></url>`)).join('')}</urlset>`);
await writeFile(path.join(out,'404.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | Zhitao Liu</title><body style="font:18px/1.8 system-ui;max-width:650px;margin:10vh auto;padding:25px"><h1>Page not found / 页面不存在</h1><p><a href="/">English homepage</a> · <a href="/zh/">中文主页</a></p></body></html>`);
console.log(`Built ${routes.length * 2} bilingual pages, 2 public CVs and static assets. ${papers.length} publication records.`);
