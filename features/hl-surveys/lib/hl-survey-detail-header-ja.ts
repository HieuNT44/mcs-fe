/** Map CSV / template English headers to Japanese column titles for the detail table. */
export function hlSurveyDetailHeaderJa(csvHeader: string): string {
  const t = csvHeader.trim();
  const lower = t.toLowerCase();
  const map: Record<string, string> = {
    time: "回答日時",
    area: "エリア",
    facility: "事業所名",
    name: "氏名",
    q1: "設問1",
    q2: "設問2",
    q3: "設問3",
    q4: "設問4",
    q5: "設問5",
    q6: "設問6",
    q7: "設問7",
    q8: "設問8",
    q9: "設問9",
    q10: "設問10",
    q11: "設問11",
    q12: "設問12",
  };
  if (map[lower] !== undefined) {
    return map[lower];
  }
  const m = /^q(\d{1,2})$/i.exec(t);
  if (m?.[1] !== undefined) {
    return `設問${m[1]}`;
  }
  return t;
}
