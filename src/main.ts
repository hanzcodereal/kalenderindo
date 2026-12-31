import "./style.css";

const labels: Record<string, string> = {
  formatted: "Tanggal", date: "Tanggal", weekday: "Hari", hijri: "Hijriah", javanese: "Jawa", weton: "Weton", neptu: "Neptu",
  wuku: "Wuku", mangsa: "Mangsa", zodiac: "Zodiak", shio: "Shio", moonPhase: "Fase bulan", holidayStatusText: "Status libur",
  observanceText: "Peringatan", libur: "Libur nasional", cuti: "Cuti bersama", panjang: "Long weekend", name: "Nama",
  days: "Jumlah hari", prices: "Daftar harga", sourceDate: "Per tanggal"
};
const hidden = new Set(["source", "url", "uid", "category", "endDate", "inclusiveEndDate", "timezone", "cached", "fetchedAt"]);

const label = (key: string) => labels[key] || key.replace(/([A-Z])|_/g, " $1").toLowerCase().trim();

function el(tag: string, text = "", cls = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}

function render(value: unknown): Node {
  if (value === null || value === undefined || value === "") return el("span", "-");
  if (typeof value === "boolean") return el("span", value ? "Ya" : "Tidak");
  if (typeof value === "string" && value.startsWith("https://")) {
    const link = el("a", value) as HTMLAnchorElement;
    link.href = value;
    return link;
  }
  if (typeof value !== "object") return el("span", String(value));
  if (Array.isArray(value)) {
    const list = el("ul", "", "list");
    value.forEach((item) => {
      const li = el("li");
      li.append(render(item));
      list.append(li);
    });
    return list;
  }
  const dl = el("dl");
  Object.entries(value as object).filter(([k]) => !hidden.has(k)).forEach(([k, v]) => {
    const row = el("div", "", typeof v === "object" && v ? "wide" : "");
    const dd = el("dd");
    dd.append(render(v));
    row.append(el("dt", label(k)), dd);
    dl.append(row);
  });
  return dl;
}

async function load(out: HTMLElement, params: Record<string, string>) {
  out.replaceChildren(el("p", "Memuat data..."));
  try {
    const res = await fetch("/api/data?" + new URLSearchParams(params));
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    out.replaceChildren(render(data));
  } catch (e) {
    out.replaceChildren(el("p", "Data gagal dimuat: " + (e as Error).message + ". Coba lagi.", "error"));
  }
}

const todayBox = document.getElementById("today");
if (todayBox) load(todayBox, { fn: "today" });

document.querySelectorAll<HTMLFormElement>("form[data-fn]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const params = Object.fromEntries(new FormData(form)) as Record<string, string>;
    load(form.nextElementSibling as HTMLElement, { fn: form.dataset.fn!, ...params });
  });
});

const DAY = 86400000;
const fmt = (ms: number, options: Intl.DateTimeFormatOptions) => new Date(ms).toLocaleDateString("id-ID", { timeZone: "UTC", ...options });

async function upcoming(box: HTMLElement) {
  box.replaceChildren(el("p", "Memuat data..."));
  const now = Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }));
  const year = new Date(now).getUTCFullYear();
  const results = await Promise.allSettled([year, year + 1].map(async (y) => {
    const res = await fetch(`/api/data?fn=year&a=${y}`);
    if (!res.ok) throw new Error();
    return res.json();
  }));
  const data = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  const off = new Map<string, { name: string; type: string; color: string }>();
  data.forEach((d) => {
    d.cuti.forEach((e: any) => off.set(e.date, { name: e.name, type: "Cuti bersama", color: "yellow" }));
    d.libur.forEach((e: any) => off.set(e.date, { name: e.name, type: "Libur nasional", color: "red" }));
  });
  const ranges = data.flatMap((d) => d.panjang).map((e: any) => [Date.parse(e.date), Date.parse(e.inclusiveEndDate)]);
  off.forEach((_, date) => {
    const t = Date.parse(date);
    if (!ranges.some(([a, b]) => t >= a && t <= b)) ranges.push([t, t]);
  });
  const next = ranges.filter(([, b]) => b >= now).sort((a, b) => a[0] - b[0]).slice(0, 4);
  if (!next.length) {
    box.replaceChildren(el("p", "Daftar libur belum bisa dimuat. Muat ulang halaman.", "error"));
    return;
  }
  box.replaceChildren(...next.map(([start, end]) => {
    const card = el("article", "", "event");
    const head = el("div", "", "head");
    const short: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
    head.append(el("span", start === end ? fmt(start, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : `${fmt(start, short)} - ${fmt(end, { ...short, year: "numeric" })}`));
    if (end > start) head.append(el("span", `${(end - start) / DAY + 1} hari`, "badge"));
    const left = Math.round((start - now) / DAY);
    head.append(el("span", left <= 0 ? "Hari ini" : left === 1 ? "Besok" : `${left} hari lagi`, "left"));
    card.append(head);
    for (let t = start; t <= end; t += DAY) {
      const info = off.get(new Date(t).toISOString().slice(0, 10)) || { name: "Akhir pekan", type: "", color: "green" };
      const row = el("div", "", "day " + info.color);
      const text = el("span", info.name);
      text.append(el("small", info.type));
      row.append(el("b", fmt(t, { weekday: "short", ...short })), text);
      card.append(row);
    }
    return card;
  }));
}

const nextBox = document.getElementById("next");
if (nextBox) upcoming(nextBox);
