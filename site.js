import { toolSource } from "/tools.js?v=e22a2a1466a0";
const en = document.documentElement.lang === "en",
  t = (tr, eng) => (en ? eng : tr);
const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const toggle = $("#toggle"),
  menu = $("#menu");
const closeMenu = () => {
  toggle.setAttribute("aria-expanded", "false");
  menu.classList.remove("open");
};
toggle.onclick = () =>
  toggle.setAttribute("aria-expanded", String(menu.classList.toggle("open")));
document.addEventListener("click", (e) => {
  if (!e.target.closest("header")) closeMenu();
});
$("#theme").onclick = () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try {
    localStorage.setItem("theme", root.dataset.theme);
  } catch {}
};
const dialog = $("dialog"),
  query = $("#query"),
  results = $("#results");
let pages;
const fold = (s) =>
  s
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("ı", "i");
function render() {
  if (!pages) return;
  const words = fold(query.value.trim()).split(/\s+/);
  const ranked = pages
    .map((p) => {
      const fields = [p.title, p.desc, p.group, p.terms].map(fold);
      const scores = words.map((w) => fields.findIndex((f) => f.includes(w)));
      return {
        ...p,
        score: scores.includes(-1) ? -1 : scores.reduce((n, x) => n + 4 - x, 0),
      };
    })
    .filter((p) => p.score >= 0)
    .sort((a, b) => b.score - a.score);
  results.replaceChildren();
  if (!ranked.length)
    results.textContent = t(
      "Eşleşme bulunamadı. Başka bir kelime deneyin.",
      "No matches. Try a different term.",
    );
  for (const p of ranked) {
    const item = document.createElement("a"),
      label = document.createElement("small");
    item.href = p.url;
    label.textContent = p.group;
    item.append(label, p.title);
    results.append(item);
  }
  results.scrollTop = 0;
}
async function openSearch() {
  closeMenu();
  dialog.showModal();
  query.focus();
  query.select();
  if (!pages) {
    results.textContent = t("Yükleniyor…", "Loading…");
    try {
      pages = await (
        await fetch(
          (en ? "/en/search.json" : "/search.json") +
            new URL(import.meta.url).search,
        )
      ).json();
    } catch {
      results.textContent = t(
        "Arama yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.",
        "Search unavailable. Check your connection and try again.",
      );
      return;
    }
  }
  render();
}
$("#search").onclick = openSearch;
$("#close").onclick = () => dialog.close();
query.oninput = render;
query.onkeydown = (e) => {
  if (e.key === "Enter") results.querySelector("a")?.click();
};
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
document.addEventListener("keydown", (e) => {
  if (document.querySelector(".ide[open]")) return;
  if (e.key === "Escape") closeMenu();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    openSearch();
  }
});
const filters = document.querySelectorAll(".filters button");
filters.forEach(
  (b, i) =>
    (b.onclick = () => {
      filters.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      document
        .querySelectorAll("[data-topic]")
        .forEach((x) => (x.hidden = !!i && x.dataset.topic !== b.textContent));
    }),
);
function copy(button, get) {
  const label = button.innerHTML;
  let timer;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(get());
      button.textContent = t("Kopyalandı", "Copied");
    } catch {
      window.prompt(t("Kopyalamak için seçin", "Select to copy"), get());
    }
    clearTimeout(timer);
    timer = setTimeout(() => (button.innerHTML = label), 1700);
  };
}
if ($(".share")) copy($(".share"), () => location.href);
if ($(".copyEmail"))
  copy($(".copyEmail"), () => $(".contacts a").href.slice(7));

document.querySelectorAll(".launch").forEach(
  (button) =>
    (button.onclick = async () => {
      try {
        (await import("/editor.js?v=acc9f9cd4984")).openEditor(button);
      } catch (error) {
        alert(error.message);
      }
    }),
);
document.querySelectorAll("pre code").forEach((code) => {
  if (code.closest(".source")) {
    copy(
      code.closest(".source").querySelector(".copy"),
      () => code.textContent,
    );
    return;
  }
  const button = document.createElement("button");
  button.textContent = t("Kopyala", "Copy");
  button.className = "codecopy";
  code.parentElement.before(button);
  copy(button, () => code.textContent);
});
const form = $("[data-tool]");
if (form) {
  const input = $("#input"),
    out = $("output"),
    btn = $(".copyResult");
  copy(btn, () => out.textContent);
  form.onreset = (e) => {
    e.preventDefault();
    input.value = "";
    invalidate();
    btn.hidden = true;
    input.focus();
  };
  const source = $(".source code");
  const original = source.textContent;
  const updateSource = (compact = false) => {
    const fn = toolSource[form.dataset.tool][1];
    const signature = "console.log(" + fn.name + "(";
    source.textContent =
      original.slice(0, original.lastIndexOf(signature)) +
      signature +
      JSON.stringify(input.value) +
      ", " +
      compact +
      ", " +
      en +
      "));";
  };
  function invalidate() {
    out.textContent = "";
    btn.hidden = true;
    updateSource();
  }
  input.oninput = invalidate;
  $("[data-restore]").onclick = () => {
    input.value = input.defaultValue;
    invalidate();
    input.focus();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const extra = event.submitter?.value === "extra",
      tool = form.dataset.tool;
    if (tool === "zaman" && extra) input.value = Math.floor(Date.now() / 1000);
    updateSource(extra && tool === "json");
    try {
      out.textContent = toolSource[tool][1](
        input.value,
        extra && tool === "json",
        en,
      );
      btn.hidden = false;
    } catch (error) {
      out.textContent = error.message;
      btn.hidden = true;
    }
  };
}
const language = $(".language");
if (location.hash) language.hash = location.hash;
window.addEventListener("hashchange", () => (language.hash = location.hash));
