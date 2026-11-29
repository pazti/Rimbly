#!/usr/bin/env node
/**
 * Generates the public, search engine friendly course pages for Rimbly.
 *
 * Runs at build time (chained from `npm run build`, after `vite build`) and
 * writes plain static HTML into dist/courses/, plus dist/sitemap.xml and
 * dist/robots.txt. Data comes from the same public Supabase RPCs the app
 * itself uses for anonymous visitors:
 *   - get_guest_explore_catalog()  (course + quiz catalogue, anon granted)
 *   - get_public_course_page(id)   (per course detail + sample question
 *                                   stems, see supabase/public-course-pages.sql)
 *
 * Nothing is invented: counts, quizzes and sample questions are exactly what
 * those queries return. The schema has no topic field, so pages list quizzes
 * instead of topics. If the Supabase env vars are missing or the catalogue
 * cannot be fetched, the script still writes the courses index shell, the
 * sitemap and robots.txt, logs exactly what was skipped, and exits 0 so a
 * data problem can never break a deploy.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "dist");
const coursesDir = path.join(distDir, "courses");
const siteUrl = (process.env.SITE_URL || "https://rimbly.vercel.app").replace(/\/+$/, "");

function loadEnvFile(fileName) {
  const filePath = path.join(rootDir, fileName);
  if (!existsSync(filePath)) return;
  for (const line of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!match) continue;
    const [, key, rawValue] = match;
    if (process.env[key]) continue;
    process.env[key] = rawValue.replace(/^["']|["']$/g, "");
  }
}
loadEnvFile(".env");
loadEnvFile(".env.local");

const supabaseUrl = (process.env.VITE_SUPABASE_URL || "").replace(/\/+$/, "");
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "";

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const slugify = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "course";

const courseSlug = (course) => `${slugify(course.university)}-${slugify(course.code)}`;

async function rpc(name, body) {
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body ?? {}),
  });
  if (!response.ok) {
    throw new Error(`${name} returned HTTP ${response.status}`);
  }
  return response.json();
}

const pageStyles = `
  :root { --ink:#202638; --muted:#657084; --line:#e2e6ef; --purple:#6840c5; --purple-dark:#5233a4; --purple-pale:#f0ebfb; --bg:#f5f6fa; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font-family:"Inter",system-ui,sans-serif; -webkit-font-smoothing:antialiased; }
  a { color:var(--purple-dark); }
  .wrap { width:min(100% - 32px, 880px); margin:0 auto; padding:28px 0 64px; }
  header.site { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:18px 0; }
  .logo { font-family:"Outfit",sans-serif; font-weight:900; font-size:22px; color:var(--ink); text-decoration:none; }
  .eyebrow { color:var(--purple); font-size:11px; font-weight:800; letter-spacing:.12em; text-transform:uppercase; }
  h1 { font-family:"Outfit",sans-serif; font-size:clamp(30px,6vw,46px); font-weight:900; line-height:1.02; letter-spacing:-.02em; margin:10px 0 12px; }
  h2 { font-family:"Outfit",sans-serif; font-size:22px; margin:0 0 12px; }
  p.lede { color:var(--muted); font-size:15.5px; line-height:1.65; max-width:640px; }
  .card { padding:clamp(20px,4vw,32px); border:2px solid var(--ink); border-radius:18px; background:#fff; box-shadow:5px 5px 0 var(--ink); margin-top:20px; }
  .meta { display:flex; flex-wrap:wrap; gap:8px; margin:14px 0 4px; }
  .meta span { padding:6px 11px; border:1.5px solid var(--ink); border-radius:99px; background:var(--purple-pale); font-size:12px; font-weight:700; }
  .btn { display:inline-block; min-height:46px; padding:12px 20px; border:2px solid var(--ink); border-radius:12px; background:var(--purple); color:#fff; font-weight:800; text-decoration:none; box-shadow:3px 3px 0 var(--ink); }
  .btn.secondary { background:#fff; color:var(--ink); }
  .cta { display:flex; flex-wrap:wrap; gap:12px; margin-top:20px; }
  .quiz { padding:14px 0; border-top:1px solid var(--line); }
  .quiz:first-of-type { border-top:0; }
  .quiz h3 { margin:0 0 4px; font-size:16px; }
  .quiz p { margin:0; color:var(--muted); font-size:13.5px; line-height:1.55; }
  ol.samples { margin:10px 0 0; padding-left:22px; display:grid; gap:9px; }
  ol.samples li { line-height:1.55; font-size:14.5px; }
  .note { color:var(--muted); font-size:12.5px; line-height:1.55; }
  .course-list { display:grid; gap:12px; margin-top:8px; }
  .course-link { display:block; padding:16px 18px; border:2px solid var(--ink); border-radius:14px; background:#fff; box-shadow:4px 4px 0 var(--ink); text-decoration:none; color:var(--ink); }
  .course-link strong { font-family:"Outfit",sans-serif; font-size:17px; }
  .course-link span { display:block; margin-top:4px; color:var(--muted); font-size:13px; line-height:1.5; }
  footer.site { margin-top:36px; color:var(--muted); font-size:12.5px; }
`;

function pageShell({ title, description, canonical, body }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@700;800;900&display=swap" rel="stylesheet" />
    <style>${pageStyles}</style>
  </head>
  <body>
    <div class="wrap">
      <header class="site">
        <a class="logo" href="${siteUrl}/">Rimbly</a>
        <a href="${siteUrl}/?route=explore">Open the app</a>
      </header>
      ${body}
      <footer class="site">
        Rimbly: reviewed quizzes, past questions and 1v1 quiz battles for Nigerian university
        students. <a href="${siteUrl}/courses/">All courses</a>
      </footer>
    </div>
  </body>
</html>
`;
}

function courseDescription(course, stats) {
  const parts = [`${course.code} ${course.title} at ${course.university}.`];
  if (course.level) parts.push(`A ${course.level} course${course.semester ? ` (${course.semester})` : ""}.`);
  if (stats.totalQuestions > 0) {
    parts.push(
      `Practise ${stats.totalQuestions} reviewed questions across ${stats.quizCount} published ${stats.quizCount === 1 ? "quiz" : "quizzes"} on Rimbly.`,
    );
  }
  if (stats.paperCount > 0) {
    parts.push(`${stats.paperCount} past ${stats.paperCount === 1 ? "paper" : "papers"} available in the app.`);
  }
  parts.push("Read sample questions here, then take the full quiz free in the app.");
  return parts.join(" ");
}

function coursePage(course, detail) {
  const quizzes = detail?.quizzes ?? [];
  const paperCount = detail?.course?.paper_count ?? course.paper_count ?? 0;
  const stats = {
    quizCount: quizzes.length,
    totalQuestions: quizzes.reduce((sum, quiz) => sum + (quiz.question_count || 0), 0),
    paperCount,
  };
  const description = courseDescription(course, stats);
  const metaBits = [
    course.university,
    course.level,
    course.semester,
    course.faculty,
    course.department,
    stats.totalQuestions > 0 ? `${stats.totalQuestions} reviewed questions` : null,
    paperCount > 0 ? `${paperCount} past papers` : null,
    course.has_reviewed_quiz ? "Reviewed quiz available" : null,
  ].filter(Boolean);

  const quizSections = quizzes
    .map((quiz) => {
      const samples = (quiz.sample_questions ?? [])
        .map((prompt) => `<li>${escapeHtml(prompt)}</li>`)
        .join("");
      return `
      <div class="quiz">
        <h3>${escapeHtml(quiz.title)}</h3>
        <p>${quiz.question_count} reviewed questions${quiz.description ? ` · ${escapeHtml(quiz.description)}` : ""}</p>
        ${samples ? `<ol class="samples">${samples}</ol>` : ""}
      </div>`;
    })
    .join("");

  const body = `
      <main>
        <span class="eyebrow">${escapeHtml(course.university)} · ${escapeHtml(course.code)}</span>
        <h1>${escapeHtml(course.code)}: ${escapeHtml(course.title)}</h1>
        <p class="lede">${escapeHtml(description)}</p>
        <div class="meta">${metaBits.map((bit) => `<span>${escapeHtml(bit)}</span>`).join("")}</div>
        <div class="cta">
          <a class="btn" href="${siteUrl}/?route=signup">Start practising free</a>
          <a class="btn secondary" href="${siteUrl}/?route=explore">Browse courses in the app</a>
        </div>
        ${
          quizSections
            ? `<section class="card">
          <h2>Sample questions</h2>
          <p class="note">Real questions from this course's published quizzes on Rimbly. Answers are revealed in the app only after you attempt each question.</p>
          ${quizSections}
        </section>`
            : `<section class="card">
          <h2>Inside the app</h2>
          <p class="note">This course's past papers and quizzes live in the Rimbly app. Create a free account to open them.</p>
        </section>`
        }
      </main>`;
  return pageShell({
    title: `${course.code} ${course.title} past questions and practice quiz | ${course.university} · Rimbly`,
    description,
    canonical: `${siteUrl}/courses/${courseSlug(course)}`,
    body,
  });
}

function indexPage(courses) {
  const byUniversity = new Map();
  for (const course of courses) {
    const list = byUniversity.get(course.university) ?? [];
    list.push(course);
    byUniversity.set(course.university, list);
  }
  const groups = [...byUniversity.entries()]
    .map(([university, list]) => {
      const links = list
        .map((course) => {
          const facts = [
            course.level,
            course.paper_count > 0 ? `${course.paper_count} past papers` : null,
            course.has_reviewed_quiz ? "reviewed quiz available" : null,
          ]
            .filter(Boolean)
            .join(" · ");
          return `<a class="course-link" href="${siteUrl}/courses/${courseSlug(course)}"><strong>${escapeHtml(course.code)}: ${escapeHtml(course.title)}</strong><span>${escapeHtml(facts)}</span></a>`;
        })
        .join("");
      return `<section class="card"><h2>${escapeHtml(university)}</h2><div class="course-list">${links}</div></section>`;
    })
    .join("");
  const body = `
      <main>
        <span class="eyebrow">Course library</span>
        <h1>Past questions and practice quizzes, course by course.</h1>
        <p class="lede">Every course page shows real sample questions from Rimbly's reviewed question banks. Pick your course, read a few questions, then take the full quiz free in the app.</p>
        <div class="cta">
          <a class="btn" href="${siteUrl}/?route=signup">Create a free account</a>
          <a class="btn secondary" href="${siteUrl}/?route=explore">Explore in the app</a>
        </div>
        ${groups || `<section class="card"><h2>Courses are listed in the app</h2><p class="note">The always current course list lives in the Rimbly app. Open it to browse every course, past paper and reviewed quiz.</p></section>`}
      </main>`;
  return pageShell({
    title: "Course past questions and practice quizzes by university · Rimbly",
    description:
      "Browse Rimbly courses by university: past questions, reviewed practice quizzes and real sample questions for Nigerian university students.",
    canonical: `${siteUrl}/courses/`,
    body,
  });
}

function sitemapXml(courseSlugs) {
  const urls = [`${siteUrl}/`, `${siteUrl}/courses/`, ...courseSlugs.map((slug) => `${siteUrl}/courses/${slug}`)];
  const entries = urls
    .map((url) => `  <url>\n    <loc>${escapeHtml(url)}</loc>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

function writeOutputs(courses, pages) {
  mkdirSync(coursesDir, { recursive: true });
  writeFileSync(path.join(coursesDir, "index.html"), indexPage(courses));
  for (const [slug, html] of pages) {
    writeFileSync(path.join(coursesDir, `${slug}.html`), html);
  }
  writeFileSync(path.join(distDir, "sitemap.xml"), sitemapXml(pages.map(([slug]) => slug)));
  writeFileSync(
    path.join(distDir, "robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
  );
}

async function main() {
  if (!existsSync(distDir)) {
    console.warn("[course-pages] dist/ does not exist yet; run vite build first. Skipping.");
    return;
  }
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn(
      "[course-pages] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set, so no course data could be fetched. Writing the index shell, sitemap and robots.txt only; per course pages will be generated on the next build that has the env vars (for example on Vercel).",
    );
    writeOutputs([], []);
    return;
  }

  let catalog;
  try {
    catalog = await rpc("get_guest_explore_catalog");
  } catch (error) {
    console.warn(
      `[course-pages] Could not fetch the guest catalogue (${error.message}). Writing the index shell, sitemap and robots.txt only.`,
    );
    writeOutputs([], []);
    return;
  }

  const courses = Array.isArray(catalog?.courses) ? catalog.courses : [];
  const pages = [];
  const usedSlugs = new Set();
  for (const course of courses) {
    let slug = courseSlug(course);
    if (usedSlugs.has(slug)) slug = `${slug}-${String(course.id).slice(0, 8)}`;
    usedSlugs.add(slug);
    let detail = null;
    try {
      detail = await rpc("get_public_course_page", { p_course_id: course.id });
    } catch (error) {
      console.warn(
        `[course-pages] Detail for ${course.code} at ${course.university} unavailable (${error.message}); the page will use catalogue data only. Apply supabase/public-course-pages.sql to enable sample questions.`,
      );
    }
    const mergedCourse = detail?.course ? { ...course, ...detail.course } : course;
    pages.push([slug, coursePage(mergedCourse, detail)]);
  }
  writeOutputs(courses, pages);
  console.log(
    `[course-pages] Wrote ${pages.length} course pages, the courses index, sitemap.xml and robots.txt for ${siteUrl}.`,
  );
}

await main();
