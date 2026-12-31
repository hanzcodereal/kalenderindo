import type { IncomingMessage, ServerResponse } from "node:http";
import * as k from "../lib/kalenderindo.js";

const actions: Record<string, (q: URLSearchParams) => Promise<unknown> | unknown> = {
  today: () => k.today(),
  year: async (q) => {
    const y = Number(q.get("a"));
    const [libur, cuti, panjang] = await Promise.all([k.holidays(y), k.collectiveLeave(y), k.longWeekends(y)]);
    return { libur: libur.events, cuti: cuti.events, panjang: panjang.events };
  },
  date: (q) => k.dateDetail(q.get("a")),
  weton: (q) => k.wetonMeaning(q.get("a")),
  countdown: (q) => k.countdown(q.get("a")),
  gold: (q) => k.goldPrices(q.get("a")),
  workdays: (q) => k.workdays(q.get("a"), q.get("b")),
  age: (q) => k.age(q.get("a"), q.get("b") || undefined),
  calendarYear: (q) => k.calendarYear(Number(q.get("a"))),
  calendarMonth: (q) => k.calendarMonth(Number(q.get("a")), Number(q.get("b"))),
  ics: (q) => ({ unduh: k.icsUrl(q.get("b"), Number(q.get("a"))) }),
  isHoliday: () => k.isTodayHoliday(),
  wetonDate: (q) => k.weton(q.get("a")),
  observancesToday: () => k.observancesToday(),
  observances: () => k.observances(),
  observance: (q) => k.observance(q.get("a")),
  observanceYear: (q) => k.observanceYear(q.get("a"), Number(q.get("b"))),
  dateAdd: (q) => ({ hasil: k.dateAdd(q.get("a"), Number(q.get("b"))) }),
  dateDiff: (q) => ({ selisihHari: k.dateDiff(q.get("a"), q.get("b")) })
};

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const q = new URL(req.url || "/", "http://localhost").searchParams;
  const action = actions[q.get("fn") || ""];
  const send = (status: number, body: unknown) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    if (status === 200) res.setHeader("Cache-Control", "s-maxage=300");
    res.end(JSON.stringify(body));
  };
  if (!action) return send(404, { error: "Fitur tidak dikenal" });
  try {
    send(200, await action(q));
  } catch (e) {
    send(e instanceof RangeError ? 400 : 502, { error: (e as Error).message });
  }
}
