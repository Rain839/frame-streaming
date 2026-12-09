(() => {
 const $=id=>document.getElementById(id), sb=window.frameSupabase;
 const denied=$("admin-denied"), content=$("admin-content"), status=$("admin-status");
 if(!sb){status.textContent="Supabase unavailable";denied.hidden=false;return;}
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const dateLabel=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?"":d.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});};
 let user=null, currentReview=null, updateRows=[];
 function categoryLabel(value){return value==="major"?"Major update":value==="announcement"?"Announcement":"Minor update";}
 function applySectionLimit(listId){
  const list=$(listId);
  if(!list)return;
  const items=Array.from(list.children).filter(item=>item.matches(".admin-item"));
  const old=list.parentElement.querySelector(".admin-list-toggle");
  if(old)old.remove();
  items.forEach((item,index)=>{item.hidden=index>=3;});
  if(items.length<=3)return;
  const toggle=document.createElement("button");
  toggle.type="button";
  toggle.className="admin-list-toggle secondary-btn glass";
  toggle.textContent="Show more";
  toggle.setAttribute("aria-expanded","false");
  toggle.addEventListener("click",()=>{
   const expanded=toggle.getAttribute("aria-expanded")==="true";
   const nextExpanded=!expanded;
   items.forEach((item,index)=>{item.hidden=!nextExpanded&&index>=3;});
   toggle.setAttribute("aria-expanded",String(nextExpanded));
   toggle.textContent=nextExpanded?"Hide":"Show more";
  });
  list.insertAdjacentElement("afterend",toggle);
 }
 async function check(){
  const {data:{session}}=await sb.auth.getSession();user=session?.user;
  if(!user){status.textContent="Sign in required";denied.hidden=false;return;}
  const {data:role,error}=await sb.from("user_roles").select("role").eq("user_id",user.id).maybeSingle();
  if(error||role?.role!=="admin"){status.textContent="Access denied";denied.hidden=false;return;}
  denied.hidden=true;content.hidden=false;status.textContent="Authenticated administrator";await loadAll();
 }
 async function loadAll(){
  await Promise.all([loadMembers(),loadReports(),loadComments()]);
  await syncUpdateFeed();
  await Promise.all([loadSiteUpdates(),loadPublishedAnnouncements()]);
  const pending=updateRows.filter(row=>row.status==="pending");
  if(pending.length&&!currentReview)openReview(pending[0]);
 }
 async function syncUpdateFeed(){
  try{
   const response=await fetch("https://raw.githubusercontent.com/Rain839/frame-streaming/main/updates.json?fresh="+Date.now(),{cache:"no-store"});
   if(!response.ok)throw new Error("The automatic update feed is not available yet.");
   const feed=await response.json(), entries=Array.isArray(feed.updates)?feed.updates:[];
   if(!entries.length)return;
   const rows=entries.map(item=>({
    source_sha:item.source_sha,
    title:item.title||"FRAME website update",
    body:item.summary||"A website update is ready for review.",
    category:item.category==="major"?"major":"minor",
    status:"pending",
    commit_url:item.commit_url||null,
    files:Array.isArray(item.files)?item.files:[],
    commits:Array.isArray(item.commits)?item.commits:[],
    committed_at:item.committed_at||new Date().toISOString()
   })).filter(row=>typeof row.source_sha==="string"&&row.source_sha.length>0);
   if(!rows.length)return;
   const {error}=await sb.from("site_update_reviews").upsert(rows,{onConflict:"source_sha",ignoreDuplicates:true});
   if(error)throw error;
  }catch(error){
   console.warn("FRAME update-feed sync:",error);
   const list=$("site-update-list");
   if(list&&!list.children.length)list.innerHTML='<p class="admin-empty">Automatic update review is not ready. Run announcement-updates-migration.sql in Supabase and check GitHub Actions.</p>';
  }
 }
 async function loadSiteUpdates(){
  const {data,error}=await sb.from("site_update_reviews").select("*").order("committed_at",{ascending:false}).limit(100);
  const list=$("site-update-list");
  if(error){list.innerHTML='<p class="admin-empty">Could not load site updates. Run the announcement-updates-migration.sql migration in Supabase. '+esc(error.message)+'</p>';updateRows=[];$("pending-update-count").textContent="0 pending";return;}
  updateRows=data||[];
  const pending=updateRows.filter(row=>row.status==="pending").length;
  $("pending-update-count").textContent=pending+" pending";
  const visibleRows=updateRows.filter(row=>row.status!=="dismissed");
  list.innerHTML=visibleRows.length?visibleRows.map(row=>{
   const state=row.status==="pending"?"Awaiting approval":"Published";
   return '<article class="admin-item admin-update-item"><div class="admin-update-copy"><div class="admin-update-titleline"><strong>'+esc(row.title)+'</strong><span class="admin-category '+esc(row.category)+'">'+esc(categoryLabel(row.category))+'</span></div><p>'+esc(row.body)+'</p><small>'+esc(state)+' · Detected '+esc(dateLabel(row.committed_at))+'</small></div>'+(row.status==="pending"?'<button type="button" data-review-sha="'+esc(row.source_sha)+'">Review</button>':'<span class="admin-update-state">'+esc(state)+'</span>')+'</article>';
  }).join(""):'<p class="admin-empty">No website updates to show.</p>';
  applySectionLimit("site-update-list");
  list.querySelectorAll("[data-review-sha]").forEach(button=>button.addEventListener("click",()=>{const row=updateRows.find(item=>item.source_sha===button.dataset.reviewSha);if(row)openReview(row);}));
 }
 async function loadPublishedAnnouncements(){
  const {data,error}=await sb.from("announcements").select("id,title,body,category,published_at,created_at").eq("status","published").order("published_at",{ascending:false}).limit(100);
  const list=$("published-announcement-list");
  if(error){list.innerHTML='<p class="admin-empty">'+esc(error.message)+'</p>';return;}
  const rows=data||[];
  $("published-announcement-count").textContent=rows.length+" published";
  list.innerHTML=rows.length?rows.map(row=>'<article class="admin-item"><div class="admin-update-copy"><div class="admin-update-titleline"><strong>'+esc(row.title)+'</strong><span class="admin-category '+esc(row.category)+'">'+esc(categoryLabel(row.category))+'</span></div><p>'+esc(row.body)+'</p><small>Published '+esc(dateLabel(row.published_at||row.created_at))+'</small></div></article>').join(""):'<p class="admin-empty">Nothing has been published yet.</p>';
  applySectionLimit("published-announcement-list");
 }
 async function loadMembers(){
  const {data,error}=await sb.from("profiles").select("id,display_name,bio,created_at").order("created_at",{ascending:false}).limit(100);
  $("members-list").innerHTML=error?'<p class="admin-empty">'+esc(error.message)+'</p>':(data||[]).map(p=>'<article class="admin-item"><div><strong>'+esc(p.display_name)+'</strong><p>'+esc(p.bio||"No bio")+'</p><small>'+esc(p.id)+'</small></div><small>Member</small></article>').join("")||'<p class="admin-empty">No members yet.</p>';
  applySectionLimit("members-list");
 }
 async function loadReports(){
  const {data,error}=await sb.from("reports").select("id,comment_id,reason,status,created_at,reporter_id").order("created_at",{ascending:false}).limit(100);
  $("reports-list").innerHTML=error?'<p class="admin-empty">'+esc(error.message)+'</p>':(data||[]).map(r=>'<article class="admin-item"><div><strong>Report · '+esc(r.status)+'</strong><p>'+esc(r.reason)+'</p><small>Comment: '+esc(r.comment_id||"not specified")+'</small></div><div><button data-report="'+esc(r.id)+'" data-status="reviewed">Mark reviewed</button> <button data-report="'+esc(r.id)+'" data-status="dismissed">Dismiss</button></div></article>').join("")||'<p class="admin-empty">No reports to review.</p>';
  applySectionLimit("reports-list");
  $("reports-list").querySelectorAll("[data-report]").forEach(b=>b.addEventListener("click",async()=>{const {error}=await sb.from("reports").update({status:b.dataset.status}).eq("id",b.dataset.report);if(error)alert(error.message);else loadReports();}));
 }
 async function loadComments(){
  const {data,error}=await sb.from("comments").select("id,user_id,content,created_at").order("created_at",{ascending:false}).limit(100);
  $("comments-list").innerHTML=error?'<p class="admin-empty">'+esc(error.message)+'</p>':(data||[]).map(c=>'<article class="admin-item"><div><strong>Comment</strong><p>'+esc(c.content)+'</p><small>Author: '+esc(c.user_id)+' · '+esc(c.id)+'</small></div><button data-delete-comment="'+esc(c.id)+'">Delete comment</button></article>').join("")||'<p class="admin-empty">No comments yet.</p>';
  applySectionLimit("comments-list");
  $("comments-list").querySelectorAll("[data-delete-comment]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("Delete this comment and its replies?"))return;const {error}=await sb.from("comments").delete().eq("id",b.dataset.deleteComment);if(error)alert(error.message);else loadAll();}));
 }
 function openReview(row){
  currentReview=row;
  $("review-source-summary").textContent="Detected website change · "+dateLabel(row.committed_at)+(row.files?.length?" · Files changed: "+row.files.length:"");
  $("review-update-title").value=row.title||"FRAME website update";
  $("review-update-body").value=row.body||"A website update is ready for review.";
  $("review-update-category").value=row.category==="major"?"major":"minor";
  $("review-message").textContent="";
  $("update-review-modal").hidden=false;
 }
 function closeReview(){ $("update-review-modal").hidden=true;currentReview=null; }
 async function saveReviewStatus(nextStatus,announcementId){
  if(!currentReview)return {error:new Error("No update selected.")};
  return await sb.from("site_update_reviews").update({
   status:nextStatus,
   reviewed_at:new Date().toISOString(),
   title:$("review-update-title").value.trim()||currentReview.title,
   body:$("review-update-body").value.trim()||currentReview.body,
   category:$("review-update-category").value
  ,announcement_id:announcementId||null}).eq("source_sha",currentReview.source_sha);
 }
 async function publishCurrentReview(event){
  event.preventDefault();if(!currentReview)return;
  const title=$("review-update-title").value.trim(),body=$("review-update-body").value.trim(),category=$("review-update-category").value;
  if(!title||!body)return;
  $("review-message").textContent="Publishing…";
  let announcementId=null;
  const {data:existing,error:existingError}=await sb.from("announcements").select("id").eq("source_commit",currentReview.source_sha).maybeSingle();
  if(existingError){$("review-message").textContent=existingError.message;return;}
  if(existing?.id)announcementId=existing.id;
  else{
   const {data,error}=await sb.from("announcements").insert({
    title,body,category,status:"published",source_commit:currentReview.source_sha,published_at:new Date().toISOString()
   }).select("id").single();
   if(error){$("review-message").textContent=error.message;return;}
   announcementId=data.id;
  }
  const result=await saveReviewStatus("published",announcementId);
  if(result.error){$("review-message").textContent="Announcement was created, but the review status could not be updated: "+result.error.message;return;}
  closeReview();await Promise.all([loadSiteUpdates(),loadPublishedAnnouncements()]);
  const next=updateRows.find(row=>row.status==="pending");
  if(next)openReview(next);
 }
 async function dismissCurrentReview(){
  if(!currentReview)return;
  $("review-message").textContent="Dismissing…";
  const result=await saveReviewStatus("dismissed",null);
  if(result.error){$("review-message").textContent=result.error.message;return;}
  closeReview();await loadSiteUpdates();
  const next=updateRows.find(row=>row.status==="pending");
  if(next)openReview(next);
 }
 async function syncBunnyVideos(){
  const button=$("sync-bunny-videos"),message=$("bunny-sync-message"),results=$("bunny-sync-results");
  const progress=$("bunny-sync-progress"),phase=$("bunny-sync-phase"),bar=$("bunny-sync-bar");
  const phases=[
   "Connecting to the secure sync service…",
   "Checking Bunny collections and finished videos…",
   "Matching episode titles and saving links…"
  ];
  let phaseIndex=0;
  button.disabled=true;button.textContent="Syncing…";message.textContent="";results.innerHTML="";
  progress.hidden=false;phase.textContent=phases[0];bar.setAttribute("aria-valuetext",phases[0]);
  const phaseTimer=setInterval(()=>{
   phaseIndex=Math.min(phaseIndex+1,phases.length-1);
   phase.textContent=phases[phaseIndex];
   bar.setAttribute("aria-valuetext",phases[phaseIndex]);
  },3500);
  try{
   const {data,error}=await sb.functions.invoke("sync-bunny-videos",{body:{}});
   if(error)throw error;
   if(data?.error)throw new Error(data.error);
   const conflicts=Array.isArray(data.conflicts)?data.conflicts:[];
   phase.textContent="Sync finished successfully.";
   message.textContent="Sync complete. "+(data.added||0)+" new episode link(s) added; "+(data.alreadyPresent||0)+" already synced.";
   const lines=[
    "Collections checked: "+(data.collectionsChecked||0),
    "Collections with videos: "+((data.matchedCollections||[]).join(", ")||"None"),
    "Videos still encoding: "+(data.unfinished||0),
    "Titles without an episode number: "+(data.unrecognizedTitles||0)
   ];
   if(conflicts.length)lines.push("Episode conflicts (existing links kept): "+conflicts.join("; "));
   results.innerHTML=lines.map(line=>'<p class="admin-empty">'+esc(line)+'</p>').join("");
  }catch(error){
   console.error("Bunny sync:",error);
   let detail="";
   if(error?.context){
    try{
     const response=typeof error.context.clone==="function"?error.context.clone():error.context;
     const body=await response.json();
     detail=body?.error||body?.message||(typeof body==="string"?body:JSON.stringify(body));
    }catch(parseError){
     try{
      const response=typeof error.context.clone==="function"?error.context.clone():error.context;
      detail=await response.text();
     }catch(textError){}
    }
   }
   phase.textContent="Sync stopped — check the error message below.";
   message.textContent="Sync failed: "+(detail||error.message||"Check the Edge Function logs.");
  }finally{
   clearInterval(phaseTimer);
   button.disabled=false;button.textContent="Sync Bunny Videos";
   progress.hidden=true;
  }
 }
 $("sync-bunny-videos").addEventListener("click",syncBunnyVideos);
 $("refresh-admin").addEventListener("click",()=>loadAll());
 $("announcement-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const {error}=await sb.from("announcements").insert({
   title:$("announcement-title").value.trim(),
   body:$("announcement-body").value.trim(),
   category:$("announcement-category").value,
   status:"published",
   published_at:new Date().toISOString()
  });
  $("announcement-message").textContent=error?error.message:"Announcement published.";
  if(!error){e.target.reset();await loadPublishedAnnouncements();}
 });
 $("update-review-form").addEventListener("submit",publishCurrentReview);
 $("review-later").addEventListener("click",closeReview);
 $("review-dismiss").addEventListener("click",dismissCurrentReview);
 check().catch(e=>{status.textContent="Could not verify access";denied.hidden=false;console.error(e);});
})();
