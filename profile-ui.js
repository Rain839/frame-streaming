(() => {
  const names = document.querySelectorAll("[data-profile-name]");
  const avatars = document.querySelectorAll("[data-profile-avatar]");
  const paint = (name, avatar) => {
    names.forEach(node => node.textContent = name || "Guest");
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
    // The CDN and shared client can finish loading slightly later on mobile.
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
        if (!session?.user) { paint("Guest", ""); return; }
        const { data, error } = await sb.from("profiles")
          .select("display_name,avatar_path")
          .eq("id", session.user.id)
          .maybeSingle();
        if (error) throw error;
        // Ignore an older request if the user switched accounts while it was loading.
        if (current !== request) return;
        const avatar = data?.avatar_path
          ? sb.storage.from("avatars").getPublicUrl(data.avatar_path).data.publicUrl
          : "";
        paint(data?.display_name || "FRAME User", avatar);
      } catch (error) {
        console.error("FRAME header profile could not be loaded:", error);
        // Keep the previous identity visible on temporary network/RLS errors.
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