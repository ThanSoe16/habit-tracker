import type { Exercise } from '../store/model';

export const shoulderGroups = {
  'Front Delts': 'Anterior Deltoids',
  'Side Delts': 'Lateral Deltoids',
  'Rear Delts': 'Posterior Deltoids',
  'Upper Traps': 'Upper Trapezius',
} as const;

export type ShoulderGroup = keyof typeof shoulderGroups;

function shoulder(
  group: Exclude<ShoulderGroup, 'Upper Traps'>,
  name: string,
  equipment: string,
  steps: string[],
  existing?: { id: string; image: string; reps: string; sets?: number },
) {
  const slug = name.toLowerCase().replaceAll(' ', '-');
  return {
    id: existing?.id ?? `ex-${slug}`,
    name,
    category: 'Shoulders' as const,
    defaultSets: existing?.sets ?? 3,
    defaultReps: existing?.reps ?? (name.includes('Press') ? '8-12' : '12-15'),
    imageUrl: existing ? `/work-out/${existing.image}.png` : `/work-out/additions/${slug}.webp`,
    targetMuscles: [shoulderGroups[group]],
    equipment,
    steps,
    group,
  };
}

export const shoulderExercises = [
  shoulder('Front Delts', 'Barbell Overhead Press', 'Barbell and rack', [
    'Unrack the bar at your upper chest with your hands just outside shoulder width.',
    'Brace your torso and move your chin back slightly as you press the bar up.',
    'Finish with the bar over your midfoot, then lower it slowly to your upper chest.',
  ]),
  shoulder(
    'Front Delts',
    'Dumbbell Shoulder Press',
    'Dumbbells and bench',
    [
      'Sit upright with a dumbbell at each shoulder and wrists above elbows.',
      'Press both weights overhead without arching your back.',
      'Lower evenly until the weights return to shoulder level.',
    ],
    { id: 'ex-16', image: 'shoulders/shoulder-press', sets: 4, reps: '8-12' },
  ),
  shoulder('Front Delts', 'Arnold Press', 'Dumbbells and bench', [
    'Sit tall holding the dumbbells in front of your shoulders with palms facing you.',
    'Open your elbows and rotate your palms forward as you press overhead.',
    'Reverse the rotation slowly to return to the starting position.',
  ]),
  shoulder('Front Delts', 'Smith Machine Shoulder Press', 'Smith machine and upright bench', [
    'Set the safety stops and position the bench so the bar clears your face.',
    'Unhook the bar with an overhand grip and press it straight up along the rails.',
    'Lower under control to a comfortable depth in front of your head. Rerack after the set.',
  ]),
  shoulder('Front Delts', 'Machine Shoulder Press', 'Shoulder press machine', [
    'Adjust the seat so the handles start near shoulder height.',
    'Keep your back on the pad and press the handles upward evenly.',
    'Lower until your elbows return to the starting angle without dropping the stack.',
  ]),
  shoulder(
    'Front Delts',
    'Dumbbell Front Raise',
    'Dumbbells',
    [
      'Stand tall with a dumbbell in each hand in front of your thighs.',
      'Raise one weight forward to shoulder height with a slight bend in your elbow.',
      'Lower slowly and alternate arms without rocking your torso.',
    ],
    { id: 'ex-19', image: 'shoulders/front-dumbbell-raise', reps: '12' },
  ),
  shoulder('Front Delts', 'Cable Front Raise', 'Low pulley and straight bar', [
    'Face away from the low pulley with the cable passing between your legs.',
    'Hold the bar in front of your thighs and lift forward to shoulder height.',
    'Lower the bar slowly while keeping the cable taut.',
  ]),
  shoulder('Front Delts', 'Plate Front Raise', 'Weight plate', [
    'Grip the sides of a plate with both hands in front of your thighs.',
    'Keeping your ribs down, lift the plate forward to shoulder level.',
    'Pause briefly, then lower without swinging.',
  ]),
  shoulder(
    'Side Delts',
    'Dumbbell Lateral Raise',
    'Dumbbells',
    [
      'Stand with a dumbbell beside each thigh and elbows slightly bent.',
      'Lift both arms out and slightly forward to shoulder level.',
      'Lower the dumbbells steadily without shrugging.',
    ],
    { id: 'ex-17', image: 'shoulders/lateral-raises', sets: 4, reps: '12-15' },
  ),
  shoulder('Side Delts', 'Cable Lateral Raise', 'Two low cable pulleys', [
    'Stand between low pulleys and take the opposite handle in each hand.',
    'Raise both arms out to the sides with a soft bend at the elbows.',
    'Pause around shoulder height and return slowly against the cable tension.',
  ]),
  shoulder('Side Delts', 'Machine Lateral Raise', 'Lateral raise machine', [
    'Adjust the seat so your shoulders align with the pivots and your upper arms contact the pads.',
    'Press the pads outward with your upper arms to shoulder height.',
    'Lower the pads slowly while keeping your torso still.',
  ]),
  shoulder('Side Delts', 'Seated Dumbbell Lateral Raise', 'Dumbbells and flat bench', [
    'Sit tall with feet planted and the weights hanging outside your thighs.',
    'Lead with your elbows as you lift the dumbbells out to the sides.',
    'Lower from shoulder level without rocking on the bench.',
  ]),
  shoulder('Side Delts', 'Leaning Cable Lateral Raise', 'Low pulley and handle', [
    'Stand beside the pulley, grip the post for support and hold the handle in the outside hand.',
    'Lean slightly away from the post and raise the working arm out to the side.',
    'Lower slowly while holding the lean, then switch sides.',
  ]),
  shoulder('Side Delts', 'Single-Arm Lateral Raise', 'One dumbbell', [
    'Stand with one dumbbell beside your thigh and the other hand on your hip.',
    'Lift the weight sideways to shoulder level, keeping both shoulders level.',
    'Lower without leaning and repeat on the other side.',
  ]),
  shoulder('Side Delts', 'Upright Row', 'Barbell', [
    'Hold a light bar in front of your thighs with a wide overhand grip.',
    'Guide your elbows out and up, keeping the bar close and elbows below shoulder level.',
    'Stop within a comfortable range and lower the bar slowly.',
  ]),
  shoulder('Rear Delts', 'Reverse Pec Deck Fly', 'Reverse pec deck machine', [
    'Face the pad and adjust the seat so the handles are level with your shoulders.',
    'Rest your chest against the pad and sweep the handles apart with soft elbows.',
    'Return the handles toward each other without letting the stack drop.',
  ]),
  shoulder(
    'Rear Delts',
    'Bent-Over Dumbbell Reverse Fly',
    'Dumbbells',
    [
      'Hinge at your hips with a neutral spine and let the dumbbells hang below your chest.',
      'Spread your arms wide with slightly bent elbows until they align with your torso.',
      'Lower slowly while holding the hip hinge.',
    ],
    { id: 'ex-41', image: 'back/reverse-fly', reps: '12-15' },
  ),
  shoulder('Rear Delts', 'Cable Reverse Fly', 'Dual cable station', [
    'Set both pulleys at shoulder height and take the opposite handle in each hand.',
    'Pull the crossed cables apart in a wide arc with elbows slightly bent.',
    'Bring your hands back together slowly without leaning backward.',
  ]),
  shoulder(
    'Rear Delts',
    'Face Pull',
    'Cable machine and rope',
    [
      'Face the pulley with the rope set at face height and step back to take up slack.',
      'Draw the rope toward your face, separating the ends toward your temples.',
      'Extend your arms slowly while keeping your torso upright.',
    ],
    { id: 'ex-18', image: 'back/face-pulls', reps: '15' },
  ),
  shoulder('Rear Delts', 'Incline Dumbbell Reverse Fly', 'Incline bench and dumbbells', [
    'Lie chest down on an incline bench with your feet planted and arms hanging.',
    'Lift the dumbbells out to the sides while keeping your chest supported.',
    'Lower in a wide arc without changing the bend in your elbows.',
  ]),
  shoulder('Rear Delts', 'Rear Delt Row', 'Dumbbells', [
    'Hinge forward with a flat back and let the weights hang below your shoulders.',
    'Row toward your upper ribs with elbows flared out and forearms vertical.',
    'Pause with upper arms aligned with your torso, then straighten your arms slowly.',
  ]),
];

const groups = new Map<string, ShoulderGroup>(shoulderExercises.map((ex) => [ex.id, ex.group]));
for (const id of [
  'ex-dumbbell-shrug',
  'ex-barbell-shrug',
  'ex-cable-shrug',
  'ex-smith-machine-shrug',
]) {
  groups.set(id, 'Upper Traps');
}

export function shoulderGroup(exercise: Exercise) {
  return groups.get(exercise.id);
}

export function matchesShoulderGroup(exercise: Exercise, selected: ShoulderGroup | null) {
  const group = shoulderGroup(exercise);
  return selected ? group === selected : exercise.category === 'Shoulders' || !!group;
}
