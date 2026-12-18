import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  MinusCircle,
  Send,
} from 'lucide-react';
import type {
  CompetencyMasteryState,
  ParentReportBucket,
  ParentTeacherThreadView,
} from '../types/savia.ts';

export const COMPETENCY_STATE_META: Record<
  CompetencyMasteryState,
  {
    label: string;
    shortDesc: string;
    textColor: string;
    surfaceBg: string;
    barColor: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  acquired: {
    label: 'Acquise',
    shortDesc: 'Maîtrise validée (>= 80%)',
    textColor: 'text-[#15803D]',
    surfaceBg: 'bg-[#F0FDF4]',
    barColor: '#16A34A',
    Icon: CheckCircle2,
  },
  in_progress: {
    label: 'En cours d’acquisition',
    shortDesc: 'Progression régulière (60–79%)',
    textColor: 'text-[#1D4ED8]',
    surfaceBg: 'bg-[#EFF6FF]',
    barColor: '#2563EB',
    Icon: Clock,
  },
  to_reinforce: {
    label: 'À renforcer',
    shortDesc: 'Difficulté repérée (< 60%)',
    textColor: 'text-[#B45309]',
    surfaceBg: 'bg-[#FFFBEB]',
    barColor: '#D97706',
    Icon: AlertTriangle,
  },
  not_evaluated: {
    label: 'Non encore évaluée',
    shortDesc: 'Aucun exercice réalisé sur cette notion',
    textColor: 'text-[#475569]',
    surfaceBg: 'bg-[#F8FAFC]',
    barColor: '#CBD5E1',
    Icon: MinusCircle,
  },
};

export const CompetencyStateInline: React.FC<{
  state: CompetencyMasteryState;
  score: number | null;
}> = ({ state, score }) => {
  const meta = COMPETENCY_STATE_META[state];
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.textColor}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{meta.label}</span>
      <span className="text-[#64748B] font-normal">·</span>
      <span className="font-mono-num text-[#0F172A]">
        {state === 'not_evaluated' || score === null ? '—' : `${score}%`}
      </span>
    </span>
  );
};

export const FourStateDistributionBar: React.FC<{
  acquired: number;
  inProgress: number;
  toReinforce: number;
  notEvaluated: number;
}> = ({ acquired, inProgress, toReinforce, notEvaluated }) => {
  const total = Math.max(1, acquired + inProgress + toReinforce + notEvaluated);
  const segments = [
    { key: 'acquired' as const, count: acquired, color: '#16A34A', label: 'Acquises' },
    { key: 'in_progress' as const, count: inProgress, color: '#2563EB', label: 'En cours' },
    { key: 'to_reinforce' as const, count: toReinforce, color: '#D97706', label: 'À renforcer' },
    { key: 'not_evaluated' as const, count: notEvaluated, color: '#CBD5E1', label: 'Non encore évaluées' },
  ];

  return (
    <div className="space-y-3">
      <div className="h-3 w-full rounded-sm bg-[#F1F5F9] overflow-hidden flex">
        {segments.map((seg) => {
          if (seg.count === 0) return null;
          const pct = (seg.count / total) * 100;
          return (
            <div
              key={seg.key}
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              title={`${seg.label} : ${seg.count}`}
            />
          );
        })}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {segments.map((seg) => {
          const meta = COMPETENCY_STATE_META[seg.key];
          const Icon = meta.Icon;
          return (
            <div key={seg.key} className="flex items-center justify-between border border-[#E2E8F0] rounded-md px-2.5 py-2 bg-white">
              <span className={`inline-flex items-center gap-1.5 font-medium ${meta.textColor}`}>
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{seg.label}</span>
              </span>
              <span className="font-mono-num font-semibold text-[#0F172A]">{seg.count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const TimeAndScoreChart: React.FC<{
  buckets: ParentReportBucket[];
  title: string;
}> = ({ buckets, title }) => {
  const maxMinutes = Math.max(30, ...buckets.map((b) => b.minutes));

  return (
    <div className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
        <span className="text-xs text-[#64748B] font-mono-num">
          Total : {buckets.reduce((acc, b) => acc + b.minutes, 0)} min
        </span>
      </div>

      {buckets.every((b) => b.minutes === 0) ? (
        <div className="py-8 text-center text-xs text-[#64748B] border border-dashed border-[#E2E8F0] rounded-md">
          Aucune séance enregistrée sur cette fenêtre temporelle pour le moment. Les durées s’affichent dès la première activité.
        </div>
      ) : (
        <div className="grid grid-cols-6 sm:grid-cols-7 gap-3 items-end h-40 pt-4">
          {buckets.map((b) => {
            const heightPct = Math.max(6, Math.round((b.minutes / maxMinutes) * 100));
            return (
              <div key={b.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[11px] font-mono-num text-[#475569]">
                  {b.minutes > 0 ? `${b.minutes}m` : '0'}
                </span>
                <div className="w-full max-w-[34px] flex-1 flex items-end bg-[#F8FAFC] rounded-sm overflow-hidden border border-[#E2E8F0]">
                  <div
                    className="w-full bg-[#4F46E5] transition-all"
                    style={{ height: `${b.minutes > 0 ? heightPct : 3}%`, opacity: b.minutes > 0 ? 1 : 0.25 }}
                    title={`${b.label} : ${b.minutes} min · ${b.activitiesCount} activité(s)`}
                  />
                </div>
                <span className="text-[11px] text-[#64748B] truncate max-w-full">{b.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const SecureMessagingPanel: React.FC<{
  viewerRole: 'parent' | 'teacher';
  threads: ParentTeacherThreadView[];
  onSendMessage: (payload: {
    classId: number;
    parentUserId: number;
    teacherUserId: number;
    studentLabel: string;
    subject: string;
    body: string;
  }) => Promise<void>;
}> = ({ viewerRole, threads, onSendMessage }) => {
  const [selectedKey, setSelectedKey] = useState<string>(threads[0]?.threadKey || '');
  const [subject, setSubject] = useState('Suivi pédagogique');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const activeThread = threads.find((t) => t.threadKey === selectedKey) || threads[0] || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !body.trim() || sending) return;
    setSending(true);
    try {
      await onSendMessage({
        classId: activeThread.classId,
        parentUserId: activeThread.parentUserId,
        teacherUserId: activeThread.teacherUserId,
        studentLabel: activeThread.studentLabel,
        subject: subject.trim() || 'Suivi pédagogique',
        body: body.trim(),
      });
      setBody('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="border border-[#E2E8F0] rounded-lg bg-white overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-4 bg-[#F8FAFC]">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#4F46E5]" />
          <h3 className="text-sm font-semibold text-[#0F172A]">
            Messagerie sécurisée Parents — Enseignants
          </h3>
        </div>
        <span className="text-xs text-[#64748B]">
          Échanges cloisonnés par classe et famille · accès journalisés
        </span>
      </div>

      {threads.length === 0 ? (
        <div className="p-8 text-center space-y-2">
          <MessageSquare className="w-6 h-6 text-[#94A3B8] mx-auto" />
          <p className="text-sm font-medium text-[#0F172A]">Aucune conversation active pour le moment</p>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            {viewerRole === 'parent'
              ? 'Rattachez le dossier de votre enfant à sa classe avec le code fourni par l’enseignant pour ouvrir un canal direct.'
              : 'Dès qu’un élève est rattaché à un dossier familial dans votre classe, son parent apparaît ici pour échanger en toute confidentialité.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[380px]">
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#E2E8F0] divide-y divide-[#E2E8F0]">
            {threads.map((th) => {
              const selected = activeThread?.threadKey === th.threadKey;
              return (
                <button
                  key={th.threadKey}
                  type="button"
                  onClick={() => setSelectedKey(th.threadKey)}
                  className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                    selected ? 'bg-[#EEF2FF]' : 'bg-white hover:bg-[#F8FAFC]'
                  }`}
                >
                  <p className="text-xs text-[#4F46E5] font-medium">
                    {th.className} · {th.gradeCode}
                  </p>
                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5 truncate">
                    {viewerRole === 'parent' ? th.teacherName : th.parentName}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5 truncate">
                    Élève : {th.studentLabel} · {th.messages.length} message(s)
                  </p>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-8 flex flex-col justify-between">
            {activeThread && (
              <>
                <div className="p-5 space-y-3 max-h-[280px] overflow-y-auto">
                  {activeThread.messages.length === 0 ? (
                    <p className="text-xs text-[#64748B]">
                      Démarrez l’échange concernant le suivi de {activeThread.studentLabel}.
                    </p>
                  ) : (
                    activeThread.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-3 rounded-md border text-xs space-y-1 ${
                          m.senderRole === viewerRole
                            ? 'bg-[#EEF2FF] border-[#C7D2FE] ml-6'
                            : 'bg-[#F8FAFC] border-[#E2E8F0] mr-6'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                          <span className="font-semibold text-[#0F172A]">
                            {m.senderName} ({m.senderRole === 'teacher' ? 'Enseignant' : 'Parent'})
                          </span>
                          <span className="font-mono-num">
                            {new Date(m.createdAt).toLocaleDateString('fr-FR')}
                          </span>
                        </div>
                        <p className="font-semibold text-[#0F172A]">{m.subject}</p>
                        <p className="text-[#334155] whitespace-pre-wrap leading-relaxed">{m.body}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleSubmit} className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] space-y-2.5">
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Objet du message"
                    className="w-full px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white text-xs text-[#0F172A]"
                  />
                  <div className="flex gap-2">
                    <input
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder="Rédiger un message professionnel à l’attention du destinataire..."
                      className="flex-1 px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-xs text-[#0F172A]"
                    />
                    <button
                      type="submit"
                      disabled={sending || !body.trim()}
                      className="px-4 py-2 rounded-md bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Envoyer</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
