import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://rain839.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const slugify = (value: string) =>
  value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function episodeNumber(title: string): number | null {
  const match = title.match(/\b(?:episode|ep|e)[\s._-]*0*(\d{1,3})\b/i)
    || title.match(/^\s*0*(\d{1,3})\s*$/);
  return match ? Number(match[1]) : null;
}

async function bunnyGet(url: string, key: string) {
  const response = await fetch(url, { headers: { AccessKey: key, Accept: "application/json" } });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new Error(`Bunny API returned HTTP ${response.status}: ${detail || "No response details"}`);
  }
  return await response.json();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let stage = "starting";
  try {
    stage = "checking sign-in";
    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "Sign in as an administrator first." }, 401);

    stage = "checking server configuration";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const publishableKeys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
    const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
    const anonKey = publishableKeys ? JSON.parse(publishableKeys).default : Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = secretKeys ? JSON.parse(secretKeys).default : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const bunnyKey = Deno.env.get("BUNNY_STREAM_API_KEY");
    const libraryId = Deno.env.get("BUNNY_STREAM_LIBRARY_ID") || "833327";
    if (!anonKey || !serviceKey || !bunnyKey) return json({ error: "Server secrets are not configured yet." }, 500);

    stage = "verifying signed-in user";
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) return json({ error: "Your session could not be verified. Sign in again." }, 401);

    // Check the role with the same signed-in client used by the admin dashboard.
    // This avoids a service-key/schema mismatch hiding a role the user can already read.
    stage = "checking administrator role";
    const { data: role, error: roleError } = await userClient.from("user_roles").select("role")
      .eq("user_id", userData.user.id).maybeSingle();
    if (roleError) {
      console.error("Admin role lookup failed:", roleError);
      return json({ error: "Could not verify administrator role: " + roleError.message }, 500);
    }
    if (role?.role !== "admin") return json({ error: "Administrator access required. The signed-in account has no visible admin role." }, 403);

    const adminClient = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    stage = "reading Bunny collections";
    const collections: any[] = [];
    for (let page = 1; page <= 10; page++) {
      const data = await bunnyGet(`https://video.bunnycdn.com/library/${libraryId}/collections?page=${page}&itemsPerPage=100`, bunnyKey);
      const items = Array.isArray(data) ? data : (data.items || []);
      collections.push(...items);
      if (items.length < 100) break;
    }

    let added = 0;
    let alreadyPresent = 0;
    let unmatchedCollections = 0;
    let unfinished = 0;
    let unrecognizedTitles = 0;
    const conflicts: string[] = [];
    const matched: string[] = [];

    for (const collection of collections) {
      const collectionName = String(collection.name || "").trim();
      const collectionId = String(collection.guid || collection.id || "");
      const rawSlug = slugify(collectionName);
      const showSlug = rawSlug === "tiger-sniff-the-rose" ? "tigers-sniff-the-rose" : rawSlug;
      if (!collectionName || !collectionId || !showSlug) continue;

      // Collection names should match the show's URL slug (e.g. "100 Days of Deception").
      // The normalized collection name becomes the show URL slug; keep collection names aligned with FRAME show titles.
      stage = `reading Bunny videos in collection: ${collectionName}`;
      const videos: any[] = [];
      for (let page = 1; page <= 20; page++) {
        const url = `https://video.bunnycdn.com/library/${libraryId}/videos?page=${page}&itemsPerPage=100&collection=${encodeURIComponent(collectionId)}`;
        const data = await bunnyGet(url, bunnyKey);
        const items = Array.isArray(data) ? data : (data.items || []);
        videos.push(...items);
        if (items.length < 100) break;
      }
      if (!videos.length) { unmatchedCollections++; continue; }
      matched.push(collectionName);

      for (const video of videos) {
        const title = String(video.title || "").trim();
        const ep = episodeNumber(title);
        if (!ep) { unrecognizedTitles++; continue; }
        const progress = Number(video.encodeProgress ?? 0);
        if (progress < 100) { unfinished++; continue; }
        const videoId = String(video.guid || video.videoId || "");
        if (!videoId) continue;

        stage = `checking database episode ${showSlug} / ${ep}`;
        const { data: existing } = await adminClient.from("bunny_synced_videos")
          .select("video_id").eq("show_slug", showSlug).eq("episode_number", ep).maybeSingle();
        if (existing) {
          if (existing.video_id === videoId) alreadyPresent++;
          else conflicts.push(`${collectionName} · Episode ${ep} (kept existing link)`);
          continue;
        }

        stage = `saving episode ${showSlug} / ${ep}`;
        const { error } = await adminClient.from("bunny_synced_videos").insert({
          show_slug: showSlug,
          episode_number: ep,
          video_id: videoId,
          library_id: libraryId,
          collection_id: collectionId,
          collection_name: collectionName,
          video_title: title,
          encode_progress: progress,
        });
        if (error) {
          if (error.code === "23505") alreadyPresent++;
          else throw error;
        } else added++;
      }
    }

    return json({ success: true, added, alreadyPresent, unfinished, unrecognizedTitles,
      conflicts, collectionsChecked: collections.length, matchedCollections: matched });
  } catch (error) {
    console.error("sync-bunny-videos stage:", stage, "error:", error);
    const detail = error instanceof Error
      ? error.message
      : (error && typeof error === "object"
        ? [error.message, error.details, error.hint, error.code].filter(Boolean).join(" | ")
        : String(error));
    return json({ error: detail || "Unknown error", stage }, 500);
  }
});
