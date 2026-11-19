import React from "react";
import {
  LayoutDashboard,
  MessageSquareText,
  CalendarClock,
  Target,
  UserCheck,
  Briefcase,
  Settings,
  LogOut,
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
}) {
  const userStr = localStorage.getItem("user");
  const user = userStr ? JSON.parse(userStr) : null;
  const isSuperAdmin = user?.role === "Administrator";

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
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <aside
      className="w-[68px] h-[calc(100vh-24px)] bg-white rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] border border-slate-200/80 flex flex-col justify-between py-4 select-none relative z-30 transition-all duration-300"
    >
      {/* Top Logo Section: Parivartan Leaf Logo */}
      <div className="flex justify-center shrink-0 mb-2">
        <div className="relative group flex items-center justify-center">
          <button
            onClick={() => {
              setActiveTab("dashboard");
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-200 hover:scale-105 active:scale-95"
            aria-label="Dashboard"
          >
            <img
              src={leafLogo}
              alt="Parivartan Leaf"
              className="w-7 h-7 object-contain drop-shadow-xs"
            />
          </button>

          {/* Logo Tooltip */}
          <div className="absolute left-[calc(100%+12px)] px-3 py-1.5 bg-[#18254D] text-white text-xs font-semibold rounded-lg whitespace-nowrap opacity-0 -translate-x-2 scale-95 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 transition-all duration-200 ease-out origin-left shadow-[0_8px_20px_-4px_rgba(24,37,77,0.35)] z-50 flex items-center gap-2">
            <span>Dashboard</span>
            <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-4 border-transparent border-r-[#18254D]" />
          </div>
        </div>
      </div>

      {/* Navigation Icons List */}
      <nav className="flex-1 flex flex-col items-center gap-2 px-2 overflow-visible py-1">
        {menuItems.map((item) => {
          const isActive =
            activeTab === item.id ||
            (item.id === "followups-leads" &&
              (activeTab === "followups" ||
                activeTab === "followups-clients" ||
                activeTab === "followups-leads"));

          return (
            <div key={item.id} className="relative group flex items-center justify-center">
              <button
                onClick={() => {
                  setActiveTab(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
                className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 relative ${
                  isActive
                    ? "bg-[#56b82f] text-white shadow-md shadow-[#56b82f]/30 scale-[1.02]"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100/80 hover:scale-105 active:scale-95"
                }`}
                aria-label={item.label}
              >
                <item.icon size={20} strokeWidth={isActive ? 2.2 : 1.9} />

                {/* Badge Indicator */}
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center ring-2 shadow-xs ${
                      isActive
                        ? "bg-white text-[#56b82f] ring-[#56b82f]"
                        : "bg-[#56b82f] text-white ring-white"
                    }`}
                  >
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </button>

              {/* Animated Hover Floating Tooltip */}
              <div className="absolute left-[calc(100%+12px)] px-3 py-1.5 bg-[#18254D] text-white text-xs font-semibold rounded-lg whitespace-nowrap opacity-0 -translate-x-2 scale-95 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 transition-all duration-200 ease-out origin-left shadow-[0_8px_20px_-4px_rgba(24,37,77,0.35)] z-50 flex items-center gap-2">
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-1.5 py-0.2 bg-[#56b82f] text-white text-[10px] rounded-full font-bold">
                    {item.badge}
                  </span>
                )}
                {/* Tooltip Arrow */}
                <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-4 border-transparent border-r-[#18254D]" />
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom Pinned Logout */}
      <div className="flex flex-col items-center px-2 pt-2 shrink-0 border-t border-slate-100/80">
        <div className="relative group flex items-center justify-center">
          <button
            onClick={onLogout}
            className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all duration-200 hover:scale-105 active:scale-95"
            aria-label="Logout"
          >
            <LogOut size={20} strokeWidth={1.9} />
          </button>

          {/* Logout Tooltip */}
          <div className="absolute left-[calc(100%+12px)] px-3 py-1.5 bg-[#18254D] text-white text-xs font-semibold rounded-lg whitespace-nowrap opacity-0 -translate-x-2 scale-95 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 transition-all duration-200 ease-out origin-left shadow-[0_8px_20px_-4px_rgba(24,37,77,0.35)] z-50 flex items-center gap-2">
            <span>Logout</span>
            <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-4 border-transparent border-r-[#18254D]" />
          </div>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;