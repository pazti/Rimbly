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

const cgpaStyles = `
  .cgpa-scale-row { display:flex; flex-wrap:wrap; align-items:end; gap:12px; }
  .cgpa-scale-row label { display:grid; gap:6px; font-weight:700; font-size:13px; }
  .cgpa-scale-row select, .cgpa-semester input, .cgpa-course input, .cgpa-course select {
    min-height:44px; padding:9px 11px; border:2px solid var(--ink); border-radius:10px;
    background:#fff; color:var(--ink); font:inherit; font-size:14px;
  }
  .cgpa-semester { margin-top:22px; padding-top:18px; border-top:2px solid var(--ink); }
  .cgpa-semester-head { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; }
  .cgpa-semester-head input { font-weight:800; max-width:260px; }
  .cgpa-semester-gpa { font-family:"Outfit",sans-serif; font-weight:900; font-size:18px; }
  .cgpa-course { display:grid; grid-template-columns:minmax(0,1.6fr) minmax(64px,.6fr) minmax(76px,.7fr) minmax(0,1.3fr) auto; gap:8px; margin-top:10px; align-items:center; }
  .cgpa-course .cgpa-remove { min-height:44px; padding:9px 12px; border:2px solid var(--ink); border-radius:10px; background:#fff; color:var(--ink); font-weight:800; cursor:pointer; }
  .cgpa-add { margin-top:14px; }
  .cgpa-summary { margin-top:24px; padding:18px; border:2px solid var(--ink); border-radius:14px; background:var(--purple-pale); box-shadow:4px 4px 0 var(--ink); }
  .cgpa-summary strong { font-family:"Outfit",sans-serif; font-size:34px; font-weight:900; display:block; }
  .cgpa-summary .cgpa-class { font-weight:800; color:var(--purple-dark); }
  .cgpa-table { width:100%; border-collapse:collapse; margin-top:10px; font-size:14px; }
  .cgpa-table th, .cgpa-table td { padding:8px 10px; border:1.5px solid var(--ink); text-align:left; }
  .cgpa-table th { background:var(--purple-pale); font-family:"Outfit",sans-serif; }
  .btn.plain { background:#fff; color:var(--ink); cursor:pointer; font:inherit; }
  .btn.danger { background:#fff; color:#991b1b; cursor:pointer; font:inherit; }
  @media (max-width: 640px) {
    .cgpa-course { grid-template-columns:minmax(0,1fr) minmax(0,1fr); }
  }
`;

function pageShell({ title, description, canonical, body, extraStyles = "" }) {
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
    <style>${pageStyles}${extraStyles}</style>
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
          <a class="btn secondary" href="${siteUrl}/cgpa-calculator">Calculate your CGPA</a>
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

function cgpaPage() {
  const script = `
  var SCALES = {
    "5.0": {
      note: "The national 5.0 scale used by most Nigerian universities. A earns 5 points at 70 and above, and E is the lowest pass at 40 to 44.",
      bands: [
        { letter: "A", points: 5, min: 70, label: "70 and above" },
        { letter: "B", points: 4, min: 60, label: "60 to 69" },
        { letter: "C", points: 3, min: 50, label: "50 to 59" },
        { letter: "D", points: 2, min: 45, label: "45 to 49" },
        { letter: "E", points: 1, min: 40, label: "40 to 44" },
        { letter: "F", points: 0, min: 0, label: "Below 40" }
      ]
    },
    "4.0": {
      note: "The 4.0 scale used by the University of Ibadan since 2016/17 and a few other universities. A earns 4 points at 70 and above, D is the lowest grade that earns credit at 45 to 49, and both E and F earn 0 points.",
      bands: [
        { letter: "A", points: 4, min: 70, label: "70 and above" },
        { letter: "B", points: 3, min: 60, label: "60 to 69" },
        { letter: "C", points: 2, min: 50, label: "50 to 59" },
        { letter: "D", points: 1, min: 45, label: "45 to 49" },
        { letter: "E", points: 0, min: 40, label: "40 to 44" },
        { letter: "F", points: 0, min: 0, label: "Below 40" }
      ]
    },
    "7.0": {
      note: "The older 7.0 scale found on legacy records, once used by the University of Ibadan. Points run from 7 at 70 and above down to 1 at 40 to 44, the lowest pass.",
      bands: [
        { letter: "A", points: 7, min: 70, label: "70 and above" },
        { letter: "B", points: 6, min: 65, label: "65 to 69" },
        { letter: "C", points: 5, min: 60, label: "60 to 64" },
        { letter: "D", points: 4, min: 55, label: "55 to 59" },
        { letter: "E", points: 3, min: 50, label: "50 to 54" },
        { letter: "", points: 2, min: 45, label: "45 to 49" },
        { letter: "", points: 1, min: 40, label: "40 to 44" },
        { letter: "F", points: 0, min: 0, label: "Below 40" }
      ]
    }
  };
  var CLASSES = [
    { min: 4.5, label: "First Class" },
    { min: 3.5, label: "Second Class Upper" },
    { min: 2.4, label: "Second Class Lower" },
    { min: 1.5, label: "Third Class" },
    { min: 1.0, label: "Pass" }
  ];
  var STORAGE_KEY = "rimbly.cgpaCalculator.v1";
  var state = loadState();

  function blankCourse() { return { name: "", units: "", score: "", grade: "" }; }
  function blankSemester(name) { return { name: name, courses: [blankCourse()] }; }
  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && SCALES[parsed.scale] && Array.isArray(parsed.semesters) && parsed.semesters.length) {
          return parsed;
        }
      }
    } catch (error) { /* storage unavailable; start fresh */ }
    return { scale: "5.0", semesters: [blankSemester("Semester 1")] };
  }
  function saveState() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { /* ignore */ }
  }
  function bandForScore(scale, score) {
    var bands = SCALES[scale].bands;
    for (var i = 0; i < bands.length; i++) {
      if (score >= bands[i].min) return i;
    }
    return bands.length - 1;
  }
  function fmt(value) { return (Math.round(value * 100) / 100).toFixed(2); }

  var scaleSelect = document.getElementById("cgpa-scale");
  var scaleNote = document.getElementById("cgpa-scale-note");
  var semestersRoot = document.getElementById("cgpa-semesters");
  var summaryRoot = document.getElementById("cgpa-summary");
  var tableRoot = document.getElementById("cgpa-grade-table");

  function gradeOptions(selected) {
    var bands = SCALES[state.scale].bands;
    var html = '<option value="">Choose a grade</option>';
    bands.forEach(function (band, index) {
      var label = (band.letter ? band.letter + " · " : "") + band.label + " · " + band.points + (band.points === 1 ? " point" : " points");
      html += '<option value="' + index + '"' + (String(selected) === String(index) ? " selected" : "") + ">" + label + "</option>";
    });
    return html;
  }

  function render() {
    scaleSelect.value = state.scale;
    scaleNote.textContent = SCALES[state.scale].note;
    semestersRoot.innerHTML = "";
    state.semesters.forEach(function (semester, semesterIndex) {
      var section = document.createElement("section");
      section.className = "cgpa-semester";
      var head = document.createElement("div");
      head.className = "cgpa-semester-head";
      var nameInput = document.createElement("input");
      nameInput.value = semester.name;
      nameInput.setAttribute("aria-label", "Semester name");
      nameInput.addEventListener("input", function () {
        state.semesters[semesterIndex].name = nameInput.value;
        saveState();
      });
      head.appendChild(nameInput);
      var gpa = document.createElement("span");
      gpa.className = "cgpa-semester-gpa";
      gpa.setAttribute("data-semester-gpa", String(semesterIndex));
      head.appendChild(gpa);
      if (state.semesters.length > 1) {
        var removeSemester = document.createElement("button");
        removeSemester.type = "button";
        removeSemester.className = "btn plain";
        removeSemester.textContent = "Remove semester";
        removeSemester.addEventListener("click", function () {
          state.semesters.splice(semesterIndex, 1);
          saveState();
          render();
        });
        head.appendChild(removeSemester);
      }
      section.appendChild(head);

      semester.courses.forEach(function (course, courseIndex) {
        var row = document.createElement("div");
        row.className = "cgpa-course";
        var name = document.createElement("input");
        name.placeholder = "Course code or name";
        name.value = course.name;
        name.setAttribute("aria-label", "Course name");
        name.addEventListener("input", function () {
          state.semesters[semesterIndex].courses[courseIndex].name = name.value;
          saveState();
        });
        var units = document.createElement("input");
        units.type = "number";
        units.min = "0";
        units.max = "30";
        units.placeholder = "Units";
        units.value = course.units;
        units.setAttribute("aria-label", "Credit units");
        units.addEventListener("input", function () {
          state.semesters[semesterIndex].courses[courseIndex].units = units.value;
          saveState();
          updateSummary();
        });
        var score = document.createElement("input");
        score.type = "number";
        score.min = "0";
        score.max = "100";
        score.placeholder = "Score";
        score.value = course.score;
        score.setAttribute("aria-label", "Score out of 100");
        var grade = document.createElement("select");
        grade.setAttribute("aria-label", "Grade");
        grade.innerHTML = gradeOptions(course.grade);
        score.addEventListener("input", function () {
          var entry = state.semesters[semesterIndex].courses[courseIndex];
          entry.score = score.value;
          var numeric = Number(score.value);
          if (score.value !== "" && isFinite(numeric) && numeric >= 0 && numeric <= 100) {
            entry.grade = String(bandForScore(state.scale, numeric));
            grade.value = entry.grade;
          }
          saveState();
          updateSummary();
        });
        grade.addEventListener("change", function () {
          var entry = state.semesters[semesterIndex].courses[courseIndex];
          entry.grade = grade.value;
          entry.score = "";
          score.value = "";
          saveState();
          updateSummary();
        });
        row.appendChild(name);
        row.appendChild(units);
        row.appendChild(score);
        row.appendChild(grade);
        if (semester.courses.length > 1) {
          var remove = document.createElement("button");
          remove.type = "button";
          remove.className = "cgpa-remove";
          remove.textContent = "Remove";
          remove.setAttribute("aria-label", "Remove this course");
          remove.addEventListener("click", function () {
            state.semesters[semesterIndex].courses.splice(courseIndex, 1);
            saveState();
            render();
          });
          row.appendChild(remove);
        }
        section.appendChild(row);
      });

      var addCourse = document.createElement("button");
      addCourse.type = "button";
      addCourse.className = "btn secondary cgpa-add";
      addCourse.textContent = "Add a course";
      addCourse.addEventListener("click", function () {
        state.semesters[semesterIndex].courses.push(blankCourse());
        saveState();
        render();
      });
      section.appendChild(addCourse);
      semestersRoot.appendChild(section);
    });
    renderGradeTable();
    updateSummary();
  }

  function semesterTotals(semester) {
    var units = 0;
    var points = 0;
    semester.courses.forEach(function (course) {
      var courseUnits = Number(course.units);
      if (!isFinite(courseUnits) || courseUnits <= 0 || course.grade === "") return;
      var band = SCALES[state.scale].bands[Number(course.grade)];
      if (!band) return;
      units += courseUnits;
      points += courseUnits * band.points;
    });
    return { units: units, points: points };
  }

  function updateSummary() {
    var totalUnits = 0;
    var totalPoints = 0;
    state.semesters.forEach(function (semester, index) {
      var totals = semesterTotals(semester);
      totalUnits += totals.units;
      totalPoints += totals.points;
      var slot = summaryRoot.parentNode.querySelector('[data-semester-gpa="' + index + '"]');
      if (slot) {
        slot.textContent = totals.units > 0 ? "GPA " + fmt(totals.points / totals.units) : "GPA pending";
      }
    });
    if (totalUnits <= 0) {
      summaryRoot.innerHTML = "<p class='note'>Add credit units and a grade or score for at least one course, and your GPA and CGPA will appear here as you type.</p>";
      return;
    }
    var cgpa = totalPoints / totalUnits;
    var html = "<span>Your CGPA on the " + state.scale + " scale</span><strong>" + fmt(cgpa) + "</strong>";
    html += "<p class='note'>Across " + totalUnits + " credit units in " + state.semesters.length + (state.semesters.length === 1 ? " semester" : " semesters") + ".</p>";
    if (state.scale === "5.0") {
      var degreeClass = "Below the pass range";
      for (var classIndex = 0; classIndex < CLASSES.length; classIndex++) {
        if (cgpa >= CLASSES[classIndex].min) { degreeClass = CLASSES[classIndex].label; break; }
      }
      html += "<p class='cgpa-class'>Class of degree: " + degreeClass + "</p>";
    }
    summaryRoot.innerHTML = html;
  }

  function renderGradeTable() {
    var bands = SCALES[state.scale].bands;
    var rows = bands.map(function (band) {
      return "<tr><td>" + (band.letter || "No letter") + "</td><td>" + band.label + "</td><td>" + band.points + "</td></tr>";
    }).join("");
    var html = "<h2>Grades on the " + state.scale + " scale</h2>";
    html += "<table class='cgpa-table'><thead><tr><th>Grade</th><th>Score</th><th>Points</th></tr></thead><tbody>" + rows + "</tbody></table>";
    if (state.scale === "5.0") {
      html += "<h2 style='margin-top:22px'>Class of degree on the 5.0 scale</h2>";
      html += "<table class='cgpa-table'><thead><tr><th>CGPA</th><th>Class</th></tr></thead><tbody>"
        + "<tr><td>4.50 to 5.00</td><td>First Class</td></tr>"
        + "<tr><td>3.50 to 4.49</td><td>Second Class Upper</td></tr>"
        + "<tr><td>2.40 to 3.49</td><td>Second Class Lower</td></tr>"
        + "<tr><td>1.50 to 2.39</td><td>Third Class</td></tr>"
        + "<tr><td>1.00 to 1.49</td><td>Pass</td></tr>"
        + "</tbody></table>";
    }
    tableRoot.innerHTML = html;
  }

  scaleSelect.addEventListener("change", function () {
    state.scale = scaleSelect.value;
    state.semesters.forEach(function (semester) {
      semester.courses.forEach(function (course) {
        if (course.score !== "" && isFinite(Number(course.score))) {
          course.grade = String(bandForScore(state.scale, Number(course.score)));
        }
      });
    });
    saveState();
    render();
  });
  document.getElementById("cgpa-add-semester").addEventListener("click", function () {
    state.semesters.push(blankSemester("Semester " + (state.semesters.length + 1)));
    saveState();
    render();
  });
  document.getElementById("cgpa-clear").addEventListener("click", function () {
    state = { scale: state.scale, semesters: [blankSemester("Semester 1")] };
    saveState();
    render();
  });
  render();
`;
  const body = `
      <main>
        <span class="eyebrow">Free student tool</span>
        <h1>CGPA calculator.</h1>
        <p class="lede">Work out your GPA for each semester and your overall CGPA. Pick your grading scale, add your courses with their credit units and a grade or a score, and watch the numbers update as you type. Your entries stay on this device, saved in your browser, so they are here when you come back.</p>
        <section class="card">
          <div class="cgpa-scale-row">
            <label>
              Grading scale
              <select id="cgpa-scale">
                <option value="5.0">5.0 scale</option>
                <option value="4.0">4.0 scale</option>
                <option value="7.0">7.0 scale</option>
              </select>
            </label>
          </div>
          <p class="note" id="cgpa-scale-note"></p>
          <div id="cgpa-semesters"></div>
          <div class="cta">
            <button type="button" class="btn plain" id="cgpa-add-semester">Add a semester</button>
            <button type="button" class="btn danger" id="cgpa-clear">Clear everything</button>
          </div>
          <div class="cgpa-summary" id="cgpa-summary" aria-live="polite"></div>
        </section>
        <section class="card" id="cgpa-grade-table"></section>
        <section class="card">
          <h2>Turn the target into a plan</h2>
          <p class="note">Knowing the number is step one. Rimbly gives you reviewed quizzes and past questions for your courses, live quiz battles with classmates, and a mistake review that gathers every question you miss so you can fix it. Create a free account and start practising today.</p>
          <div class="cta">
            <a class="btn" href="${siteUrl}/?route=signup">Create a free account</a>
            <a class="btn secondary" href="${siteUrl}/courses/">Browse course pages</a>
          </div>
        </section>
      </main>
      <script>${script}</script>`;
  return pageShell({
    title: "CGPA calculator for Nigerian university students · Rimbly",
    description:
      "Free CGPA calculator on the 5.0, 4.0 and 7.0 grading scales. Add semesters and courses with credit units and grades or scores, see each GPA and your overall CGPA with its class of degree. Your entries stay on your device.",
    canonical: `${siteUrl}/cgpa-calculator`,
    body,
    extraStyles: cgpaStyles,
  });
}

function sitemapXml(courseSlugs) {
  const urls = [
    `${siteUrl}/`,
    `${siteUrl}/courses/`,
    `${siteUrl}/cgpa-calculator`,
    ...courseSlugs.map((slug) => `${siteUrl}/courses/${slug}`),
  ];
  const entries = urls
    .map((url) => `  <url>\n    <loc>${escapeHtml(url)}</loc>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

function writeOutputs(courses, pages) {
  mkdirSync(coursesDir, { recursive: true });
  const cgpaDir = path.join(distDir, "cgpa-calculator");
  mkdirSync(cgpaDir, { recursive: true });
  writeFileSync(path.join(cgpaDir, "index.html"), cgpaPage());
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
    `[course-pages] Wrote ${pages.length} course pages, the courses index, the CGPA calculator page, sitemap.xml and robots.txt for ${siteUrl}.`,
  );
}

await main();
