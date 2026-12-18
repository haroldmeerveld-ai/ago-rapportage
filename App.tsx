import React, { useEffect, useRef, useState, KeyboardEvent } from 'react';
import { Layout } from './components/Layout';
import type { Bericht, ChatAntwoord, Modus } from './api/chat';
import { willekeurigVoorbeeld } from './natuurVoorbeelden';

const OPENING: Record<Modus, string> = {
  vrij: 'Vertel of typ hoe de dag verliep. Begin met de initiaal van het kind.',
  begeleid: 'Wat is de initiaal van het kind?',
};

// Inspreken: de browser neemt geluid op, de server schrijft het uit met Gemini.
// Dat werkt op iPhone net zo goed als op de computer (Safari's eigen spraakherkenning is onbetrouwbaar).
const KAN_OPNEMEN =
  typeof window !== 'undefined' &&
  typeof (window as any).MediaRecorder !== 'undefined' &&
  !!navigator.mediaDevices?.getUserMedia;

const kiesGeluidsformaat = (): string => {
  const MR = (window as any).MediaRecorder;
  for (const t of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']) {
    if (MR.isTypeSupported?.(t)) return t;
  }
  return '';
};

const MAX_OPNAME_SEC = 300;

// Haalt uit half binnengekomen JSON alvast soort en tekst, zodat die zichtbaar zijn.
const deelAntwoord = (ruw: string): ChatAntwoord | null => {
  const t = ruw.match(/"tekst"\s*:\s*"((?:[^"\\]|\\.)*)/);
  if (!t) return null;
  let tekst = t[1].replace(/\\$/, '');
  try { tekst = JSON.parse(`"${tekst}"`); } catch { tekst = tekst.replace(/\\n/g, '\n').replace(/\\"/g, '"'); }
  const soort = /"soort"\s*:\s*"rapportage"/.test(ruw) ? 'rapportage' : 'vraag';
  return { soort, tekst: tekst.replace(/\*\*/g, '') };
};

const leesAntwoord = (ruw: string): ChatAntwoord => {
  const json = JSON.parse(ruw);
  const tekst = String(json.tekst || '').replace(/\*\*/g, '').trim();
  if (!tekst) throw new Error('Leeg antwoord');
  return { soort: json.soort === 'rapportage' ? 'rapportage' : 'vraag', tekst };
};

const NatuurTip: React.FC<{ tekst: string }> = ({ tekst }) => (
  <div className="p-4 rounded-2xl bg-ago-green-light/60 border border-ago-green/15 text-sm text-stone-700">
    <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-ago-green mb-1">Natuur als co-therapeut, bijvoorbeeld</span>
    {tekst}
  </div>
);

const Rapport: React.FC<{ tekst: string }> = ({ tekst }) => (
  <div className="space-y-1 text-stone-700 leading-relaxed">
    {tekst.split('\n').map((regel, i) => {
      const r = regel.trim();
      if (!r) return <div key={i} className="h-3" />;
      if (/^(ALGEMEEN|DOELEN|NATUUR|INCIDENTEN)$/.test(r))
        return <p key={i} className="font-bold uppercase tracking-widest text-xs text-ago-green border-b border-ago-green/10 pb-1 mt-2 mb-2">{r}</p>;
      if (/^DOEL \d+:/.test(r)) return <p key={i} className="font-semibold text-stone-800 mt-1">{r}</p>;
      return <p key={i} className={r.startsWith('- ') ? 'pl-3' : ''}>{r}</p>;
    })}
  </div>
);

const App: React.FC = () => {
  const [modus, setModus] = useState<Modus | null>(null);
  const [berichten, setBerichten] = useState<Bericht[]>([]);
  const [invoer, setInvoer] = useState('');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [gekopieerd, setGekopieerd] = useState(false);
  const [neemtOp, setNeemtOp] = useState(false);
  const [spraakMelding, setSpraakMelding] = useState<string | null>(null);
  const [uitschrijven, setUitschrijven] = useState(false);
  const [seconden, setSeconden] = useState(0);
  const [lopend, setLopend] = useState<ChatAntwoord | null>(null);
  const [wachtLang, setWachtLang] = useState(false);
  // Elke keer dat de app opent (en bij iedere nieuwe rapportage) een ander natuurvoorbeeld.
  const [natuurTip, setNatuurTip] = useState(() => willekeurigVoorbeeld());

  useEffect(() => {
    if (!bezig) { setWachtLang(false); return; }
    const t = setTimeout(() => setWachtLang(true), 2500);
    return () => clearTimeout(t);
  }, [bezig]);

  const recorderRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const opnameIdRef = useRef(0);
  const klokRef = useRef<number | undefined>(undefined);
  const invoegPlekRef = useRef(0);
  const eindeRef = useRef<HTMLDivElement>(null);
  const invoerRef = useRef<HTMLTextAreaElement>(null);

  const laatsteRapport = [...berichten].reverse().find((b) => b.rol === 'assistent' && b.soort === 'rapportage');

  useEffect(() => {
    eindeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [berichten, bezig, lopend]);

  useEffect(() => () => breekOpnameAf(), []);

  const start = (m: Modus) => {
    setModus(m);
    setBerichten([{ rol: 'assistent', soort: 'vraag', tekst: OPENING[m] }]);
    setTimeout(() => invoerRef.current?.focus(), 50);
  };

  // Typen kan altijd. Ingesproken tekst komt na het stoppen achter wat er al in het veld staat.
  const tekstRef = useRef('');
  const zetTekst = (t: string) => { tekstRef.current = t; setInvoer(t); };
  const typ = (t: string) => zetTekst(t);

  const sluitMicrofoon = () => {
    window.clearInterval(klokRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    recorderRef.current = null;
    setNeemtOp(false);
  };

  // Bij versturen of opnieuw beginnen: opname weggooien, niets meer uitschrijven.
  const breekOpnameAf = () => {
    opnameIdRef.current++;
    const r = recorderRef.current;
    if (r && r.state !== 'inactive') { try { r.stop(); } catch { /* al gestopt */ } }
    sluitMicrofoon();
    setUitschrijven(false);
  };

  const schrijfUit = async (blob: Blob, id: number) => {
    if (blob.size < 1500) {
      setSpraakMelding('Ik hoorde niets. Typ je antwoord, of tik nog een keer op Inspreken.');
      return;
    }
    setUitschrijven(true);
    const stop = new AbortController();
    const wekker = window.setTimeout(() => stop.abort(), 45000);
    try {
      const res = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': (blob.type || 'audio/webm').split(';')[0] },
        body: blob,
        signal: stop.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (id !== opnameIdRef.current) return;
      if (res.status === 429) {
        setSpraakMelding('Uitschrijven is even overbelast. Wacht een minuut, of typ je antwoord.');
        return;
      }
      if (!res.ok) throw new Error(data?.error || 'mislukt');
      const tekst = String(data.tekst || '').trim();
      if (!tekst) {
        setSpraakMelding('Ik hoorde niets. Typ je antwoord, of tik nog een keer op Inspreken.');
        return;
      }
      // Zet de gesproken tekst op de plek waar je begon met inspreken; wat je intussen typte komt erna.
      const nu = tekstRef.current;
      const plek = Math.min(invoegPlekRef.current, nu.length);
      zetTekst([nu.slice(0, plek).trim(), tekst, nu.slice(plek).trim()].filter(Boolean).join(' '));
      setSpraakMelding(null);
    } catch {
      if (id !== opnameIdRef.current) return;
      setSpraakMelding('Uitschrijven lukte niet, misschien door een zwakke verbinding. Typ je antwoord, of probeer nog een keer in te spreken.');
    } finally {
      window.clearTimeout(wekker);
      if (id === opnameIdRef.current) {
        setUitschrijven(false);
        setTimeout(() => invoerRef.current?.focus(), 50);
      }
    }
  };

  const startOpname = async () => {
    if (!KAN_OPNEMEN || neemtOp) return;
    breekOpnameAf();
    setSpraakMelding(null);
    const id = opnameIdRef.current;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setSpraakMelding('De microfoon mag niet gebruikt worden. Sta de microfoon toe, of typ je antwoord.');
      invoerRef.current?.focus();
      return;
    }
    if (id !== opnameIdRef.current) { stream.getTracks().forEach((t) => t.stop()); return; }
    const formaat = kiesGeluidsformaat();
    let r: any;
    try {
      r = new (window as any).MediaRecorder(stream, formaat ? { mimeType: formaat } : undefined);
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      setSpraakMelding('Inspreken lukte niet. Typ je antwoord.');
      return;
    }
    const delen: Blob[] = [];
    r.ondataavailable = (e: any) => { if (e.data?.size) delen.push(e.data); };
    r.onstop = () => {
      if (id !== opnameIdRef.current) return;
      sluitMicrofoon();
      schrijfUit(new Blob(delen, { type: r.mimeType || formaat || 'audio/mp4' }), id);
    };
    invoegPlekRef.current = tekstRef.current.length;
    streamRef.current = stream;
    recorderRef.current = r;
    r.start(1000);
    setSeconden(0);
    setNeemtOp(true);
    const begin = Date.now();
    klokRef.current = window.setInterval(() => {
      const sec = Math.floor((Date.now() - begin) / 1000);
      setSeconden(sec);
      if (sec >= MAX_OPNAME_SEC) stopOpname();
    }, 500);
  };

  const stopOpname = () => {
    const r = recorderRef.current;
    if (r && r.state !== 'inactive') { try { r.stop(); } catch { sluitMicrofoon(); } }
    else sluitMicrofoon();
  };

  // Tik je in het veld tijdens een opname, dan stopt de opname en kun je meteen typen.
  const naarTypen = () => { if (neemtOp) stopOpname(); };

  // Eén poging: haalt het antwoord op en toont de tekst terwijl die binnenkomt.
  const haalAntwoord = async (nieuweBerichten: Bericht[], afronden: boolean): Promise<ChatAntwoord> => {
    // Komt er 25 seconden niets binnen, dan breken we af: nooit eindeloos wachten.
    const stop = new AbortController();
    let wekker = window.setTimeout(() => stop.abort(), 25000);
    const wacht = () => { window.clearTimeout(wekker); wekker = window.setTimeout(() => stop.abort(), 25000); };
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modus, berichten: nieuweBerichten, afronden }),
        signal: stop.signal,
      });
      if (res.status === 429) throw new Error('overbelast');
      if (!res.ok || !res.body) throw new Error('mislukt');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let ruw = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        wacht();
        ruw += decoder.decode(value, { stream: true });
        const deel = deelAntwoord(ruw);
        if (deel) setLopend(deel);
      }
      return leesAntwoord(ruw);
    } catch (e: any) {
      if (stop.signal.aborted) throw new Error('timeout');
      throw e;
    } finally {
      window.clearTimeout(wekker);
    }
  };

  const vraagAssistent = async (nieuweBerichten: Bericht[], afronden = false, teruggezet = '') => {
    if (!modus) return;
    setBezig(true);
    setFout(null);
    try {
      let antwoord: ChatAntwoord;
      try {
        antwoord = await haalAntwoord(nieuweBerichten, afronden);
      } catch (e: any) {
        // Bij overbelasting niet meteen opnieuw: dat maakt het alleen erger.
        if (e?.message === 'overbelast' || e?.message === 'timeout') throw e;
        // Anders één keer stil opnieuw proberen (bijv. netwerkhapering).
        setLopend(null);
        antwoord = await haalAntwoord(nieuweBerichten, afronden);
      }
      setBerichten([...nieuweBerichten, { rol: 'assistent', soort: antwoord.soort, tekst: antwoord.tekst }]);
      if (antwoord.soort === 'vraag' && /co-therapeut/i.test(antwoord.tekst)) setNatuurTip((oud) => willekeurigVoorbeeld(oud));
      setGekopieerd(false);
    } catch (e: any) {
      // Haal het verstuurde bericht terug uit de chat en zet het weer in het invoerveld,
      // zodat opnieuw versturen geen dubbel bericht geeft.
      if (teruggezet) {
        setBerichten(nieuweBerichten.slice(0, -1));
        zetTekst(teruggezet);
      }
      const waarom =
        e?.message === 'overbelast'
          ? 'De assistent is even overbelast. Wacht een minuut en druk dan nog een keer op Verstuur.'
          : e?.message === 'timeout'
            ? 'Het duurde te lang, misschien door een zwakke verbinding. Druk nog een keer op Verstuur.'
            : 'Het lukte even niet, misschien door een zwakke verbinding. Druk nog een keer op Verstuur.';
      setFout(teruggezet ? `${waarom} Je tekst staat weer in het invoerveld.` : waarom);
    } finally {
      setBezig(false);
      setLopend(null);
      setTimeout(() => invoerRef.current?.focus(), 50);
    }
  };

  const verstuur = () => {
    const tekst = invoer.trim();
    if (!tekst || bezig) return;
    breekOpnameAf();
    setSpraakMelding(null);
    const nieuw: Bericht[] = [...berichten, { rol: 'behandelaar', tekst }];
    setBerichten(nieuw);
    zetTekst('');
    vraagAssistent(nieuw, false, tekst);
  };

  const rondAf = () => {
    if (bezig) return;
    breekOpnameAf();
    setSpraakMelding(null);
    const tekst = invoer.trim();
    const nieuw: Bericht[] = tekst ? [...berichten, { rol: 'behandelaar', tekst }] : berichten;
    setBerichten(nieuw);
    zetTekst('');
    vraagAssistent(nieuw, true, tekst);
  };

  const opnieuw = () => {
    setNatuurTip((oud) => willekeurigVoorbeeld(oud));
    breekOpnameAf();
    setSpraakMelding(null);
    setModus(null);
    setBerichten([]);
    zetTekst('');
    setFout(null);
    setGekopieerd(false);
  };

  const kopieer = async () => {
    if (!laatsteRapport) return;
    await navigator.clipboard.writeText(laatsteRapport.tekst);
    setGekopieerd(true);
  };

  const opToets = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      verstuur();
    }
  };

  if (!modus) {
    return (
      <Layout>
        <h2 className="text-2xl font-light text-stone-800 mb-2">Nieuwe dagrapportage</h2>
        <p className="text-stone-400 text-sm font-light mb-8">Kies hoe je wilt rapporteren. Je kunt spreken of typen.</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <button onClick={() => start('vrij')} className="text-left p-6 rounded-3xl border border-stone-100 bg-stone-50/50 hover:border-ago-green/40 hover:bg-ago-green-light/40 transition-all">
            <span className="block text-lg font-medium text-stone-800 mb-1">Vrij rapporteren</span>
            <span className="block text-sm text-stone-500 font-light">Je vertelt zelf hoe de dag verliep. De assistent vraagt alleen door waar nodig.</span>
          </button>
          <button onClick={() => start('begeleid')} className="text-left p-6 rounded-3xl border border-stone-100 bg-stone-50/50 hover:border-ago-green/40 hover:bg-ago-green-light/40 transition-all">
            <span className="block text-lg font-medium text-stone-800 mb-1">Begeleid rapporteren</span>
            <span className="block text-sm text-stone-500 font-light">De assistent stelt korte vragen, één tegelijk.</span>
          </button>
        </div>
        <div className="mt-8"><NatuurTip tekst={natuurTip} /></div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex justify-between items-center mb-6">
        <span className="text-[10px] font-bold text-ago-green uppercase tracking-[0.2em]">
          {modus === 'vrij' ? 'Vrij rapporteren' : 'Begeleid rapporteren'}
        </span>
        <button onClick={opnieuw} className="text-stone-400 hover:text-red-400 transition-colors text-[10px] uppercase tracking-widest font-bold">
          Wissen & opnieuw
        </button>
      </div>

      <div className="space-y-4 mb-6">
        {berichten.map((b, i) =>
          b.rol === 'behandelaar' ? (
            <div key={i} className="flex justify-end">
              <div className="max-w-[85%] bg-ago-green text-white rounded-3xl rounded-br-md px-5 py-3 whitespace-pre-wrap font-light">{b.tekst}</div>
            </div>
          ) : b.soort === 'rapportage' ? (
            <div key={i} className={`bg-[#fcfcfc] p-6 sm:p-8 rounded-[28px] border shadow-inner relative ${b === laatsteRapport ? 'border-ago-green/30' : 'border-stone-100 opacity-60'}`}>
              <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 mb-3">
                {b === laatsteRapport ? 'Concept rapportage' : 'Eerdere versie'}
              </span>
              <Rapport tekst={b.tekst} />
            </div>
          ) : (
            <div key={i} className="space-y-2">
              <div className="flex justify-start">
                <div className="max-w-[85%] bg-stone-100 text-stone-800 rounded-3xl rounded-bl-md px-5 py-3 whitespace-pre-wrap">{b.tekst}</div>
              </div>
              {i === berichten.length - 1 && /co-therapeut/i.test(b.tekst) && (
                <div className="max-w-[85%]"><NatuurTip tekst={natuurTip} /></div>
              )}
            </div>
          )
        )}
        {bezig && lopend && (lopend.soort === 'rapportage' ? (
          <div className="bg-[#fcfcfc] p-6 sm:p-8 rounded-[28px] border border-ago-green/30 shadow-inner">
            <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 mb-3 animate-pulse">Rapportage wordt geschreven, moment geduld...</span>
            <Rapport tekst={lopend.tekst} />
          </div>
        ) : (
          <div className="flex justify-start">
            <div className="max-w-[85%] bg-stone-100 text-stone-800 rounded-3xl rounded-bl-md px-5 py-3 whitespace-pre-wrap">{lopend.tekst}</div>
          </div>
        ))}
        {bezig && !lopend && (
          <div className="flex justify-start">
            <div className="bg-stone-100 text-stone-500 rounded-3xl rounded-bl-md px-5 py-3 text-sm flex items-center gap-3">
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-ago-green animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-ago-green animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-ago-green animate-bounce" style={{ animationDelay: '300ms' }} />
              </span>
              {wachtLang ? 'Moment geduld, ik ben bezig. Als ik de rapportage schrijf, kan dit even duren.' : 'Moment geduld...'}
            </div>
          </div>
        )}
        <div ref={eindeRef} />
      </div>

      {laatsteRapport && (
        <div className="mb-6 space-y-2">
          <button onClick={kopieer} disabled={bezig} className={`w-full py-4 rounded-2xl font-bold uppercase text-[11px] tracking-[0.2em] transition-all ${gekopieerd ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-ago-green text-white hover:bg-ago-green-dark shadow-xl shadow-ago-green/20'}`}>
            {gekopieerd ? 'Gekopieerd, plak het in ZILLIS' : 'Kopieer rapportage voor ZILLIS'}
          </button>
          <button onClick={opnieuw} disabled={bezig} className="w-full py-4 rounded-2xl font-bold uppercase text-[11px] tracking-[0.2em] border border-stone-200 bg-white text-stone-600 hover:border-ago-green hover:text-ago-green transition-all disabled:opacity-40">
            Nieuwe rapportage
          </button>
          <p className="text-[11px] text-stone-400 italic text-center">Klopt er iets niet of mis je iets? Typ of spreek je correctie hieronder in.</p>
        </div>
      )}

      {fout && <div className="mb-4 p-4 bg-red-50 text-red-500 text-xs rounded-2xl border border-red-100">{fout}</div>}

      <div className="relative">
        <textarea
          ref={invoerRef}
          value={invoer}
          onChange={(e) => typ(e.target.value)}
          onFocus={naarTypen}
          onPointerDown={naarTypen}
          onKeyDown={opToets}
          rows={4}
          placeholder={neemtOp ? 'Ik luister... tik hier om te typen.' : uitschrijven ? 'Tekst wordt uitgeschreven...' : laatsteRapport ? 'Correctie of aanvulling...' : 'Typ of spreek je antwoord in...'}
          className="w-full bg-stone-50/50 border border-stone-100 rounded-[24px] p-5 pr-5 pb-16 text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-ago-green/30 transition-all text-base font-light resize-none"
        />
        <div className="absolute left-4 right-4 bottom-4 flex items-center gap-2">
          {KAN_OPNEMEN && (
            <button
              type="button"
              onClick={neemtOp ? stopOpname : startOpname}
              disabled={uitschrijven}
              className={`flex items-center gap-2 px-3 py-2 rounded-full border text-[10px] font-bold uppercase tracking-wider transition-all disabled:opacity-50 ${neemtOp ? 'bg-stone-800 border-stone-800 text-white animate-pulse' : 'bg-white border-stone-200 text-stone-500 hover:border-ago-green hover:text-ago-green'}`}
            >
              <span className={`w-2 h-2 rounded-full ${neemtOp ? 'bg-white' : 'bg-red-400'}`} />
              {neemtOp ? `Stop opname ${Math.floor(seconden / 60)}:${String(seconden % 60).padStart(2, '0')}` : uitschrijven ? 'Uitschrijven...' : 'Inspreken'}
            </button>
          )}
          <div className="flex-1" />
          <button onClick={verstuur} disabled={bezig || neemtOp || uitschrijven || !invoer.trim()} className="px-5 py-2 rounded-full bg-ago-green text-white text-[10px] font-bold uppercase tracking-wider hover:bg-ago-green-dark disabled:bg-stone-200 disabled:text-stone-400">
            Verstuur
          </button>
        </div>
      </div>
      {spraakMelding && <div className="mt-2 px-4 text-xs text-stone-500" role="status">{spraakMelding}</div>}
      {!laatsteRapport && berichten.some((b) => b.rol === 'behandelaar') && (
        <div className="text-center mt-3">
          <button onClick={rondAf} disabled={bezig} className="text-[11px] text-stone-400 hover:text-ago-green underline underline-offset-2 disabled:opacity-40">
            Sla vragen over, maak rapportage
          </button>
        </div>
      )}
    </Layout>
  );
};

export default App;
