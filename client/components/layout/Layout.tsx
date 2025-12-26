import { Header } from "./Header";
import { Footer } from "./Footer";
import { useGlowEffect } from "@/hooks/use-glow-effect";
import { useLocation } from "react-router-dom";

export function Layout({ children }: { children: React.ReactNode }) {
  const glowRef = useGlowEffect();
  const location = useLocation();
  
  // Hide footer on these pages (also hide for any /create/* routes)
  const hideFooterPages = ["/", "/join", "/login", "/signup"];
  const shouldHideFooter = hideFooterPages.includes(location.pathname) || location.pathname.startsWith('/create');

  return (
    <div ref={glowRef} className="relative flex min-h-screen flex-col glow-effect">
      <Header />
      <main className="flex-1">{children}</main>
      {!shouldHideFooter && <Footer />}
    </div>
  );
}
