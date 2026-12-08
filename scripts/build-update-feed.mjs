import { execFileSync } from "node:child_process";
import fs from "node:fs";

const run = (command, args) => execFileSync(command, args, { encoding: "utf8" }).trim();
const feedPath = "updates.json";
const feed = fs.existsSync(feedPath)
  ? JSON.parse(fs.readFileSync(feedPath, "utf8"))
  : { version: 1, last_processed_sha: "", updates: [] };
const headSha = run("git", ["rev-parse", "HEAD"]);
const previousSha = feed.last_processed_sha || "";
let range = "";

if (previousSha) {
  try {
    run("git", ["merge-base", "--is-ancestor", previousSha, "HEAD"]);
    range = previousSha + "..HEAD";
  } catch {
    range = "HEAD~30..HEAD";
  }
} else {
  range = "HEAD~30..HEAD";
}

let commitShas = [];
try {
  commitShas = run("git", ["rev-list", "--reverse", "--no-merges", range]).split("\n").filter(Boolean);
} catch {
  commitShas = [];
}

const websiteFile = path =>
  /\.(html|css|js|sql|json|svg|png|jpe?g|webp|woff2?)$/i.test(path) &&
  path !== "updates.json" &&
  !path.startsWith(".github/");

const cleanSubject = subject =>
  String(subject || "Website update")
    .replace(/^(feat|fix|chore|docs|style|refactor|perf|test|build|ci)(\([^)]*\))?:\s*/i, "")
    .trim();

const areaFor = path => {
  const file = path.split("/").pop().toLowerCase();
  if (file.includes("admin")) return "the admin dashboard";
  if (file === "index.html" || file === "catalog-home.js" || file === "announcement-feed.js") return "the homepage";
  if (file === "episode.js" || file === "show-page.js" || file.startsWith("show-") || file.startsWith("episode-")) return "show and episode pages";
  if (file.endsWith(".sql")) return "the Supabase database setup";
  if (file.endsWith(".css")) return "the website's visual design";
  if (file.endsWith(".js")) return "website interactions and features";
  return path;
};

const commits = [];
for (const sha of commitShas) {
  const subject = run("git", ["show", "-s", "--format=%s", sha]);
  const author = run("git", ["show", "-s", "--format=%an", sha]);
  if (/github-actions\[bot\]/i.test(author)) continue;

  const filesText = run("git", ["diff-tree", "--no-commit-id", "--name-only", "-r", sha]);
  const files = filesText.split("\n").filter(Boolean).filter(websiteFile);
  if (!files.length) continue;

  const committedAt = run("git", ["show", "-s", "--format=%cI", sha]);
  commits.push({
    sha,
    subject,
    committed_at: committedAt,
    url: "https://github.com/" + (process.env.GITHUB_REPOSITORY || "Rain839/frame-streaming") + "/commit/" + sha,
    files
  });
}

if (commits.length) {
  const allFiles = [...new Set(commits.flatMap(commit => commit.files))].sort();
  const areas = [...new Set(allFiles.map(areaFor))];
  const major = commits.some(commit =>
    /(^|\s)(feat|feature|major|redesign|launch|introduce|implement)(:|\s|$)/i.test(commit.subject)
  ) || allFiles.length >= 10;

  const primary = commits.find(commit => /(^|\s)(feat|feature|major|redesign|launch|introduce|implement)(:|\s|$)/i.test(commit.subject)) || commits[0];
  const title = cleanSubject(primary.subject).replace(/^./, character => character.toUpperCase()).slice(0, 120);
  const summaryLines = commits.map(commit => {
    const commitAreas = [...new Set(commit.files.map(areaFor))].join(", ");
    return "• " + cleanSubject(commit.subject) + " — Updated " + commitAreas + ".";
  });
  const summary = commits.length === 1
    ? "FRAME was updated: " + summaryLines[0].replace(/^•\s*/, "")
    : "This website update groups " + commits.length + " related code changes:\n" + summaryLines.join("\n");

  const update = {
    source_sha: headSha,
    title: title || "FRAME website update",
    summary: summary.slice(0, 2900),
    category: major ? "major" : "minor",
    commit_url: primary.url,
    files: allFiles,
    commits: commits.slice(-30).map(commit => ({
      sha: commit.sha,
      subject: cleanSubject(commit.subject),
      url: commit.url,
      files: commit.files
    })),
    committed_at: commits[commits.length - 1].committed_at
  };

  const updates = Array.isArray(feed.updates) ? feed.updates : [];
  if (!updates.some(item => item.source_sha === update.source_sha)) updates.push(update);
  feed.updates = updates.slice(-100);
}

feed.version = 1;
feed.last_processed_sha = headSha;
feed.generated_at = new Date().toISOString();
fs.writeFileSync(feedPath, JSON.stringify(feed, null, 2) + "\n");
console.log("Processed " + commits.length + " website commit(s); " + (feed.updates || []).length + " update batch(es) are in the feed.");
