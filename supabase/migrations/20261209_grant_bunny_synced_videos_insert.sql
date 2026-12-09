-- Allow the Edge Function's service_role client to save synced Bunny video records.
GRANT INSERT ON TABLE public.bunny_synced_videos TO service_role;
