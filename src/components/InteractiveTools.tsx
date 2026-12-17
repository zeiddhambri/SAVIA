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

  // Math 3: Fonction & Dérivée f(x) = a*x^2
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
        <p className="text-xs font-bold text-[#6256D9] mb-1.5">
          Laboratoire pédagogique SAVIA · Manipulation directe
        </p>
        <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">
          Outils interactifs par discipline
        </h1>
        <p className="text-sm text-[#1E1B3A]/75 mt-1">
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
                ? 'bg-[#6256D9] text-white shadow-sm'
                : 'bg-white border border-[#6256D9]/15 text-[#1E1B3A] hover:border-[#6256D9]'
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
          <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display font-bold text-xl text-[#1E1B3A]">
                Simulateur de fractions & droite numérique
              </h2>
              <div>
                <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">
                  Numérateur : <span className="font-mono-num">{num}</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={12}
                  value={num}
                  onChange={(e) => setNum(Number(e.target.value))}
                  className="w-full accent-[#6256D9]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">
                  Dénominateur : <span className="font-mono-num">{den}</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={den}
                  onChange={(e) => setDen(Number(e.target.value))}
                  className="w-full accent-[#46C7A5]"
                />
              </div>
              <p className="text-sm font-semibold text-[#1E1B3A] font-mono-num">
                Valeur : {num}/{den} ≈ {(num / den).toFixed(2)}
              </p>
            </div>
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: den }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-11 flex-1 min-w-[28px] rounded-xl border border-[#6256D9]/20 flex items-center justify-center text-xs font-bold ${
                      i < num ? 'bg-[#6256D9] text-white' : 'bg-[#F5F3EC] text-[#1E1B3A]/50'
                    }`}
                  >
                    1/{den}
                  </div>
                ))}
              </div>
              <div>
                <p className="text-xs text-[#1E1B3A]/65 mb-2">Position sur la droite numérique [0 ; 2] :</p>
                <div className="relative h-10 bg-[#F5F3EC] rounded-xl border border-[#6256D9]/15 px-4 flex items-center">
                  <div className="w-full h-1 bg-[#1E1B3A]/20 relative">
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#FFB84D] border-2 border-white shadow"
                      style={{ left: `${Math.min(100, (num / den / 2) * 100)}%` }}
                    />
                  </div>
                </div>
                <div className="flex justify-between text-xs font-mono-num text-[#1E1B3A]/60 mt-1 px-2">
                  <span>0</span>
                  <span>1</span>
                  <span>2</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4">
              <h2 className="font-display font-bold text-xl text-[#1E1B3A]">
                Géométrie dynamique (Triangle rectangle)
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#1E1B3A]">Côté a = {sideA} cm</label>
                  <input type="range" min={2} max={15} value={sideA} onChange={(e) => setSideA(Number(e.target.value))} className="w-full accent-[#6256D9]" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1E1B3A]">Côté b = {sideB} cm</label>
                  <input type="range" min={2} max={15} value={sideB} onChange={(e) => setSideB(Number(e.target.value))} className="w-full accent-[#FFB84D]" />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15 font-mono-num text-sm space-y-1">
                <p>a² + b² = {sideA * sideA} + {sideB * sideB} = {sideA * sideA + sideB * sideB}</p>
                <p className="text-[#6256D9] font-bold">Hypoténuse c = {sideC.toFixed(2)} cm</p>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4">
              <h2 className="font-display font-bold text-xl text-[#1E1B3A]">
                Traceur de tangente & dérivation (Lycée)
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#1E1B3A]">Paramètre a = {coefA}</label>
                  <input type="range" min={-3} max={3} step={1} value={coefA} onChange={(e) => setCoefA(Number(e.target.value))} className="w-full accent-[#1E1B3A]" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1E1B3A]">Abscisse x₀ = {xPoint}</label>
                  <input type="range" min={-3} max={3} step={0.5} value={xPoint} onChange={(e) => setXPoint(Number(e.target.value))} className="w-full accent-[#46C7A5]" />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15 font-mono-num text-sm space-y-1">
                <p>Fonction : f(x) = {coefA}x²</p>
                <p>Image : f({xPoint}) = {fx.toFixed(2)}</p>
                <p className="text-[#46C7A5] font-bold">Nombre dérivé (pente tangente) : f’({xPoint}) = {fPrime.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FRANÇAIS */}
      {tab === 'francais' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4">
            <h2 className="font-display font-bold text-xl text-[#1E1B3A]">
              Conjugaison interactive
            </h2>
            <div className="flex flex-wrap gap-2">
              {(['comprendre', 'réussir', 'écrire'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setVerb(v)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    verb === v ? 'bg-[#6256D9] text-white' : 'bg-[#F5F3EC] border border-[#6256D9]/15 text-[#1E1B3A]'
                  }`}
                >
                  {v}
                </button>
              ))}
              {(['present', 'imparfait', 'futur'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTense(t)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    tense === t ? 'bg-[#1E1B3A] text-white' : 'bg-[#F5F3EC] border border-[#6256D9]/15 text-[#1E1B3A]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <ul className="grid grid-cols-2 gap-2 pt-2">
              {conjugations[verb][tense].map((form) => (
                <li key={form} className="p-2.5 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/10 text-sm font-medium text-[#1E1B3A]">
                  {form}
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4">
            <h2 className="font-display font-bold text-xl text-[#1E1B3A]">
              Atelier de rédaction argumentée
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">Connecteur logique</label>
                <select
                  value={connector}
                  onChange={(e) => setConnector(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
                >
                  <option>Tout d’abord</option>
                  <option>En effet</option>
                  <option>Cependant</option>
                  <option>Par conséquent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">Idée / Argument</label>
                <input
                  value={argumentText}
                  onChange={(e) => setArgumentText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">Exemple concret</label>
                <input
                  value={exampleText}
                  onChange={(e) => setExampleText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
                />
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#46C7A5]/15 border border-[#46C7A5]/30 text-sm text-[#1E1B3A] leading-relaxed">
              <strong>Paragraphe assemblé :</strong> {connector}, {argumentText}. Par exemple,{' '}
              {exampleText}.
            </div>
          </div>
        </div>
      )}

      {/* SCIENCES */}
      {tab === 'sciences' && (
        <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-[#1E1B3A]">
              Laboratoire virtuel : Loi d’Ohm (U = R × I)
            </h2>
            <p className="text-sm text-[#1E1B3A]/75">
              Fais varier la tension du générateur (U) et la résistance (R) pour observer l’intensité
              du courant électrique (I).
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">
                Tension U = <span className="font-mono-num">{voltage} V</span>
              </label>
              <input type="range" min={1} max={24} value={voltage} onChange={(e) => setVoltage(Number(e.target.value))} className="w-full accent-[#6256D9]" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">
                Résistance R = <span className="font-mono-num">{resistance} Ω</span>
              </label>
              <input type="range" min={1} max={20} value={resistance} onChange={(e) => setResistance(Number(e.target.value))} className="w-full accent-[#FFB84D]" />
            </div>
            <div className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15 font-mono-num text-base font-bold text-[#1E1B3A]">
              Intensité I = U / R = {currentI.toFixed(2)} A
            </div>
          </div>
          <div className="lg:col-span-6 flex justify-center">
            <svg viewBox="0 0 300 200" className="w-full max-w-md bg-[#F5F3EC] rounded-xl border border-[#6256D9]/15 p-4">
              <rect x="40" y="35" width="220" height="130" rx="8" fill="none" stroke="#1E1B3A" strokeWidth="3" />
              <circle cx="40" cy="100" r="22" fill="#6256D9" />
              <text x="33" y="105" fill="#FFF" fontSize="14" fontWeight="bold">G</text>
              <rect x="115" y="20" width="70" height="30" rx="6" fill="#FFB84D" />
              <text x="128" y="40" fill="#1E1B3A" fontSize="12" fontWeight="bold">{resistance} Ω</text>
              <circle cx="260" cy="100" r="18" fill={currentI > 1.5 ? '#FFB84D' : '#46C7A5'} stroke="#1E1B3A" strokeWidth="2" />
              <text x="95" y="185" fill="#1E1B3A" fontSize="12" fontWeight="bold">
                I = {currentI.toFixed(2)} A ({currentI > 1.5 ? 'Lampe brillante' : 'Lampe douce'})
              </text>
            </svg>
          </div>
        </div>
      )}

      {/* HISTOIRE-GÉOGRAPHIE */}
      {tab === 'histgeo' && (
        <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-6">
          <h2 className="font-display font-bold text-xl text-[#1E1B3A]">
            Frise chronologique interactive : Méditerranée, Tunisie et France
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {timelineEvents.map((ev, idx) => (
              <button
                key={ev.year}
                onClick={() => setSelectedPeriod(idx)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  selectedPeriod === idx
                    ? 'bg-[#6256D9] text-white border-[#6256D9]'
                    : 'bg-[#F5F3EC] text-[#1E1B3A] border-[#6256D9]/15 hover:border-[#6256D9]'
                }`}
              >
                <div className={`font-mono-num text-xs font-bold mb-1 ${selectedPeriod === idx ? 'text-[#FFB84D]' : 'text-[#6256D9]'}`}>
                  {ev.year}
                </div>
                <div className="font-display font-bold text-sm">{ev.title}</div>
              </button>
            ))}
          </div>
          <div className="p-6 rounded-xl bg-[#46C7A5]/12 border border-[#46C7A5]/30">
            <p className="text-xs font-bold text-[#6256D9] mb-1">
              {timelineEvents[selectedPeriod].region} · {timelineEvents[selectedPeriod].year}
            </p>
            <h3 className="font-display font-bold text-lg text-[#1E1B3A] mb-2">
              {timelineEvents[selectedPeriod].title}
            </h3>
            <p className="text-sm text-[#1E1B3A]/85">{timelineEvents[selectedPeriod].detail}</p>
          </div>
        </div>
      )}
    </div>
  );
};
