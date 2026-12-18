// Korte voorbeelden van de natuur als co-therapeut, als hulp voor collega's.
// Alle voorbeelden komen uit documenten van Ago Natura:
//   [T] Therapie in een outdoorsetting
//   [V] Visie Ago Natura
//   [D] Dichter bij: 9 gebieden (wandelen in de natuur)
//   [N] Drie niveaus (Berger & McLeod), alleen als korte voorbeeldjes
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
  // [N] korte voorbeeldjes
  'Samen een stuk door het bos lopen. Het ritme van lopen geeft rust.',
  'Een steile helling op. Boven praat het kind ineens.',
  'Doorgaan als het regent.',
  'Zitten tot het schemert.',
  'Stil wachten op een vogel of ander dier.',
  'Elke week naar dezelfde boom: wat is er veranderd?',
  'Onderarmen in koud beekwater.',
  'Een blad op de beek zien wegdrijven.',
  'Even liggen in de hangmat.',
  // Vooraf meedenken: wat kan het bos doen?
  'In plaats van basketbal: wat kan het bos hier doen?',
  'In plaats van een spelletje binnen: rennen tussen de bomen of over een boomstam.',
  'In plaats van praten aan tafel: samen lopen op een bospad.',
];


export const willekeurigVoorbeeld = (behalve?: string): string => {
  const keuze = NATUUR_VOORBEELDEN.filter((v) => v !== behalve);
  return keuze[Math.floor(Math.random() * keuze.length)];
};
