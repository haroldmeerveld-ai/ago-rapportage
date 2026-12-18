// Korte voorbeelden van de natuur als co-therapeut, als hulp voor collega's.
// Alle voorbeelden komen uit documenten van Ago Natura:
//   [T] Therapie in een outdoorsetting
//   [V] Visie Ago Natura
//   [D] Dichter bij: 9 gebieden (wandelen in de natuur)
//   [N] Drie niveaus / driehoek Berger & McLeod (2006): natuur doet iets wat jij niet kunt sturen
// Voeg gerust voorbeelden toe; houd ze kort en concreet.
export const NATUUR_VOORBEELDEN: string[] = [
  // [T] brandnetel
  'Een brandnetel heeft stekelige blaadjes om zich te beschermen. Op welke manier beschermt het kind zichzelf?',
  'Durft het kind een brandnetel aan te raken? Daarbij voel je spanning, en kun je je grens verleggen of juist aangeven.',
  // [T] balans
  'Balanceren op een boomstam: hoe haalt het kind de overkant? Lukt dat alleen, of vraagt het om hulp?',
  'Een obstakel op de balansbalk: hoe gaat het kind om met iets wat in de weg staat?',
  // [T] het bos
  'Bomen zijn groot of klein, dik of dun, in blad of dor. Wat heeft het kind nodig om te groeien, en wat houdt het tegen?',
  'Stevig staan in de modder: wat is het fundament van het kind?',
  'In het bos staan allemaal verschillende bomen en planten. Zo is iedereen anders, en iedereen hoort erbij.',
  'Een eigen plek of hut in het bos, om je terug te trekken als de spanning hoog is.',
  'Bij een hut: kiest het kind een plek die zichtbaar is, of verstopt het zich?',
  'Regen: hoe ga je om met omstandigheden die je niet kunt veranderen?',
  'Bevroren water in de winter, als aanleiding om het over grenzen en spanning te hebben.',
  'De seizoenen: in de lente verschijnen de knoppen, in de herfst maak je een mandala van bladeren.',
  'Stil zijn en diertjes, vogels of insecten zoeken. Wat ontdekt het kind als het stil is, en is dat lastig?',
  'Groen hout en bomen blijven staan, uit respect voor alles wat leeft.',
  // [T] vuur, bijl, hut
  'Vuur maken vraagt doorzetten. Het vuurtje kan mislukken of lukken, en dan ervaart het kind succes.',
  'Takken zoeken in drie diktes (lucifer, pink en duim): voorbereiden, plannen en concentratie.',
  'Hout kloven met de bijl: emoties ontladen en grenzen aangeven.',
  'Een hut bouwen: wat als het anders loopt dan je dacht? Samen een nieuw plan maken.',
  // [V] visie
  'De natuur geeft rust, schept ruimte en daagt uit.',
  'Vuur, water, hout, regen, wind en dieren gebruiken om te oefenen, te leren en te helen.',
  // [D] verstilling, aanraken, aanwezig zijn
  'Zintuigen: 5 dingen zien, 4 horen, 3 ruiken, 2 voelen en 1 proeven.',
  'Een geur roept snel gevoelens en herinneringen op.',
  'Regen en wind maken wat je voelt, hoort en ruikt sterker, waardoor je het intenser beleeft.',
  'Op blote voeten lopen, of samen een blotevoetenpad maken: direct contact met de natuur en met je lijf.',
  'Op een dijk staan als het hard waait.',
  'In slow motion door het bos lopen en dingen aanraken, om in het hier en nu te zijn.',
  'In het gras liggen en de tijd nemen om alles te zien, horen, voelen en ruiken.',
  'In een boom klimmen en daar een poos blijven zitten.',
  // [N] de natuur draagt het werk
  'Een kind dat ontregeld binnenkomt en met jou een stuk door het bos loopt, zakt vaak. Het ritme van lopen doet het werk.',
  'Een helling die te steil is om bij te praten. Wat daarna gezegd wordt, is korter en echter.',
  'Doorgaan als het regent. Niet afzeggen is al oefenen met iets doen wat je eigenlijk niet wilt.',
  'Zitten tot het schemert. Niet jij bepaalt wanneer het stopt, het licht doet dat.',
  'Wachten op een dier. Je kunt het niet afdwingen, en dat is precies de oefening.',
  'Dezelfde boom of dezelfde plek, week na week. De plek verandert, het kind ziet het.',
  'Onderarmen in koud beekwater. De kou doet het werk, niet jij.',
  'Op blote voeten over wisselende ondergrond. De ondergrond onderhandelt niet.',
  'Een blad op een beek zien wegdrijven, of zien blijven hangen. Het water beweegt zonder jou.',
  'Een jongen die niet wil praten, begint ineens boven op de heuvel. Niemand had het bedacht, de plek deed het.',
  'Een meisje dat dichtklapt, zakt weer in de hangmat.',
];

// Hulpvraag bij elk voorbeeld (drie brillen / driehoek Berger & McLeod).
export const NATUUR_HULPVRAAG = 'Kon dit ook in een gymzaal? Dan was de natuur decor. Deed de natuur iets wat jij niet kon sturen? Dan was zij co-therapeut.';

export const willekeurigVoorbeeld = (behalve?: string): string => {
  const keuze = NATUUR_VOORBEELDEN.filter((v) => v !== behalve);
  return keuze[Math.floor(Math.random() * keuze.length)];
};
