import { getTranslator, type Locale } from './i18n';

export function getProductModules(locale: Locale) {
  const t = getTranslator(locale);
  const productModules = [
    {
      id: 'habits',
      name: t('modules.habits'),
      icon: '/brand/home.webp',
      path: '/habits/today',
      photo: {
        src: '/screenshots/habits-today.webp',
        width: 880,
        height: 1912,
        format: 'phone',
        alt: t('modules.liveTodayScreenWithMeditationCyclingAndReadingHabits'),
        caption: t('modules.todayARealDailyRoutine'),
      },
      headline: t('modules.findYourEverydayRhythm'),
      description: t('modules.buildARoutineAroundWhatMattersToYouWith'),
      features: [
        t('modules.countUpAndCountdownTimers'),
        t('modules.progressTrackingAndStreaks'),
        t('modules.dailyWeeklyOverallAndHistoryViews'),
      ],
      details: [
        t('modules.chooseACountdownForAFixedSessionOrCount'),
        t('modules.addProgressOrCompleteAHabitFromTodayKeep'),
        t('modules.moveBetweenDatesFilterPendingAndCompletedHabitsAnd'),
      ],
    },
    {
      id: 'workout',
      name: t('modules.workout'),
      icon: '/brand/gym.webp',
      path: '/workout/today',
      photo: {
        src: '/screenshots/workout-plan.webp',
        width: 880,
        height: 1912,
        format: 'phone',
        alt: t('modules.liveSevenDayWorkoutPlanWithRestDaysTreadmill'),
        caption: t('modules.workoutAnExistingSevenDaySplit'),
      },
      headline: t('modules.moveWithALittleIntention'),
      description: t('modules.giveYourMovementAPlanBringYourExerciseRoutine'),
      features: [
        t('modules.sevenDayWorkoutPlanning'),
        t('modules.exerciseLibraryAndWorkoutHistory'),
        t('modules.hydrationAndWeightProgress'),
      ],
      details: [
        t('modules.planEachDayOfYourSplitGiveItA'),
        t('modules.browseExerciseGuidanceSetYourSetsRepsAndWeights'),
        t('modules.setADailyWaterGoalAndKeepHydrationLogs'),
      ],
    },
    {
      id: 'mood',
      name: t('modules.moodStat'),
      icon: '/brand/mood.webp',
      path: '/mood/today',
      photo: {
        src: '/screenshots/mood-calendar.webp',
        width: 880,
        height: 1912,
        format: 'phone',
        alt: t('modules.liveMoodAndWellnessCalendarWithMonthNavigationAnd'),
        caption: t('modules.moodStatTheLiveMoodCalendar'),
      },
      headline: t('modules.makeSpaceForHowYouFeel'),
      description: t('modules.pauseForADailyCheckInKeepARecord'),
      features: [
        t('modules.dailyMoodCheckIns'),
        t('modules.moodCalendarAndHistory'),
        t('modules.moodReportsAndReflection'),
      ],
      details: [
        t('modules.chooseHowYouFeelAddAMoreSpecificFeeling'),
        t('modules.openADayOnTheCalendarAndMoveBetween'),
        t('modules.useDedicatedReportsToLookBackOnYourRecorded'),
      ],
    },
    {
      id: 'budget',
      name: t('modules.budget'),
      icon: '/brand/saving.webp',
      path: '/budget',
      photo: {
        src: '/screenshots/budget-navigation.webp',
        width: 660,
        height: 1467,
        format: 'phone',
        alt: t('modules.budgetNavigationShowingFamilyBudgetsIncomeExpensesSalaryCurrency'),
        caption: t('modules.budgetLiveNavigationWithoutPrivateFigures'),
      },
      headline: t('modules.giveYourMoneyDirection'),
      description: t('modules.understandYourEverydayFinancesOrganizeWhatComesInAnd'),
      features: [
        t('modules.incomeAndExpenseTracking'),
        t('modules.savingsLoansAndFamilyBudgets'),
        t('modules.budgetReportsAndHistory'),
      ],
      details: [
        t('modules.keepIncomeAndExpensesInTheirOwnCurrenciesReview'),
        t('modules.manageSavingsFamilyBudgetsRelationshipFundsLoansAndGold'),
        t('modules.reviewBudgetReportsAndExportABackupFromSettings'),
      ],
    },
    {
      id: 'goals',
      name: t('modules.goals'),
      icon: '/brand/goal.webp',
      path: '/goals',
      photo: {
        src: '/screenshots/goals-overview.webp',
        width: 880,
        height: 567,
        format: 'card',
        alt: t('modules.anExistingBuyHouseGoalWithItsIdeaStatus'),
        caption: t('modules.goalsARealGoalWithPersonalAmountsHidden'),
      },
      headline: t('modules.turnOneDayIntoAPlan'),
      description: t('modules.giveYourBiggerPlansAPlaceToGrowBreak'),
      features: [
        t('modules.goalsWithStepsAndSubIdeas'),
        t('modules.progressAndCompletionNotes'),
        t('modules.completedGoalHistory'),
      ],
      details: [
        t('modules.writeDownAGoalWhyItMattersAndA'),
        t('modules.moveAGoalFromAnIdeaIntoPlanningAnd'),
        t('modules.markAGoalCompleteWithANoteThenRevisit'),
      ],
    },
  ] as const;

  return productModules;
}
