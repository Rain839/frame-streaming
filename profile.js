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

  const SHOWS = [
    {id:"sunshine-through-the-rain",name:"Sunshine Through the Rain",category:"C-Drama",year:"2026",episodes:24,rating:9.1,poster:"https://static.tvmaze.com/uploads/images/medium_portrait/649/1624368.jpg",page:"show-sunshine.html"},
    {id:"100-days-of-deception",name:"100 Days of Deception",category:"K-Drama",year:"2026",episodes:16,rating:9.1,poster:"https://image.tmdb.org/t/p/w500/b1g5Swp1QsRwrx0AoHUkZvdam1m.jpg",page:"show-100-days-of-deception.html"},
    {id:"tigers-sniff-the-rose",name:"Tigers Sniff the Rose",category:"C-Drama",year:"2026",episodes:40,rating:8.1,poster:"https://image.tmdb.org/t/p/w500/5OuUPWLwr5JKLZBhzF7antNWdvY.jpg",page:"show-tigers-sniff-the-rose.html"},
    {id:"pursuit-of-jade",name:"Pursuit of Jade",category:"C-Drama",year:"2026",episodes:40,rating:9.1,poster:"https://image.tmdb.org/t/p/w500/g2CSCJuWm7IcpuRjxySQvZcJYnp.jpg",page:"show-pursuit-of-jade.html"},
    {id:"shine-on-me",name:"Shine on Me",category:"C-Drama",year:"2025",episodes:36,rating:8.5,poster:"https://kvikmyndir.is/images/poster/tv_poster278577.jpg",page:"show-shine-on-me.html"},
    {id:"if-wishes-could-kill",name:"If Wishes Could Kill",category:"K-Drama",year:"2026",episodes:8,rating:8.2,poster:"https://assets.gadgets360cdn.com/pricee/assets/product/202604/If_Wishes_Could_Kill_1_1775543723.jpg",page:"show-if-wishes-could-kill.html"}
  ];
  const SHOW_BY_ID = new Map(SHOWS.map(show => [show.id, show]));
  const REVIEW_CRITERIA = [
    {key:"story_rating",label:"Story",input:"review-story"},
    {key:"acting_rating",label:"Acting",input:"review-acting"},
    {key:"music_rating",label:"Music",input:"review-music"},
    {key:"production_rating",label:"Production",input:"review-production"},
    {key:"entertainment_rating",label:"Entertainment",input:"review-entertainment"}
  ];
  let viewingProfileId = null;
  let profilePreferences = {top_shows:[],liked_shows:[],disliked_shows:[]};
  let preferenceWriteQueue = Promise.resolve();
  let selectedRatingShow = null;

  const cleanSlugList = value => [...new Set((Array.isArray(value) ? value : []).filter(slug => SHOW_BY_ID.has(slug)))];
  function makeShowTile(show) {
    const link = document.createElement("a");
    link.className = "profile-show-tile glass";
    link.href = show.page;
    const image = document.createElement("img");
    image.src = show.poster;
    image.alt = show.name + " poster";
    image.loading = "lazy";
    const copy = document.createElement("span");
    copy.className = "profile-show-copy";
    const name = document.createElement("strong");
    name.textContent = show.name;
    const meta = document.createElement("small");
    meta.textContent = show.year + " · " + show.category + " · " + show.episodes + " episodes";
    const score = document.createElement("span");
    score.className = "profile-show-score";
    score.textContent = "★ " + show.rating.toFixed(1) + " MDL";
    copy.append(name, meta, score);
    link.append(image, copy);
    return link;
  }
  function renderShowGroup(targetId, values, emptyText) {
    const host = $(targetId);
    if (!host) return;
    host.replaceChildren();
    const shows = cleanSlugList(values).map(slug => SHOW_BY_ID.get(slug)).filter(Boolean);
    if (!shows.length) {
      const empty = document.createElement("p");
      empty.className = "profile-show-empty";
      empty.textContent = emptyText;
      host.append(empty);
      return;
    }
    shows.forEach(show => host.append(makeShowTile(show)));
  }
  function preferenceStatus(text) {
    const node = $("profile-preference-status");
    if (node) node.textContent = text || "";
  }
  function makePreferenceButton(label, active, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "profile-pref-choice" + (active ? " is-active" : "");
    button.textContent = label;
    button.setAttribute("aria-pressed", String(active));
    button.addEventListener("click", action);
    return button;
  }
  function renderPreferenceEditor() {
    const host = $("profile-preference-grid");
    if (!host) return;
    host.replaceChildren();
    SHOWS.forEach(show => {
      const card = document.createElement("article");
      card.className = "profile-pref-card glass";
      const image = document.createElement("img");
      image.src = show.poster;
      image.alt = "";
      image.loading = "lazy";
      const info = document.createElement("div");
      info.className = "profile-pref-info";
      const title = document.createElement("strong");
      title.textContent = show.name;
      const meta = document.createElement("small");
      meta.textContent = show.category + " · " + show.episodes + " episodes";
      info.append(title, meta);
      const actions = document.createElement("div");
      actions.className = "profile-pref-actions";
      actions.append(
        makePreferenceButton("Top 3", profilePreferences.top_shows.includes(show.id), () => togglePreference("top_shows", show.id)),
        makePreferenceButton("Like", profilePreferences.liked_shows.includes(show.id), () => togglePreference("liked_shows", show.id)),
        makePreferenceButton("Dislike", profilePreferences.disliked_shows.includes(show.id), () => togglePreference("disliked_shows", show.id))
      );
      card.append(image, info, actions);
      host.append(card);
    });
  }
  function renderProfileDetails(userId, data, editable) {
    viewingProfileId = userId;
    profilePreferences = {
      top_shows: cleanSlugList(data.top_shows),
      liked_shows: cleanSlugList(data.liked_shows),
      disliked_shows: cleanSlugList(data.disliked_shows)
    };
    $("profile-details-panel").hidden = false;
    $("profile-preference-editor").hidden = !editable;
    renderShowGroup("profile-top-shows", profilePreferences.top_shows, "No Top 3 selected yet.");
    renderShowGroup("profile-liked-shows", profilePreferences.liked_shows, "No liked shows added yet.");
    renderShowGroup("profile-disliked-shows", profilePreferences.disliked_shows, "No disliked shows added yet.");
    if (editable) renderPreferenceEditor();
    renderRateShowTiles();
  }
  function saveProfilePreferences() {
    if (!currentUser || viewingProfileId !== currentUser.id) return;
    const snapshot = {
      top_shows:[...profilePreferences.top_shows],
      liked_shows:[...profilePreferences.liked_shows],
      disliked_shows:[...profilePreferences.disliked_shows]
    };
    preferenceStatus("Saving your show preferences…");
    preferenceWriteQueue = preferenceWriteQueue.then(async () => {
      const {error} = await supabase.from("profiles").update(snapshot).eq("id", currentUser.id);
      if (error) throw error;
      profile = {...(profile || {}), ...snapshot};
      preferenceStatus("Your show preferences have been saved.");
    }).catch(error => preferenceStatus("Could not save preferences: " + error.message));
  }
  function togglePreference(kind, slug) {
    if (!currentUser || viewingProfileId !== currentUser.id) return;
    const next = {
      top_shows:[...profilePreferences.top_shows],
      liked_shows:[...profilePreferences.liked_shows],
      disliked_shows:[...profilePreferences.disliked_shows]
    };
    const list = next[kind];
    const index = list.indexOf(slug);
    if (index >= 0) list.splice(index, 1);
    else {
      if (kind === "top_shows" && list.length >= 3) {
        preferenceStatus("You can choose a maximum of three Top 3 shows.");
        return;
      }
      list.push(slug);
      if (kind === "disliked_shows") {
        next.liked_shows = next.liked_shows.filter(item => item !== slug);
        next.top_shows = next.top_shows.filter(item => item !== slug);
      }
      if (kind === "liked_shows" || kind === "top_shows") {
        next.disliked_shows = next.disliked_shows.filter(item => item !== slug);
      }
    }
    profilePreferences = next;
    renderShowGroup("profile-top-shows", next.top_shows, "No Top 3 selected yet.");
    renderShowGroup("profile-liked-shows", next.liked_shows, "No liked shows added yet.");
    renderShowGroup("profile-disliked-shows", next.disliked_shows, "No disliked shows added yet.");
    renderPreferenceEditor();
    saveProfilePreferences();
  }
  function renderRateShowTiles() {
    const host = $("profile-rate-grid");
    if (!host) return;
    host.replaceChildren();
    SHOWS.forEach(show => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "profile-rate-tile glass";
      button.addEventListener("click", () => openShowRatings(show));
      const image = document.createElement("img");
      image.src = show.poster;
      image.alt = "";
      image.loading = "lazy";
      const copy = document.createElement("span");
      copy.className = "profile-rate-copy";
      const title = document.createElement("strong");
      title.textContent = show.name;
      const meta = document.createElement("small");
      meta.textContent = show.category + " · " + show.year;
      copy.append(title, meta);
      button.append(image, copy);
      host.append(button);
    });
  }
  function prepareReviewInputs() {
    REVIEW_CRITERIA.forEach(item => {
      const select = $(item.input);
      if (!select || select.options.length) return;
      select.add(new Option("Choose 1–10", ""));
      for (let score = 1; score <= 10; score++) select.add(new Option(score + " / 10", String(score)));
    });
  }
  function reviewAverage(review) {
    return REVIEW_CRITERIA.reduce((sum, item) => sum + Number(review[item.key] || 0), 0) / REVIEW_CRITERIA.length;
  }
  function reviewProfileCard(review, person) {
    const card = document.createElement("article");
    card.className = "show-review-card glass";
    const banner = document.createElement("div");
    banner.className = "show-review-banner";
    const bannerUrl = publicUrl("banners", person?.banner_path);
    if (bannerUrl) banner.style.backgroundImage = 'url("' + bannerUrl.replace(/["\\\r\n]/g, "") + '")';
    const heading = document.createElement("div");
    heading.className = "show-review-heading";
    const avatarUrl = publicUrl("avatars", person?.avatar_path);
    if (avatarUrl) {
      const avatar = document.createElement("img");
      avatar.className = "show-review-avatar";
      avatar.src = avatarUrl;
      avatar.alt = "";
      heading.append(avatar);
    } else {
      const avatar = document.createElement("span");
      avatar.className = "show-review-avatar show-review-avatar-fallback";
      avatar.textContent = (person?.display_name || "F").charAt(0).toUpperCase();
      heading.append(avatar);
    }
    const identity = document.createElement("div");
    identity.className = "show-review-identity";
    const name = document.createElement("strong");
    name.textContent = person?.display_name || "FRAME User";
    const date = document.createElement("small");
    date.textContent = "Rated " + new Date(review.updated_at || review.created_at).toLocaleDateString();
    identity.append(name, date);
    const average = document.createElement("span");
    average.className = "show-review-average";
    average.textContent = reviewAverage(review).toFixed(1) + " / 10";
    heading.append(identity, average);
    const scores = document.createElement("div");
    scores.className = "show-review-scores";
    REVIEW_CRITERIA.forEach(item => {
      const badge = document.createElement("span");
      badge.className = "show-review-score-badge";
      const label = document.createElement("b");
      label.textContent = item.label;
      const value = document.createElement("strong");
      value.textContent = Number(review[item.key]) + "/10";
      badge.append(label, value);
      scores.append(badge);
    });
    card.append(banner, heading, scores);
    if (review.review_text) {
      const note = document.createElement("p");
      note.className = "show-review-text";
      note.textContent = review.review_text;
      card.append(note);
    }
    return card;
  }
  async function loadShowReviews(show) {
    const list = $("show-review-list");
    list.textContent = "Loading viewer ratings…";
    const {data: reviews, error} = await supabase.from("show_reviews")
      .select("id,user_id,show_slug,story_rating,acting_rating,music_rating,production_rating,entertainment_rating,review_text,created_at,updated_at")
      .eq("show_slug", show.id).order("created_at", {ascending:false});
    if (error) {
      list.textContent = "Could not load ratings. Please check that the profile show-ratings SQL migration has been run.";
      $("community-rating-average").textContent = "— / 10";
      $("community-rating-count").textContent = error.message;
      return;
    }
    const rows = reviews || [];
    const overall = rows.length ? rows.reduce((sum, row) => sum + reviewAverage(row), 0) / rows.length : 0;
    $("community-rating-average").textContent = rows.length ? overall.toFixed(1) + " / 10" : "— / 10";
    $("community-rating-count").textContent = rows.length + (rows.length === 1 ? " viewer rating" : " viewer ratings");
    const ownReview = rows.find(row => row.user_id === currentUser?.id);
    REVIEW_CRITERIA.forEach(item => {
      const select = $(item.input);
      if (select) {
        select.value = ownReview ? String(ownReview[item.key]) : "";
        select.disabled = !currentUser;
      }
    });
    $("review-text").value = ownReview?.review_text || "";
    $("review-text").disabled = !currentUser;
    $("review-submit").disabled = !currentUser;
    $("review-submit").textContent = ownReview ? "Update your rating" : "Submit rating";
    $("review-form-status").textContent = currentUser
      ? (ownReview ? "Your previous rating is loaded. You can edit it." : "Choose a score for each category, then submit your rating.")
      : "Sign in to your FRAME account before submitting a rating.";
    list.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement("p");
      empty.className = "profile-show-empty";
      empty.textContent = "No viewer ratings yet. Be the first to rate this show.";
      list.append(empty);
      return;
    }
    const userIds = [...new Set(rows.map(row => row.user_id))];
    const {data: people} = await supabase.from("profiles")
      .select("id,display_name,avatar_path,banner_path").in("id", userIds);
    const peopleById = new Map((people || []).map(person => [person.id, person]));
    rows.forEach(row => list.append(reviewProfileCard(row, peopleById.get(row.user_id))));
  }
  async function openShowRatings(show) {
    selectedRatingShow = show;
    $("show-rating-detail").hidden = false;
    $("rating-show-title").textContent = show.name + " — Viewer Ratings";
    $("rating-show-poster").src = show.poster;
    $("rating-show-poster").alt = show.name + " poster";
    $("rating-show-meta").textContent = show.year + " · " + show.category + " · " + show.episodes + " episodes";
    $("show-review-form").reset();
    REVIEW_CRITERIA.forEach(item => { $(item.input).value = ""; });
    $("review-text").value = "";
    await loadShowReviews(show);
    $("show-rating-detail").scrollIntoView({behavior:"smooth",block:"start"});
  }
  REVIEW_CRITERIA.forEach(item => {
    const select = $(item.input);
    if (select) select.replaceChildren();
  });
  prepareReviewInputs();
  $("show-review-form").addEventListener("submit", async event => {
    event.preventDefault();
    if (!currentUser || !selectedRatingShow) {
      $("review-form-status").textContent = "Sign in and choose a show before submitting a rating.";
      return;
    }
    const values = {};
    for (const item of REVIEW_CRITERIA) {
      const score = Number($(item.input).value);
      if (!Number.isInteger(score) || score < 1 || score > 10) {
        $("review-form-status").textContent = "Please choose a score from 1 to 10 for every category.";
        return;
      }
      values[item.key] = score;
    }
    $("review-submit").disabled = true;
    $("review-form-status").textContent = "Saving your rating…";
    const payload = {
      user_id:currentUser.id,
      show_slug:selectedRatingShow.id,
      ...values,
      review_text:$("review-text").value.trim(),
      updated_at:new Date().toISOString()
    };
    try {
      const {error} = await supabase.from("show_reviews").upsert(payload, {onConflict:"user_id,show_slug"});
      if (error) throw error;
      $("review-form-status").textContent = "Your rating has been saved.";
      await loadShowReviews(selectedRatingShow);
    } catch (error) {
      $("review-form-status").textContent = "Could not save your rating: " + error.message;
      $("review-submit").disabled = !currentUser;
    }
  });

  async function loadProfile(user) {
    currentUser = user;
    const { data, error } = await supabase.from("profiles").select("display_name,bio,avatar_path,banner_path,top_shows,liked_shows,disliked_shows").eq("id", user.id).maybeSingle();
    if (error) throw error;
    profile = data || { display_name: user.user_metadata?.display_name || "FRAME User", bio: "", avatar_path: null, banner_path: null, top_shows:[], liked_shows:[], disliked_shows:[] };
    $("name").value = profile.display_name || "";
    $("bio").value = profile.bio || "";
    const avatarUrl = publicUrl("avatars", profile.avatar_path);
    $("avatar-preview").src = avatarUrl || "";
    $("avatar-preview").hidden = !avatarUrl;
    $("cover").style.backgroundImage = profile.banner_path ? 'url("' + publicUrl("banners", profile.banner_path) + '")' : "";
    $("auth-panel").hidden = true; $("profile-panel").hidden = false;
    renderProfileDetails(user.id, profile, true);
    const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
    $("admin-entry").hidden = roleData?.role !== "admin";
  }
  async function showPublicProfile(id) {
    $("auth-panel").hidden = true; $("profile-panel").hidden = true;
    const panel = $("public-profile-panel"); panel.hidden = false;
    $("public-profile-status").textContent = "Loading profile…";
    const { data, error } = await supabase.from("profiles")
      .select("display_name,bio,avatar_path,banner_path,top_shows,liked_shows,disliked_shows").eq("id", id).maybeSingle();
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
    renderProfileDetails(id, data, false);
  }
  async function refresh() {
    const { data: { session } } = await supabase.auth.getSession();
    currentUser = session?.user || null;
    const publicId = new URLSearchParams(location.search).get("id");
    if (publicId) {
      await showPublicProfile(publicId);
      return;
    }
    if (session?.user) {
      try { await loadProfile(session.user); }
      catch (e) { setMessage(message, "Could not load your profile: " + e.message); }
    } else {
      currentUser = null;
      $("auth-panel").hidden = false;
      $("profile-panel").hidden = true;
      $("profile-details-panel").hidden = true;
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
    if (new URLSearchParams(location.search).has("id")) {
      currentUser = session?.user || null;
      if (selectedRatingShow) loadShowReviews(selectedRatingShow).catch(error => {
        $("review-form-status").textContent = error.message;
      });
      return;
    }
    if (!session) {
      currentUser = null;
      $("auth-panel").hidden = false;
      $("profile-panel").hidden = true;
      $("profile-details-panel").hidden = true;
    }
  });
  refresh();
})();