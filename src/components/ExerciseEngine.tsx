import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { CompanionGender, EngineExercise } from '../types/savia.ts';

interface ExerciseEngineProps {
  exercises: EngineExercise[];
  companionGender?: CompanionGender;
  onAttempt?: (exercise: EngineExercise, isCorrect: boolean, mistakeNote?: string) => void;
  onCompleteSet?: (results: Array<{ exercise: EngineExercise; isCorrect: boolean }>) => void;
  onAskTutor?: (exercise: EngineExercise) => void;
  modeLabel?: string;
}

const DIFFICULTY_META: Record<
  EngineExercise['difficulty'],
  { label: string; bg: string; text: string }
> = {
  decouverte: { label: 'Découverte', bg: 'bg-[#E8F9F3]', text: 'text-[#0E7C61]' },
  entrainement: { label: 'Entraînement', bg: 'bg-[#EFEBFD]', text: 'text-[#6256D9]' },
  approfondissement: { label: 'Approfondissement', bg: 'bg-[#FFF5DF]', text: 'text-[#B56900]' },
  evaluation: { label: 'Évaluation', bg: 'bg-[#FFEBEF]', text: 'text-[#C83750]' },
};

const TYPE_LABEL: Record<EngineExercise['exerciseType'], string> = {
  mcq: 'QCM',
  drag_drop: 'Glisser-déposer',
  matching: 'Associations',
  dictation: 'Dictée',
  short_answer: 'Réponse courte',
  calculation: 'Calcul',
  ranking: 'Classement',
  reading_comp: 'Compréhension écrite',
  audio: 'Exercice audio',
  interactive_image: 'Image interactive',
};

function normalizeAnswer(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/g, '');
}

function speakText(text: string, lang = 'fr-FR', rate = 0.9) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = rate;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export const ExerciseEngine: React.FC<ExerciseEngineProps> = ({
  exercises,
  companionGender = 'girl',
  onAttempt,
  onCompleteSet,
  onAskTutor,
  modeLabel,
}) => {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Array<{ exercise: EngineExercise; isCorrect: boolean }>>([]);
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [audioFallbackShown, setAudioFallbackShown] = useState(false);

  // Per-format interactive states
  const [selectedMcq, setSelectedMcq] = useState('');
  const [textInput, setTextInput] = useState('');
  const [rankingOrder, setRankingOrder] = useState<string[]>([]);
  const [pairSelections, setPairSelections] = useState<Record<string, string>>({});
  const [activeLeftItem, setActiveLeftItem] = useState<string | null>(null);
  const [dragAssignments, setDragAssignments] = useState<Record<string, string>>({});
  const [draggingItem, setDraggingItem] = useState<string | null>(null);

  const current = exercises[index];
  const companionName = companionGender === 'girl' ? 'Savia' : 'Savi';

  const shuffledRightChoices = useMemo(() => {
    if (!current || current.matchingPairsJson.length === 0) return [];
    const rights = current.matchingPairsJson.map((p) => p.right);
    return [...rights].sort((a, b) => a.localeCompare(b, 'fr'));
  }, [current]);

  useEffect(() => {
    setChecked(false);
    setIsCorrect(false);
    setShowHint(false);
    setAudioFallbackShown(false);
    setSelectedMcq('');
    setTextInput('');
    setPairSelections({});
    setActiveLeftItem(null);
    setDragAssignments({});
    setDraggingItem(null);
    if (current?.exerciseType === 'ranking' && current.orderedItemsJson.length > 0) {
      // Deterministic reversed/shuffled starting order so the child actively orders them
      const items = [...current.orderedItemsJson];
      if (items.length >= 2) {
        const rotated = [...items.slice(1), items[0]].reverse();
        setRankingOrder(rotated);
      } else {
        setRankingOrder(items);
      }
    } else {
      setRankingOrder([]);
    }
  }, [index, current]);

  if (!current) {
    return (
      <div className="p-5 rounded-3xl bg-[#F5F3EC] border border-[#6256D9]/15 text-sm text-[#1E1B3A]/75">
        Aucun exercice configuré pour cette section pour le moment.
      </div>
    );
  }

  const diffMeta = DIFFICULTY_META[current.difficulty] || DIFFICULTY_META.entrainement;

  const canSubmit = (): boolean => {
    switch (current.exerciseType) {
      case 'mcq':
      case 'reading_comp':
      case 'audio':
      case 'interactive_image':
        return selectedMcq.length > 0;
      case 'dictation':
      case 'short_answer':
      case 'calculation':
        return textInput.trim().length > 0;
      case 'ranking':
        return rankingOrder.length > 0;
      case 'matching':
        return Object.keys(pairSelections).length >= current.matchingPairsJson.length;
      case 'drag_drop':
        return Object.keys(dragAssignments).length >= current.matchingPairsJson.length;
      default:
        return selectedMcq.length > 0 || textInput.trim().length > 0;
    }
  };

  const evaluateCurrent = (): boolean => {
    const expectedNorm = normalizeAnswer(current.expectedAnswer);
    const variants = (current.acceptedVariantsJson || []).map(normalizeAnswer);

    switch (current.exerciseType) {
      case 'mcq':
      case 'reading_comp':
      case 'audio':
      case 'interactive_image':
        return normalizeAnswer(selectedMcq) === expectedNorm;

      case 'dictation':
      case 'short_answer':
      case 'calculation': {
        const given = normalizeAnswer(textInput);
        return given === expectedNorm || variants.includes(given);
      }

      case 'ranking': {
        const givenOrder = rankingOrder.join('|');
        return normalizeAnswer(givenOrder) === expectedNorm;
      }

      case 'matching':
        return current.matchingPairsJson.every(
          (pair) => normalizeAnswer(pairSelections[pair.left] || '') === normalizeAnswer(pair.right),
        );

      case 'drag_drop':
        return current.matchingPairsJson.every(
          (pair) => normalizeAnswer(dragAssignments[pair.left] || '') === normalizeAnswer(pair.right),
        );

      default:
        return false;
    }
  };

  const handleValidate = () => {
    if (!canSubmit() || checked) return;
    const ok = evaluateCurrent();
    setChecked(true);
    setIsCorrect(ok);
    const nextResults = [...results, { exercise: current, isCorrect: ok }];
    setResults(nextResults);
    onAttempt?.(
      current,
      ok,
      ok ? undefined : `${current.competencyTitle} — ${current.prompt.slice(0, 80)}`,
    );
  };

  const handleNext = () => {
    if (index + 1 < exercises.length) {
      setIndex((i) => i + 1);
    } else {
      onCompleteSet?.(results);
    }
  };

  const moveRankItem = (idx: number, dir: -1 | 1) => {
    if (checked) return;
    const target = idx + dir;
    if (target < 0 || target >= rankingOrder.length) return;
    const copy = [...rankingOrder];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    setRankingOrder(copy);
  };

  const handlePlayAudio = (slow = false) => {
    const txt = current.audioText || current.prompt;
    const ok = speakText(txt, current.audioLang || 'fr-FR', slow ? 0.65 : 0.92);
    if (!ok) setAudioFallbackShown(true);
  };

  const dragCategories =
    current.optionsJson.length > 0
      ? current.optionsJson
      : Array.from(new Set(current.matchingPairsJson.map((p) => p.right)));

  const unassignedDragItems = current.matchingPairsJson.filter(
    (p) => !dragAssignments[p.left],
  );

  return (
    <div className="rounded-3xl bg-white border-2 border-[#6256D9]/15 shadow-sm p-5 sm:p-6 space-y-5">
      {/* Header metadata bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {modeLabel && (
            <span className="text-xs font-bold text-[#6256D9]">{modeLabel}</span>
          )}
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${diffMeta.bg} ${diffMeta.text}`}>
            {diffMeta.label}
          </span>
          <span className="px-3 py-1 rounded-full bg-[#F5F3EC] text-[#1E1B3A]/80 text-xs font-bold">
            {TYPE_LABEL[current.exerciseType] || current.exerciseType}
          </span>
        </div>

        <span className="font-mono-num text-xs font-bold text-[#1E1B3A]/70">
          Exercice {index + 1} / {exercises.length}
        </span>
      </div>

      {/* Competency tag */}
      <p className="text-xs font-semibold text-[#1E1B3A]/70">
        Compétence : <span className="text-[#1E1B3A] font-bold">{current.competencyTitle}</span>{' '}
        <span className="font-mono-num text-[#6256D9]">({current.competencyCode})</span>
      </p>

      {/* Reading Passage for reading_comp */}
      {current.exerciseType === 'reading_comp' && current.readingPassage && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF8] border border-[#FFB84D]/45 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B56900]">
              <BookOpen className="w-4 h-4" /> Petit texte à lire
            </span>
            <button
              type="button"
              onClick={() => speakText(current.readingPassage || '', 'fr-FR', 0.88)}
              className="px-3 py-1 rounded-full bg-[#FFF5DF] hover:bg-[#ffe8b5] text-[#B56900] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" /> Écouter
            </button>
          </div>
          <p className="text-base leading-relaxed font-semibold text-[#1E1B3A]">
            {current.readingPassage}
          </p>
        </div>
      )}

      {/* Audio player for dictation & audio exercises */}
      {(current.exerciseType === 'dictation' || current.exerciseType === 'audio') && (
        <div className="p-4 rounded-2xl bg-[#EFEBFD] border border-[#6256D9]/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handlePlayAudio(false)}
              className="px-4 py-2 rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-[#FFB84D]" />
              <span>Écouter {current.exerciseType === 'dictation' ? 'la dictée' : 'le mot'}</span>
            </button>
            <button
              type="button"
              onClick={() => handlePlayAudio(true)}
              className="px-3.5 py-2 rounded-full bg-white border border-[#6256D9]/25 text-[#6256D9] text-xs font-bold cursor-pointer"
            >
              Voix lente
            </button>
          </div>
          <button
            type="button"
            onClick={() => setAudioFallbackShown((v) => !v)}
            className="text-xs font-bold text-[#6256D9] hover:underline cursor-pointer"
          >
            {audioFallbackShown ? 'Masquer l’aide visuelle' : 'Problème de son ? Voir l’indice'}
          </button>
          {audioFallbackShown && (
            <p className="w-full text-xs text-[#1E1B3A] bg-white px-3 py-2 rounded-xl border border-[#6256D9]/15">
              Texte audio : <strong>{current.audioText}</strong>
            </p>
          )}
        </div>
      )}

      {/* Main Prompt */}
      <h3 className="font-display font-bold text-lg sm:text-xl text-[#1E1B3A] leading-snug">
        {current.prompt}
      </h3>

      {/* Interactive Input Body */}
      {(current.exerciseType === 'mcq' ||
        current.exerciseType === 'reading_comp' ||
        current.exerciseType === 'audio' ||
        current.exerciseType === 'interactive_image') && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {current.optionsJson.map((opt) => {
            const isSelected = selectedMcq === opt;
            const isRightOption = normalizeAnswer(opt) === normalizeAnswer(current.expectedAnswer);
            let cls =
              'bg-[#F5F3EC] border-[#6256D9]/15 text-[#1E1B3A] hover:border-[#6256D9]';
            if (checked) {
              if (isRightOption) {
                cls = 'bg-[#E8F9F3] border-[#46C7A5] text-[#0E7C61]';
              } else if (isSelected && !isRightOption) {
                cls = 'bg-[#FFEBEF] border-[#FF7185] text-[#1E1B3A]';
              }
            } else if (isSelected) {
              cls = 'bg-[#EFEBFD] border-[#6256D9] text-[#6256D9] ring-2 ring-[#6256D9]/20';
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={checked}
                onClick={() => setSelectedMcq(opt)}
                className={`min-h-[48px] px-4 py-3 rounded-2xl border-2 text-left text-sm font-bold transition-all cursor-pointer ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {(current.exerciseType === 'dictation' ||
        current.exerciseType === 'short_answer' ||
        current.exerciseType === 'calculation') && (
        <div className="space-y-3">
          <input
            type="text"
            disabled={checked}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={
              current.exerciseType === 'calculation'
                ? 'Écris le nombre ici…'
                : current.exerciseType === 'dictation'
                  ? 'Écris exactement ce que tu as entendu…'
                  : 'Écris ta réponse ici…'
            }
            className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#6256D9]/25 bg-[#F5F3EC] focus:bg-white focus:border-[#6256D9] outline-none text-base font-bold text-[#1E1B3A]"
          />

          {current.exerciseType === 'calculation' && !checked && (
            <div className="flex flex-wrap gap-2">
              {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => setTextInput((prev) => `${prev}${digit}`)}
                  className="w-10 h-10 rounded-xl bg-[#EFEBFD] hover:bg-[#6256D9] hover:text-white text-[#6256D9] font-display font-bold text-base cursor-pointer transition-colors"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setTextInput((prev) => prev.slice(0, -1))}
                className="px-3 h-10 rounded-xl bg-[#FFEBEF] text-[#C83750] text-xs font-bold cursor-pointer"
              >
                Effacer
              </button>
            </div>
          )}
        </div>
      )}

      {current.exerciseType === 'ranking' && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#1E1B3A]/70">
            Utilise les flèches pour ranger les éléments du haut vers le bas :
          </p>
          {rankingOrder.map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/20"
            >
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-[#6256D9] text-white text-xs font-bold flex items-center justify-center font-mono-num">
                  {idx + 1}
                </span>
                <span className="font-bold text-sm text-[#1E1B3A]">{item}</span>
              </div>
              {!checked && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveRankItem(idx, -1)}
                    aria-label="Monter"
                    className="p-2 rounded-xl bg-white border border-[#6256D9]/20 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4 text-[#6256D9]" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === rankingOrder.length - 1}
                    onClick={() => moveRankItem(idx, 1)}
                    aria-label="Descendre"
                    className="p-2 rounded-xl bg-white border border-[#6256D9]/20 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4 text-[#6256D9]" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {current.exerciseType === 'matching' && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#1E1B3A]/70">
            Clique sur un élément à gauche puis choisis son correspondant à droite :
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              {current.matchingPairsJson.map((pair) => {
                const chosen = pairSelections[pair.left];
                const active = activeLeftItem === pair.left;
                return (
                  <button
                    key={pair.left}
                    type="button"
                    disabled={checked}
                    onClick={() => setActiveLeftItem(pair.left)}
                    className={`w-full px-4 py-3 rounded-2xl border-2 text-left text-sm font-bold flex items-center justify-between gap-2 cursor-pointer ${
                      active
                        ? 'bg-[#EFEBFD] border-[#6256D9] text-[#6256D9]'
                        : chosen
                          ? 'bg-[#E8F9F3] border-[#46C7A5] text-[#1E1B3A]'
                          : 'bg-[#F5F3EC] border-[#6256D9]/15 text-[#1E1B3A]'
                    }`}
                  >
                    <span>{pair.left}</span>
                    {chosen && (
                      <span className="text-xs font-semibold text-[#0E7C61]">→ {chosen}</span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="space-y-2">
              {shuffledRightChoices.map((rightOpt) => (
                <button
                  key={rightOpt}
                  type="button"
                  disabled={checked || !activeLeftItem}
                  onClick={() => {
                    if (!activeLeftItem) return;
                    setPairSelections((prev) => ({ ...prev, [activeLeftItem]: rightOpt }));
                    setActiveLeftItem(null);
                  }}
                  className="w-full px-4 py-3 rounded-2xl border-2 border-[#6256D9]/20 bg-white hover:bg-[#EFEBFD] disabled:opacity-60 text-left text-sm font-bold text-[#1E1B3A] cursor-pointer"
                >
                  {rightOpt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {current.exerciseType === 'drag_drop' && (
        <div className="space-y-4">
          <p className="text-xs font-semibold text-[#1E1B3A]/70">
            Glisse chaque étiquette dans la bonne boîte (ou clique sur l’étiquette puis sur sa boîte) :
          </p>

          {/* Draggable / Selectable pool */}
          <div className="flex flex-wrap gap-2 min-h-[46px] p-3 rounded-2xl bg-[#F5F3EC] border border-dashed border-[#6256D9]/30">
            {unassignedDragItems.length === 0 ? (
              <span className="text-xs font-semibold text-[#0E7C61]">
                Toutes les étiquettes ont été placées !
              </span>
            ) : (
              unassignedDragItems.map((item) => {
                const selected = draggingItem === item.left;
                return (
                  <button
                    key={item.left}
                    type="button"
                    draggable={!checked}
                    onDragStart={() => setDraggingItem(item.left)}
                    onClick={() => setDraggingItem(selected ? null : item.left)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold border-2 cursor-grab transition-all ${
                      selected
                        ? 'bg-[#6256D9] text-white border-[#6256D9]'
                        : 'bg-white text-[#1E1B3A] border-[#6256D9]/25 hover:border-[#6256D9]'
                    }`}
                  >
                    {item.left}
                  </button>
                );
              })
            )}
          </div>

          {/* Drop target categories */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {dragCategories.map((cat) => {
              const placed = Object.entries(dragAssignments)
                .filter(([, assignedCat]) => assignedCat === cat)
                .map(([itemLeft]) => itemLeft);
              return (
                <div
                  key={cat}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (!checked && draggingItem) {
                      setDragAssignments((prev) => ({ ...prev, [draggingItem]: cat }));
                      setDraggingItem(null);
                    }
                  }}
                  onClick={() => {
                    if (!checked && draggingItem) {
                      setDragAssignments((prev) => ({ ...prev, [draggingItem]: cat }));
                      setDraggingItem(null);
                    }
                  }}
                  className={`p-4 rounded-2xl border-2 min-h-[96px] space-y-2 transition-colors ${
                    draggingItem
                      ? 'border-[#6256D9] bg-[#EFEBFD]/60 cursor-pointer'
                      : 'border-[#6256D9]/20 bg-white'
                  }`}
                >
                  <p className="font-display font-bold text-xs text-[#6256D9]">{cat}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {placed.map((p) => (
                      <button
                        key={p}
                        type="button"
                        disabled={checked}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (checked) return;
                          setDragAssignments((prev) => {
                            const copy = { ...prev };
                            delete copy[p];
                            return copy;
                          });
                        }}
                        className="px-2.5 py-1 rounded-full bg-[#E8F9F3] text-[#0E7C61] text-xs font-bold cursor-pointer"
                      >
                        {p} ×
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Hint & Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1E1B3A]/10">
        <div className="flex items-center gap-2">
          {current.hintText && (
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="px-3.5 py-2 rounded-full bg-[#FFF5DF] hover:bg-[#ffe9b8] text-[#B56900] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Indice de {companionName}</span>
            </button>
          )}
          {onAskTutor && (
            <button
              type="button"
              onClick={() => onAskTutor(current)}
              className="px-3.5 py-2 rounded-full bg-[#EFEBFD] text-[#6256D9] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FFB84D]" />
              <span>Aide IA</span>
            </button>
          )}
        </div>

        {!checked ? (
          <button
            type="button"
            disabled={!canSubmit()}
            onClick={handleValidate}
            className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#6256D9] hover:bg-[#5145c7] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
          >
            Valider ma réponse
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#46C7A5] hover:bg-[#38b191] text-[#1E1B3A] text-xs font-bold cursor-pointer"
          >
            {index + 1 < exercises.length ? 'Exercice suivant →' : 'Terminer cette série →'}
          </button>
        )}
      </div>

      {showHint && current.hintText && (
        <div className="p-3.5 rounded-2xl bg-[#FFF5DF] border border-[#FFB84D]/50 text-xs font-semibold text-[#1E1B3A]">
          💡 <strong>{companionName} :</strong> {current.hintText}
        </div>
      )}

      {/* Caring Pedagogical Feedback */}
      {checked && (
        <div
          className={`p-4 rounded-2xl border-2 space-y-1.5 ${
            isCorrect
              ? 'bg-[#E8F9F3] border-[#46C7A5]'
              : 'bg-[#FFF5DF] border-[#FFB84D]'
          }`}
        >
          <div className="flex items-center gap-2 font-display font-bold text-sm text-[#1E1B3A]">
            <CheckCircle2
              className={`w-4 h-4 ${isCorrect ? 'text-[#0E7C61]' : 'text-[#D97706]'}`}
            />
            <span>
              {isCorrect
                ? `Bravo ! ${companionName} te félicite !`
                : `Presque ! Regardons ensemble avec ${companionName} :`}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#1E1B3A]/85 leading-relaxed">
            {!isCorrect && current.mistakeFeedback
              ? `${current.mistakeFeedback} `
              : ''}
            {current.explanationText}
          </p>
          {!isCorrect && (
            <p className="text-xs font-bold text-[#6256D9]">
              Réponse attendue : {current.expectedAnswer.replace(/\|/g, ' · ')}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
