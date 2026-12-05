const $ = (id) => document.getElementById(id);
const USER_KEY = "frame_demo_user";
const LIST_KEY = "frame_demo_list";
const THEME_KEY = "frame_theme";
const SHOW = {id:"sunshine-through-the-rain",name:"Sunshine Through the Rain",image:"https://static.tvmaze.com/uploads/images/medium_portrait/649/1624368.jpg"};
const OFFICIAL_URL = "https://www.netflix.com/ph/title/83112494";
// Add only YouTube video IDs for videos you created or are authorized to distribute.
// Example format: EPISODE_VIDEOS[1] = "dQw4w9WgXcQ";
const EPISODE_VIDEOS = {
  1: { provider: "vimeo", id: "1252890578", hash: "160920924f" }, 2: "", 3: "", 4: "", 5: "", 6: "",
  7: "", 8: "", 9: "", 10: "", 11: "", 12: "",
  13: "", 14: "", 15: "", 16: "", 17: "", 18: "",
  19: "", 20: "", 21: "", 22: "", 23: "", 24: "wlIigLIQ6I0"
};
let toastTimer;
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2200)}
function user(){try{return JSON.parse(localStorage.getItem(USER_KEY))}catch{return null}}
function list(){try{return JSON.parse(localStorage.getItem(LIST_KEY))||[]}catch{return []}}
function renderUser(){const u=user();$("profile-label").textContent=u?u.name:"Guest";$("avatar").textContent=u?u.name.charAt(0).toUpperCase():"G";$("profile-button").title=u?"Account menu — tap to log out":"Sign in"}
function renderList(){const saved=list().includes(SHOW.id);$("watchlist-button")?.classList.toggle("saved",saved);if($("watchlist-button")){$("watchlist-button").textContent=saved?"✓":"＋";$("watchlist-button").setAttribute("aria-label",saved?"Remove from My List":"Add to My List")}const panel=$("my-list-panel");panel.innerHTML=saved?'<div class="saved-item"><span class="list-icon">✓</span><div><strong>'+SHOW.name+'</strong><p>Saved to your list · <button id="remove-saved" style="background:none;border:0;color:var(--muted-ink);padding:0;text-decoration:underline;font-size:10px">Remove</button></p></div></div>':'<span class="list-icon">＋</span><div><strong>Your watchlist starts here</strong><p>Save this drama and it will appear in your personal list.</p></div>';const remove=$("remove-saved");if(remove)remove.addEventListener("click",toggleList)}
function toggleList(){let items=list();if(items.includes(SHOW.id)){items=items.filter(x=>x!==SHOW.id);toast("Removed from My List")}else{items.push(SHOW.id);toast("Added to My List")}localStorage.setItem(LIST_KEY,JSON.stringify(items));renderList()}
function openModal(id){$(id).hidden=false}
function closeModal(id){
  $(id).hidden=true;
  if(id==="player-modal"){
    stopHoldBoost();
    if(activePlayer){try{activePlayer.destroy?.()}catch{} activePlayer=null}
    $("youtube-frame-wrap").classList.remove("vertical-short","is-fullscreen");
    $("youtube-frame-wrap").innerHTML="";
    $("youtube-watch-link").href="#";
    $("player-controls").hidden=true;
  }
}

function applyTheme(theme){document.documentElement.dataset.theme=theme;localStorage.setItem(THEME_KEY,theme);const light=theme==="light";$("theme-icon").textContent=light?"☾":"☼";$("theme-toggle").setAttribute("aria-label",light?"Switch to dark mode":"Switch to light mode");$("theme-toggle").title=light?"Switch to dark mode":"Switch to light mode";document.querySelector('meta[name="theme-color"]').content=light?"#edf2ef":"#0b1117"}
$("theme-toggle").addEventListener("click",()=>applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
applyTheme(localStorage.getItem(THEME_KEY)||"dark");
function renderEpisodes(){const grid=$("episode-grid");grid.innerHTML="";for(let n=1;n<=24;n++){const button=document.createElement("button");const hasVideo=Boolean(EPISODE_VIDEOS[n]);button.type="button";button.className="episode-card glass";button.dataset.search=("episode "+n+" sunshine through the rain").toLowerCase();button.innerHTML='<span class="episode-number">'+String(n).padStart(2,"0")+'</span><span><strong>Episode '+n+'</strong><small>'+(hasVideo?"Play on FRAME":"Video not added yet")+'</small></span><span class="episode-arrow">'+(hasVideo?"▶":"＋")+'</span>';button.addEventListener("click",()=>playEpisode(n));grid.appendChild(button)}}
let activePlayer=null, activeProvider="", holdTimer=null, holdBoost=false, holdPointer=null, lastTap=0, apiPromises={};
function loadPlayerApi(provider){
  if(apiPromises[provider])return apiPromises[provider];
  apiPromises[provider]=new Promise((resolve,reject)=>{
    if(provider==="youtube"&&window.YT?.Player){resolve();return}
    if(provider==="vimeo"&&window.Vimeo?.Player){resolve();return}
    const script=document.createElement("script");
    script.src=provider==="youtube"?"https://www.youtube.com/iframe_api":"https://player.vimeo.com/api/player.js";
    script.async=true;
    if(provider==="youtube"){
      const previous=window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady=()=>{previous?.();resolve()};
    }else{script.onload=resolve;script.onerror=reject}
    document.head.appendChild(script);
    setTimeout(()=>{if(provider==="vimeo"&&window.Vimeo?.Player)resolve();else if(provider==="youtube"&&window.YT?.Player)resolve()},8000);
  });
  return apiPromises[provider];
}
function setPlayerStatus(message){$("player-status").textContent=message}
function setSpeed(value){
  if(!activePlayer)return;
  const speed=Number(value);
  if(activeProvider==="youtube")activePlayer.setPlaybackRate(speed);
  else activePlayer.setPlaybackRate(speed).catch(()=>{});
  $("speed-select").value=String(speed);
  setPlayerStatus(speed===2?"2× speed":speed+"× speed");
}
function seekBy(seconds){
  if(!activePlayer)return;
  if(activeProvider==="youtube"){
    const now=activePlayer.getCurrentTime?.()||0;
    const duration=activePlayer.getDuration?.()||Infinity;
    activePlayer.seekTo(Math.max(0,Math.min(duration,now+seconds)),true);
  }else{
    activePlayer.getCurrentTime().then(now=>activePlayer.getDuration().then(duration=>activePlayer.setCurrentTime(Math.max(0,Math.min(duration,now+seconds))))).catch(()=>{});
  }
  setPlayerStatus(seconds>0?"+10 seconds":"−10 seconds");
}
function stopHoldBoost(){
  clearTimeout(holdTimer);holdTimer=null;
  if(holdBoost){holdBoost=false;setSpeed(1)}
  holdPointer=null;
}
function startHoldBoost(event){
  if(!document.fullscreenElement)return;
  holdPointer=event.pointerId;
  clearTimeout(holdTimer);
  holdTimer=setTimeout(()=>{holdBoost=true;setSpeed(2)},2000);
}
function playEpisode(number){
  const source=EPISODE_VIDEOS[number]||"";
  const isVimeo=Boolean(source&&typeof source==="object"&&source.provider==="vimeo");
  const videoId=String(isVimeo?source.id:source).trim();
  const valid=isVimeo?/^\\d+$/.test(videoId)&&/^[a-f0-9]+$/i.test(source.hash||""):/^[a-zA-Z0-9_-]{11}$/.test(videoId);
  if(!valid){
    $("player-title").textContent="Episode "+number;
    $("youtube-frame-wrap").classList.remove("vertical-short");
    $("youtube-frame-wrap").innerHTML="<div class=\\"player-placeholder\\"><strong>EPISODE NOT CONFIGURED</strong><span>This episode is not available yet.</span></div>";
    $("player-controls").hidden=true;$("youtube-watch-link").href="#";
    openModal("player-modal");return;
  }
  const wrap=$("youtube-frame-wrap");
  wrap.classList.toggle("vertical-short",!isVimeo&&videoId==="wlIigLIQ6I0");
  wrap.innerHTML='<div class="player-interaction-layer" id="player-interaction-layer"><div class="player-tap-zone left" aria-label="Double tap to rewind 10 seconds"></div><div class="player-tap-zone right" aria-label="Double tap to forward 10 seconds"></div></div><div class="player-status" id="player-status" aria-live="polite"></div>';
  const frame=document.createElement("iframe");
  frame.id="frame-video-iframe";
  frame.title="FRAME episode "+number+" video player";
  frame.allow="autoplay; fullscreen; picture-in-picture; encrypted-media";
  frame.allowFullscreen=true;frame.referrerPolicy="strict-origin-when-cross-origin";
  frame.loading="eager";
  if(isVimeo)frame.src="https://player.vimeo.com/video/"+encodeURIComponent(videoId)+"?h="+encodeURIComponent(source.hash)+"&autoplay=1&playsinline=1&controls=0";
  else frame.src="https://www.youtube.com/embed/"+encodeURIComponent(videoId)+"?autoplay=1&playsinline=1&rel=0&controls=0&enablejsapi=1";
  wrap.prepend(frame);
  $("player-title").textContent="Episode "+number;
  $("youtube-watch-link").href=isVimeo?"https://vimeo.com/"+encodeURIComponent(videoId)+"/"+encodeURIComponent(source.hash):"https://www.youtube.com/watch?v="+encodeURIComponent(videoId);
  $("youtube-watch-link").textContent=isVimeo?"Open on Vimeo ↗":"Open on YouTube ↗";
  $("player-controls").hidden=false;
  activePlayer=null;activeProvider=isVimeo?"vimeo":"youtube";
  loadPlayerApi(activeProvider).then(()=>{
    if(isVimeo){
      activePlayer=new Vimeo.Player(frame);
      activePlayer.ready().then(()=>setPlayerStatus("Ready")).catch(()=>setPlayerStatus("Player controls unavailable"));
    }else{
      activePlayer=new YT.Player(frame,{events:{onReady:()=>setPlayerStatus("Ready"),onError:()=>setPlayerStatus("Playback error")}});
    }
  }).catch(()=>setPlayerStatus("Player controls could not load"));
  $("speed-select").value="1";
  const layer=$("player-interaction-layer");
  const zones=wrap.querySelectorAll(".player-tap-zone");
  zones.forEach(zone=>zone.addEventListener("pointerup",()=>{
    if(holdBoost)return;
    clearTimeout(holdTimer);holdTimer=null;
    const now=Date.now();
    if(now-lastTap<350){seekBy(zone.classList.contains("right")?10:-10);lastTap=0}
    else lastTap=now;
  }));
  layer.addEventListener("pointerdown",startHoldBoost);
  layer.addEventListener("pointerup",stopHoldBoost);
  layer.addEventListener("pointercancel",stopHoldBoost);
  layer.addEventListener("pointerleave",stopHoldBoost);
  $("fullscreen-button").onclick=async()=>{
    try{
      if(!document.fullscreenElement)await wrap.requestFullscreen();
      else await document.exitFullscreen();
    }catch{setPlayerStatus("Fullscreen is not available in this browser")}
  };
  openModal("player-modal");
}
document.addEventListener("fullscreenchange",()=>{
  const full=Boolean(document.fullscreenElement);
  $("youtube-frame-wrap")?.classList.toggle("is-fullscreen",full);
  if(!full)stopHoldBoost();
});
$("speed-select").addEventListener("change",e=>setSpeed(e.target.value));

function filterEpisodes(query){const q=query.trim().toLowerCase();let visible=0;document.querySelectorAll(".episode-card").forEach(card=>{const show=!q||card.dataset.search.includes(q);card.hidden=!show;if(show)visible++});$("episode-empty").hidden=visible>0}
function search(){const q=$("search-input").value.trim().toLowerCase();filterEpisodes(q);if(q&&!SHOW.name.toLowerCase().includes(q)&&!q.includes("episode"))toast("No matching drama or episode title")}
$("profile-button").addEventListener("click",()=>{if(user()){if(confirm("Log out of this demo session?")){localStorage.removeItem(USER_KEY);renderUser();toast("You are now logged out")}}else openModal("auth-modal")});
$("login-form").addEventListener("submit",e=>{e.preventDefault();const name=$("display-name").value.trim();if(!name)return;localStorage.setItem(USER_KEY,JSON.stringify({name}));renderUser();closeModal("auth-modal");$("login-form").reset();toast("Welcome to FRAME, "+name)});
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(backdrop=>backdrop.addEventListener("click",e=>{if(e.target===backdrop)backdrop.hidden=true}));
$("hero-details").addEventListener("click",()=>openModal("details-modal"));
$("watch-now-button").addEventListener("click",()=>playEpisode(1));
$("details-play-button").addEventListener("click",()=>{closeModal("details-modal");playEpisode(1)});
$("watchlist-button").addEventListener("click",toggleList);
$("search-toggle").addEventListener("click",()=>{$("search-wrap").classList.toggle("open");if($("search-wrap").classList.contains("open"))$("search-input").focus()});
$("search-input").addEventListener("input",search);
renderEpisodes();renderUser();renderList();