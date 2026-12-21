// Qual andar uma tabela de encontros pertence (pelo rótulo no id/área da
// tabela). Clicar em "Mt. Moon B1F" nos encontros também troca o desenho
// do mapa para o B1F — antes só trocava a tabela e o mapa ficava igual,
// o que parecia seletor de andar quebrado.
export function floorIdForTable(zone, tableId) {
  if (!tableId || zone.floors.length < 2) return zone.floors[0]?.id ?? null;
  const table = zone.tables[tableId];
  // Datasets novos (Safári) declaram o setor da tabela explicitamente.
  if (table?.floor && zone.floors.some((floor) => floor.id === table.floor)) return table.floor;
  const haystack = `${tableId} ${table?.area ?? ''}`.toLowerCase();
  const match = zone.floors.find((floor) =>
    new RegExp(`(^|[^a-z0-9])${floor.label.toLowerCase()}([^a-z0-9]|$)`).test(haystack),
  );
  return match?.id ?? null;
}
