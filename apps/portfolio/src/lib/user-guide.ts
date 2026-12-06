import type { productModules } from './product-modules';

type ModuleId = (typeof productModules)[number]['id'];
type GuideStep = { title: string; description: string };
type ModuleGuide = { introduction: string; steps: readonly GuideStep[]; tip: string };

export const userGuides: Record<ModuleId, ModuleGuide> = {
  habits: {
    introduction:
      'Start with a routine you can repeat. A short reading session or a mindful pause is enough to begin.',
    steps: [
      {
        title: 'Open Habits.',
        description:
          'Choose Home in the bottom navigation. Today shows your habits for the selected date; the date strip lets you move between days.',
      },
      {
        title: 'Create your first habit.',
        description:
          'Use the plus button, enter a name, and choose the schedule and tracking options that fit your routine. Use a regular habit for something you repeat or a one-time task for a single action.',
      },
      {
        title: 'Choose how to track it.',
        description:
          'For timed routines, choose a count-up or countdown timer. For other habits, use the available progress or completion controls.',
      },
      {
        title: 'Check in and look back.',
        description:
          'Use Add progress or the completion checkmark on Today. Filter All, Pending, or Completed, then open Weekly, Overall, or History from the sidebar to review your routine.',
      },
    ],
    tip: 'Start small. A habit that fits your real day is easier to return to tomorrow.',
  },
  workout: {
    introduction:
      'Plan your training week, then keep each session focused on the exercises you chose.',
    steps: [
      {
        title: 'Open Workout.',
        description:
          'Choose Workout in the bottom navigation. Open the workout plan from its sidebar to see the seven-day split.',
      },
      {
        title: 'Set up your training days.',
        description:
          'Choose a day, give it a focus, and add exercises. Load a preset if you want a starting point, or mark a day as rest.',
      },
      {
        title: 'Set the details.',
        description:
          'Use Sets & KG to configure sets, repetitions, and weight. Drag an exercise by its reorder handle to change its place in the plan.',
      },
      {
        title: 'Follow your session.',
        description:
          'Return to the daily Workout view, record your exercise progress, and use the rest timer between sets when you need it. Review previous sessions in History.',
      },
      {
        title: 'Track the supporting habits.',
        description:
          'Use the hydration and weight sections to record water and weight entries. Personal information and workout reports help you keep the wider picture in view.',
      },
    ],
    tip: 'Changing a plan affects your routine. Use the existing plan as a reference before replacing it with a preset.',
  },
  mood: {
    introduction:
      'A check-in is a small record of how a day feels. It does not need to be a perfect explanation.',
    steps: [
      {
        title: 'Open Mood Stat.',
        description:
          'Choose Mood Stat in the bottom navigation. The calendar shows the selected month, with arrows to move between months.',
      },
      {
        title: 'Choose a day and a mood.',
        description:
          'Open a date on the calendar, select the mood that fits, then continue with the “I Feel…” button.',
      },
      {
        title: 'Add a little context.',
        description:
          'Choose a more specific feeling. If notes are enabled in Mood settings, add a short note before finishing the check-in.',
      },
      {
        title: 'Reflect over time.',
        description:
          'Revisit dates in the calendar and open History or Reports from the sidebar. An empty date simply means no mood has been recorded for that day.',
      },
    ],
    tip: 'Your own words can add context to a mood. Notes are optional and follow your Mood settings.',
  },
  budget: {
    introduction:
      'Keep financial records deliberate. Check the amount, currency, and date before saving a transaction.',
    steps: [
      {
        title: 'Open Budget and choose the right area.',
        description:
          'Choose Budget in the bottom navigation. Its sidebar contains Income, Expenses, Family Budget, Relationship Funds, Monthly Salary, Currency Exchange, Loan & Borrow, Gold Holdings, and Savings.',
      },
      {
        title: 'Set opening balances carefully.',
        description:
          'In Budget Settings, edit a wallet and press Save balances. This replaces its current balance directly and does not create an income or expense transaction. Typing a number alone does not save it.',
      },
      {
        title: 'Record money coming in or going out.',
        description:
          'Use Income or Expenses for regular activity. Check the amount and currency, select the date and category, add a note if useful, and save the record.',
      },
      {
        title: 'Keep different purposes separate.',
        description:
          'Use the dedicated areas for family records, loans, savings, and relationship funds. Changing the display currency does not exchange money; use Currency Exchange to record an exchange.',
      },
      {
        title: 'Record gold purchases and sales.',
        description:
          'Gold Holdings keeps the purchase cost and sale details. A sale credits the full selling price to the main wallet in the same currency. Check the save status before relying on the balance on another device.',
      },
      {
        title: 'Back up before replacing records.',
        description:
          'Use Export backup in Budget Settings to keep a copy. Importing requires a review and confirmation; restoring replaces included categories. Reset budget data deletes records and zeros wallet balances.',
      },
    ],
    tip: 'Wait for “All changes saved.” If a sync error appears, keep the device data intact and use Retry. Export a backup before any restore or reset.',
  },
  goals: {
    introduction: 'Give a wish a name, a reason, and a few smaller steps you can return to.',
    steps: [
      {
        title: 'Open Goals.',
        description:
          'Choose Goals in the bottom navigation. Your goals appear as wishes, with a status and progress where available.',
      },
      {
        title: 'Create a goal.',
        description:
          'Use the plus button or Create goal. Enter a name and why it matters, then add a target date, places, and smaller steps or sub-ideas. A target amount and currency are optional.',
      },
      {
        title: 'Move it forward.',
        description:
          'Open a goal to view its details. Update its status as it moves from Idea to Planning and In Progress, check off sub-ideas, and add savings when relevant.',
      },
      {
        title: 'Keep the result.',
        description:
          'Complete the goal with a note when you reach it. Completed goals remain available in History so you can revisit what you achieved.',
      },
    ],
    tip: 'A useful first step is something you can act on. You can add more detail as the goal becomes clearer.',
  },
};
