(() => {
 const sb=window.frameSupabase;
 const section=document.getElementById("announcement-section");
 const list=document.getElementById("announcement-list");
 const expand=document.getElementById("announcement-expand");
 if(!section||!list||!sb)return;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const dateLabel=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?"":d.toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"});};
 let announcements=[],popupQueue=[];
 const isArchive=document.body.dataset.announcementsPage==="true";
 function makeRow(item){
  const row=document.createElement("article");row.className="announcement-row";
  const meta=document.createElement("div");meta.className="announcement-row-meta";
  const badge=document.createElement("span");badge.className="announcement-category "+(item.category==="announcement"?"announcement":item.category==="major"?"major":"minor");badge.textContent=item.category==="major"?"Major update":item.category==="announcement"?"Announcement":"Minor update";
  const date=document.createElement("time");date.textContent=dateLabel(item.published_at||item.created_at);meta.append(badge,date);
  const copy=document.createElement("div");copy.className="announcement-row-copy";
  const title=document.createElement("strong");title.textContent=item.title;
  const body=document.createElement("p");body.textContent=item.body;
  copy.append(title,body);row.append(meta,copy);return row;
 }
 function renderList(){
  list.replaceChildren();
  const visible=isArchive?announcements:announcements.slice(0,1);
  if(!visible.length){const empty=document.createElement("p");empty.className="announcement-empty";empty.textContent="Approved announcements will appear here.";list.append(empty);}
  else visible.forEach(item=>list.append(makeRow(item)));
  if(!isArchive){expand.hidden=false;}
 }
 function ensurePopup(){
  let overlay=document.getElementById("announcement-popup");
  if(overlay)return overlay;
  overlay=document.createElement("div");overlay.id="announcement-popup";overlay.className="announcement-popup-backdrop";overlay.hidden=true;
  const dialog=document.createElement("section");dialog.className="announcement-popup-dialog glass";dialog.setAttribute("role","dialog");dialog.setAttribute("aria-modal","true");dialog.setAttribute("aria-labelledby","announcement-popup-title");
  const kicker=document.createElement("p");kicker.className="announcement-popup-kicker";kicker.textContent="FRAME · ANNOUNCEMENT";
  const category=document.createElement("span");category.className="announcement-category";category.id="announcement-popup-category";
  const title=document.createElement("h2");title.id="announcement-popup-title";
  const body=document.createElement("p");body.id="announcement-popup-body";
  const date=document.createElement("small");date.id="announcement-popup-date";
  const close=document.createElement("button");close.type="button";close.className="primary-btn";close.id="announcement-popup-close";close.textContent="Got it";
  dialog.append(kicker,category,title,body,date,close);overlay.append(dialog);document.body.append(overlay);
  close.addEventListener("click",markPopupSeen);
  return overlay;
 }
 function seenIds(){try{const ids=JSON.parse(localStorage.getItem("frame_seen_announcements_v1")||"[]");return Array.isArray(ids)?ids:[]}catch{return[]}}
 function markPopupSeen(){
  const overlay=ensurePopup(),id=overlay.dataset.announcementId;
  const seen=seenIds();if(id&&!seen.includes(id)){seen.push(id);localStorage.setItem("frame_seen_announcements_v1",JSON.stringify(seen.slice(-300)));}
  overlay.hidden=true;overlay.dataset.announcementId="";
  window.setTimeout(showNextPopup,220);
 }
 function showNextPopup(){
  if(!popupQueue.length)return;
  const item=popupQueue.shift(),overlay=ensurePopup();
  overlay.dataset.announcementId=String(item.id);
  const category=document.getElementById("announcement-popup-category");
  category.className="announcement-category "+(item.category==="announcement"?"announcement":item.category==="major"?"major":"minor");
  category.textContent=item.category==="major"?"Major update":item.category==="announcement"?"Announcement":"Minor update";
  document.getElementById("announcement-popup-title").textContent=item.title;
  document.getElementById("announcement-popup-body").textContent=item.body;
  document.getElementById("announcement-popup-date").textContent="Published "+dateLabel(item.published_at||item.created_at);
  overlay.hidden=false;
 }
 async function showPopupsForNonAdmins(rows){
  // The public announcement board must never depend on the popup/session check.
  // If guest auth state or role lookup is unavailable, simply skip the popup.
  try{
   let isAdmin=false;
   const {data:{session},error:sessionError}=await sb.auth.getSession();
   if(sessionError)throw sessionError;
   if(session?.user){
    const {data:role,error:roleError}=await sb.from("user_roles").select("role").eq("user_id",session.user.id).maybeSingle();
    if(roleError)throw roleError;
    isAdmin=role?.role==="admin";
   }
   if(isAdmin)return;
   const seen=seenIds();
   // Show only the newest published update. Older unseen updates stay in the archive
   // and are never queued as popups.
   const latest=rows[0];
   popupQueue=latest&&!seen.includes(latest.id)?[latest]:[];
   showNextPopup();
  }catch(error){
   console.warn("FRAME announcement popup skipped; published announcements remain visible:",error);
  }
 }
 async function load(){
  try{
   const {data,error}=await sb.from("announcements").select("id,title,body,category,published_at,created_at").eq("status","published").order("published_at",{ascending:false}).limit(100);
   if(error)throw error;
   announcements=data||[];section.hidden=false;renderList();
   if(isArchive){const count=document.getElementById("announcement-count");if(count)count.textContent=announcements.length+" PUBLISHED";}
   await showPopupsForNonAdmins(announcements);
  }catch(error){
   console.warn("FRAME announcements could not be loaded:",error);
   section.hidden=true;
  }
 }
 
 load();
})();
