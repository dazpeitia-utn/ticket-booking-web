import { create } from 'zustand';

/** The backend only says that it takes no guests when somebody tries. */
export const useGuestAccess = create(() => ({ isClosed: false }));
