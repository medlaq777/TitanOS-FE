"use client";

import { ReactNode } from "react";
import { AuthProvider } from "@/contexts/AuthContext";
import { MatchesProvider } from "@/contexts/MatchesContext";
import { ArticlesProvider } from "@/contexts/ArticlesContext";
import { UsersProvider } from "@/contexts/UsersContext";
import { composeProviders } from "@/contexts/context-utils";

const AppProviders = composeProviders([
AuthProvider,
MatchesProvider,
ArticlesProvider,
UsersProvider]
);

export function Providers({ children }: {children: ReactNode;}) {
  return <AppProviders>{children}</AppProviders>;
}
