import React, { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { createPortal } from "react-dom";
import { useScrollLock } from "../../hooks/useScrollLock";
import { useSearch } from "../../hooks/useSearch";
import { ACQUISITIONS_API, DEFAULT_ACQUISITION_SOURCES } from "../../constants/config";
import {
  Search,
  Filter,
  Mail,
  Phone,
  ChevronRight,
  ChevronLeft,
  Flame,
  Sun,
  Snowflake,
  Plus,
  X,
  UserPlus,
  Briefcase,
  Tag,
  Globe,
  MoreHorizontal,
  Trash2,
  ChevronDown,
  UserCheck,
  Loader2,
  Upload,
  Paperclip,
  UserX,
  RotateCcw,
  BellRing,
  Clock,
  Calendar,
  AlertTriangle,
  User,
  Pencil,
  LayoutGrid,
  XCircle,
  CheckCircle2,
  Send,
  Share2,
  Facebook,
  Instagram,
  Twitter,
  Linkedin,
  MessageCircle,
  Users,
  ArrowUpDown,
  Layers,
} from "lucide-react";
import { useServiceTypes } from "../../hooks/useServiceTypes";
import DatePicker from "../../components/ui/DatePicker";
import ConvertToClientModal from "../../components/clients/ConvertToClientModal";
import { countries } from "../../utils/countries";
import {
  indianStates,
  commonCurrencies,
  countryToCurrency,
  countryToStates,
} from "../../utils/locationData";
import { formatBudget, parseBudget } from "../../utils/formatters";
import SearchableDropdown from "../../components/common/SearchableDropdown";
import { validateForm, EMAIL_PATTERN } from "../../utils/validation";
import {
  CATEGORY_MAP,
  REVERSE_CATEGORY_MAP,
} from "../../constants/categoryConstants";
import { extractCountryAndPhone, sanitizeDialCode } from "../../utils/leadUtils";
import ParivartanLeaf from "../../assets/Parivartan-Leaf.png";
import { addToGoogleCalendar } from "../../utils/calendar";

const getSourceIcon = (source) => {
  if (!source) return <Share2 size={10} />;
  const s = source.toLowerCase();
  if (s.includes("facebook") || s.includes("fb") || s.includes("meta")) return <Facebook size={10} />;
  if (s.includes("instagram") || s.includes("ig")) return <Instagram size={10} />;
  if (s.includes("twitter") || s.includes("x")) return <Twitter size={10} />;
  if (s.includes("linkedin")) return <Linkedin size={10} />;
  if (s.includes("whatsapp") || s.includes("sms") || s.includes("message")) return <MessageCircle size={10} />;
  if (s.includes("web") || s.includes("site") || s.includes("online") || s.includes("selyst")) return <Globe size={10} />;
  if (s.includes("referral")) return <Users size={10} />;
  if (s.includes("eparivartan")) return <img src={ParivartanLeaf} alt="eParivartan" className="w-2.5 h-2.5 object-contain" />;
  return <Share2 size={10} />;
};

const InlineLeadCellDropdown = ({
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
                    if (opt.value !== value) {
                      onSelect(opt.value);
                    }
                  }}
                  className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wider transition-colors flex items-center justify-between gap-2 ${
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
};

const LeadList = ({
  leads,
  clients = [],
  loading = false,
  onSelectLead,
  onAddLead,
  onDeleteLead,
  onOnboardLead,
  onDismissLead,
  onRestoreLead,
  onAddActivity,
  onUpdateConvertedLead,
  onEditLead,
  onAddFollowUp,
  allLeads = [],
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const { serviceTypes } = useServiceTypes();
  const RECORDS_PER_PAGE = 10;
  const { searchTerm, setSearchTerm } = useSearch(setCurrentPage);
  const [filterStatus, setFilterStatus] = useState("All");
  const [leadTypeFilter, setLeadTypeFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [monthFilter, setMonthFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isFilterPopupOpen, setIsFilterPopupOpen] = useState(false);
  const filterButtonRef = useRef(null);
  const [filterPopupStyle, setFilterPopupStyle] = useState({});

  const updateFilterPopupPosition = useCallback(() => {
    if (isFilterPopupOpen && filterButtonRef.current) {
      const rect = filterButtonRef.current.getBoundingClientRect();
      const vv = window.visualViewport;
      const windowWidth = vv ? vv.width : window.innerWidth;
      const windowHeight = vv ? vv.height : window.innerHeight;
      const isMobile = windowWidth < 1024;

      const style = {
        position: "fixed",
        zIndex: 99999,
        display: "flex",
        flexDirection: "column",
      };

      if (isMobile) {
        const popupWidth = Math.min(windowWidth - 32, 400);
        style.width = `${popupWidth}px`;
        style.maxHeight = `calc(${windowHeight}px - 32px)`;
        style.borderRadius = "24px";
      } else {
        const popupWidth = 384;
        let left = rect.right - popupWidth;
        if (left < 16) left = 16;
        if (left + popupWidth > windowWidth - 16) left = windowWidth - popupWidth - 16;

        const spaceBelow = windowHeight - rect.bottom - 24;
        const spaceAbove = rect.top - 24;

        style.left = `${left}px`;
        style.width = `${popupWidth}px`;

        if (spaceBelow < 400 && spaceAbove > spaceBelow) {
          style.bottom = `${windowHeight - rect.top + 8}px`;
          style.maxHeight = `calc(${spaceAbove}px - 16px)`;
          style.transformOrigin = "bottom right";
        } else {
          style.top = `${rect.bottom + 8}px`;
          style.maxHeight = `calc(${spaceBelow}px - 16px)`;
          style.transformOrigin = "top right";
        }
      }
      setFilterPopupStyle(style);
    }
  }, [isFilterPopupOpen]);

  useEffect(() => {
    if (!isFilterPopupOpen) return;
    updateFilterPopupPosition();
    window.addEventListener("resize", updateFilterPopupPosition);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", updateFilterPopupPosition);
    }
    return () => {
      window.removeEventListener("resize", updateFilterPopupPosition);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", updateFilterPopupPosition);
      }
    };
  }, [isFilterPopupOpen, updateFilterPopupPosition]);

  const [sortBy, setSortBy] = useState("priority");
  const [sourceOptions, setSourceOptions] = useState(DEFAULT_ACQUISITION_SOURCES);

  useEffect(() => {
    let isMounted = true;
    fetch(ACQUISITIONS_API)
      .then((r) => r.json())
      .then((res) => {
        if (isMounted && Array.isArray(res?.data) && res.data.length > 0) {
          setSourceOptions(res.data.map((a) => a.name).filter(Boolean));
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);
  const sortButtonRef = useRef(null);
  const [sortDropdownStyle, setSortDropdownStyle] = useState({});

  useEffect(() => {
    if (isSortDropdownOpen && sortButtonRef.current) {
      const rect = sortButtonRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - 16;
      const spaceAbove = rect.top - 16;
      const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
      const width = Math.max(rect.width, 220);
      const left = Math.max(16, Math.min(rect.right - width, window.innerWidth - width - 16));
      setSortDropdownStyle({
        position: "fixed",
        left: `${left}px`,
        width: `${width}px`,
        zIndex: 100001,
        ...(openUp
          ? { bottom: `${window.innerHeight - rect.top + 8}px`, maxHeight: `${Math.min(280, spaceAbove)}px` }
          : { top: `${rect.bottom + 8}px`, maxHeight: `${Math.min(280, spaceBelow)}px` }),
      });
    }
  }, [isSortDropdownOpen]);

  const [isTierDropdownOpen, setIsTierDropdownOpen] = useState(false);
  const [isAddStatusDropdownOpen, setIsAddStatusDropdownOpen] = useState(false);
  const [isAddSourceDropdownOpen, setIsAddSourceDropdownOpen] = useState(false);
  const [isEditCategoryDropdownOpen, setIsEditCategoryDropdownOpen] = useState(false);
  const [isEditStatusDropdownOpen, setIsEditStatusDropdownOpen] = useState(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);

  const tierButtonRef = useRef(null);
  const [tierDropdownStyle, setTierDropdownStyle] = useState({});

  useEffect(() => {
    if (isTierDropdownOpen && tierButtonRef.current) {
      const rect = tierButtonRef.current.getBoundingClientRect();
      setTierDropdownStyle({
        position: "fixed",
        top: `${rect.bottom + 8}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        zIndex: 9999,
      });
    }
  }, [isTierDropdownOpen]);

  useEffect(() => {
    const handleScrollResize = (e) => {
      if (isTierDropdownOpen || isEditCategoryDropdownOpen || isEditStatusDropdownOpen) {
        if (
          e.type === "scroll" &&
          e.target.closest &&
          (e.target.closest(".tier-dropdown") ||
            e.target.closest(".edit-category-dropdown") ||
            e.target.closest(".edit-status-dropdown") ||
            e.target.closest(".country-dropdown"))
        ) {
          return;
        }
        setIsTierDropdownOpen(false);
        setIsEditCategoryDropdownOpen(false);
        setIsEditStatusDropdownOpen(false);
      }
    };
    if (isTierDropdownOpen || isEditCategoryDropdownOpen || isEditStatusDropdownOpen) {
      window.addEventListener("scroll", handleScrollResize, true);
      window.addEventListener("resize", handleScrollResize, true);
    }
    return () => {
      window.removeEventListener("scroll", handleScrollResize, true);
      window.removeEventListener("resize", handleScrollResize, true);
    };
  }, [isTierDropdownOpen, isEditCategoryDropdownOpen, isEditStatusDropdownOpen]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [onboardingLeadId, setOnboardingLeadId] = useState(null);
  const [isNameDropdownOpen, setIsNameDropdownOpen] = useState(false);
  const [nameSearch, setNameSearch] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const leadView = searchParams.get("view") || "Pending";

  const setLeadView = (view) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("view", view);
    setSearchParams(newParams, { replace: true });
  };

  useEffect(() => {
    if (leadView !== "Pending") {
      setLeadTypeFilter("All");
    }
  }, [leadView]);

  const [clientSearchQuery, setClientSearchQuery] = useState("");
  const [isOnboardStatusDropdownOpen, setIsOnboardStatusDropdownOpen] = useState(false);
  const [isOnboardPriorityDropdownOpen, setIsOnboardPriorityDropdownOpen] = useState(false);
  const [isOnboardClientStatusDropdownOpen, setIsOnboardClientStatusDropdownOpen] = useState(false);
  const [isOnboardCategoryDropdownOpen, setIsOnboardCategoryDropdownOpen] = useState(false);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [followUpLeadId, setFollowUpLeadId] = useState(null);
  const [followUpLeadName, setFollowUpLeadName] = useState("");
  const [showCalendarPrompt, setShowCalendarPrompt] = useState(false);
  const [calendarEventData, setCalendarEventData] = useState(null);
  const [showEditConvertedModal, setShowEditConvertedModal] = useState(false);
  const [editingConvertedLeadId, setEditingConvertedLeadId] = useState(null);

  const [selectedExistingClientId, setSelectedExistingClientId] = useState(null);
  const [existingClientSearch, setExistingClientSearch] = useState("");
  const [isExistingClientDropdownOpen, setIsExistingClientDropdownOpen] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [editFormData, setEditFormData] = useState({
    name: "",
    email: "",
    phone: "",
    countryCode: "",
    country: "",
    leadType: "Hot",
    notes: "",
    website: "",
  });
  const [isEditLeadStatusDropdownOpen, setIsEditLeadStatusDropdownOpen] = useState(false);
  const [isEditSourceDropdownOpen, setIsEditSourceDropdownOpen] = useState(false);

  const [editConvertedData, setEditConvertedData] = useState({
    name: "",
    email: "",
    phone: "",
    countryCode: "",
    organisationName: "",
    country: "India",
    state: "",
    currency: "INR",
    clientStatus: "Active",
    projectName: "",
    projectDescription: "",
    projectCategory: 1,
    projectStatus: "In Progress",
    projectPriority: "High",
    projectBudget: "",
    deadline: "",
    onboardingDate: "",
  });

  const [followUpData, setFollowUpData] = useState({
    clientId: "",
    title: "",
    description: "",
    followup_date: new Date().toLocaleDateString("en-CA"),
    priority: "High",
    followup_mode: "Call",
    followup_status: "Pending",
    timeHour: "12",
    timeMinute: "00",
    timePeriod: new Date().getHours() >= 12 ? "PM" : "AM",
    follow_brief: "",
    completed_by: "",
    completionDate: new Date().toLocaleDateString("en-CA"),
    completionHour: "12",
    completionMinute: "00",
    completionPeriod: new Date().getHours() >= 12 ? "PM" : "AM",
  });

  const [isPriorityDropdownOpen, setIsPriorityDropdownOpen] = useState(false);
  const [isHourDropdownOpen, setIsHourDropdownOpen] = useState(false);
  const [isMinuteDropdownOpen, setIsMinuteDropdownOpen] = useState(false);
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
  const [isModeDropdownOpen, setIsModeDropdownOpen] = useState(false);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [isCompHourOpen, setIsCompHourOpen] = useState(false);
  const [isCompMinOpen, setIsCompMinOpen] = useState(false);
  const [isCompPeriodOpen, setIsCompPeriodOpen] = useState(false);

  const [onboardingData, setOnboardingData] = useState({
    name: "",
    email: "",
    phone: "",
    clientType: "New",
    status: "Active",
    projectName: "",
    projectStatus: "In Progress",
    projectCategory: 1,
    projectPriority: "High",
    projectDescription: "",
    projectBudget: "",
    country: "India",
    state: "",
    currency: "INR",
    organisationName: "",
    clientStatus: "Active",
    onboardingDate: new Date().toISOString().split("T")[0],
    deadline: "",
    scopeDocument: null,
  });

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [leadToDelete, setLeadToDelete] = useState(null);

  const handleOpenFollowUpModal = (lead) => {
    if (!lead) return;
    setFollowUpLeadId(lead.lead_id);
    setFollowUpLeadName(lead.name || "Lead");
    setFollowUpData({
      clientId: lead.lead_id,
      title: "",
      description: "",
      followup_date: new Date().toLocaleDateString("en-CA"),
      priority: "High",
      followup_mode: "Call",
      followup_status: "Pending",
      timeHour: "12",
      timeMinute: "00",
      timePeriod: new Date().getHours() >= 12 ? "PM" : "AM",
      follow_brief: "",
      completed_by: "",
      completionDate: new Date().toLocaleDateString("en-CA"),
      completionHour: "12",
      completionMinute: "00",
      completionPeriod: new Date().getHours() >= 12 ? "PM" : "AM",
    });
    setShowFollowUpModal(true);
  };

  const resetFollowUpModal = () => {
    setShowFollowUpModal(false);
    setFollowUpLeadId(null);
    setFollowUpLeadName("");
    setFollowUpData({
      clientId: "",
      title: "",
      description: "",
      followup_date: new Date().toLocaleDateString("en-CA"),
      priority: "High",
      followup_mode: "Call",
      followup_status: "Pending",
      timeHour: "12",
      timeMinute: "00",
      timePeriod: new Date().getHours() >= 12 ? "PM" : "AM",
      follow_brief: "",
      completed_by: "",
      completionDate: new Date().toLocaleDateString("en-CA"),
      completionHour: "12",
      completionMinute: "00",
      completionPeriod: new Date().getHours() >= 12 ? "PM" : "AM",
    });
    setIsPriorityDropdownOpen(false);
    setIsHourDropdownOpen(false);
    setIsMinuteDropdownOpen(false);
    setIsPeriodDropdownOpen(false);
    setIsModeDropdownOpen(false);
    setIsStatusDropdownOpen(false);
    setIsCompHourOpen(false);
    setIsCompMinOpen(false);
    setIsCompPeriodOpen(false);
  };

  const getPriorityBadge = (priority) => {
    switch ((priority || "").toLowerCase()) {
      case "high": return "bg-rose-100 text-rose-500";
      case "medium": return "bg-amber-100 text-amber-600";
      case "low": return "bg-emerald-100 text-emerald-600";
      default: return "bg-slate-100 text-slate-500";
    }
  };

  useScrollLock(showAddModal || showOnboardModal || showFollowUpModal || showEditConvertedModal || showDeleteModal || showEditModal || showCalendarPrompt || isFilterPopupOpen);

  const [formData, setFormData] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    status: "Lead",
    leadType: "Hot",
    industry: "",
    notes: "",
    projectName: "",
    projectStatus: "In Progress",
    projectCategory: 1,
    projectPriority: "High",
    projectDescription: "",
    country: "India",
    countryCode: "+91",
    source: "",
    service_type: "",
    lead_category: "",
  });

  const buildEditLeadFormData = (lead) => {
    const { phone, countryCode, countryName } = extractCountryAndPhone(
      lead.phone,
      lead.country || lead.client_country,
      countries
    );
    const dialCode = sanitizeDialCode(lead.country_code) || countryCode || "";
    return {
      name: lead.name || "",
      email: lead.email || "",
      phone: phone || lead.phone || "",
      countryCode: dialCode,
      country: lead.country || lead.client_country || countryName || "",
      leadType: lead.leadType || "Hot",
      notes: lead.notes || "",
      website: lead.website || "",
      source: lead.source || "",
      service_type: lead.service_type || "",
      lead_category: lead.lead_category || "",
    };
  };

  const handleEditConvertedClick = (lead) => {
    setEditingConvertedLeadId(lead.lead_id);
    const { phone: extractedPhone, countryCode: extractedDialCode, countryName: extractedCountryName } =
      extractCountryAndPhone(lead.phone, lead.country, countries);
    const dialCode = lead.country_code || extractedDialCode || "";
    const name = lead.client_country || lead.country || extractedCountryName || "";
    const phone = extractedPhone || lead.phone || "";
    let finalDialCode = dialCode || "";
    if (finalDialCode && !finalDialCode.startsWith("+") && /^\d+$/.test(finalDialCode)) {
      finalDialCode = `+${finalDialCode}`;
    }
    setEditConvertedData({
      name: lead.name,
      email: lead.email,
      phone: phone,
      countryCode: finalDialCode,
      organisationName: lead.client_organisation || lead.organisation_name || "",
      country: name,
      state: lead.client_state || lead.state || "",
      currency: lead.currency || "",
      clientStatus: lead.status || "Active",
      projectName: lead.projectName || "",
      projectDescription: lead.projectDescription || lead.notes || "",
      projectCategory: lead.projectCategory || 1,
      projectStatus: lead.projectStatus || "In Progress",
      projectPriority: lead.projectPriority || "High",
      projectBudget: lead.budget || "",
      deadline: lead.deadline || "",
      onboardingDate: lead.onboardingDate || lead.joinedDate || "",
      website: lead.website || "",
      leadType: lead.leadType || "Converted",
    });
    setIsCategoryDropdownOpen(false);
    setIsTierDropdownOpen(false);
    setShowEditConvertedModal(true);
  };

  const handleEditConvertedSubmit = async (e) => {
    e.preventDefault();
    const isValid = validateForm(editConvertedData, {
      name: { required: true, minLength: 2, label: "Full Name" },
      email: { required: true, pattern: /^\S+@\S+\.\S+$/, label: "Email" },
      countryCode: { required: true, minLength: 2, label: "Country Code" },
      phone: { required: true, minLength: 10, label: "Phone Number" },
    });
    if (!isValid) return;
    setIsSubmitting(true);
    try {
      if (onUpdateConvertedLead && editingConvertedLeadId) {
        const result = await onUpdateConvertedLead(editingConvertedLeadId, editConvertedData);
        if (result.success) {
          setShowEditConvertedModal(false);
          setEditingConvertedLeadId(null);
        } else {
          toast.error("Failed to update converted lead.");
        }
      }
    } catch (error) {
      toast.error("Error updating converted lead.");
      console.error("Failed to update converted lead:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOnboardSubmit = async (e) => {
    e.preventDefault();
    if (onboardingData.clientType === "Existing") {
      if (!selectedExistingClientId) {
        toast.error("Please select an existing client.");
        return;
      }
      const isValid = validateForm(onboardingData, {
        projectName: { required: true, label: "Project Name" },
        projectDescription: { required: true, label: "Project Description" },
        projectCategory: { required: true, label: "Project Category" },
        projectStatus: { required: true, label: "Project Status" },
        projectPriority: { required: true, label: "Project Priority" },
        projectBudget: { required: true, type: "number", label: "Project Budget" },
        onboardingDate: { required: true, label: "Onboarding Date" },
        deadline: { required: true, label: "Deadline Date" },
        scopeDocument: { required: true, label: "Scope Document" },
      });
      if (!isValid) return;
    } else {
      const isValid = validateForm(onboardingData, {
        name: { required: true, minLength: 2, label: "Full Name" },
        email: { required: true, pattern: /^\S+@\S+\.\S+$/, label: "Email" },
        phone: { required: true, minLength: 10, label: "Phone Number" },
        organisationName: { required: true, label: "Organisation Name" },
        country: { required: true, label: "Client Country" },
        state: { required: true, label: "Client State" },
        currency: { required: true, label: "Client Currency" },
        clientStatus: { required: true, label: "Client Status" },
        projectName: { required: true, label: "Project Name" },
        projectDescription: { required: true, label: "Project Description" },
        projectCategory: { required: true, label: "Project Category" },
        projectStatus: { required: true, label: "Project Status" },
        projectPriority: { required: true, label: "Project Priority" },
        projectBudget: { required: true, type: "number", label: "Project Budget" },
        onboardingDate: { required: true, label: "Onboarding Date" },
        deadline: { required: true, label: "Deadline Date" },
        scopeDocument: { required: true, label: "Scope Document" },
      });
      if (!isValid) return;
    }
    setIsSubmitting(true);
    try {
      if (onOnboardLead && onboardingLeadId) {
        const submitData = {
          ...onboardingData,
          ...(onboardingData.clientType === "Existing" ? { existingClientId: selectedExistingClientId } : {}),
        };
        await onOnboardLead(onboardingLeadId, submitData);
        setOnboardingLeadId(null);
        setShowOnboardModal(false);
        setSelectedExistingClientId(null);
        setExistingClientSearch("");
        setLeadView("Converted");
        setOnboardingData({
          name: "",
          email: "",
          phone: "",
          clientType: "New",
          status: "",
          projectName: "",
          projectStatus: "In Progress",
          projectCategory: 1,
          projectPriority: "High",
          projectDescription: "",
          country: "",
          state: "",
          currency: "",
          organisationName: "",
          clientStatus: "Active",
          onboardingDate: new Date().toISOString().split("T")[0],
          deadline: "",
          scopeDocument: null,
          website: "",
        });
      }
    } catch (error) {
      toast.error("Failed to onboard lead.");
      console.error("Failed to onboard lead:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const monthOptions = [
    { value: "All", name: "All Months", label: "All Months" },
    ...[
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ].map((name, idx) => {
      const val = String(idx + 1).padStart(2, "0");
      return { value: val, name, label: name };
    }),
  ];

  const yearOptions = React.useMemo(() => {
    const years = new Set([String(new Date().getFullYear())]);
    (leads || []).forEach((lead) => {
      if (!lead?.joinedDate) return;
      const d = new Date(lead.joinedDate);
      if (!isNaN(d.getTime())) years.add(String(d.getFullYear()));
    });
    const sorted = Array.from(years)
      .sort((a, b) => Number(b) - Number(a))
      .map((y) => ({ value: y, name: y, label: y }));
    return [{ value: "All", name: "All Years", label: "All Years" }, ...sorted];
  }, [leads]);

  const filteredLeads = (leads || []).filter((lead) => {
    if (!lead || typeof lead !== "object") return false;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (lead.name || "").toLowerCase().includes(q) ||
      (lead.company || "").toLowerCase().includes(q) ||
      (lead.email || "").toLowerCase().includes(q) ||
      (lead.phone || "").toLowerCase().includes(q);

    let matchesStatus = filterStatus === "All" || lead.status === filterStatus;
    let matchesLeadType = true;

    if (leadView === "Pending") {
      if (lead.isConverted || lead.status === "Dismissed") return false;
    } else if (leadView === "Converted") {
      if (!lead.isConverted || lead.status === "Dismissed") return false;
    } else if (leadView === "Dismissed") {
      if (lead.status !== "Dismissed") return false;
    }

    matchesLeadType = leadTypeFilter === "All" || lead.leadType === leadTypeFilter;

    if (categoryFilter !== "All") {
      if ((lead.lead_category || "") !== categoryFilter) return false;
    }

    if (monthFilter !== "All" || yearFilter !== "All") {
      if (!lead.joinedDate) return false;
      const d = new Date(lead.joinedDate);
      if (isNaN(d.getTime())) return false;
      if (monthFilter !== "All" && String(d.getMonth() + 1).padStart(2, "0") !== monthFilter) return false;
      if (yearFilter !== "All" && String(d.getFullYear()) !== yearFilter) return false;
    }

    if (sourceFilter !== "All") {
      if ((lead.source || "").toLowerCase() !== sourceFilter.toLowerCase()) return false;
    }

    if (startDate || endDate) {
      const joinedDate = new Date(lead.joinedDate);
      if (startDate && joinedDate < new Date(startDate)) return false;
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (joinedDate > end) return false;
      }
    }

    return matchesSearch && matchesStatus && matchesLeadType;
  }).sort((a, b) => {
    const priority = { Hot: 1, Warm: 2, Cold: 3 };
    if (sortBy === "month_desc" || sortBy === "month_asc") {
      const da = new Date(a.joinedDate || 0);
      const db = new Date(b.joinedDate || 0);
      const ma = isNaN(da.getTime()) ? 0 : da.getFullYear() * 12 + da.getMonth();
      const mb = isNaN(db.getTime()) ? 0 : db.getFullYear() * 12 + db.getMonth();
      if (ma !== mb) return sortBy === "month_desc" ? mb - ma : ma - mb;
      const aPriority = priority[a.leadType] || 4;
      const bPriority = priority[b.leadType] || 4;
      if (aPriority !== bPriority) return aPriority - bPriority;
      return sortBy === "month_desc" ? db - da : da - db;
    }
    if (sortBy === "source_asc") {
      const sa = (a.source || "zzzz").toLowerCase();
      const sb = (b.source || "zzzz").toLowerCase();
      if (sa !== sb) return sa.localeCompare(sb);
      return (priority[a.leadType] || 4) - (priority[b.leadType] || 4);
    }
    if (sortBy === "newest") {
      return new Date(b.joinedDate || 0) - new Date(a.joinedDate || 0);
    }
    if (sortBy === "oldest") {
      return new Date(a.joinedDate || 0) - new Date(b.joinedDate || 0);
    }
    if (sortBy === "name_asc") {
      return (a.name || "").localeCompare(b.name || "");
    }
    if (sortBy === "name_desc") {
      return (b.name || "").localeCompare(a.name || "");
    }
    // default: priority (Hot -> Warm -> Cold, then newest)
    const aPriority = priority[a.leadType] || 4;
    const bPriority = priority[b.leadType] || 4;
    if (aPriority !== bPriority) return aPriority - bPriority;
    const dateA = new Date(a.joinedDate || 0);
    const dateB = new Date(b.joinedDate || 0);
    return dateB - dateA;
  });

  const totalPages = Math.ceil(filteredLeads.length / RECORDS_PER_PAGE);
  const currentLeads = filteredLeads.slice(
    (currentPage - 1) * RECORDS_PER_PAGE,
    currentPage * RECORDS_PER_PAGE,
  );

  const renderContactDetails = (lead) => {
    if (!lead.phone && !lead.email) return "N/A";
    let countryCode = lead.country_code || "";
    if (countryCode && /^\d+$/.test(countryCode)) countryCode = `+${countryCode}`;
    let phone = (lead.phone || "").trim();
    if (countryCode) {
      const match = countryCode.match(/\(([^)]+)\)/);
      if (match && match[1]) countryCode = match[1];
      if (phone.startsWith(countryCode)) phone = phone.slice(countryCode.length).trim();
    }
    return (
      <div className="flex flex-col">
        <div className="flex items-center gap-2 text-primary">
          <Phone size={14} className="text-secondary" />
          <span className="text-[13px] font-bold whitespace-nowrap">
            {countryCode ? `${countryCode} ` : ""}{phone || "N/A"}
          </span>
        </div>
      </div>
    );
  };

  const getStatusBadge = (lead) => {
    if (lead.status === "Lead" && lead.leadType) {
      switch (lead.leadType) {
        case "Hot": return { label: "Hot", className: "bg-error/10 text-error border-error/20", icon: <Flame size={12} strokeWidth={3} /> };
        case "Warm": return { label: "Warm", className: "bg-warning/10 text-warning border-warning/20", icon: <Sun size={12} strokeWidth={3} /> };
        case "Cold": return { label: "Cold", className: "bg-info/10 text-info border-info/20", icon: <Snowflake size={12} strokeWidth={3} /> };
        default: return { label: lead.leadType, className: "bg-primary/10 text-primary border-primary/20", icon: null };
      }
    }
    if (lead.isConverted && lead.leadType) {
      switch (lead.leadType) {
        case "Hot": return { label: "Hot", className: "bg-error/10 text-error border-error/20", icon: <Flame size={12} strokeWidth={3} /> };
        case "Warm": return { label: "Warm", className: "bg-warning/10 text-warning border-warning/20", icon: <Sun size={12} strokeWidth={3} /> };
        case "Cold": return { label: "Cold", className: "bg-info/10 text-info border-info/20", icon: <Snowflake size={12} strokeWidth={3} /> };
        default: return { label: lead.leadType || "Converted", className: "bg-success/10 text-success border-success/20", icon: null };
      }
    }
    switch (lead.status) {
      case "Lead": return { label: "Lead", className: "bg-info/10 text-info border-info/20", icon: null };
      case "Converted":
      case "Active": return { label: "Converted", className: "bg-success/10 text-success border-success/20", icon: null };
      case "Pending": return { label: "Pending", className: "bg-slate-100 text-slate-500 border-slate-200", icon: null };
      case "Churned": return { label: "Churned", className: "bg-slate-200 text-slate-400 border-slate-300", icon: null };
      case "Inactive": return { label: "Inactive", className: "bg-slate-100 text-slate-400 border-slate-200", icon: null };
      case "Dismissed": return { label: "Dismissed", className: "bg-slate-100 text-slate-400 border-slate-200", icon: <UserX size={12} /> };
      default: return { label: lead.status, className: "bg-slate-100 text-slate-700 border-slate-200", icon: null };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const isValid = validateForm(formData, {
      name: { required: true, minLength: 2, label: "Full Name", pattern: /^[a-zA-Z0-9\s]+$/, errorMessage: "Full Name must contain only letters and numbers." },
      email: { required: true, pattern: EMAIL_PATTERN, label: "Email", errorMessage: "Enter a valid email (e.g. john@gmail.com, john@yahoo.com)." },
      leadType: { required: true, label: "Lead Status" },
    });
    if (!isValid) return;
    setIsSubmitting(true);
    try {
      if (onAddLead) {
        const submissionData = { ...formData, company: formData.company || "", industry: formData.industry || "Unknown" };
        await onAddLead(submissionData);
        setShowAddModal(false);
        setFormData({ name: "", company: "", email: "", phone: "", status: "Lead", leadType: "Hot", industry: "", notes: "", projectName: "", projectStatus: "In Progress", projectCategory: 1, projectPriority: "High", projectDescription: "", country: "India", countryCode: "+91", source: "", service_type: "", lead_category: "" });
        toast.success("Lead added successfully!");
      }
    } catch (error) {
      toast.error("Failed to add lead.");
      console.error("Failed to add lead:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
          <p className="text-sm text-slate-500">Loading leads...</p>
        </div>
      </div>
    );
  }

  const viewLeads = (leads || []).filter((lead) => {
    if (!lead || typeof lead !== "object") return false;
    if (leadView === "Pending") { if (lead.isConverted || lead.status === "Dismissed") return false; }
    else if (leadView === "Converted") { if (!lead.isConverted || lead.status === "Dismissed") return false; }
    else if (leadView === "Dismissed") { if (lead.status !== "Dismissed") return false; }
    return true;
  });

  const totalLeadsCount = viewLeads.length;
  const techLeadsCount = viewLeads.filter((l) => l.lead_category === "Tech").length;
  const socialLeadsCount = viewLeads.filter((l) => l.lead_category === "Social Media").length;
  const renewalsLeadsCount = viewLeads.filter((l) => l.lead_category === "Renewals").length;
  const amcLeadsCount = viewLeads.filter((l) => l.lead_category === "AMC").length;

  return (
    <div className="w-full relative">
      <div className="space-y-5 animate-fade-in w-full">
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="max-w-2xl">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary tracking-tight mb-2">Leads</h2>
            <p className="text-xs md:text-sm text-textMuted font-medium leading-relaxed">Manage your network of leads and strategic partnerships.</p>
          </div>
          <div className="w-full lg:w-auto">
            <button
              onClick={() => setShowAddModal(true)}
              className="w-full lg:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-[#18254D] text-white rounded-[10px] hover:bg-slate-800 transition-all text-[13px] font-bold tracking-wider shadow-lg active:scale-95 group"
            >
              <Plus size={16} strokeWidth={2.5} className="group-hover:rotate-90 transition-transform" />
              Add Lead
            </button>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {/* FIX: added min-w-0 on inner text div of every stat card to prevent overflow at 320px */}
          <div
            onClick={() => {
              setCategoryFilter("All");
              setCurrentPage(1);
            }}
            className={`bg-white p-3 sm:p-5 rounded-[10px] shadow-[0_6px_28px_rgba(24,37,77,0.08)] border cursor-pointer hover:-translate-y-1 hover:shadow-md transition-all duration-300 ${categoryFilter === "All" ? "border-[#56B82F] ring-2 ring-[#56B82F]/20" : "border-slate-200"}`}
          >
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="p-2 sm:p-3 rounded-full bg-blue-50 text-blue-500 shrink-0"><Briefcase className="w-5 h-5 sm:w-6 sm:h-6" /></div>
              <div className="min-w-0 flex-1">
                <h3 className="text-slate-500 text-[10px] sm:text-xs font-semibold truncate">Total Leads</h3>
                <p className="text-lg sm:text-2xl font-bold text-[#18254D] leading-none mt-1 truncate">{totalLeadsCount}</p>
              </div>
            </div>
          </div>
          <div
            onClick={() => {
              setCategoryFilter("Tech");
              setCurrentPage(1);
            }}
            className={`bg-white p-3 sm:p-5 rounded-[10px] shadow-[0_6px_28px_rgba(24,37,77,0.08)] border cursor-pointer hover:-translate-y-1 hover:shadow-md transition-all duration-300 ${categoryFilter === "Tech" ? "border-indigo-400 ring-2 ring-indigo-400/20" : "border-slate-200"}`}
          >
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="p-2 sm:p-3 rounded-full bg-indigo-50 text-indigo-500 shrink-0"><Layers className="w-5 h-5 sm:w-6 sm:h-6" /></div>
              <div className="min-w-0 flex-1">
                <h3 className="text-slate-500 text-[10px] sm:text-xs font-semibold truncate">Tech</h3>
                <p className="text-lg sm:text-2xl font-bold text-[#18254D] leading-none mt-1 truncate">{techLeadsCount}</p>
              </div>
            </div>
          </div>
          <div
            onClick={() => {
              setCategoryFilter("Social Media");
              setCurrentPage(1);
            }}
            className={`bg-white p-3 sm:p-5 rounded-[10px] shadow-[0_6px_28px_rgba(24,37,77,0.08)] border cursor-pointer hover:-translate-y-1 hover:shadow-md transition-all duration-300 ${categoryFilter === "Social Media" ? "border-purple-400 ring-2 ring-purple-400/20" : "border-slate-200"}`}
          >
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="p-2 sm:p-3 rounded-full bg-purple-50 text-purple-500 shrink-0"><Share2 className="w-5 h-5 sm:w-6 sm:h-6" /></div>
              <div className="min-w-0 flex-1">
                <h3 className="text-slate-500 text-[10px] sm:text-xs font-semibold truncate">Social</h3>
                <p className="text-lg sm:text-2xl font-bold text-[#18254D] leading-none mt-1 truncate">{socialLeadsCount}</p>
              </div>
            </div>
          </div>
          <div
            onClick={() => {
              setCategoryFilter("Renewals");
              setCurrentPage(1);
            }}
            className={`bg-white p-3 sm:p-5 rounded-[10px] shadow-[0_6px_28px_rgba(24,37,77,0.08)] border cursor-pointer hover:-translate-y-1 hover:shadow-md transition-all duration-300 ${categoryFilter === "Renewals" ? "border-amber-400 ring-2 ring-amber-400/20" : "border-slate-200"}`}
          >
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="p-2 sm:p-3 rounded-full bg-amber-50 text-amber-500 shrink-0"><RotateCcw className="w-5 h-5 sm:w-6 sm:h-6" /></div>
              <div className="min-w-0 flex-1">
                <h3 className="text-slate-500 text-[10px] sm:text-xs font-semibold truncate">Renewals</h3>
                <p className="text-lg sm:text-2xl font-bold text-[#18254D] leading-none mt-1 truncate">{renewalsLeadsCount}</p>
              </div>
            </div>
          </div>
          <div
            onClick={() => {
              setCategoryFilter("AMC");
              setCurrentPage(1);
            }}
            className={`bg-white p-3 sm:p-5 rounded-[10px] shadow-[0_6px_28px_rgba(24,37,77,0.08)] border cursor-pointer hover:-translate-y-1 hover:shadow-md transition-all duration-300 ${categoryFilter === "AMC" ? "border-emerald-400 ring-2 ring-emerald-400/20" : "border-slate-200"}`}
          >
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="p-2 sm:p-3 rounded-full bg-emerald-50 text-emerald-500 shrink-0"><CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" /></div>
              <div className="min-w-0 flex-1">
                <h3 className="text-slate-500 text-[10px] sm:text-xs font-semibold truncate">AMC</h3>
                <p className="text-lg sm:text-2xl font-bold text-[#18254D] leading-none mt-1 truncate">{amcLeadsCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Control Bar */}
        <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-[0_6px_28px_rgba(24,37,77,0.08)] relative z-[60]">
          <div className="flex flex-col md:flex-row md:justify-between gap-2 w-full items-center">
            <div className="relative w-full md:w-64 flex-none transition-all duration-300">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search leads..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-[38px] pl-11 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-secondary/10 focus:border-secondary transition-all"
              />
            </div>

            {/* FIX: added shrink-0 to prevent filter button from being squeezed on 768–900px */}
            <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto flex-none shrink-0">
              {/* Sort By Button */}
              <div className="relative w-full sm:w-auto flex-none" ref={sortButtonRef}>
                <button
                  type="button"
                  onClick={() => setIsSortDropdownOpen(!isSortDropdownOpen)}
                  className={`w-full sm:w-auto h-[38px] flex items-center justify-center gap-2.5 px-6 py-2 rounded-[10px] text-[12px] font-bold tracking-widest transition-all shadow-sm active:scale-95 group border ${
                    sortBy !== "priority"
                      ? "bg-secondary/5 border-secondary text-secondary"
                      : "bg-slate-50 border-slate-100 text-[#18254D] hover:bg-white hover:border-slate-200 shadow-slate-200/50"
                  }`}
                >
                  <ArrowUpDown size={14} className={sortBy !== "priority" ? "text-secondary" : "text-slate-400"} />
                  <span>SORT BY</span>
                  <ChevronDown size={14} className={`transition-transform duration-300 ${isSortDropdownOpen ? "rotate-180" : ""}`} />
                </button>

                {isSortDropdownOpen && createPortal(
                  <>
                    <div className="fixed inset-0 z-[100000]" onClick={() => setIsSortDropdownOpen(false)} />
                    <div
                      className="bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-pop"
                      style={sortDropdownStyle}
                    >
                      <div className="bg-[#18254D] px-4 py-2.5 border-b border-white/10 shrink-0">
                        <p className="text-[10px] font-bold text-white/50 tracking-wider uppercase">Sort Leads</p>
                      </div>
                      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar overscroll-contain p-1.5">
                        {[
                          { value: "priority", label: "Priority (Hot → Cold)" },
                          { value: "month_desc", label: "Month (Newest → Oldest)" },
                          { value: "month_asc", label: "Month (Oldest → Newest)" },
                          { value: "source_asc", label: "Source (A–Z)" },
                          { value: "newest", label: "Newest First" },
                          { value: "oldest", label: "Oldest First" },
                          { value: "name_asc", label: "Name (A–Z)" },
                          { value: "name_desc", label: "Name (Z–A)" },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setSortBy(opt.value);
                              setIsSortDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2 text-xs font-semibold tracking-wider transition-all rounded-xl flex items-center justify-between ${sortBy === opt.value ? "bg-indigo-50 text-indigo-700" : "text-[#18254D] hover:bg-slate-50"}`}
                          >
                            <div className="flex items-center gap-2">
                              <ArrowUpDown size={12} className="shrink-0 text-slate-400" />
                              <span>{opt.label}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>,
                  document.body
                )}
              </div>

              <div className="relative w-full sm:w-auto flex-none shrink-0" ref={filterButtonRef}>
              <button
                onClick={() => setIsFilterPopupOpen(!isFilterPopupOpen)}
                className={`w-full md:w-auto h-[38px] flex items-center justify-center gap-2.5 px-6 py-2 rounded-[10px] text-[12px] font-bold tracking-widest transition-all shadow-sm active:scale-95 group border ${
                  leadTypeFilter !== "All" || monthFilter !== "All" || yearFilter !== "All" || sourceFilter !== "All" || startDate || endDate
                    ? "bg-secondary/5 border-secondary text-secondary"
                    : "bg-slate-50 border-slate-100 text-[#18254D] hover:bg-white hover:border-slate-200 shadow-slate-200/50"
                }`}
              >
                <Filter size={14} className={leadTypeFilter !== "All" || monthFilter !== "All" || yearFilter !== "All" || sourceFilter !== "All" || startDate || endDate ? "text-secondary" : "text-slate-400"} />
                <span>FILTERS</span>
                {(leadTypeFilter !== "All" || monthFilter !== "All" || yearFilter !== "All" || sourceFilter !== "All" || startDate || endDate) && (
                  <span className="flex items-center justify-center w-5 h-5 bg-secondary text-white text-[10px] font-black rounded-full ml-1 shadow-sm">
                    {[leadTypeFilter !== "All", monthFilter !== "All", yearFilter !== "All", sourceFilter !== "All", !!startDate, !!endDate].filter(Boolean).length}
                  </span>
                )}
                <ChevronDown size={14} className={`transition-transform duration-300 ${isFilterPopupOpen ? "rotate-180" : ""}`} />
              </button>

              {isFilterPopupOpen && createPortal(
                <>
                  <div className="fixed inset-0 z-[99998] bg-slate-900/20 backdrop-blur-[2px] animate-fade-in" onClick={() => setIsFilterPopupOpen(false)} />
                  <div className={`${window.innerWidth < 1024 ? "fixed inset-0 flex items-center justify-center p-4 z-[99999] pointer-events-none" : ""}`}>
                    <div className="bg-white border border-slate-200 shadow-[0_20px_50px_rgba(0,0,0,0.15)] overflow-hidden animate-fade-in-up ring-1 ring-black/5 rounded-3xl pointer-events-auto" style={filterPopupStyle}>
                      <div className="flex-none p-4 border-b border-slate-50 flex items-center justify-between bg-white relative z-10">
                        <div className="flex items-center gap-2">
                          <Filter size={14} className="text-secondary" />
                          <h3 className="text-[11px] font-black text-[#18254D] tracking-[0.2em] uppercase">Filter Leads</h3>
                        </div>
                        {(leadTypeFilter !== "All" || monthFilter !== "All" || yearFilter !== "All" || sourceFilter !== "All" || startDate || endDate) && (
                          <button onClick={() => { setLeadTypeFilter("All"); setMonthFilter("All"); setYearFilter("All"); setSourceFilter("All"); setStartDate(""); setEndDate(""); setIsFilterPopupOpen(false); }} className="text-[10px] font-black text-rose-500 hover:text-rose-600 tracking-widest uppercase transition-colors">
                            Clear All
                          </button>
                        )}
                      </div>
                      <div className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
                        {leadView === "Pending" && (
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 tracking-[0.2em] uppercase ml-1">Lead Status</label>
                            <SearchableDropdown
                              placeholder="Select Lead Status..."
                              options={[
                                { label: <div className="flex items-center gap-2 text-slate-600"><LayoutGrid size={14} /> ALL</div>, name: "ALL", value: "All" },
                                { label: <div className="flex items-center gap-2 text-red-500"><Flame size={14} /> HOT</div>, name: "HOT", value: "Hot" },
                                { label: <div className="flex items-center gap-2 text-amber-500"><Sun size={14} /> WARM</div>, name: "WARM", value: "Warm" },
                                { label: <div className="flex items-center gap-2 text-blue-500"><Snowflake size={14} /> COLD</div>, name: "COLD", value: "Cold" },
                              ]}
                              value={leadTypeFilter}
                              onChange={setLeadTypeFilter}
                            />
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-400 tracking-[0.2em] uppercase ml-1">Month & Year</label>
                          <div className="grid grid-cols-2 gap-2">
                            <SearchableDropdown
                              placeholder="Month"
                              options={monthOptions}
                              value={monthFilter}
                              onChange={(val) => {
                                setMonthFilter(val || "All");
                                setCurrentPage(1);
                              }}
                            />
                            <SearchableDropdown
                              placeholder="Year"
                              options={yearOptions}
                              value={yearFilter}
                              onChange={(val) => {
                                setYearFilter(val || "All");
                                setCurrentPage(1);
                              }}
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-400 tracking-[0.2em] uppercase ml-1">Source</label>
                          <SearchableDropdown
                            placeholder="Select Source..."
                            options={[
                              { label: "ALL SOURCES", name: "ALL SOURCES", value: "All" },
                              ...sourceOptions.map((src) => ({
                                label: <div className="flex items-center gap-2">{getSourceIcon(src)} <span>{src}</span></div>,
                                name: src,
                                value: src,
                              })),
                            ]}
                            value={sourceFilter}
                            onChange={(val) => {
                              setSourceFilter(val || "All");
                              setCurrentPage(1);
                            }}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-400 tracking-[0.2em] uppercase ml-1">Date Range</label>
                          <div className="grid grid-cols-2 gap-2">
                            <DatePicker label="From" value={startDate} onChange={setStartDate} />
                            <DatePicker label="To" value={endDate} onChange={setEndDate} />
                          </div>
                        </div>
                      </div>
                      <div className="flex-none p-4 bg-white border-t border-slate-50 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.03)]">
                        <button onClick={() => setIsFilterPopupOpen(false)} className="w-full py-2.5 bg-[#18254D] text-white rounded-2xl text-[11px] font-black tracking-[0.2em] uppercase hover:bg-slate-800 transition-all shadow-lg active:scale-95">
                          Apply Filters
                        </button>
                      </div>
                    </div>
                  </div>
                </>,
                document.body
              )}
              </div>
            </div>
          </div>
        </div>

        {/* Lead View Toggles */}
        {/* FIX: replaced flex-wrap with a horizontally scrollable row — prevents the 3+1 orphan-pill wrap on 375px */}
        <div className="flex overflow-x-auto no-scrollbar [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] gap-2 sm:gap-3 my-4 w-full px-1 sm:px-0 pb-1">
          <button onClick={() => setLeadView("All")} className={`px-4 py-2 sm:px-5 sm:py-2 rounded-full text-[12px] sm:text-[13px] font-bold flex items-center gap-2 transition-all cursor-pointer border whitespace-nowrap flex-shrink-0 ${leadView === "All" || !["Pending","Converted","Dismissed"].includes(leadView) ? "bg-[#0F172A] text-white border-[#0F172A] shadow-sm" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-700"}`}>
            <LayoutGrid size={16} /> All
          </button>
          <button onClick={() => setLeadView("Pending")} className={`px-4 py-2 sm:px-5 sm:py-2 rounded-full text-[12px] sm:text-[13px] font-bold flex items-center gap-2 transition-all cursor-pointer border whitespace-nowrap flex-shrink-0 ${leadView === "Pending" ? "bg-[#FFF9ED] text-[#B45309] border-[#FDE68A] shadow-sm" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-700"}`}>
            <Clock size={16} /> Pending
          </button>
          <button onClick={() => setLeadView("Converted")} className={`px-4 py-2 sm:px-5 sm:py-2 rounded-full text-[12px] sm:text-[13px] font-bold flex items-center gap-2 transition-all cursor-pointer border whitespace-nowrap flex-shrink-0 ${leadView === "Converted" ? "bg-[#ECFDF5] text-[#059669] border-[#A7F3D0] shadow-sm" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-700"}`}>
            <CheckCircle2 size={16} /> Converted
          </button>
          <button onClick={() => setLeadView("Dismissed")} className={`px-4 py-2 sm:px-5 sm:py-2 rounded-full text-[12px] sm:text-[13px] font-bold flex items-center gap-2 transition-all cursor-pointer border whitespace-nowrap flex-shrink-0 ${leadView === "Dismissed" ? "bg-[#FEF2F2] text-[#E11D48] border-[#FECACA] shadow-sm" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-700"}`}>
            <XCircle size={16} /> Dismissed
          </button>
        </div>

        {/* Desktop Table */}
        <div className="hidden lg:block bg-white rounded-2xl border border-slate-200 shadow-[0_6px_28px_rgba(24,37,77,0.08)] overflow-hidden w-full">
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-5 text-left text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">Lead Name</th>
                  <th className="px-6 py-5 text-left text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">Source</th>
                  <th className="px-6 py-5 text-left text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">Service Type</th>
                  <th className="px-6 py-5 text-left text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">Status</th>
                  <th className="px-6 py-5 text-left text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">Category</th>
                  <th className="px-6 py-5 text-right text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentLeads.map((lead, index) => {
                  const status = getStatusBadge(lead);
                  return (
                    <tr
                      key={lead.lead_id ? `lead-row-${lead.lead_id}` : `lead-row-idx-${index}`}
                      onClick={() => lead.status !== "Dismissed" && onSelectLead(lead)}
                      className={`group transition-all ${lead.status === "Dismissed" ? "bg-slate-50/30 opacity-80 cursor-default" : "hover:bg-slate-50/50 cursor-pointer"}`}
                    >
                      <td className="px-6 py-5">
                        <div className="flex flex-col min-w-0">
                          <div className="font-bold text-[13px] text-[#18254D] tracking-tight leading-none mb-1 group-hover:text-secondary transition-colors">{lead.name}</div>
                          <div className="text-[12px] text-slate-400">{lead.email || "No email provided"}</div>
                          <div className="mt-1">{renderContactDetails(lead)}</div>
                        </div>
                      </td>
                      <td className="px-6 py-5" onClick={(e) => e.stopPropagation()}>
                        <InlineLeadCellDropdown
                          value={lead.source || ""}
                          disabled={!onEditLead || lead.status === "Dismissed"}
                          headerTitle="Select Source"
                          minMenuWidth={200}
                          options={sourceOptions.map((src) => ({
                            value: src,
                            label: src,
                            icon: getSourceIcon(src),
                          }))}
                          onSelect={(newSource) => onEditLead(lead.lead_id, { source: newSource })}
                          renderTrigger={(isOpen) =>
                            lead.source ? (
                              <span className="text-[10px] font-bold text-[#18254D] bg-slate-100 hover:bg-slate-200/70 px-2 py-1 rounded-md uppercase flex items-center gap-1.5 w-fit border border-slate-200 shadow-sm transition-colors">
                                {getSourceIcon(lead.source)}
                                <span>{lead.source}</span>
                                {onEditLead && lead.status !== "Dismissed" && (
                                  <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                                )}
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-400 hover:text-[#18254D] bg-slate-50 hover:bg-slate-100 px-2 py-1 rounded-md border border-dashed border-slate-200 flex items-center gap-1 w-fit transition-colors">
                                <span>-</span>
                                {onEditLead && lead.status !== "Dismissed" && (
                                  <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                                )}
                              </span>
                            )
                          }
                        />
                      </td>
                      <td className="px-6 py-5" onClick={(e) => e.stopPropagation()}>
                        <InlineLeadCellDropdown
                          value={lead.service_type || ""}
                          disabled={!onEditLead || lead.status === "Dismissed"}
                          headerTitle="Select Service Type"
                          minMenuWidth={220}
                          options={serviceTypes.map((st) => ({
                            value: st,
                            label: st,
                            icon: <Layers size={12} className="text-indigo-500 shrink-0" />,
                          }))}
                          onSelect={(newServiceType) => onEditLead(lead.lead_id, { service_type: newServiceType })}
                          renderTrigger={(isOpen) =>
                            lead.service_type ? (
                              <span className="text-[11px] font-bold text-[#18254D] bg-indigo-50/70 hover:bg-indigo-100/70 px-2.5 py-1 rounded-md flex items-center gap-1.5 w-fit border border-indigo-100 shadow-sm transition-colors">
                                <Layers size={11} className="text-indigo-500 shrink-0" />
                                <span className="truncate max-w-[160px]">{lead.service_type}</span>
                                {onEditLead && lead.status !== "Dismissed" && (
                                  <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                                )}
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-400 hover:text-[#18254D] bg-slate-50 hover:bg-slate-100 px-2 py-1 rounded-md border border-dashed border-slate-200 flex items-center gap-1 w-fit transition-colors">
                                <span>-</span>
                                {onEditLead && lead.status !== "Dismissed" && (
                                  <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                                )}
                              </span>
                            )
                          }
                        />
                      </td>
                      <td className="px-6 py-5" onClick={(e) => e.stopPropagation()}>
                        <InlineLeadCellDropdown
                          value={lead.leadType || status.label}
                          disabled={!onEditLead || lead.status === "Dismissed"}
                          headerTitle="Select Lead Status"
                          minMenuWidth={170}
                          options={[
                            { value: "Hot", label: "Hot", icon: <Flame size={12} className="text-[#F43F5E]" /> },
                            { value: "Warm", label: "Warm", icon: <Sun size={12} className="text-[#F97316]" /> },
                            { value: "Cold", label: "Cold", icon: <Snowflake size={12} className="text-[#3B82F6]" /> },
                          ]}
                          onSelect={(newStatus) => onEditLead(lead.lead_id, { leadType: newStatus })}
                          renderTrigger={(isOpen) => (
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1.5 shadow-sm transition-all w-fit hover:brightness-95 ${status.className}`}>
                              {status.icon}
                              <span>{status.label}</span>
                              {onEditLead && lead.status !== "Dismissed" && (
                                <ChevronDown size={11} className={`opacity-70 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                              )}
                            </span>
                          )}
                        />
                      </td>
                      <td className="px-6 py-5" onClick={(e) => e.stopPropagation()}>
                        <InlineLeadCellDropdown
                          value={lead.lead_category || ""}
                          disabled={!onEditLead || lead.status === "Dismissed"}
                          headerTitle="Select Category"
                          minMenuWidth={180}
                          options={["AMC", "Renewals", "Social Media", "Tech"].map((cat) => ({
                            value: cat,
                            label: cat,
                            icon: <Tag size={12} className="text-emerald-600 shrink-0" />,
                          }))}
                          onSelect={(newCategory) => onEditLead(lead.lead_id, { lead_category: newCategory })}
                          renderTrigger={(isOpen) =>
                            lead.lead_category ? (
                              <span className="text-[11px] font-bold text-[#18254D] bg-emerald-50/70 hover:bg-emerald-100/70 px-2.5 py-1 rounded-md flex items-center gap-1.5 w-fit border border-emerald-200/80 shadow-sm transition-colors">
                                <Tag size={11} className="text-emerald-600 shrink-0" />
                                <span>{lead.lead_category}</span>
                                {onEditLead && lead.status !== "Dismissed" && (
                                  <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                                )}
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-400 hover:text-[#18254D] bg-slate-50 hover:bg-slate-100 px-2 py-1 rounded-md border border-dashed border-slate-200 flex items-center gap-1 w-fit transition-colors">
                                <span>-</span>
                                {onEditLead && lead.status !== "Dismissed" && (
                                  <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                                )}
                              </span>
                            )
                          }
                        />
                      </td>
                      <td className="px-6 py-5 text-right">
                        {/* FIX: added aria-label on every icon button for touch/screen-reader accessibility */}
                        <div className="flex justify-end gap-3" onClick={(e) => e.stopPropagation()}>
                          {lead.status !== "Dismissed" && lead.status !== "Converted" && (
                            <button aria-label="Add Follow Up" onClick={(e) => { e.stopPropagation(); handleOpenFollowUpModal(lead); }} className="w-[34px] h-[34px] flex items-center justify-center bg-indigo-50/50 border border-indigo-100 rounded-[10px] text-indigo-500 hover:bg-indigo-100 transition-all active:scale-90 shadow-sm relative group/btn">
                              <BellRing size={16} />
                              <div className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 opacity-0 group-hover/btn:opacity-100 transition-opacity bg-[#18254D] text-white text-[10px] font-bold px-2.5 py-1 rounded-[6px] whitespace-nowrap pointer-events-none z-[100] shadow-md">Add Follow Up</div>
                            </button>
                          )}
                          {leadView === "Converted" ? (
                            <button
                              aria-label="Edit Lead"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingLead(lead);
                                setEditFormData(buildEditLeadFormData(lead));
                                setShowEditModal(true);
                              }}
                              className="w-[34px] h-[34px] flex items-center justify-center bg-blue-50/50 border border-blue-100 rounded-[10px] text-blue-500 hover:bg-blue-100 transition-all active:scale-90 shadow-sm relative group/btn"
                            >
                              <Pencil size={16} />
                              <div className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 opacity-0 group-hover/btn:opacity-100 transition-opacity bg-[#18254D] text-white text-[10px] font-bold px-2.5 py-1 rounded-[6px] whitespace-nowrap pointer-events-none z-[100] shadow-md">Edit Lead</div>
                            </button>
                          ) : (
                            <>
                              {onOnboardLead && lead.status === "Lead" && (
                                <button
                                  aria-label="Convert to Client"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOnboardingLeadId(lead.lead_id);
                                    const initialCountry = lead.country || "";
                                    const countryCurrency = countryToCurrency[initialCountry]?.code || "";
                                    setOnboardingData({
                                      name: lead.name,
                                      clientName: lead.name,
                                      country_code: lead.country_code || lead.countryCode || "",
                                      phone: lead.phone,
                                      clientNumber: lead.phone,
                                      email: lead.email,
                                      address: lead.address || "",
                                      acquisition: lead.source || lead.acquisition || "",
                                      state: lead.state || "",
                                      currency: lead.currency || countryCurrency || "INR",
                                      budget: lead.budget || lead.estimated_budget || "",
                                      projectName: lead.projectName || (lead.name ? `${lead.name} - Project` : ""),
                                      projectDescription: lead.projectDescription || lead.description || "",
                                    });
                                    setShowOnboardModal(true);
                                  }}
                                  className="w-[34px] h-[34px] flex items-center justify-center bg-emerald-50/50 border border-emerald-100 rounded-[10px] text-emerald-500 hover:bg-emerald-100 transition-all active:scale-90 shadow-sm relative group/btn"
                                >
                                  <UserCheck size={16} />
                                  <div className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 opacity-0 group-hover/btn:opacity-100 transition-opacity bg-[#18254D] text-white text-[10px] font-bold px-2.5 py-1 rounded-[6px] whitespace-nowrap pointer-events-none z-[100] shadow-md">Convert to Client</div>
                                </button>
                              )}
                              {lead.status === "Lead" && onEditLead && (
                                <button
                                  aria-label="Edit Lead"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingLead(lead);
                                    setEditFormData(buildEditLeadFormData(lead));
                                    setShowEditModal(true);
                                  }}
                                  className="w-[34px] h-[34px] flex items-center justify-center bg-blue-50/50 border border-blue-100 rounded-[10px] text-blue-500 hover:bg-blue-100 transition-all active:scale-90 shadow-sm relative group/btn"
                                >
                                  <Pencil size={16} />
                                  <div className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 opacity-0 group-hover/btn:opacity-100 transition-opacity bg-[#18254D] text-white text-[10px] font-bold px-2.5 py-1 rounded-[6px] whitespace-nowrap pointer-events-none z-[100] shadow-md">Edit Lead</div>
                                </button>
                              )}
                              {onDismissLead && (lead.status === "Lead" || lead.isConverted) && lead.status !== "Dismissed" && (
                                <button aria-label="Dismiss Lead" onClick={(e) => { e.stopPropagation(); onDismissLead(lead.lead_id); }} className="w-[34px] h-[34px] flex items-center justify-center bg-[#FFF9ED] border border-[#FDE68A] rounded-[10px] text-[#F59E0B] hover:text-[#D97706] hover:border-[#FCD34D] transition-all active:scale-90 shadow-sm relative group/btn">
                                  <UserX size={16} />
                                  <div className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 opacity-0 group-hover/btn:opacity-100 transition-opacity bg-[#18254D] text-white text-[10px] font-bold px-2.5 py-1 rounded-[6px] whitespace-nowrap pointer-events-none z-[100] shadow-md">Dismiss Lead</div>
                                </button>
                              )}
                              {onRestoreLead && lead.status === "Dismissed" && (
                                <div className="flex gap-2">
                                  <button aria-label="Restore Lead" onClick={(e) => { e.stopPropagation(); onRestoreLead(lead.lead_id); }} className="w-[34px] h-[34px] flex items-center justify-center bg-blue-50/50 border border-blue-100 rounded-[10px] text-blue-500 hover:bg-blue-100 transition-all active:scale-90 shadow-sm relative group/btn">
                                    <RotateCcw size={16} />
                                    <div className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 opacity-0 group-hover/btn:opacity-100 transition-opacity bg-[#18254D] text-white text-[10px] font-bold px-2.5 py-1 rounded-[6px] whitespace-nowrap pointer-events-none z-[100] shadow-md">Restore Lead</div>
                                  </button>
                                  {onDeleteLead && (
                                    <button aria-label="Delete Lead" onClick={(e) => { e.stopPropagation(); setLeadToDelete(lead); setShowDeleteModal(true); }} className="w-[34px] h-[34px] flex items-center justify-center bg-[#FEF2F2] border border-[#FECACA] rounded-[10px] text-[#EF4444] hover:text-[#DC2626] hover:border-[#FCA5A5] transition-all active:scale-90 shadow-sm relative group/btn">
                                      <Trash2 size={16} />
                                      <div className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 opacity-0 group-hover/btn:opacity-100 transition-opacity bg-[#18254D] text-white text-[10px] font-bold px-2.5 py-1 rounded-[6px] whitespace-nowrap pointer-events-none z-[100] shadow-md">Delete Lead</div>
                                    </button>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredLeads.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-10 py-32 text-center">
                      <div className="text-slate-300 p-4 rounded-xl mb-4 flex items-center justify-center mx-auto"><UserX size={32} strokeWidth={1.5} /></div>
                      <p className="text-[13px] font-bold text-primary tracking-wider">No Active Leads</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Card List */}
        <div className="lg:hidden grid grid-cols-1 gap-4">
          {currentLeads.map((lead, index) => {
            const status = getStatusBadge(lead);
            return (
              <div
                key={lead.lead_id ? `lead-mobile-${lead.lead_id}` : `lead-mobile-idx-${index}`}
                onClick={() => lead.status !== "Dismissed" && onSelectLead(lead)}
                className={`bg-white p-4 rounded-[10px] border transition-all ${lead.status === "Dismissed" ? "border-slate-100 opacity-80 shadow-none cursor-default" : "border-slate-200 shadow-sm hover:shadow-md active:scale-[0.98] cursor-pointer"}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-lg border-2 border-slate-50 shadow-md shrink-0">
                      {lead.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-primary truncate">{lead.name}</div>
                    </div>
                  </div>
                  <div onClick={(e) => e.stopPropagation()} className="shrink-0 ml-2">
                    <InlineLeadCellDropdown
                      value={lead.leadType || status.label}
                      disabled={!onEditLead || lead.status === "Dismissed"}
                      headerTitle="Select Lead Status"
                      minMenuWidth={170}
                      options={[
                        { value: "Hot", label: "Hot", icon: <Flame size={12} className="text-[#F43F5E]" /> },
                        { value: "Warm", label: "Warm", icon: <Sun size={12} className="text-[#F97316]" /> },
                        { value: "Cold", label: "Cold", icon: <Snowflake size={12} className="text-[#3B82F6]" /> },
                      ]}
                      onSelect={(newStatus) => onEditLead(lead.lead_id, { leadType: newStatus })}
                      renderTrigger={(isOpen) => (
                        <span className={`px-3 py-1 rounded-lg text-[14px] font-bold border flex items-center gap-1.5 shadow-sm ${status.className}`}>
                          {status.icon}
                          <span>{status.label}</span>
                          {onEditLead && lead.status !== "Dismissed" && (
                            <ChevronDown size={13} className={`opacity-70 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                          )}
                        </span>
                      )}
                    />
                  </div>
                </div>
                <div className="mb-4 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-[12px] font-medium text-slate-500 flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <span>Category:</span>
                    <InlineLeadCellDropdown
                      value={lead.lead_category || ""}
                      disabled={!onEditLead || lead.status === "Dismissed"}
                      headerTitle="Select Category"
                      minMenuWidth={180}
                      options={["AMC", "Renewals", "Social Media", "Tech"].map((cat) => ({
                        value: cat,
                        label: cat,
                        icon: <Tag size={12} className="text-emerald-600 shrink-0" />,
                      }))}
                      onSelect={(newCategory) => onEditLead(lead.lead_id, { lead_category: newCategory })}
                      renderTrigger={(isOpen) =>
                        lead.lead_category ? (
                          <span className="text-[10px] font-bold text-[#18254D] bg-white px-2 py-0.5 rounded-md flex items-center gap-1 w-fit border border-slate-200 shadow-sm">
                            <Tag size={10} className="text-emerald-600 shrink-0" />
                            <span>{lead.lead_category}</span>
                            {onEditLead && lead.status !== "Dismissed" && (
                              <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                            )}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-dashed border-slate-200 flex items-center gap-1 w-fit">
                            <span>-</span>
                            {onEditLead && lead.status !== "Dismissed" && (
                              <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                            )}
                          </span>
                        )
                      }
                    />
                  </div>
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <span>Service Type:</span>
                    <InlineLeadCellDropdown
                      value={lead.service_type || ""}
                      disabled={!onEditLead || lead.status === "Dismissed"}
                      headerTitle="Select Service Type"
                      minMenuWidth={220}
                      options={serviceTypes.map((st) => ({
                        value: st,
                        label: st,
                        icon: <Layers size={12} className="text-indigo-500 shrink-0" />,
                      }))}
                      onSelect={(newServiceType) => onEditLead(lead.lead_id, { service_type: newServiceType })}
                      renderTrigger={(isOpen) =>
                        lead.service_type ? (
                          <span className="text-[10px] font-bold text-[#18254D] bg-white px-2 py-0.5 rounded-md flex items-center gap-1 w-fit border border-slate-200 shadow-sm">
                            <Layers size={10} className="text-indigo-500 shrink-0" />
                            <span>{lead.service_type}</span>
                            {onEditLead && lead.status !== "Dismissed" && (
                              <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                            )}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-dashed border-slate-200 flex items-center gap-1 w-fit">
                            <span>-</span>
                            {onEditLead && lead.status !== "Dismissed" && (
                              <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                            )}
                          </span>
                        )
                      }
                    />
                  </div>
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <span>Source:</span>
                    <InlineLeadCellDropdown
                      value={lead.source || ""}
                      disabled={!onEditLead || lead.status === "Dismissed"}
                      headerTitle="Select Source"
                      minMenuWidth={200}
                      options={sourceOptions.map((src) => ({
                        value: src,
                        label: src,
                        icon: getSourceIcon(src),
                      }))}
                      onSelect={(newSource) => onEditLead(lead.lead_id, { source: newSource })}
                      renderTrigger={(isOpen) =>
                        lead.source ? (
                          <span className="text-[10px] font-bold text-[#18254D] bg-white px-2 py-0.5 rounded-md uppercase flex items-center gap-1 w-fit border border-slate-200 shadow-sm">
                            {getSourceIcon(lead.source)}
                            <span>{lead.source}</span>
                            {onEditLead && lead.status !== "Dismissed" && (
                              <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                            )}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-dashed border-slate-200 flex items-center gap-1 w-fit">
                            <span>-</span>
                            {onEditLead && lead.status !== "Dismissed" && (
                              <ChevronDown size={11} className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                            )}
                          </span>
                        )
                      }
                    />
                  </div>
                </div>
                <div className="space-y-3 mb-4">
                  {lead.status === "Lead" ? (
                    <div className="space-y-3">
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <p className="text-xs text-primary/80 font-medium italic line-clamp-2">"{lead.notes || lead.industry || "No notes available"}"</p>
                      </div>
                      <div className="px-1">{renderContactDetails(lead)}</div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2">{renderContactDetails(lead)}</div>
                  )}
                </div>
                {/* FIX: added min-w-0 on the left side and shrink-0 on the action cluster to prevent overflow at 320px */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <button onClick={(e) => { e.stopPropagation(); onSelectLead(lead); }} className="flex items-center gap-1 text-[12px] font-bold text-secondary uppercase tracking-widest hover:text-secondary/80 transition-colors min-w-0">
                    <span className="truncate">View Details</span> <ChevronRight size={14} className="shrink-0" />
                  </button>
                  <div className="flex items-center gap-2 shrink-0 ml-2" onClick={(e) => e.stopPropagation()}>
                    {lead.status !== "Dismissed" && lead.status !== "Converted" && (
                      <button aria-label="Add Follow Up" onClick={(e) => { e.stopPropagation(); handleOpenFollowUpModal(lead); }} className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition-all active:scale-90"><BellRing size={16} /></button>
                    )}
                    {leadView === "Converted" ? (
                      <button
                        aria-label="Edit Lead"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingLead(lead);
                          setEditFormData(buildEditLeadFormData(lead));
                          setShowEditModal(true);
                        }}
                        className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 transition-all active:scale-90"
                      >
                        <Pencil size={16} />
                      </button>
                    ) : (
                      <>
                        {onOnboardLead && lead.status === "Lead" && (
                          <button
                            aria-label="Convert to Client"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOnboardingLeadId(lead.lead_id);
                              const initialCountry = lead.country || "";
                              const countryCurrency = countryToCurrency[initialCountry]?.code || "";
                              setOnboardingData({
                                name: lead.name,
                                clientName: lead.name,
                                country_code: lead.country_code || lead.countryCode || "",
                                phone: lead.phone,
                                clientNumber: lead.phone,
                                email: lead.email,
                                address: lead.address || "",
                                acquisition: lead.source || lead.acquisition || "",
                                state: lead.state || "",
                                currency: lead.currency || countryCurrency || "INR",
                                budget: lead.budget || lead.estimated_budget || "",
                                projectName: lead.projectName || (lead.name ? `${lead.name} - Project` : ""),
                                projectDescription: lead.projectDescription || lead.description || "",
                              });
                              setShowOnboardModal(true);
                            }}
                            className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg hover:bg-emerald-100 transition-all active:scale-90"
                          >
                            <UserCheck size={16} />
                          </button>
                        )}
                        {onDismissLead && (lead.status === "Lead" || lead.isConverted) && lead.status !== "Dismissed" && (
                          <button aria-label="Dismiss Lead" onClick={(e) => { e.stopPropagation(); onDismissLead(lead.lead_id); }} className="p-2 bg-amber-50 text-amber-600 border border-amber-100 rounded-lg hover:bg-amber-100 transition-all active:scale-90"><UserX size={16} /></button>
                        )}
                        {onEditLead && lead.status === "Lead" && (
                          <button
                            aria-label="Edit Lead"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingLead(lead);
                              setEditFormData(buildEditLeadFormData(lead));
                              setShowEditModal(true);
                            }}
                            className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 transition-all active:scale-90"
                          >
                            <Pencil size={16} />
                          </button>
                        )}
                        {onRestoreLead && lead.status === "Dismissed" && (
                          <div className="flex gap-2">
                            <button aria-label="Restore Lead" onClick={(e) => { e.stopPropagation(); onRestoreLead(lead.lead_id); }} className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 transition-all active:scale-90"><RotateCcw size={16} /></button>
                            {onDeleteLead && (
                              <button aria-label="Delete Lead" onClick={(e) => { e.stopPropagation(); setLeadToDelete(lead); setShowDeleteModal(true); }} className="p-2 bg-rose-50 text-rose-600 border border-rose-100 rounded-lg hover:bg-rose-100 transition-all active:scale-90"><Trash2 size={16} /></button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {filteredLeads.length === 0 && (
            <div className="col-span-full text-center py-10 bg-white rounded-2xl border border-slate-200 shadow-[0_6px_28px_rgba(24,37,77,0.08)]">
              <div className="text-slate-300 p-4 rounded-xl mb-4 flex items-center justify-center mx-auto"><UserX size={32} strokeWidth={1.5} /></div>
              <p className="text-[13px] font-bold text-primary tracking-wider">No Active Leads</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {/* FIX: added overflow-x-auto so pagination doesn't break layout on very small screens */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8 mb-4 overflow-x-auto px-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              aria-label="Previous page"
              className="h-10 w-10 flex items-center justify-center rounded-full border border-[#DBEAFE] bg-white text-[#3B82F6] shadow-sm transition-all duration-200 hover:bg-[#EFF6FF] hover:border-[#93C5FD] hover:text-[#2563EB] active:scale-95 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-300 disabled:hover:bg-slate-100 disabled:hover:border-slate-200 disabled:hover:text-slate-300 shrink-0"
            >
              <ChevronLeft size={17} strokeWidth={2.75} />
            </button>

            <div className="flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 rounded-full shadow-sm mx-2">
              {[...Array(totalPages)].map((_, i) => {
                const pageNum = i + 1;
                if (
                  totalPages > 7 &&
                  pageNum !== 1 &&
                  pageNum !== totalPages &&
                  Math.abs(pageNum - currentPage) > 1
                ) {
                  if (pageNum === 2 || pageNum === totalPages - 1) {
                    return (
                      <span
                        key={`ellipsis-${pageNum}`}
                        className="text-slate-350 px-1 font-bold"
                      >
                        .
                      </span>
                    );
                  }
                  return null;
                }

                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`min-w-8 h-8 px-2 flex items-center justify-center rounded-full text-[12px] font-black transition-all duration-200 ${
                      currentPage === pageNum
                        ? "bg-[#18254D] text-white shadow-md shadow-slate-300 scale-110"
                        : "text-slate-500 hover:text-[#18254D] hover:bg-[#EFF6FF]"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              aria-label="Next page"
              className="h-10 w-10 flex items-center justify-center rounded-full border border-[#DBEAFE] bg-white text-[#3B82F6] shadow-sm transition-all duration-200 hover:bg-[#EFF6FF] hover:border-[#93C5FD] hover:text-[#2563EB] active:scale-95 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-300 disabled:hover:bg-slate-100 disabled:hover:border-slate-200 disabled:hover:text-slate-300 shrink-0"
            >
              <ChevronRight size={17} strokeWidth={2.75} />
            </button>
          </div>
        )}
      </div>

      {/* ── ADD LEAD MODAL ── */}
      {/* FIX: modal uses dvh so it doesn't overflow iOS Safari's visible area; submit button is sticky outside scroll */}
      {showAddModal && createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[99999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="absolute inset-0" onClick={() => setShowAddModal(false)} />
          <div className="relative z-10 bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-pop flex flex-col max-h-[90dvh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-[#EFF6FF] text-[#3B82F6] rounded-xl flex items-center justify-center border border-[#DBEAFE] shadow-sm">
                  <UserPlus size={16} strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#18254D] tracking-tight">New Lead</h3>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mt-0.5">Lead Details</p>
                </div>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-1.5 hover:bg-slate-200 rounded-xl text-slate-400 transition-all">
                <X size={18} />
              </button>
            </div>
            {/* FIX: scrollable fields, sticky submit button outside the scroll container */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Lead Name <span className="text-rose-500">*</span></label>
                  <input
                    required type="text" placeholder="e.g. Rahul Sharma"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value.replace(/[^a-zA-Z0-9\s]/g, "") })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Email <span className="text-rose-500">*</span></label>
                    <input
                      required type="email" placeholder="e.g. rahul@gmail.com"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Phone</label>
                    <input
                      type="tel" placeholder="e.g. 9876543210"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, "") })}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <SearchableDropdown
                    label={<span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Country Code</span>}
                    options={countries.map((c) => ({ name: `${c.name} (${c.code})`, value: c.code, code: c.code }))}
                    value={formData.countryCode}
                    onChange={(val) => {
                      const selectedCountry = countries.find(c => c.code === val);
                      setFormData({ ...formData, country: selectedCountry ? selectedCountry.name : "", countryCode: selectedCountry ? selectedCountry.code : val });
                    }}
                    placeholder="Select Country Code"
                  />
                </div>
                <div className="space-y-1.5">
                  <SearchableDropdown
                    label={<span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Service Type (Optional)</span>}
                    options={serviceTypes.map((st) => ({ name: st, label: st, value: st }))}
                    value={formData.service_type}
                    onChange={(val) => setFormData({ ...formData, service_type: val || "" })}
                    placeholder="Select Service Type..."
                  />
                </div>
                <div className="space-y-1.5">
                  <SearchableDropdown
                    label={<span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Category (Optional)</span>}
                    options={["AMC", "Renewals", "Social Media", "Tech"].map((cat) => ({ name: cat, label: cat, value: cat }))}
                    value={formData.lead_category}
                    onChange={(val) => setFormData({ ...formData, lead_category: val || "" })}
                    placeholder="Select Category..."
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Website URL (Optional)</label>
                  <input
                    type="text" placeholder="e.g. www.company.com"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200"
                    value={formData.website || ""}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">
                    Source (Optional)
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsAddSourceDropdownOpen(!isAddSourceDropdownOpen)}
                      className="w-full h-10 flex items-center justify-between px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold shadow-sm hover:border-[#18254D]/30 transition-all text-[#18254D]"
                    >
                      <span className={formData.source ? "text-[#18254D]" : "text-slate-400 font-medium"}>
                        {formData.source || "Select a source..."}
                      </span>
                      <ChevronDown
                        size={16}
                        className={`text-slate-400 transition-transform duration-200 ${isAddSourceDropdownOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {isAddSourceDropdownOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-[80]"
                          onClick={() => setIsAddSourceDropdownOpen(false)}
                        />
                        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-[90] animate-pop origin-bottom max-h-56 overflow-y-auto custom-scrollbar">
                          <div className="bg-[#18254D] px-4 py-2.5 border-b border-white/10 sticky top-0 z-10">
                            <p className="text-[10px] font-bold text-white/50 tracking-wider uppercase">
                              Select Source
                            </p>
                          </div>
                          {sourceOptions.map((src) => (
                            <button
                              key={`add-lead-source-${src}`}
                              type="button"
                              onClick={() => { setFormData({ ...formData, source: src }); setIsAddSourceDropdownOpen(false); }}
                              className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wider transition-colors ${ formData.source === src ? "bg-slate-100 text-[#18254D]" : "text-[#18254D] hover:bg-slate-50" }`}
                            >
                              <div className="flex items-center gap-2.5">
                                {getSourceIcon(src)}
                                <span>{src}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Lead Status <span className="text-rose-500">*</span></label>
                  <div className="relative">
                    <button type="button" onClick={() => setIsAddStatusDropdownOpen(!isAddStatusDropdownOpen)} className="w-full h-10 flex items-center justify-between px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold shadow-sm hover:border-[#18254D]/30 transition-all text-[#18254D]">
                      <span className={formData.leadType ? "text-[#18254D]" : "text-slate-400 font-medium"}>{formData.leadType || "Select Status"}</span>
                      <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${isAddStatusDropdownOpen ? "rotate-180" : ""}`} />
                    </button>
                    {isAddStatusDropdownOpen && (
                      <>
                        <div className="fixed inset-0 z-[80]" onClick={() => setIsAddStatusDropdownOpen(false)} />
                        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-[90] animate-pop origin-bottom">
                          <div className="bg-[#18254D] px-4 py-2.5 border-b border-white/10">
                            <p className="text-[10px] font-bold text-white/50 tracking-wider uppercase">Select Status</p>
                          </div>
                          {["Hot", "Warm", "Cold"].map((status) => (
                            <button key={status} type="button" onClick={() => { setFormData({ ...formData, leadType: status }); setIsAddStatusDropdownOpen(false); }} className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wider transition-colors ${formData.leadType === status ? "bg-indigo-50 text-indigo-700" : "text-[#18254D] hover:bg-slate-50"}`}>
                              <div className="flex items-center gap-2">
                                {status === "Hot" && <Flame size={12} className="text-[#F43F5E]" />}
                                {status === "Warm" && <Sun size={12} className="text-[#F97316]" />}
                                {status === "Cold" && <Snowflake size={12} className="text-[#3B82F6]" />}
                                <span>{status}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Note / Message</label>
                  <textarea
                    rows={3} placeholder="e.g. Interested in cloud migration services..."
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200 resize-none"
                    value={formData.notes || formData.industry}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value, industry: e.target.value })}
                  />
                </div>
              </div>
              {/* Sticky submit — always visible regardless of scroll position */}
              <div className="shrink-0 p-6 pt-4 border-t border-slate-100 bg-white">
                <button type="submit" disabled={isSubmitting} className="w-full h-12 bg-[#18254D] text-white rounded-xl text-xs font-bold tracking-wider shadow-lg active:scale-[0.97] transition-all hover:bg-[#1e2e5e] hover:shadow-xl flex items-center justify-center gap-2 group/btn disabled:opacity-70 disabled:cursor-not-allowed btn-animated">
                  {isSubmitting ? (<><span>Adding Lead...</span><Loader2 size={16} className="animate-spin" /></>) : (<><span>Add Lead</span><Send size={14} strokeWidth={2.5} className="group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" /></>)}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── CONVERT TO CLIENT (ONBOARD) MODAL ── */}
      <ConvertToClientModal
        isOpen={showOnboardModal}
        onClose={() => setShowOnboardModal(false)}
        leadId={onboardingLeadId}
        initialData={onboardingData}
        onSubmit={async (id, data) => {
          await onOnboardLead(id, data);
          setLeadView("Converted");
        }}
      />

      {/* ── EDIT LEAD MODAL ── */}
      {showEditModal && editingLead && createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[99999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="absolute inset-0" onClick={() => { setShowEditModal(false); setEditingLead(null); }} />
          <div className="relative z-10 bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-pop flex flex-col max-h-[90dvh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-50 text-blue-500 rounded-xl flex items-center justify-center border border-blue-100 shadow-sm">
                  <Pencil size={16} strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#18254D] tracking-tight">Edit Lead</h3>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mt-0.5">Update Details</p>
                </div>
              </div>
              <button onClick={() => { setShowEditModal(false); setEditingLead(null); }} className="p-1.5 hover:bg-slate-200 rounded-xl text-slate-400 transition-all">
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const isValid = validateForm(editFormData, {
                  name: { required: true, minLength: 2, label: "Full Name" },
                  email: { required: true, pattern: /^\S+@\S+\.\S+$/, label: "Email" },
                });
                if (!isValid) return;
                if (onEditLead && editingLead) {
                  try {
                    await onEditLead(editingLead.lead_id, { name: editFormData.name, email: editFormData.email, phone: editFormData.phone, countryCode: editFormData.countryCode, country: editFormData.country, leadType: editFormData.leadType, notes: editFormData.notes, website: editFormData.website, source: editFormData.source, service_type: editFormData.service_type, lead_category: editFormData.lead_category });
                    setShowEditModal(false);
                    setEditingLead(null);
                  } catch (error) {
                    console.error("Failed to update lead:", error);
                    toast.error("Failed to update lead. Please try again.");
                  }
                }
              }}
              className="flex flex-col flex-1 min-h-0"
            >
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Full Name <span className="text-rose-500">*</span></label>
                  <input required type="text" placeholder="e.g. John Doe" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200" value={editFormData.name} onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Email <span className="text-rose-500">*</span></label>
                  <input required type="email" placeholder="e.g. john@gmail.com" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200" value={editFormData.email} onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Country Code</label>
                    <SearchableDropdown
                      options={countries.map((c) => ({ name: `${c.name} (${c.code})`, value: c.code, code: c.code }))}
                      value={editFormData.countryCode}
                      onChange={(val) => {
                        const selectedCountry = countries.find((c) => c.code === val);
                        setEditFormData({
                          ...editFormData,
                          countryCode: selectedCountry ? selectedCountry.code : val,
                          country: selectedCountry ? selectedCountry.name : editFormData.country,
                        });
                      }}
                      placeholder="Search country..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Phone Number</label>
                    <input type="tel" placeholder="e.g. 9876543210" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200" value={editFormData.phone} onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value.replace(/\D/g, "") })} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <SearchableDropdown
                    label={<span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Service Type (Optional)</span>}
                    options={serviceTypes.map((st) => ({ name: st, label: st, value: st }))}
                    value={editFormData.service_type || ""}
                    onChange={(val) => setEditFormData({ ...editFormData, service_type: val || "" })}
                    placeholder="Select Service Type..."
                  />
                </div>
                <div className="space-y-1.5">
                  <SearchableDropdown
                    label={<span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Category (Optional)</span>}
                    options={["AMC", "Renewals", "Social Media", "Tech"].map((cat) => ({ name: cat, label: cat, value: cat }))}
                    value={editFormData.lead_category || ""}
                    onChange={(val) => setEditFormData({ ...editFormData, lead_category: val || "" })}
                    placeholder="Select Category..."
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Website URL (Optional)</label>
                  <input type="text" placeholder="e.g. www.company.com" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200" value={editFormData.website} onChange={(e) => setEditFormData({ ...editFormData, website: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">
                    Source (Optional)
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsEditSourceDropdownOpen(!isEditSourceDropdownOpen)}
                      className="w-full h-10 flex items-center justify-between px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold shadow-sm hover:border-[#18254D]/30 transition-all text-[#18254D]"
                    >
                      <span className={editFormData.source ? "text-[#18254D]" : "text-slate-400 font-medium"}>
                        {editFormData.source || "Select a source..."}
                      </span>
                      <ChevronDown
                        size={16}
                        className={`text-slate-400 transition-transform duration-200 ${isEditSourceDropdownOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {isEditSourceDropdownOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-[80]"
                          onClick={() => setIsEditSourceDropdownOpen(false)}
                        />
                        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-[90] animate-pop origin-bottom max-h-56 overflow-y-auto custom-scrollbar">
                          <div className="bg-[#18254D] px-4 py-2.5 border-b border-white/10 sticky top-0 z-10">
                            <p className="text-[10px] font-bold text-white/50 tracking-wider uppercase">
                              Select Source
                            </p>
                          </div>
                          {sourceOptions.map((src) => (
                            <button
                              key={`edit-lead-source-${src}`}
                              type="button"
                              onClick={() => { setEditFormData({ ...editFormData, source: src }); setIsEditSourceDropdownOpen(false); }}
                              className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wider transition-colors ${ editFormData.source === src ? "bg-slate-100 text-[#18254D]" : "text-[#18254D] hover:bg-slate-50" }`}
                            >
                              <div className="flex items-center gap-2.5">
                                {getSourceIcon(src)}
                                <span>{src}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Lead Status</label>
                  {editingLead?.status === "Converted" ? (
                    <div className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-between cursor-not-allowed opacity-70">
                      <span className="text-sm font-semibold text-[#18254D]">{editFormData.leadType || "Converted"}</span>
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Locked</span>
                    </div>
                  ) : (
                    <div className="relative">
                      <button type="button" onClick={() => setIsEditLeadStatusDropdownOpen(!isEditLeadStatusDropdownOpen)} className="w-full h-10 flex items-center justify-between px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold shadow-sm hover:border-[#18254D]/30 transition-all text-[#18254D]">
                        <span className={editFormData.leadType ? "text-[#18254D]" : "text-slate-400 font-medium"}>{editFormData.leadType || "Select Lead Status"}</span>
                        <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${isEditLeadStatusDropdownOpen ? "rotate-180" : ""}`} />
                      </button>
                      {isEditLeadStatusDropdownOpen && (
                        <>
                          <div className="fixed inset-0 z-[80]" onClick={() => setIsEditLeadStatusDropdownOpen(false)} />
                          <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-[90] animate-pop origin-bottom">
                            <div className="bg-[#18254D] px-4 py-2.5 border-b border-white/10"><p className="text-[10px] font-bold text-white/50 tracking-wider uppercase">Select Status</p></div>
                            {["Hot", "Warm", "Cold"].map((status) => (
                              <button key={`edit-lead-status-${status}`} type="button" onClick={() => { setEditFormData({ ...editFormData, leadType: status }); setIsEditLeadStatusDropdownOpen(false); }} className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wider transition-colors flex items-center gap-2 ${editFormData.leadType === status ? "bg-indigo-50 text-indigo-700" : "text-[#18254D] hover:bg-slate-50"}`}>
                                {status === "Hot" && <Flame size={12} className="text-[#F43F5E]" />}
                                {status === "Warm" && <Sun size={12} className="text-[#F97316]" />}
                                {status === "Cold" && <Snowflake size={12} className="text-[#3B82F6]" />}
                                <span>{status}</span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Note / Message</label>
                  <textarea rows={3} placeholder="e.g. Interested in cloud migration services..." className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200 resize-none" value={editFormData.notes} onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })} />
                </div>
              </div>
              {/* Sticky submit */}
              <div className="shrink-0 p-6 pt-4 border-t border-slate-100 bg-white">
                <button type="submit" className="w-full h-12 bg-[#18254D] text-white rounded-xl text-xs font-bold tracking-wider shadow-lg active:scale-[0.97] transition-all hover:bg-[#1e2e5e] hover:shadow-xl flex items-center justify-center gap-2 btn-animated">
                  <Send size={14} strokeWidth={2.5} className="rotate-[-45deg]" />
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── EDIT CONVERTED LEAD MODAL ── */}
      {showEditConvertedModal && createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[99999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="absolute inset-0" onClick={() => setShowEditConvertedModal(false)} />
          <div className="relative z-10 bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-pop flex flex-col max-h-[90dvh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-50 text-blue-500 rounded-xl flex items-center justify-center border border-blue-100 shadow-sm">
                  <Pencil size={16} strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#18254D] tracking-tight">Edit Lead</h3>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mt-0.5">Lead Details</p>
                </div>
              </div>
              <button onClick={() => setShowEditConvertedModal(false)} className="p-1.5 hover:bg-slate-200 rounded-xl text-slate-400 transition-all">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleEditConvertedSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Full Name</label>
                  <input required type="text" placeholder="e.g. Rahul Sharma" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200" value={editConvertedData.name} onChange={(e) => setEditConvertedData({ ...editConvertedData, name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Email</label>
                  <input required type="email" placeholder="e.g. rahul@gmail.com" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200" value={editConvertedData.email} onChange={(e) => setEditConvertedData({ ...editConvertedData, email: e.target.value })} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Country Code</label>
                    <SearchableDropdown options={Array.from(new Set(countries.map(c => c.name))).map(name => { const c = countries.find(country => country.name === name); return { name: `${c.name} (${c.code})`, label: c.code, value: c.code, code: c.code }; })} value={editConvertedData.countryCode} onChange={(val) => { const countryObj = countries.find((c) => c.code === val || c.name === val); setEditConvertedData({ ...editConvertedData, countryCode: countryObj ? countryObj.code : val, country: countryObj ? countryObj.name : editConvertedData.country }); }} placeholder="Select Code" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Phone Number</label>
                    <input required type="tel" placeholder="e.g. 9876543210" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200" value={editConvertedData.phone} onChange={(e) => setEditConvertedData({ ...editConvertedData, phone: e.target.value.replace(/\D/g, "") })} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Website URL (Optional)</label>
                  <input type="text" placeholder="e.g. www.company.com" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200" value={editConvertedData.website} onChange={(e) => setEditConvertedData({ ...editConvertedData, website: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Lead Status</label>
                  <div className="relative">
                    <button type="button" onClick={() => setIsEditStatusDropdownOpen(!isEditStatusDropdownOpen)} className="w-full h-10 flex items-center justify-between px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold shadow-sm hover:border-[#18254D]/30 transition-all text-[#18254D]">
                      <span className={editConvertedData.leadType ? "text-[#18254D]" : "text-slate-400 font-medium"}>{editConvertedData.leadType || "Select Status"}</span>
                      <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${isEditStatusDropdownOpen ? "rotate-180" : ""}`} />
                    </button>
                    {isEditStatusDropdownOpen && (
                      <>
                        <div className="fixed inset-0 z-[80]" onClick={() => setIsEditStatusDropdownOpen(false)} />
                        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-[90] animate-pop origin-bottom edit-status-dropdown">
                          <div className="bg-[#18254D] px-4 py-2.5 border-b border-white/10"><p className="text-[10px] font-bold text-white/50 tracking-wider uppercase">Select Status</p></div>
                          {["Hot", "Warm", "Cold", "Converted"].map((status) => (
                            <button key={`edit-status-${status}`} type="button" onClick={() => { setEditConvertedData({ ...editConvertedData, leadType: status }); setIsEditStatusDropdownOpen(false); }} className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wider transition-colors flex items-center gap-2 ${editConvertedData.leadType === status ? "bg-indigo-50 text-indigo-700" : "text-[#18254D] hover:bg-slate-50"}`}>
                              {status === "Hot" && <Flame size={12} className="text-[#F43F5E]" />}
                              {status === "Warm" && <Sun size={12} className="text-[#F97316]" />}
                              {status === "Cold" && <Snowflake size={12} className="text-[#3B82F6]" />}
                              {status === "Converted" && <UserCheck size={12} className="text-[#10B981]" />}
                              <span>{status}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Message</label>
                  <textarea rows={3} placeholder="e.g. Interested in cloud migration services..." className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200 resize-none" value={editConvertedData.projectDescription} onChange={(e) => setEditConvertedData({ ...editConvertedData, projectDescription: e.target.value })} />
                </div>
              </div>
              {/* Sticky submit */}
              <div className="shrink-0 p-6 pt-4 border-t border-slate-100 bg-white">
                <button type="submit" disabled={isSubmitting} className="w-full h-12 bg-[#18254D] text-white rounded-xl text-xs font-bold tracking-wider shadow-lg active:scale-[0.97] transition-all hover:bg-[#1e2e5e] hover:shadow-xl flex items-center justify-center gap-2 group/btn disabled:opacity-70 disabled:cursor-not-allowed btn-animated">
                  {isSubmitting ? (<><span>Saving Changes...</span><Loader2 size={16} className="animate-spin" /></>) : (<><Send size={14} strokeWidth={2.5} className="rotate-[-45deg]" /><span>Save Changes</span></>)}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── FOLLOW UP MODAL ── */}
      {showFollowUpModal && createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[99999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="absolute inset-0" onClick={resetFollowUpModal} />
          <div className="relative z-10 bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-pop flex flex-col max-h-[90dvh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-indigo-50 text-indigo-500 rounded-xl flex items-center justify-center border border-indigo-100 shadow-sm">
                  <BellRing size={16} strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#18254D] tracking-tight">Follow Up</h3>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mt-0.5">{followUpLeadName}</p>
                </div>
              </div>
              <button onClick={resetFollowUpModal} className="p-1.5 hover:bg-slate-200 rounded-xl text-slate-400 transition-all">
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const isValid = validateForm(followUpData, {
                  title: { required: true, minLength: 2, label: "Title" },
                  followup_date: { required: true, label: "Follow-up Date" },
                  timeHour: { required: true, label: "Follow-up Hour" },
                  timeMinute: { required: true, label: "Follow-up Minute" },
                  timePeriod: { required: true, label: "Follow-up Period" },
                  priority: { required: true, label: "Priority" },
                  followup_mode: { required: true, label: "Follow-up Mode" },
                  followup_status: { required: true, label: "Follow-up Status" },
                });
                if (!isValid || !followUpLeadId) return;
                let hour = parseInt(followUpData.timeHour || "12", 10);
                if ((followUpData.timePeriod || "PM").toUpperCase() === "PM" && hour < 12) hour += 12;
                if ((followUpData.timePeriod || "PM").toUpperCase() === "AM" && hour === 12) hour = 0;
                const combinedDateTime = `${followUpData.followup_date} ${hour.toString().padStart(2, "0")}:${(followUpData.timeMinute || "00").padStart(2, "0")}:00`;
                const formattedStatus = followUpData.followup_status.charAt(0).toUpperCase() + followUpData.followup_status.slice(1).toLowerCase();
                const payload = {
                  clientId: followUpLeadId,
                  title: followUpData.title,
                  description: followUpData.description,
                  followup_date: combinedDateTime,
                  priority: followUpData.priority,
                  followup_mode: followUpData.followup_mode,
                  followup_status: formattedStatus,
                  follow_brief: followUpData.follow_brief || "",
                  completed_by: followUpData.completed_by || (formattedStatus === "Completed" ? JSON.parse(localStorage.getItem("user") || "{}").full_name || "System" : ""),
                  completionDate: followUpData.completionDate || "",
                  completionHour: followUpData.completionHour || "",
                  completionMinute: followUpData.completionMinute || "",
                  completionPeriod: followUpData.completionPeriod || "",
                };
                if (onAddFollowUp) await onAddFollowUp(payload);
                // Build calendar event data from the payload before resetting
                let hour24 = parseInt(followUpData.timeHour || "12", 10);
                if ((followUpData.timePeriod || "PM").toUpperCase() === "PM" && hour24 < 12) hour24 += 12;
                if ((followUpData.timePeriod || "PM").toUpperCase() === "AM" && hour24 === 12) hour24 = 0;
                const startTime = new Date(`${followUpData.followup_date}T${hour24.toString().padStart(2, "0")}:${(followUpData.timeMinute || "00").padStart(2, "0")}:00`);
                const endTime = new Date(startTime.getTime() + 30 * 60000);
                setCalendarEventData({
                  title: `Follow-up: ${followUpData.title}`,
                  description: `📌 TITLE: ${followUpData.title}\n👤 LEAD: ${followUpLeadName}\n📞 MODE: ${followUpData.followup_mode || "Call"}\n\n📝 DESCRIPTION:\n${followUpData.description || "No description provided."}\n\nGenerated via Parivartan CRM`,
                  start: startTime,
                  end: endTime,
                  displayTitle: followUpData.title,
                  displayDate: followUpData.followup_date,
                  displayTime: `${followUpData.timeHour || "12"}:${(followUpData.timeMinute || "00").padStart(2, "0")} ${followUpData.timePeriod || "PM"}`,
                  displayMode: followUpData.followup_mode || "Call",
                  displayLead: followUpLeadName,
                });
                resetFollowUpModal();
                setShowCalendarPrompt(true);
              }}
              className="flex flex-col flex-1 min-h-0"
            >
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                {/* Lead Name (read-only) */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Lead Name</label>
                  <div className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-semibold text-slate-500 cursor-not-allowed">{followUpLeadName || "—"}</div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Title <span className="text-rose-500">*</span></label>
                  <input required type="text" placeholder="e.g. Discuss project scope" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200" value={followUpData.title} onChange={(e) => setFollowUpData({ ...followUpData, title: e.target.value })} />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Description</label>
                  <textarea rows={3} placeholder="Add details about your follow-up..." className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200 resize-none" value={followUpData.description} onChange={(e) => setFollowUpData({ ...followUpData, description: e.target.value })} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Follow-up Date <span className="text-rose-500">*</span></label>
                    <DatePicker value={followUpData.followup_date} onChange={(val) => setFollowUpData({ ...followUpData, followup_date: val })} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Follow-up Time <span className="text-rose-500">*</span></label>
                    <div className="flex gap-2 relative">
                      <div className="flex-1 relative">
                        <button
                          type="button"
                          onClick={() => setIsHourDropdownOpen(!isHourDropdownOpen)}
                          className="w-full flex items-center justify-between px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] hover:border-[#18254D]/30 transition-all"
                        >
                          <span>{followUpData.timeHour || "12"}</span>
                          <ChevronDown size={14} className={`text-slate-400 transition-transform ${isHourDropdownOpen ? "rotate-180" : ""}`} />
                        </button>
                        {isHourDropdownOpen && (
                          <>
                            <div className="fixed inset-0 z-[80] pointer-events-auto" onClick={() => setIsHourDropdownOpen(false)} />
                            <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-y-auto max-h-48 z-[90] animate-fade-in-up origin-bottom">
                              {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                                <button
                                  key={`lead-follow-hour-${h}`}
                                  type="button"
                                  onClick={() => { setFollowUpData({ ...followUpData, timeHour: String(h).padStart(2, "0") }); setIsHourDropdownOpen(false); }}
                                  className={`w-full text-left px-3 py-2 text-[12px] font-bold tracking-widest transition-colors ${followUpData.timeHour === String(h).padStart(2, "0") ? "bg-slate-100 text-indigo-600" : "text-[#18254D] hover:bg-slate-50"}`}
                                >
                                  {String(h).padStart(2, "0")}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                      <div className="flex-1 relative">
                        <button
                          type="button"
                          onClick={() => setIsMinuteDropdownOpen(!isMinuteDropdownOpen)}
                          className="w-full flex items-center justify-between px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] hover:border-[#18254D]/30 transition-all"
                        >
                          <span>{followUpData.timeMinute || "00"}</span>
                          <ChevronDown size={14} className={`text-slate-400 transition-transform ${isMinuteDropdownOpen ? "rotate-180" : ""}`} />
                        </button>
                        {isMinuteDropdownOpen && (
                          <>
                            <div className="fixed inset-0 z-[80] pointer-events-auto" onClick={() => setIsMinuteDropdownOpen(false)} />
                            <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-y-auto max-h-48 z-[90] animate-fade-in-up origin-bottom">
                              {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                                <button
                                  key={`lead-follow-min-${m}`}
                                  type="button"
                                  onClick={() => { setFollowUpData({ ...followUpData, timeMinute: String(m).padStart(2, "0") }); setIsMinuteDropdownOpen(false); }}
                                  className={`w-full text-left px-3 py-2 text-[12px] font-bold tracking-widest transition-colors ${(followUpData.timeMinute || "00") === String(m).padStart(2, "0") ? "bg-slate-100 text-indigo-600" : "text-[#18254D] hover:bg-slate-50"}`}
                                >
                                  {String(m).padStart(2, "0")}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                      <div className="w-16 shrink-0 relative">
                        <button
                          type="button"
                          onClick={() => setIsPeriodDropdownOpen(!isPeriodDropdownOpen)}
                          className="w-full flex items-center justify-between px-2 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] hover:border-[#18254D]/30 transition-all"
                        >
                          <span>{(followUpData.timePeriod || "PM").toUpperCase()}</span>
                          <ChevronDown size={14} className={`text-slate-400 transition-transform ${isPeriodDropdownOpen ? "rotate-180" : ""}`} />
                        </button>
                        {isPeriodDropdownOpen && (
                          <>
                            <div className="fixed inset-0 z-[80] pointer-events-auto" onClick={() => setIsPeriodDropdownOpen(false)} />
                            <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-[90] animate-fade-in-up origin-bottom">
                              {["AM", "PM"].map((p) => (
                                <button
                                  key={`lead-follow-period-${p}`}
                                  type="button"
                                  onClick={() => { setFollowUpData({ ...followUpData, timePeriod: p }); setIsPeriodDropdownOpen(false); }}
                                  className={`w-full text-center px-2 py-2.5 text-[12px] font-bold tracking-widest transition-colors ${(followUpData.timePeriod || "PM").toUpperCase() === p ? "bg-slate-100 text-indigo-600" : "text-[#18254D] hover:bg-slate-50"}`}
                                >
                                  {p}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 relative">
                    <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Priority <span className="text-rose-500">*</span></label>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setIsPriorityDropdownOpen(!isPriorityDropdownOpen)}
                        className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold shadow-sm hover:border-[#18254D]/30 transition-all text-[#18254D]"
                      >
                        <span>{followUpData.priority || "Medium"}</span>
                        <ChevronDown size={16} className={`text-slate-400 transition-transform ${isPriorityDropdownOpen ? "rotate-180" : ""}`} />
                      </button>
                      {isPriorityDropdownOpen && (
                        <>
                          <div className="fixed inset-0 z-[80]" onClick={() => setIsPriorityDropdownOpen(false)} />
                          <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-[90] animate-fade-in-up origin-bottom">
                            {["High", "Medium", "Low"].map((level) => (
                              <button
                                key={`fu-pri-${level}`}
                                type="button"
                                onClick={() => { setFollowUpData({ ...followUpData, priority: level }); setIsPriorityDropdownOpen(false); }}
                                className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wider transition-colors ${followUpData.priority === level ? "bg-slate-100 text-indigo-600" : "text-[#18254D] hover:bg-slate-50"}`}
                              >
                                {level}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5 relative">
                    <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Follow-up Mode <span className="text-rose-500">*</span></label>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setIsModeDropdownOpen(!isModeDropdownOpen)}
                        className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold shadow-sm hover:border-[#18254D]/30 transition-all text-[#18254D]"
                      >
                        <span>{followUpData.followup_mode || "Call"}</span>
                        <ChevronDown size={16} className={`text-slate-400 transition-transform ${isModeDropdownOpen ? "rotate-180" : ""}`} />
                      </button>
                      {isModeDropdownOpen && (
                        <>
                          <div className="fixed inset-0 z-[80]" onClick={() => setIsModeDropdownOpen(false)} />
                          <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-[90] animate-fade-in-up origin-bottom">
                            {["Call", "Email", "Meeting", "Whatsapp"].map((mode) => (
                              <button
                                key={`fu-mode-${mode}`}
                                type="button"
                                onClick={() => { setFollowUpData({ ...followUpData, followup_mode: mode }); setIsModeDropdownOpen(false); }}
                                className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wider transition-colors ${followUpData.followup_mode === mode ? "bg-slate-100 text-indigo-600" : "text-[#18254D] hover:bg-slate-50"}`}
                              >
                                {mode}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 relative">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Follow-up Status <span className="text-rose-500">*</span></label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
                      className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold shadow-sm hover:border-[#18254D]/30 transition-all text-[#18254D]"
                    >
                      <span>{followUpData.followup_status || "Pending"}</span>
                      <ChevronDown size={16} className={`text-slate-400 transition-transform ${isStatusDropdownOpen ? "rotate-180" : ""}`} />
                    </button>
                    {isStatusDropdownOpen && (
                      <>
                        <div className="fixed inset-0 z-[80]" onClick={() => setIsStatusDropdownOpen(false)} />
                        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-[90] animate-fade-in-up origin-bottom">
                          {["Pending", "Completed"].map((status) => (
                            <button
                              key={`fu-status-${status}`}
                              type="button"
                              onClick={() => {
                                const updates = { followup_status: status };
                                if (status === "Completed") {
                                  const user = JSON.parse(localStorage.getItem("user") || "{}");
                                  if (!followUpData.completed_by) updates.completed_by = user.full_name || "";
                                  if (!followUpData.completionDate) updates.completionDate = new Date().toISOString().split("T")[0];
                                  if (!followUpData.completionHour) {
                                    const now = new Date();
                                    updates.completionHour = (now.getHours() % 12 || 12).toString();
                                    updates.completionMinute = now.getMinutes().toString().padStart(2, "0");
                                    updates.completionPeriod = now.getHours() >= 12 ? "PM" : "AM";
                                  }
                                }
                                setFollowUpData({ ...followUpData, ...updates });
                                setIsStatusDropdownOpen(false);
                              }}
                              className={`w-full text-left px-4 py-2.5 text-xs font-semibold tracking-wider transition-colors ${followUpData.followup_status === status ? "bg-slate-100 text-indigo-600" : "text-[#18254D] hover:bg-slate-50"}`}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {followUpData.followup_status === "Completed" && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Follow Conclusion Brief</label>
                      <textarea rows={3} placeholder="Update the conclusion brief..." className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200 resize-none" value={followUpData.follow_brief || ""} onChange={(e) => setFollowUpData({ ...followUpData, follow_brief: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Completed By</label>
                      <input type="text" placeholder="e.g. John Doe" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#18254D]/30 focus:ring-4 focus:ring-[#18254D]/5 outline-none transition-all duration-200" value={followUpData.completed_by || ""} onChange={(e) => setFollowUpData({ ...followUpData, completed_by: e.target.value })} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Completion Date</label>
                        <DatePicker value={followUpData.completionDate} onChange={(val) => setFollowUpData({ ...followUpData, completionDate: val })} />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase ml-1">Completion Time</label>
                        <div className="flex gap-2 relative">
                          <div className="flex-1 relative">
                            <button
                              type="button"
                              onClick={() => setIsCompHourOpen(!isCompHourOpen)}
                              className="w-full flex items-center justify-between px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] hover:border-[#18254D]/30 transition-all"
                            >
                              <span>{followUpData.completionHour || "12"}</span>
                              <ChevronDown size={14} className={`text-slate-400 transition-transform ${isCompHourOpen ? "rotate-180" : ""}`} />
                            </button>
                            {isCompHourOpen && (
                              <>
                                <div className="fixed inset-0 z-[80] pointer-events-auto" onClick={() => setIsCompHourOpen(false)} />
                                <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-y-auto max-h-48 z-[90] animate-fade-in-up origin-bottom">
                                  {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                                    <button
                                      key={`comp-hour-${h}`}
                                      type="button"
                                      onClick={() => { setFollowUpData({ ...followUpData, completionHour: String(h).padStart(2, "0") }); setIsCompHourOpen(false); }}
                                      className={`w-full text-left px-3 py-2 text-[12px] font-bold tracking-widest transition-colors ${followUpData.completionHour === String(h).padStart(2, "0") ? "bg-slate-100 text-indigo-600" : "text-[#18254D] hover:bg-slate-50"}`}
                                    >
                                      {String(h).padStart(2, "0")}
                                    </button>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                          <div className="flex-1 relative">
                            <button
                              type="button"
                              onClick={() => setIsCompMinOpen(!isCompMinOpen)}
                              className="w-full flex items-center justify-between px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] hover:border-[#18254D]/30 transition-all"
                            >
                              <span>{followUpData.completionMinute || "00"}</span>
                              <ChevronDown size={14} className={`text-slate-400 transition-transform ${isCompMinOpen ? "rotate-180" : ""}`} />
                            </button>
                            {isCompMinOpen && (
                              <>
                                <div className="fixed inset-0 z-[80] pointer-events-auto" onClick={() => setIsCompMinOpen(false)} />
                                <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-y-auto max-h-48 z-[90] animate-fade-in-up origin-bottom">
                                  {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                                    <button
                                      key={`comp-min-${m}`}
                                      type="button"
                                      onClick={() => { setFollowUpData({ ...followUpData, completionMinute: String(m).padStart(2, "0") }); setIsCompMinOpen(false); }}
                                      className={`w-full text-left px-3 py-2 text-[12px] font-bold tracking-widest transition-colors ${(followUpData.completionMinute || "00") === String(m).padStart(2, "0") ? "bg-slate-100 text-indigo-600" : "text-[#18254D] hover:bg-slate-50"}`}
                                    >
                                      {String(m).padStart(2, "0")}
                                    </button>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                          <div className="w-16 shrink-0 relative">
                            <button
                              type="button"
                              onClick={() => setIsCompPeriodOpen(!isCompPeriodOpen)}
                              className="w-full flex items-center justify-between px-2 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] hover:border-[#18254D]/30 transition-all"
                            >
                              <span>{(followUpData.completionPeriod || "PM").toUpperCase()}</span>
                              <ChevronDown size={14} className={`text-slate-400 transition-transform ${isCompPeriodOpen ? "rotate-180" : ""}`} />
                            </button>
                            {isCompPeriodOpen && (
                              <>
                                <div className="fixed inset-0 z-[80] pointer-events-auto" onClick={() => setIsCompPeriodOpen(false)} />
                                <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-[90] animate-fade-in-up origin-bottom">
                                  {["AM", "PM"].map((p) => (
                                    <button
                                      key={`comp-period-${p}`}
                                      type="button"
                                      onClick={() => { setFollowUpData({ ...followUpData, completionPeriod: p }); setIsCompPeriodOpen(false); }}
                                      className={`w-full text-center px-2 py-2.5 text-[12px] font-bold tracking-widest transition-colors ${(followUpData.completionPeriod || "PM").toUpperCase() === p ? "bg-slate-100 text-indigo-600" : "text-[#18254D] hover:bg-slate-50"}`}
                                    >
                                      {p}
                                    </button>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
              {/* Sticky submit */}
              <div className="shrink-0 p-6 pt-4 border-t border-slate-100 bg-white">
                <button type="submit" className="w-full h-12 bg-[#18254D] text-white rounded-xl text-xs font-bold tracking-wider shadow-lg active:scale-[0.97] transition-all hover:bg-[#1e2e5e] hover:shadow-xl flex items-center justify-center gap-2 btn-animated">
                  <BellRing size={14} strokeWidth={2.5} />
                  Create Follow-up
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── ADD TO CALENDAR PROMPT ── */}
      {showCalendarPrompt && calendarEventData && createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[99999] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="absolute inset-0" onClick={() => { setShowCalendarPrompt(false); setCalendarEventData(null); }} />
          <div className="relative z-10 bg-white w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-3xl shadow-2xl border border-slate-100 animate-pop">
            {/* Header */}
            <div className="p-6 pb-4 flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-100 flex items-center justify-center mb-4 shadow-sm">
                <Calendar size={26} className="text-indigo-500" strokeWidth={2} />
              </div>
              <h3 className="text-lg font-bold text-[#18254D] tracking-tight">Add to Calendar?</h3>
              <p className="text-slate-400 text-[13px] font-medium mt-1 leading-relaxed">
                Your follow-up was created successfully. Would you like to add it to Google Calendar?
              </p>
            </div>

            {/* Event Summary Card */}
            <div className="mx-5 mb-5 bg-gradient-to-br from-indigo-50/60 to-blue-50/40 border border-indigo-100/80 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-500 flex items-center justify-center shrink-0 mt-0.5">
                  <BellRing size={13} strokeWidth={2.5} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black text-slate-400 tracking-widest uppercase">Title</p>
                  <p className="text-sm font-bold text-[#18254D] truncate mt-0.5">{calendarEventData.displayTitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-500 flex items-center justify-center shrink-0">
                  <User size={13} strokeWidth={2.5} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black text-slate-400 tracking-widest uppercase">Lead</p>
                  <p className="text-sm font-bold text-[#18254D] truncate mt-0.5">{calendarEventData.displayLead}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-500 flex items-center justify-center shrink-0">
                  <Clock size={13} strokeWidth={2.5} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black text-slate-400 tracking-widest uppercase">Date & Time</p>
                  <p className="text-sm font-bold text-[#18254D] mt-0.5">
                    {calendarEventData.displayDate} &bull; {calendarEventData.displayTime}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-500 flex items-center justify-center shrink-0">
                  <Send size={13} strokeWidth={2.5} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black text-slate-400 tracking-widest uppercase">Mode</p>
                  <p className="text-sm font-bold text-[#18254D] mt-0.5">{calendarEventData.displayMode}</p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="px-5 pb-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  toast.promise(addToGoogleCalendar(calendarEventData), {
                    loading: 'Opening Google Calendar...',
                    success: 'Calendar event opened!',
                    error: 'Could not open Google Calendar.'
                  });
                  setShowCalendarPrompt(false);
                  setCalendarEventData(null);
                }}
                className="w-full h-12 flex items-center justify-center gap-2.5 bg-gradient-to-r from-[#18254D] to-indigo-700 text-white rounded-2xl text-[13px] font-bold tracking-wider shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:scale-[0.97] transition-all"
              >
                <Calendar size={16} strokeWidth={2.5} />
                Add to Google Calendar
              </button>
              <button
                type="button"
                onClick={() => { setShowCalendarPrompt(false); setCalendarEventData(null); }}
                className="w-full h-11 flex items-center justify-center gap-2 bg-slate-50 text-slate-500 rounded-2xl text-[13px] font-bold tracking-wide hover:bg-slate-100 active:scale-[0.97] transition-all border border-slate-200"
              >
                <X size={15} strokeWidth={2.5} />
                Skip for Now
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── DELETE CONFIRMATION MODAL ── */}
      {showDeleteModal && leadToDelete && createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[99999] flex items-center justify-center p-4">
          <div className="absolute inset-0" onClick={() => { setShowDeleteModal(false); setLeadToDelete(null); }} />
          <div className="relative z-10 bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-pop flex flex-col max-h-[90dvh]">
            <div className="p-6 sm:p-7 border-b border-slate-50 flex justify-between items-start bg-white shrink-0">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#FFF1F2] text-[#F43F5E] rounded-2xl flex items-center justify-center border border-[#FFE4E6] shadow-[0_2px_10px_-4px_rgba(244,63,94,0.3)] shrink-0">
                  <AlertTriangle size={20} strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#18254D] tracking-tight">Confirm Deletion</h3>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mt-1">This action cannot be undone</p>
                </div>
              </div>
              <button onClick={() => { setShowDeleteModal(false); setLeadToDelete(null); }} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition-all mt-0.5">
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>
            <div className="p-6 sm:p-7 pt-5 space-y-7">
              <p className="text-slate-600 text-[15px] font-medium leading-relaxed">
                Are you sure you want to <span className="text-[#F43F5E] font-bold underline underline-offset-4 decoration-2 decoration-rose-200">permanently delete</span> the lead <span className="text-[#18254D] font-bold">"{leadToDelete.name}"</span>? All associated data will be removed.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <button type="button" onClick={() => { setShowDeleteModal(false); setLeadToDelete(null); }} className="flex-1 h-12 bg-slate-50 text-slate-600 rounded-[14px] text-[13px] font-bold tracking-wide hover:bg-slate-100 transition-all active:scale-[0.98] btn-animated">
                  Cancel
                </button>
                <button type="button" onClick={() => { if (onDeleteLead && leadToDelete) onDeleteLead(leadToDelete.lead_id); setShowDeleteModal(false); setLeadToDelete(null); }} className="flex-1 h-12 bg-[#F43F5E] text-white rounded-[14px] text-[13px] font-bold tracking-wide shadow-[0_4px_14px_0_rgba(244,63,94,0.39)] hover:bg-[#E11D48] hover:shadow-[0_6px_20px_rgba(244,63,94,0.23)] hover:-translate-y-0.5 transition-all active:scale-[0.98] flex items-center justify-center gap-2 btn-animated">
                  <Trash2 size={16} strokeWidth={2.5} /> Delete Lead
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default LeadList;