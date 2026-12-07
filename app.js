const $ = (id) => document.getElementById(id);
const USER_KEY = "frame_demo_user";
const LIST_KEY = "frame_demo_list";
const THEME_KEY = "frame_theme";
const SHOW = {id:"sunshine-through-the-rain",name:"Sunshine Through the Rain",image:"https://static.tvmaze.com/uploads/images/medium_portrait/649/1624368.jpg"};
const OFFICIAL_URL = "https://www.netflix.com/ph/title/83112494";
// Add only YouTube video IDs for videos you created or are authorized to distribute.
// Example format: EPISODE_VIDEOS[1] = "dQw4w9WgXcQ";
const EPISODE_VIDEOS = {
  1: { provider: "vimeo", id: "1252925809" }, 2: "", 3: "", 4: "", 5: "", 6: "",
  7: "", 8: "", 9: "", 10: "", 11: "", 12: "",
  13: "", 14: "", 15: "", 16: "", 17: "", 18: "",
  19: "", 20: "", 21: "", 22: "", 23: "", 24: "wlIigLIQ6I0"
};
let toastTimer;
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2200)}
function user(){try{return JSON.parse(localStorage.getItem(USER_KEY))}catch{return null}}
function list(){try{return JSON.parse(localStorage.getItem(LIST_KEY))||[]}catch{return []}}
function renderUser(){const u=user(),name=document.querySelector("[data-profile-name]"),avatar=document.querySelector("[data-profile-avatar]"),button=document.querySelector(".profile-button");if(name)name.textContent=u?u.name:"Guest";if(avatar)avatar.textContent=u?u.name.charAt(0).toUpperCase():"G";if(button)button.title=u?"Account menu":"Sign in"}
function currentShow(){return window.FRAME_FEATURED_SHOW||SHOW}
function catalogShows(){return window.FRAME_SHOWS||[SHOW]}
function renderList(){
 const saved=list(),panel=$("my-list-panel"),shows=catalogShows().filter(s=>saved.includes(s.id));
 $("watchlist-button")?.classList.toggle("saved",saved.includes(currentShow().id));
 if($("watchlist-button")){$("watchlist-button").textContent=saved.includes(currentShow().id)?"✓":"＋";$("watchlist-button").setAttribute("aria-label",saved.includes(currentShow().id)?"Remove from My List":"Add to My List")}
 panel.replaceChildren();
 if(!shows.length){panel.innerHTML='<span class="list-icon">＋</span><div><strong>Your watchlist starts here</strong><p>Save a show and it will appear in your personal list.</p></div>';return}
 shows.forEach(show=>{
   const item=document.createElement("div");item.className="saved-item";
   const image=document.createElement("img");image.className="saved-thumb";image.src=show.poster||show.image||"";image.alt="";image.loading="lazy";
   const copy=document.createElement("div"),title=document.createElement("strong"),p=document.createElement("p"),remove=document.createElement("button");
   title.textContent=show.name;p.append("Saved to My List · ");remove.type="button";remove.textContent="Remove";remove.className="text-btn";remove.addEventListener("click",()=>toggleList(show));p.append(remove);copy.append(title,p);item.append(image,copy);panel.append(item)
 })
}function toggleList(show=currentShow()){let items=list();if(items.includes(show.id)){items=items.filter(x=>x!==show.id);toast("Removed from My List")}else{items.push(show.id);toast("Added to My List")}localStorage.setItem(LIST_KEY,JSON.stringify(items));renderList()}
function openModal(id){$(id).hidden=false}
function closeModal(id){
  $(id).hidden=true;
  if(id==="player-modal"){
    stopHoldBoost();
    if(activePlayer){try{activePlayer.destroy?.()}catch{} activePlayer=null}
    $("youtube-frame-wrap").classList.remove("vertical-short","is-fullscreen");
    $("youtube-frame-wrap").replaceChildren();
    $("youtube-watch-link").href="#";
    $("player-controls").hidden=true;
    if(document.fullscreenElement)document.exitFullscreen?.().catch?.(()=>{});
  }
}
function applyTheme(theme){document.documentElement.dataset.theme=theme;localStorage.setItem(THEME_KEY,theme);const light=theme==="light";$("theme-icon").textContent=light?"☾":"☼";$("theme-toggle").setAttribute("aria-label",light?"Switch to dark mode":"Switch to light mode");$("theme-toggle").title=light?"Switch to dark mode":"Switch to light mode";document.querySelector('meta[name="theme-color"]').content=light?"#edf2ef":"#0b1117"}
$("theme-toggle").addEventListener("click",()=>applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
applyTheme(localStorage.getItem(THEME_KEY)||"dark");
function renderEpisodes(){/* Multi-show cards are rendered by catalog-home.js. */}
let activePlayer=null, activeProvider="", holdTimer=null, holdBoost=false, lastTapAt=0, apiPromises={};
function playerStatus(message){
  const status=$("player-status");
  if(status)status.textContent=message;
}
function loadPlayerApi(provider){
  if(apiPromises[provider])return apiPromises[provider];
  apiPromises[provider]=new Promise((resolve,reject)=>{
    if(provider==="youtube"&&window.YT?.Player){resolve();return}
    if(provider==="vimeo"&&window.Vimeo?.Player){resolve();return}
    const script=document.createElement("script");
    script.async=true;
    if(provider==="youtube"){
      script.src="https://www.youtube.com/iframe_api";
      const previous=window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady=()=>{if(typeof previous==="function")previous();resolve()};
    }else{
      script.src="https://player.vimeo.com/api/player.js";
      script.onload=resolve;script.onerror=reject;
    }
    document.head.appendChild(script);
    setTimeout(()=>{if((provider==="youtube"&&window.YT?.Player)||(provider==="vimeo"&&window.Vimeo?.Player))resolve();},10000);
  });
  return apiPromises[provider];
}
function setSpeed(value){
  if(!activePlayer)return;
  const speed=Number(value);
  if(activeProvider==="youtube"){
    activePlayer.setPlaybackRate(speed);
    playerStatus("Playback speed: "+speed+"×");
  }else{
    activePlayer.setPlaybackRate(speed).then(()=>playerStatus("Playback speed: "+speed+"×")).catch(()=>playerStatus("This video does not support that speed"));
  }
  $("speed-select").value=String(speed);
}
function seekBy(seconds){
  if(!activePlayer)return;
  if(activeProvider==="youtube"){
    const current=activePlayer.getCurrentTime?.()||0;
    const duration=activePlayer.getDuration?.()||Number.MAX_SAFE_INTEGER;
    activePlayer.seekTo(Math.max(0,Math.min(duration,current+seconds)),true);
  }else{
    activePlayer.getCurrentTime().then(current=>activePlayer.getDuration().then(duration=>activePlayer.setCurrentTime(Math.max(0,Math.min(duration,current+seconds))))).catch(()=>{});
  }
  playerStatus(seconds>0?"+10 seconds":"−10 seconds");
}
function stopHoldBoost(){
  if(holdTimer)clearTimeout(holdTimer);
  holdTimer=null;
  if(holdBoost){holdBoost=false;setSpeed(1)}
}
function startHoldBoost(){
  if(!document.fullscreenElement)return;
  if(holdTimer)clearTimeout(holdTimer);
  holdTimer=setTimeout(()=>{holdBoost=true;setSpeed(2)},2000);
}
function playEpisode(number){
  stopHoldBoost();
  if(activePlayer){try{activePlayer.destroy?.()}catch{} activePlayer=null}
  const source=EPISODE_VIDEOS[number]||"";
  const isVimeo=Boolean(source&&typeof source==="object"&&source.provider==="vimeo");
  const videoId=String(isVimeo?source.id:source).trim();
  const valid=isVimeo?/^\d+$/.test(videoId)&&/^[a-f0-9]+$/i.test(source.hash||""):/^[a-zA-Z0-9_-]{11}$/.test(videoId);
  const wrap=$("youtube-frame-wrap");
  $("player-title").textContent="Episode "+number;
  wrap.classList.remove("vertical-short");
  $("youtube-watch-link").href="#";
  $("player-controls").hidden=true;
  if(!valid){
    wrap.innerHTML='<div class="player-placeholder"><strong>EPISODE NOT AVAILABLE</strong></div>';
    openModal("player-modal");
    return;
  }
  wrap.classList.toggle("vertical-short",!isVimeo&&videoId==="wlIigLIQ6I0");
  wrap.innerHTML='<div class="player-interaction-layer"><div class="player-tap-zone left" aria-label="Double tap to rewind 10 seconds"></div><div class="player-tap-zone right" aria-label="Double tap to forward 10 seconds"></div></div><div class="player-status" id="player-status" aria-live="polite"></div>';
  const frame=document.createElement("iframe");
  frame.id="frame-video-iframe";
  frame.title="FRAME episode "+number+" video player";
  frame.allow="autoplay; fullscreen; picture-in-picture; encrypted-media";
  frame.allowFullscreen=true;
  frame.referrerPolicy="strict-origin-when-cross-origin";
  frame.loading="eager";
  frame.src=isVimeo
    ?"https://player.vimeo.com/video/"+encodeURIComponent(videoId)+"?h="+encodeURIComponent(source.hash)+"&autoplay=1&playsinline=1&controls=0"
    :"https://www.youtube.com/embed/"+encodeURIComponent(videoId)+"?autoplay=1&playsinline=1&rel=0&controls=0&enablejsapi=1";
  wrap.prepend(frame);
  $("youtube-watch-link").href=isVimeo
    ?"https://vimeo.com/"+encodeURIComponent(videoId)+"/"+encodeURIComponent(source.hash)
    :"https://www.youtube.com/watch?v="+encodeURIComponent(videoId);
  $("youtube-watch-link").textContent=isVimeo?"Open on Vimeo ↗":"Open on YouTube ↗";
  $("player-controls").hidden=false;
  $("speed-select").value="1";
  activeProvider=isVimeo?"vimeo":"youtube";
  loadPlayerApi(activeProvider).then(()=>{
    if(isVimeo){
      activePlayer=new Vimeo.Player(frame);
      return activePlayer.ready();
    }
    return new Promise(resolve=>{
      activePlayer=new YT.Player(frame,{events:{onReady:resolve,onError:()=>playerStatus("Playback error")}});
    });
  }).then(()=>playerStatus("Ready")).catch(()=>playerStatus("Player controls could not load"));
  const layer=wrap.querySelector(".player-interaction-layer");
  let lastTap=0;
  wrap.querySelectorAll(".player-tap-zone").forEach(zone=>{
    zone.addEventListener("pointerup",()=>{
      const now=Date.now();
      if(now-lastTap<350){
        seekBy(zone.classList.contains("right")?10:-10);
        lastTap=0;
      }else lastTap=now;
    });
  });
  layer.addEventListener("pointerdown",startHoldBoost);
  layer.addEventListener("pointerup",stopHoldBoost);
  layer.addEventListener("pointercancel",stopHoldBoost);
  layer.addEventListener("pointerleave",stopHoldBoost);
  openModal("player-modal");
}
$("fullscreen-button").addEventListener("click",async()=>{
  const wrap=$("youtube-frame-wrap");
  try{
    if(!document.fullscreenElement){
      if(wrap.requestFullscreen)await wrap.requestFullscreen();
      else if(wrap.webkitRequestFullscreen)wrap.webkitRequestFullscreen();
      else playerStatus("Fullscreen is not supported in this browser");
    }else await document.exitFullscreen();
  }catch{playerStatus("Fullscreen is not available in this browser")}
});
document.addEventListener("fullscreenchange",()=>{
  const full=Boolean(document.fullscreenElement);
  $("youtube-frame-wrap").classList.toggle("is-fullscreen",full);
  if(!full)stopHoldBoost();
});
$("speed-select").addEventListener("change",event=>setSpeed(event.target.value));
function filterEpisodes(query){const q=query.trim().toLowerCase();let visible=0;document.querySelectorAll(".show-tile").forEach(card=>{const show=!q||(card.dataset.search||"").includes(q);card.hidden=!show;if(show)visible++});const empty=$("show-empty");if(empty)empty.hidden=visible>0}
function search(){const q=$("search-input").value.trim().toLowerCase();filterEpisodes(q);if(q&&!catalogShows().some(s=>(s.name+" "+s.category+" "+(s.genres||[]).join(" ")).toLowerCase().includes(q)))toast("No matching show found")}
$("login-form").addEventListener("submit",e=>{e.preventDefault();const name=$("display-name").value.trim();if(!name)return;localStorage.setItem(USER_KEY,JSON.stringify({name}));renderUser();closeModal("auth-modal");$("login-form").reset();toast("Welcome to FRAME, "+name)});
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(backdrop=>backdrop.addEventListener("click",e=>{if(e.target===backdrop)backdrop.hidden=true}));
$("hero-details").addEventListener("click",()=>location.href=currentShow().page||"show-sunshine.html");
$("watch-now-button").addEventListener("click",()=>location.href=currentShow().page||"show-sunshine.html");
$("details-play-button").addEventListener("click",()=>location.href="episode-01.html");
$("watchlist-button").addEventListener("click",toggleList);
$("search-toggle").addEventListener("click",()=>{$("search-wrap").classList.toggle("open");if($("search-wrap").classList.contains("open"))$("search-input").focus()});
$("search-input").addEventListener("input",search);
renderEpisodes();renderUser();renderList();