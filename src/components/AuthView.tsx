import React, { useState } from 'react';
import { GraduationCap, KeyRound, ShieldCheck, Users } from 'lucide-react';
import { GRADES } from '../data/curriculumCatalog.ts';
import type { UserRole } from '../types/savia.ts';

interface AuthViewProps {
  isAuthenticated: boolean;
  onGoogleSignIn: (selectedRole: UserRole, selectedGrade: string) => Promise<void>;
  onNavigateDashboard: (role: UserRole) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  isAuthenticated,
  onGoogleSignIn,
  onNavigateDashboard,
}) => {
  const [role, setRole] = useState<UserRole>('student');
  const [gradeCode, setGradeCode] = useState('4e');
  const [showRecoveryInfo, setShowRecoveryInfo] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    setLoading(true);
    try {
      await onGoogleSignIn(role, gradeCode);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="p-8 rounded-3xl bg-white border border-[#6256D9]/20 shadow-sm space-y-6">
        <div>
          <p className="text-xs font-bold text-[#6256D9] mb-1">
            Authentification sécurisée SAVIA
          </p>
          <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">
            {isAuthenticated ? 'Votre compte est connecté' : 'Créer un compte ou se connecter'}
          </h1>
          <p className="text-sm text-[#1E1B3A]/75 mt-1">
            Choisissez votre profil (Élève, Parent, Enseignant, Gestionnaire de contenus ou
            Administrateur) avant de continuer.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              { id: 'student', label: 'Élève', desc: 'Cours, exercices et SAVI IA', Icon: GraduationCap },
              { id: 'parent', label: 'Parent', desc: 'Suivi multi-enfants', Icon: Users },
              { id: 'teacher', label: 'Enseignant', desc: 'Classes et devoirs', Icon: ShieldCheck },
            ] as const
          ).map(({ id, label, desc, Icon }) => (
            <button
              key={id}
              onClick={() => setRole(id)}
              className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                role === id
                  ? 'border-[#6256D9] bg-[#6256D9]/10'
                  : 'border-[#1E1B3A]/15 bg-[#F5F3EC] hover:border-[#6256D9]'
              }`}
            >
              <Icon className="w-5 h-5 text-[#6256D9] mb-2" />
              <p className="font-display font-bold text-base text-[#1E1B3A]">{label}</p>
              <p className="text-xs text-[#1E1B3A]/70">{desc}</p>
            </button>
          ))}
        </div>

        {role === 'student' && (
          <div>
            <label className="block text-xs font-bold text-[#1E1B3A] mb-1.5">
              Classe actuelle (CP à Terminale)
            </label>
            <select
              value={gradeCode}
              onChange={(e) => setGradeCode(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#6256D9]/25 bg-[#F5F3EC] text-sm font-semibold"
            >
              {GRADES.map((g) => (
                <option key={g.code} value={g.code}>
                  {g.code} — {g.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {isAuthenticated ? (
            <button
              onClick={() => onNavigateDashboard(role)}
              className="px-6 py-3 rounded-xl bg-[#6256D9] hover:bg-[#5146c4] text-white text-sm font-bold cursor-pointer"
            >
              Accéder à mon espace
            </button>
          ) : (
            <button
              onClick={handleStart}
              disabled={loading}
              className="px-6 py-3 rounded-xl bg-[#6256D9] hover:bg-[#5146c4] disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
            >
              {loading ? 'Connexion en cours...' : 'Continuer avec Google'}
            </button>
          )}
          <button
            onClick={() => setShowRecoveryInfo((v) => !v)}
            className="px-4 py-3 rounded-xl border border-[#1E1B3A]/15 text-xs font-bold text-[#1E1B3A] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#6256D9]" /> Aide & récupération de compte
          </button>
        </div>

        {showRecoveryInfo && (
          <div className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/20 text-xs text-[#1E1B3A]/85 leading-relaxed">
            La connexion SAVIA s’appuie sur l’authentification vérifiée Google (Firebase Auth). En
            cas de perte d’accès à votre adresse e-mail, utilisez la récupération de compte Google ou
            demandez à votre parent / administrateur d’établissement de réassocier votre profil.
          </div>
        )}
      </div>
    </div>
  );
};
