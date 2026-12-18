import {projects} from "./projects.mjs";
import {words,stack} from "./words.mjs";
import {groups,byId,github,formUrl,demo,transfer,readState,pathFor,results} from "./catalog.mjs";

const el=id=>document.getElementById(id);
const make=(tag,text,className)=>{
  const element=document.createElement(tag);
  if(text!==undefined) element.textContent=text;
  if(className) element.className=className;
  return element;
};
const icon=name=>{
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  const use=document.createElementNS(svg.namespaceURI,"use");
  use.setAttribute("href","#"+name);
  svg.setAttribute("aria-hidden","true");
  svg.append(use);
  return svg;
};
const link=(text,href,kind="")=>{
  const a=make("a",text,kind);
  a.href=href;
  a.append(icon("out"));
  return a;
};
const button=(text,action,style="")=>{
  const b=make("button",text,style);
  b.type="button";
  b.onclick=action;
  return b;
};
const setLabel=(item,text)=>{
  item.setAttribute("aria-label",text);
  item.title=text;
};
let state=readState(location.search);
const t=key=>words[state.lang][key];
const selected=new Set();
let messageTimer,opener;

async function copy(url) {
  const box=el("detail").open?el("detail-message"):el("toast");
  try {
    await navigator.clipboard.writeText(url);
    clearTimeout(messageTimer);
    box.textContent=t("copied");
    messageTimer=setTimeout(()=>{box.textContent="";},2400);
  } catch {
    el("address").value=url;
    el("manual").showModal();
    el("address").select();
  }
}

function updateBasket() {
  const visible=selected.size>0 && !state.pick.length;
  el("basket").hidden=!visible;
  document.body.classList.toggle("choosing",visible);
  el("chosen").textContent=t("picked")+" · "+selected.size;
  setLabel(el("preview"),t("current")+" · "+selected.size);
  setLabel(el("clear"),t("empty"));
}
function paintChoice(control,item) {
  const picked=selected.has(item.id);
  control.setAttribute("aria-pressed",String(picked));
  control.querySelector("use").setAttribute("href",picked?"#tick":"#add");
  setLabel(control,t(picked?"remove":"add")+" · "+item[state.lang].title);
}

function card(item,index) {
  const fragment=el("card").content.cloneNode(true);
  const piece=fragment.querySelector("article");
  const get=selector=>piece.querySelector(selector);
  const text=item[state.lang];
  piece.dataset.id=item.id;
  get(".launch").href=demo(item,state.lang);
  get(".launch").setAttribute("aria-label",text.title+" · "+t("open"));
  get(".cover").classList.add(item.id);
  const img=get("img");
  img.loading=index<3?"eager":"lazy";
  img.src="./art/"+item.cover;
  get("h2").textContent=text.title;
  get("p").textContent=text.intro;
  get(".walk span").textContent=t("detail");
  get(".walk").setAttribute("aria-label",t("detail")+" · "+text.title);
  get(".walk").onclick=()=>openDetail(item.id);
  get(".code").href=github+"/"+item.repo;
  get(".code span").textContent=t("source");
  get(".code").setAttribute("aria-label",t("source")+" · "+text.title);
  const control=get(".choose");
  control.hidden=state.pick.length>0;
  control.onclick=()=>{
    if(!selected.delete(item.id)) selected.add(item.id);
    paintChoice(control,item);
    updateBasket();
  };
  paintChoice(control,item);
  return fragment;
}

function draw() {
  const list=results(state,el("query").value);
  el("count").textContent=t("result")+" · "+list.length;
  el("number").textContent=String(list.length);
  el("none").hidden=Boolean(list.length);
  el("gallery").replaceChildren(...list.map(card));
  for(const tab of el("tabs").children) tab.setAttribute("aria-pressed",String(tab.dataset.key===state.group));
  updateBasket();
}

function go(next,replace=false) {
  state={...state,...next};
  history[replace?"replaceState":"pushState"](null,"",pathFor(location.href,state));
}
function reset() {
  el("query").value="";
  go({group:"all",pick:[],detail:""});
  render();
  el("tabs").firstElementChild.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function displayDetail(id) {
  const content=el("body");
  const title=make("h2");
  title.id="name";
  content.replaceChildren(title);
  if(id==="about") {
    title.textContent=t("about");
    const tech=make("details");
    const list=make("dl");
    for(const [ru,en,value] of stack) list.append(make("dt",state.lang==="ru"?ru:en),make("dd",value));
    tech.append(make("summary",t("tools")),list);
    const links=make("div",undefined,"actions");
    links.append(link("GitHub",github,"solid"),link(t("offer"),formUrl("developer-program")));
    content.append(make("p",t("owner")),tech,make("p",t("need")),links,make("p",t("rights"),"minor"));
  } else {
    const item=byId.get(id);
    const text=item[state.lang];
    title.textContent=text.title;
    const url=demo(item,state.lang);
    const actions=make("div",undefined,"actions");
    const share=button(t("direct"),()=>copy(url),"copy-one");
    share.prepend(icon("chain"));
    actions.append(link(t("open"),url,"solid"),share);
    const links=make("div",undefined,"links");
    links.append(link("GitHub",github+"/"+item.repo),link(t("ask"),formUrl("demo-question")));
    content.append(make("p",item.stack,"stack"),make("h3",t("scenario")),make("p",text.steps));
    const pair=transfer(id,state.lang);
    if(pair) content.append(link(pair.label,pair.href,"transfer"));
    content.append(make("h3",t("boundary")),make("p",text.limits),actions,links);
  }
  el("detail-message").textContent="";
  if(!el("detail").open) el("detail").showModal();
  el("detail").scrollTop=0;
}

function openDetail(id) {
  opener=document.activeElement;
  state={...state,detail:id};
  history.pushState({opened:true},"",pathFor(location.href,state));
  document.title=(byId.get(id)?.[state.lang].title||t("about"))+" · DarkSoft";
  displayDetail(id);
}
function closeDetail() {
  if(history.state?.opened) {
    history.back();
  } else {
    go({detail:""},true);
    el("detail").close();
    restoreFocus();
  }
}
function restoreFocus() {
  if(opener?.isConnected) opener.focus({preventScroll:true});
  else el("work").focus({preventScroll:true});
  opener=null;
}

function render() {
  const inPick=state.pick.length>0;
  document.documentElement.lang=state.lang;
  const heading=t(inPick?"collection":"title");
  const current=byId.get(state.detail)?.[state.lang].title;
  document.title=current?current+" · DarkSoft":inPick?heading+" · DarkSoft":t("siteTitle");
  for(const item of document.querySelectorAll("[data-i]")) item.textContent=t(item.dataset.i);
  const target=state.lang==="ru"?"en":"ru";
  el("lang").lang=target;
  el("lang").textContent=target.toUpperCase();
  setLabel(el("lang"),t("lang"));
  for(const item of document.querySelectorAll("[data-programs]")) {
    item.href=state.lang==="en"?"programs-en.html":"programs.html";
  }
  for(const brand of document.querySelectorAll(".brand")) brand.href=pathFor(location.href,{lang:state.lang});
  el("title").textContent=heading;
  el("intro").textContent=t(inPick?"limited":"intro");
  el("tabs").hidden=inPick;
  el("show-all").hidden=!inPick;
  el("copy-pick").hidden=!inPick;
  el("search").hidden=inPick;
  if(inPick) el("query").value="";
  el("query").placeholder=t("search");
  el("query").setAttribute("aria-label",t("search"));
  el("tabs").setAttribute("aria-label",t("filter"));
  el("gallery").setAttribute("aria-label",heading);
  el("tabs").replaceChildren(...groups.map(group=>{
    const tab=button(t(group),()=>{
      if(group!==state.group) go({group});
      draw();
    });
    tab.dataset.key=group;
    tab.dataset.caption=t(group);
    return tab;
  }));
  setLabel(el("exit"),t("close"));
  setLabel(el("return"),t("close"));
  setLabel(el("address"),t("manual"));
  draw();
  if(state.detail) displayDetail(state.detail);
  else if(el("detail").open) el("detail").close();
}

el("query").oninput=draw;
el("bio").onclick=()=>openDetail("about");
el("lang").onclick=()=>{go({lang:state.lang==="ru"?"en":"ru"},true);render();};
el("copy").onclick=()=>copy(pathFor(location.href,{lang:state.lang,pick:[...selected]}));
el("copy-pick").onclick=()=>copy(pathFor(location.href,state));
el("preview").onclick=()=>{
  go({pick:[...selected],group:"all",detail:""});
  render();
  window.scrollTo(0,0);
  el("show-all").focus({preventScroll:true});
};
el("clear").onclick=()=>{
  const first=document.querySelector(".choose[aria-pressed=true]");
  selected.clear();
  for(const article of el("gallery").children) paintChoice(article.querySelector(".choose"),byId.get(article.dataset.id));
  updateBasket();
  (first||el("query")).focus({preventScroll:true});
};
el("reset").onclick=el("show-all").onclick=reset;
el("exit").onclick=closeDetail;
el("return").onclick=()=>el("manual").close();
el("detail").oncancel=event=>{event.preventDefault();closeDetail();};
for(const box of [el("detail"),el("manual")]) {
  box.onclick=event=>{
    if(event.target!==box) return;
    const rect=box.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom) {
      if(box===el("detail")) closeDetail();
      else box.close();
    }
  };
}
window.addEventListener("popstate",()=>{
  const previous=state;
  state=readState(location.search);
  if(previous.detail && !state.detail && previous.lang===state.lang && previous.group===state.group &&
     previous.pick.join(",")===state.pick.join(",")) {
    el("detail").close();
    document.title=state.pick.length?t("collection")+" · DarkSoft":t("siteTitle");
    restoreFocus();
  } else render();
});
render();
el("tools").hidden=false;
el("fallback").hidden=true;
