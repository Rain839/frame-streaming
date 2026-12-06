(() => {
  const names = document.querySelectorAll("[data-profile-name]");
  const avatars = document.querySelectorAll("[data-profile-avatar]");
  const style = document.createElement("style");
  style.textContent = `
    .frame-admin-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-left: 7px;
      padding: 4px 8px 4px 7px;
      border: 1px solid rgba(226, 184, 83, .78);
      border-radius: 999px;
      background: linear-gradient(135deg, rgba(72, 51, 13, .96), rgba(34, 27, 13, .96));
      color: #f4d27c;
      box-shadow: 0 0 0 1px rgba(255, 218, 130, .08), 0 2px 12px rgba(201, 153, 46, .18), inset 0 1px 0 rgba(255,255,255,.10);
      font: 800 8px/1 "Manrope", sans-serif;
      letter-spacing: .13em;
      white-space: nowrap;
      vertical-align: middle;
    }
    .frame-admin-badge::before {
      content: "✦";
      font-size: 10px;
      line-height: 1;
      color: #ffe7a4;
    }
    @media (max-width: 520px) {
      .frame-admin-badge { margin-left: 5px; padding: 4px 6px; font-size: 7px; }
    }
  `;
  document.head.appendChild(style);

  const paint = (name, avatar, isAdmin) => {
    names.forEach(node => {
      node.textContent = name || "Guest";
      const next = node.nextElementSibling;
      if (next?.classList.contains("frame-admin-badge")) next.remove();
      if (isAdmin) {
        const badge = document.createElement("span");
        badge.className = "frame-admin-badge";
        badge.textContent = "ADMIN";
        badge.setAttribute("aria-label", "FRAME administrator");
        node.insertAdjacentElement("afterend", badge);
      }
    });
    avatars.forEach(node => {
      if (avatar) {
        node.textContent = "";
        node.style.backgroundImage = 'url("' + avatar + '")';
        node.style.backgroundSize = "cover";
        node.style.backgroundPosition = "center";
      } else {
        node.style.backgroundImage = "none";
        node.textContent = (name || "Guest").charAt(0).toUpperCase();
      }
    });
  };

  async function start() {
    for (let attempt = 0; attempt < 80 && !window.frameSupabase; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    const sb = window.frameSupabase;
    if (!sb) { console.error("FRAME Supabase client did not initialize."); return; }
    let request = 0;
    async function refresh() {
      const current = ++request;
      try {
        const { data: { session }, error: sessionError } = await sb.auth.getSession();
        if (sessionError) throw sessionError;
        if (!session?.user) { paint("Guest", "", false); return; }
        const [{ data, error }, { data: roleData, error: roleError }] = await Promise.all([
          sb.from("profiles").select("display_name,avatar_path").eq("id", session.user.id).maybeSingle(),
          sb.from("user_roles").select("role").eq("user_id", session.user.id).maybeSingle()
        ]);
        if (error) throw error;
        if (current !== request) return;
        if (roleError) console.warn("FRAME account role could not be checked:", roleError);
        const avatar = data?.avatar_path
          ? sb.storage.from("avatars").getPublicUrl(data.avatar_path).data.publicUrl
          : "";
        paint(data?.display_name || "FRAME User", avatar, !roleError && roleData?.role === "admin");
      } catch (error) {
        console.error("FRAME header profile could not be loaded:", error);
      }
    }
    await refresh();
    sb.auth.onAuthStateChange(() => { setTimeout(refresh, 0); });
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) refresh();
    });
  }
  start();
})();