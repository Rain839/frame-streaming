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
  let loading = false;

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
  function renderReview(row, person) {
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
    date.textContent = "Rated " + new Date(row.updated_at || row.created_at).toLocaleDateString();
    identity.append(name, date);

    const score = document.createElement("span");
    score.className = "show-review-average";
    score.textContent = average(row).toFixed(1) + " / 10";
    heading.append(identity, score);

    const scores = document.createElement("div");
    scores.className = "show-review-scores";
    criteria.forEach(item => {
      const badge = document.createElement("span");
      badge.className = "show-review-score-badge";
      const label = document.createElement("b");
      label.textContent = item.label;
      const value = document.createElement("strong");
      value.textContent = Number(row[item.key]) + "/10";
      badge.append(label, value);
      scores.append(badge);
    });
    card.append(banner, heading, scores);

    if (row.review_text) {
      const note = document.createElement("p");
      note.className = "show-review-text";
      note.textContent = row.review_text;
      card.append(note);
    }
    return card;
  }

  async function loadReviews() {
    if (!supabase || loading) return;
    loading = true;
    const list = $("show-review-list");
    list.textContent = "Loading viewer ratings…";
    try {
      const [{data: reviewRows, error}, {data: {session}}] = await Promise.all([
        supabase.from("show_reviews")
          .select("id,user_id,show_slug,story_rating,acting_rating,music_rating,production_rating,entertainment_rating,review_text,created_at,updated_at")
          .eq("show_slug", showSlug).order("created_at", {ascending:false}),
        supabase.auth.getSession()
      ]);
      if (error) throw error;
      currentUser = session?.user || null;
      const rows = reviewRows || [];
      const overall = rows.length ? rows.reduce((sum, row) => sum + average(row), 0) / rows.length : 0;
      $("community-rating-average").textContent = rows.length ? overall.toFixed(1) + " / 10" : "— / 10";
      $("community-rating-count").textContent = rows.length + (rows.length === 1 ? " viewer rating" : " viewer ratings");

      const ownReview = rows.find(row => row.user_id === currentUser?.id);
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
        const {data: people, error: peopleError} = await supabase.from("profiles")
          .select("id,display_name,avatar_path,banner_path").in("id", userIds);
        if (peopleError) throw peopleError;
        const peopleById = new Map((people || []).map(person => [person.id, person]));
        rows.forEach(row => list.append(renderReview(row, peopleById.get(row.user_id))));
      }
    } catch (error) {
      list.textContent = "Could not load viewer ratings: " + error.message;
      $("community-rating-average").textContent = "— / 10";
      $("community-rating-count").textContent = "Please try again later.";
    } finally {
      loading = false;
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
      const {error} = await supabase.from("show_reviews").upsert(payload, {onConflict:"user_id,show_slug"});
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
  $("show-review-form").addEventListener("submit", submitReview);
  loadReviews();
  supabase.auth.onAuthStateChange(() => { setTimeout(loadReviews, 0); });
})();
