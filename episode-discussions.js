(() => {
  const sb=window.frameSupabase, episodeId=Number(document.body.dataset.episode), $=id=>document.getElementById(id);
  const list=$("discussion-list"),form=$("discussion-form"),input=$("discussion-input"),status=$("discussion-status");
  if(!sb||!list||!form)return;
  const url=(bucket,path)=>path?sb.storage.from(bucket).getPublicUrl(path).data.publicUrl:"";
  const say=v=>status.textContent=v;
  const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
  async function load(){
    say("Loading Episode "+episodeId+" discussion…");
    const {data:comments,error}=await sb.from("comments").select("id,user_id,content,created_at").eq("episode_id",episodeId).order("created_at",{ascending:false});
    if(error){say("Could not load discussion: "+error.message);return}
    const ids=[...new Set((comments||[]).map(c=>c.user_id))];let profiles={};
    if(ids.length){const {data,error:e}=await sb.from("profiles").select("id,display_name,avatar_path,banner_path").in("id",ids);if(e){say("Could not load profiles: "+e.message);return}(data||[]).forEach(p=>profiles[p.id]=p)}
    list.replaceChildren();
    if(!comments?.length)list.append(el("p","discussion-empty","No discussions yet. Be the first to start one for Episode "+episodeId+"."));
    (comments||[]).forEach(c=>{
      const p=profiles[c.user_id]||{},card=el("article","discussion-card"),banner=el("div","discussion-banner"),head=el("div","discussion-author"),avatar=el("img","discussion-avatar"),name=el("a","discussion-name",p.display_name||"FRAME User");
      const b=url("banners",p.banner_path);if(b)banner.style.backgroundImage='url("'+b+'")';
      const a=url("avatars",p.avatar_path);if(a)avatar.src=a;avatar.alt="";
      name.href="profile.html?id="+encodeURIComponent(c.user_id);
      head.append(avatar,name,el("time","discussion-date",new Date(c.created_at).toLocaleString()));
      card.append(banner,head,el("p","discussion-content",c.content));list.append(card);
    });
    say((comments||[]).length+" discussion post(s) for Episode "+episodeId);
  }
  async function authState(){
    const {data:{session}}=await sb.auth.getSession(),ok=!!session?.user;
    input.disabled=!ok;form.querySelector("button").disabled=!ok;
    if(!ok)say("Sign in to join this episode's discussion.");
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();const {data:{session}}=await sb.auth.getSession();
    if(!session?.user){say("Please sign in before posting.");return}
    const content=input.value.trim();if(!content)return;
    const button=form.querySelector("button");button.disabled=true;say("Posting…");
    const {error}=await sb.from("comments").insert({user_id:session.user.id,episode_id:episodeId,content});
    button.disabled=false;if(error){say("Could not post: "+error.message);return}
    input.value="";await load();await authState();
  });
  authState();load();sb.auth.onAuthStateChange(()=>authState());
})();