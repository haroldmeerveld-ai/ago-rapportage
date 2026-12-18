# Ago Natura rapportagebot

Een chatbot die behandelaren helpt een korte, feitelijke dagrapportage te maken die direct in ZILLIS geplakt kan worden.

- **Vrij rapporteren**: de behandelaar vertelt zelf, de bot vraagt alleen door waar nodig.
- **Begeleid rapporteren**: de bot stelt korte vragen, één tegelijk.
- Typen of inspreken. Inspreken wordt opgenomen in de browser en op de server uitgeschreven door Gemini (`api/transcribe.ts`), ook op iPhone.
- Na de rapportage kun je correcties geven; de bot past alleen aan wat je vraagt.

De instructies voor de bot staan bovenaan in `api/chat.ts` (`SYSTEEMPROMPT`). Pas ze daar aan.

## Instellingen

| Variabele | Verplicht | Uitleg |
|---|---|---|
| `GEMINI_API_KEY` | ja | Sleutel voor de Gemini API. Blijft op de server. |
| `GEMINI_MODEL` | nee | Standaard `gemini-3-flash-preview`. |
| `GEMINI_THINKING` | nee | Hoe lang het model nadenkt: `minimal` (standaard, snelst), `low`, `medium` of `high`. |

Op Vercel zet je deze onder Project Settings → Environment Variables.

## Lokaal draaien

1. `npm install`
2. Zet `GEMINI_API_KEY` in `.env.local`
3. `npm run dev` en open http://localhost:3000

Er wordt niets opgeslagen: alles staat alleen in het geheugen van de browser tot je op "Wissen & opnieuw" klikt of de pagina sluit.
