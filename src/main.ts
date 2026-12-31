import "./style.css";
import { api, box, el, eventRow, fmt, render } from "./render.js";

const DAY = 86400000;
const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"];
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const pasaran = (date: string) => PASARAN[((((Date.parse(date) - Date.parse("2026-01-01")) / DAY + 2) % 5) + 5) % 5];
const cache: Record<number, Promise<any>> = {};
const yearData = (y: number) => (cache[y] ||= api({ fn: "year", a: String(y) }).catch((e) => { delete cache[y]; throw e; }));

async function load(out: HTMLElement, params: Record<string, string>) {
  out.replaceChildren(el("p", "Memuat..."));
  try {
    out.replaceChildren(render(await api(params)));
  } catch (e) {
    out.replaceChildren(el("p", "Gagal memuat: " + (e as Error).message, "error"));
  }
}

function calendar(root: HTMLElement) {
  let y = Number(today.slice(0, 4));
  let m = Number(today.slice(5, 7)) - 1;
  const detail = el("div");
  async function draw() {
    const first = Date.UTC(y, m, 1);
    const data = await yearData(y).catch(() => null);
    if (first !== Date.UTC(y, m, 1)) return;
    const off = new Map<string, [string, string]>();
    data?.cuti.forEach((e: any) => off.set(e.date, [e.name, "leave"]));
    data?.libur.forEach((e: any) => off.set(e.date, [e.name, "holiday"]));
    const nav = (text: string, step: number, name: string) => {
      const b = el("button", text, "nav-btn") as HTMLButtonElement;
      b.setAttribute("aria-label", name);
      b.disabled = (y === 2025 && m === 0 && step < 0) || (y === 2028 && m === 11 && step > 0);
      b.onclick = () => {
        const d = new Date(Date.UTC(y, m + step, 1));
        y = d.getUTCFullYear();
        m = d.getUTCMonth();
        detail.replaceChildren();
        draw();
      };
      return b;
    };
    const grid = box("grid", ...["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => el("span", d, "dow")));
    for (let i = 0; i < new Date(first).getUTCDay(); i++) grid.append(el("span"));
    const list: Node[] = [];
    const total = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    for (let d = 1; d <= total; d++) {
      const date = iso(Date.UTC(y, m, d));
      const info = off.get(date);
      const cell = el("button", "", ["cell", info?.[1], new Date(date).getUTCDay() === 0 ? "sunday" : "", date === today ? "now" : ""].join(" "));
      cell.setAttribute("aria-label", fmt(date) + (info ? ", " + info[0] : ""));
      cell.append(el("b", String(d)), el("small", pasaran(date)));
      cell.onclick = () => load(detail, { fn: "date", a: date });
      grid.append(cell);
      if (info) list.push(eventRow(date, info[0], info[1]));
    }
    const head = box("month", nav("‹", -1, "Bulan sebelumnya"), el("h2", fmt(iso(first), { month: "long", year: "numeric" })), nav("›", 1, "Bulan berikutnya"));
    const notes = data ? (list.length ? list : [el("p", "Tidak ada libur di bulan ini.")]) : [el("p", "Daftar libur belum bisa dimuat.", "error")];
    root.replaceChildren(head, grid, box("items", ...notes), detail);
  }
  draw();
}

async function upcoming(root: HTMLElement) {
  const year = Number(today.slice(0, 4));
  const results = await Promise.allSettled([yearData(year), yearData(year + 1)]);
  const all = results.flatMap((r) => (r.status === "fulfilled" ? [...r.value.libur, ...r.value.cuti] : []));
  const next = all.filter((e: any) => e.date >= today).sort((a: any, b: any) => a.date.localeCompare(b.date)).slice(0, 5);
  root.replaceChildren(...next.map((e: any) => {
    const left = Math.round((Date.parse(e.date) - Date.parse(today)) / DAY);
    const row = eventRow(e.date, e.name, "holiday");
    row.append(el("span", left === 0 ? "Hari ini" : left === 1 ? "Besok" : `${left} hari lagi`, "left"));
    return row;
  }));
  if (!next.length) root.replaceChildren(el("p", "Daftar libur belum bisa dimuat.", "error"));
}

async function hero(root: HTMLElement) {
  const extra = el("p", "", "sub");
  root.replaceChildren(el("p", fmt(today, { weekday: "long" }), "sub"), el("h1", fmt(today)), extra);
  try {
    const d = await api({ fn: "today" });
    extra.textContent = [d.weton, d.hijri, d.javanese].filter(Boolean).join(" / ");
  } catch {
    extra.textContent = pasaran(today);
  }
}

const bind = (id: string, run: (node: HTMLElement) => void) => {
  const node = document.getElementById(id);
  if (node) run(node);
};
bind("hero", hero);
bind("calendar", calendar);
bind("next", upcoming);

document.querySelectorAll<HTMLFormElement>("form[data-fn]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const params = Object.fromEntries(new FormData(form)) as Record<string, string>;
    load(form.nextElementSibling as HTMLElement, { fn: form.dataset.fn!, ...params });
  });
  if (form.dataset.fn!.startsWith("observance") && form.querySelector("select[name=a]")) {
    form.closest("details")!.addEventListener("toggle", async () => {
      const select = form.querySelector("select")!;
      if (select.options.length) return;
      const data = await api({ fn: "observances" }).catch(() => null);
      const list = Array.isArray(data) ? data : data ? (Object.values(data).find(Array.isArray) as any[]) : [];
      list?.forEach((o) => select.add(new Option(o.name, o.slug)));
    });
  }
});
