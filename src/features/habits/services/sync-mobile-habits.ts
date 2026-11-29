import { useDeviceConnection } from '@/lib/native/connectivity';
import habitsApiService from './api';
import { saveMobilePatch } from './mobile-sync';
import { mobileHabits } from '../store/mobile-habit-store';

export function syncMobileHabits() {
  if (useDeviceConnection.getState().connected !== true) return Promise.resolve();
  return mobileHabits.sync(() => habitsApiService.getHabits(), saveMobilePatch);
}
