import type { ReactNode } from 'react';

/** Only browsers can have the app open twice; see OneTab.web.tsx. */
export const OneTab = ({ children }: { children: ReactNode }) => children;
