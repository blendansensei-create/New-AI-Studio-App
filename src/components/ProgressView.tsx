import React from 'react';
import { Award, CheckCircle2, Flame, Lock, Star } from 'lucide-react';
import {
  BadgeDefinition,
  CoreStrandId,
  DifficultyLevel,
  PracticeLogEntry,
  PupilProfile,
  STRAND_META,
} from '../types/maths';
import { BADGE_CATALOG } from '../data/badges';

interface ProgressViewProps {
  pupil: PupilProfile;
  logs: PracticeLogEntry[];
}

const CORE_STRANDS: CoreStrandId[] = ['number', 'measures', 'shape_space', 'handling_data'];

const BadgeMedal: React.FC<{ badge: BadgeDefinition; earned: boolean }> = ({ badge, earned }) => {
  const palette = {
    bronze: { ring: '#9A633C', fill: '#F4E6DA', text: '#6B3E1F' },
    silver: { ring: '#64748B', fill: '#EEF2F6', text: '#334155' },
    gold: { ring: '#B68D40', fill: '#F6EFE0', text: '#7C5815' },
    emerald: { ring: '#1B4332', fill: '#EBF1EC', text: '#1B4332' },
  }[badge.tier];

  return (
    <div
      className={`rounded-2xl p-4 border transition-colors ${
        earned
          ? 'bg-[#FFFDF9] border-[#DED7C6]'
          : 'bg-[#F7F4EC]/70 border-[#EAE4D4] opacity-70'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border"
          style={{
            backgroundColor: earned ? palette.fill : '#EFE9DA',
            borderColor: earned ? palette.ring : '#DED7C6',
            color: earned ? palette.text : '#8B968F',
          }}
        >
          {earned ? <Award className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h4 className="text-sm font-semibold text-[#1C2621] truncate">{badge.title}</h4>
          </div>
          <p className="mt-0.5 text-xs text-[#526058] leading-relaxed">{badge.description}</p>
          <p className="mt-1.5 text-[11px] font-medium text-[#6A7870]">
            {earned ? 'Earned' : 'Locked'}
          </p>
        </div>
      </div>
    </div>
  );
};

export const ProgressView: React.FC<ProgressViewProps> = ({ pupil, logs }) => {
  const overallAccuracy =
    pupil.totalAttempted > 0
      ? Math.round((pupil.totalCorrect / pupil.totalAttempted) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* KPI Header Strip */}
      <section className="bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-6">
        <p className="text-xs font-medium text-[#526058]">
          Pupil Progress Record · {pupil.yearGroup}
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-semibold text-[#1C2621]">
          {pupil.firstName}&apos;s Mastery &amp; Awards
        </h1>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-5 pt-5 border-t border-[#EAE4D4] tabular-nums">
          <div>
            <div className="text-xs text-[#526058]">Total Stars</div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#A67C2E] flex items-center gap-1.5">
              <Star className="w-5 h-5 fill-[#C59B43] text-[#A67C2E]" />
              {pupil.totalStars}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#526058]">Overall Accuracy</div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#1C2621]">
              {overallAccuracy}%
            </div>
            <div className="text-xs text-[#6A7870]">
              {pupil.totalCorrect} of {pupil.totalAttempted} solved
            </div>
          </div>
          <div>
            <div className="text-xs text-[#526058]">Best Streak</div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#1B4332] flex items-center gap-1.5">
              <Flame className="w-5 h-5 text-[#2D6A4F]" />
              {pupil.bestStreak}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#526058]">Badges Unlocked</div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#1C2621]">
              {pupil.badges.length} / {BADGE_CATALOG.length}
            </div>
          </div>
        </div>
      </section>

      {/* Curriculum Strand Mastery Bars & Unlockable Levels */}
      <section className="bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-[#1C2621]">Northern Ireland Strand Mastery</h2>
        <p className="text-xs text-[#526058] mt-1">
          Each strand unlocks Adaptive Levels 1 through 5 as accuracy grows.
        </p>

        <div className="mt-5 space-y-5">
          {CORE_STRANDS.map((strand) => {
            const mastery = pupil.strandMastery[strand] || 0;
            const unlocked = pupil.unlockedLevels[strand] || 1;
            const current = pupil.adaptiveLevels[strand] || 1;
            return (
              <div key={strand} className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-sm font-semibold text-[#1C2621]">
                    {STRAND_META[strand].label}
                    <span className="ml-2 text-xs font-normal text-[#526058]">
                      Active: Level {current} · Unlocked up to Level {unlocked}
                    </span>
                  </div>
                  <span className="text-sm font-mono font-semibold text-[#1B4332] tabular-nums">
                    {mastery}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EAE4D4] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1B4332] transition-all duration-300"
                    style={{ width: `${Math.max(3, mastery)}%` }}
                  />
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  {([1, 2, 3, 4, 5] as DifficultyLevel[]).map((lvl) => (
                    <span
                      key={lvl}
                      className={`text-[11px] font-mono inline-flex items-center gap-1 ${
                        lvl <= unlocked ? 'text-[#1B4332] font-semibold' : 'text-[#9AA39C]'
                      }`}
                    >
                      {lvl <= unlocked ? <CheckCircle2 className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      L{lvl}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Digital Badges Showcase */}
      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-lg font-semibold text-[#1C2621]">Digital Badges</h2>
          <span className="text-xs text-[#526058] tabular-nums">
            {pupil.badges.length} earned of {BADGE_CATALOG.length}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BADGE_CATALOG.map((badge) => (
            <BadgeMedal
              key={badge.id}
              badge={badge}
              earned={pupil.badges.includes(badge.id)}
            />
          ))}
        </div>
      </section>

      {/* Recent Session History */}
      <section className="bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-[#1C2621]">Recent Practice Sessions</h2>
        {logs.length === 0 ? (
          <p className="mt-3 text-sm text-[#526058]">
            Complete a 6-question round to record your first progress log entry.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#EAE4D4] text-xs text-[#526058]">
                  <th className="py-2.5 pr-4 font-medium">Strand</th>
                  <th className="py-2.5 pr-4 font-medium">Year / Level</th>
                  <th className="py-2.5 pr-4 font-medium">Score</th>
                  <th className="py-2.5 pr-4 font-medium">Stars</th>
                  <th className="py-2.5 font-medium">Setting</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EBE0]">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 pr-4 font-medium text-[#1C2621]">
                      {STRAND_META[log.strand]?.label || log.strand}
                    </td>
                    <td className="py-3 pr-4 text-[#526058] font-mono text-xs">
                      {log.yearGroup} · L{log.levelReached}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[#1C2621]">
                      {log.questionsCorrect}/{log.questionsAttempted}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[#A67C2E]">+{log.starsEarned}</td>
                    <td className="py-3 text-xs text-[#526058]">
                      {log.source === 'home' ? 'Home Practice' : 'Classroom'} ·{' '}
                      {new Date(log.completedAtIso).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
