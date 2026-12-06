(() => {
  const sb=window.frameSupabase, episodeId=Number(document.body.dataset.episode), $=id=>document.getElementById(id);
  const list=$("discussion-list"),form=$("discussion-form"),input=$("discussion-input"),status=$("discussion-status");
  if(!sb||!list||!form||!input||!status)return;
  const MAX_FILE=10*1024*1024;
  const EMOJIS=["❤️","😂","😍","😮","😢","👏"];
  let currentUser=null;
  const say=v=>status.textContent=v;
  const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
  const url=(bucket,path)=>path?sb.storage.from(bucket).getPublicUrl(path).data.publicUrl:"";
  const escapeName=s=>String(s||"FRAME User");
  const profileLink=(id,name)=>{
    const a=el("a","discussion-name",escapeName(name));a.href="profile.html?id="+encodeURIComponent(id);return a;
  };
  const adminBadge=()=>{
    const badge=el("span","frame-admin-badge","ADMIN");
    badge.setAttribute("aria-label","FRAME administrator");
    return badge;
  };
  const author=(userId,profile,createdAt,adminIds)=>{
    const p=profile||{},wrap=el("div","discussion-author"),link=el("a","discussion-avatar-link");
    link.href="profile.html?id="+encodeURIComponent(userId);
    const avatar=el("img","discussion-avatar"),src=url("avatars",p.avatar_path);
    if(src)avatar.src=src;
    avatar.alt=escapeName(p.display_name)+"'s profile picture";
    link.append(avatar);
    wrap.append(link,profileLink(userId,p.display_name));
    if(adminIds?.has(userId))wrap.append(adminBadge());
    wrap.append(el("time","discussion-date",new Date(createdAt).toLocaleString()));
    return wrap;
  };
  const mediaNode=(path,type)=>{
    if(!path)return null;
    const src=url("discussion-media",path);
    if(type==="image/gif"||type==="image/png"||type==="image/jpeg"||type==="image/webp"){
      const img=el("img","discussion-media-image");img.src=src;img.alt="Image attached to discussion";img.loading="lazy";return img;
    }
    return null;
  };
  async function uploadMedia(file){
    if(!file)return {path:null,type:null};
    if(!["image/gif","image/png","image/jpeg","image/webp"].includes(file.type))throw new Error("Please choose a GIF, PNG, JPG, or WebP image.");
    if(file.size>MAX_FILE)throw new Error("Images and GIFs must be 10 MB or smaller.");
    const ext=({ "image/gif":"gif","image/png":"png","image/jpeg":"jpg","image/webp":"webp"})[file.type];
    const path=currentUser.id+"/"+crypto.randomUUID()+"."+ext;
    const {error}=await sb.storage.from("discussion-media").upload(path,file,{contentType:file.type,upsert:false});
    if(error)throw error;
    return {path,type:file.type};
  }
  function makeUploadControl(targetForm){
    const label=el("label","discussion-upload-label","Add image / GIF");
    const picker=el("input","discussion-file");picker.type="file";picker.accept="image/gif,image/png,image/jpeg,image/webp";
    label.append(picker);
    const hint=el("span","discussion-file-hint","GIF, PNG, JPG or WebP · max 10 MB");
    targetForm.append(label,hint);
    return picker;
  }
  const topPicker=makeUploadControl(form);
  const topPreview=el("div","discussion-upload-preview");form.insertBefore(topPreview,form.querySelector("button"));
  topPicker.addEventListener("change",()=>previewFile(topPicker,topPreview));
  function previewFile(picker,preview){
    preview.replaceChildren();
    const file=picker.files?.[0];if(!file)return;
    const img=el("img","discussion-preview-image");img.src=URL.createObjectURL(file);img.alt="Selected upload preview";
    const remove=el("button","discussion-remove-file","Remove");remove.type="button";remove.addEventListener("click",()=>{picker.value="";preview.replaceChildren();URL.revokeObjectURL(img.src)});
    preview.append(img,remove);
  }
  function reactionSummary(reactions){
    const bar=el("div","discussion-reaction-summary");
    const counts={like:0,dislike:0};const emojiCounts={};
    (reactions||[]).forEach(r=>{if(r.reaction_type==="like"||r.reaction_type==="dislike")counts[r.reaction_type]++;else if(r.emoji)emojiCounts[r.emoji]=(emojiCounts[r.emoji]||0)+1});
    if(counts.like)bar.append(el("span","discussion-reaction-count","👍 "+counts.like));
    if(counts.dislike)bar.append(el("span","discussion-reaction-count","👎 "+counts.dislike));
    Object.entries(emojiCounts).forEach(([emoji,count])=>bar.append(el("span","discussion-reaction-count",emoji+" "+count)));
    if(!bar.childNodes.length)bar.hidden=true;
    return bar;
  }
  async function setReaction(commentId,type,emoji){
    if(!currentUser){say("Sign in to react to comments.");return}
    const {data:existing,error:readError}=await sb.from("comment_reactions").select("reaction_type,emoji").eq("comment_id",commentId).eq("user_id",currentUser.id).maybeSingle();
    if(readError){say("Could not check reaction: "+readError.message);return}
    const same=existing&&existing.reaction_type===type&&(type!=="emoji"||existing.emoji===emoji);
    let result;
    if(same)result=await sb.from("comment_reactions").delete().eq("comment_id",commentId).eq("user_id",currentUser.id);
    else result=await sb.from("comment_reactions").upsert({comment_id:commentId,user_id:currentUser.id,reaction_type:type,emoji:type==="emoji"?emoji:null},{onConflict:"comment_id,user_id"});
    if(result.error){say("Could not save reaction: "+result.error.message);return}
    await load();
  }
  function reactionControls(commentId,reactions){
    const wrap=el("div","discussion-actions"),own=(reactions||[]).find(r=>r.user_id===currentUser?.id);
    const likes=(reactions||[]).filter(r=>r.reaction_type==="like").length;
    const dislikes=(reactions||[]).filter(r=>r.reaction_type==="dislike").length;
    const like=el("button","discussion-action-btn"+(own?.reaction_type==="like"?" is-active":""),"👍 Like "+likes);like.type="button";like.disabled=!currentUser;like.addEventListener("click",()=>setReaction(commentId,"like",null));
    const dislike=el("button","discussion-action-btn"+(own?.reaction_type==="dislike"?" is-active":""),"👎 Dislike "+dislikes);dislike.type="button";dislike.disabled=!currentUser;dislike.addEventListener("click",()=>setReaction(commentId,"dislike",null));
    wrap.append(like,dislike);
    const emojiWrap=el("div","discussion-emoji-picker");
    EMOJIS.forEach(emoji=>{const count=(reactions||[]).filter(r=>r.reaction_type==="emoji"&&r.emoji===emoji).length;const b=el("button","discussion-emoji-btn"+(own?.reaction_type==="emoji"&&own.emoji===emoji?" is-active":""),emoji+(count?" "+count:""));b.type="button";b.title="React with "+emoji;b.disabled=!currentUser;b.addEventListener("click",()=>setReaction(commentId,"emoji",emoji));emojiWrap.append(b)});
    wrap.append(emojiWrap);return wrap;
  }
  function replyForm(commentId){
    const f=el("form","discussion-reply-form"),ta=el("textarea","discussion-reply-input");ta.maxLength=2000;ta.placeholder=currentUser?"Write a reply…":"Sign in to reply";ta.disabled=!currentUser;ta.required=true;
    const b=el("button","discussion-reply-submit", "Reply");b.type="submit";b.disabled=!currentUser;
    f.append(ta,b);
    f.addEventListener("submit",async e=>{
      e.preventDefault();if(!currentUser){say("Sign in to reply.");return}
      const content=ta.value.trim();if(!content)return;
      b.disabled=true;
      const {error}=await sb.from("replies").insert({comment_id:commentId,user_id:currentUser.id,content});
      if(error){say("Could not post reply: "+error.message);b.disabled=false;return}
      await load();
    });
    return f;
  }
  function replyNode(reply,profiles,adminIds){
    const p=profiles[reply.user_id]||{},node=el("article","discussion-reply");
    const bannerLink=el("a","discussion-reply-banner-link");
    bannerLink.href="profile.html?id="+encodeURIComponent(reply.user_id);
    bannerLink.setAttribute("aria-label","View "+escapeName(p.display_name)+"'s profile");
    const banner=el("div","discussion-reply-banner"),bannerSrc=url("banners",p.banner_path);
    if(bannerSrc)banner.style.backgroundImage='url("'+bannerSrc+'")';
    bannerLink.append(banner);
    node.append(bannerLink,author(reply.user_id,p,reply.created_at,adminIds),el("p","discussion-content",reply.content));
    return node;
  }
  function renderComment(c,profiles,replies,reactions,adminIds){
    const p=profiles[c.user_id]||{},card=el("article","discussion-card"),profileHref="profile.html?id="+encodeURIComponent(c.user_id);
    const bannerLink=el("a","discussion-banner-link");bannerLink.href=profileHref;bannerLink.setAttribute("aria-label","View "+escapeName(p.display_name)+"'s profile");
    const banner=el("div","discussion-banner"),bannerSrc=url("banners",p.banner_path);if(bannerSrc)banner.style.backgroundImage='url("'+bannerSrc+'")';bannerLink.append(banner);
    card.append(bannerLink,author(c.user_id,p,c.created_at,adminIds),el("p","discussion-content",c.content));
    const media=mediaNode(c.media_path,c.media_type);if(media){const holder=el("div","discussion-media-wrap");holder.append(media);card.append(holder)}
    card.append(reactionSummary(reactions),reactionControls(c.id,reactions));
    const thread=el("section","discussion-thread"),heading=el("div","discussion-thread-heading","Replies");
    thread.append(heading);
    const replyList=el("div","discussion-reply-list");
    const sorted=[...(replies||[])].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
    let expanded=false;
    const paintReplies=()=>{replyList.replaceChildren();(expanded?sorted:sorted.slice(0,1)).forEach(r=>replyList.append(replyNode(r,profiles,adminIds)))};
    paintReplies();
    if(sorted.length>1){
      const toggle=el("button","discussion-show-replies","Show more replies ("+sorted.length+")");toggle.type="button";
      toggle.addEventListener("click",()=>{expanded=!expanded;paintReplies();toggle.textContent=expanded?"Hide replies":"Show more replies ("+sorted.length+")"});
      thread.append(replyList,toggle);
    }else thread.append(replyList);
    thread.append(replyForm(c.id));card.append(thread);return card;
  }
  async function load(){
    say("Loading Episode "+episodeId+" discussion…");
    const [commentResult,replyResult,reactionResult]=await Promise.all([
      sb.from("comments").select("id,user_id,content,media_path,media_type,created_at").eq("episode_id",episodeId).order("created_at",{ascending:false}),
      sb.from("replies").select("id,comment_id,user_id,content,created_at").order("created_at",{ascending:true}),
      sb.from("comment_reactions").select("comment_id,user_id,reaction_type,emoji")
    ]);
    if(commentResult.error){say(commentResult.error.message.includes("episode_id")?"Discussion database update is still needed. Please check back soon.":"Could not load discussion: "+commentResult.error.message);return}
    if(replyResult.error){say("Could not load replies: "+replyResult.error.message);return}
    if(reactionResult.error){say("Could not load reactions: "+reactionResult.error.message);return}
    const comments=commentResult.data||[],replies=replyResult.data||[],reactions=reactionResult.data||[];
    const ids=[...new Set([...comments.map(c=>c.user_id),...replies.map(r=>r.user_id)])],profiles={};
    if(ids.length){
      const {data,error}=await sb.from("profiles").select("id,display_name,avatar_path,banner_path").in("id",ids);
      if(error){say("Could not load profiles: "+error.message);return}
      (data||[]).forEach(p=>profiles[p.id]=p);
    }
    const adminChecks=await Promise.all(ids.map(async id=>{
      const {data,error}=await sb.rpc("frame_user_is_admin",{target_user_id:id});
      if(error){console.warn("Could not check FRAME admin badge for a discussion author:",error);return [id,false]}
      return [id,data===true];
    }));
    const adminIds=new Set(adminChecks.filter(([,isAdmin])=>isAdmin).map(([id])=>id));
    list.replaceChildren();
    if(!comments.length)list.append(el("p","discussion-empty","No discussions yet. Be the first to start one for Episode "+episodeId+"."));
    comments.forEach(c=>list.append(renderComment(c,profiles,replies.filter(r=>r.comment_id===c.id),reactions.filter(r=>r.comment_id===c.id),adminIds)));
    say(comments.length+" discussion post(s) for Episode "+episodeId);
  }
  async function authState(){
    const {data:{session}}=await sb.auth.getSession();currentUser=session?.user||null;
    input.disabled=!currentUser;topPicker.disabled=!currentUser;form.querySelector("button[type=submit]").disabled=!currentUser;
    if(!currentUser)say("Sign in to post, reply, or react to this episode's discussion.");
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();if(!currentUser){say("Please sign in before posting.");return}
    const content=input.value.trim(),file=topPicker.files?.[0];if(!content&&!file){say("Write a comment or attach an image/GIF first.");return}
    const button=form.querySelector("button[type=submit]");button.disabled=true;say("Posting…");
    try{
      const media=await uploadMedia(file);
      const {error}=await sb.from("comments").insert({user_id:currentUser.id,episode_id:episodeId,content:content||" ",media_path:media.path,media_type:media.type});
      if(error)throw error;
      input.value="";topPicker.value="";topPreview.replaceChildren();await load();
    }catch(error){say("Could not post: "+error.message)}
    button.disabled=!currentUser;
  });
  authState().then(load);sb.auth.onAuthStateChange(()=>{authState().then(load)});
})();