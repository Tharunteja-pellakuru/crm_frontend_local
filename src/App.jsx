



import { useState, useEffect } from "react";
import { Toaster, toast } from "react-hot-toast";
import {
  HashRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useParams,
  useLocation,
} from "react-router-dom";
import { getAuthHeaders, getMultipartAuthHeaders, isAuthenticated, logout } from "./utils/auth";
import Layout from "./layouts/Layout";
import Dashboard from "./pages/dashboard/Dashboard";
import ClientList from "./pages/clients/ClientList";
import ClientDetail from "./pages/clients/ClientDetail";
import LeadList from "./pages/leads/LeadList";
import ProjectBoard from "./pages/projects/ProjectBoard";
import ProjectOverview from "./pages/projects/ProjectOverview";
import EnquiryList from "./pages/enquiries/EnquiryList";
import FollowUpList from "./pages/followups/FollowUpList";
import Settings from "./pages/settings/Settings";
import AddOnsPage from "./pages/addons/AddOnsPage";
import EmployeeAnalytics from "./pages/analytics/EmployeeAnalytics";
import LoginPage from "./pages/auth/LoginPage";
import HelpBot from "./components/common/HelpBot";
import NotificationManager from "./components/common/NotificationManager";
import PortalSelectionModal from "./components/common/PortalSelectionModal";
import {
  MOCK_CLIENTS,
  MOCK_ENQUIRIES,
  MOCK_FOLLOW_UPS,
  MOCK_ACTIVITIES,
  MOCK_PROJECTS,
} from "./constants/mockData";
import { BASE_URL } from "./constants/config";
import {
  CATEGORY_MAP,
  REVERSE_CATEGORY_MAP,
} from "./constants/categoryConstants";
import { countries } from "./utils/countries";
import { extractCountryAndPhone } from "./utils/leadUtils";

// Simple wrapper for client detail pages
function ClientDetailWrapper({
  clients,
  allClients,
  leads,
  type,
  activities,
  followUps,
  onUpdateClient,
  onAddActivity,
  onAddFollowUp, // Added this prop
  onSelectProject,
  projects,
  loading,
  onDismissLead,
  onRestoreLead,
  onToggleStatus,
  onOnboardClient,
  onDeleteFollowUp,
}) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  if (loading) {
    return (
      <div className="w-full flex items-center justify-center h-[calc(100vh-100px)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
          <p className="text-sm text-slate-500">Loading details...</p>
        </div>
      </div>
    );
  }

  const client = clients.find(
    (c) => c.id == id || c.lead_id == id || c.client_id == id,
  );

  if (!client) return <Navigate to={`/${type}`} replace />;

  return (
    <ClientDetail
      client={client}
      clients={allClients}
      leads={leads}
      type={type}
      isLead={type === "leads"}
      onBack={() => navigate(`/${type}`)}
      onUpdateClient={onUpdateClient}
      onAddActivity={onAddActivity}
      onAddFollowUp={onAddFollowUp} // Passed this prop
      activities={activities}
      followUps={followUps}
      initialTab={location.state?.tab || "overview"}
      onSelectProject={onSelectProject}
      projects={projects}
      onDismissLead={onDismissLead}
      onRestoreLead={onRestoreLead}
      onToggleStatus={onToggleStatus}
      onOnboardClient={onOnboardClient}
      onDeleteFollowUp={onDeleteFollowUp}
    />
  );
}

const HR_PORTAL_PROJECTS_URL = "https://hrportal.eparivartan.com/api/v1/projects";
const HR_PORTAL_PROJECT_CREATE_URL = "https://hrportal.eparivartan.com/api/v1/projects/create";
const HR_PORTAL_API_KEY = "6624f9797f1b74a35101c1b2987fc5bcdbbc59c3cc48ae68";

const mapCrmStatusToHrStatus = (status) => {
  if (!status) return "active";
  const s = status.toLowerCase().trim();
  if (s === "completed" || s === "done" || s === "live") return "completed";
  if (s === "hold" || s === "on_hold" || s === "on hold" || s === "paused") return "on_hold";
  return "active";
};

const syncClientToInvoicePortal = async (data) => {
  const cleanPhone = (data.phone || data.clientNumber || "").replace(/[^0-9]/g, "");
  const isExport = Boolean(data.currency && data.currency.toUpperCase() !== "INR");

  const payload = isExport
    ? {
        name: data.projectName || data.organisationName || data.name,
        contact_person: data.contact_person || data.name,
        email: data.email || "",
        phone: cleanPhone,
        address: data.address || "",
        type: 2,
        currency_id: Number(data.currencyId) || 2,
        ...(data.acquisitionId ? { acquisition_id: Number(data.acquisitionId) } : {}),
      }
    : {
        name: data.projectName || data.organisationName || data.name,
        contact_person: data.contact_person || data.name,
        email: data.email || "",
        phone: cleanPhone,
        address: data.address || "",
        type: "1",
        state_id: Number(data.stateId) || 1,
        gst_percentage: data.clientOption === "GST" ? (parseFloat(data.gstPercentage) || 18) : 18,
        gst_number: data.clientOption === "GST" ? (data.gstNo || "").trim().toUpperCase() : "",
        ...(data.acquisitionId ? { acquisition_id: Number(data.acquisitionId) } : {}),
      };

  const res = await fetch(`${BASE_URL}/api/invoicing/clients`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("Failed to sync client to Invoice Portal:", res.status, errText);
    return { ok: false, data: null, error: errText || `HTTP ${res.status}` };
  }

  const resData = await res.json().catch(() => null);
  if (resData?.status === false) {
    console.error("Invoice Portal rejected client:", resData);
    return { ok: false, data: resData, error: resData?.message || "Client creation failed" };
  }
  return { ok: true, data: resData };
};

const saveProjectBudget = async ({
  client_id,
  project_id,
  currency_type,
  project_budget,
  lead_id,
}) => {
  const res = await fetch(`${BASE_URL}/api/project-budget`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({
      client_id,
      project_id,
      currency_type,
      project_budget,
      lead_id,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("Failed to save project budget:", res.status, errText);
    return { ok: false, data: null };
  }

  const resData = await res.json().catch(() => null);
  return { ok: true, data: resData };
};

const syncProjectToHrPortal = async ({
  name,
  client,
  type,
  status,
  priority,
  start_date,
  project_deadline,
  description,
  created_by = 1,
  scopeDocument,
}) => {
  const hrStatus = mapCrmStatusToHrStatus(status);
  const hrPriority = (priority || "medium").toLowerCase();
  const hrType = type || "Tech";

  if (scopeDocument instanceof File) {
    const formData = new FormData();
    formData.append("name", name || "");
    formData.append("client", client || "Client Name");
    formData.append("type", hrType);
    formData.append("status", hrStatus);
    formData.append("priority", hrPriority);
    if (start_date) formData.append("start_date", start_date);
    if (project_deadline) formData.append("project_deadline", project_deadline);
    formData.append("description", description || "");
    formData.append("created_by", String(created_by));
    formData.append("project_scope_doc", scopeDocument);

    const res = await fetch(HR_PORTAL_PROJECT_CREATE_URL, {
      method: "POST",
      headers: {
        "X-API-KEY": HR_PORTAL_API_KEY,
      },
      body: formData,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Failed to sync project (with file) to HR Portal:", res.status, errText);
      return { ok: false, data: null, error: errText || `HTTP ${res.status}` };
    }
    const resData = await res.json().catch(() => null);
    if (resData?.status === false) {
      console.error("HR Portal rejected project (with file):", resData);
      return { ok: false, data: resData, error: resData?.message || "Project creation failed" };
    }
    return { ok: true, data: resData };
  } else {
    const jsonPayload = {
      name: name || "",
      client: client || "Client Name",
      type: hrType,
      status: hrStatus,
      priority: hrPriority,
      ...(start_date ? { start_date } : {}),
      ...(project_deadline ? { project_deadline } : {}),
      description: description || "",
      created_by,
    };

    const res = await fetch(HR_PORTAL_PROJECT_CREATE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": HR_PORTAL_API_KEY,
      },
      body: JSON.stringify(jsonPayload),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Failed to sync project to HR Portal:", res.status, errText);
      return { ok: false, data: null, error: errText || `HTTP ${res.status}` };
    }
    const resData = await res.json().catch(() => null);
    if (resData?.status === false) {
      console.error("HR Portal rejected project:", resData);
      return { ok: false, data: resData, error: resData?.message || "Project creation failed" };
    }
    return { ok: true, data: resData };
  }
};

const mapHrStatusToCrmStatus = (status) => {
  if (!status) return "In Progress";
  const s = status.toLowerCase();
  if (s === "active" || s === "in progress" || s === "in_progress") return "In Progress";
  if (s === "completed" || s === "done" || s === "live") return "Completed";
  if (s === "on_hold" || s === "hold" || s === "paused") return "Hold";
  return "In Progress";
};

const transformHrProject = (p) => {
  const crmStatus = p.status ? mapHrStatusToCrmStatus(p.status) : "";
  const isMedia = p.type && (p.type.toLowerCase().includes("media") || p.type.toLowerCase().includes("social"));
  return {
    id: p.id ? p.id.toString() : "",
    hr_id: p.id,
    name: p.name || "",
    projectName: p.name || "",
    description: p.description || "",
    clientId: p.client_id ? p.client_id.toString() : "",
    client: p.client || "",
    clientName: p.client || "",
    status: crmStatus || "In Progress",
    budget: p.budget || p.project_budget || 0,
    deadline: p.project_deadline || p.deadline || "",
    onboardingDate: p.start_date || "",
    priority: p.priority
      ? p.priority.charAt(0).toUpperCase() + p.priority.slice(1).toLowerCase()
      : "",
    category: p.category ? p.category : (isMedia ? 2 : (p.type ? 1 : "")),
    projectCategory: p.category ? p.category : (isMedia ? 2 : (p.type ? 1 : "")),
    projectType: p.type || "",
    type: p.type || "",
    scopeDocument: p.scope_document || "",
    createdByName: p.created_by_name || (p.created_by ? `User #${p.created_by}` : ""),
    updatedAt: p.created_at ? p.created_at.split(" ")[0] : "",
    progress: crmStatus === "Completed" ? 100 : crmStatus === "In Progress" ? 50 : 0,
    source: "hr_portal",
  };
};

const INVOICING_CLIENTS_API =
  "https://anandpohankar.com/invoicing/psmpl/apis/clients.php?api_key=343d6b76fe297d2f5cabbccc0436148e57d3c234eb7514b1";

const transformInvoicingClient = (c) => {
  const isExport = c.type === "export";
  const stateName =
    typeof c.state === "object" && c.state !== null
      ? c.state.name || ""
      : typeof c.state === "string"
      ? c.state
      : "";
  const currencyCode =
    typeof c.currency === "object" && c.currency !== null
      ? c.currency.code || ""
      : typeof c.currency === "string"
      ? c.currency
      : "";
  const acquisitionName =
    typeof c.acquisition === "object" && c.acquisition !== null
      ? c.acquisition.name || ""
      : typeof c.acquisition === "string"
      ? c.acquisition
      : "";

  const rawStatus = (c.status_label || (c.status === 1 ? "active" : c.status === 0 ? "inactive" : "active")).trim();
  const clientStatus = rawStatus ? rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).toLowerCase() : "Active";

  return {
    id: c.id ? c.id.toString() : "",
    external_id: c.id,
    name: c.name || "",
    contact_person: c.contact_person || "",
    client_name: c.name || "",
    company: c.name || "",
    organisation_name: c.name || "",
    email: c.email || "",
    phone: c.phone || "",
    address: c.address || "",
    type: c.type || "",
    country: isExport ? "International" : c.type === "india" ? "India" : (c.country || ""),
    client_country: isExport ? "International" : c.type === "india" ? "India" : (c.country || ""),
    state: stateName,
    client_state: stateName,
    currency: currencyCode,
    client_currency: currencyCode,
    gst_number: c.gst_number || "",
    gstNo: c.gst_number || "",
    gst_percentage: c.gst_percentage || 0,
    gstPercentage: c.gst_percentage || 0,
    acquisition: acquisitionName,
    client_option: c.gst_number
      ? "GST"
      : c.sez_file || c.sez_file_url
      ? "SEz/Others"
      : c.type
      ? "Non GST"
      : "",
    sez_file: c.sez_file || null,
    sez_file_url: c.sez_file_url || null,
    status: clientStatus,
    clientStatus: clientStatus,
    isClient: true,
    projectCategory: 1,
    briefMessage: c.brief_message || "",
    notes: c.notes || "",
    website: c.website || "",
    createdByName: c.created_by_name || "Invoicing API",
    source: "invoicing_api",
    avatar: `https://picsum.photos/100/100?random=${c.id}`,
    joinedDate: c.added_on ? c.added_on.split(" ")[0] : "",
    lastContact: c.added_on ? c.added_on.split(" ")[0] : "",
  };
};

// Simple wrapper for project overview
function ProjectOverviewWrapper({
  projects,
  clients,
  followUps,
  onUpdateProject,
  onDeleteProject,
  onAddActivity,
  onAddFollowUp,
  activities,
  leads,
  loading,
  onToggleStatus,
  onSelectClient,
}) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [budgetRecord, setBudgetRecord] = useState(null);

  useEffect(() => {
    let isMounted = true;
    if (!id) return;

    fetch(`${BASE_URL}/api/project-budget/${encodeURIComponent(id)}`, {
      headers: getAuthHeaders(),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (isMounted) {
          setBudgetRecord(json?.data || null);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch project budget record:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="w-full flex items-center justify-center h-[calc(100vh-100px)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
          <p className="text-sm text-slate-500">Loading project...</p>
        </div>
      </div>
    );
  }

  const project = projects.find((p) => p.id == id);

  if (!project) return <Navigate to="/projects" replace />;

  const effectiveClientId = budgetRecord?.client_id ?? project.clientId ?? project.client_id;
  const effectiveLeadId = budgetRecord?.lead_id ?? project.lead_id ?? project.leadId;

  const projectWithBudget = budgetRecord
    ? {
        ...project,
        clientId: effectiveClientId ? String(effectiveClientId) : project.clientId,
        lead_id: effectiveLeadId ? String(effectiveLeadId) : project.lead_id,
        currency: budgetRecord.currency_type || project.currency,
        budget:
          budgetRecord.project_budget !== null && budgetRecord.project_budget !== undefined
            ? Number(budgetRecord.project_budget)
            : project.budget,
      }
    : project;

  const normStr = (val) => (val || "").toLowerCase().replace(/\s+/g, " ").trim();
  const projectClientName = normStr(project.client || project.clientName);

  const matchedClient = effectiveClientId
    ? clients.find(
        (c) =>
          c.id == effectiveClientId ||
          c.client_id == effectiveClientId ||
          c.external_id == effectiveClientId
      )
    : projectClientName
    ? clients.find(
        (c) =>
          normStr(c.name) === projectClientName ||
          normStr(c.contact_person) === projectClientName ||
          normStr(c.company) === projectClientName ||
          normStr(c.organisation_name) === projectClientName
      )
    : null;

  const clientData = matchedClient
    ? matchedClient
    : (project.client || project.clientName)
    ? {
        name: project.client || project.clientName,
        company: project.client || project.clientName,
        email: project.clientEmail || "",
        phone: project.clientPhone || "",
      }
    : null;

  const matchedLead = effectiveLeadId
    ? leads.find(
        (l) =>
          l.lead_id == effectiveLeadId ||
          l.id == effectiveLeadId
      )
    : matchedClient?.lead_id
    ? leads.find(
        (l) =>
          l.lead_id == matchedClient.lead_id ||
          l.id == matchedClient.lead_id
      )
    : leads.find((l) => {
        const cEmail = normStr(clientData?.email);
        const lEmail = normStr(l.email);
        if (cEmail && lEmail && cEmail === lEmail) return true;

        const cPhone = (clientData?.phone || "").replace(/\D/g, "").slice(-10);
        const lPhone = (l.phone || "").replace(/\D/g, "").slice(-10);
        if (cPhone.length >= 10 && lPhone === cPhone) return true;

        const targetNames = [
          normStr(clientData?.contact_person),
          normStr(clientData?.name),
          projectClientName,
        ].filter(Boolean);
        const lName = normStr(l.name);
        return lName && targetNames.includes(lName);
      }) || null;

  return (
    <ProjectOverview
      project={projectWithBudget}
      client={clientData}
      lead={matchedLead}
      onBack={() => navigate("/projects")}
      onUpdateProject={onUpdateProject}
      onDeleteProject={onDeleteProject}
      onAddActivity={onAddActivity}
      onAddFollowUp={onAddFollowUp}
      followUps={followUps}
      activities={activities}
      onToggleStatus={onToggleStatus}
      onSelectClient={onSelectClient}
    />
  );
}

// Main App Routes
function AppRoutes() {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    // Check for both user and token
    const user = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    return !!(user && token);
  });

  const [showPortalPopup, setShowPortalPopup] = useState(() => {
    return sessionStorage.getItem("justLoggedIn") === "true";
  });

  // Data states
  const [clients, setClients] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [activities, setActivities] = useState([]);
  const [projects, setProjects] = useState([]);
  const [aiModels, setAiModels] = useState([]);
  const [leads, setLeads] = useState([]);
  
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [followUpsLoading, setFollowUpsLoading] = useState(true);

  // --- Reusable refresh helpers ---
  // Extracts only the +XX dial code from any string (e.g. "India (+91)" → "+91", "91" → "+91")
  const sanitizeDialCode = (raw) => {
    if (!raw) return "";
    const str = String(raw).trim();
    if (/^\+\d{1,4}$/.test(str)) return str;          // already clean: "+91"
    const match = str.match(/(\+\d{1,4})/);
    if (match) return match[1];                        // extract from "India (+91)"
    if (/^\d{1,4}$/.test(str)) return `+${str}`;     // bare digits: "91" → "+91"
    return "";
  };

  const refreshLeads = async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/get-leads`, { headers: getAuthHeaders() });
      if (!res.ok) return;
      const data = await res.json();
      const leadsArray = Array.isArray(data) ? data : data.leads || [];
      const transformedLeads = leadsArray.map((lead) => {
        const { countryCode: autoCode, countryName: autoName } = extractCountryAndPhone(
          lead.phone_number, lead.client_country || lead.country, countries
        );
        return {
          id: lead.lead_id?.toString() || lead.uuid,
          lead_id: lead.lead_id?.toString() || lead.uuid,
          name: lead.full_name || "Unknown",
          company: lead.client_organisation || lead.organisation_name || lead.company || lead.website_url?.replace(/^https?:\/\//, "").split("/")[0] || "",
          organisation_name: lead.client_organisation || lead.organisation_name || lead.company || "",
          email: lead.email || "",
          phone: lead.phone_number || "",
          country_code: lead.country_code || autoCode || "",
          isConverted: lead.lead_status === "Converted" || !!lead.client_organisation,
          isLead: true,
          status:
            lead.lead_status === "Dismissed"
              ? "Dismissed"
              : lead.lead_status === "Converted" || !!lead.client_organisation
              ? "Converted"
              : "Lead",
          leadType: (() => {
            const isConverted = lead.lead_status === "Converted" || !!lead.client_organisation;
            if (isConverted) {
              return lead.lead_status === "Converted"
                ? (leads.find((l) => l.lead_id == (lead.lead_id?.toString() || lead.uuid))?.leadType || "Converted")
                : lead.lead_status || "Converted";
            }
            return lead.lead_status || "Warm";
          })(),
          projectCategory: typeof lead.lead_category === 'string'
            ? (REVERSE_CATEGORY_MAP[lead.lead_category] || parseInt(lead.lead_category, 10) || 1)
            : (lead.lead_category || 1),
          industry: typeof lead.lead_category === 'string'
            ? (REVERSE_CATEGORY_MAP[lead.lead_category] || parseInt(lead.lead_category, 10) || 1)
            : (lead.lead_category || 1),
          website: lead.website_url || "",
          country: lead.client_country || lead.country || autoName || "",
          state: lead.client_state || lead.state || "",
          notes: lead.message || "",
          source: lead.source || "",
          service_type: lead.service_type || "",
          lead_category: lead.lead_category || "",
          joinedDate: lead.created_at ? lead.created_at.split("T")[0] : new Date().toISOString().split("T")[0],
          lastContact: lead.updated_at ? lead.updated_at.split("T")[0] : new Date().toISOString().split("T")[0],
          avatar: `https://picsum.photos/100/100?random=${lead.lead_id || Math.floor(Math.random() * 100)}`,
          createdByName: lead.created_by_name || null,
          updatedByName: lead.updated_by_name || null,
          enquiry_id: lead.enquiry_id,
        };
      });
      setLeads(transformedLeads);
      const pendingLeads = transformedLeads.filter((l) => l.status === "Lead" || l.status === "Dismissed");
      setClients((prev) => {
        const nonLeads = prev.filter((c) => !c.isLead);
        return [...nonLeads, ...pendingLeads];
      });
    } catch (e) {
      console.error("[REFRESH] Failed to refresh leads:", e);
    }
    };

    const refreshProjects = async () => {
      try {
        // Fetch from HR Portal API
        let hrProjects = [];
        try {
          const hrRes = await fetch(HR_PORTAL_PROJECTS_URL);
          if (hrRes.ok) {
            const hrData = await hrRes.json();
            if (hrData && Array.isArray(hrData.data)) {
              hrProjects = hrData.data.map(transformHrProject);
            }
          }
        } catch (err) {
          console.error("Failed to fetch from HR portal projects API:", err);
        }

        setProjects(hrProjects);
        return hrProjects;
      } catch (e) {
        console.error("[REFRESH] Failed to refresh projects:", e);
      }
    };

    const refreshClients = async () => {
      try {
        // Fetch from Invoicing API
        let apiClients = [];
        try {
          const apiRes = await fetch(INVOICING_CLIENTS_API);
          if (apiRes.ok) {
            const apiData = await apiRes.json();
            if (apiData && Array.isArray(apiData.data)) {
              apiClients = apiData.data.map(transformInvoicingClient);
            }
          }
        } catch (err) {
          console.error("Failed to fetch clients from Invoicing API:", err);
        }

        setClients((prev) => {
          const leads = prev.filter((c) => c.isLead);
          return [...apiClients, ...leads];
        });

        return apiClients;
      } catch (e) {
        console.error("[REFRESH] Failed to refresh clients:", e);
      }
    };
    // --- End refresh helpers ---

    // Fetch AI models on mount
    useEffect(() => {
    if (!isLoggedIn) return;

    fetch(`${BASE_URL}/api/ai-models`, {
      headers: getAuthHeaders(),
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setAiModels(
          data.map((m) => ({
            aimodel_id: m.aimodel_id,
            name: m.name,
            provider: m.provider,
            modelId: m.model_id,
            apiKey: m.api_key,
            isDefault: m.is_default,
          })),
        );
      })
      .catch(() => console.log("Failed to fetch AI models"));
  }, [isLoggedIn]);

  // Fetch leads from API on mount
  useEffect(() => {
    if (!isLoggedIn) {
      setLeads([]);
      setLeadsLoading(false);
      return;
    }

    setLeadsLoading(true);
    fetch(`${BASE_URL}/api/get-leads`, {
      headers: getAuthHeaders(),
    })
      .then((res) => {
        if (res.status === 401) {
          // Token invalid or expired
          handleLogout();
          return null;
        }
        return res.ok ? res.json() : [];
      })
      .then((data) => {
        if (!data) return;

        // Extract leads array from response
        const leadsArray = Array.isArray(data) ? data : data.leads || [];
        // console.log("Raw leads data fetched:", leadsArray);

        // Transform API data to match component expected format
        const transformedLeads = leadsArray.map((lead) => {
          const { countryCode: autoCode, countryName: autoName } = extractCountryAndPhone(
            lead.phone_number,
            lead.client_country || lead.country,
            countries
          );
          
          return {
            id: lead.lead_id?.toString() || lead.uuid,
            lead_id: lead.lead_id?.toString() || lead.uuid,
            name: lead.full_name || "Unknown",
            company: lead.client_organisation || lead.organisation_name || lead.company || lead.website_url?.replace(/^https?:\/\//, "").split("/")[0] || "",
            organisation_name: lead.client_organisation || lead.organisation_name || lead.company || "",
            email: lead.email || "",
            phone: lead.phone_number || "",
            country_code: lead.country_code || autoCode || "",
            status: lead.lead_status === "Dismissed" ? "Dismissed" : (lead.lead_status === "Converted" ? "Converted" : "Lead"),
            isConverted: lead.lead_status === "Converted",
            isLead: true,
            leadType: lead.lead_status || "Warm",
            projectCategory: typeof lead.lead_category === 'string' 
              ? (REVERSE_CATEGORY_MAP[lead.lead_category] || parseInt(lead.lead_category, 10) || 1) 
              : (lead.lead_category || 1),
            industry: typeof lead.lead_category === 'string' 
              ? (REVERSE_CATEGORY_MAP[lead.lead_category] || parseInt(lead.lead_category, 10) || 1) 
              : (lead.lead_category || 1),
            website: lead.website_url || "",
            country: lead.client_country || lead.country || autoName || "",
            state: lead.client_state || lead.state || "",
            notes: lead.message || "",
            source: lead.source || "",
            service_type: lead.service_type || "",
            lead_category: lead.lead_category || "",
            joinedDate: lead.created_at
              ? lead.created_at.split("T")[0]
              : new Date().toISOString().split("T")[0],
            lastContact: lead.updated_at
              ? lead.updated_at.split("T")[0]
              : new Date().toISOString().split("T")[0],
            avatar: `https://picsum.photos/100/100?random=${lead.lead_id || Math.floor(Math.random() * 100)}`,
            enquiry_id: lead.enquiry_id,
            createdByName: lead.created_by_name || null,
            updatedByName: lead.updated_by_name || null,
            convertedByName: lead.converted_by_name || null,
          };
        });

        setLeads(transformedLeads);

        // Only add non-converted leads to clients state.
        // Converted leads already exist in crm_tbl_clients with correct org data.
        // Adding them here (with website_url as company) would overwrite correct data.
        const pendingLeads = transformedLeads.filter(
          (l) => l.status === "Lead" || l.status === "Dismissed"
        );
        setClients((prev) => {
          const nonLeads = prev.filter((c) => !c.isLead);
          return [...nonLeads, ...pendingLeads];
        });

        setLeadsLoading(false);
      })
      .catch(() => {
        console.log("Failed to fetch leads");
        setLeads([]);
        setLeadsLoading(false);
      });
  }, [isLoggedIn]);

  // Fetch followups on mount
  useEffect(() => {
    if (!isLoggedIn) {
      setFollowUps([]);
      setFollowUpsLoading(false);
      return;
    }

    setFollowUpsLoading(true);
    fetch(`${BASE_URL}/api/get-followups`, {
      headers: getAuthHeaders(),
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setFollowUps(data);
        setFollowUpsLoading(false);
      })
      .catch(() => {
        console.log("Failed to fetch followups");
        setFollowUps([]);
        setFollowUpsLoading(false);
      });
  }, [isLoggedIn]);

  // Fetch clients from API
  useEffect(() => {
    if (!isLoggedIn) {
      setClients([]);
      setClientsLoading(false);
      return;
    }

    setClientsLoading(true);
    refreshClients().finally(() => setClientsLoading(false));
  }, [isLoggedIn]);

  const refreshEnquiries = async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/get-enquiries`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) return;
      const data = await res.json();
      const transformedEnquiries = data.enquiries.map((e) => ({
        id: e.enquiry_id || e.uuid,
        name: e.full_name,
        email: e.email || "",
        phone: e.phone_number,
        countryCode: e.country_code || "",
        service_type: e.service_type || "",
        website: e.website_url,
        source: e.source || "",
        message: e.message,
        status: e.status?.toLowerCase() || "new",
        remarks: e.remarks || "",
        holdReason: e.remarks || "",
        date: e.created_at || new Date().toISOString(),
        createdByName: e.created_by_name || null,
        updatedByName: e.updated_by_name || null,
      }));
      setEnquiries(transformedEnquiries);
    } catch (e) {
      console.log("Failed to fetch enquiries");
    }
  };

  // Fetch enquiries from API
  useEffect(() => {
    if (!isLoggedIn) {
      setEnquiries([]);
      return;
    }
    refreshEnquiries();
  }, [isLoggedIn]);

  // Fetch projects from API (HR Portal + CRM DB)
  useEffect(() => {
    if (!isLoggedIn) {
      setProjects([]);
      setProjectsLoading(false);
      return;
    }

    setProjectsLoading(true);
    refreshProjects().finally(() => {
      setProjectsLoading(false);
    });
  }, [isLoggedIn]);

  // Simple handlers
  function handleLogin(data) {
    // Store both user and token
    localStorage.setItem("user", JSON.stringify(data.user));
    if (data.token) {
      localStorage.setItem("token", data.token);
    }
    setIsLoggedIn(true);
    
    // Portal selection page is only for Super Admins (role === 'Super Admin')
    if (data.user?.role === 'Super Admin') {
      sessionStorage.setItem("justLoggedIn", "true");
      setShowPortalPopup(true);
    } else {
      sessionStorage.removeItem("justLoggedIn");
      setShowPortalPopup(false);
    }
    
    navigate("/dashboard");
  }

  function handleLogout() {
    logout(); // Clear localStorage
    setIsLoggedIn(false); // Update React state
    toast.success("Logged out successfully");
  }

  function handleClientSelect(client, tab = "overview") {
    // If it's a converted lead, we should redirect to the associated client detail page
    if (client.isConverted) {
      const associatedClient = clients.find((c) => c.lead_id == client.lead_id);
      if (associatedClient) {
        navigate(`/clients/${associatedClient.id}`, { state: { tab } });
        return;
      }
    }

    // Both active leads and dismissed leads should use the "leads" route
    const route =
      client.status === "Lead" || client.status === "Dismissed"
        ? "leads"
        : "clients";
    navigate(`/${route}/${client.lead_id || client.id}`, { state: { tab } });
  }

  async function handleDeleteClient(id) {
    try {
      console.log("Deleting client:", id);

      toast.success("Client deleted successfully!");
      
      // Find the client to get lead_id before removing it
      const clientToDelete = clients.find((c) => c.id == id);
      const leadId = clientToDelete?.lead_id;

      // Remove from clients list
      setClients((prev) => {
        const filtered = prev.filter((c) => c.id != id);
        if (leadId) {
          // Update the lead status in the clients list (which also holds pending leads)
          return filtered.map((c) => 
            (c.lead_id || c.id) == leadId 
              ? { ...c, status: "Lead", leadType: "Hot", isConverted: false } 
              : c
          );
        }
        return filtered;
      });

      // Also update the dedicated leads list
      if (leadId) {
        setLeads((prev) => 
          prev.map((l) => 
            l.lead_id == leadId 
              ? { ...l, status: "Lead", leadType: "Hot", isConverted: false } 
              : l
          )
        );
      }

      // Also remove any projects associated with this client
      setProjects((prev) => prev.filter((p) => p.clientId != id));
    } catch (e) {
      console.error("Error deleting client:", e);
      toast.error("An error occurred while deleting client.");
    }
  }

  async function handleDeleteLead(id) {
    try {
      // Find the lead to get its ID
      const leadToDelete = leads.find((l) => l.lead_id == id);
      if (!leadToDelete) return;

      console.log("Deleting lead:", id);

      // Call API to delete the lead - use correct endpoint with ID in path
      const res = await fetch(`${BASE_URL}/api/delete-lead/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      console.log("Delete API response status:", res.status);

      if (res.ok) {
        const result = await res.json();
        console.log("Lead deleted successfully:", result);

        // Remove from local state after successful API call
        setLeads((prev) => prev.filter((l) => l.lead_id != id));

        // Also update clients array and enquiries array to keep them in sync
        setClients((prev) => prev.filter((c) => (c.lead_id || c.id) != id));
        if (leadToDelete.enquiry_id) {
          setEnquiries((prev) => prev.filter((e) => e.id != leadToDelete.enquiry_id));
        }
      } else {
        const errorData = await res.json();
        console.error("Failed to delete lead:", errorData);
        toast.error("Failed to delete lead. Please try again.");
      }
    } catch (e) {
      console.error("Error deleting lead:", e);
      toast.error("An error occurred while deleting lead.");
    }
  }

  async function handleAddClient(data) {
    if (data.status === "Lead" || data.isLead) {
      try {
        const payload = {
          full_name: data.name,
          phone_number: data.phone,
          email: data.email,
          lead_status: data.leadType || "Warm",
          message: data.notes || "",
          website_url: data.website || "",
          country: data.country || "",
          country_code: data.countryCode || "",
          enquiry_id: data.enquiry_id || null,
          source: data.source || "",
          service_type: data.service_type || null,
          lead_category: data.lead_category || null,
        };

        const res = await fetch(`${BASE_URL}/api/add-lead`, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const result = await res.json();
          const newLead = {
            id:
              result.lead?.lead_id?.toString() ||
              result.lead?.uuid ||
              `new-${Date.now()}`,
            lead_id: result.lead?.lead_id?.toString() || result.lead?.uuid,
            name: result.lead?.full_name || data.name,
            company: result.lead?.website_url
              ? result.lead.website_url
                  .replace(/^https?:\/\//, "")
                  .split("/")[0]
              : "",
            email: result.lead?.email || data.email,
            phone: result.lead?.phone_number || data.phone,
            status: "Lead",
            isConverted: result.lead?.lead_status === "Converted",
            isLead: true,
            leadType: result.lead?.lead_status || data.leadType || "Warm",
            projectCategory: data.projectCategory || 1,
            industry: data.projectCategory || 1,
            country: result.lead?.country || data.country || "",
            country_code: result.lead?.country_code || data.countryCode || "",
            state: result.lead?.state || data.state || "",
            currency: result.lead?.currency || data.currency || "",
            website: result.lead?.website_url || data.website || "",
            notes: result.lead?.message || data.notes || "",
            joinedDate: result.lead?.created_at
              ? result.lead.created_at.split("T")[0]
              : new Date().toISOString().split("T")[0],
            lastContact: result.lead?.updated_at
              ? result.lead.updated_at.split("T")[0]
              : new Date().toISOString().split("T")[0],
            avatar: `https://picsum.photos/100/100?random=${result.lead?.lead_id || Date.now() % 100}`,
            enquiry_id: result.lead?.enquiry_id || data.enquiry_id,
            source: result.lead?.source || data.source || "",
            service_type: result.lead?.service_type || data.service_type || "",
            lead_category: result.lead?.lead_category || data.lead_category || "",
            createdByName: result.lead?.created_by_name || JSON.parse(localStorage.getItem("user") || "{}")?.full_name || null,
            updatedByName: result.lead?.updated_by_name || null,
          };

          setLeads([newLead, ...leads]);
          setClients([newLead, ...clients]);
          return newLead;
        } else {
          console.error("Failed to add lead:", await res.json());
          toast.error("Failed to add lead. Please try again.");
          return null;
        }
      } catch (err) {
        console.error("Error adding lead:", err);
        toast.error("An error occurred while adding lead.");
        return null;
      }
    } else {
      try {
        const newClientId = Date.now().toString();
        const newClient = {
          id: newClientId,
          name: data.name,
          client_name: data.name,
          company: data.organisationName || data.projectName || data.company || "",
          organisation_name: data.organisationName || data.projectName || data.company || "",
          email: data.email || "",
          phone: data.phone || "",
          status: data.clientStatus || "Active",
          clientStatus: data.clientStatus || "Active",
          isClient: true,
          country: data.country || "India",
          client_country: data.country || "India",
          state: data.state || "",
          client_state: data.state || "",
          currency: data.currency || "INR",
          client_currency: data.currency || "INR",
          lead_id: data.lead_id || null,
          avatar: `https://picsum.photos/100/100?random=${newClientId}`,
          joinedDate: new Date().toISOString().split("T")[0],
          lastContact: new Date().toISOString().split("T")[0],
        };

        setClients([newClient, ...clients]);
        toast.success("Client added successfully!");
        return newClient;
      } catch (err) {
        console.error("Error adding client:", err);
        toast.error("An error occurred while adding client.");
        return null;
      }
    }
  }

  async function handleOnboardClient(id, data) {
    try {
      // --- EXISTING CLIENT: just add a project for them ---
      if (data.existingClientId) {
        const projectResult = await handleAddProject({
          clientId: data.existingClientId,
          name: data.projectName,
          description: data.projectDescription || "",
          projectCategory: data.projectCategory || 1,
          projectStatus: data.projectStatus || "In Progress",
          projectPriority: data.projectPriority || "High",
          budget: data.projectBudget,
          onboardingDate: data.onboardingDate || new Date().toISOString().split("T")[0],
          deadline: data.deadline || "",
          scopeDocument: data.scopeDocument,
          lead_id: id,
        });

        if (!projectResult) {
          return { success: false };
        }

        // Mark the lead as converted
        const leadPayload = { lead_status: "Converted" };
        const leadRes = await fetch(`${BASE_URL}/api/update-lead/${id}`, {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify(leadPayload),
        });
        if (!leadRes.ok) {
          const errText = await leadRes.text().catch(() => "");
          throw new Error(errText || "Failed to update lead status");
        }

        setLeads((prev) =>
          prev.map((l) =>
            l.lead_id == id
              ? { ...l, isConverted: true, status: "Converted", leadType: "Converted" }
              : l,
          ),
        );

        toast.success("Lead converted & project added to existing client!");
        return { success: true, clientId: data.existingClientId };
      }

      // --- NEW CLIENT flow ---
      // 1. Run Client Creation (Invoice Portal) & Project Creation (HR Portal) first
      let clientSyncRes;
      let projectSyncRes = { ok: true, data: null };

      if (data.projectName) {
        [clientSyncRes, projectSyncRes] = await Promise.all([
          syncClientToInvoicePortal(data).catch((err) => {
            console.error("Failed to sync client to Invoice Portal:", err);
            return { ok: false, data: null, error: err.message };
          }),
          syncProjectToHrPortal({
            name: data.projectName,
            client: data.organisationName || data.name || "Client Name",
            type: data.projectType || CATEGORY_MAP[data.projectCategory] || "Tech",
            status: data.projectStatus || "In Progress",
            priority: data.projectPriority || "High",
            start_date: data.startDate || data.onboardingDate || new Date().toISOString().split("T")[0],
            project_deadline: data.endDate || data.deadline || "",
            description: data.projectDescription || "",
            created_by: 1,
            scopeDocument: data.scopeDocument,
          }).catch((err) => {
            console.error("Failed to sync project to HR Portal (New Client flow):", err);
            return { ok: false, data: null, error: err.message };
          }),
        ]);
      } else {
        clientSyncRes = await syncClientToInvoicePortal(data).catch((err) => {
          console.error("Failed to sync client to Invoice Portal:", err);
          return { ok: false, data: null, error: err.message };
        });
      }

      if (!clientSyncRes?.ok || !projectSyncRes?.ok) {
        const reasons = [];
        if (!clientSyncRes?.ok) reasons.push("Client creation failed");
        if (data.projectName && !projectSyncRes?.ok) reasons.push("Project creation failed");
        toast.error(`${reasons.join(" & ")}. Lead was not converted.`);
        return { success: false };
      }

      // 2. Both succeeded -> update backend lead status to Converted
      const leadRes = await fetch(`${BASE_URL}/api/update-lead/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ lead_status: "Converted" }),
      });
      if (!leadRes.ok) {
        const errText = await leadRes.text().catch(() => "");
        throw new Error(errText || "Failed to update lead status");
      }

      const syncedClientId =
        clientSyncRes.data?.data?.id ??
        clientSyncRes.data?.id ??
        clientSyncRes.data?.client_id ??
        null;
      const syncedProjectId =
        projectSyncRes.data?.data?.id ??
        projectSyncRes.data?.project?.id ??
        projectSyncRes.data?.id ??
        projectSyncRes.data?.project_id ??
        null;

      const newClientId = syncedClientId ? String(syncedClientId) : Date.now().toString();
      const transformedClient = {
        id: newClientId,
        name: data.name,
        contact_person: data.contact_person || data.name || "",
        client_name: data.name,
        email: data.email || "",
        phone: data.phone || data.clientNumber || "",
        status: "Active",
        clientStatus: "Active",
        isClient: true,
        company: data.organisationName || data.name || data.projectName || "",
        organisation_name: data.organisationName || data.name || data.projectName || "",
        country: data.country || "India",
        client_country: data.country || "India",
        state: data.state || "",
        client_state: data.state || "",
        currency: data.currency || "INR",
        client_currency: data.currency || "INR",
        avatar: `https://picsum.photos/100/100?random=${newClientId}`,
        joinedDate: data.onboardingDate || new Date().toISOString().split("T")[0],
        lastContact: new Date().toISOString().split("T")[0],
        isConverted: true,
        leadType: "Converted",
        lead_id: id,
        industry: data.projectCategory || 1,
        projectCategory: data.projectCategory || 1,
        notes: data.projectDescription || data.notes || "",
      };

      setClients((prev) => [transformedClient, ...prev]);

      if (data.projectName) {
        const newProject = {
          id: syncedProjectId ? String(syncedProjectId) : `proj_${Date.now()}`,
          clientId: newClientId,
          name: data.projectName,
          projectName: data.projectName,
          description: data.projectDescription || "",
          status: data.projectStatus || "In Progress",
          budget: parseInt(data.budget || data.projectBudget) || 0,
          deadline: data.endDate || data.deadline || "",
          onboardingDate: data.startDate || data.onboardingDate || new Date().toISOString().split("T")[0],
          priority: data.projectPriority || "High",
          category: data.projectCategory || 1,
          projectCategory: data.projectCategory || 1,
          scopeDocument: typeof data.scopeDocument === "string" ? data.scopeDocument : (data.scopeDocument?.name || ""),
          progress: 0,
          source: "hr_portal",
        };
        setProjects((prev) => [newProject, ...prev]);

        saveProjectBudget({
          client_id: syncedClientId,
          project_id: syncedProjectId,
          currency_type: data.currency || "INR",
          project_budget: parseFloat(data.budget || data.projectBudget) || 0,
          lead_id: id ? Number(id) || null : null,
        }).catch((err) => {
          console.error("Failed to save project budget:", err);
        });
      }

      setLeads((prev) =>
        prev.map((l) =>
          l.lead_id == id
            ? { ...l, isConverted: true, status: "Converted", lead_status: "Converted", leadType: "Converted" }
            : l,
        ),
      );

      toast.success("Lead onboarded successfully!");
      return { success: true, clientId: newClientId };
    } catch (error) {
      console.error("Conversion error:", error);
      toast.error(error.message || "Failed to convert lead to client");
      return { success: false };
    }
  }

  async function handleUpdateClient(id, data) {
    try {
      // Update local state
      setClients((prev) => prev.map((c) => (c.id == id ? { ...c, ...data } : c)));

      // Sync back to Lead record if lead_id exists
      const currentClient = clients.find((c) => c.id == id);
      if (currentClient && currentClient.lead_id) {
        try {
          const leadPayload = {
            full_name: data.name || currentClient.name,
            organisation_name: data.organisationName || currentClient.organisation_name || "",
            email: currentClient.email || "",
            phone_number: currentClient.phone || "",
            country: data.country || currentClient.country || "",
            lead_status: "Converted",
            website_url: currentClient.website || "",
          };

          await fetch(`${BASE_URL}/api/update-lead/${currentClient.lead_id}`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify(leadPayload),
          });

          // Update local Leads state
          setLeads((prev) =>
            prev.map((l) =>
              l.lead_id == currentClient.lead_id
                ? { ...l, name: data.name || l.name, organisation_name: data.organisationName || l.organisation_name }
                : l
            )
          );
        } catch (syncErr) {
          console.error("Failed to sync lead record during client update:", syncErr);
        }
      }

      toast.success("Client updated successfully");
    } catch (error) {
      console.error("Update client error:", error);
      toast.error(error.message || "Failed to update client");
      throw error;
    }
  }

  async function handleUpdateConvertedLead(id, data) {
    try {
      // 1. Find the existing lead to preserve its current status/state
      const existingLead = leads.find((l) => l.lead_id == id || l.id == id);
      if (!existingLead) throw new Error("Lead not found");

      // 2. Update Lead Details (Name, Email, Phone, Country)
      // IMPORTANT: lead_status must ALWAYS stay "Converted" for converted leads.
      // The leadType (Hot/Warm/Cold) is a visual sub-label stored in frontend state only.
      const leadPayload = {
        full_name: data.name || existingLead.name,
        email: data.email || existingLead.email,
        phone_number: data.phone || existingLead.phone,
        country: data.country || existingLead.country || "",
        country_code: data.countryCode || existingLead.countryCode || "",
        lead_status: data.leadType || existingLead.leadType || "Converted",
        website_url: data.website || existingLead.website || "",
        message: data.projectDescription || data.notes || existingLead.notes || "",
      };

      const leadRes = await fetch(`${BASE_URL}/api/update-lead/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(leadPayload),
      });

      if (!leadRes.ok) {
        const errorData = await leadRes.json();
        throw new Error(errorData.message || "Failed to update lead details");
      }

      const updatedDataFromServer = await leadRes.json();
      const revisedLead = updatedDataFromServer.lead;

      if (!revisedLead) throw new Error("No lead data returned from server");

      // 3. Update local states — map backend column names to frontend property names
      const visualLeadType = data.leadType || existingLead.leadType || "Converted";
      const updatedCategory = data.projectCategory || existingLead.projectCategory || 1;

      // Update Leads
      setLeads((prev) =>
        prev.map((l) =>
          (l.lead_id == id || l.id == id)
            ? { 
                ...l, 
                ...revisedLead,
                name: revisedLead.full_name || l.name,
                phone: revisedLead.phone_number || l.phone,
                notes: revisedLead.message || l.notes,
                projectCategory: updatedCategory,
                industry: updatedCategory,
                leadType: visualLeadType,
                isConverted: true,
                status: "Converted",
              }
            : l,
        ),
      );

      // Also update Clients in local state
      setClients((prev) =>
        prev.map((c) =>
          c.lead_id == id
            ? {
                ...c,
                name: data.name || c.name, // Sync the name
                organisation_name: data.organisationName || c.organisation_name,
                projectCategory: updatedCategory,
                industry: updatedCategory,
              }
            : c,
        ),
      );

      // 4. Update the Client record in the database if it exists
      const associatedClient = clients.find((cl) => cl.lead_id == id);
      if (associatedClient) {
        setClients((prev) =>
          prev.map((c) =>
            c.id == associatedClient.id
              ? {
                  ...c,
                  name: data.name || c.name,
                  client_name: data.name || c.client_name,
                  company: data.organisationName || c.company,
                  organisation_name: data.organisationName || c.organisation_name,
                  country: data.country || c.country,
                  state: data.state || c.state,
                  currency: data.currency || c.currency,
                  status: data.clientStatus || c.status,
                  clientStatus: data.clientStatus || c.clientStatus,
                }
              : c
          )
        );
      }

      // Also update Projects
      setProjects((prev) =>
        prev.map((p) => {
          const associatedClient = clients.find(cl => cl.id == p.clientId);
          if (associatedClient && associatedClient.lead_id == id) {
             return { ...p, category: updatedCategory };
          }
          return p;
        })
      );

      // Re-fetch both leads and projects from server to ensure full UI sync
      await refreshLeads();
      await refreshProjects();

      // Sync Clients state (if this is a converted lead, it exists in both lists)
      setClients((prev) =>
        prev.map((c) =>
          c.lead_id == id
            ? { 
                ...c, 
                ...revisedLead,
                name: revisedLead.full_name || c.name,
                phone: revisedLead.phone_number || c.phone,
                projectCategory: updatedCategory,
                industry: updatedCategory,
                leadType: visualLeadType,
              }
            : c,
        ),
      );

      // Sync category to projects state: lead -> client -> project(s)
      if (updatedCategory) {
        const associatedClient = clients.find((c) => c.lead_id == id);
        if (associatedClient) {
          setProjects((prev) =>
            prev.map((p) =>
              p.clientId == associatedClient.id
                ? { ...p, category: updatedCategory }
                : p,
            ),
          );
        }
      }

      toast.success("Lead updated successfully!");
      return { success: true };
    } catch (error) {
      console.error("Update error:", error);
      toast.error("Failed to update lead: " + error.message);
      return { success: false };
    }
  }

  async function handleDismissLead(id) {
    try {
      // Find the lead to update
      const leadToUpdate = leads.find((l) => l.lead_id == id);
      if (!leadToUpdate) return;

      console.log("Dismissing lead:", id);

      // Call API to update lead status - use correct endpoint with ID in path
      const res = await fetch(`${BASE_URL}/api/update-lead/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          full_name: leadToUpdate.name,
          phone_number: leadToUpdate.phone,
          email: leadToUpdate.email,
          lead_status: "Dismissed",
          message: leadToUpdate.notes,
          website_url: leadToUpdate.website || "",
          country_code: leadToUpdate.country_code || "",
        }),
      });

      console.log("Dismiss API response status:", res.status);

      if (res.ok) {
        const result = await res.json();
        console.log("Lead dismissed successfully:", result);

        const dismissedLead = {
          ...leadToUpdate,
          lead_id: result.lead?.lead_id?.toString() || id.toString(),
          name: result.lead?.full_name || leadToUpdate.name,
          company: result.lead?.website_url
            ? result.lead.website_url.replace(/^https?:\/\//, "").split("/")[0]
            : leadToUpdate.company || "",
          email: result.lead?.email || leadToUpdate.email,
          phone: result.lead?.phone_number || leadToUpdate.phone,
          status: "Dismissed",
          leadType: result.lead?.lead_status || "Dismissed",
          projectCategory: leadToUpdate.projectCategory,
          industry: leadToUpdate.industry || 1,
          website: result.lead?.website_url || leadToUpdate.website,
          notes: result.lead?.message || leadToUpdate.notes,
          country: result.lead?.country || leadToUpdate.country || "",
          country_code: result.lead?.country_code || leadToUpdate.country_code || "",
        };

        console.log("Transformed dismissed lead:", dismissedLead);

        // Update local state after successful API call with complete data
        setLeads((prev) => prev.map((l) => (l.lead_id == id ? dismissedLead : l)));

        // Also update clients array to keep them in sync
        setClients((prev) => prev.map((c) => (c.lead_id == id ? dismissedLead : c)));
        toast.success("Lead dismissed successfully.");
      } else {
        const errorData = await res.json();
        console.error("Failed to dismiss lead:", errorData);
        toast.error("Failed to dismiss lead. Please try again.");
      }
    } catch (e) {
      console.error("Error dismissing lead:", e);
      toast.error("An error occurred while dismissing lead.");
    }
  }

  async function handleRestoreLead(id) {
    try {
      // Find the lead to update
      const leadToUpdate = leads.find((l) => l.lead_id == id);
      if (!leadToUpdate) return;

      console.log("Restoring lead:", id);

      // Call API to update lead status back to Warm (Pending)
      // Send all required fields to preserve lead data
      const res = await fetch(`${BASE_URL}/api/update-lead/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          full_name: leadToUpdate.name,
          phone_number: leadToUpdate.phone,
          email: leadToUpdate.email,
          lead_status: "Hot",
          message: leadToUpdate.notes,
          website_url: leadToUpdate.website || "",
          country_code: leadToUpdate.country_code || "",
        }),
      });
      
      console.log("Restore API response status:", res.status);
      
      if (res.ok) {
        const result = await res.json();
        const restoredLead = {
          ...leadToUpdate,
          lead_id: result.lead?.lead_id?.toString() || id.toString(),
          name: result.lead?.full_name || leadToUpdate.name,
          company: result.lead?.website_url
            ? result.lead.website_url.replace(/^https?:\/\//, "").split("/")[0]
            : leadToUpdate.company || "",
          email: result.lead?.email || leadToUpdate.email,
          phone: result.lead?.phone_number || leadToUpdate.phone,
          status: "Lead",
          leadType: result.lead?.lead_status || "Hot",
          projectCategory: leadToUpdate.projectCategory,
          industry: leadToUpdate.industry || 1,
          website: result.lead?.website_url || leadToUpdate.website,
          notes: result.lead?.message || leadToUpdate.notes,
          country: result.lead?.country || leadToUpdate.country || "",
          country_code: result.lead?.country_code || leadToUpdate.country_code || "",
          isConverted: false,
        };

        // Update local state after successful API call
        setLeads((prev) => prev.map((l) => (l.lead_id == id ? restoredLead : l)));
        setClients((prev) => prev.map((c) => (c.lead_id == id ? restoredLead : c)));
        toast.success("Lead restored successfully.");
      } else {
        const errorData = await res.json();
        console.error("Failed to restore lead:", errorData);
        toast.error("Failed to restore lead. Please try again.");
      }
    } catch (e) {
      console.error("Error restoring lead:", e);
      toast.error("An error occurred while restoring lead.");
    }
  }

  async function handleEditLead(id, editData) {
    try {
      // Find the lead to update
      const leadToUpdate = leads.find((l) => l.lead_id == id);
      if (!leadToUpdate) return;

      // 1. Calculate the expected new state (Optimistic Update)
      const websiteValue =
        editData.website !== undefined && editData.website !== null
          ? editData.website
          : leadToUpdate.website || "";
      const newCompany = websiteValue
        ? websiteValue.replace(/^https?:\/\//, "").split("/")[0]
        : "";

      const optimisticLead = {
        ...leadToUpdate,
        name:
          editData.name !== undefined && editData.name !== null
            ? editData.name
            : leadToUpdate.name,
        company: editData.organisationName || newCompany,
        email:
          editData.email !== undefined && editData.email !== null
            ? editData.email
            : leadToUpdate.email,
        phone:
          editData.phone !== undefined && editData.phone !== null
            ? editData.phone
            : leadToUpdate.phone,
        leadType:
          editData.leadType !== undefined && editData.leadType !== null
            ? editData.leadType
            : leadToUpdate.leadType,
        isConverted:
          editData.leadType !== undefined
            ? editData.leadType === "Converted"
            : leadToUpdate.isConverted,
        projectCategory:
          editData.projectCategory !== undefined &&
          editData.projectCategory !== null
            ? editData.projectCategory
            : leadToUpdate.projectCategory || 1,
        website: websiteValue,
        source:
          editData.source !== undefined && editData.source !== null
            ? editData.source
            : leadToUpdate.source || "",
        service_type:
          editData.service_type !== undefined && editData.service_type !== null
            ? editData.service_type
            : leadToUpdate.service_type || "",
        lead_category:
          editData.lead_category !== undefined && editData.lead_category !== null
            ? editData.lead_category
            : leadToUpdate.lead_category || "",
        notes:
          editData.notes !== undefined && editData.notes !== null
            ? editData.notes
            : leadToUpdate.notes,
        country:
          editData.country !== undefined && editData.country !== null
            ? editData.country
            : leadToUpdate.country || "",
        state:
          editData.state !== undefined && editData.state !== null
            ? editData.state
            : leadToUpdate.state || "",
        currency:
          editData.currency !== undefined && editData.currency !== null
            ? editData.currency
            : leadToUpdate.currency || "",
        country_code: sanitizeDialCode(
          editData.countryCode !== undefined && editData.countryCode !== null
            ? editData.countryCode
            : leadToUpdate.country_code || ""
        ),
        organisationName:
          editData.organisationName !== undefined &&
          editData.organisationName !== null
            ? editData.organisationName
            : leadToUpdate.organisationName || "",
        clientStatus:
          editData.clientStatus !== undefined && editData.clientStatus !== null
            ? editData.clientStatus
            : leadToUpdate.clientStatus || "Active",
      };

      // 2. Update state immediately
      setLeads((prev) => prev.map((l) => (l.lead_id == id ? optimisticLead : l)));
      setClients((prev) => prev.map((c) => (c.lead_id == id ? optimisticLead : c)));

      // Call API to update the lead
      const res = await fetch(`${BASE_URL}/api/update-lead/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          full_name: optimisticLead.name,
          phone_number: optimisticLead.phone,
          email: optimisticLead.email,
          lead_status: optimisticLead.leadType,
          website_url: optimisticLead.website,
          country: optimisticLead.country,
          country_code: sanitizeDialCode(optimisticLead.country_code),
          source: optimisticLead.source,
          service_type: optimisticLead.service_type || null,
          lead_category: optimisticLead.lead_category || null,
          message: optimisticLead.notes,
        }),
      });

      // 3. If lead is already converted, sync the changes to the Client record too
      if (optimisticLead.isConverted) {
        const associatedClient = clients.find((c) => c.lead_id == id);
        if (associatedClient) {
          setClients((prev) =>
            prev.map((c) =>
              c.lead_id == id
                ? {
                    ...c,
                    name: optimisticLead.name,
                    client_name: optimisticLead.name,
                    company: optimisticLead.organisationName || optimisticLead.company || c.organisation_name,
                    organisation_name: optimisticLead.organisationName || optimisticLead.company || c.organisation_name,
                    country: optimisticLead.country || c.country,
                    state: optimisticLead.state || c.state,
                    currency: optimisticLead.currency || c.currency,
                    status: optimisticLead.clientStatus || c.status,
                    clientStatus: optimisticLead.clientStatus || c.clientStatus,
                  }
                : c
            )
          );
        }
      }

      // 4. Sync the changes back to the Enquiry record if one exists
      if (leadToUpdate.enquiry_id) {
        setEnquiries((prev) =>
          prev.map((e) =>
            e.id == leadToUpdate.enquiry_id
              ? {
                  ...e,
                  name: optimisticLead.name,
                  email: optimisticLead.email,
                  phone: optimisticLead.phone,
                  website: optimisticLead.website,
                  source: optimisticLead.source,
                  message: optimisticLead.notes,
                }
              : e
          )
        );
      }

      if (!res.ok) {
        // Rollback on failure
        setLeads((prev) => prev.map((l) => (l.lead_id == id ? leadToUpdate : l)));
        setClients((prev) => prev.map((c) => (c.lead_id == id ? leadToUpdate : c)));
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to update lead");
      }

      const updatedLeadData = await res.json();

      // Update with final data from API if necessary (e.g. IDs, timestamps)
      const finalLead = {
        ...optimisticLead,
        lead_id: updatedLeadData.lead?.lead_id?.toString() || id.toString(),
        name: updatedLeadData.lead?.full_name || optimisticLead.name,
        email: updatedLeadData.lead?.email || optimisticLead.email,
        phone: updatedLeadData.lead?.phone_number || optimisticLead.phone,
        leadType: updatedLeadData.lead?.lead_status || optimisticLead.leadType,
        isConverted: updatedLeadData.lead?.lead_status === "Converted",
        projectCategory: optimisticLead.projectCategory,
        industry: optimisticLead.industry,
        website: updatedLeadData.lead?.website_url || optimisticLead.website,
        notes: updatedLeadData.lead?.message || optimisticLead.notes,
        joinedDate: updatedLeadData.lead?.created_at
          ? updatedLeadData.lead.created_at.split("T")[0]
          : optimisticLead.joinedDate,
        lastContact: updatedLeadData.lead?.updated_at
          ? updatedLeadData.lead.updated_at.split("T")[0]
          : optimisticLead.lastContact,
        country: updatedLeadData.lead?.country || optimisticLead.country,
        country_code: updatedLeadData.lead?.country_code || optimisticLead.country_code,
        status:
          updatedLeadData.lead?.lead_status === "Dismissed"
            ? "Dismissed"
            : updatedLeadData.lead?.lead_status === "Converted"
              ? "Active"
              : "Lead",
      };

      setLeads((prev) => prev.map((l) => (l.lead_id == id ? finalLead : l)));
      setClients((prev) => prev.map((c) => (c.lead_id == id ? finalLead : c)));

      // Sync category to projects state: lead -> client -> project(s)
      const newCategoryNum = finalLead.projectCategory;
      if (newCategoryNum) {
        const associatedClient = clients.find((c) => c.lead_id == id);
        if (associatedClient) {
          setProjects((prev) =>
            prev.map((p) =>
              p.clientId == associatedClient.id
                ? { ...p, category: newCategoryNum }
                : p,
            ),
          );
        }
      }

      toast.success("Lead updated successfully!");
      return finalLead;
    } catch (error) {
      console.error("Error updating lead:", error);
      toast.error("Failed to update lead.");
      throw error;
    }
  }

  async function handleEditClient(clientId, data) {
    try {
      // 1. Find existing client to get lead_id and original data
      const clientToUpdate = clients.find((c) => c.id == clientId);
      if (!clientToUpdate) throw new Error("Client not found");

      const leadId = clientToUpdate.lead_id || clientToUpdate.id;

      // 2. Optimistic update for clients state
      const updatedClient = {
        ...clientToUpdate,
        name: data.name || clientToUpdate.name,
        company: data.organisationName || clientToUpdate.company,
        organisation_name: data.organisationName || clientToUpdate.organisation_name,
        email: data.email || clientToUpdate.email,
        phone: data.phone || clientToUpdate.phone,
        country: data.country || clientToUpdate.country,
        state: data.state || clientToUpdate.state,
        currency: data.currency || clientToUpdate.currency,
        clientStatus: data.clientStatus || clientToUpdate.clientStatus,
        status: data.clientStatus || clientToUpdate.status,
        projectCategory: data.projectCategory || clientToUpdate.projectCategory,
      };

      setClients((prev) => {
        console.log("Previous clients:", prev.length);
        console.log("Looking for clientId:", clientId, "type:", typeof clientId);
        
        // Debug: check if client exists
        const foundClient = prev.find((c) => {
          const match = c.id == clientId;
          if (match) {
            console.log("Found matching client:", c.id, c.name);
          }
          return match;
        });
        
        if (!foundClient) {
          console.warn("Client not found! This will cause an issue!");
          console.log("Available client IDs:", prev.map(c => ({ id: c.id, name: c.name })));
        }
        
        const newClients = prev.map((c) => {
          const isMatch = c.id == clientId;
          if (isMatch) {
            console.log("Updating client:", c.id, "-> updated");
          }
          return isMatch ? updatedClient : c;
        });
        
        console.log("New clients count:", newClients.length);
        return newClients;
      });

      // 3. Update Client state (already updated above)

      // 4. Update Lead Table (email, phone, notes if any)
      // Only call if these fields are provided or we want to keep them in sync
      const leadPayload = {
        full_name: data.name || updatedClient.name,
        phone_number: data.phone || updatedClient.phone,
        email: data.email || updatedClient.email,
        country: data.country || updatedClient.country,
        lead_status: "Converted", // Keep status as converted
      };

      const leadRes = await fetch(`${BASE_URL}/api/update-lead/${leadId}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(leadPayload),
      });

      if (!leadRes.ok) {
        console.warn("Failed to update lead table, but client table was updated.");
      }

      toast.success("Client updated successfully!");
      
      // Refresh data from server to ensure consistency and prevent duplicates
      await refreshClients();
      await refreshLeads();
      
      return { success: true };
    } catch (error) {
      console.error("Error editing client:", error);
      toast.error("Failed to update client: " + error.message);
      // Refresh data to rollback optimistic update if needed
      return { success: false };
    }
  }

  async function handleAddProject(data) {
    try {
      const newProjectId = `proj_${Date.now()}`;
      const newProject = {
        id: newProjectId,
        name: data.name,
        projectName: data.name,
        description: data.description || "",
        status: data.projectStatus || "In Progress",
        category: data.projectCategory || data.category || 1,
        projectCategory: data.projectCategory || data.category || 1,
        priority: data.projectPriority || "High",
        budget: parseInt(data.budget) || 0,
        onboardingDate: data.onboardingDate || new Date().toISOString().split("T")[0],
        deadline: data.deadline || "",
        scopeDocument: typeof data.scopeDocument === "string" ? data.scopeDocument : (data.scopeDocument?.name || null),
        clientId: data.clientId ? data.clientId.toString() : "",
        lead_id: data.lead_id?.toString(),
        createdByName: "User",
        progress: 0,
        source: "hr_portal",
      };

      setProjects([newProject, ...projects]);
      toast.success("Project added successfully!");

      // Call HR Portal API to sync project
      const clientObj = clients.find((c) => c.id == data.clientId);
      const clientName = clientObj ? (clientObj.name || clientObj.company) : "Client Name";
      syncProjectToHrPortal({
        name: data.name,
        client: clientName,
        type: data.projectType || CATEGORY_MAP[data.projectCategory] || CATEGORY_MAP[data.category] || "Tech",
        status: data.projectStatus || "In Progress",
        priority: data.projectPriority || "High",
        start_date: data.onboardingDate || new Date().toISOString().split("T")[0],
        project_deadline: data.deadline || "",
        description: data.description || "",
        created_by: 1,
        scopeDocument: data.scopeDocument,
      })
        .then((projectSyncRes) => {
          if (projectSyncRes?.ok) {
            const syncedProjectId =
              projectSyncRes.data?.data?.id ??
              projectSyncRes.data?.project?.id ??
              projectSyncRes.data?.id ??
              projectSyncRes.data?.project_id ??
              null;

            saveProjectBudget({
              client_id: data.clientId ? Number(data.clientId) || null : null,
              project_id: syncedProjectId,
              currency_type: data.currency || clientObj?.currency || "INR",
              project_budget: parseFloat(data.budget) || 0,
              lead_id: data.lead_id ? Number(data.lead_id) || null : null,
              scopeDocument: data.scopeDocument,
            }).catch((err) => {
              console.error("Failed to save project details:", err);
            });
          }
        })
        .catch((err) => {
          console.error("Failed to sync project to HR Portal:", err);
        });

      return newProject;
    } catch (err) {
      console.error("Error adding project:", err);
      toast.error("An error occurred while adding project.");
      return null;
    }
  }

  function handleProjectSelect(project) {
    navigate(`/projects/${project.id}`);
  }

  async function handleUpdateProject(updated) {
    try {
      const updatedProject = {
        ...updated,
        id: updated.id.toString(),
        name: updated.name,
        projectName: updated.name,
        description: updated.description,
        status: updated.status,
        category: updated.category || 1,
        projectCategory: updated.category || 1,
        priority: updated.priority,
        budget: updated.budget,
        onboardingDate: updated.onboardingDate,
        deadline: updated.deadline,
        scopeDocument: updated.scopeDocument || null,
        createdByName: updated.createdByName || null,
      };
      setProjects((prev) => prev.map((p) => (p.id == updated.id ? updatedProject : p)));

      // Sync category to leads and clients state: project -> client -> lead
      const newCategoryNum = parseInt(updatedProject.category || 1, 10);
      const associatedClient = clients.find((c) => c.id == updated.clientId);
      if (associatedClient && associatedClient.lead_id) {
        const leadId = associatedClient.lead_id;
        setLeads((prev) =>
          prev.map((l) =>
            l.lead_id == leadId
              ? { ...l, projectCategory: newCategoryNum, industry: newCategoryNum }
              : l,
          ),
        );
        setClients((prev) =>
          prev.map((c) =>
            c.lead_id == leadId
              ? { ...c, projectCategory: newCategoryNum, industry: newCategoryNum }
              : c,
          ),
        );
      }

      toast.success("Project updated successfully!");
    } catch (err) {
      console.error("Error updating project:", err);
      toast.error("An error occurred while updating project.");
    }
  }

  function handleAddActivity(data) {
    setActivities([{ id: `a-${Date.now()}`, ...data }, ...activities]);
  }

  async function handleAddFollowUp(data) {
    try {
      const res = await fetch(`${BASE_URL}/api/add-followup`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
      });

      if (res.ok) {
        const result = await res.json();
        setFollowUps((prev) => [result.followup, ...prev]);
        toast.success("Follow-up added successfully!");
      } else {
        console.error("Failed to add follow-up:", await res.json());
        toast.error("Failed to add follow-up.");
      }
    } catch (err) {
      console.error("Error adding follow-up:", err);
      toast.error("An error occurred while adding follow-up.");
    }
  }

  async function handleEditFollowUp(updated) {
    try {
      const res = await fetch(`${BASE_URL}/api/update-followup/${updated.id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(updated),
      });

      if (res.ok) {
        const result = await res.json();
        const updatedFollowup = {
          ...updated,
          status: updated.followup_status?.toLowerCase() || "pending",
          dueDate: updated.followup_date,
        };
        setFollowUps((prev) =>
          prev.map((f) => (f.id == updated.id ? updatedFollowup : f)),
        );
        toast.success("Follow-up updated successfully!");
      } else {
        console.error("Failed to update follow-up:", await res.json());
        toast.error("Failed to update follow-up.");
      }
    } catch (err) {
      console.error("Error updating follow-up:", err);
      toast.error("An error occurred while updating follow-up.");
    }
  }

  async function handleDeleteFollowUp(id) {
    try {
      const res = await fetch(`${BASE_URL}/api/delete-followup/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        setFollowUps((prev) => prev.filter((f) => f.id != id));
        toast.success("Follow-up deleted successfully!");
      } else {
        console.error("Failed to delete follow-up:", await res.json());
        toast.error("Failed to delete follow-up.");
      }
    } catch (err) {
      console.error("Error deleting follow-up:", err);
      toast.error("An error occurred while deleting follow-up.");
    }
  }

  async function handleToggleFollowUpStatus(
    id,
    brief = "",
    completed_at = "",
    completed_by = "",
  ) {
    try {
      const followUp = followUps.find((f) => f.id == id);
      if (!followUp) return;

      const nextStatus =
        followUp.status === "completed" ? "pending" : "completed";
      const res = await fetch(`${BASE_URL}/api/toggle-followup-status/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          status: nextStatus,
          brief,
          completed_at,
          completed_by,
        }),
      });

      if (res.ok) {
        setFollowUps((prev) =>
          prev.map((f) =>
            f.id == id
              ? {
                  ...f,
                  status: nextStatus,
                  followup_status: nextStatus,
                  follow_brief: brief,
                  completed_at: completed_at,
                  completed_by: completed_by,
                }
              : f,
          ),
        );
        toast.success(`Follow-up marked as ${nextStatus}!`);
      } else {
        console.error("Failed to toggle follow-up status:", await res.json());
        toast.error("Failed to toggle follow-up status.");
      }
    } catch (err) {
      console.error("Error toggling follow-up status:", err);
      toast.error("An error occurred while toggling follow-up status.");
    }
  }

  // Enquiry handlers


  function handleUpdateEnquiry(updated) {
    setEnquiries((prev) =>
      prev.map((e) => (e.id == updated.id ? { ...e, ...updated } : e)),
    );
  }

  async function handleEditEnquiry(updatedData) {
    try {
      const res = await fetch(`${BASE_URL}/api/update-enquiry/${updatedData.id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          full_name: updatedData.name,
          email: updatedData.email?.trim() || null,
          phone_number: updatedData.phone,
          country_code: updatedData.countryCode || null,
          service_type: updatedData.service_type || null,
          website_url: updatedData.website,
          source: updatedData.source,
          message: updatedData.message,
          ...(updatedData.holdReason !== undefined ? { remarks: updatedData.holdReason } : {}),
        }),
      });

      if (res.ok) {
        const result = await res.json();
        const updatedEnquiry = {
          id: result.enquiry.enquiry_id,
          name: result.enquiry.full_name,
          email: result.enquiry.email || "",
          phone: result.enquiry.phone_number,
          service_type: result.enquiry.service_type || "",
          website: result.enquiry.website_url,
          source: result.enquiry.source || "",
          message: result.enquiry.message,
          status: result.enquiry.status.toLowerCase(),
          date: result.enquiry.created_at,
          remarks: result.enquiry.remarks || "",
          holdReason: result.enquiry.remarks || "",
          createdByName: result.enquiry.created_by_name || null,
          updatedByName: result.enquiry.updated_by_name || null,
        };

        setEnquiries((prev) =>
          prev.map((e) => (e.id == updatedEnquiry.id ? updatedEnquiry : e))
        );

        // Sync leads and clients state to ensure any linked entities reflect the updated enquiry details
        await refreshLeads();
        await refreshClients();

        toast.success("Enquiry updated successfully!");
        return true;
      } else {
        const errorData = await res.json();
        toast.error(errorData.message || "Failed to update enquiry.");
        return false;
      }
    } catch (err) {
      console.error("Error editing enquiry:", err);
      toast.error("An error occurred while editing enquiry.");
      return false;
    }
  }

  function handleAddEnquiry(data) {
    setEnquiries([
      {
        id: `e-${Date.now()}`,
        ...data,
        date: new Date().toISOString(),
        status: "new",
      },
      ...enquiries,
    ]);
  }

  async function handleMarkNotificationRead(enquiryId) {
    try {
      const res = await fetch(`${BASE_URL}/api/update-enquiry-status/${enquiryId}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: "Read" }),
      });

      if (res.ok) {
        setEnquiries((prev) =>
          prev.map((e) => (e.id == enquiryId && e.status === "new" ? { ...e, status: "read" } : e))
        );
      }
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  }

  async function handleClearNotifications() {
    const newEnquiries = enquiries.filter(e => e.status === "new");
    if (newEnquiries.length === 0) return;

    try {
      const responses = await Promise.all(
        newEnquiries.map(e => 
          fetch(`${BASE_URL}/api/update-enquiry-status/${e.id}`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify({ status: "Read" })
          })
        )
      );

      if (responses.some(res => !res.ok)) {
        throw new Error("Failed to update one or more notifications");
      }
      
      setEnquiries((prev) =>
        prev.map((e) => (e.status === "new" ? { ...e, status: "read" } : e)),
      );
      toast.success("All notifications marked as read");
    } catch (err) {
      console.error("Failed to clear notifications:", err);
      toast.error("Failed to clear notifications");
    }
  }

  // AI Model handlers
  async function handleAddAiModel(model) {
    try {
      const res = await fetch(`${BASE_URL}/api/ai-models`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(model),
      });
      if (res.ok) {
        const data = await res.json();
        setAiModels([...aiModels, { ...model, aimodel_id: data.aimodel_id }]);
        toast.success("AI model added successfully!");
      } else {
        toast.error("Failed to add AI model.");
      }
    } catch (e) {
      console.log("Failed to add AI model");
      toast.error("An error occurred while adding AI model.");
    }
  }

  async function handleUpdateAiModel(updated) {
    try {
      const res = await fetch(`${BASE_URL}/api/ai-models/${updated.aimodel_id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setAiModels(aiModels.map((m) => (m.aimodel_id == updated.aimodel_id ? updated : m)));
        toast.success("AI model updated successfully!");
      } else {
        toast.error("Failed to update AI model.");
      }
    } catch (e) {
      console.log("Failed to update AI model");
      toast.error("An error occurred while updating AI model.");
    }
  }

  async function handleDeleteAiModel(id) {
    try {
      const res = await fetch(`${BASE_URL}/api/ai-models/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setAiModels(aiModels.filter((m) => m.aimodel_id != id));
        toast.success("AI model deleted successfully!");
      } else {
        toast.error("Failed to delete AI model.");
      }
    } catch (e) {
      console.log("Failed to delete AI model");
      toast.error("An error occurred while deleting AI model.");
    }
  }

  async function handleAddEnquiry(data) {
    try {
      const res = await fetch(`${BASE_URL}/api/add-enquiry`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          full_name: data.name,
          email: data.email?.trim() || null,
          phone_number: data.phone,
          country_code: data.countryCode || null,
          service_type: data.service_type || null,
          website_url: data.website,
          source: data.source,
          message: data.message,
          status: "New"
        }),
      });

      if (res.ok) {
        const result = await res.json();
        const newEnquiry = {
          id: result.enquiry.enquiry_id,
          name: result.enquiry.full_name,
          email: result.enquiry.email || "",
          phone: result.enquiry.phone_number,
          service_type: result.enquiry.service_type || "",
          website: result.enquiry.website_url,
          source: result.enquiry.source || "",
          message: result.enquiry.message,
          status: result.enquiry.status.toLowerCase(),
          date: result.enquiry.created_at,
          remarks: result.enquiry.remarks || "",
          createdByName: result.enquiry.created_by_name || null,
          updatedByName: result.enquiry.updated_by_name || null,
        };
        setEnquiries((prev) => [newEnquiry, ...prev]);
        toast.success("Enquiry added successfully!");
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.message || "Failed to add enquiry.");
      }
    } catch (err) {
      console.error("Error adding enquiry:", err);
      toast.error("An error occurred.");
    }
  }

  async function handleUpdateEnquiryStatus(id, status, remarks, message) {
    let actualId = id;
    let actualStatus = status;
    let actualRemarks = remarks;
    let actualMessage = message;

    // Handle object argument from some components
    if (typeof id === 'object' && id !== null) {
      if (id.status === undefined) {
        // Handle non-status updates (like aiAnalysis) locally
        return handleUpdateEnquiry(id);
      }
      actualId = id.id;
      actualStatus = id.status;
      actualRemarks = id.holdReason || id.remarks || "";
    }

    try {
      const res = await fetch(`${BASE_URL}/api/update-enquiry-status/${actualId}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: actualStatus, remarks: actualRemarks, message: actualMessage }),
      });

      if (res.ok) {
        // If status was 'converted' and now it's not, we need to remove the lead from state
        const prevEnquiry = enquiries.find(e => e.id == actualId);
        if (prevEnquiry?.status === 'converted' && actualStatus.toLowerCase() !== 'converted') {
            setLeads(prev => prev.filter(l => l.enquiry_id != actualId));
            setClients(prev => prev.filter(c => c.enquiry_id != actualId));
        }

        setEnquiries((prev) =>
          prev.map((e) => (e.id == actualId ? { ...e, status: actualStatus.toLowerCase(), remarks: actualRemarks, holdReason: actualRemarks, message: actualMessage !== undefined ? actualMessage : e.message } : e))
        );
        toast.success(`Enquiry marked as ${actualStatus}!`);
      } else {
        toast.error("Failed to update enquiry status.");
      }
    } catch (err) {
      console.error("Error updating enquiry:", err);
      toast.error("An error occurred.");
    }
  }

  async function handleDeleteEnquiry(id) {
    try {
      const res = await fetch(`${BASE_URL}/api/delete-enquiry/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        setEnquiries((prev) => prev.filter((e) => e.id != id));
        setLeads((prev) => prev.filter((l) => l.enquiry_id != id));
        setClients((prev) => prev.filter((c) => c.enquiry_id != id));
        toast.success("Enquiry deleted successfully!");
      } else {
        toast.error("Failed to delete enquiry.");
      }
    } catch (err) {
      console.error("Error deleting enquiry:", err);
      toast.error("An error occurred.");
    }
  }

  async function handleDeleteSelectedEnquiries(ids) {
    if (!Array.isArray(ids) || ids.length === 0) return;
    try {
      const results = await Promise.all(
        ids.map(async (id) => {
          const res = await fetch(`${BASE_URL}/api/delete-enquiry/${id}`, {
            method: "DELETE",
            headers: getAuthHeaders(),
          });
          return res.ok ? id : null;
        })
      );

      const deletedIds = results.filter((id) => id !== null);
      if (deletedIds.length > 0) {
        const deletedSet = new Set(deletedIds.map(String));
        setEnquiries((prev) => prev.filter((e) => !deletedSet.has(String(e.id))));
        setLeads((prev) => prev.filter((l) => !deletedSet.has(String(l.enquiry_id))));
        setClients((prev) => prev.filter((c) => !deletedSet.has(String(c.enquiry_id))));
        toast.success(
          deletedIds.length === 1
            ? "Enquiry deleted successfully!"
            : `${deletedIds.length} enquiries deleted successfully!`
        );
      }
      if (deletedIds.length < ids.length) {
        toast.error(`Failed to delete ${ids.length - deletedIds.length} enquiry(s).`);
      }
    } catch (err) {
      console.error("Error deleting selected enquiries:", err);
      toast.error("An error occurred while deleting enquiries.");
    }
  }

  async function handleRestoreSelectedEnquiries(ids) {
    if (!Array.isArray(ids) || ids.length === 0) return;
    try {
      const results = await Promise.all(
        ids.map(async (id) => {
          const res = await fetch(`${BASE_URL}/api/update-enquiry-status/${id}`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify({ status: "New", remarks: "" }),
          });
          return res.ok ? id : null;
        })
      );

      const restoredIds = results.filter((id) => id !== null);
      if (restoredIds.length > 0) {
        const restoredSet = new Set(restoredIds.map(String));
        setEnquiries((prev) =>
          prev.map((e) =>
            restoredSet.has(String(e.id))
              ? { ...e, status: "new", remarks: "", holdReason: "" }
              : e
          )
        );
        toast.success(
          restoredIds.length === 1
            ? "Enquiry restored to Inbox!"
            : `${restoredIds.length} enquiries restored to Inbox!`
        );
      }
      if (restoredIds.length < ids.length) {
        toast.error(`Failed to restore ${ids.length - restoredIds.length} enquiry(s).`);
      }
    } catch (err) {
      console.error("Error restoring selected enquiries:", err);
      toast.error("An error occurred while restoring enquiries.");
    }
  }

  async function handlePromoteEnquiry(leadData, enquiryUuid) {
    try {
      // Find enquiry by UUID if possible, or use the one from state
      const enquiry = enquiries.find(e => e.uuid === enquiryUuid || e.id == enquiryUuid);
      
      // Pass enquiry_id to handleAddClient
      const leadDataWithEnquiry = { ...leadData, enquiry_id: enquiry?.id };
      
      const newLead = await handleAddClient(leadDataWithEnquiry);
      if (newLead && enquiry) {
        await handleUpdateEnquiryStatus(enquiry.id, "Converted");
      } else if (newLead && enquiryUuid) {
        await handleUpdateEnquiryStatus(enquiryUuid, "Converted");
      }
    } catch (err) {
      console.error("Error promoting enquiry:", err);
    }
  }

  async function handleDeleteProject(id) {
    try {
      setProjects((prev) => prev.filter((p) => (p.project_id || p.id) != id));
      toast.success("Project deleted successfully!");
    } catch (err) {
      console.error("Error deleting project:", err);
      toast.error("An error occurred.");
    }
  }

  // Common props for FollowUpList routes
  const followUpProps = {
    followUps,
    clients,
    leads,
    loading: followUpsLoading,
    onToggleStatus: handleToggleFollowUpStatus,
    onAddFollowUp: handleAddFollowUp,
    onEditFollowUp: handleEditFollowUp,
    onDeleteFollowUp: handleDeleteFollowUp,
    onSelectClient: handleClientSelect,
    onNavigate: (tab) => navigate(`/${tab}`),
    projects: projects,
  };
  const isSuperAdmin = JSON.parse(localStorage.getItem("user") || "{}")?.role === 'Super Admin';

  if (isLoggedIn && showPortalPopup && isSuperAdmin) {
    return (
      <PortalSelectionModal
        isOpen={showPortalPopup}
        onClose={() => {
          setShowPortalPopup(false);
          sessionStorage.removeItem("justLoggedIn");
        }}
        onCancel={() => {
          setShowPortalPopup(false);
          sessionStorage.removeItem("justLoggedIn");
          handleLogout();
        }}
      />
    );
  }

  return (
    <>
      {isLoggedIn && <HelpBot onEnquiryCreated={refreshEnquiries} enquiries={enquiries} />}
      {isLoggedIn && <NotificationManager followUps={followUps} userRole={JSON.parse(localStorage.getItem("user") || "{}")?.role} />}
      <Routes>
        <Route
        path="/login"
        element={
          isLoggedIn ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <LoginPage onLogin={handleLogin} />
          )
        }
      />



      <Route
        element={
          isLoggedIn ? (
            <Layout
              onLogout={handleLogout}
              enquiries={enquiries}
              followUps={followUps}
              clients={clients}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route
          path="/dashboard"
          element={
            <Dashboard
              followUps={followUps}
              clients={clients}
              leads={leads}
              projects={projects}
              enquiries={enquiries}
              aiModels={aiModels}
              loading={leadsLoading || clientsLoading || followUpsLoading || projectsLoading}
              onSelectFollowUp={handleClientSelect}
              onViewAllFollowUps={() => navigate("/followups")}
              onNavigate={(tab) => navigate(`/${tab}`)}
              onMarkNotificationRead={handleMarkNotificationRead}
              onClearNotifications={handleClearNotifications}
              onAddEnquiry={handleAddEnquiry}
              onAddLead={handleAddClient}
            />
          }
        />

        <Route
          path="/enquiries"
          element={
            <EnquiryList
              enquiries={enquiries}
              aiModels={aiModels}
              onPromote={handlePromoteEnquiry}
              onDismiss={(id) => handleUpdateEnquiryStatus(id, "Dismissed")}
              onHold={(id) => handleUpdateEnquiryStatus(id, "Hold")}
              onRestore={(id) => handleUpdateEnquiryStatus(id, "New", "")}
              onDelete={handleDeleteEnquiry}
              onDeleteSelected={handleDeleteSelectedEnquiries}
              onRestoreSelected={handleRestoreSelectedEnquiries}
              onUpdate={handleUpdateEnquiryStatus}
              onAdd={handleAddEnquiry}
              onEdit={handleEditEnquiry}
            />
          }
        />

        <Route
          path="/followups"
          element={<FollowUpList {...followUpProps} typeFilter="All" />}
        />
        <Route
          path="/followups-clients"
          element={<FollowUpList {...followUpProps} typeFilter="Active" />}
        />
        <Route
          path="/followups-leads"
          element={<FollowUpList {...followUpProps} typeFilter="Lead" />}
        />

        <Route
          path="/leads"
          element={
            <LeadList
              leads={leads}
              clients={clients}
              loading={leadsLoading}
              onSelectLead={handleClientSelect}
              onAddFollowUp={handleAddFollowUp}
              onDeleteLead={handleDeleteLead}
              onOnboardLead={handleOnboardClient}
              onDismissLead={handleDismissLead}
              onRestoreLead={handleRestoreLead}
              onAddLead={handleAddClient}
              onUpdateConvertedLead={handleUpdateConvertedLead}
              onAddActivity={handleAddActivity}
              onEditLead={handleEditLead}
              allLeads={leads}
            />
          }
        />

        <Route
          path="/clients"
          element={
            <ClientList
              clients={clients.filter((c) => c.isClient)}
              loading={clientsLoading}
              onSelectClient={handleClientSelect}
              onDeleteClient={handleDeleteClient}
              onAddClient={handleAddClient}
              onUpdateClient={handleEditClient}
              allClients={clients}
              onRefreshClients={refreshClients}
            />
          }
        />

        <Route
          path="/projects"
          element={
            <ProjectBoard
              projects={projects}
              loading={projectsLoading}
              clients={clients}
              onAddClient={handleAddClient}
              onAddProject={handleAddProject}
              onUpdateProject={handleUpdateProject}
              onSelectProject={handleProjectSelect}
              onDeleteProject={handleDeleteProject}
              onRefreshProjects={refreshProjects}
            />
          }
        />

        <Route
          path="/addons"
          element={<AddOnsPage />}
        />

        <Route
          path="/settings"
          element={
            <Settings
              aiModels={aiModels}
              onAddAiModel={handleAddAiModel}
              onUpdateAiModel={handleUpdateAiModel}
              onDeleteAiModel={handleDeleteAiModel}
            />
          }
        />

        <Route
          path="/employee-analytics"
          element={
            <EmployeeAnalytics
              enquiries={enquiries}
              leads={leads}
              clients={clients}
              projects={projects}
              followUps={followUps}
            />
          }
        />

        <Route
          path="/clients/:id"
          element={
            <ClientDetailWrapper
              clients={clients}
              allClients={clients}
              leads={leads}
              type="clients"
              activities={activities}
              followUps={followUps}
              onUpdateClient={handleUpdateClient}
              onAddActivity={handleAddActivity}
              onAddFollowUp={handleAddFollowUp} // Added this
              onSelectProject={handleProjectSelect}
              projects={projects}
              loading={clientsLoading}
              onDismissLead={handleDismissLead}
              onRestoreLead={handleRestoreLead}
              onToggleStatus={handleToggleFollowUpStatus}
              onOnboardClient={handleOnboardClient}
              onDeleteFollowUp={handleDeleteFollowUp}
            />
          }
        />

        <Route
          path="/leads/:id"
          element={
            <ClientDetailWrapper
              clients={leads}
              allClients={clients}
              leads={leads}
              type="leads"
              activities={activities}
              followUps={followUps}
              onUpdateClient={handleEditLead}
              onAddActivity={handleAddActivity}
              onAddFollowUp={handleAddFollowUp} // Added this
              onSelectProject={handleProjectSelect}
              projects={projects}
              loading={leadsLoading}
              onDismissLead={handleDismissLead}
              onRestoreLead={handleRestoreLead}
              onToggleStatus={handleToggleFollowUpStatus}
              onOnboardClient={handleOnboardClient}
              onDeleteFollowUp={handleDeleteFollowUp}
            />
          }
        />

        <Route
          path="/projects/:id"
          element={
            <ProjectOverviewWrapper
              projects={projects}
              clients={clients}
              leads={leads}
              followUps={followUps}
              activities={activities}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
              onAddActivity={handleAddActivity}
              onAddFollowUp={handleAddFollowUp}
              loading={projectsLoading || clientsLoading || leadsLoading}
              onToggleStatus={handleToggleFollowUpStatus}
              onSelectClient={handleClientSelect}
            />
          }
        />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Toaster 
        position="top-right" 
        containerStyle={{
          zIndex: 9999999,
        }}
      />
      <AppRoutes />
    </HashRouter>
  );
}
