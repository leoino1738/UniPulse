import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';

interface SidebarDrawerState {
  isOpen: boolean;
  hasSidebar: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  registerSidebar: () => () => void;
  registerOverlay: (id: string, close: () => void) => () => void;
  closeOthers: (myId: string) => void;
}

const SidebarDrawerContext = createContext<SidebarDrawerState>({
  isOpen: false,
  hasSidebar: false,
  open:   () => {},
  close:  () => {},
  toggle: () => {},
  registerSidebar: () => () => {},
  registerOverlay: () => () => {},
  closeOthers: () => {},
});

export function SidebarDrawerProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [sidebarCount, setSidebarCount] = useState(0);

  // Registration map for the overlay-coordinator (Round 6, Step 15).
  // useRef — not useState — so registering/unregistering doesn't re-render
  // every consumer of this context on mount/unmount.
  const overlaysRef = useRef<Map<string, () => void>>(new Map());

  const registerOverlay = useCallback((id: string, close: () => void) => {
    overlaysRef.current.set(id, close);
    return () => {
      overlaysRef.current.delete(id);
    };
  }, []);

  const closeOthers = useCallback((myId: string) => {
    overlaysRef.current.forEach((closeFn, id) => {
      if (id !== myId) closeFn();
    });
  }, []);

  const open = useCallback(() => {
    closeOthers('app-sidebar');
    setIsOpen(true);
  }, [closeOthers]);
  const close  = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => {
    setIsOpen(v => {
      if (!v) closeOthers('app-sidebar');
      return !v;
    });
  }, [closeOthers]);

  // Pages that mount an AppSidebar call this to register; the returned
  // cleanup unregisters on unmount. Hamburger renders only when count > 0.
  const registerSidebar = useCallback(() => {
    setSidebarCount(c => c + 1);
    return () => setSidebarCount(c => Math.max(0, c - 1));
  }, []);

  const hasSidebar = sidebarCount > 0;

  // The AppSidebar drawer is itself an overlay; register it centrally here
  // so AppSidebar.tsx doesn't need to double-register. Close fn closes the
  // drawer only; opening is initiated by the existing open()/toggle() above.
  useEffect(() => {
    const unregister = registerOverlay('app-sidebar', () => setIsOpen(false));
    return unregister;
  }, [registerOverlay]);

  // Auto-close if the only sidebar unmounts while open (e.g. fast nav).
  useEffect(() => {
    if (!hasSidebar && isOpen) setIsOpen(false);
  }, [hasSidebar, isOpen]);

  // Body scroll lock while drawer is open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  return (
    <SidebarDrawerContext.Provider value={{ isOpen, hasSidebar, open, close, toggle, registerSidebar, registerOverlay, closeOthers }}>
      {children}
    </SidebarDrawerContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- colocated hook for the provider above
export function useSidebarDrawer() {
  return useContext(SidebarDrawerContext);
}
