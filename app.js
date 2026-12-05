const $ = (id) => document.getElementById(id);
const USER_KEY = "frame_demo_user";
const LIST_KEY = "frame_demo_list";
const TITLE = {id:"big-buck-bunny",name:"Big Buck Bunny",image:"https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=400&q=80"};
let toastTimer;
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2200)}
function user(){try{return JSON.parse(localStorage.getItem(USER_KEY))}catch{return null}}
function list(){try{return JSON.parse(localStorage.getItem(LIST_KEY))||[]}catch{return []}}
function renderUser(){const u=user();$("profile-label").textContent=u?u.name:"Guest";$("avatar").textContent=u?u.name.charAt(0).toUpperCase():"G";$("profile-button").title=u?"Account menu — tap to log out":"Sign in"}
function renderList(){const saved=list().includes(TITLE.id);$("watchlist-button").classList.toggle("saved",saved);$("watchlist-button").textContent=saved?"✓":"＋";$("watchlist-button").setAttribute("aria-label",saved?"Remove from My List":"Add to My List");$("my-list-panel").innerHTML=saved?'<div class="saved-item"><img class="saved-thumb" src="'+TITLE.image+'" alt=""><div><strong>'+TITLE.name+'</strong><p>Saved to your list · <button id="remove-saved" style="background:none;border:0;color:#c5d4ca;padding:0;text-decoration:underline;font-size:10px">Remove</button></p></div></div>':'<span class="list-icon">＋</span><div><strong>Your watchlist starts here</strong><p>Save a title and it will appear in your personal list.</p></div>';const remove=$("remove-saved");if(remove)remove.addEventListener("click",()=>toggleList())}
function toggleList(){let items=list();if(items.includes(TITLE.id)){items=items.filter(x=>x!==TITLE.id);$("list-feedback").textContent="Removed";toast("Removed from My List")}else{items.push(TITLE.id);$("list-feedback").textContent="Added to your list";toast("Added to My List")}localStorage.setItem(LIST_KEY,JSON.stringify(items));renderList()}
function openModal(id){$(id).hidden=false}
function closeModal(id){$(id).hidden=true}
function play(){openModal("player-modal");const v=$("video");v.currentTime=0;const p=v.play();if(p&&p.catch)p.catch(()=>toast("Tap play in the video controls to start"))}
$("hero-play").addEventListener("click",play);$("card-play").addEventListener("click",play);$("details-play").addEventListener("click",()=>{closeModal("details-modal");play()});
$("hero-details").addEventListener("click",()=>openModal("details-modal"));
$("player-close").addEventListener("click",()=>{const v=$("video");v.pause();closeModal("player-modal")});
$("watchlist-button").addEventListener("click",toggleList);
$("profile-button").addEventListener("click",()=>{if(user()){if(confirm("Log out of this demo session?")){localStorage.removeItem(USER_KEY);renderUser();toast("You are now logged out")}}else openModal("auth-modal")});
$("login-form").addEventListener("submit",e=>{e.preventDefault();const name=$("display-name").value.trim();if(!name)return;localStorage.setItem(USER_KEY,JSON.stringify({name}));renderUser();closeModal("auth-modal");$("login-form").reset();toast("Welcome to FRAME, "+name)});
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(backdrop=>backdrop.addEventListener("click",e=>{if(e.target===backdrop)backdrop.hidden=true}));
$("search-toggle").addEventListener("click",()=>{$("search-wrap").classList.toggle("open");if($("search-wrap").classList.contains("open"))$("search-input").focus()});
$("search-input").addEventListener("input",e=>{const match=TITLE.name.toLowerCase().includes(e.target.value.toLowerCase());$("title-card").style.display=match?"flex":"none";$("search-empty").hidden=match||!e.target.value.trim()});
renderUser();renderList();