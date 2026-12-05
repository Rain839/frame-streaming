(() => {
 const names=document.querySelectorAll("[data-profile-name]"),avatars=document.querySelectorAll("[data-profile-avatar]");
 function paint(name,avatar){names.forEach(n=>n.textContent=name||"Guest");avatars.forEach(n=>{if(avatar){n.textContent="";n.style.backgroundImage='url("'+avatar+'")';n.style.backgroundSize="cover";n.style.backgroundPosition="center"}else{n.style.backgroundImage="none";n.textContent=(name||"Guest").charAt(0).toUpperCase()}})}
 const sb=window.frameSupabase;if(!sb){paint("Guest","");return}
 async function refresh(){const {data:{session}}=await sb.auth.getSession();if(!session?.user){paint("Guest","");return}const {data,error}=await sb.from("profiles").select("display_name,avatar_path").eq("id",session.user.id).maybeSingle();if(error)throw error;const avatar=data?.avatar_path?sb.storage.from("avatars").getPublicUrl(data.avatar_path).data.publicUrl:"";paint(data?.display_name||"FRAME User",avatar)}
 refresh().catch(()=>paint("Guest",""));sb.auth.onAuthStateChange(()=>refresh().catch(()=>paint("Guest","")));
})();