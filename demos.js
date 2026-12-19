const format = (value, digits = 2) =>
  value.toLocaleString("tr-TR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const metric = (title, val) =>
  `<div><small>${title}</small><b>${val}</b></div>`;
const table = (titles, rows) =>
  `<div class="scrolltable" tabindex="0"><table><thead><tr>${titles.map((t) => "<th>" + esc(t) + "</th>").join("")}</tr></thead><tbody>${rows.map((row) => "<tr>" + row.map((cell) => "<td>" + esc(cell) + "</td>").join("") + "</tr>").join("")}</tbody></table></div>`;
function create(box) {
  const out = box.querySelector(".outcome"),
    field = (name) => box.querySelector('[name="' + name + '"]');
  const get = (name) => field(name).value.trim();
  const action = (id, run) =>
    (box.querySelector('[data-act="' + id + '"]').onclick = run);
  function auto(update) {
    box.addEventListener("input", update);
    update();
  }
  const mode = box.dataset.demo;
  if (mode === "kurus") {
    function split() {
      if (
        !/^\d{1,10}([.,]\d{1,2})?$/.test(get("money")) ||
        !/^\d+$/.test(get("people")) ||
        +get("people") < 1 ||
        +get("people") > 100
      ) {
        out.textContent =
          "En fazla iki ondalıklı, negatif olmayan bir tutar ve 1–100 arası kişi sayısı gir.";
        return;
      }
      const [units, part = ""] = get("money").split(/[.,]/);
      const total = Number(units) * 100 + Number(part.padEnd(2, "0")),
        people = Number(get("people"));
      const each = Math.floor(total / people),
        left = total % people;
      out.innerHTML = `<div class="metrics">${metric("Taban pay", format(each / 100) + " TL")}${metric("Dağıtılan fark", left + " kr")}${metric("Kontrol toplamı", format((each * people + left) / 100) + " TL")}</div><div class="shares">${Array.from({ length: people }, (_, i) => `<div class="${i < left ? "extra" : ""}"><small>${i + 1}. kişi</small><b>${format((each + (i < left ? 1 : 0)) / 100)} TL</b></div>`).join("")}</div><p>${left ? "İlk " + left + " kişiye birer kuruş ekleniyor." : "Tutar tam bölündü. Herkesin payı eşit."}</p>`;
    }
    action("preset", () => {
      field("money").value = "0,03";
      field("people").value = "5";
      split();
    });
    auto(split);
  }
  if (mode === "metalex")
    auto(() => {
      const [usd, rate, gram] = ["usd", "rate", "gram"].map((n) =>
        /^\d{1,7}([.,]\d{1,8})?$/.test(get(n))
          ? Number(get(n).replace(",", "."))
          : 0,
      );
      if (!usd || !rate || !gram) {
        out.textContent =
          "Üç alana da pozitif bir sayı gir. Binlik ayraç kullanma.";
        return;
      }
      const ounce = usd * rate,
        unit = ounce / 31.1034768;
      out.innerHTML = `<div class="metrics">${metric("1 troy ons", format(ounce) + " TL")}${metric("1 gram", format(unit) + " TL")}${metric("Toplam", format(unit * gram) + " TL")}</div><p>${format(ounce)} ÷ 31,1034768 × ${format(gram, 4)} ≈ ${format(unit * gram)} TL. Hesap boyunca ara değerler yuvarlanmaz.</p>`;
    });
  if (mode === "odeme-entegrasyonu") {
    let count = 0,
      log = [];
    function render() {
      box.querySelector("[data-act=timeout]").disabled = count > 0;
      for (const a of ["retry", "new"])
        box.querySelector("[data-act=" + a + "]").disabled = !count;
      out.innerHTML =
        `<div class="metrics">${metric("İstek", log.length)}${metric("Tahsilat", count)}${metric("Sağlayıcı toplamı", format(count * 250) + " TL")}</div>` +
        (log.length
          ? table(["Çağrı", "Anahtar", "Yanıt", "Yeni tahsilat"], log) +
            `<p>${count > 1 ? "Aynı sepet için birden fazla ödeme oluştu. Her yeni anahtar bağımsız işleme dönüştü." : log.length > 1 ? "İlk işlem bulundu. İkinci bir tahsilat oluşmadı." : "Sağlayıcı işlemi kaydetti, ekran sonucu henüz bilmiyor. Şimdi bir tekrar yöntemi seç."}</p>`
          : "<p>Sepet #78 · 250,00 TL. Başlatmak için “Yanıtı kaybet” düğmesine bas.</p>");
    }
    action("reset", () => {
      count = 0;
      log = [];
      render();
    });
    for (const a of ["timeout", "retry", "new"])
      action(a, () => {
        if (a !== "retry") count++;
        log.push([
          log.length + 1,
          "sepet78-" + count,
          a === "timeout" ? "Zaman aşımı" : "Ödeme #" + count,
          a === "retry" ? "Hayır" : "250 TL",
        ]);
        render();
      });
    render();
  }
  if (mode === "cerceve") {
    let offset = 0;
    const encode = (t) => {
      const arr = new TextEncoder().encode(t);
      return [0, 0, 0, arr.length, ...arr];
    };
    function step(advance) {
      const first = encode(field("text").value),
        data = [...first, ...encode("OK")];
      if (field("cut").checked) data.pop();
      offset = advance
        ? Math.min(data.length, offset + Number(get("size")))
        : 0;
      let cursor = 0,
        messages = [],
        status = "Başlık bekleniyor";
      while (cursor < offset) {
        if (offset - cursor < 4) {
          status =
            "Başlık için " + (4 - offset + cursor) + " bayt daha gerekli.";
          break;
        }
        const length = data[cursor + 3];
        if (cursor + 4 + length > offset) {
          status =
            "İçerik için " +
            (cursor + 4 + length - offset) +
            " bayt daha gerekli.";
          break;
        }
        messages.push(
          new TextDecoder().decode(
            Uint8Array.from(data.slice(cursor + 4, cursor + 4 + length)),
          ),
        );
        cursor += 4 + length;
        status = "Yeni başlık bekleniyor.";
      }
      if (offset === data.length)
        status =
          cursor === offset
            ? "Akış tamamlandı."
            : "Akış erken kapandı. Son mesaj eksik ve teslim edilmedi.";
      box.querySelector("[data-act=read]").disabled = offset === data.length;
      out.innerHTML = `<small>${offset} / ${data.length} bayt okundu · Turuncu başlık, yeşil içerik</small><div class="bytes">${data.map((b, i) => `<span class="${i >= offset ? "" : i < 4 || (i >= first.length && i < first.length + 4) ? "headbyte" : "payload"}">${b.toString(16).toUpperCase().padStart(2, "0")}</span>`).join("")}</div><p>${status}</p><b>Teslim edilen mesajlar · ${messages.map((m) => "“" + esc(m) + "”").join(" / ") || "—"}</b>`;
    }
    auto(() => step(false));
    action("read", () => step(true));
    action("start", () => step(false));
  }
  if (mode === "oklid-mesafesi") {
    const plot = box.querySelector(".plot");
    let points,
      cursor = [8, 8];
    function draw() {
      let best = Infinity,
        pair,
        tests = 0;
      for (let i = 0; i < points.length; i++)
        for (let j = i + 1; j < points.length; j++) {
          tests++;
          const dist = Math.hypot(
            points[i][0] - points[j][0],
            points[i][1] - points[j][1],
          );
          if (dist < best) {
            best = dist;
            pair = [points[i], points[j]];
          }
        }
      const xy = ([x, y]) => [30 + x * 25, 430 - y * 25];
      const grid = Array.from(
        { length: 17 },
        (_, i) => `<path d="M30 ${30 + i * 25}h600 M${30 + i * 25} 30v400"/>`,
      ).join("");
      plot.innerHTML = `<svg viewBox="0 0 660 460" aria-hidden="true"><g stroke="var(--line)">${grid}${Array.from({ length: 8 }, (_, i) => `<path d="M${455 + i * 25} 30v400"/>`).join("")}</g>${pair ? `<path d="M${xy(pair[0])} L${xy(pair[1])}" stroke="var(--accent)" stroke-width="5"/>` : ""}${points
        .map((p, i) => {
          const [x, y] = xy(p);
          return `<circle cx="${x}" cy="${y}" r="8" fill="${pair?.includes(p) ? "var(--accent)" : "currentColor"}"/><text x="${x + (x > 565 ? -8 : 10)}" y="${y - 10}" fill="currentColor" text-anchor="${x > 565 ? "end" : "start"}">${p.join(",")}</text>`;
        })
        .join(
          "",
        )}<circle class="selector" cx="${xy(cursor)[0]}" cy="${xy(cursor)[1]}" r="12" fill="none" stroke="currentColor"/></svg>`;
      out.innerHTML = `<div class="metrics">${metric("Nokta", points.length + " / 30")}${metric("Karşılaştırma", tests)}${metric("En kısa mesafe", pair ? format(best, 4) : "—")}</div><p>${pair ? pair.map((p) => "(" + p.join(", ") + ")").join(" ↔ ") : "İki nokta seç."}</p>`;
    }
    const reset = () => {
      points = [
        [0, 0],
        [3, 4],
        [5, 12],
        [8, 15],
      ];
      draw();
    };
    const clamp = (n, max) => Math.min(max, Math.max(0, Math.round(n)));
    const add = () => {
      if (points.length < 30) points.push([...cursor]);
      draw();
    };
    plot.onclick = (e) => {
      const r = plot.querySelector("svg").getBoundingClientRect();
      cursor = [
        clamp((((e.clientX - r.left) / r.width) * 660 - 30) / 25, 24),
        clamp((430 - ((e.clientY - r.top) / r.height) * 460) / 25, 16),
      ];
      add();
    };
    plot.onkeydown = (e) => {
      if (
        ![
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "Enter",
          " ",
        ].includes(e.key)
      )
        return;
      e.preventDefault();
      if (e.key === "Enter" || e.key === " ") return add();
      cursor = [
        clamp(
          cursor[0] + (e.key === "ArrowRight") - (e.key === "ArrowLeft"),
          24,
        ),
        clamp(cursor[1] + (e.key === "ArrowUp") - (e.key === "ArrowDown"), 16),
      ];
      draw();
    };
    action("reset", reset);
    action("undo", () => {
      points.pop();
      draw();
    });
    reset();
  }
  if (mode === "sorgu-plani") {
    const button = box.querySelector("[data-act=run]"),
      engine = box.querySelector(".engine"),
      sql = box.querySelector("pre");
    let worker, query, timer, previous;
    function update() {
      const id = Number(get("id")),
        task = field("task").selectedIndex;
      const recent = `SELECT id, zaman, kurus FROM hareket
WHERE hesap_id = ${id}`;
      const sort = "ORDER BY zaman DESC, id DESC";
      query = [
        `${recent}
${sort} LIMIT 5`,
        `SELECT a.id, count(h.id) AS adet, count(*) AS satir
FROM hesap a LEFT JOIN hareket h ON h.hesap_id = a.id
WHERE a.id = ${id}
GROUP BY a.id`,
        `SELECT id, kurus, sum(kurus) OVER (
  ORDER BY zaman, id ROWS UNBOUNDED PRECEDING
) AS bakiye_kurus
FROM hareket WHERE hesap_id = ${id} AND durum = 'tamam'
ORDER BY zaman, id LIMIT 5`,
        `${recent}
${sort} LIMIT 5 OFFSET 5`,
      ][task];
      sql.textContent =
        (field("index").checked
          ? "CREATE INDEX son_hareket ON hareket(hesap_id, zaman DESC, id DESC);\n\n"
          : "") +
        query +
        ";";
      out.textContent =
        "Sorguyu çalıştırdığında sonuçlar ve yürütme planı burada görünecek.";
    }
    auto(update);
    function lock(value) {
      for (const el of box.querySelectorAll("button,input,select"))
        el.disabled = value;
    }
    function fail(reason) {
      clearTimeout(timer);
      worker?.terminate();
      worker = null;
      lock(false);
      out.textContent = "Deney başlatılamadı. " + reason;
      engine.textContent =
        "Tekrar deneyebilir veya SQL dosyasını indirebilirsin.";
    }
    button.onclick = () => {
      lock(true);
      const index = field("index").checked;
      engine.textContent = worker
        ? "Plan hesaplanıyor…"
        : "PostgreSQL ve örnek veriler yükleniyor…";
      out.textContent = "";
      timer = setTimeout(() => fail("Zaman aşımı."), 60000);
      try {
        worker ??= new Worker("/pg-worker.js", { type: "module" });
        worker.onerror = () => fail("Tarayıcı SQL motorunu yükleyemedi.");
        worker.onmessage = ({ data }) => {
          clearTimeout(timer);
          if (data.error) return fail(data.error);
          lock(false);
          const { nodes, columns, rows, ms } = data;
          engine.textContent = "PostgreSQL · Oturum belleğinde çalıştı";
          const compare =
            previous && previous.query === query && previous.index !== index;
          out.innerHTML = `<div class="metrics">${metric("Sonuç", rows.length + " satır")}${metric("Yürütme", format(ms, 3) + " ms")}${metric("Ek indeks", index ? "Açık" : "Kapalı")}</div>${compare ? `<p>Önceki koşuda ${format(previous.ms, 3)} ms · ${previous.result === String(rows) ? "Sonuç satırları aynı." : "Sonuç farklı."}</p>` : ""}<h3>Sonuçlar</h3>${rows.length ? table(columns, rows) : "<p>Eşleşen hareket yok.</p>"}<h3>Yürütme planı</h3>${table(
            ["İşlem", "Üretilen", "Filtrede elenen", "İndeks"],
            nodes.map(([depth, type, n, removed, name]) => [
              "↳ ".repeat(depth) + type,
              n,
              removed,
              name || "—",
            ]),
          )}<p>Ek indeksi ${index ? "kapatıp" : "açıp"} aynı sorguyu yeniden çalıştırarak karşılaştır.</p>`;
          previous = { query, index, ms, result: String(rows) };
        };
        worker.postMessage({ query, index });
      } catch (e) {
        fail(e.message);
      }
    };
  }
}
document.querySelectorAll("[data-demo]").forEach(create);
const brief = document.querySelector("#brief");
if (brief) {
  const { subject, date, note } = brief.elements;
  const text = () =>
    [
      "Merhaba Hamza,",
      note.value.trim(),
      date.value ? "Hedef tarih · " + date.value : "",
      "Teşekkürler.",
    ]
      .filter(Boolean)
      .join("\n\n");
  brief.onsubmit = (e) => {
    e.preventDefault();
    location.href =
      "mailto:" +
      brief.dataset.email +
      "?subject=" +
      encodeURIComponent(subject.value) +
      "&body=" +
      encodeURIComponent(text());
    brief.querySelector("[role=status]").textContent =
      "Posta uygulaması açılmadıysa taslağı kopyalayıp " +
      brief.dataset.email +
      " adresine gönderebilirsiniz.";
  };
  document.querySelector("#briefcopy").onclick = async () => {
    if (!brief.reportValidity()) return;
    const message = subject.value + "\n\n" + text();
    try {
      await navigator.clipboard.writeText(message);
      brief.querySelector("[role=status]").textContent = "Taslak kopyalandı.";
    } catch {
      window.prompt("Taslağı kopyalayın", message);
    }
  };
}
