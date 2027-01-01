// If your site is at USERNAME.github.io this is detected automatically.
// Otherwise (Netlify, local file, etc.) type your GitHub username between the quotes.
const GITHUB_USERNAME = "Gayatri8806";

const host = location.hostname;
const username = GITHUB_USERNAME || (host.endsWith(".github.io") ? host.split(".")[0] : "");
const $ = (id) => document.getElementById(id);

// ---------- Theme ----------
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("theme", theme); } catch (e) {}
}
let saved = null;
try { saved = localStorage.getItem("theme"); } catch (e) {}
setTheme(saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
$("themeBtn").onclick = () =>
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");

// ---------- Mobile menu ----------
$("menuBtn").onclick = () => {
  const open = $("nav").classList.toggle("open");
  $("menuBtn").setAttribute("aria-expanded", open);
};
document.querySelectorAll("#nav a").forEach((a) => (a.onclick = () => $("nav").classList.remove("open")));

// ---------- Typing effect ----------
const roles = ["Full Stack Java Developer", "Python Programmer", "Machine Learning Enthusiast"];
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let role = 0, i = roles[0].length, deleting = true;
  (function type() {
    const word = roles[role];
    i += deleting ? -1 : 1;
    $("typed").textContent = word.slice(0, i);
    let wait = deleting ? 40 : 80;
    if (!deleting && i === word.length) { deleting = true; wait = 1800; }
    else if (deleting && i === 0) { deleting = false; role = (role + 1) % roles.length; }
    setTimeout(type, wait);
  })();
}

$("year").textContent = new Date().getFullYear();

// Show the resume button only if resume.pdf has been uploaded
fetch("resume.pdf", { method: "HEAD" })
  .then((r) => { if (r.ok) $("resumeBtn").hidden = false; })
  .catch(() => {});

// ---------- GitHub projects ----------
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(text, url) {
  const a = el("a", text);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener";
  return a;
}

function repoCard(repo) {
  const card = el("article", "", "card");
  card.append(el("h4", repo.name.replace(/[-_]/g, " ")));
  card.append(el("p", repo.description || "No description yet."));

  const tags = el("ul", "", "tags");
  [repo.language, ...(repo.topics || [])].filter(Boolean).forEach((t) => tags.append(el("li", t)));
  card.append(tags);

  const links = el("div", "", "links");
  links.append(link("Code", repo.html_url));
  if (/^https?:\/\//.test(repo.homepage || "")) links.append(link("Live demo", repo.homepage));
  card.append(links);
  return card;
}

function showRepos(repos) {
  const draw = (language) => {
    const list = language === "All" ? repos : repos.filter((r) => r.language === language);
    $("repos").replaceChildren(...list.map(repoCard));
  };
  const languages = ["All", ...new Set(repos.map((r) => r.language).filter(Boolean))];
  $("filters").replaceChildren(...languages.map((language, n) => {
    const button = el("button", language, n === 0 ? "active" : "");
    button.onclick = () => {
      $("filters").querySelectorAll("button").forEach((b) => b.classList.remove("active"));
      button.classList.add("active");
      draw(language);
    };
    return button;
  }));
  $("status").textContent = repos.length ? "" : "No public repositories yet.";
  draw("All");
}

async function loadRepos() {
  if (!username) {
    $("status").textContent = "GitHub projects will appear here once a username is set in script.js.";
    return;
  }
  $("githubBtn").href = "https://github.com/" + username;
  $("githubBtn").hidden = false;

  const cacheKey = "repos:" + username;
  let cache = null;
  try { cache = JSON.parse(localStorage.getItem(cacheKey)); } catch (e) {}
  // Reuse results for 10 minutes: GitHub limits anonymous requests per hour
  if (cache && Date.now() - cache.time < 10 * 60 * 1000) return showRepos(cache.repos);

  try {
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`
    );
    if (!response.ok) throw new Error(response.status);
    const repos = (await response.json()).filter(
      (r) =>
        !r.fork &&
        !(r.topics || []).includes("hide") && // add topic "hide" to keep a repo off the site
        r.name.toLowerCase() !== `${username}.github.io`.toLowerCase()
    );
    try { localStorage.setItem(cacheKey, JSON.stringify({ time: Date.now(), repos })); } catch (e) {}
    showRepos(repos);
  } catch (error) {
    if (cache) return showRepos(cache.repos);
    $("status").textContent = "Could not load GitHub projects right now. ";
    $("status").append(link("See them on GitHub", "https://github.com/" + username));
  }
}
loadRepos();
