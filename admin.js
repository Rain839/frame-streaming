(() => {
 const $=id=>document.getElementById(id), sb=window.frameSupabase;
 const denied=$("admin-denied"), content=$("admin-content"), status=$("admin-status");
 if(!sb){status.textContent="Supabase unavailable";denied.hidden=false;return;}
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let user=null;
 async function check(){
  const {data:{session}}=await sb.auth.getSession();user=session?.user;
  if(!user){status.textContent="Sign in required";denied.hidden=false;return;}
  const {data:role,error}=await sb.from("user_roles").select("role").eq("user_id",user.id).maybeSingle();
  if(error||role?.role!=="admin"){status.textContent="Access denied";denied.hidden=false;return;}
  denied.hidden=true;content.hidden=false;status.textContent="Authenticated administrator";await loadAll();
 }
 async function loadAll(){await Promise.all([loadMembers(),loadReports(),loadComments()]);}
 async function loadMembers(){
  const {data,error}=await sb.from("profiles").select("id,display_name,bio,created_at").order("created_at",{ascending:false}).limit(100);
  $("members-list").innerHTML=error?'<p class="admin-empty">'+esc(error.message)+'</p>':(data||[]).map(p=>'<article class="admin-item"><div><strong>'+esc(p.display_name)+'</strong><p>'+esc(p.bio||"No bio")+'</p><small>'+esc(p.id)+'</small></div><small>Member</small></article>').join("")||'<p class="admin-empty">No members yet.</p>';
 }
 async function loadReports(){
  const {data,error}=await sb.from("reports").select("id,comment_id,reason,status,created_at,reporter_id").order("created_at",{ascending:false}).limit(100);
  $("reports-list").innerHTML=error?'<p class="admin-empty">'+esc(error.message)+'</p>':(data||[]).map(r=>'<article class="admin-item"><div><strong>Report · '+esc(r.status)+'</strong><p>'+esc(r.reason)+'</p><small>Comment: '+esc(r.comment_id||"not specified")+'</small></div><div><button data-report="'+esc(r.id)+'" data-status="reviewed">Mark reviewed</button> <button data-report="'+esc(r.id)+'" data-status="dismissed">Dismiss</button></div></article>').join("")||'<p class="admin-empty">No reports to review.</p>';
  $("reports-list").querySelectorAll("[data-report]").forEach(b=>b.addEventListener("click",async()=>{const {error}=await sb.from("reports").update({status:b.dataset.status}).eq("id",b.dataset.report);if(error)alert(error.message);else loadReports();}));
 }
 async function loadComments(){
  const {data,error}=await sb.from("comments").select("id,user_id,content,created_at").order("created_at",{ascending:false}).limit(100);
  $("comments-list").innerHTML=error?'<p class="admin-empty">'+esc(error.message)+'</p>':(data||[]).map(c=>'<article class="admin-item"><div><strong>Comment</strong><p>'+esc(c.content)+'</p><small>Author: '+esc(c.user_id)+' · '+esc(c.id)+'</small></div><button data-delete-comment="'+esc(c.id)+'">Delete comment</button></article>').join("")||'<p class="admin-empty">No comments yet.</p>';
  $("comments-list").querySelectorAll("[data-delete-comment]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("Delete this comment and its replies?"))return;const {error}=await sb.from("comments").delete().eq("id",b.dataset.deleteComment);if(error)alert(error.message);else loadAll();}));
 }
 $("refresh-admin").addEventListener("click",()=>loadAll());
 $("announcement-form").addEventListener("submit",async e=>{e.preventDefault();const {error}=await sb.from("announcements").insert({title:$("announcement-title").value.trim(),body:$("announcement-body").value.trim()});$("announcement-message").textContent=error?error.message:"Announcement published.";if(!error)e.target.reset();});
 check().catch(e=>{status.textContent="Could not verify access";denied.hidden=false;console.error(e);});
})();
