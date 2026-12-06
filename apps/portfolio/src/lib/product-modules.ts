export const productModules = [
  {
    id: 'habits',
    name: 'Habits',
    icon: '/brand/home.webp',
    path: '/habits/today',
    photo: {
      src: '/screenshots/habits-today.webp',
      width: 880,
      height: 1912,
      format: 'phone',
      alt: 'Live Today screen with meditation, cycling, and reading habits, timers, and streaks.',
      caption: 'Today · A real daily routine',
    },
    headline: 'Find your everyday rhythm.',
    description:
      'Build a routine around what matters to you, with regular habits and one-time tasks that fit your day.',
    features: [
      'Count-up and countdown timers',
      'Progress tracking and streaks',
      'Daily, weekly, overall, and history views',
    ],
    details: [
      'Choose a countdown for a fixed session or count up as you go. Track time spent on reading, learning, movement, or a quiet moment.',
      'Add progress or complete a habit from Today. Keep regular habits and one-time tasks together, with streaks beside each routine.',
      'Move between dates, filter pending and completed habits, and look back at your weekly routine and longer-term history.',
    ],
  },
  {
    id: 'workout',
    name: 'Workout',
    icon: '/brand/gym.webp',
    path: '/workout/today',
    photo: {
      src: '/screenshots/workout-plan.webp',
      width: 880,
      height: 1912,
      format: 'phone',
      alt: 'Live seven-day workout plan with rest days, treadmill running, and chest exercises.',
      caption: 'Workout · An existing seven-day split',
    },
    headline: 'Move with a little intention.',
    description:
      'Give your movement a plan. Bring your exercise routine, daily sessions, and physical progress together.',
    features: [
      'Seven-day workout planning',
      'Exercise library and workout history',
      'Hydration and weight progress',
    ],
    details: [
      'Plan each day of your split, give it a focus, and make room for rest. Keep the exercises for each training day in order.',
      'Browse exercise guidance, set your sets, reps, and weights, then record sessions and revisit your workout history.',
      'Set a daily water goal and keep hydration logs alongside weight entries, personal information, and progress reports.',
    ],
  },
  {
    id: 'mood',
    name: 'Mood Stat',
    icon: '/brand/mood.webp',
    path: '/mood/today',
    photo: {
      src: '/screenshots/mood-calendar.webp',
      width: 880,
      height: 1912,
      format: 'phone',
      alt: 'Live Mood and Wellness calendar with month navigation and a daily check-in control.',
      caption: 'Mood Stat · The live mood calendar',
    },
    headline: 'Make space for how you feel.',
    description:
      'Pause for a daily check-in. Keep a record of your mood and give yourself room to reflect on your days.',
    features: ['Daily mood check-ins', 'Mood calendar and history', 'Mood reports and reflection'],
    details: [
      'Choose how you feel, add a more specific feeling, and include a note when mood notes are enabled. Keep a small moment for yourself.',
      'Open a day on the calendar and move between months to revisit entries. Your mood history gives those check-ins a home.',
      'Use dedicated reports to look back on your recorded moods. Notice patterns at your own pace, beyond a list of completed tasks.',
    ],
  },
  {
    id: 'budget',
    name: 'Budget',
    icon: '/brand/saving.webp',
    path: '/budget',
    photo: {
      src: '/screenshots/budget-navigation.webp',
      width: 660,
      height: 1467,
      format: 'phone',
      alt: 'Budget navigation showing family budgets, income, expenses, salary, currency exchange, loans, gold, savings, and reports.',
      caption: 'Budget · Live navigation, without private figures',
    },
    headline: 'Give your money direction.',
    description:
      'Understand your everyday finances, organize what comes in and goes out, and keep your savings in sight.',
    features: [
      'Income and expense tracking',
      'Savings, loans, and family budgets',
      'Budget reports and history',
    ],
    details: [
      'Keep income and expenses in their own currencies, review recent transactions, and organize salary templates and currency exchanges.',
      'Manage savings, family budgets, relationship funds, loans, and gold holdings in dedicated areas. Keep the different purposes of your money visible.',
      'Review budget reports and export a backup from settings. Display currency and wallet adjustments have their own controls and save behavior.',
    ],
  },
  {
    id: 'goals',
    name: 'Goals',
    icon: '/brand/goal.webp',
    path: '/goals',
    photo: {
      src: '/screenshots/goals-overview.webp',
      width: 880,
      height: 567,
      format: 'card',
      alt: 'An existing Buy House goal with its Idea status and progress bar; financial amounts are hidden.',
      caption: 'Goals · A real goal, with personal amounts hidden',
    },
    headline: 'Turn “one day” into a plan.',
    description:
      'Give your bigger plans a place to grow. Break them into smaller steps and keep a record of what you achieve.',
    features: [
      'Goals with steps and sub-ideas',
      'Progress and completion notes',
      'Completed goal history',
    ],
    details: [
      'Write down a goal, why it matters, and a target date. Add places, smaller ideas, and an optional amount and currency when a financial target helps.',
      'Move a goal from an idea into planning and progress. Check off its sub-ideas and record savings when relevant to your goal.',
      'Mark a goal complete with a note, then revisit it in history. Keep a record of the steps that turned a wish into something real.',
    ],
  },
] as const;
