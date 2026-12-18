import {projects} from "./projects.mjs";

export const groups=["all","sites","bots","data","automation"];
export const byId=new Map(projects.map(item=>[item.id,item]));
export const github="https://github.com/DarkSoft010210";
export const formUrl=name=>github+"/DarkSoft010210/issues/new?template="+name+".yml";

export function demo(item,lang) {
  const part=lang==="en" && item.english ? item.english : item.scenario;
  return "https://darksoft010210.github.io/"+item.repo+"/"+part;
}

const transfers=new Map([
  ["lighting",{to:"intake",ru:"Журнал CRM для загрузки JSON",en:"Import the JSON into the CRM log"}],
  ["intake",{to:"lighting",ru:"Каталог с выгрузкой заявки",en:"Export an order from the catalogue"}],
  ["support",{to:"inbox",ru:"Очередь для файла JSON",en:"Open the ticket inbox"}],
  ["inbox",{to:"support",ru:"Пример с повреждённой посылкой",en:"Try the damaged parcel example",topic:"problem"}],
  ["collector",{to:"suppliers",ru:"Сравнить поставщиков по CSV",en:"Compare suppliers using the CSV"}],
  ["suppliers",{to:"collector",ru:"Отчёт со ссылкой на CSV",en:"Get the CSV from the collection report"}],
]);

export function transfer(id,lang) {
  const pair=transfers.get(id);
  if(!pair) return null;
  const url=new URL(demo(byId.get(pair.to),lang));
  if(pair.topic) url.searchParams.set("topic",pair.topic);
  return {label:pair[lang],href:url.href};
}

export function readState(search) {
  const query=new URLSearchParams(search);
  const lang=query.get("lang")==="en"?"en":"ru";
  const pick=[...new Set((query.get("pick")||"").split(",").filter(id=>byId.has(id)))];
  const value=query.get("group");
  const group=groups.includes(value) && !pick.length ? value : "all";
  const work=query.get("work");
  const detail=byId.has(work) || work==="about" ? work : "";
  return {lang,pick,group,detail};
}

export function pathFor(base,{lang,pick=[],group="all",detail=""}) {
  const url=new URL(base);
  url.hash="";
  url.search="";
  if(lang==="en") url.searchParams.set("lang","en");
  if(pick.length) url.searchParams.set("pick",pick.join(","));
  else if(group!=="all") url.searchParams.set("group",group);
  if(detail) url.searchParams.set("work",detail);
  return url.href.replaceAll("%2C",",");
}

const fold=value=>value.normalize("NFC").toLowerCase().replaceAll("ё","е").replace(/[-_/·.,()«»]/g," ");
const stem=word=>word.length>4?word.replace(/(иями|ами|ыми|ов|ам|ом|ей|ах|ии|ия|ие|ию|ы|а|и|у|е|я|ой|ая|ый|ые|ть)$/u,""):word;
const vocabulary=item=>[item.search,item.stack,item.ru.title,item.en.title,item.ru.intro,item.en.intro,
  item.groups.includes("bots")?"боты бот bots":"",
  item.groups.includes("sites")?"сайт сайты web app website":"",
  item.groups.includes("automation")?"автоматизация automation":"",
  item.groups.includes("data")?"данные data отчёт report":""].join(" ");
const entries=new Map(projects.map(item=>[item.id,fold(vocabulary(item)).split(/\s+/)]));
const connectors=new Set("в во с со на из по для и через нужен нужна нужно нужны a an the in on to from for and with".split(" "));
// A short term like AI must not match aiogram or Airtable.
const exact=new Set(["ai","ии","тг","tg","s3"]);

export function results({pick,group},query) {
  const list=pick.length?pick.map(id=>byId.get(id)):projects;
  const tokens=fold(query.trim()).split(/\s+/).filter(Boolean);
  const terms=tokens.filter(word=>!connectors.has(word));
  const words=(terms.length?terms:tokens).map(stem);
  return list.filter(item=>(group==="all"||item.groups.includes(group)) &&
    words.every(word=>entries.get(item.id).some(value=>exact.has(word)?value===word:value.startsWith(word))));
}
