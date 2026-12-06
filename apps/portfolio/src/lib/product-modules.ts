export const productModules = [
  {
    id: 'habits',
    name: 'Habits',
    icon: '/brand/home.webp',
    path: '/habits/today',
    headline: 'Find your everyday rhythm.',
    description:
      'Build a routine around what matters to you, with regular habits and one-time tasks that fit your day.',
    features: [
      'Count-up and countdown timers',
      'Progress tracking and streaks',
      'Daily, weekly, overall, and history views',
    ],
  },
  {
    id: 'workout',
    name: 'Workout',
    icon: '/brand/gym.webp',
    path: '/workout/today',
    headline: 'Move with a little intention.',
    description:
      'Give your movement a plan. Bring your exercise routine, daily sessions, and physical progress together.',
    features: [
      'Seven-day workout planning',
      'Exercise library and workout history',
      'Hydration and weight progress',
    ],
  },
  {
    id: 'mood',
    name: 'Mood Stat',
    icon: '/brand/mood.webp',
    path: '/mood/today',
    headline: 'Make space for how you feel.',
    description:
      'Pause for a daily check-in. Keep a record of your mood and give yourself room to reflect on your days.',
    features: ['Daily mood check-ins', 'Mood calendar and history', 'Mood reports and reflection'],
  },
  {
    id: 'budget',
    name: 'Budget',
    icon: '/brand/saving.webp',
    path: '/budget',
    headline: 'Give your money direction.',
    description:
      'Understand your everyday finances, organize what comes in and goes out, and keep your savings in sight.',
    features: [
      'Income and expense tracking',
      'Savings, loans, and family budgets',
      'Budget reports and history',
    ],
  },
  {
    id: 'goals',
    name: 'Goals',
    icon: '/brand/goal.webp',
    path: '/goals',
    headline: 'Turn “one day” into a plan.',
    description:
      'Give your bigger plans a place to grow. Break them into smaller steps and keep a record of what you achieve.',
    features: [
      'Goals with steps and sub-ideas',
      'Progress and completion notes',
      'Completed goal history',
    ],
  },
] as const;
