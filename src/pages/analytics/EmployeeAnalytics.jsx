import React, { useState, useEffect } from "react";
import { Users, UserPlus, Inbox, FolderKanban, BellRing, ArrowUpRight, TrendingUp, Filter, AlertCircle, CheckCircle2, ChevronDown } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { toast } from "react-hot-toast";
import { BASE_URL } from "../../constants/config";
import { getAuthHeaders } from "../../utils/auth";

// Reusable StatCard (Similar to Dashboard)
function StatCard({ title, value, trend, trendUp, badge, icon, description, delay = 0, colorClass, data, strokeColor, onClick, infoTooltip }) {
  const colorMap = {
    blue: { bg: "bg-blue-50", text: "text-blue-500", badgeBg: "bg-blue-50", badgeText: "text-blue-600" },
    teal: { bg: "bg-[#F0FDF4]", text: "text-[#16A34A]", badgeBg: "bg-[#DCFCE7]", badgeText: "text-[#16A34A]" },
    purple: { bg: "bg-purple-50", text: "text-purple-500", badgeBg: "bg-[#F3E8FF]", badgeText: "text-[#9333EA]" },
    orange: { bg: "bg-orange-50", text: "text-orange-500", badgeBg: "bg-[#FFEDD5]", badgeText: "text-[#EA580C]" },
    red: { bg: "bg-red-50", text: "text-red-500", badgeBg: "bg-red-100", badgeText: "text-red-600" },
  };
  const colors = colorMap[colorClass] || colorMap.blue;

  return (
    <div
      onClick={onClick}
      className={`bg-[#FFFFFF] p-4 sm:p-5 rounded-2xl shadow-[0_6px_28px_rgba(24,37,77,0.08)] border border-slate-200 hover:-translate-y-1 hover:shadow-md transition-all duration-300 relative animate-fade-in-up flex flex-col justify-between hover:z-[60] ${onClick ? "cursor-pointer" : ""}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-full ${colors.bg} ${colors.text}`}>
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-slate-500 text-xs font-semibold">{title}</h3>
            </div>
            <p className="text-2xl font-bold text-[#18254D] mt-0.5 leading-none">{value}</p>
          </div>
        </div>
        {badge && (
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${colors.badgeBg} ${colors.badgeText}`}>
            {badge}
          </span>
        )}
      </div>

      <div className="flex justify-between items-end mt-2">
        <div className="flex items-center gap-1">
          {trend ? (
            <span className={`text-[11px] font-bold flex items-center gap-0.5 ${trendUp ? "text-[#16A34A]" : "text-slate-400"}`}>
              {trend} {trendUp && <ArrowUpRight size={14} />}
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-slate-400">
              No change
            </span>
          )}
        </div>

        <div className="w-16 h-8">
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <LineChart data={data}>
              <Line type="monotone" dataKey="value" stroke={strokeColor} strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function EmployeeAnalytics({ enquiries = [], leads = [], clients = [], projects = [], followUps = [] }) {
  const [employees, setEmployees] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("All");
  const [selectedEmployeeType, setSelectedEmployeeType] = useState("All Types");
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);
  const [isEmployeeDropdownOpen, setIsEmployeeDropdownOpen] = useState(false);
  const [isEmployeeTypeDropdownOpen, setIsEmployeeTypeDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${BASE_URL}/api/admin-users`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        const usersList = Array.isArray(data) ? data : (data.users || []);
        // Only show BDM and Managers for analytics
        const validRoles = usersList.filter(e => e.role === "BDM" || e.role === "Manager");
        setEmployees(validRoles);
        if (validRoles.length > 0) {
          setSelectedId(validRoles[0].admin_id.toString());
        }
      } else {
        toast.error("Failed to fetch employees");
      }
    } catch (e) {
      console.error(e);
      toast.error("Error loading employees");
    } finally {
      setLoading(false);
    }
  };

  // Helper to generate sparkline data from an array based on created_at or date field
  const generateChartData = (items, dateField) => {
    const counts = {};
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      counts[d.toISOString().split('T')[0]] = 0;
    }
    
    items.forEach(item => {
      const itemDateStr = item[dateField] || item.created_at || item.joinedDate || item.date;
      if (itemDateStr) {
        const d = new Date(itemDateStr).toISOString().split('T')[0];
        if (counts[d] !== undefined) {
          counts[d]++;
        }
      }
    });

    return Object.keys(counts).sort().map(key => ({ name: key, value: counts[key] }));
  };

  // Month filtering helper
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const checkMonth = (dateStr) => {
    if (selectedMonth === "All") return true;
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return months[d.getMonth()] === selectedMonth;
  };

  const selectedEmployee = employees.find(e => e.admin_id.toString() === selectedId);

  // Filter data based on selected employee and month
  const filteredEnquiries = selectedId ? enquiries.filter(e => {
    return e.createdByName === selectedEmployee?.name && checkMonth(e.date || e.created_at);
  }) : [];

  const filteredLeads = selectedId ? leads.filter(l => l.createdByName === selectedEmployee?.name && checkMonth(l.joinedDate || l.created_at)) : [];
  const filteredClients = selectedId ? clients.filter(c => c.isClient && c.createdByName === selectedEmployee?.name && checkMonth(c.joinedDate || c.created_at)) : [];
  const filteredProjects = selectedId ? projects.filter(p => p.createdByName === selectedEmployee?.name && checkMonth(p.created_at || p.updatedAt)) : [];
  
  // FollowUps
  const filteredFollowUps = selectedId ? followUps.filter(f => f.created_by_name === selectedEmployee?.name && checkMonth(f.created_at)) : [];

  // Chart data
  const leadsChart = generateChartData(filteredLeads, 'joinedDate');
  const enqChart = generateChartData(filteredEnquiries, 'date');
  const clientsChart = generateChartData(filteredClients, 'joinedDate');
  const projectsChart = generateChartData(filteredProjects, 'created_at'); // App.jsx has updatedAt, not created_at directly. Fallback is handled.
  
  if (loading) {
    return (
      <div className="flex h-[calc(100vh-120px)] items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col gap-6 animate-fade-in pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Employee Analytics</h1>
          <p className="text-slate-500 text-sm mt-1">Review performance metrics for individual team members.</p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Employee Type Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setIsEmployeeTypeDropdownOpen(!isEmployeeTypeDropdownOpen);
                setIsEmployeeDropdownOpen(false);
                setIsMonthDropdownOpen(false);
              }}
              className="flex items-center justify-between gap-2 px-3 py-1.5 bg-white border border-slate-200/70 rounded-xl text-[12px] font-semibold text-[#18254D] hover:bg-slate-50 hover:border-slate-300 transition-all min-w-[120px] shadow-sm active:scale-[0.98] outline-none group"
            >
              <span className="truncate flex items-center gap-1.5">
                <Users size={14} className="text-slate-400" />
                {selectedEmployeeType}
              </span>
              <ChevronDown
                size={14}
                strokeWidth={2.5}
                className={`transition-transform duration-300 text-slate-500 ${isEmployeeTypeDropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isEmployeeTypeDropdownOpen && (
              <div className="absolute top-full right-0 mt-2 bg-white border border-slate-100/85 rounded-2xl shadow-[0_12px_30px_-6px_rgba(24,37,77,0.12)] overflow-hidden z-[90] animate-pop origin-top w-40 max-h-60 overflow-y-auto no-scrollbar">
                {["All Types", "Manager", "BDM"].map(type => (
                  <button
                    key={type}
                    onClick={() => {
                      setSelectedEmployeeType(type);
                      setIsEmployeeTypeDropdownOpen(false);
                      // If the currently selected employee is not of the new type, we might want to clear it, but let's keep it simple for now
                      if (type !== "All Types" && selectedEmployee && selectedEmployee.role !== type) {
                         setSelectedId("");
                      }
                    }}
                    className={`w-full text-left px-4 py-2 text-[12px] font-medium transition-colors ${selectedEmployeeType === type
                      ? "bg-[#18254D] text-white"
                      : "text-[#18254D] hover:bg-slate-50"
                      }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Employee Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setIsEmployeeDropdownOpen(!isEmployeeDropdownOpen);
                setIsEmployeeTypeDropdownOpen(false);
                setIsMonthDropdownOpen(false);
              }}
              className="flex items-center justify-between gap-2 px-3 py-1.5 bg-white border border-slate-200/70 rounded-xl text-[12px] font-semibold text-[#18254D] hover:bg-slate-50 hover:border-slate-300 transition-all min-w-[160px] shadow-sm active:scale-[0.98] outline-none group"
            >
              <span className="truncate flex items-center gap-1.5">
                <Filter size={14} className="text-slate-400" />
                {selectedEmployee ? `${selectedEmployee.name} (${selectedEmployee.role})` : "Select Employee"}
              </span>
              <ChevronDown
                size={14}
                strokeWidth={2.5}
                className={`transition-transform duration-300 text-slate-500 ${isEmployeeDropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isEmployeeDropdownOpen && (
              <div className="absolute top-full right-0 mt-2 bg-white border border-slate-100/85 rounded-2xl shadow-[0_12px_30px_-6px_rgba(24,37,77,0.12)] overflow-hidden z-[90] animate-pop origin-top w-56 max-h-60 overflow-y-auto no-scrollbar">
                {employees.filter(e => selectedEmployeeType === "All Types" || e.role === selectedEmployeeType).map(e => (
                  <button
                    key={e.admin_id}
                    onClick={() => {
                      setSelectedId(e.admin_id.toString());
                      setIsEmployeeDropdownOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-[12px] font-medium transition-colors ${selectedId === e.admin_id.toString()
                      ? "bg-[#18254D] text-white"
                      : "text-[#18254D] hover:bg-slate-50"
                      }`}
                  >
                    {e.name} <span className={selectedId === e.admin_id.toString() ? "text-blue-200" : "text-slate-400"}>({e.role})</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Month Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setIsMonthDropdownOpen(!isMonthDropdownOpen);
                setIsEmployeeDropdownOpen(false);
                setIsEmployeeTypeDropdownOpen(false);
              }}
              className="flex items-center justify-between gap-2 px-3 py-1.5 bg-white border border-slate-200/70 rounded-xl text-[12px] font-semibold text-[#18254D] hover:bg-slate-50 hover:border-slate-300 transition-all min-w-[105px] shadow-sm active:scale-[0.98] outline-none group"
            >
              <span>
                {selectedMonth === "All" ? "All Months" : selectedMonth}
              </span>
              <ChevronDown
                size={14}
                strokeWidth={2.5}
                className={`transition-transform duration-300 text-slate-500 ${isMonthDropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isMonthDropdownOpen && (
              <div className="absolute top-full right-0 mt-2 bg-white border border-slate-100/85 rounded-2xl shadow-[0_12px_30px_-6px_rgba(24,37,77,0.12)] overflow-hidden z-[90] animate-pop origin-top w-36 max-h-60 overflow-y-auto no-scrollbar">
                {[
                  "All", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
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

      {!selectedId ? (
        <div className="flex flex-col items-center justify-center h-64 bg-white rounded-2xl border border-slate-200 border-dashed">
          <Users size={48} className="text-slate-300 mb-4" />
          <p className="text-slate-500 font-medium">Please select an employee to view their analytics.</p>
        </div>
      ) : (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            <StatCard
              title="Total Enquiries"
              value={filteredEnquiries.length}
              colorClass="orange"
              icon={<Inbox size={20} />}
              data={enqChart}
              strokeColor="#EA580C"
              trend="7 Days Trend"
              trendUp={true}
            />
            <StatCard
              title="Total Leads"
              value={filteredLeads.length}
              colorClass="blue"
              icon={<UserPlus size={20} />}
              data={leadsChart}
              strokeColor="#3B82F6"
              trend="7 Days Trend"
              trendUp={true}
            />
            <StatCard
              title="Total Clients"
              value={filteredClients.length}
              colorClass="teal"
              icon={<Users size={20} />}
              data={clientsChart}
              strokeColor="#16A34A"
              trend="7 Days Trend"
              trendUp={true}
            />
            <StatCard
              title="Total Projects"
              value={filteredProjects.length}
              colorClass="purple"
              icon={<FolderKanban size={20} />}
              data={projectsChart}
              strokeColor="#9333EA"
              trend="7 Days Trend"
              trendUp={true}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Follow-up Status Chart / Stats */}
            <div className="bg-[#FFFFFF] p-6 rounded-2xl shadow-[0_6px_28px_rgba(24,37,77,0.08)] border border-slate-200 lg:col-span-1">
              <h3 className="text-lg font-bold text-[#18254D] mb-6 flex items-center gap-2">
                <BellRing size={20} className="text-blue-500" /> Follow-ups Overview
              </h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                      <TrendingUp size={18} />
                    </div>
                    <span className="text-[13px] font-semibold text-slate-700">Total Assigned</span>
                  </div>
                  <span className="text-xl font-bold text-[#18254D] leading-none">{filteredFollowUps.length}</span>
                </div>

                <div className="flex items-center justify-between p-4 bg-amber-50 rounded-xl border border-amber-100/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                      <AlertCircle size={18} />
                    </div>
                    <span className="text-[13px] font-semibold text-amber-900">Pending</span>
                  </div>
                  <span className="text-xl font-bold text-[#18254D] leading-none">
                    {filteredFollowUps.filter(f => f.status === 'pending').length}
                  </span>
                </div>

                <div className="flex items-center justify-between p-4 bg-green-50 rounded-xl border border-green-100/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 text-green-600 rounded-lg">
                      <CheckCircle2 size={18} />
                    </div>
                    <span className="text-[13px] font-semibold text-green-900">Completed</span>
                  </div>
                  <span className="text-xl font-bold text-[#18254D] leading-none">
                    {filteredFollowUps.filter(f => f.status === 'completed').length}
                  </span>
                </div>
              </div>
            </div>

            {/* Conversion Details / Funnel */}
            <div className="bg-[#FFFFFF] p-6 rounded-2xl shadow-[0_6px_28px_rgba(24,37,77,0.08)] border border-slate-200 lg:col-span-2">
              <h3 className="text-lg font-bold text-[#18254D] mb-6 flex items-center gap-2">
                <ArrowUpRight size={20} className="text-green-500" /> Conversion Metrics
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 bg-gradient-to-br from-slate-50 to-white rounded-xl border border-slate-200 flex flex-col justify-center">
                  <p className="text-slate-500 text-xs font-semibold mb-1">Enquiry to Lead</p>
                  <p className="text-2xl font-bold text-[#18254D] leading-none">
                    {filteredEnquiries.length > 0 ? Math.round((filteredLeads.filter(l => l.enquiry_id).length / filteredEnquiries.length) * 100) : 0}%
                  </p>
                  <p className="text-[11px] font-semibold text-slate-400 mt-2">Converted enquiries</p>
                </div>
                
                <div className="p-5 bg-gradient-to-br from-slate-50 to-white rounded-xl border border-slate-200 flex flex-col justify-center">
                  <p className="text-slate-500 text-xs font-semibold mb-1">Lead to Client</p>
                  <p className="text-2xl font-bold text-[#18254D] leading-none">
                    {filteredLeads.length > 0 ? Math.round((filteredClients.length / filteredLeads.length) * 100) : 0}%
                  </p>
                  <p className="text-[11px] font-semibold text-slate-400 mt-2">Converted leads</p>
                </div>

                <div className="p-5 bg-gradient-to-br from-slate-50 to-white rounded-xl border border-slate-200 flex flex-col justify-center">
                  <p className="text-slate-500 text-xs font-semibold mb-1">Active Projects</p>
                  <p className="text-2xl font-bold text-[#18254D] leading-none">
                    {filteredProjects.filter(p => p.status === 'Active' || p.status === 'In Progress').length}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-400 mt-2">Out of {filteredProjects.length} total</p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default EmployeeAnalytics;
