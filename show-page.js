(()=>{"use strict";
const data={
"sunshine-through-the-rain":{name:"Sunshine Through the Rain",native:"今天是太阳雨",category:"Chinese drama",year:"2026",episodes:24,rating:9.1,release:"2026",status:"Series catalogue",genres:["Youth","Romance","Drama"],poster:"https://static.tvmaze.com/uploads/images/medium_portrait/649/1624368.jpg",tile:"https://pbs.twimg.com/media/G7tM8CaasAAHDyU.jpg",synopsis:"Two biology students begin as rivals in the race for a scholarship. As they face family struggles and personal storms, they slowly become each other's safe place.",cast:"Yang Chaoyue and Dong Sicheng (WINWIN)",director:"Mao De Shu"},
"100-days-of-deception":{name:"100 Days of Deception",native:"100일의 거짓말 · Also known as 100 Days of Lies",category:"Korean drama",year:"2026",episodes:16,rating:9.1,release:"October 10 – November 29, 2026",status:"Completed",genres:["Historical","Spy","Romance"],poster:"https://image.tmdb.org/t/p/w500/b1g5Swp1QsRwrx0AoHUkZvdam1m.jpg",tile:"https://image.starnewskorea.com/21/2026/09/2026092310210269801_1.jpg",synopsis:"In 1930s Gyeongseong, a skilled pickpocket agrees to infiltrate the colonial government under a false identity. As an intelligence mission unfolds, her life becomes more complicated than she expected.",cast:"Kim You-jung, Park Jin-young, Kim Hyun-joo, Lee Mu-saeng and Jin Sun-kyu",director:"Yoo In-sik and Kim Yun-jin"},
"tigers-sniff-the-rose":{name:"Tigers Sniff the Rose",native:"尚公主 · Shang Gong Zhu",category:"Chinese drama",year:"2026",episodes:40,rating:8.1,release:"October 23 – November 11, 2026",status:"Completed",genres:["Historical","Political","Romance"],poster:"https://image.tmdb.org/t/p/w500/5OuUPWLwr5JKLZBhzF7antNWdvY.jpg",tile:"https://static.tvmaze.com/uploads/images/medium_portrait/646/1616348.jpg",synopsis:"Princess Mu Wanyao joins forces with Yan Shang, a young man of humble origins with an exceptional gift for strategy. Together, they challenge the fate laid out for them and work toward peace and prosperity.",cast:"Meng Ziyi, Li Yunrui, Quan Yilun and Wu Hankun",director:"Qin Zhen"},
"pursuit-of-jade":{name:"Pursuit of Jade",native:"逐玉 · Zhu Yu",category:"Chinese drama",year:"2026",episodes:40,rating:9.1,release:"March 6 – 26, 2026",status:"Completed",genres:["Historical","Romance","Political"],poster:"https://image.tmdb.org/t/p/w500/g2CSCJuWm7IcpuRjxySQvZcJYnp.jpg",tile:"https://image.springnews.co.th/uploads/images/contents/w1024/2026/03/4nUQoFcb6fc44E16dS80.webp?x-image-process=style%2Flg-webp",synopsis:"A determined young woman and a fallen noble enter a marriage of convenience. Their unexpected partnership is tested as they seek justice and face the demands of a changing world.",cast:"Zhang Linghe, Tian Xiwei, Ren Hao, Kong Xue’er and Deng Kai",director:"Zeng Qingjie"},
"shine-on-me":{name:"Shine on Me",native:"骄阳似我 · Jiao Yang Si Wo",category:"Chinese drama",year:"2025",episodes:36,rating:8.5,release:"December 22, 2025 – January 6, 2026",status:"Completed",genres:["Romance","Urban","Drama"],poster:"https://kvikmyndir.is/images/poster/tv_poster278577.jpg",tile:"https://static.wixstatic.com/media/cf3c02_916b7f91a27b4569832f5b0236af941e~mv2.jpg/v1/fill/w_736%2Ch_920%2Cal_c%2Cq_85/cf3c02_916b7f91a27b4569832f5b0236af941e~mv2.jpg",synopsis:"After university, Nie Xiguang moves into the working world and meets Lin Yusen, a former surgeon who has built a new career. The series follows their personal growth and changing relationships.",cast:"Song Weilong, Zhao Jinmai and Lai Weiming",director:"Chen Zhoufei"},
"if-wishes-could-kill":{name:"If Wishes Could Kill",native:"기리고 · Girigo",category:"Korean drama",year:"2026",episodes:8,rating:8.2,release:"April 24, 2026",status:"Completed",genres:["Mystery","Horror","Supernatural"],poster:"https://assets.gadgets360cdn.com/pricee/assets/product/202604/If_Wishes_Could_Kill_1_1775543723.jpg",tile:"https://cdn.www.looxk.com/w1200/q100/f_jpg/article-images/2026-04-14/66e07a94-fb3d-46bb-8194-55cbd462e737.jpg",synopsis:"A Korean supernatural mystery with a suspenseful school setting. This title contains mature horror themes.",cast:"Jeon So-young, Kang Mi-na, Baek Sun-ho, Hyun Woo-seok and Lee Hyo-je",director:"Park Youn-seo",contentNote:"TV-MA · Mature horror themes. Viewer discretion is advised."}
};
const slug=document.body.dataset.showPage,show=data[slug],$=id=>document.getElementById(id);
if(!show){$("show-page-content").textContent="This show could not be found.";return}
document.title=show.name+" | FRAME";$("show-name").textContent=show.name;$("show-native").textContent=show.native;
$("show-poster").src=show.poster;$("show-poster").alt=show.name+" poster";$("show-backdrop").src=show.tile;$("show-backdrop").alt="";
$("show-synopsis").textContent=show.synopsis;$("show-overline").textContent=show.category.toUpperCase()+" · "+show.year;
$("show-tags").replaceChildren(...show.genres.map(g=>{const s=document.createElement("span");s.textContent=g;return s}));
const stats=[["Release",show.release],["Episodes",String(show.episodes)],["MDL rating","★ "+show.rating.toFixed(1)+"/10"],["Status",show.status]];
$("show-stats").replaceChildren(...stats.map(([label,value])=>{const item=document.createElement("div");item.className="show-detail-stat";const strong=document.createElement("strong");strong.textContent=value;const small=document.createElement("small");small.textContent=label;item.append(strong,small);return item}));
const note=$("show-content-note");if(note){note.hidden=!show.contentNote;note.textContent=show.contentNote||""}
$("show-cast").textContent=show.cast;$("show-director").textContent=show.director;
const grid=$("show-episode-grid");
for(let n=1;n<=show.episodes;n++){const num=String(n).padStart(2,"0"),a=document.createElement("a");a.className="episode-card glass";a.href=slug==="sunshine-through-the-rain"?"episode-"+num+".html":"catalog-episode.html?show="+encodeURIComponent(slug)+"&episode="+n;a.dataset.search=(show.name+" episode "+n).toLowerCase();
const thumb=document.createElement("span");thumb.className="episode-thumb";const img=document.createElement("img");img.src=show.tile;img.alt="";img.loading="lazy";img.decoding="async";const label=document.createElement("span");label.className="episode-thumb-number";label.textContent=num;thumb.append(img,label);
const copy=document.createElement("span");copy.className="episode-label";const strong=document.createElement("strong");strong.textContent="Episode "+n;const small=document.createElement("small");small.textContent=(slug==="sunshine-through-the-rain"||(slug==="100-days-of-deception"&&n<=16)||(slug==="tigers-sniff-the-rose"&&n<=15))?"Watch episode":"Video not added yet";copy.append(strong,small);
const arrow=document.createElement("span");arrow.className="episode-arrow";arrow.textContent="▶";a.append(thumb,copy,arrow);grid.append(a)}
$("show-episode-count").textContent=show.episodes+" EPISODES";
$("show-detail-note").textContent=slug==="sunshine-through-the-rain"?"All 24 episode pages and their current discussion threads are preserved.":(slug==="100-days-of-deception"?"Episodes 1–16 are ready to watch. More episode videos will be added as sources become available.":(slug==="tigers-sniff-the-rose"?"Episodes 1–15 are ready to watch. More episode videos will be added as they become available.":"Episode listings are ready. Video playback will be available when authorized episode sources are added."));

/* Episode availability: 100 Days of Deception Episodes 1–16 have video sources. */
/* Personalized catalogue recommendations based on shared genres and drama type. */
const recommendationCandidates=Object.entries(data).filter(([id])=>id!==slug).map(([id,item])=>{
 const shared=show.genres.filter(g=>item.genres.includes(g));
 const sameCategory=item.category===show.category;
 return {id,item,shared,score:shared.length*3+(sameCategory?2:0)};
}).sort((a,b)=>b.score-a.score||b.item.rating-a.item.rating).slice(0,4);
if(recommendationCandidates.length){
 const section=document.createElement("section");section.className="show-recommendations";
 const heading=document.createElement("div");heading.className="show-recommendations-heading";
 const copy=document.createElement("div");const eyebrow=document.createElement("p");eyebrow.className="section-overline";eyebrow.textContent="KEEP DISCOVERING";
 const title=document.createElement("h2");title.textContent="More Like This";
 const intro=document.createElement("p");intro.className="show-recommendations-intro";intro.textContent="If you enjoyed "+show.name+", you might like these too.";
 copy.append(eyebrow,title,intro);heading.append(copy);
 const grid=document.createElement("div");grid.className="show-recommendations-grid";
 recommendationCandidates.forEach(({id,item,shared})=>{
  const link=document.createElement("a");link.className="show-recommendation-card glass";link.href=({ "sunshine-through-the-rain":"show-sunshine.html","100-days-of-deception":"show-100-days-of-deception.html","tigers-sniff-the-rose":"show-tigers-sniff-the-rose.html","pursuit-of-jade":"show-pursuit-of-jade.html","shine-on-me":"show-shine-on-me.html","if-wishes-could-kill":"show-if-wishes-could-kill.html" })[id];
  const image=document.createElement("img");image.src=item.poster;image.alt=item.name+" poster";image.loading="lazy";image.decoding="async";
  const details=document.createElement("span");details.className="show-recommendation-copy";
  const name=document.createElement("strong");name.textContent=item.name;
  const meta=document.createElement("small");meta.textContent=item.category+" · "+item.year;
  const rating=document.createElement("span");rating.className="show-recommendation-rating";rating.textContent="★ "+item.rating.toFixed(1)+" MDL";
  const reason=document.createElement("small");reason.className="show-recommendation-reason";reason.textContent=shared.length?"Because you like "+shared.slice(0,2).join(" & "):"Another "+item.category+" to explore";
  details.append(name,meta,rating,reason);link.append(image,details);grid.append(link);
 });
 section.append(heading,grid);
 const ratingSection=$("show-ratings");
 if(ratingSection)ratingSection.before(section);else $("show-page-content").append(section);
}
})();