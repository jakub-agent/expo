import { createContext } from 'react';

/** Whether a stack rendered here is the only child of a SplitView column with `stackIntegration`. */
export const SplitColumnStackContext = createContext(false);
