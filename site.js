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
    results.textContent = "Eşleşme bulunamadı. Başka bir kelime deneyin.";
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
    results.textContent = "Yükleniyor…";
    try {
      pages = await (await fetch("/search.json")).json();
    } catch {
      results.textContent =
        "Arama yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.";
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
      button.textContent = "Kopyalandı";
    } catch {
      window.prompt("Kopyalamak için seçin", get());
    }
    clearTimeout(timer);
    timer = setTimeout(() => (button.innerHTML = label), 1700);
  };
}
if ($(".share")) copy($(".share"), () => location.href);
if ($(".copyEmail"))
  copy($(".copyEmail"), () => $(".contacts a").href.slice(7));
if ($(".download")) $(".download").download = "hamza-erdal-cv.pdf";
document.querySelectorAll("pre code").forEach((code) => {
  const button = document.createElement("button");
  button.textContent = "Kopyala";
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
    out.textContent = input.value = "";
    btn.hidden = true;
    input.focus();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const extra = e.submitter?.value === "extra",
      v = input.value.trim();
    btn.hidden = true;
    try {
      if (form.dataset.tool === "json") {
        out.textContent = JSON.stringify(JSON.parse(v), null, extra ? 0 : 2);
      } else if (form.dataset.tool === "zaman") {
        if (extra) input.value = Math.floor(Date.now() / 1000);
        const sec = input.value.trim();
        if (!/^-?\d{1,11}$/.test(sec))
          throw Error("Unix zamanını saniye cinsinden tam sayı olarak girin.");
        const d = new Date(Number(sec) * 1000);
        out.textContent =
          "UTC · " +
          d.toISOString() +
          "\nTürkiye · " +
          d.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
      } else {
        const points = v.split(/\r?\n/).map((line) => {
          const pair = line.split(",").map((x) => x.trim());
          if (
            pair.length !== 2 ||
            pair.some(
              (x) =>
                !/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(x) ||
                Math.abs(Number(x)) > 1e12,
            )
          )
            throw Error(
              "Her satır için x,y biçimini kullanın. Değerler ±10¹² aralığında olmalı.",
            );
          return pair.map(Number);
        });
        if (points.length < 2 || points.length > 500)
          throw Error("2 ile 500 arasında nokta girin.");
        let best = Infinity,
          indices;
        points.forEach(([x, y], i) => {
          for (let j = 0; j < i; j++) {
            const dist = Math.hypot(x - points[j][0], y - points[j][1]);
            if (dist < best) {
              best = dist;
              indices = [j + 1, i + 1];
            }
          }
        });
        out.textContent =
          "En yakın satırlar · " +
          indices.join(" ve ") +
          "\nMesafe · " +
          best.toLocaleString("tr-TR", { maximumSignificantDigits: 12 });
      }
      btn.hidden = false;
    } catch (err) {
      out.textContent =
        err instanceof SyntaxError
          ? "Geçersiz JSON. " + err.message
          : err.message;
    }
  };
}
