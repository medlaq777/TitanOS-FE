import {
  ComponentType,
  createContext,
  createElement,
  ReactNode,
  useContext } from
'react';

export type RequestResult = {success: boolean;error?: string;};

export const getErrorMessage = (error: unknown, fallback: string) => {
  const err = error as {
    code?: string;
    message?: string;
    response?: {
      data?: {
        message?: string;
        error?: string;
        details?: unknown;
      };
    };
  };


  if (!err.response) {
    const code = err.code ?? "";
    const message = err.message ?? "";
    if (code === "ERR_NETWORK" || code === "ECONNRESET" || message.includes("ERR_CONNECTION_RESET")) {
      return "Cannot reach server right now. Please try again in a few seconds.";
    }
  }

  const details = err.response?.data?.details;
  if (typeof details === 'string' && details.trim()) return details;
  if (Array.isArray(details) && details.length > 0) {
    const first = details[0] as {message?: string;} | string;
    if (typeof first === 'string') return first;
    if (first && typeof first === 'object' && typeof first.message === 'string') {
      return first.message;
    }
  }

  return err.response?.data?.message || err.response?.data?.error || fallback;
};

export function createStrictContext<T>(hookName: string, providerName: string) {
  const Context = createContext<T | undefined>(undefined);

  const useStrictContext = () => {
    const context = useContext(Context);
    if (!context) {
      throw new Error(`${hookName} must be used within ${providerName}`);
    }
    return context;
  };

  return [Context, useStrictContext] as const;
}

type ProviderComponent = ComponentType<{children: ReactNode;}>;






export function composeProviders(
providers: ProviderComponent[])
: ComponentType<{children: ReactNode;}> {
  return function ComposedProviders({ children }: {children: ReactNode;}) {
    return providers.reduceRight(
      (acc, Provider) => createElement(Provider, null, acc),
      children as ReactNode
    );
  };
}
