import { Capacitor } from '@capacitor/core';
import { Network } from '@capacitor/network';
import { create } from 'zustand';

export const useDeviceConnection = create<{ connected: boolean | null }>(() => ({
  connected: null,
}));

export async function readDeviceConnection() {
  const connected = Capacitor.isNativePlatform()
    ? (await Network.getStatus()).connected
    : navigator.onLine;
  useDeviceConnection.setState({ connected });
  return connected;
}
