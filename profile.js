(() => {
  const $ = id => document.getElementById(id);
  const supabase = window.frameSupabase;
  if (!supabase) { $("auth-message").textContent = "Could not connect to FRAME services. Refresh and try again."; return; }
  let currentUser = null, profile = null, avatarFile = null, bannerFile = null;
  const authMessage = $("auth-message"), message = $("message");
  const setMessage = (el, text) => { if (el) el.textContent = text; };
  const validImage = (file, limit) => {
    const allowed = ["image/gif","image/png","image/jpeg","image/webp"];
    if (!allowed.includes(file.type)) throw new Error("Choose a GIF, PNG, JPG, or WebP image.");
    if (file.size > limit) throw new Error("That image is too large. Please choose a smaller file.");
  };
  const publicUrl = (bucket, path) => path ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : "";
  async function loadProfile(user) {
    currentUser = user;
    const { data, error } = await supabase.from("profiles").select("display_name,bio,avatar_path,banner_path").eq("id", user.id).maybeSingle();
    if (error) throw error;
    profile = data || { display_name: user.user_metadata?.display_name || "FRAME User", bio: "", avatar_path: null, banner_path: null };
    $("name").value = profile.display_name || "";
    $("bio").value = profile.bio || "";
    const avatarUrl = publicUrl("avatars", profile.avatar_path);
    $("avatar-preview").src = avatarUrl || "";
    $("avatar-preview").hidden = !avatarUrl;
    $("cover").style.backgroundImage = profile.banner_path ? 'url("' + publicUrl("banners", profile.banner_path) + '")' : "";
    $("auth-panel").hidden = true; $("profile-panel").hidden = false;
    const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
    $("admin-entry").hidden = roleData?.role !== "admin";
  }
  async function showPublicProfile(id) {
    $("auth-panel").hidden = true; $("profile-panel").hidden = true;
    const panel = $("public-profile-panel"); panel.hidden = false;
    $("public-profile-status").textContent = "Loading profile…";
    const { data, error } = await supabase.from("profiles")
      .select("display_name,bio,avatar_path,banner_path").eq("id", id).maybeSingle();
    if (error) { $("public-profile-status").textContent = "Could not load this profile: " + error.message; return; }
    if (!data) { $("public-profile-status").textContent = "This FRAME profile could not be found."; return; }
    $("public-name").textContent = data.display_name || "FRAME User";
    $("public-bio").textContent = data.bio || "";
    const avatar = publicUrl("avatars", data.avatar_path);
    if (avatar) $("public-avatar").src = avatar; else { $("public-avatar").removeAttribute("src"); $("public-avatar").alt = "No profile picture"; }
    $("public-cover").style.backgroundImage = data.banner_path ? 'url("' + publicUrl("banners", data.banner_path) + '")' : "";
    $("public-profile-status").textContent = "";
    document.title = (data.display_name || "FRAME User") + " — FRAME";
    $("profile-main-title").textContent = data.display_name || "FRAME User";
  }
  async function refresh() {
    if (new URLSearchParams(location.search).has("id")) {
      await showPublicProfile(new URLSearchParams(location.search).get("id"));
      return;
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      try { await loadProfile(session.user); }
      catch (e) { setMessage(message, "Could not load your profile: " + e.message); }
    } else {
      currentUser = null; $("auth-panel").hidden = false; $("profile-panel").hidden = true;
    }
  }
  async function signIn() {
    setMessage(authMessage, "Signing in…");
    const { error } = await supabase.auth.signInWithPassword({ email: $("auth-email").value.trim(), password: $("auth-password").value });
    if (error) { setMessage(authMessage, error.message); return; }
    await refresh();
  }
  async function signUp() {
    setMessage(authMessage, "Creating account…");
    const email = $("auth-email").value.trim(), password = $("auth-password").value, display_name = $("auth-name").value.trim();
    if (!display_name) { setMessage(authMessage, "Enter a display name before creating an account."); return; }
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name }, emailRedirectTo: "https://rain839.github.io/frame-streaming/profile.html" } });
    if (error) { setMessage(authMessage, error.message); return; }
    if (!data.session) setMessage(authMessage, "Check your email for the verification link, then sign in.");
    else await refresh();
  }
  $("auth-form").addEventListener("submit", e => { e.preventDefault(); signIn().catch(err => setMessage(authMessage, err.message)); });
  $("signup-btn").addEventListener("click", () => signUp().catch(err => setMessage(authMessage, err.message)));
  $("signout-btn").addEventListener("click", async () => { await supabase.auth.signOut(); await refresh(); });
  $("avatar-btn").addEventListener("click", () => $("avatar-file").click());
  $("banner-btn").addEventListener("click", () => $("banner-file").click());
  $("avatar-file").addEventListener("change", e => {
    const file = e.target.files[0]; if (!file) return;
    try { validImage(file, 5 * 1024 * 1024); avatarFile = file; $("avatar-preview").src = URL.createObjectURL(file); $("avatar-preview").hidden = false; setMessage(message, "New profile picture ready. Save profile to upload it."); }
    catch (err) { setMessage(message, err.message); } e.target.value = "";
  });
  $("banner-file").addEventListener("change", e => {
    const file = e.target.files[0]; if (!file) return;
    try { validImage(file, 10 * 1024 * 1024); bannerFile = file; $("cover").style.backgroundImage = 'url("' + URL.createObjectURL(file) + '")'; setMessage(message, "New banner ready. Save profile to upload it."); }
    catch (err) { setMessage(message, err.message); } e.target.value = "";
  });
  async function upload(bucket, file, oldPath) {
    if (!file) return oldPath;
    const ext = file.type === "image/gif" ? "gif" : file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = currentUser.id + "/" + Date.now() + "." + ext;
    const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false, cacheControl: "3600" });
    if (error) throw error;
    return path;
  }
  $("profile-form").addEventListener("submit", async e => {
    e.preventDefault(); if (!currentUser) return;
    const display_name = $("name").value.trim(), bio = $("bio").value.trim();
    if (!display_name) { setMessage(message, "Enter a display name."); return; }
    setMessage(message, "Saving profile…");
    try {
      const avatar_path = await upload("avatars", avatarFile, profile.avatar_path);
      const banner_path = await upload("banners", bannerFile, profile.banner_path);
      const { error } = await supabase.from("profiles").upsert({ id: currentUser.id, display_name, bio, avatar_path, banner_path, updated_at: new Date().toISOString() });
      if (error) throw error;
      avatarFile = null; bannerFile = null; await loadProfile(currentUser); setMessage(message, "Profile saved to your FRAME account.");
    } catch (err) { setMessage(message, "Could not save: " + err.message); }
  });
  supabase.auth.onAuthStateChange((_event, session) => {
    if (new URLSearchParams(location.search).has("id")) return;
    if (!session) { currentUser = null; $("auth-panel").hidden = false; $("profile-panel").hidden = true; }
  });
  refresh();
})();