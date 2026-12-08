(()=>{"use strict";
const shows=[
{id:"sunshine-through-the-rain",name:"Sunshine Through the Rain",category:"c-drama",categoryLabel:"C-Drama",year:"2026",episodes:24,rating:9.1,release:"2026",genres:["Youth","Romance","Drama"],page:"show-sunshine.html",poster:"https://static.tvmaze.com/uploads/images/medium_portrait/649/1624368.jpg",tileImage:"https://pbs.twimg.com/media/G7tM8CaasAAHDyU.jpg",backdrop:"https://static.tvmaze.com/uploads/images/medium_portrait/649/1624368.jpg",eyebrow:"FRAME FEATURED SERIES",subtitle:"SOMEWHERE BETWEEN SUNSHINE AND RAIN",description:"Two biology students begin as rivals in the race for a scholarship. As family struggles and personal storms unfold, they slowly become each other's safe place."},
{id:"100-days-of-deception",name:"100 Days of Deception",category:"k-drama",categoryLabel:"K-Drama",year:"2026",episodes:16,rating:9.1,release:"October 10 – November 29, 2026",genres:["Historical","Spy","Romance"],page:"show-100-days-of-deception.html",poster:"https://image.tmdb.org/t/p/w500/b1g5Swp1QsRwrx0AoHUkZvdam1m.jpg",tileImage:"https://image.starnewskorea.com/21/2026/09/2026092310210269801_1.jpg",backdrop:"https://image.starnewskorea.com/21/2026/09/2026092310210269801_1.jpg",eyebrow:"K-DRAMA FEATURE",subtitle:"A HUNDRED DAYS. TWO HIDDEN IDENTITIES.",description:"In 1930s Gyeongseong, a skilled pickpocket goes undercover inside the colonial government and becomes entangled in a dangerous game of secrets."},
{id:"tigers-sniff-the-rose",name:"Tigers Sniff the Rose",category:"c-drama",categoryLabel:"C-Drama",year:"2026",episodes:40,rating:8.1,release:"October 23 – November 11, 2026",genres:["Historical","Political","Romance"],page:"show-tigers-sniff-the-rose.html",poster:"https://image.tmdb.org/t/p/w500/5OuUPWLwr5JKLZBhzF7antNWdvY.jpg",tileImage:"https://static.tvmaze.com/uploads/images/medium_portrait/646/1616348.jpg",backdrop:"https://afamilycdn.com/150157425591193600/2025/8/31/img2811-17566306162301211377329-1756645796899-17566457970091106731740-1756657177503-1756657177832165553001.jpg",eyebrow:"C-DRAMA FEATURE",subtitle:"SIDE BY SIDE, THROUGH LIFE AND DEATH.",description:"Princess Mu Wanyao joins forces with Yan Shang, a gifted strategist of humble origins, as they challenge the fate laid out for them and work toward a peaceful realm."},
{id:"pursuit-of-jade",name:"Pursuit of Jade",category:"c-drama",categoryLabel:"C-Drama",year:"2026",episodes:40,rating:9.1,release:"March 6 – 26, 2026",genres:["Historical","Romance","Political"],page:"show-pursuit-of-jade.html",poster:"https://image.tmdb.org/t/p/w500/g2CSCJuWm7IcpuRjxySQvZcJYnp.jpg",tileImage:"https://image.springnews.co.th/uploads/images/contents/w1024/2026/03/4nUQoFcb6fc44E16dS80.webp?x-image-process=style%2Flg-webp",backdrop:"https://image.springnews.co.th/uploads/images/contents/w1024/2026/03/4nUQoFcb6fc44E16dS80.webp?x-image-process=style%2Flg-webp",eyebrow:"C-DRAMA FEATURE",subtitle:"TWO PATHS. ONE UNEXPECTED ALLIANCE.",description:"A determined young woman and a fallen noble enter a marriage of convenience, then face the challenges of a changing world."},
{id:"shine-on-me",name:"Shine on Me",category:"c-drama",categoryLabel:"C-Drama",year:"2025",episodes:36,rating:8.5,release:"December 22, 2025 – January 6, 2026",genres:["Romance","Urban","Drama"],page:"show-shine-on-me.html",poster:"https://kvikmyndir.is/images/poster/tv_poster278577.jpg",tileImage:"https://static.wixstatic.com/media/cf3c02_916b7f91a27b4569832f5b0236af941e~mv2.jpg/v1/fill/w_736%2Ch_920%2Cal_c%2Cq_85/cf3c02_916b7f91a27b4569832f5b0236af941e~mv2.jpg",backdrop:"https://static.wixstatic.com/media/cf3c02_916b7f91a27b4569832f5b0236af941e~mv2.jpg/v1/fill/w_736%2Ch_920%2Cal_c%2Cq_85/cf3c02_916b7f91a27b4569832f5b0236af941e~mv2.jpg",eyebrow:"C-DRAMA FEATURE",subtitle:"NEW BEGINNINGS. A BRIGHTER TOMORROW.",description:"A lively university graduate steps into working life and discovers new possibilities for love, friendship, and personal growth."},
{id:"if-wishes-could-kill",name:"If Wishes Could Kill",category:"k-drama",categoryLabel:"K-Drama",year:"2026",episodes:8,rating:8.2,release:"April 24, 2026",genres:["Mystery","Horror","Supernatural"],page:"show-if-wishes-could-kill.html",poster:"https://assets.gadgets360cdn.com/pricee/assets/product/202604/If_Wishes_Could_Kill_1_1775543723.jpg",tileImage:"https://cdn.www.looxk.com/w1200/q100/f_jpg/article-images/2026-04-14/66e07a94-fb3d-46bb-8194-55cbd462e737.jpg",backdrop:"https://cdn.www.looxk.com/w1200/q100/f_jpg/article-images/2026-04-14/66e07a94-fb3d-46bb-8194-55cbd462e737.jpg",eyebrow:"K-DRAMA FEATURE",subtitle:"A SUPERNATURAL MYSTERY.",description:"A Korean supernatural mystery with mature horror themes. TV-MA; viewer discretion is advised.",contentNote:"TV-MA · Mature horror themes. Viewer discretion is advised."}
];
window.FRAME_SHOWS=shows;
let activeIndex=0,timer=null,paused=false,fadeTimer=null,pointerStart=null;
const $=id=>document.getElementById(id);
const hero=$("home-hero"),art=$("hero-art"),poster=$("hero-poster"),title=$("hero-title"),meta=$("hero-meta"),description=$("hero-description"),subtitle=$("hero-subtitle"),kicker=$("hero-kicker"),dots=$("hero-dots");
if(!hero||!art||!poster||!title||!meta||!dots)return;
function showTile(show){
const a=document.createElement("a");a.className="show-tile glass";a.href=show.page;
a.dataset.category=show.category;a.dataset.search=(show.name+" "+show.categoryLabel+" "+show.genres.join(" ")).toLowerCase();
const artBox=document.createElement("div");artBox.className="show-tile-poster";
const img=document.createElement("img");img.src=show.poster;img.alt=show.name+" poster";img.loading="lazy";img.decoding="async";artBox.append(img);if(show.id==="sunshine-through-the-rain"){const badge=document.createElement("span");badge.className="recommendation-badge";badge.innerHTML='<span class="recommendation-badge-mark" aria-hidden="true">✦</span><span>MOST RECOMMENDED</span>';artBox.append(badge)}
const caption=document.createElement("div");caption.className="show-tile-caption";
const name=document.createElement("strong");name.textContent=show.name;
const small=document.createElement("small");small.textContent=show.year+" · "+show.categoryLabel+" · "+show.episodes+" episodes";
const rating=document.createElement("span");rating.className="show-tile-rating";rating.textContent="★ "+show.rating.toFixed(1)+" MDL";
caption.append(name,small,rating);a.append(artBox,caption);return a;
}
function buildTiles(){const grid=$("shows-grid");if(!grid)return;grid.replaceChildren();shows.forEach(s=>grid.append(showTile(s)));const count=$("show-count");if(count)count.textContent=String(shows.length).padStart(2,"0")+" SHOWS"}
let recommendationRequest=0;
async function renderPersonalizedRecommendations(){
 const request=++recommendationRequest;
 const old=document.getElementById("personalized-recommendations");
 if(old)old.remove();
 const sb=window.frameSupabase;
 if(!sb)return;
 const {data:{session},error:sessionError}=await sb.auth.getSession();
 if(request!==recommendationRequest)return;
 if(sessionError||!session?.user)return;
 const {data:profile,error}=await sb.from("profiles").select("liked_shows,disliked_shows").eq("id",session.user.id).maybeSingle();
 if(request!==recommendationRequest)return;
 if(error){console.warn("FRAME recommendations could not load:",error);return}
 const liked=Array.isArray(profile?.liked_shows)?profile.liked_shows:[];
 const disliked=Array.isArray(profile?.disliked_shows)?profile.disliked_shows:[];
 if(!liked.length)return;
 const likedShows=shows.filter(show=>liked.includes(show.id));
 const genreWeights={};
 likedShows.forEach(show=>(show.genres||[]).forEach(genre=>{genreWeights[genre]=(genreWeights[genre]||0)+1}));
 const ranked=shows.filter(show=>!liked.includes(show.id)&&!disliked.includes(show.id)).map(show=>{
  const matched=(show.genres||[]).filter(genre=>genreWeights[genre]);
  const score=matched.reduce((sum,genre)=>sum+genreWeights[genre],0);
  return {show,matched,score};
 }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score||b.show.rating-a.show.rating).slice(0,4);
 if(request!==recommendationRequest)return;
 if(!ranked.length)return;
 const section=document.createElement("section");
 section.id="personalized-recommendations";
 section.className="content-section personalized-recommendations";
 const heading=document.createElement("div");heading.className="section-heading";
 const headingCopy=document.createElement("div");
 const eyebrow=document.createElement("p");eyebrow.className="section-overline";eyebrow.textContent="PICKED FROM YOUR LIKES";
 const title=document.createElement("h2");title.textContent="Recommended for you";
 const intro=document.createElement("p");intro.className="personalized-intro";intro.textContent="Based on the genres in the shows you like.";
 headingCopy.append(eyebrow,title,intro);heading.append(headingCopy);
 const grid=document.createElement("div");grid.className="show-recommendations-grid";
 ranked.forEach(({show,matched})=>{
  const link=document.createElement("a");link.className="show-recommendation-card glass";link.href=show.page;
  const image=document.createElement("img");image.src=show.poster;image.alt=show.name+" poster";image.loading="lazy";image.decoding="async";
  const details=document.createElement("span");details.className="show-recommendation-copy";
  const name=document.createElement("strong");name.textContent=show.name;
  const meta=document.createElement("small");meta.textContent=show.categoryLabel+" · "+show.year;
  const rating=document.createElement("span");rating.className="show-recommendation-rating";rating.textContent="★ "+show.rating.toFixed(1)+" MDL";
  const reason=document.createElement("small");reason.className="show-recommendation-reason";reason.textContent="Because you like "+matched.slice(0,3).join(" & ");
  details.append(name,meta,rating,reason);link.append(image,details);grid.append(link);
 });
 section.append(heading,grid);
 const home=document.getElementById("home");
 const showsSection=document.getElementById("shows");
 if(request!==recommendationRequest)return;
 const existing=document.getElementById("personalized-recommendations");
 if(existing)existing.remove();
 if(home&&showsSection)home.insertBefore(section,showsSection);
}

function drawDots(){
dots.replaceChildren();
shows.forEach((show,index)=>{const b=document.createElement("button");b.type="button";b.className="hero-dot"+(index===activeIndex?" is-active":"");b.setAttribute("aria-label","Feature "+show.name);b.setAttribute("aria-pressed",String(index===activeIndex));b.addEventListener("click",()=>setSlide(index,true));dots.append(b)});
}
function setSlide(index,manual=false){
activeIndex=((index%shows.length)+shows.length)%shows.length;
drawDots();
const show=shows[activeIndex];window.FRAME_FEATURED_SHOW=show;
hero.classList.add("is-changing");if(fadeTimer)window.clearTimeout(fadeTimer);fadeTimer=window.setTimeout(()=>hero.classList.remove("is-changing"),420);
art.replaceChildren();const image=document.createElement("img");image.src=show.backdrop;image.alt="";image.decoding="async";image.fetchPriority="high";art.append(image);
poster.src=show.poster;poster.alt=show.name+" poster";kicker.textContent=show.eyebrow;subtitle.textContent=show.subtitle;title.textContent=show.name;description.textContent=show.description;
meta.replaceChildren();
const items=[show.categoryLabel,show.year,show.episodes+" Episodes","★ "+show.rating.toFixed(1)+" MDL",...show.genres];
items.forEach((value,index)=>{const span=document.createElement("span");span.textContent=value;if(index>3)span.className="tag";if(index===3)span.className="hero-rating";meta.append(span)});
const idx=$("hero-index");if(idx)idx.innerHTML="<span>"+String(activeIndex+1).padStart(2,"0")+"</span><span class='index-line'></span><span>"+String(shows.length).padStart(2,"0")+"</span>";
const saved=JSON.parse(localStorage.getItem("frame_demo_list")||"[]").includes(show.id);$("watchlist-button")?.classList.toggle("saved",saved);
if($("watchlist-button")){$("watchlist-button").textContent=saved?"✓":"＋";$("watchlist-button").setAttribute("aria-label",saved?"Remove from My List":"Add to My List")}
if(manual)restartTimer();
}
function restartTimer(){if(timer)window.clearInterval(timer);timer=null;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;timer=window.setInterval(()=>{if(!paused)setSlide(activeIndex+1)},5000)}
$("hero-prev")?.addEventListener("click",()=>setSlide(activeIndex-1,true));$("hero-next")?.addEventListener("click",()=>setSlide(activeIndex+1,true));
hero.addEventListener("mouseenter",()=>paused=true);hero.addEventListener("mouseleave",()=>paused=false);hero.addEventListener("focusin",()=>paused=true);hero.addEventListener("focusout",e=>{if(!hero.contains(e.relatedTarget))paused=false});
hero.addEventListener("pointerdown",e=>{if(e.target.closest("button,a"))return;pointerStart=e.clientX;paused=true});
hero.addEventListener("pointerup",e=>{if(pointerStart===null)return;const delta=e.clientX-pointerStart;pointerStart=null;if(Math.abs(delta)>55)setSlide(activeIndex+(delta<0?1:-1),true);paused=false});
hero.addEventListener("pointercancel",()=>{pointerStart=null;paused=false});
document.querySelectorAll("[data-category]").forEach(button=>{if(!button.classList.contains("category-chip"))return;button.addEventListener("click",()=>{document.querySelectorAll(".category-chip").forEach(b=>{const active=b===button;b.classList.toggle("is-active",active);b.setAttribute("aria-pressed",String(active))});const category=button.dataset.category;let shown=0;document.querySelectorAll(".show-tile").forEach(tile=>{tile.hidden=category!=="all"&&tile.dataset.category!==category;if(!tile.hidden)shown++});const empty=$("show-empty");if(empty)empty.hidden=shown>0})});
buildTiles();setSlide(0);restartTimer();if(typeof renderList==="function")renderList();renderPersonalizedRecommendations();
if(window.frameSupabase){window.frameSupabase.auth.onAuthStateChange(()=>{setTimeout(renderPersonalizedRecommendations,0)});}
window.addEventListener("pageshow",()=>renderPersonalizedRecommendations());
window.addEventListener("storage",e=>{if(e.key==="frame_demo_list")setSlide(activeIndex)});
})();