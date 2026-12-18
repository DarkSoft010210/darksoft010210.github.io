import test from "node:test";
import {strict as assert} from "node:assert";
import {existsSync,readFileSync} from "node:fs";
import {projects} from "../docs/projects.mjs";
import {groups,byId,readState,results,demo,transfer,pathFor,formUrl} from "../docs/catalog.mjs";
import {words} from "../docs/words.mjs";

const base="https://darksoft010210.github.io/";
const search=phrase=>results(readState(""),phrase).map(p=>p.id);
const homepage=readFileSync(new URL("../docs/index.html",import.meta.url),"utf8");

test("all projects have a bilingual walkthrough, original art and a non-JS fallback",()=>{
  assert.equal(byId.size,projects.length);
  assert.equal(new Set(projects.map(p=>p.repo)).size,projects.length);
  for(const item of projects) {
    assert.match(item.id,/^[a-z0-9-]+$/);
    assert.ok(item.groups.length && item.groups.every(k=>groups.includes(k)));
    assert.ok(existsSync(new URL("../docs/art/"+item.cover,import.meta.url)));
    assert.ok(homepage.includes('href="./'+item.repo+'/"'));
    for(const lang of ["en","ru"]) {
      const row=item[lang];
      assert.ok(row.title && row.intro && row.steps && row.limits);
      const url=new URL(demo(item,lang));
      assert.equal(url.origin+"/",base);
      assert.equal(url.pathname,"/"+item.repo+"/");
      assert.ok(!url.username && !url.password);
    }
  }
});

test("three pairs link to the matching file producer or consumer in both languages",()=>{
  const pairs=[["lighting","intake"],["support","inbox"],["collector","suppliers"]];
  for(const lang of ["en","ru"]) {
    for (const [source,target] of pairs) {
      assert.deepEqual(transfer(source,lang).href,demo(byId.get(target),lang));
      const expected=new URL(demo(byId.get(source),lang));
      if(source==="support") expected.searchParams.set("topic","problem");
      assert.equal(transfer(target,lang).href,expected.href);
      for (const id of [source,target]) assert.match(transfer(id,lang).label,lang==="en"?/^[A-Z]/:/^[А-Я]/);
    }
    assert.equal(transfer("coffee",lang),null);
    assert.equal(transfer("constructor",lang),null);
  }
});

test("Russian and English labels cover every translation key in the shell",()=>{
  assert.deepEqual(Object.keys(words.en).sort(),Object.keys(words.ru).sort());
  const keys=[...homepage.matchAll(/data-i="([^"]+)"/g)].map(match=>match[1]);
  for(const lang of Object.values(words))
    for(const k of [...keys,...groups]) assert.ok(lang[k]?.trim(),k);
});

test("search handles technology names, short queries, Cyrillic and multiple words",()=>{
  assert.deepEqual(search("СВЕРКА ПРАЙСОВ"),["pricebook"]);
  assert.deepEqual(search("c++"),["suppliers"]);
  assert.deepEqual(search("фотостудия"),["booking"]);
  assert.deepEqual(search("отчёт"),search("отчет"));
  assert.ok(search("отчёт").length);
  assert.deepEqual(search("Telegram бот"),["support","coffee","inbox"]);
  for(const query of ["Mini App","TMA","мини-приложение"]) assert.deepEqual(search(query),["coffee"]);
  assert.deepEqual(search("CРМ2"),[]);
  assert.deepEqual(search(" бот "),["support","coffee","inbox","discord"]);
  assert.deepEqual(search("Google Sheets"),["intake"]);
  assert.deepEqual(search("  "),projects.map(p=>p.id));
});

test("short task descriptions lead to the relevant demo in either language",()=>{
  const examples={
    lighting:["Сайт с каталогом из Excel","website with an Excel catalog"],
    support:["Чат-бот с базой знаний","search the knowledge base","AI","ИИ"],
    booking:["Онлайн-запись в фотостудию","appointment booking for a studio"],
    coffee:["Нужен телеграм-бот для магазина с оплатой","тг бот с оплатой","Telegram bot for an online shop"],
    intake:["Заявка с сайта в Google Sheets","webhook to Google Sheets"],
    shelf:["Лендинг с калькулятором мебели","a furniture configurator"],
    pricebook:["Сравнение двух прайсов","сравнить два CSV","update stock from CSV"],
    webhooks:["Сравнение вебхуков","повторный вебхук","webhook retries","DeliveryDiff","TypeScript"],
    collector:["Парсинг цен поставщиков","scrape prices with Playwright"],
    suppliers:["Сравнить поставщиков с доставкой","compare suppliers and shipping"],
    inbox:["Заявки в Телеграм","Telegram request inbox"],
    discord:["Модерация Discord","support bot for Discord"],
    restore:["Резервная копия базы SQLite","restore from S3"],
  };
  assert.deepEqual(Object.keys(examples),projects.map(p=>p.id));
  for(const [id,phrases] of Object.entries(examples))
    for(const phrase of phrases) assert.deepEqual(search(phrase),[id],phrase);
  assert.deepEqual(search("Нужен телеграм-бот для магазина"),["support","coffee"]);
  for(const phrase of ["Бот для SAP","Discord with PostgreSQL","сравнение двух mp3"])
    assert.deepEqual(search(phrase),[],phrase);
  assert.deepEqual(results(readState("?group=sites"),"support bot for Discord"),[]);
});

test("a category and search are intersected without altering the project list",()=>{
  const state=readState("?group=sites");
  assert.deepEqual(results(state,"Excel").map(p=>p.id),["lighting"]);
  assert.ok(results(state,"").length>1);
  assert.equal(results(readState("?group=unknown"),"").length,projects.length);
});

test("shared picks keep insertion order without duplicates and ignore unknown projects",()=>{
  const picked=readState("?pick=collector,suppliers,collector,,wrong&group=bots&lang=en");
  assert.deepEqual(picked,{pick:["collector","suppliers"],group:"all",lang:"en",detail:""});
  assert.deepEqual(results(picked,"").map(p=>p.id),picked.pick);
  const url=pathFor(base+"?unrelated=123#draft",picked);
  assert.equal(url,base+"?lang=en&pick=collector,suppliers");
  assert.deepEqual(readState(new URL(url).search),picked);
});

test("permalinks strip free text and only resolve known pages",()=>{
  const state=readState("?lang=bad&pick=https://example.org&work=constructor&group=none&q=private");
  assert.equal(pathFor(base,state),base);
  for(const item of [...projects,{id:"about"}]) {
    const url=pathFor(base,{...state,detail:item.id});
    assert.equal(readState(new URL(url).search).detail,item.id);
  }
  assert.equal(demo(byId.get("pricebook"),"en"),base+"pricebook-diff/?lang=en&filter=review");
  assert.equal(demo(byId.get("webhooks"),"ru"),base+"deliverydiff/");
  assert.equal(demo(byId.get("webhooks"),"en"),base+"deliverydiff/?lang=en");
  assert.equal(new URL(demo(byId.get("shelf"),"ru")).hash,"#design");
});

test("contact links use the two public GitHub forms without pre-filled user data",()=>{
  assert.ok(homepage.includes(formUrl("demo-question")));
  assert.ok(homepage.includes('href="programs.html"'));
  for(const page of ["programs.html","programs-en.html"]) {
    const source=readFileSync(new URL("../docs/"+page,import.meta.url),"utf8");
    assert.ok(source.includes(formUrl("developer-program")));
    const comparer=base+"deliverydiff/"+(page==="programs-en.html"?"?lang=en":"");
    assert.ok(source.includes('href="'+comparer+'"'));
    assert.equal(source.match(/<article>/g).length,3);
    assert.ok(source.includes('rel="canonical" href="'+base+page+'"'));
    assert.doesNotMatch(source,/<script|<form/);
  }
  for(const name of ["developer-program","demo-question"]) {
    const url=new URL(formUrl(name));
    assert.equal(url.pathname,"/DarkSoft010210/DarkSoft010210/issues/new");
    assert.deepEqual([...url.searchParams.keys()],["template"]);
  }
});

test("the sitemap contains each public demo, both program pages and the gallery exactly once",()=>{
  assert.equal(readFileSync(new URL("../docs/robots.txt",import.meta.url),"utf8").trim(),"Sitemap: "+base+"sitemap.xml");
  const xml=readFileSync(new URL("../docs/sitemap.xml",import.meta.url),"utf8");
  const actual=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]);
  const expected=[base,base+"programs.html",base+"programs-en.html",...projects.map(p=>base+p.repo+"/")];
  assert.deepEqual(actual.sort(),expected.sort());
});
