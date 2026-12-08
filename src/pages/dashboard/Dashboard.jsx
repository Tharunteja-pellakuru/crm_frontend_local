import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useScrollLock } from "../../hooks/useScrollLock";
import { Area, Line, ComposedChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart } from "recharts";
import { Users, UserPlus, Clock, CheckCircle2, ChevronRight, ChevronDown, AlertCircle, Filter, Calendar, TrendingUp, X, Bell, Info, Inbox, Activity, Mail, ArrowUpRight, ArrowRight, Lightbulb, BarChart2, LayoutGrid, FileText, BarChart3, Grip, Globe, Briefcase, Plus, Loader2, Flame, Sun, Snowflake } from "lucide-react";
import { BASE_URL, ACQUISITIONS_API, DEFAULT_ACQUISITION_SOURCES } from "../../constants/config";
import { SERVICE_TYPES } from "../enquiries/EnquiryList";
import { countries } from "../../utils/countries";
import SearchableDropdown from "../../components/common/SearchableDropdown";
import { addToGoogleCalendar } from "../../utils/calendar";
import { toast } from "react-hot-toast";
import { getAuthHeaders } from "../../utils/auth";
import { openInvoicePortal } from "../../utils/invoicePortal";
import favIcon from "../../assets/Parivartan-Leaf.png";


const parseLocalDate = (dateStr) => {
  if (!dateStr) return new Date();
  if (dateStr instanceof Date) return dateStr;
  if (typeof dateStr === 'string' && dateStr.includes('T') && dateStr.endsWith('Z')) {
    const normalized = dateStr.replace('T', ' ').replace('Z', '').split('.')[0];
    const date = new Date(normalized);
    if (!isNaN(date.getTime())) return date;
  }
  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? new Date() : date;
};

// Custom dropdown matching the CRM website UI (portaled so it never clips inside modals)
function QuickSelectDropdown({ value, options, onChange, headerTitle, placeholder = "Select..." }) {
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
      const maxDropdownHeight = 240;
      const spaceBelow = windowHeight - rect.bottom;
      const shouldOpenUp = spaceBelow < maxDropdownHeight && rect.top > spaceBelow;

      setPortalStyle({
        position: "fixed",
        top: shouldOpenUp ? "auto" : `${rect.bottom + 8}px`,
        bottom: shouldOpenUp ? `${windowHeight - rect.top + 8}px` : "auto",
        left: `${rect.left}px`,
        width: `${rect.width}px`,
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
  }, [isOpen]);

  const normalizedOptions = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt, icon: null } : opt
  );
  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  return (
    <div className="relative" ref={triggerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full h-10 flex items-center justify-between px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold shadow-sm hover:border-[#18254D]/30 transition-all text-[#18254D]"
      >
        <span className={`flex items-center gap-2 truncate ${value ? "text-[#18254D]" : "text-slate-400 font-medium"}`}>
          {selectedOption?.icon}
          <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        </span>
        <ChevronDown
          size={16}
          className={`text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[100000]" onClick={() => setIsOpen(false)} />
            <div
              ref={menuRef}
              style={portalStyle}
              className="bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden animate-pop max-h-60 overflow-y-auto no-scrollbar"
            >
              {headerTitle && (
                <div className="bg-[#18254D] px-4 py-2.5 border-b border-white/10 sticky top-0 z-10">
                  <p className="text-[10px] font-bold text-white/50 tracking-wider uppercase">{headerTitle}</p>
                </div>
              )}
              {normalizedOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wider transition-colors flex items-center justify-between ${
                    value === opt.value
                      ? "bg-indigo-50 text-indigo-700 font-bold"
                      : "text-[#18254D] hover:bg-slate-50"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {opt.icon}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {value === opt.value && <CheckCircle2 size={14} className="text-indigo-600 shrink-0" />}
                </button>
              ))}
            </div>
          </>,
          document.body
        )}
    </div>
  );
}

// Simple stat card component
function StatCard({ title, value, trend, trendUp, badge, icon, description, delay = 0, colorClass, data, strokeColor, onClick, infoTooltip, onAddClick, addTitle }) {
  const colorMap = {
    blue: { bg: "bg-blue-50", text: "text-blue-500", badgeBg: "bg-blue-50", badgeText: "text-blue-600" },
    teal: { bg: "bg-[#F0FDF4]", text: "text-[#16A34A]", badgeBg: "bg-[#DCFCE7]", badgeText: "text-[#16A34A]" },
    purple: { bg: "bg-purple-50", text: "text-purple-500", badgeBg: "bg-[#F3E8FF]", badgeText: "text-[#9333EA]" },
    orange: { bg: "bg-orange-50", text: "text-orange-500", badgeBg: "bg-[#FFEDD5]", badgeText: "text-[#EA580C]" },
  };
  const colors = colorMap[colorClass] || colorMap.blue;

  return (
    <div
      onClick={onClick}
      className={`bg-[#FFFFFF] p-4 sm:p-5 rounded-xl shadow-[0_6px_28px_rgba(24,37,77,0.08)] border border-slate-200 hover:-translate-y-1 hover:shadow-md transition-all duration-300 relative animate-fade-in-up flex flex-col justify-between hover:z-[60] ${onClick ? "cursor-pointer" : ""}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-full ${colors.bg} ${colors.text}`}>
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-black text-xs font-semibold">{title}</h3>
              {infoTooltip && (
                <div className="relative group/tooltip flex items-center">
                  <Info size={14} className="text-black cursor-help hover:text-black transition-colors" />
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[200px] bg-slate-800 text-white text-[10px] p-2 rounded-lg opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all z-10 shadow-lg font-medium text-center pointer-events-none">
                    {infoTooltip}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] border-4 border-transparent border-t-slate-800"></div>
                  </div>
                </div>
              )}
            </div>
            <p className="text-2xl font-bold text-[#18254D] mt-0.5 leading-none">{value}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {badge && (
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${colors.badgeBg} ${colors.badgeText}`}>
              {badge}
            </span>
          )}
          {onAddClick && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddClick();
              }}
              title={addTitle || `Add ${title}`}
              aria-label={addTitle || `Add ${title}`}
              className="w-7 h-7 rounded-full bg-[#56B82F] hover:bg-[#499F27] text-white flex items-center justify-center shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <Plus size={15} strokeWidth={2.5} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Dashboard({ followUps, clients, leads = [], projects = [], enquiries, aiModels = [], onSelectFollowUp, onNavigate, onMarkNotificationRead, onClearNotifications, onAddEnquiry, onAddLead, loading = false }) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAppSwitcher, setShowAppSwitcher] = useState(false);
  const [notifications, setNotifications] = useState([]);

  // Combine db new enquiries with our mock ones
  const dbNotifications = (enquiries || [])
    .filter(e => e.status === "new")
    .map((e) => {
      const colors = [
        "bg-[#EFF6FF] text-[#3B82F6]",
        "bg-[#F5F3FF] text-[#8B5CF6]",
        "bg-[#ECFDF5] text-[#10B981]",
        "bg-[#FFF7ED] text-[#F97316]",
        "bg-[#FFF1F2] text-[#F43F5E]"
      ];
      const avatarColor = colors[(e.name || "").charCodeAt(0) % colors.length] || colors[0];
      const dateStr = e.date ? new Date(e.date).toLocaleDateString("en-US", { month: 'short', day: 'numeric', year: 'numeric' }) : "Just now";
      const timeStr = e.date ? new Date(e.date).toLocaleTimeString("en-US", { hour: 'numeric', minute: '2-digit' }) : "";

      return {
        id: `db-${e.id}`,
        dbId: e.id,
        name: e.name || "New Enquiry",
        subtitle: e.interest || e.message || "Interested in Services",
        time: timeStr ? `${dateStr} • ${timeStr}` : dateStr,
        status: "new",
        avatar: (e.name || "E").charAt(0).toUpperCase(),
        avatarColor,
        isDb: true
      };
    });

  const allNotificationsList = [...dbNotifications, ...notifications];
  const unreadCount = allNotificationsList.filter(n => n.status === "new").length;

  const renderSubtitle = (subtitle) => {
    if (subtitle && subtitle.includes("Qualified")) {
      const parts = subtitle.split("Qualified");
      return (
        <>
          {parts[0]}
          <span className="text-[#10B981] font-bold">Qualified</span>
          {parts[1]}
        </>
      );
    }
    return subtitle;
  };

  const handleNotifClick = async (n) => {
    if (n.isDb) {
      if (n.status === "new") {
        if (onMarkNotificationRead) {
          await onMarkNotificationRead(n.dbId);
        } else {
          try {
            await fetch(`${BASE_URL}/api/update-enquiry-status/${n.dbId}`, {
              method: "PUT",
              headers: getAuthHeaders(),
              body: JSON.stringify({ status: "Read" })
            });
          } catch (err) {
            console.error("Failed to mark notification as read:", err);
          }
        }
      }
      onNavigate("enquiries");
    } else {
      setNotifications(prev =>
        prev.map(item => (item.id === n.id ? { ...item, status: "read" } : item))
      );
      onNavigate("enquiries");
    }
    setShowNotifications(false);
  };

  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(item => ({ ...item, status: "read" })));
    if (onClearNotifications) {
      onClearNotifications();
    }
  };

  const [selectedYear, setSelectedYear] = useState(() => {
    // Default to current year, but if there's no data, try to find the latest year with data
    const currentYear = new Date().getFullYear().toString();
    const allYears = [
      ...clients.map(c => c.joinedDate ? new Date(c.joinedDate).getFullYear() : null),
      ...enquiries.map(e => e.date ? new Date(e.date).getFullYear() : null),
      ...leads.map(l => l.joinedDate ? new Date(l.joinedDate).getFullYear() : null)
    ].filter(Boolean);

    if (allYears.length > 0) {
      const latestYear = Math.max(...allYears).toString();
      return latestYear;
    }
    return currentYear;
  });
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return months[new Date().getMonth()];
  });
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);
  const [showViewAllModal, setShowViewAllModal] = useState(false);
  const [viewAllTab, setViewAllTab] = useState("Overdue");
  const [activeTaskTab, setActiveTaskTab] = useState("Overdue");
  const [currentUser, setCurrentUser] = useState(null);
  const [avatarError, setAvatarError] = useState(false);
  const [showAddEnquiryModal, setShowAddEnquiryModal] = useState(false);
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [isSavingQuickAdd, setIsSavingQuickAdd] = useState(false);
  const [sourceOptions, setSourceOptions] = useState(DEFAULT_ACQUISITION_SOURCES);
  const [quickEnquiryForm, setQuickEnquiryForm] = useState({
    name: "",
    countryCode: "+91",
    phone: "",
    email: "",
    service_type: "Website Development",
    website: "",
    source: "Direct",
    message: "",
  });
  const [quickLeadForm, setQuickLeadForm] = useState({
    name: "",
    countryCode: "+91",
    phone: "",
    email: "",
    leadType: "Hot",
    notes: "",
    website: "",
    source: "Website",
    service_type: "",
    lead_category: "",
  });
  const dropdownRef = useRef(null);
  const yearDropdownRef = useRef(null);
  const monthDropdownRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const loadSources = async () => {
      try {
        const res = await fetch(ACQUISITIONS_API, { headers: getAuthHeaders() });
        if (!res.ok) return;
        const json = await res.json();
        const list = Array.isArray(json) ? json : (json.data || json.acquisitions || []);
        const names = list
          .map((item) => (typeof item === "string" ? item : item?.name || item?.title || item?.source))
          .filter(Boolean);
        if (!cancelled && names.length > 0) {
          setSourceOptions(names);
        }
      } catch {
        // Keep default acquisition sources
      }
    };
    loadSources();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleQuickAddEnquirySubmit = async (e) => {
    e.preventDefault();
    if (!quickEnquiryForm.name.trim()) {
      toast.error("Please fill in name.");
      return;
    }
    if (!onAddEnquiry) return;
    setIsSavingQuickAdd(true);
    try {
      await onAddEnquiry({
        ...quickEnquiryForm,
        countryCode: quickEnquiryForm.phone.trim() ? quickEnquiryForm.countryCode : "",
      });
      setQuickEnquiryForm({
        name: "",
        countryCode: "+91",
        phone: "",
        email: "",
        service_type: "Website Development",
        website: "",
        source: "Direct",
        message: "",
      });
      setShowAddEnquiryModal(false);
    } catch {
      // Error toast handled in parent
    } finally {
      setIsSavingQuickAdd(false);
    }
  };

  const handleQuickAddLeadSubmit = async (e) => {
    e.preventDefault();
    if (!quickLeadForm.name.trim()) {
      toast.error("Please fill in lead name.");
      return;
    }
    if (!onAddLead) return;
    setIsSavingQuickAdd(true);
    try {
      const created = await onAddLead({
        ...quickLeadForm,
        countryCode: quickLeadForm.phone.trim() ? quickLeadForm.countryCode : "",
        isLead: true,
      });
      if (created !== null) {
        setQuickLeadForm({
          name: "",
          countryCode: "+91",
          phone: "",
          email: "",
          leadType: "Hot",
          notes: "",
          website: "",
          source: "Website",
          service_type: "",
          lead_category: "",
        });
        setShowAddLeadModal(false);
      }
    } finally {
      setIsSavingQuickAdd(false);
    }
  };

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (yearDropdownRef.current && !yearDropdownRef.current.contains(event.target)) {
        setIsYearDropdownOpen(false);
      }
      if (monthDropdownRef.current && !monthDropdownRef.current.contains(event.target)) {
        setIsMonthDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Lock scroll when any modal is open
  useScrollLock(showNotifications || showViewAllModal || showAppSwitcher || showAddEnquiryModal || showAddLeadModal);

  // Load user from localStorage and sync year with data
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user) setCurrentUser(user);

    // Sync selectedYear with latest data available
    const dataYears = [
      ...clients.map(c => c.joinedDate ? new Date(c.joinedDate).getFullYear() : null),
      ...enquiries.map(e => e.date ? new Date(e.date).getFullYear() : null),
      ...leads.map(l => l.joinedDate ? new Date(l.joinedDate).getFullYear() : null)
    ].filter(Boolean);

    if (dataYears.length > 0) {
      const latestYear = Math.max(...dataYears).toString();
      setSelectedYear(latestYear);
    }
  }, [clients.length, enquiries.length, leads.length]);

  // Helper functions
  function isToday(date) {
    const d = parseLocalDate(date);
    const today = new Date();
    return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
  }

  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;
    // If it's already a full URL (starts with http), return as-is
    if (imagePath.startsWith('http')) return imagePath;
    // If it's a relative path, prepend BASE_URL
    return BASE_URL + imagePath;
  };

  function isMissed(date) {
    return parseLocalDate(date) < new Date();
  }

  const handleAddToCalendar = async (f) => {
    try {
      const startTime = parseLocalDate(f.dueDate);
      const endTime = new Date(startTime.getTime() + 30 * 60000); // 30 mins later

      const client = clients.find(
        (c) =>
          (f.clientId && (c.id == f.clientId || c.client_id == f.clientId)) ||
          (f.leadId && (c.lead_id == f.leadId || c.id == f.leadId)),
      );

      const eventData = {
        title: `Follow-up: ${f.title}`,
        description: `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n 📋 Follow-up Title\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n 📌 TITLE:     ${f.title}\n 👤 CLIENT:    ${client?.name || "N/A"}\n 🏢 COMPANY:   ${client?.company || "N/A"}\n 📞 MODE:      ${f.followup_mode || "Call"}\n\n ──────────────────────────────\n 📝 DESCRIPTION:\n ${f.description || "No description provided."}\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\nGenerated via Parivartan CRM`,
        start: startTime,
        end: endTime
      };

      toast.promise(addToGoogleCalendar(eventData), {
        loading: 'Connecting to Google Calendar...',
        success: 'Event added to your calendar!',
        error: 'Failed to add event to calendar.'
      });
    } catch (error) {
      console.error(error);
      toast.error("Could not sync with Google Calendar.");
    }
  };


  // Calculate stats
  const newEnquiries = enquiries.filter((e) => (e.status || "").toLowerCase() === "new");
  const pendingTasks = followUps.filter((f) => f.status === "pending" && isToday(f.dueDate || f.followup_date));
  const missedTasks = followUps.filter((f) => isMissed(f.dueDate) && f.status === "pending");
  const completedTasks = followUps.filter((f) => f.status === "completed");
  const displayTasks = activeTaskTab === "Pending" ? pendingTasks : activeTaskTab === "Overdue" ? missedTasks : completedTasks;
  const totalNotifications = unreadCount;
  const newEnquiriesCount = newEnquiries.length;

  const leadCount = leads.filter((l) => l.status === "Lead").length;
  const convertedLeadCount = leads.filter(
    (l) =>
      l.isConverted ||
      (l.status || "").toLowerCase() === "converted" ||
      (l.lead_status || "").toLowerCase() === "converted"
  ).length;
  const clientCount = clients.filter((c) => c.status === "Active").length;
  const totalEnquiries = enquiries.length;
  const convertedEnquiriesCount = enquiries.filter(
    (e) => (e.status || "").toLowerCase() === "converted"
  ).length;
  const totalProjectsCount = projects.length;
  const inProgressProjectsCount = projects.filter((p) => {
    const s = (p.status || "").toLowerCase();
    return s === "in progress" || s === "active";
  }).length;
  const conversionRate =
    leads.length > 0
      ? Math.round((convertedLeadCount / leads.length) * 100)
      : totalEnquiries > 0
      ? Math.round((convertedEnquiriesCount / totalEnquiries) * 100)
      : 0;

  const getProjectsLast6Months = () => {
    const data = [];
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(today.getMonth() - i);
      const targetDate = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      const count = projects.filter((p) => {
        const dt = p.onboardingDate || p.start_date || p.created_at;
        return dt ? parseLocalDate(dt) <= targetDate : true;
      }).length;
      data.push({ value: count });
    }
    return data;
  };

  const getProjectsTrendAndBadge = () => {
    const todayCount = projects.filter((p) =>
      isToday(p.onboardingDate || p.start_date || p.created_at)
    ).length;
    const badge = inProgressProjectsCount > 0 ? `${inProgressProjectsCount} Active` : "Steady";
    return {
      badge,
      trend: todayCount > 0 ? `+${todayCount} today` : undefined,
      trendUp: todayCount > 0,
    };
  };

  const projectsInfo = getProjectsTrendAndBadge();

  // Helper for monthly aggregation
  const getLast6MonthsData = (items, dateField) => {
    const data = [];
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(today.getMonth() - i);
      const targetYear = d.getFullYear();
      const targetMonth = d.getMonth();

      const count = items.filter(item => {
        const itemDate = parseLocalDate(item[dateField]);
        return itemDate.getFullYear() === targetYear && itemDate.getMonth() === targetMonth;
      }).length;

      data.push({ value: count });
    }
    return data;
  };

  // Get cumulative leads data for trailing 6 months
  const getLeadsLast6Months = () => {
    const data = [];
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(today.getMonth() - i);
      const targetDate = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      const count = leads.filter(l => l.status === "Lead" && parseLocalDate(l.joinedDate) <= targetDate).length;
      data.push({ value: count });
    }
    return data;
  };

  // Get cumulative clients data for trailing 6 months
  const getClientsLast6Months = () => {
    const data = [];
    const today = new Date();
    const activeClients = clients.filter(c => c.status === "Active");
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(today.getMonth() - i);
      const targetDate = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      const count = activeClients.filter(c => parseLocalDate(c.joinedDate) <= targetDate).length;
      data.push({ value: count });
    }
    return data;
  };

  // Get cumulative conversion rate data for trailing 6 months
  const getConversionRateLast6Months = () => {
    const data = [];
    const today = new Date();

    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(today.getMonth() - i);
      const year = d.getFullYear();
      const month = d.getMonth();

      const monthEnquiries = enquiries.filter(e => {
        const ed = parseLocalDate(e.date);
        return ed.getFullYear() === year && ed.getMonth() === month;
      }).length;

      const monthClients = clients.filter(c => {
        const cd = parseLocalDate(c.joinedDate);
        return c.status === "Active" &&
          cd.getFullYear() === year &&
          cd.getMonth() === month;
      }).length;

      const rate = monthEnquiries > 0
        ? Math.round((monthClients / monthEnquiries) * 100) : 0;

      data.push({ value: rate });
    }
    return data;
  };

  // Dynamic calculations for Stat Cards
  const enquiriesToday = enquiries.filter(e => isToday(e.date)).length;

  const getLeadsTrendAndBadge = () => {
    const today = new Date();
    const getDiffDays = (d) => {
      const diffTime = today - parseLocalDate(d);
      return diffTime / (1000 * 60 * 60 * 24);
    };
    const last7 = leads.filter(l => l.status === "Lead" && getDiffDays(l.joinedDate) <= 7).length;
    const prev7 = leads.filter(l => l.status === "Lead" && getDiffDays(l.joinedDate) > 7 && getDiffDays(l.joinedDate) <= 14).length;

    let badge = "Steady";
    if (last7 > prev7) {
      badge = "Growing";
    } else if (last7 < prev7 && prev7 > 0) {
      badge = "Declining";
    }

    const todayCount = leads.filter(l => l.status === "Lead" && isToday(l.joinedDate)).length;
    return {
      badge,
      trend: todayCount > 0 ? `+${todayCount} today` : undefined,
      trendUp: todayCount > 0
    };
  };

  const getClientsTrendAndBadge = () => {
    const today = new Date();
    const getDiffDays = (d) => {
      const diffTime = today - parseLocalDate(d);
      return diffTime / (1000 * 60 * 60 * 24);
    };
    const last30 = clients.filter(c => c.status === "Active" && getDiffDays(c.joinedDate) <= 30).length;
    const badge = last30 > 0 ? `+${last30} New` : "Retained";

    const todayCount = clients.filter(c => c.status === "Active" && isToday(c.joinedDate)).length;
    return {
      badge,
      trend: todayCount > 0 ? `+${todayCount} today` : undefined,
      trendUp: todayCount > 0
    };
  };

  const getConversionTrendAndBadge = () => {
    const getDiffDays = (d) => {
      const today = new Date();
      return (today - parseLocalDate(d)) / (1000 * 60 * 60 * 24);
    };

    // Badge based on rate
    let badge = "Low";
    if (conversionRate >= 60) badge = "High";
    else if (conversionRate >= 30) badge = "Medium";

    // This week vs last week (Converted Leads / Total Leads)
    const isConvertedLead = (l) =>
      l.isConverted ||
      (l.status || "").toLowerCase() === "converted" ||
      (l.lead_status || "").toLowerCase() === "converted";

    const thisWeekLeads = leads.filter(l => getDiffDays(l.joinedDate) <= 7);
    const thisWeekConverted = thisWeekLeads.filter(isConvertedLead).length;

    const lastWeekLeads = leads.filter(l =>
      getDiffDays(l.joinedDate) > 7 && getDiffDays(l.joinedDate) <= 14
    );
    const lastWeekConverted = lastWeekLeads.filter(isConvertedLead).length;

    const thisWeekRate = thisWeekLeads.length > 0
      ? Math.round((thisWeekConverted / thisWeekLeads.length) * 100) : 0;
    const lastWeekRate = lastWeekLeads.length > 0
      ? Math.round((lastWeekConverted / lastWeekLeads.length) * 100) : 0;

    const diff = thisWeekRate - lastWeekRate;
    const trend = diff !== 0 ? `${diff > 0 ? "+" : ""}${diff}% this week` : undefined;
    const trendUp = diff > 0;

    return { badge, trend, trendUp };
  };

  const leadsInfo = getLeadsTrendAndBadge();
  const clientsInfo = getClientsTrendAndBadge();
  const conversionInfo = getConversionTrendAndBadge();


  // Chart data
  function getChartData() {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const yearNum = parseInt(selectedYear);
    const convertedClients = leads.filter(l => l.status === "Converted");

    if (selectedMonth === "All") {
      const prevYearNum = yearNum - 1;
      return months.map((month, index) => {
        const monthlyEnquiries = enquiries.filter(e => {
          const d = new Date(e.date);
          return d.getFullYear() === yearNum && d.getMonth() === index;
        }).length;

        const monthlyClients = convertedClients.filter(l => {
          const d = new Date(l.lastContact || l.joinedDate);
          return d.getFullYear() === yearNum && d.getMonth() === index;
        }).length;

        const monthlyLeads = leads.filter(l => {
          const d = new Date(l.joinedDate);
          return d.getFullYear() === yearNum && d.getMonth() === index;
        }).length;

        // Conversion rate: Enquiries to Clients (%)
        const conversionRate = monthlyEnquiries > 0 ? Math.min(100, Math.round((monthlyClients / monthlyEnquiries) * 100)) : 0;

        // Previous year conversion rate from real data
        const prevMonthlyEnquiries = enquiries.filter(e => {
          const d = new Date(e.date);
          return d.getFullYear() === prevYearNum && d.getMonth() === index;
        }).length;
        const prevMonthlyClients = convertedClients.filter(l => {
          const d = new Date(l.lastContact || l.joinedDate);
          return d.getFullYear() === prevYearNum && d.getMonth() === index;
        }).length;
        const previousYear = prevMonthlyEnquiries > 0 ? Math.min(100, Math.round((prevMonthlyClients / prevMonthlyEnquiries) * 100)) : 0;

        return {
          name: month,
          enquiries: monthlyEnquiries,
          clients: monthlyClients,
          leads: monthlyLeads,
          conversion: conversionRate,
          previousYear,
        };
      });
    }

    // Weekly for specific month
    const monthIndex = months.indexOf(selectedMonth);
    const prevYearNum = yearNum - 1;
    return [1, 2, 3, 4].map(week => {
      const startDay = (week - 1) * 7 + 1;
      const endDay = week === 4 ? 31 : week * 7;

      const weeklyEnquiries = enquiries.filter(e => {
        const d = new Date(e.date);
        return d.getFullYear() === yearNum && d.getMonth() === monthIndex && d.getDate() >= startDay && d.getDate() <= endDay;
      }).length;

      const weeklyClients = convertedClients.filter(l => {
        const d = new Date(l.lastContact || l.joinedDate);
        return d.getFullYear() === yearNum && d.getMonth() === monthIndex && d.getDate() >= startDay && d.getDate() <= endDay;
      }).length;

      const weeklyLeads = leads.filter(l => {
        const d = new Date(l.joinedDate);
        return d.getFullYear() === yearNum && d.getMonth() === monthIndex && d.getDate() >= startDay && d.getDate() <= endDay;
      }).length;

      const conversionRate = weeklyEnquiries > 0 ? Math.min(100, Math.round((weeklyClients / weeklyEnquiries) * 100)) : 0;

      // Previous year conversion rate from real data
      const prevWeeklyEnquiries = enquiries.filter(e => {
        const d = new Date(e.date);
        return d.getFullYear() === prevYearNum && d.getMonth() === monthIndex && d.getDate() >= startDay && d.getDate() <= endDay;
      }).length;
      const prevWeeklyClients = convertedClients.filter(l => {
        const d = new Date(l.lastContact || l.joinedDate);
        return d.getFullYear() === prevYearNum && d.getMonth() === monthIndex && d.getDate() >= startDay && d.getDate() <= endDay;
      }).length;
      const previousYear = prevWeeklyEnquiries > 0 ? Math.min(100, Math.round((prevWeeklyClients / prevWeeklyEnquiries) * 100)) : 0;

      return {
        name: `Week ${week}`,
        enquiries: weeklyEnquiries,
        clients: weeklyClients,
        leads: weeklyLeads,
        conversion: conversionRate,
        previousYear,
      };
    });
  }

  const chartData = getChartData();

  // Dynamic years for dropdown
  const availableYears = (() => {
    const currentYear = new Date().getFullYear();
    const dataYears = [
      ...clients.map(c => c.joinedDate ? new Date(c.joinedDate).getFullYear() : null),
      ...enquiries.map(e => e.date ? new Date(e.date).getFullYear() : null),
      ...leads.map(l => l.joinedDate ? new Date(l.joinedDate).getFullYear() : null)
    ].filter(Boolean);

    const yearSet = new Set([currentYear, ...dataYears]);
    return Array.from(yearSet).sort((a, b) => b - a).map(String);
  })();

  // Show loading state
  if (loading) {
    return (
      <div className="w-full flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
          <p className="text-sm text-black">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full relative lg:flex lg:flex-col lg:h-[calc(100vh-140px)]">
      <div className="space-y-4 md:space-y-5 animate-fade-in w-full lg:flex-1 lg:min-h-0 lg:flex lg:flex-col relative z-0">
        <div className="flex flex-col lg:flex-row justify-between items-center gap-6 lg:gap-4 animate-fade-in relative z-50 shrink-0 w-full" style={{ animationDelay: '100ms' }}>
          <div className="max-w-2xl shrink-0 text-center lg:text-left w-full lg:w-auto">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary tracking-tight mb-2">
              Welcome {currentUser?.full_name?.split(' ')[0] || 'Admin'} 
            </h2>
            <p className="text-sm text-textMuted font-medium leading-relaxed">
                Let's build something remarkable today.
            </p>
          </div>

          <div className="flex items-center justify-between sm:justify-end w-full lg:w-auto gap-5 relative z-20">
            {/* Icons Group */}
            <div className="flex items-center gap-3 order-1">
              {/* App Switcher */}
              {currentUser?.role === 'Super Admin' && (
                <div className="relative shrink-0 group">
                <button
                  onClick={() => setShowAppSwitcher(!showAppSwitcher)}
                  className={`w-11 h-11 rounded-full border border-slate-200 bg-white flex items-center justify-center transition-all ${showAppSwitcher
                    ? "text-primary shadow-md"
                    : "text-black hover:bg-slate-50 shadow-sm"
                    }`}
                >
                  <Globe size={18} strokeWidth={2.5} />
                </button>
                <div className="absolute top-[calc(100%+8px)] left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-[#18254D] text-white text-[10px] font-bold px-2.5 py-1.5 rounded-[6px] whitespace-nowrap pointer-events-none z-[100] shadow-md">
                  Parivartan Hub
                </div>
                {showAppSwitcher && createPortal(
                <>
                  <div
                    className="fixed inset-0 z-[1000] bg-slate-900/10 backdrop-blur-[2px]"
                    onClick={() => setShowAppSwitcher(false)}
                  />
                  <div className="fixed top-24 left-4 right-4 sm:left-auto md:right-24 w-auto sm:w-[350px] bg-white rounded-2xl shadow-[0_20px_50px_-12px_rgba(24,37,77,0.15)] border border-slate-100/85 overflow-hidden animate-pop z-[1001] p-5">
                    <h3 className="text-[13px] font-bold text-black tracking-wider mb-4 px-1">Parivartan Hub</h3>
                    <div className="grid grid-cols-3 gap-2.5">

                      {/* HR Portal App */}
                      <button 
                        onClick={() => {
                          setShowAppSwitcher(false);
                          const form = document.createElement("form");
                          form.method = "POST";
                          form.action = "https://hrportal.eparivartan.com/admin/login";
                          form.target = "_blank";
                          const emailInput = document.createElement("input");
                          emailInput.type = "hidden";
                          emailInput.name = "email";
                          emailInput.value = "eparivartan@gmail.com";
                          form.appendChild(emailInput);
                          const passwordInput = document.createElement("input");
                          passwordInput.type = "hidden";
                          passwordInput.name = "password";
                          passwordInput.value = "admin@2026";
                          form.appendChild(passwordInput);
                          document.body.appendChild(form);
                          form.submit();
                          document.body.removeChild(form);
                        }}
                        className="flex flex-col items-center justify-center gap-2 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors group"
                        title="Shift to HR Portal"
                      >
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md border border-gray-200 group-hover:shadow-xl transition-all bg-white">
                          <img src={favIcon} alt="HR" className="w-8 h-8 object-contain" />
                        </div>
                        <span className="text-[11px] font-bold text-[#18254D] text-center">HR Portal</span>
                      </button>

                      {/* Careers Portal App */}
                      <button 
                        onClick={() => {
                          setShowAppSwitcher(false);
                          try {
                            navigator.clipboard.writeText("Password@123");
                            toast.success("Careers portal opening! Password copied to clipboard.", { id: "careers-login" });
                          } catch {}
                          window.open("https://careers.eparivartan.com/#/admin", "_blank");
                        }}
                        className="flex flex-col items-center justify-center gap-2 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors group"
                        title="Shift to Careers Portal"
                      >
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md border border-purple-100 group-hover:shadow-xl transition-all bg-purple-50 text-purple-600">
                          <Briefcase size={22} />
                        </div>
                        <span className="text-[11px] font-bold text-[#18254D] text-center">Careers</span>
                      </button>

                      {/* Invoice App */}
                      <button 
                        onClick={() => {
                          setShowAppSwitcher(false);
                          openInvoicePortal();
                        }}
                        className="flex flex-col items-center justify-center gap-2 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors group relative"
                        title="Open Invoice Portal"
                      >
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md border border-sky-100 group-hover:shadow-xl transition-all bg-sky-50 text-sky-600">
                          <img src={favIcon} alt="Invoice" className="w-8 h-8 object-contain" />
                        </div>
                        <span className="text-[11px] font-bold text-[#18254D] text-center">Invoice</span>
                      </button>
                    </div>
                  </div>
                </>,
                document.body
              )}
            </div>
          )}

            {/* Notifications */}
            <div
              className="relative shrink-0"
              ref={dropdownRef}
            >
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className={`w-11 h-11 rounded-full border border-slate-100/90 bg-white flex items-center justify-center transition-all shadow-sm hover:shadow hover:bg-slate-50 relative ${showNotifications
                  ? "ring-2 ring-[#56B82F]/30"
                  : ""
                  }`}
                aria-label="Notifications"
              >
                <div className="relative flex items-center justify-center">
                  <Bell size={20} className="text-black" strokeWidth={1.9} />
                  {(totalNotifications > 0 || unreadCount > 0) && !showNotifications && (
                    <span className="w-2.5 h-2.5 bg-[#EF4444] rounded-full ring-2 ring-white absolute -top-1 -right-1" />
                  )}
                </div>
              </button>
              {showNotifications && createPortal(
                <>
                  <div
                    className="fixed inset-0 z-[1000] bg-slate-900/10 backdrop-blur-[2px]"
                    onClick={() => setShowNotifications(false)}
                  />
                  <div className="fixed top-24 left-4 right-4 sm:left-auto md:right-10 w-auto sm:w-full sm:max-w-[380px] bg-white rounded-[24px] shadow-[0_20px_50px_-12px_rgba(24,37,77,0.15)] border border-slate-100/85 overflow-hidden animate-pop z-[1001]">

                    {/* HEADER */}
                    <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 bg-[#EFF6FF] text-[#3B82F6] rounded-full flex items-center justify-center relative">
                          <Bell size={18} strokeWidth={2} />
                          {unreadCount > 0 && (
                            <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-blue-600 rounded-full border-2 border-[#EFF6FF]" />
                          )}
                        </div>
                        <h3 className="text-base font-bold text-[#18254D]">
                          Notifications
                        </h3>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <button
                          onClick={handleMarkAllRead}
                          disabled={unreadCount === 0}
                          className={`text-[11px] font-bold transition-colors ${
                            unreadCount === 0
                              ? "text-slate-300 cursor-not-allowed"
                              : "text-[#3B82F6] hover:text-blue-700 cursor-pointer"
                          }`}
                        >
                          Mark all as read
                        </button>
                        <button
                          onClick={() => setShowNotifications(false)}
                          className="w-7 h-7 rounded-full bg-slate-50 text-black hover:bg-slate-100 flex items-center justify-center transition-colors"
                        >
                          <X size={14} strokeWidth={2.5} />
                        </button>
                      </div>
                    </div>

                    {/* BODY / LIST */}
                    <div className="max-h-[380px] overflow-y-auto no-scrollbar">
                      {allNotificationsList.length === 0 ? (
                        <div className="py-12 flex flex-col items-center justify-center text-center opacity-40">
                          <Inbox size={32} strokeWidth={1} className="mb-2 text-slate-300" />
                          <p className="text-[11px] font-bold tracking-widest uppercase text-black">
                            No notifications
                          </p>
                        </div>
                      ) : (
                        allNotificationsList.map((n) => (
                          <div
                            key={n.id}
                            className="flex items-center px-5 py-3 hover:bg-slate-50/70 transition-all cursor-pointer border-b border-slate-100 last:border-0 relative"
                            onClick={() => handleNotifClick(n)}
                          >
                            {/* Unread indicator */}
                            <div className="w-4 flex items-center justify-start shrink-0">
                              {n.status === "new" && (
                                <span className="w-1.5 h-1.5 bg-blue-600 rounded-full" />
                              )}
                            </div>

                            {/* Avatar */}
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 mr-3 ${n.avatarColor}`}>
                              {n.avatar}
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0 pr-3">
                              <h4 className="text-[12px] font-bold text-[#18254D] leading-tight mb-0.5">
                                {n.name}
                              </h4>
                              <p className="text-[11px] text-black font-medium leading-normal mb-1 line-clamp-2">
                                {renderSubtitle(n.subtitle)}
                              </p>
                              <div className="flex items-center gap-1 text-[9px] text-black font-semibold">
                                <Clock size={10} className="text-black shrink-0" />
                                <span>{n.time}</span>
                              </div>
                            </div>

                            {/* Badges / Chevron */}
                            <div className="flex items-center gap-2 shrink-0">
                              {n.status === "new" && (
                                <span className="text-[8px] font-extrabold text-[#3B82F6] bg-[#EFF6FF] px-1.5 py-0.5 rounded-md tracking-wider">
                                  NEW
                                </span>
                              )}
                              <ChevronRight size={14} className="text-slate-400" />
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* FOOTER */}
                    <div className="p-3 bg-slate-50/50 border-t border-slate-100 text-center rounded-b-[24px]">
                      <button
                        onClick={() => {
                          onNavigate("enquiries");
                          setShowNotifications(false);
                        }}
                        className="text-[11px] font-bold text-[#3B82F6] hover:text-blue-700 transition-colors flex items-center justify-center gap-1 mx-auto"
                      >
                        View all activity
                        <ArrowRight size={12} strokeWidth={2.5} />
                      </button>
                    </div>

                  </div>
                </>,
                document.body
              )}
            </div>
            </div> {/* End Icons Group */}

            {/* Profile Section (Matches Careers Admin Style) */}
            <div className="order-2 flex items-center gap-3.5 min-w-max select-none">
              <div className="text-right flex flex-col justify-center">
                <p className="text-[15px] sm:text-[16px] font-bold text-[#18254D] leading-snug tracking-tight">
                  {currentUser?.full_name || 'Careers Admin'}
                </p>
                <p className="text-[11px] font-semibold text-black tracking-wider uppercase leading-none mt-0.5">
                  {currentUser?.role || 'Super Admin'}
                </p>
              </div>
              {currentUser?.image && !avatarError ? (
                <img
                  src={getImageUrl(currentUser.image)}
                  alt="Profile"
                  onError={() => setAvatarError(true)}
                  className="w-12 h-12 rounded-full object-cover shadow-sm ring-2 ring-white shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#56B82F] flex items-center justify-center shadow-md ring-2 ring-white shrink-0">
                  <span className="text-2xl font-bold text-white leading-none">
                    {currentUser?.full_name?.trim()?.charAt(0).toUpperCase() || "A"}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 shrink-0">
          <StatCard
            title="New Enquiries"
            value={newEnquiriesCount.toString()}
            trend={enquiriesToday > 0 ? `+${enquiriesToday} today` : undefined}
            trendUp={enquiriesToday > 0}
            icon={<Mail size={20} />}
            delay={150}
            colorClass="blue"
            strokeColor="#3B82F6"
            data={getLast6MonthsData(enquiries, 'date')}
            onClick={() => onNavigate("enquiries")}
            onAddClick={() => setShowAddEnquiryModal(true)}
            addTitle="Add New Enquiry"
          />
          <StatCard
            title="Total Leads"
            value={leadCount.toString()}
            badge={leadsInfo.badge}
            trend={leadsInfo.trend}
            trendUp={leadsInfo.trendUp}
            icon={<UserPlus size={20} />}
            delay={200}
            colorClass="teal"
            strokeColor="#2DD4BF"
            data={getLeadsLast6Months()}
            onClick={() => onNavigate("leads")}
            onAddClick={() => setShowAddLeadModal(true)}
            addTitle="Add New Lead"
          />
          <StatCard
            title="Total Clients"
            value={clientCount.toString()}
            badge={clientsInfo.badge}
            trend={clientsInfo.trend}
            trendUp={clientsInfo.trendUp}
            icon={<Users size={20} />}
            delay={250}
            colorClass="purple"
            strokeColor="#A855F7"
            data={getClientsLast6Months()}
            onClick={() => onNavigate("clients")}
          />
          <StatCard
            title="Total Projects"
            value={totalProjectsCount.toString()}
            badge={projectsInfo.badge}
            trend={projectsInfo.trend}
            trendUp={projectsInfo.trendUp}
            icon={<Briefcase size={20} />}
            delay={300}
            colorClass="orange"
            strokeColor="#F97316"
            data={getProjectsLast6Months()}
            onClick={() => onNavigate("projects")}
          />
        </div>


        <div className="flex flex-col lg:flex-row gap-4 md:gap-5 animate-fade-in-up lg:flex-1 lg:min-h-0" style={{ animationDelay: '350ms' }}>
          <div className="w-full lg:w-[35%] xl:w-[30%] bg-white rounded-xl shadow-[0_6px_28px_rgba(24,37,77,0.08)] border border-slate-200 flex flex-col min-h-[420px] lg:min-h-0 lg:h-full overflow-hidden">
            {/* Header */}
            <div className="bg-white border-b border-slate-100 px-5 py-3.5">
              <div className="flex flex-row justify-between items-center">
                <div className="flex gap-3 items-center">
                  <div className="text-black">
                    <CheckCircle2 size={24} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-black tracking-tight">Follow Ups</h3>
                    <p className="text-[12px] text-black font-medium">{displayTasks.length} {activeTaskTab.toLowerCase()}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    onNavigate("followups");
                  }}
                  className="text-[12px] font-bold text-black hover:text-black/70 flex items-center gap-1 transition-colors"
                >
                  View all <ChevronRight size={14} strokeWidth={3} />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-100 bg-white">
              <button
                onClick={() => setActiveTaskTab("Pending")}
                className={`px-4 py-1.5 rounded-full text-[11px] font-bold transition-all flex items-center gap-1.5 border ${activeTaskTab === "Pending" ? "bg-[#FFF9ED] text-[#B45309] border-[#FDE68A] shadow-sm" : "bg-white text-black border-slate-200 hover:bg-slate-50 hover:text-black"}`}
              >
                <Clock size={12} />
                Pending
              </button>
              <button
                onClick={() => setActiveTaskTab("Overdue")}
                className={`px-4 py-1.5 rounded-full text-[11px] font-bold transition-all flex items-center gap-1.5 border ${activeTaskTab === "Overdue" ? "bg-red-50 text-red-600 border-red-200 shadow-sm" : "bg-white text-black border-slate-200 hover:bg-slate-50 hover:text-black"}`}
              >
                <AlertCircle size={12} />
                Overdue
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar animate-fade-in bg-slate-50/50" key={activeTaskTab}>
              {displayTasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6">
                  <CheckCircle2 size={32} className="text-slate-200 mb-3" />
                  <p className="text-[10px] font-bold text-black tracking-widest uppercase">
                    No Tasks Here
                  </p>
                </div>
              ) : (
                displayTasks.slice(0, 4).map((f) => {
                  const client = clients.find(
                    (c) =>
                      (f.clientId && (c.id == f.clientId || c.client_id == f.clientId)) ||
                      (f.leadId && (c.lead_id == f.leadId || c.id == f.leadId)),
                  );
                  const isOverdue = isMissed(f.dueDate) && f.status === "pending";
                  return (
                    <div
                      key={`dash-task-${f.id}`}
                      onClick={() => {
                        if (!client) return;
                        onSelectFollowUp(client);
                      }}
                      className={`px-5 py-4 flex items-center justify-between border-b border-slate-100 last:border-0 hover:bg-white transition-colors cursor-pointer bg-slate-50/30 group`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Avatar */}
                        <div className="w-[36px] h-[36px] rounded-full bg-slate-900 text-white flex items-center justify-center text-[14px] font-bold shrink-0 border-2 border-white shadow-sm">
                          {client ? client.name.charAt(0).toUpperCase() : "T"}
                        </div>
                        
                        <div className="flex flex-col min-w-0 pr-2">
                          <div className="flex items-center gap-2 mb-0.5">
                            <h4 className="text-[12px] font-semibold text-[#18254D] truncate group-hover:text-primary transition-colors">
                              {f.title}
                            </h4>
                            {isOverdue ? (
                              <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-red-100 text-red-600 shrink-0 tracking-wider">OVERDUE</span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-[#18254D] text-white shrink-0 tracking-wider">NEW</span>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-1.5 text-[11px] font-medium">
                            {client && (
                              <span className="text-black truncate max-w-[120px]">
                                {client.name}
                              </span>
                            )}
                            {client && <span className="text-slate-300 shrink-0">•</span>}
                            <span className={`flex items-center gap-1 shrink-0 whitespace-nowrap ${isOverdue ? "text-red-500" : "text-[#15B49F]"}`}>
                              <Calendar size={10} strokeWidth={2.5} />
                              {parseLocalDate(f.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Icon */}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isOverdue ? "bg-red-50 text-red-500" : "bg-[#E6F8F5] text-[#15B49F]"}`}>
                         <CheckCircle2 size={18} strokeWidth={3} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
          <div className="w-full lg:w-[65%] xl:w-[70%] bg-[#FFFFFF] p-4 sm:p-6 rounded-xl shadow-[0_6px_28px_rgba(24,37,77,0.08)] border border-slate-200 flex flex-col h-[480px] lg:h-full overflow-hidden">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <h3 className="text-base font-bold text-primary tracking-tight">
                  Conversion Rate
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex gap-2">
                  {/* Custom Year Dropdown */}
                  <div className="relative" ref={yearDropdownRef}>
                    <button
                      onClick={() => setIsYearDropdownOpen(!isYearDropdownOpen)}
                      className="flex items-center justify-between gap-2 px-3 py-1.5 bg-white border border-slate-200/70 rounded-xl text-[12px] font-semibold text-[#18254D] hover:bg-slate-50 hover:border-slate-300 transition-all min-w-[90px] shadow-sm active:scale-[0.98] outline-none group"
                    >
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-black" />
                        <span>{selectedYear}</span>
                      </div>
                      <ChevronDown
                        size={14}
                        strokeWidth={2.5}
                        className={`transition-transform duration-300 text-black ${isYearDropdownOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {isYearDropdownOpen && (
                      <div className="absolute top-full right-0 mt-2 bg-white border border-slate-100/85 rounded-2xl shadow-[0_12px_30px_-6px_rgba(24,37,77,0.12)] overflow-hidden z-[90] animate-pop origin-top w-28 no-scrollbar">
                        {availableYears.map((y) => (
                          <button
                            key={`dash-year-${y}`}
                            onClick={() => {
                              setSelectedYear(y);
                              setIsYearDropdownOpen(false);
                            }}
                            className={`w-full text-left px-4 py-2 text-[12px] font-medium transition-colors ${selectedYear === y
                              ? "bg-[#18254D] text-white"
                              : "text-[#18254D] hover:bg-slate-50"
                              }`}
                          >
                            {y}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Custom Month Dropdown */}
                  <div className="relative" ref={monthDropdownRef}>
                    <button
                      onClick={() =>
                        setIsMonthDropdownOpen(!isMonthDropdownOpen)
                      }
                      className="flex items-center justify-between gap-2 px-3 py-1.5 bg-white border border-slate-200/70 rounded-xl text-[12px] font-semibold text-[#18254D] hover:bg-slate-50 hover:border-slate-300 transition-all min-w-[105px] shadow-sm active:scale-[0.98] outline-none group"
                    >
                      <span>
                        {selectedMonth === "All" ? "All Months" : selectedMonth}
                      </span>
                      <ChevronDown
                        size={14}
                        strokeWidth={2.5}
                        className={`transition-transform duration-300 text-black ${isMonthDropdownOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {isMonthDropdownOpen && (
                      <div className="absolute top-full right-0 mt-2 bg-white border border-slate-100/85 rounded-2xl shadow-[0_12px_30px_-6px_rgba(24,37,77,0.12)] overflow-hidden z-[90] animate-pop origin-top w-36 max-h-60 overflow-y-auto no-scrollbar">
                        {[
                          "All",
                          "Jan",
                          "Feb",
                          "Mar",
                          "Apr",
                          "May",
                          "Jun",
                          "Jul",
                          "Aug",
                          "Sep",
                          "Oct",
                          "Nov",
                          "Dec",
                        ].map((m) => (
                          <button
                            key={`dash-month-${m}`}
                            onClick={() => {
                              setSelectedMonth(m);
                              setIsMonthDropdownOpen(false);
                            }}
                            className={`w-full text-left px-4 py-2 text-[12px] font-medium transition-colors ${selectedMonth === m
                              ? "bg-[#18254D] text-white"
                              : "text-[#18254D] hover:bg-slate-50"
                              }`}
                          >
                            {m === "All" ? "All Months" : m}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex-1 w-full mt-2 relative" style={{ minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                <ComposedChart data={chartData} margin={{ top: 10, right: 0, left: -10, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#F1F5F9"
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#000000", fontSize: 10, fontWeight: 600 }}
                  />
                  <YAxis
                    yAxisId="left"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#000000", fontSize: 10, fontWeight: 600 }}
                    width={45}
                    allowDecimals={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#F97316", fontSize: 10, fontWeight: 600 }}
                    tickFormatter={(v) => `${v}%`}
                    domain={[0, 100]}
                    width={35}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E2E8F0",
                      fontSize: "10px",
                    }}
                    formatter={(value, name) => {
                      if (name === "Conversion Rate %") return [`${value}%`, name];
                      return [value, name];
                    }}
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="enquiries"
                    stroke="#3B82F6"
                    fill="#3B82F6"
                    fillOpacity={0.1}
                    strokeWidth={2}
                    name="Total Enquiries"
                    dot={false}
                    activeDot={{ r: 6, fill: "#3B82F6" }}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="leads"
                    stroke="#2DD4BF"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                    name="Total Lead Converted"
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="clients"
                    stroke="#A855F7"
                    strokeWidth={2}
                    dot={{ r: 3.5, stroke: "#A855F7", strokeWidth: 2, fill: "#FFF" }}
                    activeDot={{ r: 5 }}
                    name="Total Clients Converted"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="conversion"
                    stroke="#F97316"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, stroke: "#F97316", strokeWidth: 2, fill: "#FFF" }}
                    activeDot={{ r: 6, fill: "#F97316" }}
                    name="Conversion Rate %"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

          </div>
        </div>
        {/* View All Follow-ups Selection Modal */}
        {
          showViewAllModal &&
          createPortal(
            <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">

              {/* BACKDROP */}
              <div
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-md transition-opacity duration-200"
                onClick={() => setShowViewAllModal(false)}
              />

              {/* MODAL */}
              <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-sm overflow-hidden animate-pop">

                {/* HEADER */}
                <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                  <h3 className="text-sm font-bold text-[#18254D] tracking-tight">
                    View Follow-ups
                  </h3>

                  <button
                    onClick={() => setShowViewAllModal(false)}
                    className="p-1.5 hover:bg-slate-200 rounded-xl text-slate-400 transition-all"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* BODY */}
                <div className="p-4 space-y-3">

                  {/* Reference Follow-ups */}
                  <button
                    onClick={() => {
                      onNavigate("followups-clients", viewAllTab);
                      setShowViewAllModal(false);
                    }}
                    className="w-full flex items-center justify-between p-4 bg-slate-50 rounded-2xl hover:bg-[#18254D] hover:text-white transition-all group border border-slate-100"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white rounded-xl group-hover:bg-white/10 shadow-sm border border-slate-100">
                        <Users
                          size={18}
                          className="text-primary group-hover:text-white"
                        />
                      </div>

                      <div className="text-left">
                        <p className="text-xs font-bold tracking-tight">
                          Reference Follow-ups
                        </p>
                        <p className="text-[14px] opacity-60 font-medium">
                          Continue with existing clients
                        </p>
                      </div>
                    </div>

                    <ChevronRight size={16} />
                  </button>

                  {/* New Follow-ups */}
                  <button
                    onClick={() => {
                      onNavigate("followups-leads", viewAllTab);
                      setShowViewAllModal(false);
                    }}
                    className="w-full flex items-center justify-between p-4 bg-slate-50 rounded-2xl hover:bg-[#18254D] hover:text-white transition-all group border border-slate-100"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white rounded-xl group-hover:bg-white/10 shadow-sm border border-slate-100">
                        <UserPlus
                          size={18}
                          className="text-secondary group-hover:text-white"
                        />
                      </div>

                      <div className="text-left">
                        <p className="text-xs font-bold tracking-tight">
                          New Follow-ups
                        </p>
                        <p className="text-[14px] opacity-60 font-medium">
                          Connect with potential leads
                        </p>
                      </div>
                    </div>

                    <ChevronRight size={16} />
                  </button>

                </div>
              </div>
            </div>,
            document.body
          )
        }
        {showAddEnquiryModal &&
          createPortal(
            <div className="fixed inset-0 bg-[#18254D]/40 backdrop-blur-[2px] flex items-center justify-center z-[9999] p-4 animate-fade-in">
              <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-200">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70 rounded-t-2xl">
                  <div>
                    <h3 className="text-lg font-bold text-[#18254D]">Add New Enquiry</h3>
                    <p className="text-xs text-slate-500">Create a new enquiry directly from the dashboard</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddEnquiryModal(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleQuickAddEnquirySubmit} className="p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={quickEnquiryForm.name}
                        onChange={(e) => setQuickEnquiryForm((prev) => ({ ...prev, name: e.target.value }))}
                        placeholder="Enter full name"
                        className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#56B82F]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                      <input
                        type="email"
                        value={quickEnquiryForm.email}
                        onChange={(e) => setQuickEnquiryForm((prev) => ({ ...prev, email: e.target.value }))}
                        placeholder="name@company.com"
                        className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#56B82F]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Country Code</label>
                      <SearchableDropdown
                        options={Array.from(new Set(countries.map((c) => c.name))).map((name) => {
                          const c = countries.find((country) => country.name === name);
                          return { name: `${c.name} (${c.code})`, value: c.code, code: c.code };
                        })}
                        value={quickEnquiryForm.countryCode}
                        onChange={(val) => setQuickEnquiryForm((prev) => ({ ...prev, countryCode: val || "+91" }))}
                        placeholder="Search country..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                      <input
                        type="tel"
                        value={quickEnquiryForm.phone}
                        onChange={(e) => setQuickEnquiryForm((prev) => ({ ...prev, phone: e.target.value }))}
                        placeholder="Enter phone number"
                        className="w-full h-[42px] px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#56B82F]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Service Type</label>
                      <QuickSelectDropdown
                        value={quickEnquiryForm.service_type}
                        options={SERVICE_TYPES}
                        onChange={(val) => setQuickEnquiryForm((prev) => ({ ...prev, service_type: val }))}
                        headerTitle="Select Service Type"
                        placeholder="Select a service type..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Source</label>
                      <QuickSelectDropdown
                        value={quickEnquiryForm.source}
                        options={["Direct", ...sourceOptions.filter((s) => s !== "Direct")]}
                        onChange={(val) => setQuickEnquiryForm((prev) => ({ ...prev, source: val }))}
                        headerTitle="Select Source"
                        placeholder="Select a source..."
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Website</label>
                    <input
                      type="text"
                      value={quickEnquiryForm.website}
                      onChange={(e) => setQuickEnquiryForm((prev) => ({ ...prev, website: e.target.value }))}
                      placeholder="https://example.com"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#56B82F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Message / Notes</label>
                    <textarea
                      rows={3}
                      value={quickEnquiryForm.message}
                      onChange={(e) => setQuickEnquiryForm((prev) => ({ ...prev, message: e.target.value }))}
                      placeholder="Enter enquiry details..."
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#56B82F] resize-none"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowAddEnquiryModal(false)}
                      className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingQuickAdd}
                      className="px-5 py-2 text-sm font-semibold text-white bg-[#18254D] hover:bg-[#1e2e5e] rounded-xl transition-colors flex items-center gap-2 disabled:opacity-60"
                    >
                      {isSavingQuickAdd && <Loader2 size={15} className="animate-spin" />}
                      Save Enquiry
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}

        {showAddLeadModal &&
          createPortal(
            <div className="fixed inset-0 bg-[#18254D]/40 backdrop-blur-[2px] flex items-center justify-center z-[9999] p-4 animate-fade-in">
              <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-200">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70 rounded-t-2xl">
                  <div>
                    <h3 className="text-lg font-bold text-[#18254D]">Add New Lead</h3>
                    <p className="text-xs text-slate-500">Create a new lead directly from the dashboard</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddLeadModal(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleQuickAddLeadSubmit} className="p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Lead Name *</label>
                      <input
                        type="text"
                        required
                        value={quickLeadForm.name}
                        onChange={(e) => setQuickLeadForm((prev) => ({ ...prev, name: e.target.value }))}
                        placeholder="Enter lead name"
                        className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#56B82F]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                      <input
                        type="email"
                        value={quickLeadForm.email}
                        onChange={(e) => setQuickLeadForm((prev) => ({ ...prev, email: e.target.value }))}
                        placeholder="name@company.com"
                        className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#56B82F]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Country Code</label>
                      <SearchableDropdown
                        options={Array.from(new Set(countries.map((c) => c.name))).map((name) => {
                          const c = countries.find((country) => country.name === name);
                          return { name: `${c.name} (${c.code})`, value: c.code, code: c.code };
                        })}
                        value={quickLeadForm.countryCode}
                        onChange={(val) => setQuickLeadForm((prev) => ({ ...prev, countryCode: val || "+91" }))}
                        placeholder="Search country..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                      <input
                        type="tel"
                        value={quickLeadForm.phone}
                        onChange={(e) => setQuickLeadForm((prev) => ({ ...prev, phone: e.target.value }))}
                        placeholder="Phone number"
                        className="w-full h-[42px] px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#56B82F]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Lead Status</label>
                      <QuickSelectDropdown
                        value={quickLeadForm.leadType}
                        options={[
                          { value: "Hot", label: "Hot", icon: <Flame size={14} className="text-[#F43F5E] shrink-0" /> },
                          { value: "Warm", label: "Warm", icon: <Sun size={14} className="text-[#F97316] shrink-0" /> },
                          { value: "Cold", label: "Cold", icon: <Snowflake size={14} className="text-[#3B82F6] shrink-0" /> },
                        ]}
                        onChange={(val) => setQuickLeadForm((prev) => ({ ...prev, leadType: val }))}
                        headerTitle="Select Lead Status"
                        placeholder="Select Lead Status"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Source</label>
                      <QuickSelectDropdown
                        value={quickLeadForm.source}
                        options={sourceOptions}
                        onChange={(val) => setQuickLeadForm((prev) => ({ ...prev, source: val }))}
                        headerTitle="Select Source"
                        placeholder="Select a source..."
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Service Type</label>
                      <QuickSelectDropdown
                        value={quickLeadForm.service_type}
                        options={SERVICE_TYPES}
                        onChange={(val) => setQuickLeadForm((prev) => ({ ...prev, service_type: val }))}
                        headerTitle="Select Service Type"
                        placeholder="Select a service type..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                      <QuickSelectDropdown
                        value={quickLeadForm.lead_category}
                        options={["Tech", "Social Media", "Renewals", "AMC"]}
                        onChange={(val) => setQuickLeadForm((prev) => ({ ...prev, lead_category: val }))}
                        headerTitle="Select Category"
                        placeholder="Select a category..."
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Website</label>
                    <input
                      type="text"
                      value={quickLeadForm.website}
                      onChange={(e) => setQuickLeadForm((prev) => ({ ...prev, website: e.target.value }))}
                      placeholder="https://example.com"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#56B82F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                    <textarea
                      rows={3}
                      value={quickLeadForm.notes}
                      onChange={(e) => setQuickLeadForm((prev) => ({ ...prev, notes: e.target.value }))}
                      placeholder="Enter lead notes..."
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#56B82F] resize-none"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowAddLeadModal(false)}
                      className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingQuickAdd}
                      className="px-5 py-2 text-sm font-semibold text-white bg-[#18254D] hover:bg-[#1e2e5e] rounded-xl transition-colors flex items-center gap-2 disabled:opacity-60"
                    >
                      {isSavingQuickAdd && <Loader2 size={15} className="animate-spin" />}
                      Save Lead
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}
      </div>
    </div>
  );
};

export default Dashboard;



