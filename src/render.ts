const names = "date:Tanggal,formatted:Tanggal,weekday:Hari,hijri:Hijriah,javanese:Jawa,weton:Weton,neptu:Neptu,wuku:Wuku,mangsa:Mangsa,zodiac:Zodiak,zodiacRange:Rentang zodiak,shio:Shio,moonPhase:Fase bulan,moonIllumination:Cahaya bulan,isHoliday:Libur,isCollectiveLeave:Cuti bersama,holidayName:Nama libur,statusText:Status,holidayStatusText:Status,dayOfYear:Hari ke,daysInYear:Jumlah hari setahun,isoWeek:Pekan ke,day:Hari,pasaran:Pasaran,dayNeptu:Neptu hari,pasaranNeptu:Neptu pasaran,wukuDay:Hari wuku,mangsaInfo:Keterangan mangsa,meaning:Makna,pancasuda:Pancasuda,character:Watak,nextDates:Tanggal berikutnya,answer:Jawaban,isRedDate:Tanggal merah,isNationalHoliday:Libur nasional,isWeekend:Akhir pekan,nextHoliday:Libur berikutnya,daysRemaining:Sisa hari,observanceText:Peringatan,nearestObservance:Peringatan terdekat,summary:Ringkasan,hasObservance:Ada peringatan,nearest:Terdekat,name:Nama,description:Penjelasan,history:Sejarah,whoCelebrates:Dirayakan oleh,dates:Jadwal,year:Tahun,month:Bulan,predicted:Prediksi,title:Judul,holidays:Libur nasional,collectiveLeave:Cuti bersama,longWeekends:Long weekend,months:Per bulan,daysInMonth:Jumlah hari,nextDate:Tanggal berikutnya,nextFormatted:Jatuh pada,occurrences:Jadwal per tahun,prices:Daftar harga,sourceDate:Per tanggal,start:Mulai,end:Selesai,totalDays:Total hari,workdays:Hari kerja,weekendDays:Akhir pekan,holidayDays:Hari libur,excluded:Tidak dihitung,birthdate:Tanggal lahir,onDate:Dihitung per,years:Tahun,days:Jumlah hari,unduh:Berkas kalender,hasil:Hasil,selisihHari:Selisih hari,weight:Berat,buy:Beli,sell:Jual,price:Harga,buyback:Buyback";
const labels: Record<string, string> = Object.fromEntries(names.split(",").map((p) => p.split(":")));
const hidden = new Set("source,url,uid,slug,timezone,cached,fetchedAt,basis,inclusive,currency,endDate,inclusiveEndDate,category".split(","));

export const label = (key: string) => labels[key] || key.replace(/([A-Z])|_/g, " $1").toLowerCase().trim();
export const fmt = (iso: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("id-ID", { timeZone: "UTC", ...options });

export function el(tag: string, text = "", cls = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}

export function box(cls: string, ...children: Node[]) {
  const node = el("div", "", cls);
  node.append(...children);
  return node;
}

export function eventRow(date: string, name: string, color = "") {
  return box("item " + color, box("tile", el("b", String(Number(date.slice(8)))), el("small", fmt(date, { month: "short", year: "2-digit" }))), box("", el("strong", name), el("small", fmt(date, { weekday: "long" }))));
}

export function render(value: any): Node {
  if (value === null || value === undefined || value === "") return el("span", "-");
  if (typeof value === "boolean") return el("span", value ? "Ya" : "Tidak");
  if (typeof value === "string" && value.startsWith("https://")) {
    const link = el("a", "Unduh berkas", "button") as HTMLAnchorElement;
    link.href = value;
    return link;
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return el("span", fmt(value));
  if (typeof value !== "object") return el("span", String(value));
  if (Array.isArray(value)) {
    if (!value.length) return el("p", "Tidak ada data.");
    if (value.every((v) => v && v.date)) return box("items", ...value.map((v) => eventRow(v.date, v.name || v.formatted || v.weton || "")));
    if (value.every((v) => typeof v === "object" && Object.values(v).every((x) => typeof x !== "object" || x === null))) {
      const keys = Object.keys(value[0]).filter((k) => !hidden.has(k));
      const table = el("table");
      const head = el("tr");
      head.append(...keys.map((k) => el("th", label(k))));
      table.append(head, ...value.map((item) => {
        const row = el("tr");
        row.append(...keys.map((k) => el("td", typeof item[k] === "number" ? item[k].toLocaleString("id-ID") : String(item[k] ?? "-"))));
        return row;
      }));
      return box("scroll", table);
    }
    return box("items", ...value.map((v) => box("group", render(v))));
  }
  return box("rows", ...Object.entries(value).filter(([k, v]) => !hidden.has(k) && v !== null && v !== "").map(([k, v]) => {
    const nested = typeof v === "object" || String(v).length > 40;
    return box(nested ? "row stack" : "row", el("span", label(k), "key"), box("val", render(v)));
  }));
}

export async function api(params: Record<string, string>) {
  const res = await fetch("/api/data?" + new URLSearchParams(params));
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
