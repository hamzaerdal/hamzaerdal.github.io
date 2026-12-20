const en = document.documentElement.lang === "en",
  t = (tr, english) => (en ? english : tr);
const format = (value, digits = 2) =>
  value.toLocaleString(en ? "en-US" : "tr-TR", {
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
        out.textContent = t(
          "En fazla iki ondalıklı, negatif olmayan bir tutar ve 1–100 arası kişi sayısı gir.",
          "Use a non-negative amount with up to two decimals and 1 to 100 recipients.",
        );
        return;
      }
      const [units, part = ""] = get("money").split(/[.,]/);
      const total = Number(units) * 100 + Number(part.padEnd(2, "0")),
        people = Number(get("people"));
      const source = box.nextElementSibling?.querySelector("code");
      if (source) {
        source.dataset.initial ??= source.textContent;
        source.textContent = source.dataset.initial
          .replace(
            'args[0] : "10.00"',
            'args[0] : "' + get("money").replace(",", ".") + '"',
          )
          .replace("args[1]) : 3;", "args[1]) : " + people + ";");
      }
      const each = Math.floor(total / people),
        left = total % people;
      out.innerHTML = `<div class="metrics">${metric(t("Taban pay", "Base share"), format(each / 100) + t(" TL", " TRY"))}${metric(t("Dağıtılan fark", "Remainder"), left + t(" kr", left === 1 ? " cent" : " cents"))}${metric(t("Kontrol toplamı", "Sum of shares"), format((each * people + left) / 100) + t(" TL", " TRY"))}</div><div class="shares">${Array.from({ length: people }, (_, i) => `<div class="${i < left ? "extra" : ""}"><small>${t(i + 1 + ". kişi", "Recipient " + (i + 1))}</small><b>${format((each + (i < left ? 1 : 0)) / 100)} ${t("TL", "TRY")}</b></div>`).join("")}</div><p>${left === 1 ? t("İlk kişiye bir kuruş ekleniyor.", "The first recipient gets one extra cent.") : left ? t("İlk ", "The first ") + left + t(" kişiye birer kuruş ekleniyor.", " recipients get one extra cent each.") : t("Tutar tam bölündü. Herkesin payı eşit.", "The total divides evenly. All shares are equal.")}</p>`;
    }
    action("preset", () => {
      field("money").value = t("0,03", "0.03");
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
        out.textContent = t(
          "Üç alana da pozitif bir sayı gir. Binlik ayraç kullanma.",
          "Enter three positive values without thousands separators.",
        );
        return;
      }
      const ounce = usd * rate,
        unit = ounce / 31.1034768;
      out.innerHTML = `<div class="metrics">${metric(t("1 troy ons", "1 troy ounce"), format(ounce) + t(" TL", " TRY"))}${metric("1 gram", format(unit) + t(" TL", " TRY"))}${metric(t("Toplam", "Total"), format(unit * gram) + t(" TL", " TRY"))}</div><p>${format(ounce)} ÷ ${t("31,1034768", "31.1034768")} × ${format(gram, 4)} ≈ ${format(unit * gram)} ${t("TL", "TRY")}. ${t("Hesap boyunca ara değerler yuvarlanmaz.", "Only the displayed values are rounded.")}</p>`;
    });
  if (mode === "odeme-entegrasyonu") {
    let count = 0,
      log = [];
    function render() {
      box.querySelector("[data-act=timeout]").disabled = count > 0;
      for (const a of ["retry", "new"])
        box.querySelector("[data-act=" + a + "]").disabled = !count;
      out.innerHTML =
        `<div class="metrics">${metric(t("İstek", "Requests"), log.length)}${metric(t("Tahsilat", "Charges"), count)}${metric(t("Sağlayıcı toplamı", "Provider total"), format(count * 250) + t(" TL", " TRY"))}</div>` +
        (log.length
          ? table(
              [
                t("Çağrı", "Call"),
                t("Anahtar", "Key"),
                t("Yanıt", "Response"),
                t("Yeni tahsilat", "New charge"),
              ],
              log,
            ) +
            `<p>${count > 1 ? t("Aynı sepet için birden fazla ödeme oluştu. Her yeni anahtar bağımsız işleme dönüştü.", "The same cart was charged multiple times. Every new key started an independent request.") : log.length > 1 ? t("İlk işlem bulundu. İkinci bir tahsilat oluşmadı.", "The original charge was found. No new charge was made.") : t("Sağlayıcı işlemi kaydetti, ekran sonucu henüz bilmiyor. Şimdi bir tekrar yöntemi seç.", "The provider recorded a charge. The client has no result yet. Choose a retry strategy.")}</p>`
          : t(
              "<p>Sepet #78 · 250,00 TL. Başlatmak için “Yanıtı kaybet” düğmesine bas.</p>",
              "<p>Cart #78 · 250.00 TRY. Start by losing the response.</p>",
            ));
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
          "cart78-" + count,
          a === "timeout"
            ? t("Zaman aşımı", "Timeout")
            : t("Ödeme #", "Payment #") + count,
          a === "retry" ? t("Hayır", "No") : t("250 TL", "250 TRY"),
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
        status = t("Başlık bekleniyor", "Waiting for header");
      while (cursor < offset) {
        if (offset - cursor < 4) {
          status =
            t("Başlık için ", "Header · ") +
            (4 - offset + cursor) +
            t(" bayt daha gerekli.", " more byte(s) needed.");
          break;
        }
        const length = data[cursor + 3];
        if (cursor + 4 + length > offset) {
          status =
            t("İçerik için ", "Payload · ") +
            (cursor + 4 + length - offset) +
            t(" bayt daha gerekli.", " more byte(s) needed.");
          break;
        }
        messages.push(
          new TextDecoder().decode(
            Uint8Array.from(data.slice(cursor + 4, cursor + 4 + length)),
          ),
        );
        cursor += 4 + length;
        status = t("Yeni başlık bekleniyor.", "Waiting for next header.");
      }
      if (offset === data.length)
        status =
          cursor === offset
            ? t("Akış tamamlandı.", "Stream complete.")
            : t(
                "Akış erken kapandı. Son mesaj eksik ve teslim edilmedi.",
                "Stream ended early. The incomplete final message was discarded.",
              );
      box.querySelector("[data-act=read]").disabled = offset === data.length;
      out.innerHTML = `<small>${offset} / ${data.length}${t(" bayt okundu · Turuncu başlık, yeşil içerik", " bytes read · Orange header, green payload")}</small><div class="bytes">${data.map((b, i) => `<span class="${i >= offset ? "" : i < 4 || (i >= first.length && i < first.length + 4) ? "headbyte" : "payload"}">${b.toString(16).toUpperCase().padStart(2, "0")}</span>`).join("")}</div><p>${status}</p><b>${t("Teslim edilen mesajlar", "Delivered messages")} · ${messages.map((m) => "“" + esc(m) + "”").join(" / ") || "—"}</b>`;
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
      box.querySelector("[data-act=undo]").disabled = !points.length;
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
      out.innerHTML = `<div class="metrics">${metric(t("Nokta", "Points"), points.length + " / 30")}${metric(t("Karşılaştırma", "Comparisons"), tests)}${metric(t("En kısa mesafe", "Shortest distance"), pair ? format(best, 4) : "—")}</div><p>${pair ? pair.map((p) => "(" + p.join(", ") + ")").join(" ↔ ") : t("İki nokta seç.", "Select two points.")}</p>`;
    }
    const reset = () => {
      cursor = [8, 8];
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
      const recent = `SELECT id, booked_at, amount_cents FROM movement
WHERE account_id = ${id}`;
      const sort = "ORDER BY booked_at DESC, id DESC";
      query = [
        `${recent}
${sort} LIMIT 5`,
        `SELECT a.id, count(h.id) AS entry_count, count(*) AS row_count
FROM account a LEFT JOIN movement h ON h.account_id = a.id
WHERE a.id = ${id}
GROUP BY a.id`,
        `SELECT id, amount_cents, sum(amount_cents) OVER (
  ORDER BY booked_at, id ROWS UNBOUNDED PRECEDING
) AS balance_cents
FROM movement WHERE account_id = ${id} AND status = 'posted'
ORDER BY booked_at, id LIMIT 5`,
        `${recent}
${sort} LIMIT 5 OFFSET 5`,
      ][task];
      sql.textContent =
        (field("index").checked
          ? "CREATE INDEX movement_account_recent ON movement(account_id, booked_at DESC, id DESC);\n\n"
          : "") +
        query +
        ";";
      const source = box.nextElementSibling?.querySelector("code");
      if (source) {
        source.dataset.setup ??= source.textContent.split(
          "SELECT id, booked_at, amount_cents",
        )[0];
        source.textContent = source.dataset.setup + sql.textContent;
      }
      out.textContent = t(
        "Sorguyu çalıştırdığında sonuçlar ve yürütme planı burada görünecek.",
        "Run the query to see the rows and execution plan.",
      );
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
      out.textContent =
        t("Deney başlatılamadı. ", "Experiment failed. ") + reason;
      engine.textContent = t(
        "Tekrar deneyebilir veya SQL dosyasını indirebilirsin.",
        "Try again or download the SQL file.",
      );
    }
    button.onclick = () => {
      lock(true);
      const index = field("index").checked;
      engine.textContent = worker
        ? t("Plan hesaplanıyor…", "Calculating plan…")
        : t(
            "PostgreSQL ve örnek veriler yükleniyor…",
            "Loading PostgreSQL and sample data…",
          );
      out.textContent = "";
      timer = setTimeout(() => fail(t("Zaman aşımı.", "Timed out.")), 60000);
      try {
        worker ??= new Worker("/pg-worker.js?v=a9bd84e6c33b", { type: "module" });
        worker.onerror = () =>
          fail(
            t(
              "Tarayıcı SQL motorunu yükleyemedi.",
              "The browser could not load the SQL engine.",
            ),
          );
        worker.onmessage = ({ data }) => {
          clearTimeout(timer);
          if (data.error) return fail(data.error);
          lock(false);
          const { nodes, columns, rows, ms } = data;
          engine.textContent = t(
            "PostgreSQL · Oturum belleğinde çalıştı",
            "PostgreSQL · In-memory session",
          );
          const compare =
            previous && previous.query === query && previous.index !== index;
          out.innerHTML = `<div class="metrics">${metric(t("Sonuç", "Result"), rows.length + t(" satır", " rows"))}${metric(t("Yürütme", "Execution"), format(ms, 3) + " ms")}${metric(t("Ek indeks", "Additional index"), index ? t("Açık", "On") : t("Kapalı", "Off"))}</div>${compare ? `<p>${t("Önceki koşuda", "Previous run")} ${format(previous.ms, 3)} ms · ${previous.result === String(rows) ? t("Sonuç satırları aynı.", "Identical rows.") : t("Sonuç farklı.", "Different rows.")}</p>` : ""}<h3>${t("Sonuçlar", "Results")}</h3>${rows.length ? table(columns, rows) : t("<p>Eşleşen hareket yok.</p>", "<p>No matching movements.</p>")}<h3>${t("Yürütme planı", "Execution plan")}</h3>${table(
            [
              t("İşlem", "Operation"),
              t("Üretilen", "Rows"),
              t("Filtrede elenen", "Filtered out"),
              t("İndeks", "Index"),
            ],
            nodes.map(([depth, type, n, removed, name]) => [
              "↳ ".repeat(depth) + type,
              n,
              removed,
              name || "—",
            ]),
          )}<p>${t("Ek indeksi " + (index ? "kapatıp" : "açıp") + " aynı sorguyu yeniden çalıştırarak karşılaştır.", "Switch the index " + (index ? "off" : "on") + " and repeat this query to compare.")}</p>`;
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
      t("Merhaba Hamza,", "Hello Hamza,"),
      note.value.trim(),
      date.value ? t("Hedef tarih · ", "Target date · ") + date.value : "",
      t("Teşekkürler.", "Thank you."),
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
      t(
        "Posta uygulaması açılmadıysa taslağı kopyalayıp ",
        "If your mail app did not open, copy the draft and email it to ",
      ) +
      brief.dataset.email +
      t(" adresine gönderebilirsiniz.", ".");
  };
  document.querySelector("#briefcopy").onclick = async () => {
    if (!brief.reportValidity()) return;
    const message = subject.value + "\n\n" + text();
    try {
      await navigator.clipboard.writeText(message);
      brief.querySelector("[role=status]").textContent = t(
        "Taslak kopyalandı.",
        "Draft copied.",
      );
    } catch {
      window.prompt(t("Taslağı kopyalayın", "Copy your draft"), message);
    }
  };
}
