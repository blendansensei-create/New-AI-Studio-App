import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  Globe,
  HelpCircle,
  Keyboard,
  LayoutGrid,
  Lock,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  CoreStrandId,
  DifficultyLevel,
  LanguageCode,
  LEVEL_LABELS,
  MathQuestion,
  PracticeLogEntry,
  PupilProfile,
  STRAND_META,
  StrandId,
  YEAR_GROUPS,
  YearGroup,
} from '../types/maths';
import { buildPersonalisedFeedback, generateQuestion } from '../data/curriculumEngine';
import {
  getLanguageMeta,
  getTranslatedVocabList,
  isRtlLanguage,
  SUPPORT_LANGUAGES,
  translateQuestionPrompt,
} from '../data/translations';
import { evaluateEarnedBadges, BADGE_CATALOG } from '../data/badges';
import { VisualAidRenderer } from './visuals/VisualAidRenderer';
import { useReadAloud } from '../hooks/useReadAloud';

interface PracticeStudioProps {
  pupil: PupilProfile;
  source: 'classroom' | 'home';
  cloudSynced: boolean;
  onPracticeStarted: () => void;
  onUpdatePupil: (
    updated: PupilProfile,
    logEntry?: Omit<PracticeLogEntry, 'id' | 'createdAt'>
  ) => Promise<void> | void;
  onChangeYearGroup: (year: YearGroup) => void;
  onChangeLanguage: (lang: LanguageCode) => void;
}

const QUESTIONS_PER_ROUND = 6;
const STRAND_ORDER: StrandId[] = ['number', 'measures', 'shape_space', 'handling_data', 'mixed'];

export const PracticeStudio: React.FC<PracticeStudioProps> = ({
  pupil,
  source,
  cloudSynced,
  onPracticeStarted,
  onUpdatePupil,
  onChangeYearGroup,
  onChangeLanguage,
}) => {
  const [activeStrand, setActiveStrand] = useState<StrandId | null>(null);
  const [currentLevel, setCurrentLevel] = useState<DifficultyLevel>(1);
  const [question, setQuestion] = useState<MathQuestion | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [inputMode, setInputMode] = useState<'choices' | 'keypad'>('choices');
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    levelChange: 'up' | 'down' | null;
    starsGained: number;
  } | null>(null);

  // Adaptive tracking within the round
  const [consecutiveRight, setConsecutiveRight] = useState(0);
  const [consecutiveWrong, setConsecutiveWrong] = useState(0);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [roundStars, setRoundStars] = useState(0);
  const [roundComplete, setRoundComplete] = useState(false);
  const [newlyEarnedBadgeIds, setNewlyEarnedBadgeIds] = useState<string[]>([]);
  const [savingRound, setSavingRound] = useState(false);

  const tts = useReadAloud();
  const prevQuestionIdRef = useRef<string | null>(null);

  // Auto-read when a new question loads if Auto-Read is enabled
  useEffect(() => {
    if (question && tts.autoRead && prevQuestionIdRef.current !== question.id) {
      prevQuestionIdRef.current = question.id;
      tts.speak(question.promptEn);
    }
  }, [question, tts.autoRead, tts.speak]);

  // Stop speech when leaving practice
  useEffect(() => {
    return () => {
      tts.stop();
    };
  }, [tts.stop]);

  const getStartingLevelForStrand = (strand: StrandId): DifficultyLevel => {
    if (strand === 'mixed') {
      const avg = Math.round(
        (pupil.adaptiveLevels.number +
          pupil.adaptiveLevels.measures +
          pupil.adaptiveLevels.shape_space +
          pupil.adaptiveLevels.handling_data) /
          4
      );
      return Math.min(5, Math.max(1, avg)) as DifficultyLevel;
    }
    return pupil.adaptiveLevels[strand] || 1;
  };

  const startRound = (strand: StrandId, overrideLevel?: DifficultyLevel) => {
    // Automatically lock Teacher Hub when a child starts practising
    onPracticeStarted();

    const startLevel = overrideLevel ?? getStartingLevelForStrand(strand);
    const firstQ = generateQuestion(pupil.yearGroup, strand, startLevel);

    setActiveStrand(strand);
    setCurrentLevel(startLevel);
    setQuestion(firstQ);
    setQuestionIndex(0);
    setSelectedOption(null);
    setTypedInput('');
    setInputMode('choices');
    setShowHint(false);
    setFeedback(null);
    setConsecutiveRight(0);
    setConsecutiveWrong(0);
    setRoundCorrect(0);
    setRoundStars(0);
    setRoundComplete(false);
    setNewlyEarnedBadgeIds([]);
  };

  const evaluateSubmission = (submittedValue: string) => {
    if (!question || feedback || !activeStrand) return;

    const normalisedSubmit = submittedValue.trim().toLowerCase();
    const normalisedCorrect = question.correctAnswer.trim().toLowerCase();
    const numericMatch =
      question.numericAnswer !== undefined &&
      normalisedSubmit.replace(/[^0-9.\-]/g, '') === String(question.numericAnswer);
    const isCorrect = normalisedSubmit === normalisedCorrect || numericMatch;

    setSelectedOption(submittedValue);

    let nextConsecRight = isCorrect ? consecutiveRight + 1 : 0;
    let nextConsecWrong = !isCorrect ? consecutiveWrong + 1 : 0;
    let nextLevel: DifficultyLevel = currentLevel;
    let levelChange: 'up' | 'down' | null = null;

    if (nextConsecRight >= 2 && currentLevel < 5) {
      nextLevel = (currentLevel + 1) as DifficultyLevel;
      levelChange = 'up';
      nextConsecRight = 0;
    } else if (nextConsecWrong >= 2 && currentLevel > 1) {
      nextLevel = (currentLevel - 1) as DifficultyLevel;
      levelChange = 'down';
      nextConsecWrong = 0;
    }

    const starsGained = isCorrect ? (showHint ? 1 : nextConsecRight >= 2 || levelChange === 'up' ? 3 : 2) : 0;
    const nextStreak = isCorrect ? pupil.currentStreak + 1 : 0;
    const nextBestStreak = Math.max(pupil.bestStreak, nextStreak);
    const coreStrand: CoreStrandId = question.strand;

    const currentMastery = pupil.strandMastery[coreStrand] || 0;
    const masteryDelta = isCorrect ? Math.max(4, 10 - Math.floor(currentMastery / 20)) : -3;
    const nextMastery = Math.min(100, Math.max(0, currentMastery + masteryDelta));

    const prevUnlocked = pupil.unlockedLevels[coreStrand] || 1;
    const nextUnlocked = Math.max(prevUnlocked, nextLevel) as DifficultyLevel;

    const updatedPupilBase: PupilProfile = {
      ...pupil,
      totalStars: pupil.totalStars + starsGained,
      currentStreak: nextStreak,
      bestStreak: nextBestStreak,
      totalAttempted: pupil.totalAttempted + 1,
      totalCorrect: pupil.totalCorrect + (isCorrect ? 1 : 0),
      unlockedLevels: {
        ...pupil.unlockedLevels,
        [coreStrand]: nextUnlocked,
      },
      adaptiveLevels: {
        ...pupil.adaptiveLevels,
        [coreStrand]: nextLevel,
      },
      strandMastery: {
        ...pupil.strandMastery,
        [coreStrand]: nextMastery,
      },
      lastPractisedAt: new Date().toISOString(),
    };

    const nextBadges = evaluateEarnedBadges(updatedPupilBase, {
      isHomeSession: source === 'home',
    });
    const earnedNow = nextBadges.filter((id) => !(pupil.badges || []).includes(id));
    if (earnedNow.length > 0) {
      setNewlyEarnedBadgeIds((prev) => Array.from(new Set([...prev, ...earnedNow])));
    }

    const updatedPupil: PupilProfile = {
      ...updatedPupilBase,
      badges: nextBadges,
    };

    const message = buildPersonalisedFeedback(
      pupil.firstName,
      isCorrect,
      nextStreak,
      question,
      levelChange
    );

    setConsecutiveRight(nextConsecRight);
    setConsecutiveWrong(nextConsecWrong);
    setCurrentLevel(nextLevel);
    if (isCorrect) setRoundCorrect((c) => c + 1);
    setRoundStars((s) => s + starsGained);
    setFeedback({ isCorrect, message, levelChange, starsGained });

    const isLastQuestion = questionIndex + 1 >= QUESTIONS_PER_ROUND;
    if (isLastQuestion) {
      const finalCorrect = roundCorrect + (isCorrect ? 1 : 0);
      const finalStars = roundStars + starsGained;
      setSavingRound(true);
      Promise.resolve(
        onUpdatePupil(updatedPupil, {
          pupilId: pupil.id,
          teacherId: pupil.teacherId,
          strand: activeStrand,
          yearGroup: pupil.yearGroup,
          levelReached: nextLevel,
          questionsAttempted: QUESTIONS_PER_ROUND,
          questionsCorrect: finalCorrect,
          starsEarned: finalStars,
          source,
          languageUsed: pupil.preferredLanguage,
          completedAtIso: new Date().toISOString(),
        })
      ).finally(() => setSavingRound(false));
    } else {
      onUpdatePupil(updatedPupil);
    }
  };

  const handleNextQuestion = () => {
    if (!activeStrand) return;
    tts.stop();
    if (questionIndex + 1 >= QUESTIONS_PER_ROUND) {
      setRoundComplete(true);
      return;
    }
    const nextQ = generateQuestion(pupil.yearGroup, activeStrand, currentLevel);
    setQuestion(nextQ);
    setQuestionIndex((i) => i + 1);
    setSelectedOption(null);
    setTypedInput('');
    setShowHint(false);
    setFeedback(null);
  };

  /* ==========================================================================
     VIEW 1: STRAND & YEAR GROUP SELECTOR (HOME OF PRACTICE STUDIO)
     ========================================================================== */
  if (!activeStrand || !question) {
    const selectedLangMeta = getLanguageMeta(pupil.preferredLanguage);
    return (
      <div className="space-y-8">
        {/* Welcome & Year Group Bar */}
        <section className="bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-6 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#526058]">
                Northern Ireland Primary Curriculum · {pupil.yearGroup} ({YEAR_GROUPS.find((y) => y.id === pupil.yearGroup)?.stage})
              </p>
              <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-[#1C2621] tracking-tight text-balance">
                Ready for maths practice, {pupil.firstName}?
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#526058] tabular-nums">
                <span>{pupil.totalStars} stars earned</span>
                <span aria-hidden="true">·</span>
                <span>Current streak: {pupil.currentStreak}</span>
                <span aria-hidden="true">·</span>
                <span>{pupil.badges.length} of {BADGE_CATALOG.length} badges</span>
                {selectedLangMeta && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Support language: {selectedLangMeta.nameEn} ({selectedLangMeta.nativeName})</span>
                  </>
                )}
              </div>
            </div>

            {/* Language Quick Selector */}
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-medium text-[#526058]">
                <Globe className="w-4 h-4 text-[#1B4332]" />
                <span className="sr-only">Side-by-side translation language</span>
                <select
                  value={pupil.preferredLanguage}
                  onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                  className="min-h-[44px] rounded-xl border border-[#DED7C6] bg-[#F7F4EC] px-3 py-2 text-sm font-medium text-[#1C2621] focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
                >
                  <option value="none">English only (No translation)</option>
                  <optgroup label="Featured Languages">
                    {SUPPORT_LANGUAGES.filter((l) => l.featured).map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.nameEn} — {l.nativeName}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Additional Classroom Languages">
                    {SUPPORT_LANGUAGES.filter((l) => !l.featured).map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.nameEn} — {l.nativeName}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
            </div>
          </div>

          {/* Interactive P1 - P7 Year Group Selector */}
          <div className="mt-6 pt-5 border-t border-[#EAE4D4]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#526058]">
                Select Year Group (Primary 1 – Primary 7)
              </span>
              <div
                className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F7F4EC] border border-[#DED7C6] rounded-xl"
                role="group"
                aria-label="Northern Ireland Year Group"
              >
                {YEAR_GROUPS.map((yg) => {
                  const active = pupil.yearGroup === yg.id;
                  return (
                    <button
                      key={yg.id}
                      onClick={() => onChangeYearGroup(yg.id)}
                      className={`min-h-[40px] min-w-[46px] px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#1B4332] text-[#FFFDF9] shadow-xs'
                          : 'text-[#526058] hover:text-[#1C2621] hover:bg-[#FFFDF9]'
                      }`}
                    >
                      {yg.id}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Four Strands + Mixed Challenge Grid */}
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-xl font-semibold text-[#1C2621]">Choose a Curriculum Strand</h2>
            <span className="text-xs text-[#526058]">5 adaptive difficulty levels · Visual aids included</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {STRAND_ORDER.map((strandId) => {
              const meta = STRAND_META[strandId];
              const isMixed = strandId === 'mixed';
              const mastery = isMixed
                ? Math.round(
                    (pupil.strandMastery.number +
                      pupil.strandMastery.measures +
                      pupil.strandMastery.shape_space +
                      pupil.strandMastery.handling_data) /
                      4
                  )
                : pupil.strandMastery[strandId];
              const adaptiveLevel = getStartingLevelForStrand(strandId);
              const unlockedMax = isMixed
                ? Math.max(...Object.values(pupil.unlockedLevels))
                : pupil.unlockedLevels[strandId];

              return (
                <div
                  key={strandId}
                  className={`flex flex-col justify-between rounded-2xl p-6 border transition-colors ${
                    isMixed
                      ? 'bg-[#1B4332] text-[#FFFDF9] border-[#1B4332]'
                      : 'bg-[#FFFDF9] text-[#1C2621] border-[#DED7C6] hover:border-[#1B4332]/50'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={isMixed ? 'text-[#E3D8BE]' : 'text-[#526058]'}>
                        {LEVEL_LABELS[adaptiveLevel]}
                      </span>
                      <span className={`font-mono font-semibold tabular-nums ${isMixed ? 'text-[#E3B963]' : 'text-[#1B4332]'}`}>
                        {mastery}% mastery
                      </span>
                    </div>

                    <h3 className="mt-2 text-xl font-semibold tracking-tight">{meta.label}</h3>
                    <p className={`mt-1.5 text-sm leading-relaxed ${isMixed ? 'text-[#D6E4DC]' : 'text-[#526058]'}`}>
                      {meta.description}
                    </p>
                    <p className={`mt-3 text-xs ${isMixed ? 'text-[#B5CEC0]' : 'text-[#6A7870]'}`}>
                      Visuals: {meta.visualSummary}
                    </p>

                    {/* Mastery Progress Bar */}
                    <div className={`mt-4 h-2 w-full rounded-full overflow-hidden ${isMixed ? 'bg-white/15' : 'bg-[#EAE4D4]'}`}>
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${isMixed ? 'bg-[#C59B43]' : 'bg-[#1B4332]'}`}
                        style={{ width: `${Math.max(4, mastery)}%` }}
                      />
                    </div>

                    {/* Unlockable Level Selector (1-5) */}
                    {!isMixed && (
                      <div className="mt-4 flex items-center gap-1.5">
                        {([1, 2, 3, 4, 5] as DifficultyLevel[]).map((lvl) => {
                          const unlocked = lvl <= unlockedMax;
                          return (
                            <button
                              key={lvl}
                              disabled={!unlocked}
                              onClick={() => startRound(strandId, lvl)}
                              title={unlocked ? `Start at Level ${lvl}` : `Unlock Level ${lvl} by practising`}
                              className={`min-h-[34px] flex-1 rounded-lg text-xs font-mono font-semibold flex items-center justify-center gap-1 border transition-colors ${
                                unlocked
                                  ? lvl === adaptiveLevel
                                    ? 'bg-[#EBF1EC] border-[#1B4332] text-[#1B4332] cursor-pointer'
                                    : 'bg-[#F7F4EC] border-[#DED7C6] text-[#1C2621] hover:border-[#1B4332] cursor-pointer'
                                  : 'bg-[#F7F4EC]/60 border-[#EAE4D4] text-[#9EA8A2] cursor-not-allowed'
                              }`}
                            >
                              {unlocked ? `L${lvl}` : <Lock className="w-3 h-3" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => startRound(strandId)}
                    className={`mt-5 w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      isMixed
                        ? 'bg-[#F7F4EC] text-[#1B4332] hover:bg-[#FFFDF9]'
                        : 'bg-[#1B4332] text-[#FFFDF9] hover:bg-[#143326]'
                    }`}
                  >
                    Start {meta.shortLabel} Practice
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  /* ==========================================================================
     VIEW 2: ROUND COMPLETE SUMMARY
     ========================================================================== */
  if (roundComplete) {
    const accuracy = Math.round((roundCorrect / QUESTIONS_PER_ROUND) * 100);
    const unlockedBadges = BADGE_CATALOG.filter((b) => newlyEarnedBadgeIds.includes(b.id));

    return (
      <div className="max-w-2xl mx-auto bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-6 sm:p-8">
        <p className="text-xs font-medium text-[#526058]">
          {STRAND_META[activeStrand].label} · {pupil.yearGroup} · {source === 'home' ? 'Home Practice' : 'Classroom Session'}
        </p>
        <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-[#1C2621]">
          Well done, {pupil.firstName}!
        </h2>
        <p className="mt-2 text-sm text-[#526058]">
          You completed {QUESTIONS_PER_ROUND} adaptive questions and finished at {LEVEL_LABELS[currentLevel]}.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-4 border-y border-[#EAE4D4] py-5 tabular-nums">
          <div>
            <div className="text-xs text-[#526058]">Accuracy</div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#1C2621]">
              {roundCorrect}/{QUESTIONS_PER_ROUND} ({accuracy}%)
            </div>
          </div>
          <div>
            <div className="text-xs text-[#526058]">Stars Earned</div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#A67C2E] flex items-center gap-1.5">
              <Star className="w-5 h-5 fill-[#C59B43] text-[#A67C2E]" />+{roundStars}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#526058]">Adaptive Level</div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#1B4332]">
              Level {currentLevel}
            </div>
          </div>
        </div>

        {unlockedBadges.length > 0 && (
          <div className="mt-6 rounded-xl bg-[#F6EFE0] border border-[#E2D0A4] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C2621]">
              <Award className="w-4 h-4 text-[#A67C2E]" />
              New Digital Badge{unlockedBadges.length > 1 ? 's' : ''} Unlocked
            </div>
            <div className="mt-2 space-y-1.5">
              {unlockedBadges.map((b) => (
                <div key={b.id} className="text-sm text-[#1C2621]">
                  <strong>{b.title}</strong> — {b.description}
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="mt-5 text-xs text-[#526058]">
          {savingRound
            ? 'Syncing session progress...'
            : cloudSynced
            ? source === 'home'
              ? 'Synced back to your teacher’s Teacher Hub via your Pupil Join Code.'
              : 'Progress logged and synced to Teacher Hub.'
            : 'Progress saved locally on this device.'}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={() => startRound(activeStrand, currentLevel)}
            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#1B4332] text-[#FFFDF9] text-sm font-semibold hover:bg-[#143326] transition-colors cursor-pointer"
          >
            Practise Another Round
          </button>
          <button
            onClick={() => {
              setActiveStrand(null);
              setQuestion(null);
            }}
            className="min-h-[48px] px-5 py-2.5 rounded-xl border border-[#DED7C6] bg-[#F7F4EC] text-[#1C2621] text-sm font-semibold hover:bg-[#EFE9DA] transition-colors cursor-pointer"
          >
            Choose Another Strand
          </button>
        </div>
      </div>
    );
  }

  /* ==========================================================================
     VIEW 3: ACTIVE INTERACTIVE QUESTION WORKSPACE
     ========================================================================== */
  const translatedPrompt = translateQuestionPrompt(
    pupil.preferredLanguage,
    question.translationTemplateKey,
    question.translationParams
  );
  const vocabPairs = getTranslatedVocabList(pupil.preferredLanguage, question.vocabKeys);
  const langMeta = getLanguageMeta(pupil.preferredLanguage);
  const rtl = isRtlLanguage(pupil.preferredLanguage);

  return (
    <div className="space-y-5">
      {/* Top Practice Utility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              tts.stop();
              setActiveStrand(null);
              setQuestion(null);
            }}
            className="min-h-[42px] px-3 py-1.5 rounded-xl border border-[#DED7C6] bg-[#FFFDF9] text-sm font-medium text-[#1C2621] hover:bg-[#F7F4EC] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Strands
          </button>
          <div className="text-xs sm:text-sm text-[#526058] tabular-nums">
            <span className="font-semibold text-[#1C2621]">{STRAND_META[activeStrand].label}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{pupil.yearGroup}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{LEVEL_LABELS[currentLevel]}</span>
          </div>
        </div>

        {/* Progress Counter & Stars */}
        <div className="flex items-center gap-4 text-sm font-mono tabular-nums text-[#1C2621]">
          <span>
            Q {questionIndex + 1}/{QUESTIONS_PER_ROUND}
          </span>
          <span className="inline-flex items-center gap-1 text-[#A67C2E] font-semibold">
            <Star className="w-4 h-4 fill-[#C59B43] text-[#A67C2E]" />
            {pupil.totalStars}
          </span>
        </div>
      </div>

      {/* Round Progress Strip */}
      <div className="grid grid-cols-6 gap-1.5" aria-label={`Question ${questionIndex + 1} of ${QUESTIONS_PER_ROUND}`}>
        {Array.from({ length: QUESTIONS_PER_ROUND }, (_, idx) => (
          <div
            key={idx}
            className={`h-2 rounded-full transition-colors ${
              idx < questionIndex
                ? 'bg-[#1B4332]'
                : idx === questionIndex
                ? 'bg-[#C59B43]'
                : 'bg-[#DED7C6]'
            }`}
          />
        ))}
      </div>

      {/* Read-Aloud (UK English) & Translation Support Bar */}
      <div className="bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {tts.supported && (
            <>
              <button
                onClick={() => (tts.isSpeaking ? tts.stop() : tts.speak(question.promptEn))}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  tts.isSpeaking
                    ? 'bg-[#A67C2E] text-[#FFFDF9]'
                    : 'bg-[#1B4332] text-[#FFFDF9] hover:bg-[#143326]'
                }`}
              >
                {tts.isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {tts.isSpeaking ? 'Stop Reading' : 'Read Aloud (UK)'}
              </button>

              <div className="inline-flex items-center p-1 rounded-xl bg-[#F7F4EC] border border-[#DED7C6]">
                <button
                  onClick={() => tts.setSpeed('normal')}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    tts.speed === 'normal' ? 'bg-[#FFFDF9] text-[#1B4332] shadow-xs' : 'text-[#526058]'
                  }`}
                >
                  Normal
                </button>
                <button
                  onClick={() => tts.setSpeed('slow')}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    tts.speed === 'slow' ? 'bg-[#FFFDF9] text-[#1B4332] shadow-xs' : 'text-[#526058]'
                  }`}
                >
                  Slow
                </button>
              </div>

              <button
                onClick={() => tts.setAutoRead((a) => !a)}
                className={`min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  tts.autoRead
                    ? 'bg-[#EBF1EC] border-[#1B4332] text-[#1B4332]'
                    : 'bg-[#FFFDF9] border-[#DED7C6] text-[#526058] hover:text-[#1C2621]'
                }`}
              >
                Auto-Read: {tts.autoRead ? 'On' : 'Off'}
              </button>
            </>
          )}
        </div>

        {/* Translation Selector */}
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#1B4332] shrink-0" />
          <select
            aria-label="Choose translation language"
            value={pupil.preferredLanguage}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
            className="min-h-[42px] rounded-xl border border-[#DED7C6] bg-[#F7F4EC] px-3 py-1.5 text-xs font-semibold text-[#1C2621] focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
          >
            <option value="none">Translation: Off</option>
            <optgroup label="Featured">
              {SUPPORT_LANGUAGES.filter((l) => l.featured).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nameEn} ({l.nativeName})
                </option>
              ))}
            </optgroup>
            <optgroup label="More Languages">
              {SUPPORT_LANGUAGES.filter((l) => !l.featured).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nameEn} ({l.nativeName})
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      {/* Main Two-Zone Question & Visual Stage */}
      <div className="bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-5 sm:p-7 space-y-6">
        {/* Question Prompt (Side-by-Side if language active) */}
        <div className={translatedPrompt ? 'grid grid-cols-1 md:grid-cols-2 gap-5 items-start' : ''}>
          <div>
            <p className="text-xs font-medium text-[#526058]">{question.conceptTag}</p>
            <h2 className="mt-1.5 text-xl sm:text-2xl font-semibold text-[#1C2621] leading-snug">
              {question.promptEn}
            </h2>
          </div>

          {translatedPrompt && langMeta && (
            <div
              dir={rtl ? 'rtl' : 'ltr'}
              className="rounded-xl bg-[#F7F4EC] border border-[#EAE4D4] p-4"
            >
              <p className="text-xs font-medium text-[#526058]">
                {langMeta.nameEn} · {langMeta.nativeName}
              </p>
              <p className="mt-1 text-base sm:text-lg font-medium text-[#1C2621] leading-snug">
                {translatedPrompt}
              </p>
            </div>
          )}
        </div>

        {/* Key Maths Vocabulary Strip (when translation active) */}
        {vocabPairs.length > 0 && langMeta && (
          <div className="pt-3 border-t border-[#EAE4D4]">
            <div className="text-xs font-semibold text-[#526058] mb-2">
              Key Maths Vocabulary (English / {langMeta.nameEn})
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {vocabPairs.map((pair) => (
                <div
                  key={pair.key}
                  className="rounded-lg bg-[#F7F4EC] px-3 py-2 text-xs border border-[#EAE4D4]"
                >
                  <div className="text-[#526058]">{pair.en}</div>
                  <div
                    dir={rtl ? 'rtl' : 'ltr'}
                    className="mt-0.5 font-semibold text-[#1B4332]"
                  >
                    {pair.translated}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Interactive Visual Aid Stage */}
        <div className="rounded-xl bg-[#F7F4EC]/70 border border-[#EAE4D4] p-4 sm:p-6 min-h-[168px] flex items-center justify-center">
          <VisualAidRenderer visual={question.visualAid} />
        </div>

        {/* Hint & Input Mode Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => {
              setShowHint((h) => !h);
              if (!showHint && tts.autoRead) tts.speak(question.hintEn);
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-[#1B4332] hover:bg-[#EBF1EC] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            {showHint ? 'Hide Visual Hint' : 'Need a Hint?'}
          </button>

          {question.numericAnswer !== undefined && !feedback && (
            <button
              onClick={() => setInputMode((m) => (m === 'choices' ? 'keypad' : 'choices'))}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-[#526058] hover:text-[#1C2621] hover:bg-[#F7F4EC] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {inputMode === 'choices' ? (
                <>
                  <Keyboard className="w-4 h-4" />
                  Type Answer
                </>
              ) : (
                <>
                  <LayoutGrid className="w-4 h-4" />
                  Show 4 Choices
                </>
              )}
            </button>
          )}
        </div>

        {showHint && (
          <div className="rounded-xl bg-[#F6EFE0] border border-[#E2D0A4] px-4 py-3 text-sm text-[#1C2621] flex items-start justify-between gap-3">
            <span>
              <strong>Hint:</strong> {question.hintEn}
            </span>
            {tts.supported && (
              <button
                onClick={() => tts.speak(question.hintEn)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#1B4332] hover:bg-[#EBDDB8] shrink-0 cursor-pointer"
                aria-label="Read hint aloud"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Answer Deck: 4 Tactile Choices OR Direct Numeric Keypad */}
        {inputMode === 'choices' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {question.options.map((opt) => {
              const isSelected = selectedOption === opt;
              const isCorrectChoice = opt === question.correctAnswer;
              let btnStyle =
                'bg-[#FFFDF9] border-[#DED7C6] text-[#1C2621] hover:border-[#1B4332] hover:bg-[#EBF1EC]/50';

              if (feedback) {
                if (isCorrectChoice) {
                  btnStyle = 'bg-[#EBF1EC] border-[#1B4332] text-[#1B4332] ring-1 ring-[#1B4332]';
                } else if (isSelected && !feedback.isCorrect) {
                  btnStyle = 'bg-[#FDF2F2] border-[#B91C1C] text-[#991B1B]';
                } else {
                  btnStyle = 'bg-[#F7F4EC]/50 border-[#EAE4D4] text-[#8A948E]';
                }
              }

              return (
                <button
                  key={opt}
                  disabled={!!feedback}
                  onClick={() => evaluateSubmission(opt)}
                  className={`min-h-[58px] px-5 py-3.5 rounded-xl border text-base sm:text-lg font-semibold font-mono tabular-nums flex items-center justify-between gap-3 transition-colors ${btnStyle} ${
                    !feedback ? 'cursor-pointer active:scale-[0.99]' : 'cursor-default'
                  }`}
                >
                  <span>{opt}</span>
                  {feedback && isCorrectChoice && (
                    <span className="inline-flex items-center gap-1 text-xs font-sans font-semibold text-[#1B4332]">
                      <CheckCircle2 className="w-5 h-5" /> Correct
                    </span>
                  )}
                  {feedback && isSelected && !feedback.isCorrect && (
                    <span className="inline-flex items-center gap-1 text-xs font-sans font-semibold text-[#B91C1C]">
                      <XCircle className="w-5 h-5" /> Try again next time
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (typedInput.trim()) evaluateSubmission(typedInput);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="flex-1 flex items-center rounded-xl border border-[#DED7C6] bg-[#FFFDF9] px-4 focus-within:ring-2 focus-within:ring-[#1B4332]">
              <input
                type="text"
                inputMode="decimal"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="Type your answer..."
                disabled={!!feedback}
                className="w-full min-h-[54px] bg-transparent text-lg font-mono font-semibold text-[#1C2621] focus:outline-none"
              />
              {question.unitSuffix && (
                <span className="text-sm font-mono font-semibold text-[#526058]">
                  {question.unitSuffix}
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={!typedInput.trim() || !!feedback}
              className="min-h-[54px] px-7 rounded-xl bg-[#1B4332] text-[#FFFDF9] text-sm font-semibold hover:bg-[#143326] disabled:opacity-50 cursor-pointer"
            >
              Check Answer
            </button>
          </form>
        )}

        {/* Personalised Feedback & Next Question Action */}
        {feedback && (
          <div
            role="status"
            className={`rounded-xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              feedback.isCorrect
                ? 'bg-[#EBF1EC] border-[#1B4332]/30 text-[#1C2621]'
                : 'bg-[#FDF6EC] border-[#C59B43]/50 text-[#1C2621]'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {feedback.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-[#1B4332]" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#B45309]" />
                )}
                <span>{feedback.isCorrect ? 'Correct Answer' : `Answer: ${question.correctAnswer}`}</span>
                {feedback.starsGained > 0 && (
                  <span className="font-mono text-xs text-[#A67C2E]">
                    · +{feedback.starsGained} {feedback.starsGained === 1 ? 'star' : 'stars'}
                  </span>
                )}
                {feedback.levelChange === 'up' && (
                  <span className="inline-flex items-center gap-1 text-xs text-[#1B4332]">
                    <Sparkles className="w-3.5 h-3.5" /> Level Up → Level {currentLevel}
                  </span>
                )}
              </div>
              <p className="text-sm text-[#314138] leading-relaxed">{feedback.message}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {tts.supported && (
                <button
                  onClick={() => tts.speak(feedback.message)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[#1B4332]/20 bg-[#FFFDF9] text-[#1B4332] flex items-center justify-center hover:bg-[#F7F4EC] cursor-pointer"
                  aria-label="Read feedback aloud"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={handleNextQuestion}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1B4332] text-[#FFFDF9] text-sm font-semibold hover:bg-[#143326] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {questionIndex + 1 >= QUESTIONS_PER_ROUND ? 'Finish Round' : 'Next Question'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
