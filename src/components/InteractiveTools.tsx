import React, { useState } from 'react';
import { Atom, BookText, Calculator, Globe2 } from 'lucide-react';

type ToolTab = 'maths' | 'francais' | 'sciences' | 'histgeo';

export const InteractiveTools: React.FC = () => {
  const [tab, setTab] = useState<ToolTab>('maths');

  // Math 1: Fractions + Droite numérique
  const [num, setNum] = useState(3);
  const [den, setDen] = useState(4);

  // Math 2: Géométrie Pythagore
  const [sideA, setSideA] = useState(6);
  const [sideB, setSideB] = useState(8);
  const sideC = Math.sqrt(sideA * sideA + sideB * sideB);

  // Math 3: Fonction & Dérivée f(x) = a*x^2 + b*x
  const [coefA, setCoefA] = useState(1);
  const [xPoint, setXPoint] = useState(1);
  const fx = coefA * xPoint * xPoint;
  const fPrime = 2 * coefA * xPoint;

  // Français: Atelier de conjugaison + constructeur argumentatif
  const [verb, setVerb] = useState<'comprendre' | 'réussir' | 'écrire'>('comprendre');
  const [tense, setTense] = useState<'present' | 'imparfait' | 'futur'>('present');
  const [connector, setConnector] = useState('Tout d’abord');
  const [argumentText, setArgumentText] = useState(
    'la lecture quotidienne enrichit le vocabulaire et structure la pensée',
  );
  const [exampleText, setExampleText] = useState(
    'un élève qui lit quinze minutes par jour améliore nettement ses rédactions',
  );

  // Sciences: Circuit Loi d'Ohm U = R * I
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(6);
  const currentI = voltage / resistance;

  // Histoire-Géographie: Frise interactive
  const [selectedPeriod, setSelectedPeriod] = useState(1);
  const timelineEvents = [
    {
      year: '814 av. J.-C.',
      title: 'Fondation de Carthage',
      region: 'Méditerranée antique',
      detail: 'Carrefour commercial et maritime majeur reliant le bassin occidental et oriental.',
    },
    {
      year: '670',
      title: 'Fondation de Kairouan',
      region: 'Ifriqiya / Monde arabo-musulman',
      detail: 'Centre intellectuel, scientifique et architectural rayonnant sur tout le Maghreb.',
    },
    {
      year: '1789',
      title: 'Déclaration des droits de l’homme et du citoyen',
      region: 'France / Europe',
      detail: 'Texte fondateur des principes démocratiques et de la citoyenneté moderne.',
    },
    {
      year: '1956–1958',
      title: 'Indépendance de la Tunisie & Ve République',
      region: 'Tunisie & France',
      detail: 'Réformes éducatives majeures et coopération culturelle et scolaire franco-tunisienne.',
    },
  ];

  const conjugations: Record<string, Record<string, string[]>> = {
    comprendre: {
      present: ['je comprends', 'tu comprends', 'il/elle comprend', 'nous comprenons', 'vous comprenez', 'ils/elles comprennent'],
      imparfait: ['je comprenais', 'tu comprenais', 'il/elle comprenait', 'nous comprenions', 'vous compreniez', 'ils/elles comprenaient'],
      futur: ['je comprendrai', 'tu comprendras', 'il/elle comprendra', 'nous comprendrons', 'vous comprendrez', 'ils/elles comprendront'],
    },
    réussir: {
      present: ['je réussis', 'tu réussis', 'il/elle réussit', 'nous réussissons', 'vous réussissez', 'ils/elles réussissent'],
      imparfait: ['je réussissais', 'tu réussissais', 'il/elle réussissait', 'nous réussissions', 'vous réussissiez', 'ils/elles réussissaient'],
      futur: ['je réussirai', 'tu réussiras', 'il/elle réussira', 'nous réussirons', 'vous réussirez', 'ils/elles réussiront'],
    },
    écrire: {
      present: ['j’écris', 'tu écris', 'il/elle écrit', 'nous écrivons', 'vous écrivez', 'ils/elles écrivent'],
      imparfait: ['j’écrivais', 'tu écrivais', 'il/elle écrivait', 'nous écrivions', 'vous écriviez', 'ils/elles écrivaient'],
      futur: ['j’écrirai', 'tu écriras', 'il/elle écrira', 'nous écrirons', 'vous écrirez', 'ils/elles écriront'],
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold text-[#00B4A6] mb-1.5">
          Laboratoire pédagogique SAVIA · Manipulation directe
        </p>
        <h1 className="font-display font-extrabold text-3xl text-[#0B2D5B]">
          Outils interactifs par discipline
        </h1>
        <p className="text-sm text-[#0B2D5B]/75 mt-1">
          Modifie les curseurs et paramètres pour observer immédiatement les résultats mathématiques,
          linguistiques, physiques et historiques.
        </p>
      </div>

      {/* DISCIPLINE TABS */}
      <div className="flex flex-wrap gap-2 mb-8">
        {(
          [
            { id: 'maths', label: 'Mathématiques', Icon: Calculator },
            { id: 'francais', label: 'Français', Icon: BookText },
            { id: 'sciences', label: 'Sciences', Icon: Atom },
            { id: 'histgeo', label: 'Histoire-Géographie', Icon: Globe2 },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              tab === id
                ? 'bg-[#0B2D5B] text-white'
                : 'bg-white border border-[#0B2D5B]/15 text-[#0B2D5B] hover:border-[#00B4A6]'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* MATHÉMATIQUES */}
      {tab === 'maths' && (
        <div className="space-y-8">
          {/* Tool 1: Fractions + Droite numérique */}
          <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display font-bold text-xl text-[#0B2D5B]">
                Simulateur de fractions & droite numérique
              </h2>
              <div>
                <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">
                  Numérateur : <span className="font-mono-num">{num}</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={12}
                  value={num}
                  onChange={(e) => setNum(Number(e.target.value))}
                  className="w-full accent-[#00B4A6]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">
                  Dénominateur : <span className="font-mono-num">{den}</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={den}
                  onChange={(e) => setDen(Number(e.target.value))}
                  className="w-full accent-[#0B2D5B]"
                />
              </div>
              <p className="text-sm font-semibold text-[#0B2D5B] font-mono-num">
                Valeur : {num}/{den} ≈ {(num / den).toFixed(2)}
              </p>
            </div>
            <div className="lg:col-span-7 space-y-5">
              {/* Fraction Bar */}
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: den }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-11 flex-1 min-w-[28px] rounded-lg border border-[#0B2D5B]/15 flex items-center justify-center text-xs font-bold ${
                      i < num ? 'bg-[#00B4A6] text-white' : 'bg-[#FFFDF7] text-[#0B2D5B]/50'
                    }`}
                  >
                    1/{den}
                  </div>
                ))}
              </div>
              {/* Number Line 0..2 */}
              <div>
                <p className="text-xs text-[#0B2D5B]/65 mb-2">Position sur la droite numérique [0 ; 2] :</p>
                <div className="relative h-10 bg-[#FFFDF7] rounded-xl border border-[#0B2D5B]/12 px-4 flex items-center">
                  <div className="w-full h-1 bg-[#0B2D5B]/20 relative">
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#FF8C42] border-2 border-white shadow"
                      style={{ left: `${Math.min(100, (num / den / 2) * 100)}%` }}
                    />
                  </div>
                </div>
                <div className="flex justify-between text-xs font-mono-num text-[#0B2D5B]/60 mt-1 px-2">
                  <span>0</span>
                  <span>1</span>
                  <span>2</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tool 2: Géométrie dynamique + Laboratoire d'algèbre/dérivation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4">
              <h2 className="font-display font-bold text-xl text-[#0B2D5B]">
                Géométrie dynamique (Triangle rectangle)
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#0B2D5B]">Côté a = {sideA} cm</label>
                  <input type="range" min={2} max={15} value={sideA} onChange={(e) => setSideA(Number(e.target.value))} className="w-full accent-[#00B4A6]" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#0B2D5B]">Côté b = {sideB} cm</label>
                  <input type="range" min={2} max={15} value={sideB} onChange={(e) => setSideB(Number(e.target.value))} className="w-full accent-[#FF8C42]" />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/10 font-mono-num text-sm space-y-1">
                <p>a² + b² = {sideA * sideA} + {sideB * sideB} = {sideA * sideA + sideB * sideB}</p>
                <p className="text-[#00B4A6] font-bold">Hypoténuse c = {sideC.toFixed(2)} cm</p>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4">
              <h2 className="font-display font-bold text-xl text-[#0B2D5B]">
                Traceur de tangente & dérivation (Lycée)
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#0B2D5B]">Paramètre a = {coefA}</label>
                  <input type="range" min={-3} max={3} step={1} value={coefA} onChange={(e) => setCoefA(Number(e.target.value))} className="w-full accent-[#0B2D5B]" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#0B2D5B]">Abscisse x₀ = {xPoint}</label>
                  <input type="range" min={-3} max={3} step={0.5} value={xPoint} onChange={(e) => setXPoint(Number(e.target.value))} className="w-full accent-[#00B4A6]" />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/10 font-mono-num text-sm space-y-1">
                <p>Fonction : f(x) = {coefA}x²</p>
                <p>Image : f({xPoint}) = {fx.toFixed(2)}</p>
                <p className="text-[#00B4A6] font-bold">Nombre dérivé (pente tangente) : f’({xPoint}) = {fPrime.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FRANÇAIS */}
      {tab === 'francais' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4">
            <h2 className="font-display font-bold text-xl text-[#0B2D5B]">
              Conjugaison interactive
            </h2>
            <div className="flex flex-wrap gap-2">
              {(['comprendre', 'réussir', 'écrire'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setVerb(v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    verb === v ? 'bg-[#00B4A6] text-white' : 'bg-[#FFFDF7] border border-[#0B2D5B]/15 text-[#0B2D5B]'
                  }`}
                >
                  {v}
                </button>
              ))}
              {(['present', 'imparfait', 'futur'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTense(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    tense === t ? 'bg-[#0B2D5B] text-white' : 'bg-[#FFFDF7] border border-[#0B2D5B]/15 text-[#0B2D5B]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <ul className="grid grid-cols-2 gap-2 pt-2">
              {conjugations[verb][tense].map((form) => (
                <li key={form} className="p-2.5 rounded-lg bg-[#FFFDF7] border border-[#0B2D5B]/10 text-sm font-medium text-[#0B2D5B]">
                  {form}
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4">
            <h2 className="font-display font-bold text-xl text-[#0B2D5B]">
              Atelier de rédaction argumentée
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">Connecteur logique</label>
                <select
                  value={connector}
                  onChange={(e) => setConnector(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
                >
                  <option>Tout d’abord</option>
                  <option>En effet</option>
                  <option>Cependant</option>
                  <option>Par conséquent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">Idée / Argument</label>
                <input
                  value={argumentText}
                  onChange={(e) => setArgumentText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">Exemple concret</label>
                <input
                  value={exampleText}
                  onChange={(e) => setExampleText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
                />
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#D6F5E3]/35 border border-[#00B4A6]/25 text-sm text-[#0B2D5B] leading-relaxed">
              <strong>Paragraphe assemblé :</strong> {connector}, {argumentText}. Par exemple,{' '}
              {exampleText}.
            </div>
          </div>
        </div>
      )}

      {/* SCIENCES */}
      {tab === 'sciences' && (
        <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-[#0B2D5B]">
              Laboratoire virtuel : Loi d’Ohm (U = R × I)
            </h2>
            <p className="text-sm text-[#0B2D5B]/75">
              Fais varier la tension du générateur (U) et la résistance (R) pour observer l’intensité
              du courant électrique (I).
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">
                Tension U = <span className="font-mono-num">{voltage} V</span>
              </label>
              <input type="range" min={1} max={24} value={voltage} onChange={(e) => setVoltage(Number(e.target.value))} className="w-full accent-[#00B4A6]" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">
                Résistance R = <span className="font-mono-num">{resistance} Ω</span>
              </label>
              <input type="range" min={1} max={20} value={resistance} onChange={(e) => setResistance(Number(e.target.value))} className="w-full accent-[#FF8C42]" />
            </div>
            <div className="p-4 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/12 font-mono-num text-base font-bold text-[#0B2D5B]">
              Intensité I = U / R = {currentI.toFixed(2)} A
            </div>
          </div>
          <div className="lg:col-span-6 flex justify-center">
            <svg viewBox="0 0 300 200" className="w-full max-w-md bg-[#FFFDF7] rounded-xl border border-[#0B2D5B]/10 p-4">
              <rect x="40" y="35" width="220" height="130" rx="8" fill="none" stroke="#0B2D5B" strokeWidth="3" />
              <circle cx="40" cy="100" r="22" fill="#00B4A6" />
              <text x="33" y="105" fill="#FFF" fontSize="14" fontWeight="bold">G</text>
              <rect x="115" y="20" width="70" height="30" rx="4" fill="#FF8C42" />
              <text x="128" y="40" fill="#FFF" fontSize="12" fontWeight="bold">{resistance} Ω</text>
              <circle cx="260" cy="100" r="18" fill={currentI > 1.5 ? '#F4C430' : '#8EC5F7'} stroke="#0B2D5B" strokeWidth="2" />
              <text x="105" y="185" fill="#0B2D5B" fontSize="12" fontWeight="bold">
                I = {currentI.toFixed(2)} A ({currentI > 1.5 ? 'Lampe brillante' : 'Lampe douce'})
              </text>
            </svg>
          </div>
        </div>
      )}

      {/* HISTOIRE-GÉOGRAPHIE */}
      {tab === 'histgeo' && (
        <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-6">
          <h2 className="font-display font-bold text-xl text-[#0B2D5B]">
            Frise chronologique interactive : Méditerranée, Tunisie et France
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {timelineEvents.map((ev, idx) => (
              <button
                key={ev.year}
                onClick={() => setSelectedPeriod(idx)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  selectedPeriod === idx
                    ? 'bg-[#0B2D5B] text-white border-[#0B2D5B]'
                    : 'bg-[#FFFDF7] text-[#0B2D5B] border-[#0B2D5B]/15 hover:border-[#00B4A6]'
                }`}
              >
                <div className="font-mono-num text-xs font-bold text-[#F4C430] mb-1">{ev.year}</div>
                <div className="font-display font-bold text-sm">{ev.title}</div>
              </button>
            ))}
          </div>
          <div className="p-6 rounded-xl bg-[#D6F5E3]/30 border border-[#00B4A6]/25">
            <p className="text-xs font-semibold text-[#00B4A6] mb-1">
              {timelineEvents[selectedPeriod].region} · {timelineEvents[selectedPeriod].year}
            </p>
            <h3 className="font-display font-bold text-lg text-[#0B2D5B] mb-2">
              {timelineEvents[selectedPeriod].title}
            </h3>
            <p className="text-sm text-[#0B2D5B]/85">{timelineEvents[selectedPeriod].detail}</p>
          </div>
        </div>
      )}
    </div>
  );
};
