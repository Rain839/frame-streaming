(()=>{"use strict";
const data={
 "sunshine-through-the-rain":{
  name:"Sunshine Through the Rain",native:"今天是太阳雨",category:"Chinese drama",year:"2026",episodes:24,release:"2026",status:"Series catalogue",genres:["Youth","Romance","Drama"],
  poster:"https://static.tvmaze.com/uploads/images/medium_portrait/649/1624368.jpg",tile:"https://pbs.twimg.com/media/G7tM8CaasAAHDyU.jpg",
  synopsis:"Two biology students begin as rivals in the race for a scholarship. As they face family struggles and personal storms, they slowly become each other's safe place.",
  cast:"Yang Chaoyue and Dong Sicheng (WINWIN)",director:"Mao De Shu"
 },
 "100-days-of-deception":{
  name:"100 Days of Deception",native:"100일의 거짓말 · Also known as 100 Days of Lies",category:"Korean drama",year:"2026",episodes:16,release:"October 10 – November 29, 2026",status:"Completed",genres:["Historical","Spy","Romance"],
  poster:"https://image.tmdb.org/t/p/w500/b1g5Swp1QsRwrx0AoHUkZvdam1m.jpg",tile:"https://image.starnewskorea.com/21/2026/09/2026092310210269801_1.jpg",
  synopsis:"In 1930s Gyeongseong, a skilled pickpocket agrees to infiltrate the colonial government under a false identity. As an intelligence battle unfolds, she grows close to an elite interpreter who is hiding secrets of his own.",
  cast:"Kim You-jung, Park Jin-young, Kim Hyun-joo, Lee Mu-saeng and Jin Sun-kyu",director:"Yoo In-sik and Kim Yun-jin"
 },
 "tigers-sniff-the-rose":{
  name:"Tigers Sniff the Rose",native:"尚公主 · Shang Gong Zhu",category:"Chinese drama",year:"2026",episodes:40,release:"October 23 – November 11, 2026",status:"Completed",genres:["Historical","Political","Romance"],
  poster:"https://image.tmdb.org/t/p/w500/5OuUPWLwr5JKLZBhzF7antNWdvY.jpg",tile:"https://static.tvmaze.com/uploads/images/medium_portrait/646/1616348.jpg",
  synopsis:"Princess Mu Wanyao joins forces with Yan Shang, a young man of humble origins with an exceptional gift for strategy. Together, they challenge the fate laid out for them and work toward peace and prosperity.",
  cast:"Meng Ziyi, Li Yunrui, Quan Yilun and Wu Hankun",director:"Qin Zhen"
 }
};
const slug=document.body.dataset.showPage,show=data[slug],$=id=>document.getElementById(id);
if(!show){$("show-page-content").textContent="This show could not be found.";return}
document.title=show.name+" | FRAME";
$("show-name").textContent=show.name;$("show-native").textContent=show.native;
$("show-poster").src=show.poster;$("show-poster").alt=show.name+" poster";
$("show-backdrop").src=show.tile;$("show-backdrop").alt="";
$("show-synopsis").textContent=show.synopsis;
$("show-overline").textContent=show.category.toUpperCase()+" · "+show.year;
$("show-tags").replaceChildren(...show.genres.map(g=>{const s=document.createElement("span");s.textContent=g;return s}));
const stats=[
 ["Release",show.release],["Episodes",String(show.episodes)],["Status",show.status]
];
$("show-stats").replaceChildren(...stats.map(([label,value])=>{const item=document.createElement("div");item.className="show-detail-stat";const strong=document.createElement("strong");strong.textContent=value;const small=document.createElement("small");small.textContent=label;item.append(strong,small);return item}));
$("show-cast").textContent=show.cast;$("show-director").textContent=show.director;
const grid=$("show-episode-grid");
for(let n=1;n<=show.episodes;n++){
 const num=String(n).padStart(2,"0"),a=document.createElement("a");
 a.className="episode-card glass";a.href=slug==="sunshine-through-the-rain"?"episode-"+num+".html":"catalog-episode.html?show="+encodeURIComponent(slug)+"&episode="+n;
 a.dataset.search=(show.name+" episode "+n).toLowerCase();
 const thumb=document.createElement("span");thumb.className="episode-thumb";
 const img=document.createElement("img");img.src=show.tile;img.alt="";img.loading="lazy";img.decoding="async";
 const label=document.createElement("span");label.className="episode-thumb-number";label.textContent=num;thumb.append(img,label);
 const copy=document.createElement("span");copy.className="episode-label";
 const strong=document.createElement("strong");strong.textContent="Episode "+n;
 const small=document.createElement("small");small.textContent=slug==="sunshine-through-the-rain"?"Watch episode":"Video not added yet";
 copy.append(strong,small);
 const arrow=document.createElement("span");arrow.className="episode-arrow";arrow.textContent="▶";
 a.append(thumb,copy,arrow);grid.append(a);
}
$("show-episode-count").textContent=show.episodes+" EPISODES";
$("show-detail-note").textContent=slug==="sunshine-through-the-rain"?"All 24 episode pages and their current discussion threads are preserved.":"Episode listings are ready. Video playback will be available when authorized episode sources are added.";
})();