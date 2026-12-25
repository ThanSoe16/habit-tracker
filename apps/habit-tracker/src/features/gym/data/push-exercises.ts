import type { Exercise } from '../store/model';
import type { ExerciseGuide } from '@/utils/exercise-guide-data';

type PushExercise = Exercise & Pick<ExerciseGuide, 'targetMuscles' | 'equipment' | 'steps'>;

function movement(
  muscle: 'Triceps' | 'Chest',
  name: string,
  equipment: string,
  steps: string[],
  reps = '10-12',
): PushExercise {
  const slug = name.toLowerCase().replaceAll(' ', '-');
  return {
    id: `ex-${slug}`,
    name,
    category: muscle === 'Triceps' ? 'Arms' : 'Chest',
    defaultSets: 3,
    defaultReps: reps,
    imageUrl: `/work-out/additions/${slug}.webp`,
    targetMuscles: muscle === 'Triceps' ? ['Triceps'] : ['Pectoralis Major'],
    equipment,
    steps,
  };
}

export const pushExercises = [
  movement('Triceps', 'Overhead Rope Extension', 'Low cable pulley and rope', [
    'Face away from the pulley in a staggered stance. Bring the rope behind your head with elbows pointing up.',
    'Hold your upper arms steady and straighten your elbows to lift the rope above your head.',
    'Bend your elbows slowly, letting the rope descend behind your head without arching your back.',
  ]),
  movement('Triceps', 'Single-Arm Pushdown', 'High cable pulley and single handle', [
    'Face the pulley and hold the handle in one hand with your elbow tucked against your ribs.',
    'Keep your wrist straight as you press the handle down beside your thigh.',
    'Let your forearm rise slowly without moving your upper arm. Repeat on the other side.',
  ]),
  movement(
    'Triceps',
    'Reverse-Grip Pushdown',
    'High cable pulley and straight bar',
    [
      'Use a light weight and take a palms-up grip on the bar with elbows at your sides.',
      'Straighten your elbows to press the bar toward your thighs while keeping wrists neutral.',
      'Control the return until your forearms rise just above horizontal.',
    ],
    '12-15',
  ),
  movement('Triceps', 'EZ Bar Skullcrusher', 'EZ curl bar and flat bench', [
    'Lie on the bench and hold the angled grips over your shoulders with a secure grip.',
    'Tilt your upper arms slightly toward your head and bend your elbows to lower the bar just behind your head.',
    'Extend your elbows smoothly while keeping the upper arms steady.',
  ]),
  movement(
    'Triceps',
    'Triceps Dip',
    'Parallel bars',
    [
      'Support yourself on the bars with your torso upright and feet clear of the floor.',
      'Bend your elbows behind you, keeping them near your sides. Descend only as far as feels comfortable.',
      'Push through both hands to straighten your arms without swinging your legs.',
    ],
    '6-10',
  ),
  movement('Triceps', 'Machine Triceps Extension', 'Seated triceps extension machine', [
    'Adjust the seat to line your elbows up with the pivots and rest your upper arms on the pad.',
    'Grip both handles and extend your elbows while keeping your upper arms supported.',
    'Bend your elbows slowly to return the handles without dropping the stack.',
  ]),
  movement(
    'Triceps',
    'Band Triceps Pushdown',
    'Resistance band and high anchor',
    [
      'Secure the band above head height and hold one end in each hand with your elbows at your sides.',
      'Press the ends toward your thighs until your arms are straight.',
      'Resist the pull of the band as you bend your elbows back to the starting position.',
    ],
    '12-15',
  ),
  movement(
    'Triceps',
    'Cross-Body Triceps Extension',
    'High cable pulley and single handle',
    [
      'Stand sideways to the pulley and hold the handle in the far hand near the opposite shoulder.',
      'Keep the working elbow close to your side and extend your forearm diagonally toward your hip.',
      'Return the handle slowly across your body, keeping your torso still. Switch arms after the set.',
    ],
    '12-15',
  ),
  movement(
    'Chest',
    'Machine Chest Press',
    'Seated chest press machine',
    [
      'Adjust the seat until the handles line up with mid-chest. Plant both feet and rest your back on the pad.',
      'Press the handles forward evenly, keeping your wrists in line with your forearms.',
      'Let the handles return slowly until you feel a comfortable stretch across your chest.',
    ],
    '8-12',
  ),
  movement(
    'Chest',
    'Decline Dumbbell Press',
    'Decline bench with leg supports and dumbbells',
    [
      'Secure your legs in the bench rollers and use a spotter to pass you the weights at chest level.',
      'Press both dumbbells vertically over your lower chest, keeping your wrists above your elbows.',
      'Lower evenly to a comfortable depth. Have your spotter take the weights before sitting up.',
    ],
    '8-12',
  ),
  movement(
    'Chest',
    'Incline Dumbbell Fly',
    'Incline bench and dumbbells',
    [
      'Recline on a low incline bench with the weights above your upper chest, palms facing each other.',
      'Keep a slight bend in both elbows as you open your arms in a wide arc to a comfortable stretch.',
      'Sweep the weights back together above your chest without changing your elbow angle.',
    ],
    '12-15',
  ),
  movement(
    'Chest',
    'Pec Deck Fly',
    'Pec deck machine',
    [
      'Adjust the seat so the handles sit at chest height. Keep your back supported and elbows slightly bent.',
      'Bring the handles together in front of your chest without lifting your shoulders.',
      'Open your arms slowly until you feel a gentle stretch, keeping your back against the pad.',
    ],
    '12-15',
  ),
  movement(
    'Chest',
    'Cable Crossover',
    'Two high cable pulleys and handles',
    [
      'Take a handle in each hand, step forward between the high pulleys and lean slightly forward.',
      'Sweep both handles down and inward until your hands meet in front of your waist.',
      'Open your arms slowly against the cables with a slight bend in your elbows.',
    ],
    '12-15',
  ),
  movement(
    'Chest',
    'Low-to-High Cable Fly',
    'Two low cable pulleys and handles',
    [
      'Set both pulleys near the floor and step forward with a handle beside each hip.',
      'With soft elbows, sweep the handles upward and inward until your hands meet at upper chest height.',
      'Return the handles toward your hips without swinging or leaning backward.',
    ],
    '12-15',
  ),
  movement(
    'Chest',
    'Dumbbell Floor Press',
    'Dumbbells and exercise mat',
    [
      'Lie on your back with knees bent, feet planted and upper arms on the floor. Hold the weights over your elbows.',
      'Press the dumbbells above your chest with wrists stacked over elbows.',
      'Lower until your upper arms gently touch the floor. Pause briefly before pressing again.',
    ],
    '8-12',
  ),
  movement('Chest', 'Dumbbell Squeeze Press', 'Flat bench and two hex dumbbells', [
    'Lie on the bench with palms facing each other and the flat sides of the dumbbells touching over your chest.',
    'Maintain inward pressure on both weights as you press them upward together.',
    'Lower the pair toward mid-chest with elbows close to your ribs, keeping the weights in contact.',
  ]),
];
