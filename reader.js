(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const source = params.get("source");
  const title = params.get("title") || "Lecture";
  const author = params.get("author") || "";
  const trusted = (raw) => {
    try { const u = new URL(raw); if (u.protocol !== "https:" || !(u.hostname === "gutenberg.org" || u.hostname.endsWith(".gutenberg.org"))) return null; return u.href; }
    catch { return null; }
  };
  function status(message,error){const el=$("readerStatus");el.hidden=!message;el.textContent=message||"";el.className=error?"reader-status error":"reader-status";}
  function showDownload(){const raw=params.get("download");const url=raw?trusted(raw):null;if(!url)return;const link=$("readerDownload");link.href=url;link.hidden=false;}
  function initToolbar(){let size=18;$("fontDown").addEventListener("click",()=>{size=Math.max(14,size-1);$("readerContent").style.fontSize=size+"px";});$("fontUp").addEventListener("click",()=>{size=Math.min(26,size+1);$("readerContent").style.fontSize=size+"px";});$("readerTheme").addEventListener("click",()=>{const night=$("readerContent").classList.toggle("night");$("readerTheme").textContent=night?"Mode clair":"Mode nuit";});}
  async function loadWikisource(){
    const api="https://fr.wikisource.org/w/api.php";const original="https://fr.wikisource.org/wiki/"+encodeURIComponent(title.replaceAll(" ","_"));$("readerOriginal").href=original;$("readerSourceLabel").textContent="Wikisource · texte source";
    const q=new URLSearchParams({action:"parse",page:title,prop:"text|displaytitle",format:"json",formatversion:"2",origin:"*"});
    const response=await fetch(api+"?"+q,{headers:{Accept:"application/json"}});if(!response.ok)throw new Error("La source Wikisource ne répond pas ("+response.status+").");
    const data=await response.json();if(data.error)throw new Error(data.error.info||"Le texte demandé n'est pas disponible.");
    const html=typeof data.parse?.text==="string"?data.parse.text:data.parse?.text?.["*"];if(!html)throw new Error("Aucun texte intégral lisible n'a été fourni par la page source.");
    $("readerContent").replaceChildren(window.BooksUp.safeWikisourceFragment(html));$("readerTitle").textContent=data.parse?.displaytitle||title;$("readerByline").textContent="Wikisource · "+(author||"œuvre de la bibliothèque libre");status("",false);
  }
  function loadGutenberg(){
    const raw=params.get("url");const url=raw?trusted(raw):null;const fallback="https://www.gutenberg.org/ebooks/"+encodeURIComponent(params.get("id")||"");
    $("readerOriginal").href=fallback;$("readerFallbackLink").href=fallback;$("readerSourceLabel").textContent="Project Gutenberg · lecteur hébergé par la source";$("readerTitle").textContent=title;$("readerByline").textContent=author?"Par "+author:"Project Gutenberg";
    if(!url){$("readerFallback").hidden=false;status("Aucun format HTML intégrable n'est proposé pour cet ouvrage.",false);return;}
    const frame=document.createElement("iframe");frame.title="Lecture intégrale de "+title+" sur Project Gutenberg";frame.src=url;frame.loading="eager";frame.referrerPolicy="no-referrer";frame.setAttribute("sandbox","allow-same-origin allow-popups allow-popups-to-escape-sandbox");frame.style.width="100%";frame.style.height="78vh";frame.style.minHeight="600px";
    frame.addEventListener("load",()=>status("",false),{once:true});frame.addEventListener("error",()=>{$("readerFallback").hidden=false;status("Le lecteur externe n'a pas pu être chargé dans cette fenêtre.",true);},{once:true});
    $("readerContent").replaceChildren(frame);$("readerFallback").hidden=false;status("Chargement du livre depuis Project Gutenberg…",false);
  }
  document.addEventListener("DOMContentLoaded",async()=>{initToolbar();showDownload();try{if(source==="wikisource")await loadWikisource();else if(source==="gutenberg")loadGutenberg();else throw new Error("Source de lecture non reconnue.");}catch(error){status(error.message||"Impossible de charger ce livre.",true);$("readerFallback").hidden=false;$("readerFallbackLink").href=source==="wikisource"?"https://fr.wikisource.org/wiki/"+encodeURIComponent(title.replaceAll(" ","_")):"https://www.gutenberg.org/ebooks/"+encodeURIComponent(params.get("id")||"");}});
})();