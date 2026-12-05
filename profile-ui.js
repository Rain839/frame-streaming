(() => {
  const nameNodes = document.querySelectorAll("[data-profile-name]");
  const avatarNodes = document.querySelectorAll("[data-profile-avatar]");
  function paint(name, avatar) {
    nameNodes.forEach(node => node.textContent = name || "Guest");
    avatarNodes.forEach(node => {
      if (avatar) { node.textContent = ""; node.style.backgroundImage = 'url("' + avatar + '")'; node.style.backgroundSize = "cover"; node.style.backgroundPosition = "center"; }
      else { node.style.backgroundImage = "none"; node.textContent = (name || "Guest").charAt(0).toUpperCase(); }
    });
  }
  try {
    const p = JSON.parse(localStorage.getItem("frame_demo_user") || "null") || {};
    paint(p.name, p.avatar);
  } catch {}
  if (!window.frameSupabase) return;
  const sb = window.frameSupabase;
  async function refresh() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session?.user) { paint("Guest", ""); return; }
    const { data } = await sb.from("profiles").select("display_name,avatar_path").eq("id", session.user.id).maybeSingle();
    const avatar = data?.avatar_path ? sb.storage.from("avatars").getPublicUrl(data.avatar_path).data.publicUrl : "";
    paint(data?.display_name || "FRAME User", avatar);
  }
  refresh().catch(() => {});
  sb.auth.onAuthStateChange(() => { refresh().catch(() => {}); });
})();
