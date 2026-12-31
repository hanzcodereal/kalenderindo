const BASE = "https://kalenderindo.id";
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36";
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const WEEKDAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"];
const ICS_CATEGORIES = {
  holidays: "libur-nasional",
  "libur-nasional": "libur-nasional",
  collectiveLeave: "cuti-bersama",
  "collective-leave": "cuti-bersama",
  "cuti-bersama": "cuti-bersama",
  longWeekends: "long-weekend",
  "long-weekends": "long-weekend",
  "long-weekend": "long-weekend"
};
const COUNTDOWN_SLUGS = ["lebaran", "idul-fitri", "idul-adha", "natal", "tahun-baru", "imlek", "nyepi", "waisak", "kemerdekaan", "maulid-nabi"];
const GOLD_SOURCES = ["logammulia", "galeri24"];
const MIN_YEAR = 2025;
const MAX_YEAR = 2028;

function assertYear(year) {
  const y = Number(year);
  if (!Number.isInteger(y) || y < MIN_YEAR || y > MAX_YEAR) {
    throw new RangeError(`year must be an integer between ${MIN_YEAR} and ${MAX_YEAR}, got ${year}`);
  }
  return y;
}

function parseIsoDate(value, label = "date") {
  const text = String(value || "").trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new TypeError(`${label} must use YYYY-MM-DD format, got ${value}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new RangeError(`${label} is not a real calendar date: ${value}`);
  }
  return { iso: text, year, month, day, date };
}

function toIso(date) {
  return date.toISOString().slice(0, 10);
}

function decodeEntities(text) {
  const named = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", mdash: "—", ndash: "–", hellip: "…", middot: "·" };
  return String(text || "").replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (whole, body) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
    }
    return named[body] ?? whole;
  });
}

async function fetchText(path) {
  const url = path.startsWith("http") ? path : BASE + path;
  const response = await fetch(url, {
    headers: { "user-agent": UA, accept: "text/html, application/json, text/calendar" },
    signal: AbortSignal.timeout(30000)
  });
  const body = await response.text();
  if (!response.ok) {
    const error: any = new Error(`kalenderindo.id request failed with HTTP ${response.status}: ${url}`);
    error.status = response.status;
    error.url = url;
    throw error;
  }
  return { url, body, contentType: response.headers.get("content-type") || "" };
}

function pageTitle(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decodeEntities(match[1]).replace(/\s+/g, " ").trim() : "";
}

function mainLines(html) {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  let text = main ? main[1] : html;
  text = text.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "\n");
  text = text.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "\n");
  text = text.replace(/<[^>]+>/g, "\n");
  return decodeEntities(text).split("\n").map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
}

function jsonLd(html) {
  const blocks = [];
  for (const match of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      blocks.push(JSON.parse(match[1].trim()));
    } catch {
      continue;
    }
  }
  return blocks;
}

function ldByType(html, type) {
  return jsonLd(html).filter((block) => block && typeof block === "object" && block["@type"] === type);
}

function afterLabel(lines, label, startAt = 0) {
  const index = lines.indexOf(label, startAt);
  return index >= 0 && index + 1 < lines.length ? lines[index + 1] : null;
}

function sectionText(lines, startLabel, endLabels) {
  const start = lines.indexOf(startLabel);
  if (start < 0) return null;
  let end = lines.length;
  for (const label of endLabels) {
    const index = lines.indexOf(label, start + 1);
    if (index > start && index < end) end = index;
  }
  const parts = lines.slice(start + 1, end).filter((line) => line !== "→");
  return parts.length ? parts.join(" ") : null;
}

function parseIndonesianDate(text) {
  const match = String(text || "").match(/(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu),\s*(\d{1,2})\s+(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+(\d{4})/);
  if (!match) return null;
  const month = MONTHS.indexOf(match[3]) + 1;
  const iso = `${match[4]}-${String(month).padStart(2, "0")}-${String(Number(match[2])).padStart(2, "0")}`;
  return { iso, weekday: match[1], text: match[0] };
}

function formatIndonesianDate(iso) {
  const { year, month, day, date } = parseIsoDate(iso);
  return `${WEEKDAYS[date.getUTCDay()]}, ${day} ${MONTHS[month - 1]} ${year}`;
}

function unescapeIcs(value) {
  return String(value || "").replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\").trim();
}

function icsDate(value) {
  const match = String(value || "").match(/^(\d{4})(\d{2})(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
}

function parseIcs(body, year, slug) {
  const unfolded = body.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
  const events = [];
  for (const block of unfolded.matchAll(/BEGIN:VEVENT\n([\s\S]*?)\nEND:VEVENT/g)) {
    const fields: Record<string, string> = {};
    for (const line of block[1].split("\n")) {
      const colon = line.indexOf(":");
      if (colon < 0) continue;
      const key = line.slice(0, colon).split(";")[0].toUpperCase();
      fields[key] = line.slice(colon + 1);
    }
    const date = icsDate(fields.DTSTART);
    const endDate = icsDate(fields.DTEND);
    if (!date || !fields.SUMMARY) continue;
    const days = endDate ? Math.round((Date.parse(endDate) - Date.parse(date)) / 86400000) : 1;
    events.push({
      uid: fields.UID || null,
      date,
      endDate,
      inclusiveEndDate: endDate ? toIso(new Date(Date.parse(endDate) - 86400000)) : date,
      days,
      weekday: WEEKDAYS[new Date(date + "T00:00:00Z").getUTCDay()],
      name: unescapeIcs(fields.SUMMARY),
      description: fields.DESCRIPTION ? unescapeIcs(fields.DESCRIPTION) : null,
      category: fields.CATEGORIES ? unescapeIcs(fields.CATEGORIES) : null
    });
  }
  events.sort((a, b) => a.date.localeCompare(b.date));
  if (!events.length || events.some((event) => !event.date.startsWith(String(year)))) {
    throw new Error(`unexpected ICS payload for ${slug}-${year}`);
  }
  return events;
}

export function icsUrl(category, year) {
  const y = assertYear(year);
  const slug = ICS_CATEGORIES[String(category || "")];
  if (!slug) throw new RangeError(`category must be holidays, collectiveLeave, or longWeekends, got ${category}`);
  return `${BASE}/calendar/${slug}-${y}.ics`;
}

async function icsEvents(category, year) {
  const y = assertYear(year);
  const slug = ICS_CATEGORIES[category];
  const { url, body } = await fetchText(icsUrl(category, y));
  const events = parseIcs(body, y, slug);
  return { year: y, category: slug, predicted: y === 2028, count: events.length, source: url, events };
}

export async function holidays(year) {
  return icsEvents("holidays", year);
}

export async function collectiveLeave(year) {
  return icsEvents("collectiveLeave", year);
}

export async function longWeekends(year) {
  return icsEvents("longWeekends", year);
}

export async function calendarYear(year) {
  const y = assertYear(year);
  const [page, holidayData, leaveData, weekendData] = await Promise.all([
    fetchText(`/${y}`),
    holidays(y),
    collectiveLeave(y),
    longWeekends(y)
  ]);
  const title = pageTitle(page.body);
  if (!title.includes(String(y))) throw new Error(`year page title does not contain ${y}: ${title}`);
  const months = MONTHS.map((name, index) => {
    const month = index + 1;
    const prefix = `${y}-${String(month).padStart(2, "0")}`;
    return {
      month,
      name,
      holidays: holidayData.events.filter((event) => event.date.startsWith(prefix)),
      collectiveLeave: leaveData.events.filter((event) => event.date.startsWith(prefix))
    };
  });
  return {
    year: y,
    predicted: y === 2028,
    title,
    summary: {
      holidays: holidayData.count,
      collectiveLeave: leaveData.count,
      longWeekends: weekendData.count
    },
    months,
    longWeekends: weekendData.events,
    source: page.url
  };
}

export async function calendarMonth(year, month) {
  const y = assertYear(year);
  const m = Number(month);
  if (!Number.isInteger(m) || m < 1 || m > 12) throw new RangeError(`month must be an integer between 1 and 12, got ${month}`);
  const mm = String(m).padStart(2, "0");
  const [page, holidayData, leaveData, weekendData] = await Promise.all([
    fetchText(`/${y}/${mm}`),
    holidays(y),
    collectiveLeave(y),
    longWeekends(y)
  ]);
  const title = pageTitle(page.body);
  if (!title.includes(MONTHS[m - 1]) || !title.includes(String(y))) {
    throw new Error(`month page title does not contain ${MONTHS[m - 1]} ${y}: ${title}`);
  }
  const prefix = `${y}-${mm}`;
  const monthStart = `${prefix}-01`;
  const monthEnd = toIso(new Date(Date.UTC(y, m, 0)));
  return {
    year: y,
    month: m,
    name: MONTHS[m - 1],
    predicted: y === 2028,
    title,
    daysInMonth: Number(monthEnd.slice(8, 10)),
    holidays: holidayData.events.filter((event) => event.date.startsWith(prefix)),
    collectiveLeave: leaveData.events.filter((event) => event.date.startsWith(prefix)),
    longWeekends: weekendData.events.filter((event) => event.date <= monthEnd && event.inclusiveEndDate >= monthStart),
    source: page.url
  };
}

export async function dateDetail(isoDate) {
  const { iso, year, month, day } = parseIsoDate(isoDate);
  const { url, body } = await fetchText(`/tanggal/${iso}`);
  const title = pageTitle(body);
  const expected = `${day} ${MONTHS[month - 1]} ${year}`;
  if (!title.includes(expected)) throw new Error(`date page title does not contain ${expected}: ${title}`);
  const lines = mainLines(body);
  const statusText = lines.find((line) => line.startsWith("Tanggal ini")) || null;
  const holidayMatch = statusText ? statusText.match(/libur nasional:\s*(.+?)\.?$/) : null;
  const leaveMatch = statusText ? statusText.match(/cuti bersama:\s*(.+?)\.?$/) : null;
  const rincianAt = lines.indexOf("Rincian");
  const from = rincianAt >= 0 ? rincianAt : 0;
  const dayOfYearAt = lines.indexOf("Hari dalam tahun", from);
  const dayOfYearText = dayOfYearAt >= 0 ? lines[dayOfYearAt + 1] : null;
  const dayOfYearTotal = dayOfYearAt >= 0 ? lines[dayOfYearAt + 2] : null;
  const zodiakAt = lines.indexOf("Zodiak", from);
  const shioAt = lines.indexOf("Shio", from);
  return {
    date: iso,
    formatted: formatIndonesianDate(iso),
    weekday: WEEKDAYS[new Date(iso + "T00:00:00Z").getUTCDay()],
    weton: afterLabel(lines, "Weton"),
    neptu: Number(afterLabel(lines, "Neptu")) || null,
    isHoliday: Boolean(holidayMatch),
    isCollectiveLeave: Boolean(leaveMatch),
    holidayName: holidayMatch ? holidayMatch[1].replace(/\.$/, "") : leaveMatch ? leaveMatch[1].replace(/\.$/, "") : null,
    statusText,
    hijri: afterLabel(lines, "Hijriah", from),
    javanese: afterLabel(lines, "Jawa", from),
    wuku: afterLabel(lines, "Wuku", from),
    mangsa: afterLabel(lines, "Mangsa", from),
    zodiac: zodiakAt >= 0 ? lines[zodiakAt + 1] || null : null,
    zodiacRange: zodiakAt >= 0 ? lines[zodiakAt + 2] || null : null,
    shio: shioAt >= 0 ? lines[shioAt + 1] || null : null,
    moonPhase: afterLabel(lines, "Fase bulan", from),
    dayOfYear: dayOfYearText ? Number(dayOfYearText) || null : null,
    daysInYear: dayOfYearTotal ? Number(String(dayOfYearTotal).replace(/\D/g, "")) || null : null,
    isoWeek: Number(afterLabel(lines, "Pekan", from)) || null,
    source: url
  };
}

export async function weton(isoDate) {
  const { iso, year, month, day } = parseIsoDate(isoDate);
  const { url, body } = await fetchText(`/weton/${year}/${month}/${day}`);
  const title = pageTitle(body);
  if (!title.includes(`${day} ${MONTHS[month - 1]} ${year}`)) {
    throw new Error(`weton page title does not match ${iso}: ${title}`);
  }
  const lines = mainLines(body);
  const wetonAt = lines.indexOf("Weton Jawa");
  const dayName = wetonAt >= 0 ? lines[wetonAt + 1] : null;
  const pasaran = wetonAt >= 0 ? lines[wetonAt + 2] : null;
  const formattedAt = lines.indexOf(formatIndonesianDate(iso));
  const neptuText = afterLabel(lines, "Neptu");
  const breakdown = lines.find((line) => /^\S+ \d+ \+ \S+ \d+$/.test(line)) || null;
  const breakdownMatch = breakdown ? breakdown.match(/(\d+)\s*\+\s*\S+\s+(\d+)/) : null;
  const meaningAt = lines.findIndex((line, index) => line === "Makna weton" && index > 0);
  return {
    date: iso,
    formatted: formatIndonesianDate(iso),
    weton: dayName && pasaran ? `${dayName} ${pasaran}` : null,
    day: dayName,
    pasaran,
    neptu: neptuText ? Number(neptuText) || null : null,
    dayNeptu: breakdownMatch ? Number(breakdownMatch[1]) : null,
    pasaranNeptu: breakdownMatch ? Number(breakdownMatch[2]) : null,
    javanese: formattedAt >= 0 ? lines[formattedAt + 1] || null : null,
    wuku: afterLabel(lines, "Wuku"),
    wukuDay: afterLabel(lines, afterLabel(lines, "Wuku")),
    mangsa: afterLabel(lines, "Mangsa"),
    mangsaInfo: afterLabel(lines, afterLabel(lines, "Mangsa")),
    meaning: meaningAt >= 0 ? lines.slice(meaningAt + 1, meaningAt + 6).find((line) => line.length > 40) || null : null,
    source: url
  };
}

export async function wetonMeaning(input) {
  const raw = String(input || "").trim().toLowerCase().replace(/\s+/g, "-");
  const parts = raw.split("-").filter(Boolean);
  if (parts.length !== 2) throw new TypeError(`weton must look like "kamis-pon" or "Kamis Pon", got ${input}`);
  const day = WEEKDAYS.find((name) => name.toLowerCase() === parts[0]);
  const pasaran = PASARAN.find((name) => name.toLowerCase() === parts[1]);
  if (!day || !pasaran) throw new RangeError(`unknown weton combination: ${input}`);
  const slug = `${day.toLowerCase()}-${pasaran.toLowerCase()}`;
  const { url, body } = await fetchText(`/arti-weton/${slug}`);
  const title = pageTitle(body);
  if (!title.toLowerCase().includes(slug.replace("-", " "))) {
    throw new Error(`weton meaning title does not match ${slug}: ${title}`);
  }
  const lines = mainLines(body);
  const text = lines.join(" ");
  const pancasudaMatch = text.match(/masuk golongan\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s*\./);
  const neptuMatch = title.match(/Neptu\s+(\d+)/i);
  const dayAt = lines.indexOf("Hari");
  const pasaranAt = lines.indexOf("Pasaran");
  const watakAt = lines.indexOf("Watak Weton");
  const nextDates = [];
  for (const line of lines) {
    const parsed = parseIndonesianDate(line);
    if (parsed && line === parsed.text && !nextDates.includes(parsed.iso)) nextDates.push(parsed.iso);
  }
  return {
    slug,
    weton: `${day} ${pasaran}`,
    day,
    dayNeptu: dayAt >= 0 ? Number(lines[dayAt + 3]) || null : null,
    pasaran,
    pasaranNeptu: pasaranAt >= 0 ? Number(lines[pasaranAt + 3]) || null : null,
    neptu: neptuMatch ? Number(neptuMatch[1]) : null,
    pancasuda: pancasudaMatch ? pancasudaMatch[1] : null,
    character: watakAt >= 0 ? lines.slice(watakAt + 1, watakAt + 8).find((line) => line.length > 40) || null : null,
    nextDates: nextDates.slice(0, 6),
    source: url
  };
}

export async function today() {
  const { url, body } = await fetchText("/hari-ini");
  const lines = mainLines(body);
  const dateLine = lines.find((line) => parseIndonesianDate(line) && line === parseIndonesianDate(line).text);
  const parsed = parseIndonesianDate(dateLine);
  if (!parsed) throw new Error("could not parse today's date from /hari-ini");
  const sectionAt = lines.indexOf("Penanggalan hari ini");
  const from = sectionAt >= 0 ? sectionAt : 0;
  const wetonText = afterLabel(lines, "Weton", from);
  const holidayText = afterLabel(lines, "Apakah hari ini libur?");
  const zodiakAt = lines.indexOf("Zodiak", from);
  const shioAt = lines.indexOf("Shio", from);
  const phaseAt = lines.indexOf("Fase Bulan", from);
  const nearestAt = lines.findIndex((line) => line.startsWith("Peringatan terdekat"));
  return {
    date: parsed.iso,
    formatted: dateLine,
    weekday: parsed.weekday,
    timezone: "Asia/Jakarta",
    hijri: afterLabel(lines, "Hijriah", from),
    javanese: afterLabel(lines, "Jawa", from),
    weton: wetonText,
    neptu: wetonText ? Number(String(afterLabel(lines, wetonText, from) || "").replace(/\D/g, "")) || null : null,
    pasaran: afterLabel(lines, "Pasaran", from),
    wuku: afterLabel(lines, "Wuku", from),
    mangsa: afterLabel(lines, "Mangsa", from),
    zodiac: zodiakAt >= 0 ? lines[zodiakAt + 1] || null : null,
    zodiacRange: zodiakAt >= 0 ? lines[zodiakAt + 2] || null : null,
    shio: shioAt >= 0 ? lines[shioAt + 1] || null : null,
    moonPhase: phaseAt >= 0 ? lines[phaseAt + 1] || null : null,
    moonIllumination: phaseAt >= 0 ? lines[phaseAt + 2] || null : null,
    holidayStatusText: holidayText,
    isHoliday: holidayText ? !/^Tidak\./.test(holidayText) : null,
    observanceText: afterLabel(lines, "Peringatan hari ini"),
    nearestObservance: nearestAt >= 0 ? lines.slice(nearestAt, nearestAt + 7).join(" ") : null,
    source: url
  };
}

export async function isTodayHoliday() {
  const { url, body } = await fetchText("/apakah-hari-ini-libur");
  const lines = mainLines(body);
  const headingAt = lines.indexOf("APAKAH HARI INI LIBUR?");
  const answer = headingAt >= 0 ? lines[headingAt + 1] : null;
  const dateLine = lines.find((line) => parseIndonesianDate(line) && line.startsWith(parseIndonesianDate(line).text));
  const parsed = parseIndonesianDate(dateLine);
  const rincianAt = lines.indexOf("Rincian status hari ini");
  const from = rincianAt >= 0 ? rincianAt : 0;
  const weekendAt = lines.indexOf("Akhir pekan", from);
  const nextAt = lines.indexOf("Libur nasional berikutnya");
  const nextDate = nextAt >= 0 ? parseIndonesianDate(lines[nextAt + 2]) : null;
  const nextDaysLine = nextAt >= 0 ? lines.slice(nextAt + 3, nextAt + 8).join(" ") : "";
  const nextDaysMatch = nextDaysLine.match(/(\d+)\s*hari lagi/);
  return {
    date: parsed ? parsed.iso : null,
    formatted: parsed ? parsed.text : null,
    isHoliday: answer === "YA" ? true : answer === "TIDAK" ? false : null,
    answer,
    statusText: headingAt >= 0 ? lines.slice(headingAt + 1, headingAt + 8).find((line) => line.length > 30) || null : null,
    isRedDate: afterLabel(lines, "Tanggal merah", from) === "YA",
    isNationalHoliday: afterLabel(lines, "Libur nasional", from) === "YA",
    isCollectiveLeave: afterLabel(lines, "Cuti bersama", from) === "YA",
    isWeekend: weekendAt >= 0 ? lines[weekendAt + 2] === "YA" : null,
    nextHoliday: nextAt >= 0 ? {
      name: lines[nextAt + 1] || null,
      date: nextDate ? nextDate.iso : null,
      formatted: nextDate ? nextDate.text : null,
      daysRemaining: nextDaysMatch ? Number(nextDaysMatch[1]) : null
    } : null,
    source: url
  };
}

export async function observancesToday() {
  const { url, body } = await fetchText("/peringatan-hari-ini");
  const lines = mainLines(body);
  const dateLine = lines.find((line) => parseIndonesianDate(line) && line.startsWith(parseIndonesianDate(line).text));
  const parsed = parseIndonesianDate(dateLine);
  const summary = lines.find((line) => line.startsWith("Hari ini (") || line.includes("peringatan")) || null;
  const nearestAt = lines.indexOf("Peringatan terdekat");
  const nearestDate = nearestAt >= 0 ? parseIndonesianDate(lines[nearestAt + 2]) : null;
  const nearestDays = nearestAt >= 0 ? lines.slice(nearestAt + 3, nearestAt + 8).join(" ").match(/(\d+)\s*hari lagi/) : null;
  return {
    date: parsed ? parsed.iso : null,
    formatted: parsed ? parsed.text : null,
    summary,
    hasObservance: summary ? !summary.includes("tidak ada peringatan") : null,
    nearest: nearestAt >= 0 ? {
      name: lines[nearestAt + 1] || null,
      date: nearestDate ? nearestDate.iso : null,
      formatted: nearestDate ? nearestDate.text : null,
      daysRemaining: nearestDays ? Number(nearestDays[1]) : null
    } : null,
    source: url
  };
}

export async function observances() {
  const { url, body } = await fetchText("/peringatan");
  const collection = ldByType(body, "CollectionPage")[0];
  const parts = collection && Array.isArray(collection.hasPart) ? collection.hasPart : [];
  const items = parts.map((part) => ({
    name: part.name || null,
    slug: String(part.url || "").split("/peringatan/")[1] || null,
    url: part.url || null
  })).filter((item) => item.slug && item.name);
  if (!items.length) throw new Error("could not parse observance list from /peringatan");
  return { count: items.length, items, source: url };
}

function assertSlug(slug) {
  const value = String(slug || "").trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) throw new TypeError(`invalid slug: ${slug}`);
  return value;
}

function holidayFaqAnswer(lines) {
  const index = lines.findIndex((line) => line.includes("libur nasional?"));
  if (index < 0) return null;
  const answer = lines[index + 1] || "";
  if (/^Ya\b/.test(answer)) return true;
  if (/^Tidak\b/.test(answer)) return false;
  return null;
}

export async function observance(slug) {
  const value = assertSlug(slug);
  const { url, body } = await fetchText(`/peringatan/${value}`);
  const article = ldByType(body, "Article")[0] || {};
  if (!article.headline) throw new Error(`could not parse observance: ${value}`);
  const lines = mainLines(body);
  const dates = [];
  for (let index = 0; index < lines.length; index += 1) {
    const parsed = parseIndonesianDate(lines[index]);
    if (parsed && lines[index] === parsed.text && /^\d{4}$/.test(lines[index - 2] || "")) {
      dates.push({ year: Number(lines[index - 2]), date: parsed.iso, formatted: parsed.text, status: lines[index + 1] || null });
    }
  }
  const whoAt = lines.findIndex((line) => line.startsWith("Siapa yang merayakan"));
  return {
    slug: value,
    name: article.headline,
    description: article.description || null,
    isNationalHoliday: holidayFaqAnswer(lines),
    history: sectionText(lines, "Sejarah dan asal usul", ["Makna dan cara memperingati", "Fakta singkat", "Pertanyaan umum"]),
    meaning: sectionText(lines, "Makna dan cara memperingati", ["Siapa yang merayakan:", "Fakta singkat", "Pertanyaan umum"]),
    whoCelebrates: whoAt >= 0 ? lines[whoAt + 1] || null : null,
    dates,
    source: url
  };
}

export async function observanceYear(slug, year) {
  const value = assertSlug(slug);
  const y = assertYear(year);
  const { url, body } = await fetchText(`/peringatan/${value}/${y}`);
  const title = pageTitle(body);
  if (!title.includes(String(y))) throw new Error(`observance year title does not contain ${y}: ${title}`);
  const event = ldByType(body, "Event")[0] || {};
  if (!event.startDate || !String(event.startDate).startsWith(String(y))) {
    throw new Error(`could not parse observance date for ${value}/${y}`);
  }
  const lines = mainLines(body);
  return {
    slug: value,
    year: y,
    name: event.name || null,
    date: event.startDate,
    endDate: event.endDate || event.startDate,
    formatted: formatIndonesianDate(event.startDate),
    description: event.description || null,
    isNationalHoliday: holidayFaqAnswer(lines),
    source: url
  };
}

export async function countdown(slug) {
  const value = String(slug || "").trim().toLowerCase();
  if (!COUNTDOWN_SLUGS.includes(value)) {
    throw new RangeError(`countdown slug must be one of ${COUNTDOWN_SLUGS.join(", ")}, got ${slug}`);
  }
  const { url, body } = await fetchText(`/berapa-hari-lagi/${value}`);
  const lines = mainLines(body);
  const text = lines.join(" ");
  const summaryMatch = text.match(/([A-Z][A-Za-z ]+?) jatuh (\d+) hari lagi pada ((?:Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu), \d{1,2} [A-Za-z]+ \d{4})\./);
  const events = ldByType(body, "Event");
  const occurrences = [];
  const perYearAt = lines.findIndex((line) => line === "per tahun");
  const startAt = perYearAt >= 0 ? perYearAt : 0;
  for (let index = startAt; index < lines.length; index += 1) {
    const parsed = parseIndonesianDate(lines[index]);
    if (!parsed || lines[index] !== parsed.text) continue;
    const status = lines[index + 1] || "";
    if (status !== "Berlalu" && !/^\d+ hari lagi$/.test(status)) continue;
    const daysMatch = status.match(/^(\d+) hari lagi$/);
    occurrences.push({
      date: parsed.iso,
      formatted: parsed.text,
      status,
      daysRemaining: daysMatch ? Number(daysMatch[1]) : null
    });
  }
  if (!summaryMatch && !events.length) throw new Error(`could not parse countdown: ${value}`);
  const nextParsed = summaryMatch ? parseIndonesianDate(summaryMatch[3]) : null;
  return {
    slug: value,
    name: events[0] ? String(events[0].name || "").replace(/\s+\d{4}$/, "") : summaryMatch ? summaryMatch[1].trim() : value,
    nextDate: nextParsed ? nextParsed.iso : events[0] ? events[0].startDate : null,
    nextFormatted: nextParsed ? nextParsed.text : null,
    daysRemaining: summaryMatch ? Number(summaryMatch[2]) : null,
    occurrences,
    source: url
  };
}

export async function goldPrices(source = "logammulia") {
  const value = String(source || "").trim().toLowerCase();
  if (!GOLD_SOURCES.includes(value)) {
    throw new RangeError(`gold source must be one of ${GOLD_SOURCES.join(", ")}, got ${source}`);
  }
  const { url, body } = await fetchText(`/api/harga-emas?source=${encodeURIComponent(value)}`);
  const data = JSON.parse(body);
  if (!data || !Array.isArray(data.prices)) throw new Error(`unexpected gold price payload for ${value}`);
  return {
    source: data.source || value,
    sourceDate: data.source_date || null,
    fetchedAt: data.fetched_at || null,
    currency: data.currency || null,
    cached: Boolean(data.cached),
    prices: data.prices,
    url
  };
}

export async function workdays(start, end) {
  const from = parseIsoDate(start, "start");
  const to = parseIsoDate(end, "end");
  if (from.date > to.date) throw new RangeError("start must not be after end");
  const years = [];
  for (let year = from.year; year <= to.year; year += 1) years.push(assertYear(year));
  const offDays = new Map();
  for (const year of years) {
    const [holidayData, leaveData] = await Promise.all([holidays(year), collectiveLeave(year)]);
    for (const event of [...holidayData.events, ...leaveData.events]) {
      offDays.set(event.date, event.name);
    }
  }
  let totalDays = 0;
  let weekendDays = 0;
  let holidayDays = 0;
  const excluded = [];
  for (let time = from.date.getTime(); time <= to.date.getTime(); time += 86400000) {
    const date = new Date(time);
    const iso = toIso(date);
    totalDays += 1;
    const weekday = date.getUTCDay();
    if (weekday === 0 || weekday === 6) {
      weekendDays += 1;
      excluded.push({ date: iso, reason: "weekend", name: WEEKDAYS[weekday] });
    } else if (offDays.has(iso)) {
      holidayDays += 1;
      excluded.push({ date: iso, reason: "holiday-or-collective-leave", name: offDays.get(iso) });
    }
  }
  return {
    start: from.iso,
    end: to.iso,
    inclusive: true,
    totalDays,
    workdays: totalDays - weekendDays - holidayDays,
    weekendDays,
    holidayDays,
    excluded,
    basis: "local computation using kalenderindo.id ICS national holiday and collective leave data"
  };
}

export function dateAdd(isoDate, days) {
  const { date } = parseIsoDate(isoDate);
  const amount = Number(days);
  if (!Number.isInteger(amount)) throw new TypeError(`days must be an integer, got ${days}`);
  return toIso(new Date(date.getTime() + amount * 86400000));
}

export function dateDiff(start, end) {
  const from = parseIsoDate(start, "start");
  const to = parseIsoDate(end, "end");
  return Math.round((to.date.getTime() - from.date.getTime()) / 86400000);
}

export function age(birthdate, onDate) {
  const birth = parseIsoDate(birthdate, "birthdate");
  const on = onDate ? parseIsoDate(onDate, "onDate") : parseIsoDate(toIso(new Date()), "onDate");
  if (on.date < birth.date) throw new RangeError("onDate must not be before birthdate");
  let years = on.year - birth.year;
  let months = on.month - birth.month;
  let days = on.day - birth.day;
  if (days < 0) {
    months -= 1;
    days += new Date(Date.UTC(on.year, on.month - 1, 0)).getUTCDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return {
    birthdate: birth.iso,
    onDate: on.iso,
    years,
    months,
    days,
    totalDays: Math.round((on.date.getTime() - birth.date.getTime()) / 86400000),
    basis: "local computation"
  };
}

const kalenderindo = {
  icsUrl,
  holidays,
  collectiveLeave,
  longWeekends,
  calendarYear,
  calendarMonth,
  dateDetail,
  weton,
  wetonMeaning,
  today,
  isTodayHoliday,
  observancesToday,
  observances,
  observance,
  observanceYear,
  countdown,
  goldPrices,
  workdays,
  dateAdd,
  dateDiff,
  age
};

export default kalenderindo;
