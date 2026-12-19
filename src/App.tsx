import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Globe, Menu, Shield, Sparkles, X } from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import { GRADES, type CycleId } from './data/curriculumCatalog.ts';
import { isPrimaryGrade, type PrimaryGradeCode } from './data/primaryKidsCatalog.ts';
import { isCampusGrade } from './data/campusCatalog.ts';
import { TRANSLATIONS, type Locale } from './i18n/translations.ts';
import type { AccountBundle, AppView, CompanionGender, TutorContext, UserRole } from './types/savia.ts';
import { SaviaLogo } from './components/SaviaBrand.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { CurriculumBrowser } from './components/CurriculumBrowser.tsx';
import { SubjectsPage } from './components/SubjectsPage.tsx';
import { ChapterWorkspace } from './components/ChapterWorkspace.tsx';
import { InteractiveTools } from './components/InteractiveTools.tsx';
import { AiResourceGenerator } from './components/AiResourceGenerator.tsx';
import { ExamPrepView } from './components/ExamPrepView.tsx';
import { RoleDashboards } from './components/RoleDashboards.tsx';
import { PricingAndPrivacyView } from './components/PricingAndPrivacyView.tsx';
import { AuthView } from './components/AuthView.tsx';
import { AiTutorDrawer } from './components/AiTutorDrawer.tsx';
import { ProgrammeCP } from './components/ProgrammeCP.tsx';
import { CampusWorkspace } from './components/CampusWorkspace.tsx';
import { MarketingPagesView } from './components/MarketingPagesView.tsx';
import { CommandCenter } from './components/CommandCenter.tsx';

export default function App() {
  const [locale, setLocale] = useState<Locale>('fr');
  const t = TRANSLATIONS[locale];

  const [view, setView] = useState<AppView>('landing');
  const [selectedGrade, setSelectedGrade] = useState<string>('4e');
  const [activeChapterSlug, setActiveChapterSlug] = useState<string>('4e-maths-pythagore');
  const [generatorPreset, setGeneratorPreset] = useState<{ grade: string; subject: string }>({
    grade: '4e',
    subject: 'maths',
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [companionGender, setCompanionGenderState] = useState<CompanionGender>(() => {
    try {
      const saved = localStorage.getItem('savia_companion_gender');
      return saved === 'boy' || saved === 'girl' ? saved : 'girl';
    } catch {
      return 'girl';
    }
  });

  const setCompanionGender = (next: CompanionGender) => {
    setCompanionGenderState(next);
    try {
      localStorage.setItem('savia_companion_gender', next);
    } catch {
      // ignore storage failure
    }
  };

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<AccountBundle | null>(null);
  const [authError, setAuthError] = useState<string>('');

  const [tutorOpen, setTutorOpen] = useState(false);
  const [recurringMistakes, setRecurringMistakes] = useState<string[]>([]);
  const [kidsGrade, setKidsGrade] = useState<PrimaryGradeCode>('CP');
  const [tutorContext, setTutorContext] = useState<TutorContext>({
    gradeCode: '4e',
    cycle: 'college',
    subjectName: 'Mathématiques',
    chapterTitle: 'Théorème de Pythagore et triangle rectangle',
    chapterSummary: 'Calcul de l’hypoténuse et réciproque dans un triangle rectangle.',
  });

  const recordMistake = (topic: string) => {
    setRecurringMistakes((prev) =>
      [topic, ...prev.filter((t) => t !== topic)].slice(0, 5),
    );
  };

  useEffect(() => {
    document.documentElement.dir = t.dir;
    document.documentElement.lang = locale;
  }, [locale, t.dir]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const res = await authFetch('/api/auth/sync', { method: 'POST' });
          if (res.ok) {
            const bundle = (await res.json()) as AccountBundle;
            setAccount(bundle);
            if (bundle.studentProfile?.gradeCode) {
              setSelectedGrade(bundle.studentProfile.gradeCode);
            }
          }
        } catch {
          // Keep session resilient if network lags
        }
      } else {
        setAccount(null);
      }
    });
    return () => unsub();
  }, []);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch {
      setAuthError('Connexion annulée ou bloquée par le navigateur.');
    }
  };

  const handleAuthWithRole = async (
    selectedRole: UserRole,
    selectedGradeCode: string,
    selectedGender: CompanionGender,
  ) => {
    setAuthError('');
    setCompanionGender(selectedGender);
    try {
      if (!auth.currentUser) {
        await signInWithGoogle();
      }
      if (auth.currentUser) {
        const res = await authFetch('/api/account/profile', {
          method: 'PATCH',
          body: JSON.stringify({ gradeCode: selectedGradeCode }),
        });
        if (!res.ok) {
          const errorBody = (await res.json().catch(() => ({}))) as { error?: string };
          setAuthError(errorBody.error || 'Impossible de mettre à jour le profil.');
          return;
        }
        const bundle = (await res.json()) as AccountBundle;
        setAccount(bundle);
        setSelectedGrade(selectedGradeCode);
        if (bundle.user.role !== selectedRole) {
          setAuthError('Les profils Parent et Enseignant nécessitent une validation préalable par SAVIA. Votre compte reste en mode Apprenant.');
          return;
        }
        if (selectedRole === 'student' && isCampusGrade(selectedGradeCode)) {
          navigateTo('campus');
        } else {
          navigateTo(selectedRole);
        }
      }
    } catch {
      setAuthError('Connexion annulée ou bloquée par le navigateur.');
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setAccount(null);
    setView('landing');
  };

  const navigateTo = (nextView: AppView) => {
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openChapter = (slug: string) => {
    setActiveChapterSlug(slug);
    navigateTo('chapter');
  };

  const isAuthenticated = Boolean(firebaseUser);
  const isWorkspaceView =
    view === 'student' ||
    view === 'parent' ||
    view === 'teacher' ||
    view === 'content_manager' ||
    view === 'admin' ||
    view === 'command-center' ||
    view === 'pricing';

  return (
    <div dir={t.dir} className="min-h-screen flex flex-col bg-[#F5F3EC] text-[#1E1B3A]">
      {/* TOP BAR CONTRACT: 3 ZONES SEPARATED BY gap-8 (hidden on standalone Programme CP view) */}
      {view !== 'programme-cp' && (
      <header className="sticky top-0 z-40 bg-[#F5F3EC]/95 backdrop-blur-sm border-b border-[#6256D9]/15">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between gap-8">
          {/* Zone 1: Brand mark */}
          <button
            onClick={() => navigateTo('landing')}
            className="whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={t.navHome}
          >
            <SaviaLogo size="md" showMiniSavi />
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#1E1B3A]/80">
            <button
              onClick={() => navigateTo('curriculum')}
              className={`hover:text-[#6256D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'curriculum' || view === 'chapter' ? 'text-[#6256D9]' : ''
              }`}
            >
              {t.navPaths}
            </button>
            <button
              onClick={() => navigateTo('subjects')}
              className={`hover:text-[#6256D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'subjects' ? 'text-[#6256D9]' : ''
              }`}
            >
              {t.navSubjects}
            </button>
            <button
              onClick={() => {
                if (isPrimaryGrade(selectedGrade)) {
                  setKidsGrade(selectedGrade as PrimaryGradeCode);
                }
                navigateTo('programme-cp');
              }}
              className={`hover:text-[#6256D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'tools' ? 'text-[#6256D9]' : ''
              }`}
            >
              SAVIA Kids
            </button>
            <button
              onClick={() => {
                if (!isCampusGrade(selectedGrade)) {
                  setSelectedGrade('4e');
                }
                navigateTo('campus');
              }}
              className={`hover:text-[#6256D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'campus' ? 'text-[#6256D9]' : ''
              }`}
            >
              SAVIA Campus
            </button>
            <button
              onClick={() => navigateTo('exams')}
              className={`hover:text-[#6256D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'exams' ? 'text-[#6256D9]' : ''
              }`}
            >
              Examens
            </button>
            <button
              onClick={() => navigateTo('pricing')}
              className={`hover:text-[#6256D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'pricing' ? 'text-[#6256D9]' : ''
              }`}
            >
              {t.navPricing}
            </button>
            <button
              onClick={() => navigateTo('blog')}
              className={`hover:text-[#6256D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'blog' ? 'text-[#6256D9]' : ''
              }`}
            >
              {t.navBlog}
            </button>
            <button
              onClick={() => navigateTo('student')}
              className={`hover:text-[#6256D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isWorkspaceView ? 'text-[#6256D9]' : ''
              }`}
            >
              {t.navSpaces}
            </button>
          </nav>

          {/* Zone 3: Language toggle + Parents + 1 primary CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() =>
                setLocale((prev) => (prev === 'fr' ? 'en' : prev === 'en' ? 'ar' : 'fr'))
              }
              aria-label="Changer de langue"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-[#6256D9]/20 text-xs font-bold text-[#1E1B3A] hover:border-[#6256D9] cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#6256D9]" />
              {t.langLabel}
            </button>

            <button
              onClick={() => navigateTo('parent')}
              className="hidden lg:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#46C7A5]/45 hover:border-[#46C7A5] text-xs font-bold text-[#1E1B3A] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-[#46C7A5]" />
              <span>{t.navParents}</span>
            </button>

            {isAuthenticated && account?.user.role === 'admin' && (
              <button onClick={() => navigateTo('command-center')} className="hidden xl:inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700 hover:bg-violet-100">Command Center</button>
            )}

            {isAuthenticated ? (
              <button
                onClick={handleSignOut}
                className="px-4 py-2 rounded-full border border-[#6256D9]/25 hover:border-[#6256D9] bg-white text-xs font-semibold text-[#1E1B3A] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.navLogout}
              </button>
            ) : (
              <button
                onClick={() => navigateTo('auth')}
                className="px-5 py-2 rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                {t.navLogin}
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu mobile"
              className="md:hidden p-2 rounded-lg text-[#1E1B3A] hover:bg-[#6256D9]/10 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#6256D9]/15 bg-white px-6 py-4 flex flex-col gap-3 text-sm font-semibold">
            <button onClick={() => navigateTo('curriculum')} className="text-left py-1.5">
              {t.navPaths} CP–Terminale
            </button>
            <button onClick={() => navigateTo('subjects')} className="text-left py-1.5">
              {t.navSubjects}
            </button>
            <button onClick={() => navigateTo('programme-cp')} className="text-left py-1.5">
              SAVIA Kids (CP–CM2)
            </button>
            <button onClick={() => navigateTo('campus')} className="text-left py-1.5">
              SAVIA Campus (6e–Terminale)
            </button>
            <button onClick={() => navigateTo('tools')} className="text-left py-1.5">
              Outils interactifs
            </button>
            <button onClick={() => navigateTo('ai-generator')} className="text-left py-1.5">
              Générateur IA
            </button>
            <button onClick={() => navigateTo('exams')} className="text-left py-1.5">
              Examens
            </button>
            <button onClick={() => navigateTo('student')} className="text-left py-1.5">
              Espace Élève
            </button>
            <button onClick={() => navigateTo('parent')} className="text-left py-1.5">
              Espace Parents
            </button>
            <button onClick={() => navigateTo('teacher')} className="text-left py-1.5">
              Espace Enseignants
            </button>
            <button onClick={() => navigateTo('content_manager')} className="text-left py-1.5">
              Gestionnaire de contenus
            </button>
            <button onClick={() => navigateTo('admin')} className="text-left py-1.5">
              Administration
            </button>
            {account?.user.role === 'admin' && <button onClick={() => navigateTo('command-center')} className="text-left py-1.5 font-bold text-violet-700">SAVIA Command Center</button>}
            <button onClick={() => navigateTo('pricing')} className="text-left py-1.5">
              {t.navPricing}
            </button>
            <button onClick={() => navigateTo('blog')} className="text-left py-1.5">
              {t.navBlog}
            </button>
            <button onClick={() => navigateTo('marketing')} className="text-left py-1.5">
              {t.navDiscover}
            </button>
            <button onClick={() => navigateTo('privacy')} className="text-left py-1.5">
              {t.footerPrivacy}
            </button>
          </div>
        )}
      </header>
      )}

      {authError && (
        <div className="max-w-7xl mx-auto px-6 mt-4 w-full">
          <div className="p-3 rounded-xl bg-[#FF7185]/15 border border-[#FF7185]/40 text-xs font-semibold text-[#1E1B3A]">
            {authError}
          </div>
        </div>
      )}

      {/* WORKSPACE ROLE BAR */}
      {isWorkspaceView && (
        <div className="border-b border-[#6256D9]/15 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center gap-2 overflow-x-auto">
            {(
              [
                { id: 'student', label: 'Espace Élève' },
                { id: 'parent', label: 'SAVIA Parents' },
                { id: 'teacher', label: 'SAVIA Enseignants' },
                { id: 'content_manager', label: 'Gestion Contenus' },
                { id: 'admin', label: 'Back-office Admin' },
                ...(account?.user.role === 'admin' ? [{ id: 'command-center' as const, label: 'Command Center' }] : []),
                { id: 'pricing', label: 'Abonnements (DT / €)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => navigateTo(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  view === tab.id
                    ? 'bg-[#6256D9] text-white'
                    : 'text-[#1E1B3A]/75 hover:bg-[#6256D9]/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* MAIN CONTENT VIEWPORT */}
      <main className="flex-1">
        {view === 'landing' && (
          <LandingPage
            t={t}
            locale={locale}
            onChangeLocale={setLocale}
            onNavigate={navigateTo}
            onSelectGrade={(g) => setSelectedGrade(g)}
            onOpenChapter={openChapter}
            onOpenTutor={() => setTutorOpen(true)}
            isAuthenticated={isAuthenticated}
            onSignIn={() => navigateTo('auth')}
            companionGender={companionGender}
            onChangeCompanionGender={setCompanionGender}
          />
        )}

        {view === 'auth' && (
          <AuthView
            isAuthenticated={isAuthenticated}
            companionGender={companionGender}
            onChangeCompanionGender={setCompanionGender}
            onGoogleSignIn={handleAuthWithRole}
            onEmailAuthComplete={handleAuthWithRole}
            onNavigateDashboard={(r, gCode) => {
              if (gCode) setSelectedGrade(gCode);
              if (r === 'student' && isCampusGrade(gCode || selectedGrade)) {
                navigateTo('campus');
              } else {
                navigateTo(r);
              }
            }}
          />
        )}

        {view === 'subjects' && (
          <SubjectsPage
            onOpenCurriculumWithSubject={(gradeCode) => {
              setSelectedGrade(gradeCode);
              navigateTo(isCampusGrade(gradeCode) ? 'campus' : 'curriculum');
            }}
            onOpenChapter={openChapter}
          />
        )}

        {view === 'programme-cp' && (
          <ProgrammeCP
            gradeCode={kidsGrade}
            onChangeGrade={(g) => setKidsGrade(g)}
            companionGender={companionGender}
            onChangeCompanionGender={setCompanionGender}
            studentDisplayName={account?.user.displayName}
            locale={locale}
            onChangeLocale={setLocale}
            isAuthenticated={isAuthenticated}
            account={account}
            onAccountUpdated={setAccount}
            onNavigateHome={() => navigateTo('landing')}
            onNavigateView={navigateTo}
            onOpenBadges={() => navigateTo('student')}
            onOpenProfile={() => navigateTo('student')}
            onOpenParents={() => navigateTo('parent')}
            onRecordMistake={recordMistake}
            onOpenTutorWithContext={(gCode, subjName, title, summary) => {
              setTutorContext({
                gradeCode: gCode,
                cycle: 'primaire',
                subjectName: subjName,
                chapterTitle: title,
                chapterSummary: summary || `Accompagnement ${gCode} sur ${title}.`,
              });
              setTutorOpen(true);
            }}
          />
        )}

        {view === 'curriculum' && (
          <CurriculumBrowser
            selectedGrade={selectedGrade}
            onSelectGrade={setSelectedGrade}
            onOpenChapter={openChapter}
            onRecordMistake={recordMistake}
            companionGender={companionGender}
            onChangeCompanionGender={setCompanionGender}
            onOpenExams={() => navigateTo('exams')}
            onOpenCampus={(g) => {
              setSelectedGrade(g);
              navigateTo('campus');
            }}
            onOpenGeneratorWithContext={(grade, subject) => {
              setGeneratorPreset({ grade, subject });
              navigateTo('ai-generator');
            }}
            onOpenTutorWithContext={(gradeCode, cycle, subjectName, chapterTitle) => {
              setTutorContext({
                gradeCode,
                cycle,
                subjectName,
                chapterTitle,
                chapterSummary: `Accompagnement sur ${chapterTitle} (${gradeCode}).`,
              });
              setTutorOpen(true);
            }}
          />
        )}

        {view === 'chapter' && (
          <ChapterWorkspace
            chapterSlug={activeChapterSlug}
            isAuthenticated={isAuthenticated}
            account={account}
            onAccountUpdated={setAccount}
            onBack={() => navigateTo('curriculum')}
            onRecordMistake={recordMistake}
            onOpenTutor={(ctx) => {
              setTutorContext(ctx);
              setTutorOpen(true);
            }}
          />
        )}

        {view === 'tools' && <InteractiveTools />}

        {view === 'ai-generator' && (
          <AiResourceGenerator
            initialGrade={generatorPreset.grade}
            initialSubject={generatorPreset.subject}
          />
        )}

        {view === 'exams' && (
          <ExamPrepView
            onOpenCampusExams={() => {
              if (!isCampusGrade(selectedGrade)) setSelectedGrade('3e');
              navigateTo('campus');
            }}
          />
        )}

        {view === 'campus' && (
          <CampusWorkspace
            initialGradeCode={isCampusGrade(selectedGrade) ? selectedGrade : '4e'}
            isAuthenticated={isAuthenticated}
            onSignIn={() => navigateTo('auth')}
            onSwitchToKids={() => {
              setKidsGrade('CP');
              navigateTo('programme-cp');
            }}
            onGradeChanged={(g) => setSelectedGrade(g)}
          />
        )}

        {(view === 'student' ||
          view === 'parent' ||
          view === 'teacher' ||
          view === 'content_manager' ||
          view === 'admin') && (
          <RoleDashboards
            mode={view}
            isAuthenticated={isAuthenticated}
            account={account}
            onAccountUpdated={setAccount}
            onSignIn={handleSignIn}
            onOpenChapter={openChapter}
            onOpenCampus={(gradeCode) => {
              if (gradeCode) setSelectedGrade(gradeCode);
              navigateTo('campus');
            }}
            onOpenTutor={() => {
              const gInfo = GRADES.find((g) => g.code === selectedGrade) || GRADES[7];
              setTutorContext({
                gradeCode: gInfo.code,
                cycle: gInfo.cycle as CycleId,
                subjectName: 'Révisions personnelles',
                chapterTitle: `Accompagnement ${gInfo.code}`,
                chapterSummary: gInfo.description,
              });
              setTutorOpen(true);
            }}
            onSignedOutAfterDelete={handleSignOut}
            companionGender={companionGender}
            onChangeCompanionGender={setCompanionGender}
          />
        )}

        {view === 'command-center' && (
          account?.user.role === 'admin' ? <CommandCenter /> : (
            <div className="mx-auto my-16 max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center text-sm font-semibold text-amber-900">Accès réservé aux administrateurs SAVIA.</div>
          )
        )}

        {(view === 'pricing' || view === 'privacy') && (
          <PricingAndPrivacyView
            mode={view}
            t={t}
            isAuthenticated={isAuthenticated}
            account={account}
            onAccountUpdated={setAccount}
            onSignIn={() => navigateTo('auth')}
            onSignedOutAfterDelete={handleSignOut}
          />
        )}

        {(view === 'blog' || view === 'marketing') && (
          <MarketingPagesView
            mode={view}
            locale={locale}
            t={t}
            onNavigate={navigateTo}
          />
        )}
      </main>

      {/* GLOBAL PERSISTENT AI TUTOR LAUNCHER (hidden on adult Parent/Teacher & mature Campus workspaces) */}
      {view !== 'parent' && view !== 'teacher' && view !== 'campus' && (
        <button
          onClick={() => setTutorOpen(true)}
          className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-bold shadow-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#FFB84D]" />
          <span>{companionGender === 'girl' ? 'Savia IA' : 'Savi IA'}</span>
        </button>
      )}

      <AiTutorDrawer
        isOpen={tutorOpen}
        onClose={() => setTutorOpen(false)}
        context={tutorContext}
        companionGender={companionGender}
        onChangeCompanionGender={setCompanionGender}
        recurringMistakes={recurringMistakes}
        account={account}
        onAccountUpdated={setAccount}
        onRecordMistake={recordMistake}
      />
    </div>
  );
}
