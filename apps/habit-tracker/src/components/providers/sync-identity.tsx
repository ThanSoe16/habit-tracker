'use client';

import { createContext, useContext } from 'react';

export const SyncIdentity = createContext<string | null>(null);
export const useSyncIdentity = () => useContext(SyncIdentity);
