import { armGroup, armGroups } from '../src/features/gym/data/arm-exercises.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import sharp from 'sharp';
import {
  matchesShoulderGroup,
  shoulderGroups,
} from '../src/features/gym/data/shoulder-exercises.ts';
import { PRESET_EXERCISES, DEFAULT_INITIAL_PLAN } from '../src/features/gym/store/presets.ts';
import { ADDITIONAL_EXERCISES } from '../src/features/gym/data/additional-exercises.ts';
import { getExerciseImage } from '../src/utils/workout-images.ts';
import { getExerciseGuide } from '../src/utils/exercise-guide-data.ts';
import { exerciseSchema } from '../src/features/gym/store/model.ts';

test('the expanded picker contains unique valid IDs and names', () => {
  assert.equal(new Set(PRESET_EXERCISES.map((ex) => ex.id)).size, PRESET_EXERCISES.length);
  assert.equal(
    new Set(PRESET_EXERCISES.map((ex) => ex.name.toLowerCase())).size,
    PRESET_EXERCISES.length,
  );
  for (const exercise of PRESET_EXERCISES) exerciseSchema.parse(exercise);
  assert.ok(PRESET_EXERCISES.some((ex) => ex.id === 'ex-1' && ex.name === 'Incline Chest Press'));
});

test('existing reference movements are not reintroduced under alternate names', () => {
  const duplicates = [
    'Barbell Curl',
    'Hammer Curl',
    'Preacher Curl',
    'Bulgarian Split Squat',
    'Hip Thrust',
    'Dumbbell Wrist Curl',
    'Mountain Climbers',
  ];
  for (const name of duplicates)
    assert.equal(
      ADDITIONAL_EXERCISES.some((ex) => ex.name === name),
      false,
    );
  assert.equal(PRESET_EXERCISES.filter((ex) => ex.name === 'Mountain Climbers').length, 1);
  assert.equal(ADDITIONAL_EXERCISES.filter((ex) => /Hip Thrust/.test(ex.name)).length, 1);
});

test('every new exercise has its own readable local illustration and specific guide', async () => {
  const images = new Set();
  for (const exercise of ADDITIONAL_EXERCISES) {
    const image = getExerciseImage(exercise.name);
    assert.equal(image, exercise.imageUrl);
    assert.ok(existsSync(`public${image}`), `Missing image for ${exercise.name}`);
    const metadata = await sharp(`public${image}`).metadata();
    assert.ok(metadata.width >= 512 && metadata.height >= 512);
    images.add(image);
    const guide = getExerciseGuide(exercise.name);
    assert.equal(guide.name, exercise.name);
    assert.equal(guide.category, exercise.category);
    assert.ok(guide.steps.length >= 3);
    assert.notEqual(guide.equipment, 'Gym Equipment or Bodyweight');
  }
  assert.equal(images.size, ADDITIONAL_EXERCISES.length);
});

test('exact names with mixed case resolve before similar exercise names', () => {
  for (const exercise of ADDITIONAL_EXERCISES) {
    const query = `  ${exercise.name.toLowerCase()}  `;
    assert.equal(getExerciseImage(query), exercise.imageUrl);
    assert.equal(getExerciseGuide(query).name, exercise.name);
  }
  assert.equal(getExerciseImage('Dumbbell Bicep Curl', '/custom-image.png'), '/custom-image.png');
  assert.equal(getExerciseImage('Triceps Pushdown'), '/work-out/triceps/triceps-pushdown.png');
});

test('all twelve shrug variations have trap guides and preserve the original exercise IDs', () => {
  const shrugs = PRESET_EXERCISES.filter((exercise) => exercise.name.endsWith('Shrugs'));
  assert.equal(shrugs.length, 12);
  for (const exercise of shrugs) {
    assert.equal(exercise.category, 'Back');
    assert.ok(getExerciseGuide(exercise.name).targetMuscles.includes('Upper Trapezius'));
  }
  for (const kind of ['Barbell', 'Dumbbell']) {
    const exercise = shrugs.find((item) => item.name === `${kind} Shrugs`);
    assert.equal(exercise.id, `ex-${kind.toLowerCase()}-shrug`);
    assert.equal(getExerciseImage(`${kind} Shrug`), exercise.imageUrl);
    assert.equal(getExerciseGuide(`${kind} Shrug`).name, exercise.name);
  }
});

test('shoulder filters cover the 25 movements with distinct guides and existing references', () => {
  const shoulders = PRESET_EXERCISES.filter((ex) => matchesShoulderGroup(ex, null));
  assert.ok(shoulders.some((ex) => ex.name === 'Pike Push-ups (Shoulders)'));
  const counts = { 'Front Delts': 8, 'Side Delts': 7, 'Rear Delts': 6, 'Upper Traps': 4 };
  for (const [group, count] of Object.entries(counts)) {
    const entries = shoulders.filter((ex) => matchesShoulderGroup(ex, group));
    assert.equal(entries.length, count, group);
    for (const ex of entries) {
      assert.ok(getExerciseGuide(ex.name).targetMuscles.includes(shoulderGroups[group]));
      assert.equal(getExerciseImage(ex.name), ex.imageUrl);
    }
  }
  for (const [id, old] of [
    ['ex-16', 'Shoulder Press'],
    ['ex-17', 'Lateral Raises'],
    ['ex-18', 'Face Pulls'],
    ['ex-19', 'Front Dumbbell Raise'],
    ['ex-41', 'Reverse Fly (Rear Delts)'],
  ]) {
    assert.equal(PRESET_EXERCISES.find((ex) => ex.id === id).imageUrl, getExerciseImage(old));
  }
});

test('arm filters separate all built-in arm movements and handle custom curls', () => {
  const arms = PRESET_EXERCISES.filter((ex) => ex.category === 'Arms');
  assert.ok(arms.every((ex) => armGroups.includes(armGroup(ex))));
  const groupFor = (name) => armGroup(arms.find((ex) => ex.name === name));
  assert.equal(groupFor('Dumbbell Hammer Curl'), 'Biceps');
  assert.equal(groupFor('Reverse Curl (Forearms)'), 'Forearms');
  assert.equal(groupFor('Close-Grip Bench Press'), 'Triceps');
  assert.equal(armGroup({ category: 'Arms', name: 'Cable Wrist Curl' }), 'Forearms');
  assert.equal(armGroup({ category: 'Legs', name: 'Leg Curl' }), undefined);
});

test('Biceps includes all eight curl additions with distinct images and matching routine IDs', () => {
  const biceps = PRESET_EXERCISES.filter((ex) => armGroup(ex) === 'Biceps');
  for (const name of [
    'Preacher Bicep Curl',
    'Incline Dumbbell Bicep Curl',
    'EZ Bar Curl',
    'Cable Bicep Curl',
    'Rope Hammer Curl',
    'Spider Curl',
    'Resistance Band Bicep Curl',
    'Cross-Body Hammer Curl',
  ]) {
    const exercise = biceps.find((ex) => ex.name === name);
    assert.ok(exercise, name);
    assert.equal(getExerciseGuide(name).name, name);
    assert.equal(getExerciseImage(name), exercise.imageUrl);
  }
  for (const day of DEFAULT_INITIAL_PLAN) {
    for (const slot of day.exercises) {
      const preset = biceps.find((ex) => ex.name === slot.name);
      if (preset) assert.equal(slot.exerciseId, preset.id);
    }
  }
  assert.equal(new Set(biceps.map((ex) => getExerciseImage(ex.name))).size, biceps.length);
});

test('new extensions and presses appear in the correct picker filters', () => {
  const triceps = PRESET_EXERCISES.filter((ex) => armGroup(ex) === 'Triceps');
  const chest = PRESET_EXERCISES.filter((ex) => ex.category === 'Chest');
  for (const name of [
    'Overhead Rope Extension',
    'Single-Arm Pushdown',
    'Reverse-Grip Pushdown',
    'EZ Bar Skullcrusher',
    'Triceps Dip',
    'Machine Triceps Extension',
    'Band Triceps Pushdown',
    'Cross-Body Triceps Extension',
  ]) {
    assert.ok(
      triceps.some((ex) => ex.name === name),
      name,
    );
    assert.ok(getExerciseGuide(name).targetMuscles.includes('Triceps'));
  }
  for (const name of [
    'Machine Chest Press',
    'Decline Dumbbell Press',
    'Incline Dumbbell Fly',
    'Pec Deck Fly',
    'Cable Crossover',
    'Low-to-High Cable Fly',
    'Dumbbell Floor Press',
    'Dumbbell Squeeze Press',
  ]) {
    assert.ok(
      chest.some((ex) => ex.name === name),
      name,
    );
    assert.ok(getExerciseGuide(name).targetMuscles.includes('Pectoralis Major'));
  }
});
