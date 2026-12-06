'use client';

import { useSyncExternalStore } from 'react';
import { getToken } from '@/lib/api';

function subscribe(callback: () => void) {
  window.addEventListener('auth-change', callback);
  window.addEventListener('storage', callback);

  return () => {
    window.removeEventListener('auth-change', callback);
    window.removeEventListener('storage', callback);
  };
}

function getSnapshot() {
  return Boolean(getToken());
}

function getServerSnapshot() {
  return false;
}

export function useAuth() {
  return useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
}