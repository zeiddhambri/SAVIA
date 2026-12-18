import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import {
  KIDS_COLLECTIONS,
  PRIMARY_SUBJECTS,
  type KidsLesson,
} from '../data/primaryKidsCatalog.ts';
import type { CompanionGender } from '../types/savia.ts';
import { SaviIllustration } from './SaviaBrand.tsx';
import { AudioPromptPlayer, InteractiveSceneBoard } from './InteractiveExerciseVisuals.tsx';

interface KidsLessonModalProps {
  lesson: KidsLesson | null;
  companionGender: CompanionGender;
  onClose: () => void;
  onCompleteLesson: (lesson: KidsLesson) => void;
  onRecordMistake: (skillTitle: string) => void;
  onAskTutor: (lesson: KidsLesson, wrongAttemptMsg?: string) => void;
}

const SEVEN_STEPS = [
  '1. Découverte',
  '2. Explication',
  '3. Exemple illustré',
  '4. Exercice',
  '5. Correction',
  '6. Petit défi',
  '7. Récompense',
];

export const KidsLessonModal: React.FC<KidsLessonModalProps> = ({
  lesson,
  companionGender,
  onClose,
  onCompleteLesson,
  onRecordMistake,
  onAskTutor,
}) => {
  const [step, setStep] = useState<number>(1);
  const [selectedMcq, setSelectedMcq] = useState<number | null>(null);
  const [textInput, setTextInput] = useState<string>('');
  const [orderList, setOrderList] = useState<string[]>([]);
  const [matchMap, setMatchMap] = useState<Record<string, string>>({});
  const [selectedHotspot, setSelectedHotspot] = useState<string>('');
  const [showHint, setShowHint] = useState<boolean>(false);

  const [exerciseChecked, setExerciseChecked] = useState<boolean>(false);
  const [exerciseOk, setExerciseOk] = useState<boolean>(false);
  const [wrongCount, setWrongCount] = useState<number>(0);

  const [challengeSelection, setChallengeSelection] = useState<number | null>(null);
  const [challengeChecked, setChallengeChecked] = useState<boolean>(false);
  const [challengeOk, setChallengeOk] = useState<boolean>(false);
  const [rewardClaimed, setRewardClaimed] = useState<boolean>(false);

  useEffect(() => {
    if (!lesson) return;
    setStep(1);
    setSelectedMcq(null);
    setTextInput('');
    setMatchMap({});
    setSelectedHotspot('');
    setShowHint(false);
    setExerciseChecked(false);
    setExerciseOk(false);
    setWrongCount(0);
    setChallengeSelection(null);
    setChallengeChecked(false);
    setChallengeOk(false);
    setRewardClaimed(false);

    if (lesson.exercise.orderedItems && lesson.exercise.orderedItems.length > 0) {
      // Deterministic reversed/rotated starting order so student must arrange it
      const arr = [...lesson.exercise.orderedItems];
      if (arr.length >= 3) {
        setOrderList([arr[arr.length - 1], arr[0], ...arr.slice(1, arr.length - 1)]);
      } else {
        setOrderList(arr.reverse());
      }
    } else {
      setOrderList([]);
    }
  }, [lesson]);

  if (!lesson) return null;

  const subjectMeta = PRIMARY_SUBJECTS.find((s) => s.id === lesson.subjectId) || PRIMARY_SUBJECTS[0];
  const companionName = companionGender === 'girl' ? 'Savia' : 'Savi';
  const collectionCard =
    KIDS_COLLECTIONS.find((c) => c.id === lesson.collectionCardId) || KIDS_COLLECTIONS[0];

  const moveItem = (idx: number, dir: -1 | 1) => {
    setOrderList((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const canCheckExercise = () => {
    const ex = lesson.exercise;
    if (ex.type === 'mcq' || ex.type === 'audio' || ex.type === 'true_false') {
      return selectedMcq !== null;
    }
    if (ex.type === 'fill_blank' || ex.type === 'short_answer') {
      return textInput.trim().length > 0;
    }
    if (ex.type === 'drag_drop' || ex.type === 'ranking') {
      return orderList.length > 0;
    }
    if (ex.type === 'matching' && ex.matchingPairs) {
      return ex.matchingPairs.every((p) => Boolean(matchMap[p.left]));
    }
    if (ex.type === 'interactive_image') {
      return Boolean(selectedHotspot);
    }
    return false;
  };

  const handleValidateExercise = () => {
    const ex = lesson.exercise;
    let ok = false;
    if (ex.type === 'mcq' || ex.type === 'audio' || ex.type === 'true_false') {
      ok = selectedMcq === ex.correctIndex;
    } else if (ex.type === 'fill_blank' || ex.type === 'short_answer') {
      const normalized = textInput.trim().toLowerCase();
      const variants = (ex.acceptedVariants || [ex.expectedText || '']).map((v) =>
        v.trim().toLowerCase(),
      );
      ok = variants.includes(normalized);
    } else if ((ex.type === 'drag_drop' || ex.type === 'ranking') && ex.orderedItems) {
      ok =
        orderList.length === ex.orderedItems.length &&
        orderList.every((v, i) => v === ex.orderedItems![i]);
    } else if (ex.type === 'matching' && ex.matchingPairs) {
      ok = ex.matchingPairs.every((p) => matchMap[p.left] === p.right);
    } else if (ex.type === 'interactive_image') {
      ok = selectedHotspot === ex.correctHotspotId;
    }

    setExerciseChecked(true);
    setExerciseOk(ok);
    if (!ok) {
      setWrongCount((c) => c + 1);
      onRecordMistake(lesson.skillTitle);
    }
    // Automatically open step 5 (Correction expliquée)
    setStep(5);
  };

  const handleValidateChallenge = () => {
    if (challengeSelection === null) return;
    const ok = challengeSelection === lesson.validationChallenge.correctIndex;
    setChallengeChecked(true);
    setChallengeOk(ok);
    if (!ok) {
      onRecordMistake(lesson.skillTitle);
    }
  };

  const handleClaimReward = () => {
    if (!rewardClaimed) {
      setRewardClaimed(true);
      onCompleteLesson(lesson);
    }
    setStep(7);
  };

  const exerciseFormatLabel: Record<string, string> = {
    mcq: 'QCM',
    drag_drop: 'Glisser / Ordonner',
    ranking: 'Classement',
    matching: 'Associations',
    fill_blank: 'Réponse à saisir',
    audio: 'Exercice audio',
    interactive_image: 'Image interactive',
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E1B3A]/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kids-lesson-title"
    >
      <div className="w-full max-w-2xl rounded-[32px] bg-white border-2 border-[#6256D9]/20 shadow-2xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div
          className="px-6 py-4 flex items-center justify-between gap-4 border-b border-[#6256D9]/15"
          style={{ backgroundColor: `${subjectMeta.accentColor}15` }}
        >
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#6256D9]">
              {lesson.gradeCode} · {subjectMeta.label} · {lesson.periodId} · {lesson.duration}
            </p>
            <h2
              id="kids-lesson-title"
              className="font-display font-bold text-lg sm:text-xl text-[#1E1B3A] truncate"
            >
              {lesson.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la leçon"
            className="w-10 h-10 rounded-full bg-white border border-[#1E1B3A]/15 flex items-center justify-center text-[#1E1B3A] hover:border-[#6256D9] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 7-Step Compact Stepper */}
        <div className="px-6 py-3 bg-[#F5F3EC] border-b border-[#6256D9]/10 overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-max">
            {SEVEN_STEPS.map((label, idx) => {
              const sNum = idx + 1;
              const isCurrent = step === sNum;
              const isPast = step > sNum;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(sNum)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#6256D9] text-white'
                      : isPast
                        ? 'bg-[#46C7A5]/20 text-[#0E7C61]'
                        : 'bg-white text-[#1E1B3A]/65 border border-[#6256D9]/15'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Body */}
        <div className="p-6 sm:p-8 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* STEP 1: DÉCOUVERTE DE LA NOTION */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-start gap-4 p-5 rounded-3xl bg-[#EFEBFD] border border-[#6256D9]/20">
                <SaviIllustration mood="tablet" size={64} companion={companionGender} />
                <div>
                  <p className="text-xs font-bold text-[#6256D9] mb-1">
                    Étape 1/7 · Découverte de la notion
                  </p>
                  <h3 className="font-display font-bold text-xl text-[#1E1B3A] mb-2">
                    {lesson.discoveryTitle}
                  </h3>
                  <p className="text-sm sm:text-base text-[#1E1B3A]/85 leading-relaxed">
                    {lesson.discoveryText}
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/12 text-xs text-[#1E1B3A]/80">
                <strong>Compétence visée :</strong> {lesson.skillTitle}
              </div>
            </div>
          )}

          {/* STEP 2: EXPLICATION ADAPTÉE À L'ÂGE */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-xs font-bold text-[#6256D9]">
                Étape 2/7 · L’astuce de {companionName} (adaptée au {lesson.gradeCode})
              </p>
              <div className="p-5 rounded-3xl bg-[#E8F9F3] border border-[#46C7A5]/45 flex items-start gap-4">
                <SaviIllustration mood="explaining" size={64} companion={companionGender} />
                <div className="space-y-2">
                  <p className="font-display font-bold text-base text-[#1E1B3A]">
                    {companionName} t’explique simplement :
                  </p>
                  <p className="text-sm sm:text-base text-[#1E1B3A] leading-relaxed">
                    {companionGender === 'girl'
                      ? lesson.ageExplanationSavia
                      : lesson.ageExplanationSavi}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: EXEMPLE ILLUSTRÉ */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-xs font-bold text-[#6256D9]">
                Étape 3/7 · Exemple illustré pas à pas
              </p>
              <div className="p-5 rounded-3xl bg-[#FFF5DF] border border-[#FFB84D]/55 space-y-3">
                <h3 className="font-display font-bold text-lg text-[#1E1B3A]">
                  {lesson.illustratedExampleTitle}
                </h3>
                <ol className="space-y-2.5">
                  {lesson.illustratedExampleSteps.map((st, idx) => (
                    <li
                      key={st}
                      className="flex items-start gap-3 p-3 rounded-2xl bg-white border border-[#FFB84D]/35 text-sm font-semibold text-[#1E1B3A]"
                    >
                      <span className="w-6 h-6 rounded-full bg-[#FFB84D] text-[#1E1B3A] font-display font-bold text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span>{st}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {/* STEP 4: EXERCICE INTERACTIF MULTI-FORMAT */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#6256D9]">
                  Étape 4/7 · Exercice ({exerciseFormatLabel[lesson.exercise.type] || 'Interactif'})
                </span>
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="text-xs font-bold text-[#6256D9] inline-flex items-center gap-1 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {showHint ? 'Masquer l’indice' : 'Demander un indice'}
                </button>
              </div>

              {showHint && (
                <div className="p-3.5 rounded-2xl bg-[#FFF5DF] border border-[#FFB84D]/55 text-xs font-semibold text-[#1E1B3A]">
                  <strong>Indice de {companionName} :</strong> {lesson.exercise.hint}
                </div>
              )}

              {lesson.exercise.type === 'audio' && lesson.exercise.audioText && (
                <AudioPromptPlayer
                  text={lesson.exercise.audioText}
                  lang={lesson.exercise.audioLang}
                />
              )}

              <p className="font-display font-bold text-lg text-[#1E1B3A]">
                {lesson.exercise.prompt}
              </p>

              {/* Format: MCQ / Audio / True_False */}
              {(lesson.exercise.type === 'mcq' ||
                lesson.exercise.type === 'audio' ||
                lesson.exercise.type === 'true_false') &&
                lesson.exercise.options && (
                  <div className="space-y-2.5">
                    {lesson.exercise.options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedMcq(idx)}
                        className={`w-full min-h-[44px] text-left px-4 py-3 rounded-2xl border-2 text-sm font-bold transition-colors cursor-pointer ${
                          selectedMcq === idx
                            ? 'bg-[#EFEBFD] border-[#6256D9] text-[#6256D9]'
                            : 'bg-[#F5F3EC] border-[#6256D9]/15 text-[#1E1B3A] hover:border-[#6256D9]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

              {/* Format: Fill blank / Short text */}
              {(lesson.exercise.type === 'fill_blank' ||
                lesson.exercise.type === 'short_answer') && (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Écris ta réponse ici..."
                    className="w-full min-h-[44px] px-4 py-3 rounded-2xl border-2 border-[#6256D9]/25 bg-[#F5F3EC] text-base font-bold text-[#1E1B3A] focus:outline-none focus:border-[#6256D9]"
                  />
                </div>
              )}

              {/* Format: Drag & drop / Ranking */}
              {(lesson.exercise.type === 'drag_drop' || lesson.exercise.type === 'ranking') && (
                <div className="space-y-2">
                  {orderList.map((item, idx) => (
                    <div
                      key={item}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/20"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-[#6256D9] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-sm font-bold text-[#1E1B3A]">{item}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveItem(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Monter"
                          className="w-10 h-10 rounded-xl bg-white border border-[#6256D9]/20 flex items-center justify-center disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4 text-[#1E1B3A]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, 1)}
                          disabled={idx === orderList.length - 1}
                          aria-label="Descendre"
                          className="w-10 h-10 rounded-xl bg-white border border-[#6256D9]/20 flex items-center justify-center disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4 text-[#1E1B3A]" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Format: Matching */}
              {lesson.exercise.type === 'matching' && lesson.exercise.matchingPairs && (
                <div className="space-y-2.5">
                  {lesson.exercise.matchingPairs.map((pair) => (
                    <div
                      key={pair.left}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center p-3.5 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15"
                    >
                      <span className="text-sm font-bold text-[#6256D9]">{pair.left}</span>
                      <select
                        value={matchMap[pair.left] || ''}
                        onChange={(e) =>
                          setMatchMap((prev) => ({ ...prev, [pair.left]: e.target.value }))
                        }
                        className="min-h-[44px] px-3 py-2 rounded-xl border border-[#6256D9]/25 bg-white text-xs font-bold text-[#1E1B3A]"
                      >
                        <option value="">Choisir...</option>
                        {lesson.exercise.matchingPairs!.map((opt) => (
                          <option key={opt.right} value={opt.right}>
                            {opt.right}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}

              {/* Format: Interactive image */}
              {lesson.exercise.type === 'interactive_image' &&
                lesson.exercise.interactiveHotspots && (
                  <InteractiveSceneBoard
                    scene={lesson.exercise.interactiveScene}
                    hotspots={lesson.exercise.interactiveHotspots}
                    selectedHotspotId={selectedHotspot}
                    onSelectHotspot={setSelectedHotspot}
                    checked={exerciseChecked}
                    correctHotspotId={lesson.exercise.correctHotspotId}
                  />
                )}

              <button
                type="button"
                onClick={handleValidateExercise}
                disabled={!canCheckExercise()}
                className="w-full min-h-[44px] py-3 rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white text-sm font-bold disabled:opacity-45 cursor-pointer"
              >
                Vérifier avec {companionName}
              </button>
            </div>
          )}

          {/* STEP 5: CORRECTION EXPLIQUÉE */}
          {step === 5 && (
            <div className="space-y-4">
              <p className="text-xs font-bold text-[#6256D9]">
                Étape 5/7 · Correction expliquée et bienveillante
              </p>

              {!exerciseChecked ? (
                <div className="p-5 rounded-3xl bg-[#F5F3EC] border border-[#6256D9]/15 space-y-3">
                  <p className="text-sm font-semibold text-[#1E1B3A]">
                    Essaie d’abord l’exercice à l’étape 4 pour que {companionName} puisse analyser ta réponse !
                  </p>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="px-5 py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
                  >
                    Aller à l’exercice
                  </button>
                </div>
              ) : exerciseOk ? (
                <div className="p-5 rounded-3xl bg-[#E8F9F3] border border-[#46C7A5] space-y-3">
                  <div className="flex items-center gap-3">
                    <SaviIllustration mood="celebrating" size={56} companion={companionGender} />
                    <div>
                      <p className="font-display font-bold text-lg text-[#0E7C61]">
                        Bravo, c’est parfaitement compris !
                      </p>
                      <p className="text-sm text-[#1E1B3A] leading-relaxed">
                        {lesson.exercise.explanation}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-3xl bg-[#FFEBEF] border border-[#FF7185] space-y-4">
                  <div className="flex items-start gap-3">
                    <SaviIllustration mood="encouraging" size={56} companion={companionGender} />
                    <div className="space-y-1.5">
                      <p className="font-display font-bold text-base text-[#1E1B3A]">
                        Presque ! {companionName} t’explique pourquoi :
                      </p>
                      <p className="text-sm text-[#1E1B3A]/90 leading-relaxed">
                        {lesson.exercise.mistakeFeedback}
                      </p>
                      <p className="text-xs font-bold text-[#6256D9]">
                        Indice : {lesson.exercise.hint}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="px-4 py-2 rounded-full bg-white border border-[#6256D9] text-xs font-bold text-[#6256D9] cursor-pointer"
                    >
                      Réessayer l’exercice
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskTutor(
                          lesson,
                          `J’ai fait ${wrongCount} erreur(s) sur « ${lesson.title} ». Explique-moi simplement sans me donner la réponse tout de suite.`,
                        )
                      }
                      className="px-4 py-2 rounded-full bg-[#6256D9] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#FFB84D]" />
                      Demander à {companionName} IA
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 6: PETIT DÉFI DE VALIDATION */}
          {step === 6 && (
            <div className="space-y-4">
              <p className="text-xs font-bold text-[#6256D9]">
                Étape 6/7 · Petit défi final de validation
              </p>
              <p className="font-display font-bold text-lg text-[#1E1B3A]">
                {lesson.validationChallenge.prompt}
              </p>
              <div className="space-y-2.5">
                {lesson.validationChallenge.options.map((opt, idx) => {
                  const isSel = challengeSelection === idx;
                  let cls = 'bg-[#F5F3EC] border-[#6256D9]/15 text-[#1E1B3A]';
                  if (challengeChecked) {
                    if (idx === lesson.validationChallenge.correctIndex) {
                      cls = 'bg-[#E8F9F3] border-[#46C7A5] text-[#0E7C61] font-bold';
                    } else if (isSel) {
                      cls = 'bg-[#FFEBEF] border-[#FF7185] text-[#1E1B3A]';
                    }
                  } else if (isSel) {
                    cls = 'bg-[#EFEBFD] border-[#6256D9] text-[#6256D9] font-bold';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setChallengeSelection(idx);
                        setChallengeChecked(false);
                      }}
                      className={`w-full min-h-[44px] text-left px-4 py-3 rounded-2xl border-2 text-sm font-bold cursor-pointer ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {challengeChecked && (
                <div
                  className={`p-4 rounded-2xl border text-xs leading-relaxed ${
                    challengeOk
                      ? 'bg-[#E8F9F3] border-[#46C7A5] text-[#1E1B3A]'
                      : 'bg-[#FFF5DF] border-[#FFB84D] text-[#1E1B3A]'
                  }`}
                >
                  {challengeOk ? (
                    <span>
                      <strong>Super !</strong> {lesson.validationChallenge.explanation}
                    </span>
                  ) : (
                    <span>
                      <strong>Astuce :</strong> {lesson.validationChallenge.hint} Essaie une autre option !
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleValidateChallenge}
                  disabled={challengeSelection === null}
                  className="px-5 py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold disabled:opacity-45 cursor-pointer"
                >
                  Valider mon défi
                </button>
                {challengeChecked && challengeOk && (
                  <button
                    type="button"
                    onClick={handleClaimReward}
                    className="px-5 py-2.5 rounded-full bg-[#FFB84D] text-[#1E1B3A] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    Débloquer ma récompense !
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 7: RÉCOMPENSE */}
          {step === 7 && (
            <div className="p-6 rounded-3xl bg-gradient-to-br from-[#FFF5DF] to-[#EFEBFD] border-2 border-[#FFB84D]/60 text-center space-y-4">
              <div className="flex justify-center">
                <SaviIllustration mood="celebrating" size={84} companion={companionGender} />
              </div>
              <h3 className="font-display font-bold text-2xl text-[#1E1B3A]">
                Mission accomplie !
              </h3>
              <p className="text-sm text-[#1E1B3A]/80 max-w-md mx-auto">
                {companionName} valide la compétence « {lesson.skillTitle} ».
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                <div className="p-3.5 rounded-2xl bg-white border border-[#FFB84D]/40 flex items-center gap-2.5">
                  <Star className="w-5 h-5 text-[#FFB84D] fill-[#FFB84D] shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold text-[#1E1B3A]/60">Étoiles</p>
                    <p className="font-display font-bold text-base text-[#1E1B3A]">
                      +{lesson.rewardStars} ⭐
                    </p>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-[#46C7A5]/40 flex items-center gap-2.5">
                  <Award className="w-5 h-5 text-[#46C7A5] shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold text-[#1E1B3A]/60">Badge</p>
                    <p className="font-display font-bold text-sm text-[#1E1B3A]">
                      {lesson.rewardBadge}
                    </p>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-[#6256D9]/25 flex items-center gap-2.5">
                  <Sparkles className="w-5 h-5 text-[#6256D9] shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold text-[#1E1B3A]/60">Carte Collection</p>
                    <p className="font-display font-bold text-sm text-[#1E1B3A]">
                      {collectionCard.title}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!rewardClaimed) {
                    setRewardClaimed(true);
                    onCompleteLesson(lesson);
                  }
                  onClose();
                }}
                className="px-7 py-3 rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-[#46C7A5]" />
                Enregistrer et continuer mon aventure
              </button>
            </div>
          )}
        </div>

        {/* Footer 7-step navigation */}
        <div className="px-6 py-4 bg-[#F5F3EC] border-t border-[#6256D9]/10 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="px-4 py-2 min-h-[40px] rounded-full bg-white border border-[#6256D9]/20 text-xs font-bold text-[#1E1B3A] disabled:opacity-35 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Précédent
          </button>

          <span className="text-xs font-bold text-[#1E1B3A]/65">Étape {step} / 7</span>

          {step < 7 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 6 && challengeOk && !rewardClaimed) {
                  handleClaimReward();
                } else {
                  setStep((s) => Math.min(7, s + 1));
                }
              }}
              className="px-4 py-2 min-h-[40px] rounded-full bg-[#6256D9] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              Suivant
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[40px] rounded-full bg-[#46C7A5] text-[#1E1B3A] text-xs font-bold cursor-pointer"
            >
              Terminer
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
