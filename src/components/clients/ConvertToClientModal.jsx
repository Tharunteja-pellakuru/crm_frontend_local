import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { toast } from "react-hot-toast";
import {
  UserCheck,
  X,
  Upload,
  Loader2,
  FileText,
  Building2,
  ChevronDown,
  Check,
  Search,
  CheckCircle2,
  Flame,
  Sun,
  Snowflake,
  Clock,
  PauseCircle,
  PlayCircle,
  Layers,
  ShieldCheck,
  Code2,
} from "lucide-react";
import DatePicker from "../ui/DatePicker";
import { countries } from "../../utils/countries";
import { ACQUISITIONS_API } from "../../constants/config";

const CURRENCIES_API =
  "https://anandpohankar.com/invoicing/psmpl/apis/currencies.php?api_key=343d6b76fe297d2f5cabbccc0436148e57d3c234eb7514b1";
const GST_PERCENTAGES_API =
  "https://anandpohankar.com/invoicing/psmpl/apis/gst-percentages.php?api_key=343d6b76fe297d2f5cabbccc0436148e57d3c234eb7514b1";
const STATES_API =
  "https://anandpohankar.com/invoicing/psmpl/apis/states.php?api_key=343d6b76fe297d2f5cabbccc0436148e57d3c234eb7514b1";

const CURRENCY_SYMBOLS = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
  AUD: "A$",
  CAD: "C$",
  SGD: "S$",
  AED: "AED",
  KWD: "KD",
};

const getCurrencySymbol = (code = "INR") => {
  const upper = String(code || "INR").toUpperCase();
  if (CURRENCY_SYMBOLS[upper]) return CURRENCY_SYMBOLS[upper];
  try {
    const parts = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: upper,
      currencyDisplay: "narrowSymbol",
    }).formatToParts(0);
    return parts.find((p) => p.type === "currency")?.value || upper;
  } catch {
    return upper;
  }
};

const GST_STATE_CODE_TO_NAME = {
  "01": "Jammu and Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra and Nagar Haveli and Daman and Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman and Nicobar Island",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
};

const CLIENT_OPTIONS = [
  { label: "India", value: "GST" },
  { label: "Export", value: "Non GST" },
  // { label: "SEz/Others", value: "SEz/Others" },
];

const PROJECT_TYPES = [
  { label: "Tech", value: "Tech", icon: <Code2 size={13} className="text-indigo-500" /> },
  { label: "AMC", value: "AMC", icon: <ShieldCheck size={13} className="text-emerald-500" /> },
  { label: "Retainer", value: "Retainer", icon: <Clock size={13} className="text-blue-500" /> },
];

const PROJECT_STATUSES = [
  { label: "In Progress", value: "In Progress", icon: <PlayCircle size={13} className="text-blue-500" /> },
  { label: "Hold", value: "Hold", icon: <PauseCircle size={13} className="text-amber-500" /> },
  { label: "Completed", value: "Completed", icon: <CheckCircle2 size={13} className="text-emerald-500" /> },
];

const PROJECT_PRIORITIES = [
  { label: "High", value: "High", icon: <Flame size={13} className="text-rose-500" /> },
  { label: "Medium", value: "Medium", icon: <Sun size={13} className="text-amber-500" /> },
  { label: "Low", value: "Low", icon: <Snowflake size={13} className="text-blue-500" /> },
];

/**
 * CustomDropdown
 * Matches existing CRM UI pattern:
 * - Trigger with subtle hover & focus ring
 * - Navy blue (#18254D) uppercase header
 * - Rounded list with checkmark for active item
 * - Portal-rendered to avoid clipping in modals
 */
const CustomDropdown = ({
  label,
  required = false,
  value,
  onChange,
  options = [],
  placeholder = "Select...",
  headerTitle = "Select Option",
  searchable = false,
  disabled = false,
  className = "",
  menuMinWidth = 0,
  displayValue = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const [portalStyle, setPortalStyle] = useState({});

  // Compute active option
  const activeOption = options.find(
    (opt) => String(opt.value ?? opt) === String(value)
  );
  const displayLabel = activeOption
    ? activeOption.label ?? activeOption.value ?? activeOption
    : "";

  // Position portal dropdown
  useEffect(() => {
    if (isOpen && triggerRef.current) {
      const updatePosition = () => {
        if (!triggerRef.current) return;
        const rect = triggerRef.current.getBoundingClientRect();
        const windowHeight = window.innerHeight;
        const dropdownHeight = 240;
        const spaceBelow = windowHeight - rect.bottom;
        const shouldOpenUp = spaceBelow < dropdownHeight && rect.top > spaceBelow;

        const menuWidth = Math.max(rect.width, menuMinWidth || 0);
        const left = Math.max(16, Math.min(rect.left, window.innerWidth - menuWidth - 16));

        setPortalStyle({
          position: "fixed",
          top: shouldOpenUp ? "auto" : `${rect.bottom + 6}px`,
          bottom: shouldOpenUp ? `${windowHeight - rect.top + 6}px` : "auto",
          left: `${left}px`,
          width: `${menuWidth}px`,
          zIndex: 100005,
          transformOrigin: shouldOpenUp ? "bottom" : "top",
        });
      };

      updatePosition();

      const handleScrollResize = (e) => {
        if (
          e &&
          e.type === "scroll" &&
          menuRef.current &&
          menuRef.current.contains(e.target)
        ) {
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
    }
  }, [isOpen]);

  // Click outside listener
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target) &&
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const filteredOptions = options.filter((opt) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const l = String(opt.label ?? opt.value ?? opt).toLowerCase();
    return l.includes(term);
  });

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1 flex items-center justify-between">
          <span>
            {label} {required && <span className="text-rose-500">*</span>}
          </span>
        </label>
      )}

      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          className={`w-full h-11 flex items-center justify-between px-3.5 py-2 bg-slate-50 border ${
            isOpen
              ? "border-[#18254D]/40 ring-4 ring-[#18254D]/5 bg-white"
              : "border-slate-200 hover:border-slate-300"
          } rounded-xl text-sm font-semibold transition-all text-[#18254D] ${
            disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
          }`}
        >
          <div className="flex items-center gap-2 truncate">
            {activeOption?.icon && (
              <span className="shrink-0">{activeOption.icon}</span>
            )}
            <span
              className={
                displayValue || displayLabel
                  ? "text-[#18254D] truncate font-semibold"
                  : "text-slate-400 font-medium truncate"
              }
            >
              {displayValue || displayLabel || placeholder}
            </span>
          </div>
          <ChevronDown
            size={15}
            className={`text-slate-400 shrink-0 transition-transform duration-200 ${
              isOpen ? "rotate-180 text-[#18254D]" : ""
            }`}
          />
        </button>

        {isOpen &&
          createPortal(
            <div
              ref={menuRef}
              style={portalStyle}
              className="fixed bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-[100005] animate-pop flex flex-col"
            >
              {/* Header matching existing CRM UI */}
              <div className="bg-[#18254D] px-4 py-2.5 border-b border-white/10 flex items-center justify-between shrink-0">
                <p className="text-[10px] font-bold text-white/60 tracking-wider uppercase">
                  {headerTitle}
                </p>
                {searchable && (
                  <span className="text-[9px] text-white/40 font-medium">
                    {filteredOptions.length} items
                  </span>
                )}
              </div>

              {/* Search input if enabled */}
              {searchable && (
                <div className="p-2 border-b border-slate-100 bg-slate-50 shrink-0">
                  <div className="relative">
                    <Search
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      autoFocus
                      type="text"
                      placeholder="Type to filter..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-7 pr-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-[#18254D] placeholder:text-slate-400 focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>
              )}

              {/* Options List */}
              <div className="max-h-[220px] overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
                {filteredOptions.length > 0 ? (
                  filteredOptions.map((opt) => {
                    const optVal = opt.value ?? opt;
                    const optLabel = opt.label ?? opt.value ?? opt;
                    const isSelected = String(optVal) === String(value);

                    return (
                      <button
                        key={String(optVal)}
                        type="button"
                        onClick={() => {
                          onChange(optVal);
                          setIsOpen(false);
                          setSearchTerm("");
                        }}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold tracking-wide transition-all rounded-xl flex items-center justify-between ${
                          isSelected
                            ? "bg-indigo-50 text-indigo-700 font-bold"
                            : "text-[#18254D] hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          {opt.icon && (
                            <span className="shrink-0">{opt.icon}</span>
                          )}
                          <span className="truncate">{optLabel}</span>
                        </div>
                        {isSelected && (
                          <Check
                            size={14}
                            className="text-indigo-600 shrink-0"
                          />
                        )}
                      </button>
                    );
                  })
                ) : (
                  <div className="py-3 text-center text-xs text-slate-400 font-medium">
                    No options found
                  </div>
                )}
              </div>
            </div>,
            document.body
          )}
      </div>
    </div>
  );
};

const ConvertToClientModal = ({
  isOpen,
  onClose,
  leadId,
  initialData = {},
  onSubmit,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [clientName, setClientName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [clientNumber, setClientNumber] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [clientOption, setClientOption] = useState("GST");
  const [acquisition, setAcquisition] = useState("");
  const [state, setState] = useState("");
  const [gstNo, setGstNo] = useState("");
  const [gstPercentage, setGstPercentage] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [sezDocument, setSezDocument] = useState(null);
  const [budget, setBudget] = useState("");

  const [projectName, setProjectName] = useState("");
  const [projectType, setProjectType] = useState("Tech");
  const [projectDescription, setProjectDescription] = useState("");
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [endDate, setEndDate] = useState("");
  const [projectStatus, setProjectStatus] = useState("In Progress");
  const [projectPriority, setProjectPriority] = useState("High");
  const [scopeDocument, setScopeDocument] = useState(null);

  // API Options State
  const [acquisitionsList, setAcquisitionsList] = useState([]);
  const [currenciesList, setCurrenciesList] = useState([]);
  const [gstPercentagesList, setGstPercentagesList] = useState([]);
  const [statesList, setStatesList] = useState([]);
  const [isLoadingAPIs, setIsLoadingAPIs] = useState(false);

  // Initialize data when opening or when initialData changes
  useEffect(() => {
    if (isOpen) {
      setClientName(
        initialData.clientName ||
          initialData.name ||
          initialData.contact_person ||
          ""
      );
      const rawCode = (initialData.country_code || initialData.countryCode || "").toString().trim();
      const normalizedCode = rawCode ? (rawCode.startsWith("+") ? rawCode : `+${rawCode}`) : "+91";
      setCountryCode(normalizedCode);
      const rawNumber = (
        initialData.clientNumber ||
        initialData.phone ||
        initialData.mobile ||
        ""
      ).toString().trim();
      const strippedNumber = rawNumber.startsWith(normalizedCode)
        ? rawNumber.slice(normalizedCode.length).trim()
        : rawNumber;
      setClientNumber(strippedNumber);
      setEmail(initialData.email || "");
      setAddress(initialData.address || "");
      setClientOption(initialData.clientOption || "GST");
      setAcquisition(initialData.acquisition || "");
      setState(initialData.state || "");
      setGstNo(initialData.gstNo || "");
      setGstPercentage(initialData.gstPercentage || "");
      setCurrency(initialData.currency || "INR");
      setSezDocument(null);
      setBudget(
        initialData.budget ||
          initialData.projectBudget ||
          initialData.estimated_budget ||
          ""
      );

      setProjectName(
        initialData.projectName ||
          initialData.project_name ||
          (initialData.name ? `${initialData.name} - Project` : "")
      );
      setProjectType(initialData.projectType || "Tech");
      setProjectDescription(
        initialData.projectDescription || initialData.description || ""
      );
      setStartDate(
        initialData.startDate ||
          initialData.onboardingDate ||
          new Date().toISOString().split("T")[0]
      );
      setEndDate(initialData.endDate || initialData.deadline || "");
      setProjectStatus(initialData.projectStatus || "In Progress");
      setProjectPriority(initialData.projectPriority || "High");
      setScopeDocument(null);
    }
  }, [isOpen, initialData]);

  // Fetch API dropdown options
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsLoadingAPIs(true);

    const fetchData = async () => {
      try {
        const [acqRes, currRes, gstRes, stateRes] = await Promise.allSettled([
          fetch(ACQUISITIONS_API).then((r) => r.json()),
          fetch(CURRENCIES_API).then((r) => r.json()),
          fetch(GST_PERCENTAGES_API).then((r) => r.json()),
          fetch(STATES_API).then((r) => r.json()),
        ]);

        if (!isMounted) return;

        // Acquisitions
        if (acqRes.status === "fulfilled" && acqRes.value?.data) {
          setAcquisitionsList(acqRes.value.data);
        } else {
          setAcquisitionsList([
            { id: 1, name: "Direct" },
            { id: 2, name: "Referral" },
            { id: 3, name: "Website" },
            { id: 4, name: "Social Media" },
          ]);
        }

        // Currencies
        if (currRes.status === "fulfilled" && currRes.value?.data) {
          setCurrenciesList(currRes.value.data);
        } else {
          setCurrenciesList([
            { id: 1, code: "INR" },
            { id: 2, code: "USD" },
            { id: 3, code: "EUR" },
            { id: 4, code: "GBP" },
          ]);
        }

        // GST Percentages
        if (gstRes.status === "fulfilled" && gstRes.value?.data) {
          setGstPercentagesList(gstRes.value.data);
          if (!gstPercentage && gstRes.value.data.length > 0) {
            const default18 = gstRes.value.data.find(
              (g) => parseFloat(g.percentage) === 18
            );
            if (default18) setGstPercentage(default18.percentage);
          }
        } else {
          setGstPercentagesList([
            { id: 1, percentage: "18.00" },
            { id: 2, percentage: "12.00" },
            { id: 3, percentage: "5.00" },
            { id: 4, percentage: "0.00" },
          ]);
        }

        // States
        if (stateRes.status === "fulfilled" && stateRes.value?.data) {
          setStatesList(stateRes.value.data);
        } else {
          setStatesList([]);
        }
      } catch (err) {
        console.error("Error fetching conversion modal dropdowns:", err);
      } finally {
        if (isMounted) setIsLoadingAPIs(false);
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validations
    if (!clientName.trim()) {
      toast.error("Please enter Client Name.");
      return;
    }
    if (!clientNumber.trim()) {
      toast.error("Please enter Client Number.");
      return;
    }
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      toast.error("Please enter a valid Email address.");
      return;
    }
    if (!address.trim()) {
      toast.error("Please enter Address.");
      return;
    }

    if (clientOption === "GST") {
      const normalizedGst = gstNo.trim().toUpperCase();
      if (!normalizedGst) {
        toast.error("Please enter GST No for GST Client.");
        return;
      }
      if (!state) {
        toast.error("Please select a State for GST Client.");
        return;
      }
      const gstPrefix = normalizedGst.slice(0, 2);
      const expectedState = GST_STATE_CODE_TO_NAME[gstPrefix];
      if (expectedState && expectedState.toLowerCase() !== state.toLowerCase()) {
        toast.error(
          `GST number starts with ${gstPrefix} (${expectedState}), which does not match selected state "${state}".`
        );
        return;
      }
      if (!gstPercentage) {
        toast.error("Please select GST Percentage.");
        return;
      }
    }

    if (clientOption === "SEz/Others" && !sezDocument) {
      toast.error("Please upload SEZ Document for SEz/Others option.");
      return;
    }

    if (!projectName.trim()) {
      toast.error("Please enter Project Name.");
      return;
    }

    setIsSubmitting(true);
    try {
      const trimmedNumber = clientNumber.trim();
      const formattedNumber = trimmedNumber.startsWith("+")
        ? trimmedNumber
        : `${countryCode} ${trimmedNumber}`;

      const stateObj = statesList.find((s) => s.name === state);
      const currencyObj = currenciesList.find((c) => c.code === (currency || "INR"));
      const acquisitionObj = acquisitionsList.find((a) => a.name === acquisition);

      const payload = {
        name: clientName.trim(),
        clientName: clientName.trim(),
        contact_person: clientName.trim(),
        organisationName:
          initialData.organisationName ||
          initialData.organisation_name ||
          initialData.company ||
          "",
        countryCode,
        country_code: countryCode,
        phone: formattedNumber,
        clientNumber: formattedNumber,
        email: email.trim(),
        address: address.trim(),
        clientOption,
        acquisition,
        acquisitionId: acquisitionObj ? Number(acquisitionObj.id) : null,
        state: clientOption === "GST" ? state : "",
        stateId: clientOption === "GST" && stateObj ? Number(stateObj.id) : null,
        gstNo: clientOption === "GST" ? gstNo.trim().toUpperCase() : "",
        gstPercentage: clientOption === "GST" ? gstPercentage : "",
        currency: currency || "INR",
        currencyId: currencyObj ? Number(currencyObj.id) : null,
        sezDocument: clientOption === "SEz/Others" ? sezDocument : null,
        budget,
        projectBudget: budget,

        projectName: projectName.trim(),
        projectType,
        projectDescription: projectDescription.trim(),
        startDate,
        onboardingDate: startDate,
        endDate,
        deadline: endDate,
        projectStatus,
        projectPriority,
        scopeDocument,
      };

      await onSubmit(leadId, payload);
      onClose();
    } catch (err) {
      console.error("Submission failed:", err);
      toast.error(err.message || "Failed to convert lead.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[99999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-pop flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center border border-emerald-100 shadow-sm">
              <UserCheck size={20} strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#18254D] tracking-tight">
                Lead to Client Conversion
              </h3>
              <p className="text-slate-400 text-xs font-semibold">
                Onboard lead to active client & setup initial project
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-slate-200/80 rounded-xl text-slate-400 hover:text-slate-600 transition-all"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <div className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1 no-scrollbar">
            {/* ── SECTION 1: CLIENT DETAILS ── */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 pb-1 border-b border-slate-100">
                <Building2 size={16} className="text-indigo-600" />
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#18254D]">
                  Client Details
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Client Name */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                    Client Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe / ACME Corp"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/5 outline-none transition-all duration-200"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                  />
                </div>

                {/* Client Number */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                    Client Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="w-24 shrink-0">
                      <CustomDropdown
                        options={countries.map((c) => ({
                          label: `${c.code} (${c.name})`,
                          value: c.code,
                        }))}
                        value={countryCode}
                        displayValue={countryCode}
                        onChange={(val) => setCountryCode(val || "+91")}
                        placeholder="+91"
                        headerTitle="Country Code"
                        menuMinWidth={260}
                        searchable
                      />
                    </div>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 9876543210"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/5 outline-none transition-all duration-200"
                      value={clientNumber}
                      onChange={(e) => setClientNumber(e.target.value)}
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                    Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. client@company.com"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/5 outline-none transition-all duration-200"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Choose Client Option ---> MATCHING PILL BUTTONS UI */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                  Choose Client Option <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  {CLIENT_OPTIONS.map((opt) => {
                    const isSelected = clientOption === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setClientOption(opt.value)}
                        className={`px-6 py-2.5 rounded-2xl text-sm font-bold transition-all duration-200 border ${
                          isSelected
                            ? "bg-[#18254D] text-white border-[#18254D] shadow-sm"
                            : "bg-white text-[#18254D] border-slate-200 hover:border-slate-300 font-semibold"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Address */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                  Address <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Enter full address..."
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/5 outline-none transition-all duration-200 resize-y"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Acquisition ---> CUSTOM DROPDOWN (FROM API) */}
                <CustomDropdown
                  label="Acquisition"
                  headerTitle="Select Acquisition"
                  searchable={true}
                  value={acquisition}
                  onChange={(val) => setAcquisition(val)}
                  options={acquisitionsList.map((a) => ({
                    label: a.name,
                    value: a.name,
                  }))}
                  placeholder="Select Acquisition"
                />

                {/* Conditional GST fields if clientOption === "GST" */}
                {clientOption === "GST" && (
                  <>
                    {/* Choose State ---> CUSTOM DROPDOWN (FROM API) */}
                    <CustomDropdown
                      label="Choose State"
                      required
                      headerTitle="Select State"
                      searchable={true}
                      value={state}
                      onChange={(val) => setState(val)}
                      options={statesList.map((s) => ({
                        label: s.name,
                        value: s.name,
                      }))}
                      placeholder="Select State"
                    />

                    {/* Enter GST No */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                        Enter GST No <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 36AAACH7409R1ZZ"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/5 outline-none transition-all uppercase"
                        value={gstNo}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          setGstNo(val);
                          if (!state && val.length >= 2) {
                            const matchedName = GST_STATE_CODE_TO_NAME[val.slice(0, 2)];
                            if (matchedName) {
                              const matchedObj = statesList.find(
                                (s) => s.name.toLowerCase() === matchedName.toLowerCase()
                              );
                              if (matchedObj) setState(matchedObj.name);
                            }
                          }
                        }}
                      />
                    </div>

                    {/* Enter GST Percentage ---> CUSTOM DROPDOWN (FROM API) */}
                    <CustomDropdown
                      label="Enter GST Percentage"
                      required
                      headerTitle="Select GST Percentage"
                      value={gstPercentage}
                      onChange={(val) => setGstPercentage(val)}
                      options={gstPercentagesList.map((gst) => ({
                        label: `${parseFloat(gst.percentage)}%`,
                        value: gst.percentage,
                      }))}
                      placeholder="Select GST %"
                    />
                  </>
                )}

                {/* Currency ---> CUSTOM DROPDOWN (FROM API) */}
                <CustomDropdown
                  label="Currency"
                  headerTitle="Select Currency"
                  searchable={true}
                  value={currency}
                  onChange={(val) => setCurrency(val)}
                  options={currenciesList.map((c) => ({
                    label: c.inr_rate && c.code !== "INR" ? `${c.code} (1 ${c.code} = ₹${c.inr_rate})` : c.code,
                    value: c.code,
                  }))}
                  placeholder="Select Currency"
                />

                {/* Budget */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                    Budget
                  </label>
                  <div className="relative">
                    {(() => {
                      const symbol = getCurrencySymbol(currency);
                      const paddingClass = symbol.length >= 3 ? "pl-14" : symbol.length === 2 ? "pl-11" : "pl-9";
                      return (
                        <>
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm pointer-events-none">
                            {symbol}
                          </span>
                          <input
                            type="number"
                            placeholder="e.g. 50000"
                            className={`w-full ${paddingClass} pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 outline-none transition-all`}
                            value={budget}
                            onChange={(e) => setBudget(e.target.value)}
                          />
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* SEZ ---> File Upload (Shown if SEz/Others) */}
              {clientOption === "SEz/Others" && (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                    SEZ Document <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative border-2 border-dashed border-slate-200 rounded-2xl p-4 hover:border-indigo-500 transition-colors bg-slate-50/50 text-center">
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                      onChange={(e) => setSezDocument(e.target.files[0] || null)}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <Upload size={20} className="text-indigo-600" />
                      <p className="text-xs font-semibold text-[#18254D]">
                        {sezDocument ? sezDocument.name : "Upload SEZ Document (PDF or Docs)"}
                      </p>
                      <p className="text-[10px] text-slate-400">Click or drag file here</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ── SECTION 2: PROJECT DETAILS ── */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-2.5 pb-1 border-b border-slate-100">
                <FileText size={16} className="text-indigo-600" />
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#18254D]">
                  Project Details
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Project Name */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                    Project Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Website Redesign"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/5 outline-none transition-all duration-200"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                  />
                </div>
              </div>

              {/* Project Type ---> MATCHING PILL BUTTONS UI */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                  Project Type
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  {PROJECT_TYPES.map((type) => {
                    const isSelected = projectType === type.value;
                    return (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => setProjectType(type.value)}
                        className={`px-6 py-2.5 rounded-2xl text-sm font-bold transition-all duration-200 border ${
                          isSelected
                            ? "bg-[#18254D] text-white border-[#18254D] shadow-sm"
                            : "bg-white text-[#18254D] border-slate-200 hover:border-slate-300 font-semibold"
                        }`}
                      >
                        {type.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Project Description */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                  Project Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Summary of project requirements..."
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/5 outline-none transition-all resize-y"
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Project Start Date */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                    Project Start Date
                  </label>
                  <DatePicker
                    value={startDate}
                    onChange={(date) => setStartDate(date)}
                    placeholder="Select Start Date"
                  />
                </div>

                {/* Project End Date */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                    Project End Date
                  </label>
                  <DatePicker
                    value={endDate}
                    onChange={(date) => setEndDate(date)}
                    placeholder="Select End Date"
                  />
                </div>

                {/* Project Status ---> CUSTOM DROPDOWN */}
                <CustomDropdown
                  label="Project Status"
                  headerTitle="Select Project Status"
                  value={projectStatus}
                  onChange={(val) => setProjectStatus(val)}
                  options={PROJECT_STATUSES}
                  placeholder="Select Project Status"
                />

                {/* Project Priority ---> CUSTOM DROPDOWN */}
                <CustomDropdown
                  label="Project Priority"
                  headerTitle="Select Project Priority"
                  value={projectPriority}
                  onChange={(val) => setProjectPriority(val)}
                  options={PROJECT_PRIORITIES}
                  placeholder="Select Project Priority"
                />
              </div>

              {/* Project Scope Document */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase ml-1">
                  Project Scope Document
                </label>
                <div className="relative border-2 border-dashed border-slate-200 rounded-2xl p-4 hover:border-indigo-500 transition-colors bg-slate-50/50 text-center">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                    onChange={(e) => setScopeDocument(e.target.files[0] || null)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <Upload size={20} className="text-indigo-600" />
                    <p className="text-xs font-semibold text-[#18254D]">
                      {scopeDocument ? scopeDocument.name : "Upload Scope Document (PDF / DOC)"}
                    </p>
                    <p className="text-[10px] text-slate-400">Click or drag file here</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Submit */}
          <div className="p-4 sm:p-6 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200/70 rounded-xl transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-[#18254D] hover:bg-[#203166] text-white rounded-xl text-xs font-bold tracking-wider shadow-lg shadow-indigo-900/10 active:scale-[0.98] transition-all flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Converting...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} />
                  <span>Convert to Client</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default ConvertToClientModal;
