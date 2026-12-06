import { getTranslator, type Locale } from './i18n';
import type { getProductModules } from './product-modules';

type ModuleId = ReturnType<typeof getProductModules>[number]['id'];
type GuideStep = { title: string; description: string };
type ModuleGuide = { introduction: string; steps: readonly GuideStep[]; tip: string };

export function getUserGuides(locale: Locale) {
  const t = getTranslator(locale);
  const userGuides: Record<ModuleId, ModuleGuide> = {
    habits: {
      introduction: t('guides.startWithARoutineYouCanRepeatAShort'),
      steps: [
        {
          title: t('guides.openHabits'),
          description: t('guides.chooseHomeInTheBottomNavigationTodayShowsYour'),
        },
        {
          title: t('guides.createYourFirstHabit'),
          description: t('guides.useThePlusButtonEnterANameAndChoose'),
        },
        {
          title: t('guides.chooseHowToTrackIt'),
          description: t('guides.forTimedRoutinesChooseACountUpOrCountdown'),
        },
        {
          title: t('guides.checkInAndLookBack'),
          description: t('guides.useAddProgressOrTheCompletionCheckmarkOnToday'),
        },
      ],
      tip: t('guides.startSmallAHabitThatFitsYourRealDay'),
    },
    workout: {
      introduction: t('guides.planYourTrainingWeekThenKeepEachSessionFocused'),
      steps: [
        {
          title: t('guides.openWorkout'),
          description: t('guides.chooseWorkoutInTheBottomNavigationOpenTheWorkout'),
        },
        {
          title: t('guides.setUpYourTrainingDays'),
          description: t('guides.chooseADayGiveItAFocusAndAdd'),
        },
        {
          title: t('guides.setTheDetails'),
          description: t('guides.useSetsKgToConfigureSetsRepetitionsAndWeight'),
        },
        {
          title: t('guides.followYourSession'),
          description: t('guides.returnToTheDailyWorkoutViewRecordYourExercise'),
        },
        {
          title: t('guides.trackTheSupportingHabits'),
          description: t('guides.useTheHydrationAndWeightSectionsToRecordWater'),
        },
      ],
      tip: t('guides.changingAPlanAffectsYourRoutineUseTheExisting'),
    },
    mood: {
      introduction: t('guides.aCheckInIsASmallRecordOfHow'),
      steps: [
        {
          title: t('guides.openMoodStat'),
          description: t('guides.chooseMoodStatInTheBottomNavigationTheCalendar'),
        },
        {
          title: t('guides.chooseADayAndAMood'),
          description: t('guides.openADateOnTheCalendarSelectTheMood'),
        },
        {
          title: t('guides.addALittleContext'),
          description: t('guides.chooseAMoreSpecificFeelingIfNotesAreEnabled'),
        },
        {
          title: t('guides.reflectOverTime'),
          description: t('guides.revisitDatesInTheCalendarAndOpenHistoryOr'),
        },
      ],
      tip: t('guides.yourOwnWordsCanAddContextToAMood'),
    },
    budget: {
      introduction: t('guides.keepFinancialRecordsDeliberateCheckTheAmountCurrencyAnd'),
      steps: [
        {
          title: t('guides.openBudgetAndChooseTheRightArea'),
          description: t('guides.chooseBudgetInTheBottomNavigationItsSidebarContains'),
        },
        {
          title: t('guides.setOpeningBalancesCarefully'),
          description: t('guides.inBudgetSettingsEditAWalletAndPressSave'),
        },
        {
          title: t('guides.recordMoneyComingInOrGoingOut'),
          description: t('guides.useIncomeOrExpensesForRegularActivityCheckThe'),
        },
        {
          title: t('guides.keepDifferentPurposesSeparate'),
          description: t('guides.useTheDedicatedAreasForFamilyRecordsLoansSavings'),
        },
        {
          title: t('guides.recordGoldPurchasesAndSales'),
          description: t('guides.goldHoldingsKeepsThePurchaseCostAndSaleDetails'),
        },
        {
          title: t('guides.backUpBeforeReplacingRecords'),
          description: t('guides.useExportBackupInBudgetSettingsToKeepA'),
        },
      ],
      tip: t('guides.waitForAllChangesSavedIfASyncError'),
    },
    goals: {
      introduction: t('guides.giveAWishANameAReasonAndA'),
      steps: [
        {
          title: t('guides.openGoals'),
          description: t('guides.chooseGoalsInTheBottomNavigationYourGoalsAppear'),
        },
        {
          title: t('guides.createAGoal'),
          description: t('guides.useThePlusButtonOrCreateGoalEnterA'),
        },
        {
          title: t('guides.moveItForward'),
          description: t('guides.openAGoalToViewItsDetailsUpdateIts'),
        },
        {
          title: t('guides.keepTheResult'),
          description: t('guides.completeTheGoalWithANoteWhenYouReach'),
        },
      ],
      tip: t('guides.aUsefulFirstStepIsSomethingYouCanAct'),
    },
  };

  return userGuides;
}
