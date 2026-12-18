// Korte, concrete voorbeelden van de natuur als co-therapeut: een zintuig, een beeld of een simpele metafoor.
// Houd ze kort (hooguit zo'n zes woorden), geen vragen of uitleg.
export const NATUUR_VOORBEELDEN: string[] = [
  'Wind als weerstand.',
  'Rennen tegen de heuvel op.',
  'Een boom voelen: ruw, stevig.',
  'Warmte van de zon op je gezicht.',
  'Water is nat en koud.',
  'Blote voeten in het gras.',
  'Modder aan je laarzen.',
  'Regen op je jas.',
  'Kou die je wakker maakt.',
  'Stilte in het bos.',
  'Vogels horen fluiten.',
  'De geur van vuur.',
  'Een boomstam als balansbalk.',
  'Hout breken: kracht kwijt.',
  'Een tak die buigt maar niet breekt.',
  'Een sloot als grens.',
  'Een hek: tot hier, niet verder.',
  'Brandnetel prikt: blijf op afstand.',
  'Een eigen plek onder een boom.',
  'Een hut als veilige plek.',
  'Vuur: eerst klein, dan groot.',
  'Een boom groeit langzaam.',
  'Bladeren vallen, nieuwe komen.',
  'Wortels geven houvast.',
  'Een beek stroomt altijd door.',
  'Schaduw als rustplek.',
];


export const willekeurigVoorbeeld = (behalve?: string): string => {
  const keuze = NATUUR_VOORBEELDEN.filter((v) => v !== behalve);
  return keuze[Math.floor(Math.random() * keuze.length)];
};
