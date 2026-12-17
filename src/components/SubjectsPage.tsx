import React from 'react';
import {
  Atom,
  ArrowRight,
  BookOpen,
  Calculator,
  Compass,
  Globe2,
  Languages,
  TrendingUp,
} from 'lucide-react';
import { COMPLETE_CHAPTERS, SUBJECTS } from '../data/curriculumCatalog.ts';

interface SubjectsPageProps {
  onOpenCurriculumWithSubject: (gradeCode: string) => void;
  onOpenChapter: (slug: string) => void;
}

const SUBJECT_ICONS: Record<string, React.FC<{ className?: string }>> = {
  maths: Calculator,
  francais: BookOpen,
  'histoire-geo': Globe2,
  sciences: Atom,
  langues: Languages,
  questionner: Compass,
  techno: Atom,
  ses: TrendingUp,
  'spe-maths': Calculator,
  'spe-pc': Atom,
  'spe-svt': Atom,
  'spe-hggsp': Globe2,
};

export const SubjectsPage: React.FC<SubjectsPageProps> = ({
  onOpenCurriculumWithSubject,
  onOpenChapter,
}) => {
  return (
    <div className="max-w-7xl mx-auto px-6 py-12 space-y-10">
      <div>
        <p className="text-xs font-bold text-[#6256D9] mb-1.5">
          Disciplines configurables · CP à la Terminale
        </p>
        <h1 className="font-display font-bold text-3xl lg:text-4xl text-[#1E1B3A]">
          Toutes les matières SAVIA
        </h1>
        <p className="text-sm text-[#1E1B3A]/75 mt-2 max-w-2xl">
          Chaque discipline suit un code couleur clair, des fiches structurées, des exercices
          multi-formats et un accompagnement adapté au niveau de l’élève.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {SUBJECTS.map((sub) => {
          const Icon = SUBJECT_ICONS[sub.code] || BookOpen;
          const matchingChapter = COMPLETE_CHAPTERS.find((c) => c.subjectCode === sub.code);
          return (
            <article
              key={sub.code}
              className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white mb-4"
                  style={{ backgroundColor: sub.accentColor }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-[#1E1B3A]/60 mb-1">
                  {sub.cycles.map((c) => (c === 'primaire' ? 'Primaire' : c === 'college' ? 'Collège' : 'Lycée')).join(' · ')}
                </p>
                <h2 className="font-display font-bold text-xl text-[#1E1B3A] mb-2">{sub.name}</h2>
                <p className="text-sm text-[#1E1B3A]/75 leading-relaxed mb-5">
                  {sub.isSpecialty
                    ? 'Enseignement de spécialité du cycle terminal avec préparation méthodique au Baccalauréat.'
                    : 'Leçons progressives, exercices interactifs corrigés et révisions guidées.'}
                </p>
              </div>

              <div className="pt-4 border-t border-[#1E1B3A]/10 flex items-center justify-between gap-2">
                {matchingChapter ? (
                  <button
                    onClick={() => onOpenChapter(matchingChapter.slug)}
                    className="text-xs font-bold text-[#6256D9] hover:text-[#1E1B3A] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Ouvrir un chapitre complet <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      onOpenCurriculumWithSubject(
                        sub.cycles.includes('primaire')
                          ? 'CM2'
                          : sub.cycles.includes('college')
                            ? '4e'
                            : 'Terminale',
                      )
                    }
                    className="text-xs font-bold text-[#6256D9] hover:text-[#1E1B3A] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Explorer le parcours <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
