import type { Exercise } from '../store/model';

export const armGroups = ['Forearms', 'Biceps', 'Triceps'] as const;
type ArmGroup = (typeof armGroups)[number];

const groups = new Map<string, ArmGroup>([
  ['ex-43', 'Forearms'],
  ['ex-44', 'Forearms'],
  ['ex-45', 'Forearms'],
  ['ex-barbell-wrist-curl', 'Forearms'],
  ['ex-reverse-barbell-wrist-curl', 'Forearms'],
  ['ex-behind-the-back-wrist-curl', 'Forearms'],
  ['ex-plate-pinch-hold', 'Forearms'],
  ['ex-hand-gripper', 'Forearms'],
  ['ex-farmers-walk', 'Forearms'],
  ['ex-22', 'Biceps'],
  ['ex-23', 'Biceps'],
  ['ex-dumbbell-bicep-curl', 'Biceps'],
  ['ex-concentration-curl', 'Biceps'],
  ['ex-overhead-rope-extension', 'Triceps'],
  ['ex-20', 'Triceps'],
  ['ex-21', 'Triceps'],
  ['ex-dumbbell-skullcrusher', 'Triceps'],
  ['ex-dumbbell-triceps-kickback', 'Triceps'],
  ['ex-close-grip-bench-press', 'Triceps'],
  ['ex-bench-dips', 'Triceps'],
]);

export function armGroup(exercise: Exercise): ArmGroup | undefined {
  if (exercise.category !== 'Arms') return;
  const group = groups.get(exercise.id);
  if (group) return group;
  // Match named variations and custom exercises, checking wrist curls before general curls.
  if (/forearm|wrist|reverse curl|gripper|pinch/i.test(exercise.name)) return 'Forearms';
  if (/tricep|pushdown|skull ?crusher|kickback|dips?/i.test(exercise.name)) return 'Triceps';
  if (/bicep|curl/i.test(exercise.name)) return 'Biceps';
}
