import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  CATALOG_SYLLABUS_STUBS,
  COMPLETE_CHAPTERS,
  GRADES,
  SUBJECTS,
  type CycleId,
} from '../data/curriculumCatalog.ts';
import { getAefeLevelTree } from '../data/aefeCurriculumTree.ts';
import { getTierByGrade, getTierCopy } from '../data/saviaTiers.ts';

import { isPrimaryGrade, type PrimaryGradeCode } from '../data/primaryKidsCatalog.ts';
import type { CompanionGender } from '../types/savia.ts';
import { ProgrammeCP } from './ProgrammeCP.tsx';
import { SaviaMascot } from './SaviaBrand.tsx';

interface CurriculumBrowserProps {
  selectedGrade: string;
  onSelectGrade: (gradeCode: string) => void;
  onOpenChapter: (slug: string) => void;
  onOpenGeneratorWithContext: (gradeCode: string, subjectCode: string) => void;
  onOpenTutorWithContext: (gradeCode: string, cycle: CycleId, subjectName: string, title: string) => void;
  onOpenExams?: () => void;
  onOpenCampus?: (gradeCode: string) => void;
  onRecordMistake?: (topic: string) => void;
  companionGender?: CompanionGender;
  onChangeCompanionGender?: (gender: CompanionGender) => void;
}

export const CurriculumBrowser: React.FC<CurriculumBrowserProps> = ({
  selectedGrade,
  onSelectGrade,
  onOpenChapter,
  onOpenGeneratorWithContext,
  onOpenTutorWithContext,
  onOpenExams,
  onOpenCampus,
  onRecordMistake,
  companionGender = 'girl',
  onChangeCompanionGender,
}) => {
  const gradeInfo = useMemo(
    () => GRADES.find((g) => g.code === selectedGrade) || GRADES[7],
    [selectedGrade],
  );

  const availableSubjects = useMemo(
    () => SUBJECTS.filter((s) => s.cycles.includes(gradeInfo.cycle)),
    [gradeInfo.cycle],
  );

  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([
    'spe-maths',
    'spe-pc',
    'spe-hggsp',
  ]);

  const toggleSpecialty = (code: string) => {
    setSelectedSpecialties((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : prev.length < 3 ? [...prev, code] : prev,
    );
  };

  const activeTier = getTierByGrade(gradeInfo.code);
  const tierCopy = getTierCopy(activeTier, companionGender);
  const aefeLevel = getAefeLevelTree(gradeInfo.code);

  const completeForGrade = COMPLETE_CHAPTERS.filter(
    (c) =>
      c.gradeCode === gradeInfo.code &&
      (selectedSubject === 'all' || c.subjectCode === selectedSubject),
  );

  const stubsForGrade = CATALOG_SYLLABUS_STUBS.filter(
    (s) =>
      s.gradeCode === gradeInfo.code &&
      (selectedSubject === 'all' || s.subjectCode === selectedSubject),
  );

  const filteredAefeSubjects = useMemo(() => {
    if (!aefeLevel) return [];
    return aefeLevel.subjects.filter((sub) => {
      if (selectedSubject !== 'all') {
        return sub.subjectCode === selectedSubject;
      }
      if (
        sub.track === 'specialite' &&
        (gradeInfo.code === 'Première' || gradeInfo.code === 'Terminale')
      ) {
        return selectedSpecialties.includes(sub.subjectCode);
      }
      return true;
    });
  }, [aefeLevel, selectedSubject, selectedSpecialties, gradeInfo.code]);

  const cycleLabel =
    gradeInfo.cycle === 'primaire'
      ? 'SAVIA Kids · École Primaire'
      : gradeInfo.cycle === 'college'
        ? 'SAVIA Collège'
        : 'SAVIA Lycée';

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-bold text-[#6256D9] mb-1.5">
            {cycleLabel} · Référentiel aligné programme français AEFE (Tunisie)
          </p>
          <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">
            Parcours {gradeInfo.code} — {gradeInfo.label}
          </h1>
          <p className="text-sm text-[#1E1B3A]/75 mt-1.5 max-w-2xl">{gradeInfo.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start">
          {onChangeCompanionGender && (
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white border border-[#6256D9]/20">
              <button
                type="button"
                onClick={() => onChangeCompanionGender('boy')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  companionGender === 'boy'
                    ? 'bg-[#6256D9] text-white'
                    : 'text-[#1E1B3A]/75 hover:text-[#1E1B3A]'
                }`}
              >
                <img
                  src="/assets/savi/savi_avatar_hd.png"
                  alt="Savi"
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 rounded-full object-cover"
                />
                <span>Savi</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeCompanionGender('girl')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  companionGender === 'girl'
                    ? 'bg-[#FF7185] text-white'
                    : 'text-[#1E1B3A]/75 hover:text-[#1E1B3A]'
                }`}
              >
                <img
                  src="/assets/savi/savia_girl_avatar_hd.png"
                  alt="Savia"
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 rounded-full object-cover"
                />
                <span>Savia</span>
              </button>
            </div>
          )}

          <button
            onClick={() =>
              onOpenTutorWithContext(
                gradeInfo.code,
                gradeInfo.cycle,
                'Programme général',
                `Révisions ${gradeInfo.code}`,
              )
            }
            className="px-4 py-2.5 rounded-xl bg-[#6256D9] text-white text-sm font-semibold hover:bg-[#5145c7] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
          >
            <Sparkles className="w-4 h-4 text-[#FFB84D]" />
            Demander à {tierCopy.companionName} IA ({gradeInfo.code})
          </button>
        </div>
      </div>

      {/* 12-GRADE SELECTOR BAR */}
      <div className="mb-6 p-3 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          {GRADES.map((g) => (
            <button
              key={g.code}
              onClick={() => {
                onSelectGrade(g.code);
                setSelectedSubject('all');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                g.code === gradeInfo.code
                  ? 'bg-[#6256D9] text-white shadow-sm'
                  : 'text-[#1E1B3A]/75 hover:bg-[#6256D9]/8 hover:text-[#6256D9]'
              }`}
            >
              {g.code}
            </button>
          ))}
        </div>
      </div>

      {!isPrimaryGrade(gradeInfo.code) && onOpenCampus && (
        <div className="mb-6 p-4 rounded-2xl bg-[#0F172A] text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-indigo-300">
              SAVIA Campus · Espace dédié {gradeInfo.cycle === 'lycee' ? 'Lycée' : 'Collège'} ({gradeInfo.code})
            </p>
            <p className="text-sm font-bold">
              Ouvrez l’interface Campus pour accéder aux 8 outils par matière, annales Brevet/Bac et orientation
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenCampus(gradeInfo.code)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span>Ouvrir SAVIA Campus ({gradeInfo.code})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TIER COMPANION & GAMIFICATION BANNER */}
      <div className="mb-8 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7">
          <SaviaMascot
            cycle={gradeInfo.cycle}
            gradeCode={gradeInfo.code}
            companion={companionGender}
            message={
              aefeLevel
                ? companionGender === 'girl'
                  ? aefeLevel.mascot_context.savia
                  : aefeLevel.mascot_context.savi
                : tierCopy.shortBanner
            }
          />
        </div>
        <div className="lg:col-span-5 p-4 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6256D9]">
              <Award className="w-4 h-4 text-[#FFB84D]" />
              Mécaniques · Palier {activeTier.name}
            </span>
            {activeTier.examLabel && onOpenExams && (
              <button
                onClick={onOpenExams}
                className="px-3 py-1 rounded-full bg-[#EFEBFD] hover:bg-[#6256D9] hover:text-white text-[#6256D9] text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Prépa {activeTier.examLabel}</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {activeTier.mechanics.map((m) => (
              <div
                key={m.title}
                className="px-2.5 py-2 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/10"
              >
                <p className="text-[11px] font-bold text-[#1E1B3A] leading-tight">{m.title}</p>
                <p className="text-[10px] text-[#1E1B3A]/65 leading-snug mt-0.5">{m.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SAVIA KIDS V2 INTERACTIVE HUB POUR TOUT LE PRIMAIRE (CP à CM2) */}
      {isPrimaryGrade(gradeInfo.code) && (
        <div className="mb-10">
          <ProgrammeCP
            embedded
            gradeCode={gradeInfo.code as PrimaryGradeCode}
            companionGender={companionGender}
            onChangeCompanionGender={onChangeCompanionGender}
            onRecordMistake={onRecordMistake}
            onOpenTutorWithContext={(gCode, subjName, title) =>
              onOpenTutorWithContext(gCode, 'primaire', subjName, title)
            }
          />
        </div>
      )}

      {/* LYCÉE SPECIALTIES CONFIGURATOR */}
      {gradeInfo.cycle === 'lycee' && (gradeInfo.code === 'Première' || gradeInfo.code === 'Terminale') && (
        <div className="mb-8 p-5 rounded-2xl bg-[#46C7A5]/12 border border-[#46C7A5]/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="font-display font-bold text-base text-[#1E1B3A]">
                Mes enseignements de spécialité ({gradeInfo.code})
              </h2>
              <p className="text-xs text-[#1E1B3A]/75">
                Configure jusqu’à 3 spécialités pour personnaliser tes chapitres et révisions du Bac.
              </p>
            </div>
            <span className="text-xs font-bold text-[#6256D9] font-mono-num">
              {selectedSpecialties.length} / 3 sélectionnées
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.filter((s) => s.isSpecialty).map((sp) => {
              const active = selectedSpecialties.includes(sp.code);
              return (
                <button
                  key={sp.code}
                  onClick={() => toggleSpecialty(sp.code)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#6256D9] text-white border-[#6256D9]'
                      : 'bg-white text-[#1E1B3A]/80 border-[#6256D9]/20 hover:border-[#6256D9]'
                  }`}
                >
                  {sp.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBJECT FILTER */}
      <div className="flex flex-wrap items-center gap-2 mb-8">
        <button
          onClick={() => setSelectedSubject('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            selectedSubject === 'all'
              ? 'bg-[#1E1B3A] text-white'
              : 'bg-white border border-[#6256D9]/15 text-[#1E1B3A]/80 hover:border-[#6256D9]'
          }`}
        >
          Toutes les matières
        </button>
        {availableSubjects.map((sub) => (
          <button
            key={sub.code}
            onClick={() => setSelectedSubject(sub.code)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              selectedSubject === sub.code
                ? 'bg-[#1E1B3A] text-white'
                : 'bg-white border border-[#6256D9]/15 text-[#1E1B3A]/80 hover:border-[#6256D9]'
            }`}
          >
            {sub.name}
          </button>
        ))}
      </div>

      {/* SECTION A: COMPLETE 17-STEP CHAPTERS */}
      <div className="mb-12">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-xl text-[#1E1B3A]">
            Chapitres complets disponibles (17 étapes pédagogiques)
          </h2>
          <span className="text-xs text-[#46C7A5] font-bold">Contenu intégral structuré</span>
        </div>

        {completeForGrade.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-[#1E1B3A] mb-1">
                Les chapitres pilotes 17 étapes sont accessibles en CP, CM2, 4e et Terminale.
              </p>
              <p className="text-sm text-[#1E1B3A]/75">
                Explore ci-dessous le programme officiel complet AEFE de {gradeInfo.code} ou génère
                une fiche IA sur mesure sur n’importe quel chapitre.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                onClick={() => onOpenChapter('4e-maths-pythagore')}
                className="px-4 py-2 rounded-xl bg-[#6256D9] text-white text-xs font-semibold hover:bg-[#5145c7] cursor-pointer"
              >
                Ouvrir Pythagore (4e)
              </button>
              <button
                onClick={() =>
                  onOpenGeneratorWithContext(
                    gradeInfo.code,
                    selectedSubject === 'all' ? 'maths' : selectedSubject,
                  )
                }
                className="px-4 py-2 rounded-xl border border-[#6256D9]/25 text-[#1E1B3A] text-xs font-semibold hover:border-[#6256D9] cursor-pointer"
              >
                Générer une fiche {gradeInfo.code}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {completeForGrade.map((ch) => {
              const subName = SUBJECTS.find((s) => s.code === ch.subjectCode)?.name || ch.subjectCode;
              return (
                <article
                  key={ch.slug}
                  className="p-6 rounded-2xl bg-white border border-[#46C7A5]/45 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#46C7A5] font-bold mb-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{subName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ch.gradeCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>Complet 17/17 étapes</span>
                    </div>
                    <h3 className="font-display font-bold text-xl text-[#1E1B3A] mb-2">
                      {ch.title}
                    </h3>
                    <p className="text-sm text-[#1E1B3A]/75 leading-relaxed mb-4">
                      {ch.presentation}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#1E1B3A]/10 flex items-center justify-between">
                    <span className="text-xs text-[#1E1B3A]/65 inline-flex items-center gap-1.5 font-mono-num">
                      <Clock className="w-3.5 h-3.5" /> {ch.durationMinutes} min
                    </span>
                    <button
                      onClick={() => onOpenChapter(ch.slug)}
                      className="px-4 py-2 rounded-xl bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      Commencer le chapitre <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION B: COMPLETE AEFE OFFICIAL TREE (CE1 TO TERMINALE) OR CP STUBS */}
      {aefeLevel ? (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-xl text-[#1E1B3A]">
                Arborescence officielle AEFE · {aefeLevel.level_label}
              </h2>
              <p className="text-xs text-[#1E1B3A]/65 mt-0.5">
                {aefeLevel.cycle}
                {aefeLevel.exam ? ` · Examen cible : ${aefeLevel.exam}` : ''} · Chapitres annuels par
                matière
              </p>
            </div>
            <span className="text-xs font-bold text-[#6256D9]">
              {filteredAefeSubjects.length} matière(s) affichée(s)
            </span>
          </div>

          <div className="space-y-6">
            {filteredAefeSubjects.map((subj) => (
              <div
                key={subj.subjectCode}
                className="p-6 rounded-3xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E1B3A]/8">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        subj.track === 'specialite'
                          ? 'bg-[#46C7A5]/18 text-[#0E7C61]'
                          : 'bg-[#EFEBFD] text-[#6256D9]'
                      }`}
                    >
                      {subj.track === 'specialite' ? 'Spécialité' : 'Tronc commun'}
                    </span>
                    <h3 className="font-display font-bold text-lg text-[#1E1B3A]">
                      {subj.subjectLabel}
                    </h3>
                  </div>

                  <button
                    onClick={() => onOpenGeneratorWithContext(gradeInfo.code, subj.subjectCode)}
                    className="text-xs font-bold text-[#6256D9] hover:text-[#1E1B3A] cursor-pointer"
                  >
                    + Fiche IA en {subj.subjectLabel}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {subj.chapters.map((chap, idx) => (
                    <div
                      key={chap.id}
                      className="p-4 rounded-2xl bg-[#FAF9FE] border border-[#6256D9]/12 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#6256D9] mb-1.5">
                          <span>Module {idx + 1}</span>
                          <span className="text-[#1E1B3A]/60">{chap.periodOrTheme}</span>
                        </div>
                        <h4 className="font-display font-bold text-sm text-[#1E1B3A] mb-2 leading-snug">
                          {chap.title}
                        </h4>
                        <ul className="space-y-1 text-xs text-[#1E1B3A]/75">
                          {chap.keyNotions.map((notion) => (
                            <li key={notion} className="flex items-start gap-1.5">
                              <Layers className="w-3.5 h-3.5 text-[#46C7A5] shrink-0 mt-0.5" />
                              <span>{notion}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-2.5 border-t border-[#1E1B3A]/8 flex items-center justify-between gap-2">
                        <button
                          onClick={() =>
                            onOpenGeneratorWithContext(gradeInfo.code, subj.subjectCode)
                          }
                          className="text-[11px] font-bold text-[#6256D9] hover:text-[#1E1B3A] cursor-pointer"
                        >
                          Fiche IA
                        </button>
                        <button
                          onClick={() =>
                            onOpenTutorWithContext(
                              gradeInfo.code,
                              gradeInfo.cycle,
                              subj.subjectLabel,
                              chap.title,
                            )
                          }
                          className="text-[11px] font-bold text-[#1E1B3A] hover:text-[#6256D9] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Réviser avec {tierCopy.companionName}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-xl text-[#1E1B3A]">
              Modules du programme {gradeInfo.code}
            </h2>
            <span className="text-xs text-[#1E1B3A]/60">Objectifs du programme structurés</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {stubsForGrade.map((mod) => {
              const subName = SUBJECTS.find((s) => s.code === mod.subjectCode)?.name || mod.subjectCode;
              return (
                <div
                  key={mod.slug}
                  className="p-5 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs text-[#6256D9] font-semibold mb-1.5">
                      {subName} · Module structuré
                    </div>
                    <h3 className="font-display font-bold text-base text-[#1E1B3A] mb-2">
                      {mod.title}
                    </h3>
                    <ul className="space-y-1 text-xs text-[#1E1B3A]/75 mb-4">
                      {mod.objectives.map((obj) => (
                        <li key={obj} className="flex items-start gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-[#46C7A5] shrink-0 mt-0.5" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-[#1E1B3A]/8 flex items-center justify-between gap-2">
                    <button
                      onClick={() => onOpenGeneratorWithContext(gradeInfo.code, mod.subjectCode)}
                      className="text-xs font-semibold text-[#6256D9] hover:text-[#1E1B3A] cursor-pointer"
                    >
                      Créer une fiche IA
                    </button>
                    <button
                      onClick={() =>
                        onOpenTutorWithContext(gradeInfo.code, gradeInfo.cycle, subName, mod.title)
                      }
                      className="text-xs font-semibold text-[#1E1B3A] hover:text-[#6256D9] cursor-pointer"
                    >
                      Réviser avec {tierCopy.companionName} IA
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* QUICK ACCESS TO COMPLETE DEMO CHAPTERS */}
      <div className="mt-12 pt-8 border-t border-[#1E1B3A]/10">
        <p className="text-xs font-semibold text-[#1E1B3A]/65 mb-3">
          Accès direct aux 4 chapitres complets de démonstration (CP–Terminale) :
        </p>
        <div className="flex flex-wrap gap-2.5">
          {COMPLETE_CHAPTERS.map((ch) => (
            <button
              key={ch.slug}
              onClick={() => onOpenChapter(ch.slug)}
              className="px-3.5 py-2 rounded-xl bg-white border border-[#6256D9]/20 hover:border-[#6256D9] text-xs font-semibold text-[#1E1B3A] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#6256D9]" />
              {ch.gradeCode} · {ch.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
