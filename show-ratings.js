(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const supabase = window.frameSupabase;
  const showSlug = document.body.dataset.showPage;
  const criteria = [
    {key:"story_rating", input:"review-story", label:"Story"},
    {key:"acting_rating", input:"review-acting", label:"Acting"},
    {key:"music_rating", input:"review-music", label:"Music"},
    {key:"production_rating", input:"review-production", label:"Production"},
    {key:"entertainment_rating", input:"review-entertainment", label:"Entertainment"}
  ];
  let currentUser = null;
  let ownReviewId = null;
  let preferences = {top_shows:[],liked_shows:[],disliked_shows:[]};
  let reviewLoading = false;
  let preferenceSaving = false;

  const cleanList = value => [...new Set((Array.isArray(value) ? value : []).filter(item => typeof item === "string"))];
  function publicUrl(bucket, path) {
    if (!path || !supabase) return "";
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl || "";
  }
  function average(row) {
    return criteria.reduce((sum, item) => sum + Number(row[item.key] || 0), 0) / criteria.length;
  }
  function prepareInputs() {
    criteria.forEach(item => {
      const select = $(item.input);
      if (!select || select.options.length) return;
      select.add(new Option("Choose 1–10", ""));
      for (let score=1; score<=10; score++) select.add(new Option(score + " / 10", String(score)));
    });
  }
  function renderPreferenceButtons() {
    const like = $("show-like-button");
    const dislike = $("show-dislike-button");
    const status = $("show-preference-status");
    const signin = $("show-preference-signin");
    if (!like || !dislike) return;
    const signedIn = !!currentUser;
    like.disabled = !signedIn || preferenceSaving;
    dislike.disabled = !signedIn || preferenceSaving;
    like.classList.toggle("is-selected", preferences.liked_shows.includes(showSlug));
    dislike.classList.toggle("is-selected", preferences.disliked_shows.includes(showSlug));
    like.setAttribute("aria-pressed", String(preferences.liked_shows.includes(showSlug)));
    dislike.setAttribute("aria-pressed", String(preferences.disliked_shows.includes(showSlug)));
    like.textContent = preferences.liked_shows.includes(showSlug) ? "♥ Liked" : "♡ Like";
    dislike.textContent = preferences.disliked_shows.includes(showSlug) ? "✕ Disliked" : "Dislike";
    if (signin) signin.hidden = signedIn;
    if (status && !signedIn) status.textContent = "Sign in to save your Likes and Dislikes to your profile.";
  }
  async function loadPreferences() {
    if (!currentUser) {
      preferences = {top_shows:[],liked_shows:[],disliked_shows:[]};
      renderPreferenceButtons();
      return;
    }
    const {data,error} = await supabase.from("profiles")
      .select("top_shows,liked_shows,disliked_shows").eq("id",currentUser.id).maybeSingle();
    if (error) throw error;
    preferences = {
      top_shows:cleanList(data?.top_shows),
      liked_shows:cleanList(data?.liked_shows),
      disliked_shows:cleanList(data?.disliked_shows)
    };
    renderPreferenceButtons();
  }
  async function togglePreference(kind) {
    if (!currentUser || preferenceSaving) return;
    const next = {
      top_shows:[...preferences.top_shows],
      liked_shows:[...preferences.liked_shows],
      disliked_shows:[...preferences.disliked_shows]
    };
    const list = next[kind];
    const index = list.indexOf(showSlug);
    if (index >= 0) {
      list.splice(index,1);
      if (kind === "liked_shows") next.top_shows = next.top_shows.filter(item => item !== showSlug);
    } else {
      list.push(showSlug);
      if (kind === "liked_shows") next.disliked_shows = next.disliked_shows.filter(item => item !== showSlug);
      if (kind === "disliked_shows") {
        next.liked_shows = next.liked_shows.filter(item => item !== showSlug);
        next.top_shows = next.top_shows.filter(item => item !== showSlug);
      }
    }
    preferenceSaving = true;
    $("show-preference-status").textContent = "Saving your preference…";
    renderPreferenceButtons();
    try {
      const {error} = await supabase.from("profiles").update(next).eq("id",currentUser.id);
      if (error) throw error;
      preferences = next;
      $("show-preference-status").textContent = kind === "liked_shows"
        ? (preferences.liked_shows.includes(showSlug) ? "Added to your liked shows." : "Removed from your liked shows.")
        : (preferences.disliked_shows.includes(showSlug) ? "Added to your disliked shows." : "Removed from your disliked shows.");
    } catch (error) {
      $("show-preference-status").textContent = "Could not save your preference: " + error.message;
      await loadPreferences().catch(() => {});
    } finally {
      preferenceSaving = false;
      renderPreferenceButtons();
    }
  }
  function renderReview(row, person) {
    const card = document.createElement("article");
    card.className = "show-review-card glass";

    const profileArea = document.createElement("a");
    profileArea.className = "show-review-profile-area";
    profileArea.href = "profile.html?id=" + encodeURIComponent(row.user_id);
    profileArea.setAttribute("aria-label", "View " + (person?.display_name || "FRAME User") + "'s profile");

    const banner = document.createElement("div");
    banner.className = "show-review-banner";
    const bannerUrl = publicUrl("banners",person?.banner_path);
    if (bannerUrl) banner.style.backgroundImage = 'url("' + bannerUrl.replace(/["\\\r\n]/g,"") + '")';

    const heading = document.createElement("div");
    heading.className = "show-review-heading";
    const avatarUrl = publicUrl("avatars",person?.avatar_path);
    const avatar = avatarUrl ? document.createElement("img") : document.createElement("span");
    avatar.className = "show-review-avatar" + (avatarUrl ? "" : " show-review-avatar-fallback");
    if (avatarUrl) {
      avatar.src = avatarUrl;
      avatar.alt = "";
    } else {
      avatar.textContent = (person?.display_name || "F").charAt(0).toUpperCase();
    }
    const identity = document.createElement("div");
    identity.className = "show-review-identity";
    const name = document.createElement("span");
    name.className = "show-review-profile-link";
    name.textContent = person?.display_name || "FRAME User";
    const date = document.createElement("small");
    date.textContent = "Rated " + new Date(row.updated_at || row.created_at).toLocaleDateString();
    identity.append(name,date);

    const score = document.createElement("span");
    score.className = "show-review-average";
    score.textContent = average(row).toFixed(1) + " / 10";
    heading.append(avatar,identity,score);
    profileArea.append(banner,heading);

    const scores = document.createElement("div");
    scores.className = "show-review-scores";
    criteria.forEach(item => {
      const badge = document.createElement("span");
      badge.className = "show-review-score-badge";
      const label = document.createElement("b");
      label.textContent = item.label;
      const value = document.createElement("strong");
      value.textContent = Number(row[item.key]) + " / 10";
      badge.append(label,value);
      scores.append(badge);
    });
    card.append(profileArea,scores);
    if (currentUser && ownReviewId !== null && String(row.id) === String(ownReviewId)) {
      const actions = document.createElement("div");
      actions.className = "show-review-actions";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "show-review-delete";
      remove.textContent = "Delete my review";
      remove.setAttribute("aria-label", "Delete your review for this show");
      remove.addEventListener("click", () => deleteReview(row.id, remove));
      actions.append(remove);
      card.append(actions);
    }
    if (row.review_text) {
      const note = document.createElement("p");
      note.className = "show-review-text";
      note.textContent = row.review_text;
      card.append(note);
    }
    return card;
  }

  async function loadReviews() {
    if (!supabase || reviewLoading) return;
    reviewLoading = true;
    const list = $("show-review-list");
    list.textContent = "Loading viewer ratings…";
    try {
      const [{data:reviewRows,error},{data:{session}}] = await Promise.all([
        supabase.from("show_reviews")
          .select("id,user_id,show_slug,story_rating,acting_rating,music_rating,production_rating,entertainment_rating,review_text,created_at,updated_at")
          .eq("show_slug",showSlug).order("created_at",{ascending:false}),
        supabase.auth.getSession()
      ]);
      if (error) throw error;
      currentUser = session?.user || null;
      const rows = reviewRows || [];
      const overall = rows.length ? rows.reduce((sum,row) => sum + average(row),0) / rows.length : 0;
      $("community-rating-average").textContent = rows.length ? overall.toFixed(1) + " / 10" : "— / 10";
      $("community-rating-count").textContent = rows.length + (rows.length === 1 ? " viewer rating" : " viewer ratings");

      const ownReview = rows.find(row => String(row.user_id) === String(currentUser?.id));
      ownReviewId = ownReview?.id ?? null;
      criteria.forEach(item => {
        const select = $(item.input);
        select.value = ownReview ? String(ownReview[item.key]) : "";
        select.disabled = !currentUser;
      });
      $("review-text").value = ownReview?.review_text || "";
      $("review-text").disabled = !currentUser;
      $("review-submit").disabled = !currentUser;
      $("review-submit").textContent = ownReview ? "Update your rating" : "Submit rating";
      $("review-form-status").textContent = currentUser
        ? (ownReview ? "Your previous rating is loaded. You can edit it." : "Choose a score for each category, then submit your rating.")
        : "Sign in to your FRAME account before submitting a rating.";
      $("rating-signin-link").hidden = !!currentUser;

      list.replaceChildren();
      if (!rows.length) {
        const empty = document.createElement("p");
        empty.className = "profile-show-empty";
        empty.textContent = "No viewer ratings yet. Be the first to rate this show.";
        list.append(empty);
      } else {
        const userIds = [...new Set(rows.map(row => row.user_id))];
        const {data:people,error:peopleError} = await supabase.from("profiles")
          .select("id,display_name,avatar_path,banner_path").in("id",userIds);
        if (peopleError) throw peopleError;
        const peopleById = new Map((people || []).map(person => [person.id,person]));
        rows.forEach(row => list.append(renderReview(row,peopleById.get(row.user_id))));
      }
      await loadPreferences();
    } catch (error) {
      list.textContent = "Could not load viewer ratings: " + error.message;
      $("community-rating-average").textContent = "— / 10";
      $("community-rating-count").textContent = "Please try again later.";
    } finally {
      reviewLoading = false;
    }
  }

  async function deleteReview(reviewId, button) {
    if (!currentUser || !reviewId || !window.confirm("Delete your rating for this show? This cannot be undone.")) return;
    button.disabled = true;
    button.textContent = "Deleting…";
    try {
      const {error} = await supabase.from("show_reviews")
        .delete().eq("id",reviewId).eq("user_id",currentUser.id);
      if (error) throw error;
      $("review-form-status").textContent = "Your review has been deleted.";
      await loadReviews();
    } catch (error) {
      button.disabled = false;
      button.textContent = "Delete my review";
      $("review-form-status").textContent = "Could not delete your review: " + error.message;
    }
  }

  async function submitReview(event) {
    event.preventDefault();
    if (!supabase || !currentUser) {
      $("review-form-status").textContent = "Sign in to your FRAME account before submitting a rating.";
      return;
    }
    const values = {};
    for (const item of criteria) {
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
      show_slug:showSlug,
      ...values,
      review_text:$("review-text").value.trim(),
      updated_at:new Date().toISOString()
    };
    try {
      const {error} = await supabase.from("show_reviews").upsert(payload,{onConflict:"user_id,show_slug"});
      if (error) throw error;
      $("review-form-status").textContent = "Your rating has been saved.";
      await loadReviews();
    } catch (error) {
      $("review-form-status").textContent = "Could not save your rating: " + error.message;
      $("review-submit").disabled = false;
    }
  }

  if (!supabase) {
    $("show-review-list").textContent = "Ratings are temporarily unavailable because the FRAME database did not load.";
    return;
  }
  prepareInputs();
  $("show-review-form").addEventListener("submit",submitReview);
  $("show-like-button").addEventListener("click",() => togglePreference("liked_shows"));
  $("show-dislike-button").addEventListener("click",() => togglePreference("disliked_shows"));
  loadReviews();
  supabase.auth.onAuthStateChange(() => { setTimeout(loadReviews,0); });
})();
