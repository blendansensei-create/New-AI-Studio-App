import { BadgeDefinition, PupilProfile } from '../types/maths';

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    id: 'first_steps',
    title: 'First Steps',
    description: 'Complete your first maths question',
    tier: 'bronze',
    category: 'milestone',
  },
  {
    id: 'streak_five',
    title: 'Five in a Row',
    description: 'Answer 5 questions accurately without a miss',
    tier: 'silver',
    category: 'streak',
  },
  {
    id: 'streak_ten',
    title: 'Tenfold Focus',
    description: 'Reach a streak of 10 accurate answers',
    tier: 'gold',
    category: 'streak',
  },
  {
    id: 'star_collector_25',
    title: 'Rising Scholar',
    description: 'Earn 25 stars across your practice sessions',
    tier: 'bronze',
    category: 'milestone',
  },
  {
    id: 'star_collector_100',
    title: 'Centurion of Stars',
    description: 'Earn 100 stars across Northern Ireland maths strands',
    tier: 'gold',
    category: 'milestone',
  },
  {
    id: 'number_navigator',
    title: 'Number Navigator',
    description: 'Reach 70% mastery in the Number strand',
    tier: 'emerald',
    category: 'strand',
  },
  {
    id: 'measures_steward',
    title: 'Time & Coin Keeper',
    description: 'Reach 70% mastery in the Measures strand',
    tier: 'emerald',
    category: 'strand',
  },
  {
    id: 'shape_architect',
    title: 'Shape Architect',
    description: 'Reach 70% mastery in Shape & Space',
    tier: 'emerald',
    category: 'strand',
  },
  {
    id: 'data_analyst',
    title: 'Data Detective',
    description: 'Reach 70% mastery in Handling Data',
    tier: 'emerald',
    category: 'strand',
  },
  {
    id: 'level_three_unlocked',
    title: 'Confident Climber',
    description: 'Unlock adaptive Level 3 in any strand',
    tier: 'silver',
    category: 'milestone',
  },
  {
    id: 'level_five_master',
    title: "St. Kieran's Laureate",
    description: 'Unlock adaptive Level 5 Mastery in any strand',
    tier: 'gold',
    category: 'milestone',
  },
  {
    id: 'home_scholar',
    title: 'Home Practice Link',
    description: 'Complete a linked home practice session',
    tier: 'silver',
    category: 'support',
  },
];

export function evaluateEarnedBadges(
  pupil: PupilProfile,
  extra?: { isHomeSession?: boolean }
): string[] {
  const earned = new Set<string>(pupil.badges || []);

  if (pupil.totalAttempted >= 1) earned.add('first_steps');
  if (pupil.bestStreak >= 5 || pupil.currentStreak >= 5) earned.add('streak_five');
  if (pupil.bestStreak >= 10 || pupil.currentStreak >= 10) earned.add('streak_ten');
  if (pupil.totalStars >= 25) earned.add('star_collector_25');
  if (pupil.totalStars >= 100) earned.add('star_collector_100');

  if (pupil.strandMastery.number >= 70) earned.add('number_navigator');
  if (pupil.strandMastery.measures >= 70) earned.add('measures_steward');
  if (pupil.strandMastery.shape_space >= 70) earned.add('shape_architect');
  if (pupil.strandMastery.handling_data >= 70) earned.add('data_analyst');

  const levels = Object.values(pupil.unlockedLevels);
  if (levels.some((l) => l >= 3)) earned.add('level_three_unlocked');
  if (levels.some((l) => l >= 5)) earned.add('level_five_master');

  if (extra?.isHomeSession) earned.add('home_scholar');

  // Keep strictly bounded to <= 20 entries per Firestore security rules
  return Array.from(earned).slice(0, 20);
}
