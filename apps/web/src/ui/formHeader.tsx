import { createContext, useContext, useLayoutEffect, useMemo, useRef, type ReactElement, type ReactNode } from 'react';

export interface FormHeaderState {
  readonly stepLabel?: string;
  readonly onBack: () => void;
}

interface FormHeaderContextValue {
  readonly state: FormHeaderState | null;
  readonly setState: (state: FormHeaderState | null) => void;
}

const FormHeaderContext = createContext<FormHeaderContextValue | null>(null);

export function FormHeaderProvider({
  state,
  setState,
  children,
}: {
  readonly state: FormHeaderState | null;
  readonly setState: (state: FormHeaderState | null) => void;
  readonly children: ReactNode;
}): ReactElement {
  const value = useMemo(() => ({ state, setState }), [state, setState]);

  return <FormHeaderContext.Provider value={value}>{children}</FormHeaderContext.Provider>;
}

export function useOptionalFormHeader(): FormHeaderContextValue | null {
  return useContext(FormHeaderContext);
}

/** Register the active form's header back action and optional "Step X of Y" label. */
export function useFormHeaderRegistration({ stepLabel, onBack }: FormHeaderState): void {
  const context = useOptionalFormHeader();
  const setState = context?.setState;
  const onBackRef = useRef(onBack);

  onBackRef.current = onBack;

  useLayoutEffect(() => {
    if (setState === undefined) {
      return;
    }

    setState({ ...(stepLabel === undefined ? {} : { stepLabel }), onBack: () => onBackRef.current() });

    return () => {
      setState(null);
    };
  }, [setState, stepLabel]);
}
