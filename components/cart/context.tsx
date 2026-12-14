"use client";

import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";

import { drawerFinalFocus, drawerOpener } from "@/lib/cart";
import { CartProvider } from "@/lib/cart/client";

interface CartDrawerContextValue {
  finalFocus: () => HTMLElement | true;
  isOverlayOpen: boolean;
  openOverlay: (opener?: HTMLElement | null) => void;
  setOverlayOpen: (open: boolean) => void;
}

const CartDrawerContext = createContext<CartDrawerContextValue | null>(null);

function CartDrawerProvider({ children }: { children: ReactNode }) {
  const [isOverlayOpen, setOverlayOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  // Buttons disable themselves while adding, so callers that open after an await pass the control they captured.
  const openOverlay = useCallback((explicit?: HTMLElement | null) => {
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    opener.current = drawerOpener(explicit, active, document.body);
    setOverlayOpen(true);
  }, []);
  const finalFocus = useCallback(() => drawerFinalFocus(opener.current), []);

  return (
    <CartDrawerContext.Provider value={{ finalFocus, isOverlayOpen, openOverlay, setOverlayOpen }}>
      {children}
    </CartDrawerContext.Provider>
  );
}

export function useCartDrawer() {
  const context = useContext(CartDrawerContext);
  if (!context) throw new Error("useCartDrawer must be used within CartDrawerProvider");
  return context;
}

interface CartProviderWrapperProps {
  cartData: ComponentProps<typeof CartProvider>["initialData"];
  children: ReactNode;
}

export function CartProviderWrapper({ cartData, children }: CartProviderWrapperProps) {
  return (
    <CartProvider initialData={cartData}>
      <CartDrawerProvider>{children}</CartDrawerProvider>
    </CartProvider>
  );
}
