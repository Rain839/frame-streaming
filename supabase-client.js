(() => {
  const cfg = window.FRAME_SUPABASE_CONFIG;
  if (!cfg?.url || !cfg?.publishableKey || !window.supabase?.createClient) {
    console.error("FRAME Supabase configuration or library is missing.");
    return;
  }
  window.frameSupabase = window.supabase.createClient(cfg.url, cfg.publishableKey);
})();
