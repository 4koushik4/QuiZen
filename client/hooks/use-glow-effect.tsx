import { useEffect, useRef } from "react";

export function useGlowEffect() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let mouseX = 50;
    let mouseY = 50;
    let isActive = false;
    let activeTimeout: NodeJS.Timeout | null = null;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / rect.width) * 100;
      mouseY = ((e.clientY - rect.top) / rect.height) * 100;

      container.style.setProperty("--mouse-x", `${Math.max(0, Math.min(100, mouseX))}%`);
      container.style.setProperty("--mouse-y", `${Math.max(0, Math.min(100, mouseY))}%`);
    };

    const handleMouseDown = () => {
      isActive = true;
      container.classList.add("active");
      if (activeTimeout) clearTimeout(activeTimeout);
    };

    const handleMouseUp = () => {
      activeTimeout = setTimeout(() => {
        isActive = false;
        container.classList.remove("active");
      }, 300);
    };

    const handleTouchStart = () => {
      isActive = true;
      container.classList.add("active");
      if (activeTimeout) clearTimeout(activeTimeout);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        const rect = container.getBoundingClientRect();
        mouseX = ((touch.clientX - rect.left) / rect.width) * 100;
        mouseY = ((touch.clientY - rect.top) / rect.height) * 100;

        container.style.setProperty("--mouse-x", `${Math.max(0, Math.min(100, mouseX))}%`);
        container.style.setProperty("--mouse-y", `${Math.max(0, Math.min(100, mouseY))}%`);
      }
    };

    const handleTouchEnd = () => {
      activeTimeout = setTimeout(() => {
        isActive = false;
        container.classList.remove("active");
      }, 300);
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mousedown", handleMouseDown);
    container.addEventListener("mouseup", handleMouseUp);
    container.addEventListener("touchstart", handleTouchStart);
    container.addEventListener("touchmove", handleTouchMove);
    container.addEventListener("touchend", handleTouchEnd);

    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mousedown", handleMouseDown);
      container.removeEventListener("mouseup", handleMouseUp);
      container.removeEventListener("touchstart", handleTouchStart);
      container.removeEventListener("touchmove", handleTouchMove);
      container.removeEventListener("touchend", handleTouchEnd);
      if (activeTimeout) clearTimeout(activeTimeout);
    };
  }, []);

  return containerRef;
}
