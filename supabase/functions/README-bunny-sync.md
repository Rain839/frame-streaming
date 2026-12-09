# FRAME Bunny video sync

## One-time setup
1. Run `supabase/migrations/20261209_bunny_video_sync.sql` in Supabase SQL Editor.
2. In Supabase Dashboard, open Edge Functions and create a function named `sync-bunny-videos`.
3. Paste the contents of `supabase/functions/sync-bunny-videos/index.ts` into its editor and deploy.
4. In Project Settings > Edge Functions > Secrets, add:
   - `BUNNY_STREAM_API_KEY` = your Bunny Stream API key (keep private)
   - `BUNNY_STREAM_LIBRARY_ID` = `833327`
5. Do not put the Bunny API key in GitHub, FRAME JavaScript, or chat.

## Collection and video naming
- Name each Bunny collection exactly like its FRAME show title. The function converts the collection name to the show's URL slug.
- Name each video with an episode number, e.g. `Episode 06`, `Ep 06`, or `E06`.
- Sync only imports videos with encoding progress at 100%.
- It never replaces an existing synced episode link. Conflicts are reported for manual review.

## Deploying in the Supabase Dashboard
Supabase Dashboard > Edge Functions > Deploy a new function > Via Editor. Paste the function source, name it `sync-bunny-videos`, then Deploy. Configure the two secrets under Edge Functions > Secrets.
