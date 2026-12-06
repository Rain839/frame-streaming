(() => {
  const $ = id => document.getElementById(id);
  const supabase = window.frameSupabase;
  if (!supabase) { $("auth-message").textContent = "Could not connect to FRAME services. Refresh and try again."; return; }
  let currentUser = null, profile = null, avatarFile = null, bannerFile = null;
  let signupMode = false;
  const TERMS_VERSION = "2026-12-06-v1";
  const PRIVACY_VERSION = "2026-12-06-v1";
  function setSignupMode(enabled) {
    signupMode = enabled;
    $("auth-name-row").hidden = !enabled;
    $("auth-name").required = enabled;
    $("signup-consent").hidden = !enabled;
    $("terms-consent").required = enabled;
    $("signin-btn").textContent = enabled ? "Create account" : "Sign in";
    $("signup-btn").textContent = enabled ? "Back to sign in" : "Create account";
    setMessage(authMessage, enabled ? "Complete the details and accept the policies to create your account." : "");
  }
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
    const publicName = $("public-name");
    publicName.textContent = data.display_name || "FRAME User";
    publicName.querySelectorAll(".frame-admin-badge").forEach(node => node.remove());
    const { data: isAdmin, error: roleError } = await supabase.rpc("frame_user_is_admin", { target_user_id: id });
    if (!roleError && isAdmin === true) {
      const badge = document.createElement("span");
      badge.className = "frame-admin-badge";
      badge.textContent = "ADMIN";
      badge.setAttribute("aria-label", "FRAME administrator");
      publicName.insertAdjacentElement("afterend", badge);
    }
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
    if (!$("terms-consent").checked) { setMessage(authMessage, "Please accept the Terms of Service and confirm that you have read the Privacy Policy."); return; }
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name, frame_terms_version: TERMS_VERSION, frame_privacy_version: PRIVACY_VERSION }, emailRedirectTo: "https://rain839.github.io/frame-streaming/profile.html" } });
    if (error) { setMessage(authMessage, error.message); return; }
    if (!data.session) setMessage(authMessage, "Check your email for the verification link, then sign in.");
    else await refresh();
  }

  // Password recovery uses Supabase's recovery email template with {{ .Token }}.
  const recoveryPanel = $("recovery-panel");
  const recoveryMessage = $("recovery-message");
  const passwordMessage = $("password-message");
  function showRecovery(show) {
    recoveryPanel.hidden = !show;
    $("auth-form").hidden = show;
    if (show) {
      $("recovery-email").value = $("auth-email").value.trim();
      setMessage(recoveryMessage, "");
    }
  }
  async function sendRecoveryCode(email, statusEl) {
    if (!email) { setMessage(statusEl, "Enter the email address for this FRAME account."); return false; }
    setMessage(statusEl, "Sending verification code…");
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) { setMessage(statusEl, "Could not send code: " + error.message); return false; }
    setMessage(statusEl, "If an account exists for that email, a 6-digit code has been sent. Check your inbox and spam folder.");
    return true;
  }
  async function verifyAndUpdate(email, code, newPassword, confirmPassword, statusEl) {
    if (!/^\\d{6}$/.test(code)) { setMessage(statusEl, "Enter the 6-digit code from your email."); return; }
    if (newPassword.length < 8) { setMessage(statusEl, "Your new password must be at least 8 characters."); return; }
    if (newPassword !== confirmPassword) { setMessage(statusEl, "The passwords do not match."); return; }
    setMessage(statusEl, "Verifying code…");
    const { error: verifyError } = await supabase.auth.verifyOtp({ email, token: code, type: "recovery" });
    if (verifyError) { setMessage(statusEl, "Verification failed: " + verifyError.message); return; }
    setMessage(statusEl, "Updating password…");
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    if (updateError) { setMessage(statusEl, "Could not update password: " + updateError.message); return; }
    setMessage(statusEl, "Password updated successfully. You can now sign in with your new password.");
  }
  $("forgot-password-btn").addEventListener("click", () => showRecovery(true));
  $("cancel-recovery").addEventListener("click", () => showRecovery(false));
  $("send-recovery-code").addEventListener("click", () => sendRecoveryCode($("recovery-email").value.trim(), recoveryMessage).catch(e => setMessage(recoveryMessage, e.message)));
  $("confirm-recovery").addEventListener("click", () => verifyAndUpdate(
    $("recovery-email").value.trim(), $("recovery-code").value.trim(),
    $("recovery-new-password").value, $("recovery-confirm-password").value, recoveryMessage
  ).catch(e => setMessage(recoveryMessage, e.message)));
  $("start-password-change").addEventListener("click", async () => {
    if (!currentUser?.email) { setMessage(passwordMessage, "Sign in again before changing your password."); return; }
    const sent = await sendRecoveryCode(currentUser.email, passwordMessage);
    if (sent) $("change-password-panel").hidden = false;
  });
  $("confirm-password-change").addEventListener("click", () => verifyAndUpdate(
    currentUser?.email || "", $("change-password-code").value.trim(),
    $("change-new-password").value, $("change-confirm-password").value, passwordMessage
  ).catch(e => setMessage(passwordMessage, e.message)));

  $("auth-form").addEventListener("submit", e => {
    e.preventDefault();
    (signupMode ? signUp() : signIn()).catch(err => setMessage(authMessage, err.message));
  });
  $("signup-btn").addEventListener("click", () => setSignupMode(!signupMode));
  setSignupMode(false);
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