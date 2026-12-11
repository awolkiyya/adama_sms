
"use client";

import { TooltipProvider } from "@/components/ui/tooltip";

import { ReduxProvider } from "./ReduxProvider";
import { ReactQueryProvider } from "./ReactQueryProvider";

interface AppProviderProps {
  children: React.ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
  return (
    <ReactQueryProvider>
      <ReduxProvider>
        <TooltipProvider>
          {children}
        </TooltipProvider>
      </ReduxProvider>
    </ReactQueryProvider>
  );
}
