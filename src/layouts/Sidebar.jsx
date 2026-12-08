import React from "react";
import {
  LayoutDashboard,
  MessageSquareText,
  CalendarClock,
  Target,
  UserCheck,
  Briefcase,
  Settings,
  Puzzle,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import leafLogo from "../assets/Parivartan-Leaf.png";

function Sidebar({
  activeTab,
  setActiveTab,
  onLogout,
  enquiryCount = 0,
  followUpCount = 0,
  clientFollowUpCount = 0,
  leadFollowUpCount = 0,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
}) {
  // Menu items with proper suitable icons for each CRM page
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "enquiries", label: "Enquiries", icon: MessageSquareText, badge: enquiryCount },
    {
      id: "followups-leads",
      label: "Follow-ups",
      icon: CalendarClock,
      badge: leadFollowUpCount || followUpCount,
    },
    { id: "leads", label: "Leads", icon: Target },
    { id: "clients", label: "Clients", icon: UserCheck },
    { id: "projects", label: "Projects", icon: Briefcase },
    { id: "addons", label: "Add ons", icon: Puzzle },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <aside
      className={`${
        isCollapsed ? "w-[70px]" : "w-[228px]"
      } h-[calc(100vh-24px)] bg-white rounded-xl shadow-[0_6px_28px_rgba(24,37,77,0.08)] border border-slate-200/70 flex flex-col justify-between py-5 select-none relative z-30 transition-all duration-300`}
    >
      {/* Top Header: Brand Logo + Name + Collapse Toggle */}
      <div
        className={`flex items-center shrink-0 mb-5 ${
          isCollapsed ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        <div className="relative group flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => {
              setActiveTab("dashboard");
              if (onCloseMobile) onCloseMobile();
            }}
            className="flex items-center gap-2.5 min-w-0 text-left transition-transform duration-200 active:scale-95"
            aria-label="Dashboard"
          >
            <img
              src={leafLogo}
              alt="Parivartan Leaf"
              className="w-8 h-8 object-contain shrink-0"
            />
            {!isCollapsed && (
              <span className="text-[16px] font-bold text-[#18254D] tracking-tight truncate">
                Parivartan
              </span>
            )}
          </button>

          {isCollapsed && (
            <div className="absolute left-[calc(100%+14px)] px-3 py-1.5 bg-[#18254D] text-white text-xs font-semibold rounded-lg whitespace-nowrap opacity-0 -translate-x-2 scale-95 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 transition-all duration-200 ease-out origin-left shadow-[0_8px_20px_-4px_rgba(24,37,77,0.35)] z-50 flex items-center gap-2">
              <span>Parivartan</span>
              <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-4 border-transparent border-r-[#18254D]" />
            </div>
          )}
        </div>

        {!isCollapsed && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden min-[1201px]:flex w-8 h-8 items-center justify-center rounded-lg text-slate-400 hover:text-[#18254D] hover:bg-slate-100 transition-colors shrink-0"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose size={18} strokeWidth={1.9} />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {isCollapsed && onToggleCollapse && (
        <div className="hidden min-[1201px]:flex justify-center mb-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-[#18254D] hover:bg-slate-100 transition-colors"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen size={18} strokeWidth={1.9} />
          </button>
        </div>
      )}

      {/* Navigation Items List */}
      <nav
        className={`flex-1 flex flex-col gap-1.5 py-1 ${
          isCollapsed ? "overflow-visible items-center px-2" : "overflow-y-auto px-3.5"
        }`}
      >
        {menuItems.map((item) => {
          const isActive =
            activeTab === item.id ||
            (item.id === "followups-leads" &&
              (activeTab === "followups" ||
                activeTab === "followups-clients" ||
                activeTab === "followups-leads"));

          return (
            <div
              key={item.id}
              className={`relative group flex items-center ${
                isCollapsed ? "justify-center" : "w-full"
              }`}
            >
              <button
                onClick={() => {
                  setActiveTab(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
                className={
                  isCollapsed
                    ? `w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 relative ${
                        isActive
                          ? "bg-[#56B82F] text-white shadow-md shadow-[#56B82F]/25"
                          : "text-slate-500 hover:text-[#18254D] hover:bg-slate-100 active:scale-95"
                      }`
                    : `w-full px-4 py-2.5 rounded-full flex items-center justify-between gap-3 transition-all duration-200 relative ${
                        isActive
                          ? "bg-[#56B82F] text-white shadow-md shadow-[#56B82F]/20 font-semibold"
                          : "text-slate-600 hover:text-[#18254D] hover:bg-slate-100/90 font-medium active:scale-[0.99]"
                      }`
                }
                aria-label={item.label}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <item.icon
                    size={18}
                    strokeWidth={isActive ? 2.2 : 1.85}
                    className="shrink-0"
                  />
                  {!isCollapsed && (
                    <span className="text-[13.5px] truncate">{item.label}</span>
                  )}
                </div>

                {/* Expanded Badge */}
                {!isCollapsed && item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                      isActive
                        ? "bg-white text-[#56B82F]"
                        : "bg-[#56b82f]/15 text-[#3f8f20]"
                    }`}
                  >
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}

                {/* Collapsed Badge */}
                {isCollapsed && item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center ring-2 shadow-xs ${
                      isActive
                        ? "bg-white text-[#56B82F] ring-[#56B82F]"
                        : "bg-[#56b82f] text-white ring-white"
                    }`}
                  >
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </button>

              {/* Tooltip when collapsed */}
              {isCollapsed && (
                <div className="absolute left-[calc(100%+14px)] px-3 py-1.5 bg-[#18254D] text-white text-xs font-semibold rounded-lg whitespace-nowrap opacity-0 -translate-x-2 scale-95 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 transition-all duration-200 ease-out origin-left shadow-[0_8px_20px_-4px_rgba(24,37,77,0.35)] z-50 flex items-center gap-2">
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-1.5 py-0.2 bg-[#56b82f] text-white text-[10px] rounded-full font-bold">
                      {item.badge}
                    </span>
                  )}
                  <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-4 border-transparent border-r-[#18254D]" />
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Pinned Logout Pill */}
      <div
        className={`flex flex-col pt-3 shrink-0 ${
          isCollapsed ? "items-center px-2" : "px-3.5"
        }`}
      >
        <div
          className={`relative group flex items-center ${
            isCollapsed ? "justify-center" : "w-full"
          }`}
        >
          <button
            onClick={onLogout}
            className={
              isCollapsed
                ? "w-11 h-11 rounded-full flex items-center justify-center bg-slate-100 text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-all duration-200 active:scale-95"
                : "w-full px-4 py-2.5 rounded-full flex items-center gap-3 bg-slate-100/90 text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-all duration-200 font-medium text-[13.5px] active:scale-[0.99]"
            }
            aria-label="Logout"
          >
            <LogOut size={18} strokeWidth={1.9} className="shrink-0" />
            {!isCollapsed && <span>Logout</span>}
          </button>

          {isCollapsed && (
            <div className="absolute left-[calc(100%+14px)] px-3 py-1.5 bg-[#18254D] text-white text-xs font-semibold rounded-lg whitespace-nowrap opacity-0 -translate-x-2 scale-95 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 transition-all duration-200 ease-out origin-left shadow-[0_8px_20px_-4px_rgba(24,37,77,0.35)] z-50 flex items-center gap-2">
              <span>Logout</span>
              <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-4 border-transparent border-r-[#18254D]" />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
