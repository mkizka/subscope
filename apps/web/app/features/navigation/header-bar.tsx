import { type ReactNode, useEffect, useState } from "react";

function useScrollingUp() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setVisible(y < last || y < 56);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return visible;
}

export function HeaderBar({ children }: { children: ReactNode }) {
  const visible = useScrollingUp();

  return (
    <header
      data-visible={visible}
      className="
        sticky top-0 z-sticky grid h-14 grid-cols-3 items-center border-b
        border-line bg-surface px-4 transition-[top]
        data-[visible=false]:-top-14
        lg:hidden
      "
    >
      {children}
    </header>
  );
}
