import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2 } from "lucide-react";

const InlineCellDropdown = ({
  value,
  options,
  onSelect,
  headerTitle,
  renderTrigger,
  disabled = false,
  minMenuWidth = 180,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [portalStyle, setPortalStyle] = useState({});
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !triggerRef.current) return;

    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const windowWidth = window.innerWidth;
      const maxDropdownHeight = 260;
      const spaceBelow = windowHeight - rect.bottom;
      const shouldOpenUp = spaceBelow < maxDropdownHeight && rect.top > spaceBelow;
      const menuWidth = Math.max(rect.width, minMenuWidth);
      const left = Math.min(rect.left, Math.max(12, windowWidth - menuWidth - 12));

      setPortalStyle({
        position: "fixed",
        top: shouldOpenUp ? "auto" : `${rect.bottom + 6}px`,
        bottom: shouldOpenUp ? `${windowHeight - rect.top + 6}px` : "auto",
        left: `${left}px`,
        width: `${menuWidth}px`,
        zIndex: 100001,
        transformOrigin: shouldOpenUp ? "bottom" : "top",
      });
    };

    updatePosition();
    const handleScrollResize = (e) => {
      if (e.type === "scroll" && menuRef.current && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    window.addEventListener("scroll", handleScrollResize, true);
    window.addEventListener("resize", handleScrollResize);
    return () => {
      window.removeEventListener("scroll", handleScrollResize, true);
      window.removeEventListener("resize", handleScrollResize);
    };
  }, [isOpen, minMenuWidth]);

  if (disabled) {
    return renderTrigger(false);
  }

  return (
    <div
      ref={triggerRef}
      className="relative inline-block"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className="text-left focus:outline-none cursor-pointer"
      >
        {renderTrigger(isOpen)}
      </button>

      {isOpen &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[100000]"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
              }}
            />
            <div
              ref={menuRef}
              style={portalStyle}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden animate-pop max-h-60 overflow-y-auto no-scrollbar"
            >
              {headerTitle && (
                <div className="bg-[#18254D] px-4 py-2.5 border-b border-white/10 sticky top-0 z-10">
                  <p className="text-[10px] font-bold text-white/50 tracking-wider uppercase">{headerTitle}</p>
                </div>
              )}
              {options.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(false);
                    if ((opt.value || "").toLowerCase() !== (value || "").toLowerCase()) {
                      onSelect(opt.value);
                    }
                  }}
                  className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wider transition-colors flex items-center justify-between gap-2 ${
                    (value || "").toLowerCase() === (opt.value || "").toLowerCase()
                      ? "bg-indigo-50 text-indigo-700 font-bold"
                      : "text-[#18254D] hover:bg-slate-50"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {opt.icon}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {(value || "").toLowerCase() === (opt.value || "").toLowerCase() && (
                    <CheckCircle2 size={14} className="text-indigo-600 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </>,
          document.body
        )}
    </div>
  );
};

export default InlineCellDropdown;
