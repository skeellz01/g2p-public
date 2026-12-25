import { createContext, useContext } from "react";
export type RequestState = { action: string; id?: string };
export const Pending = createContext<RequestState | null>(null);
export function usePending() {
  const current = useContext(Pending);
  return (action: string, id?: string) =>
    current?.action === action && current.id === id;
}
