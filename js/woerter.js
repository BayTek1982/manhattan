// Alle Wörter, die in der Straße zu lesen sind. freigegeben, WEXLEY AVE und ORLIN ST am 25.12.2026 (Liste in STAND.md).
// Nur allgemeine Wörter und erfundene Namen, keine echten Marken. Das Prüfskript vergleicht diese Liste mit der freigegebenen.
export const WOERTER = {
  neonDiner: 'DINER',            // einfaches amerikanisches Restaurant
  neonOpen: 'OPEN',              // geöffnet
  neonStunden: '24 HOURS',       // 24 Stunden geöffnet
  laeden: ['LAUNDROMAT', 'DELI · GROCERY', 'HARDWARE', 'BARBER SHOP', 'PAWN · LOANS', 'SHOE REPAIR', 'FLOWERS', 'LIQUORS'],   // Waschsalon, Feinkost und Lebensmittel, Eisenwaren, Friseur, Pfandleihe, Schuhreparatur, Blumen, Spirituosen
  strasseAve: 'HALBERT AVE', strasseQuer: 'CORVIN ST', strasseAve2: 'WEXLEY AVE', strasseQuer2: 'ORLIN ST',   // erfundene Straßennamen
  einbahn: 'ONE WAY',            // Einbahnstraße
  parken: 'NO PARKING',          // Parken verboten
};
// Welcher Laden trägt welchen Namen, und wo brennt eine Lampe über dem Schild? Jeder Name höchstens einmal je Straßenviertel und höchstens zweimal je Kreuzung; die übrigen Tafeln bleiben leer.
export function ladenPlan(schilder) {
  return [0, 1, 2, 3].flatMap(feld => { const benutzt = new Map(); return schilder.filter(q => q.art === 'laden' && q.feld === feld).map((q, nr) => { const viertel = q.viertel; let text = WOERTER.laeden[(nr * 3 + feld * 5) % WOERTER.laeden.length]; const schon = benutzt.get(text) || [];
    if (schon.length >= 2 || schon.includes(viertel)) text = ''; else benutzt.set(text, [...schon, viertel]); return { q, nr, text, lampe: !!text && (nr % 3 !== 2 || !!q.hell) }; }); });
}
