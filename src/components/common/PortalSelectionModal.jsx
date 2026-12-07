import React, { useState } from "react";
import { LayoutDashboard, Users, Receipt, Briefcase, X, ArrowRight, ArrowUpRight, Copy, Check } from "lucide-react";
import toast from "react-hot-toast";
import favIcon from "../../assets/Parivartan-Leaf.png";
import { openInvoicePortal } from "../../utils/invoicePortal";

function PortalSelectionModal({ isOpen, onClose, onCancel }) {
  const [copiedField, setCopiedField] = useState(null);

  if (!isOpen) return null;

  const handleHRPortalRedirect = () => {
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
    onClose();
  };

  const handleCareersRedirect = () => {
    try {
      navigator.clipboard.writeText("Password@123");
      toast.success("Opening Careers Portal (Password copied to clipboard!)", { id: "careers-login" });
    } catch {
      // Ignore clipboard error if blocked by browser
    }
    window.open("https://careers.eparivartan.com/#/admin", "_blank");
    onClose();
  };

  const handleCopyCredential = (e, text, field) => {
    e.stopPropagation();
    try {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success(`${field} copied!`, { id: `copy-${field}` });
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error(`Failed to copy ${field}`);
    }
  };

  const handleInvoiceRedirect = () => {
    openInvoicePortal();
    onClose();
  };

  const handleCRMRedirect = () => {
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-white overflow-y-auto no-scrollbar flex justify-center animate-fade-in select-none">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden opacity-30">
        <div className="absolute -top-[10%] -left-[10%] w-[45%] h-[45%] bg-indigo-200/40 rounded-full blur-3xl animate-pulse-soft" />
        <div className="absolute -top-[5%] -right-[5%] w-[40%] h-[40%] bg-purple-200/35 rounded-full blur-3xl animate-pulse-soft" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[45%] h-[45%] bg-emerald-200/40 rounded-full blur-3xl animate-pulse-soft" />
      </div>

      {/* Decorative Top Accent Bar */}
      <div className="fixed top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-emerald-500 via-purple-500 to-sky-500 z-20" />

      {/* Close Button / Cancel */}
      <button
        onClick={onCancel}
        className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors z-30"
        aria-label="Cancel"
        title="Cancel and logout"
      >
        <X size={20} />
      </button>

      {/* Main Content Wrapper */}
      <div className="w-full max-w-6xl mx-auto px-6 pt-14 pb-12 flex flex-col items-center relative z-10 animate-pop">
        
        {/* Header Section */}
        <div className="flex flex-col items-center text-center mb-8 md:mb-10 shrink-0">
          <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-indigo-50/50 flex items-center justify-center border border-indigo-100/50 shadow-sm mb-3.5 md:mb-4 animate-float">
            <img src={favIcon} alt="Parivartan Logo" className="w-9 h-9 md:w-10 md:h-10 object-contain" />
          </div>
          <span className="text-[10px] md:text-xs font-bold tracking-widest text-indigo-600 uppercase mb-1 md:mb-2">Parivartan Hub</span>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">Select a Portal to Continue</h2>
          <p className="mt-1.5 text-xs sm:text-sm md:text-base text-slate-500 max-w-xl">
            Welcome back! Choose the workspace you want to access.
          </p>
        </div>

        {/* Portals Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-6 mb-8 md:mb-10 w-full">
          
          {/* Card 1: CRM */}
          <div 
            onClick={handleCRMRedirect}
            className="group relative flex flex-col justify-between p-5 md:p-6 bg-white rounded-2xl border border-slate-200/80 hover:border-indigo-200 hover:shadow-[0_12px_24px_-5px_rgba(99,102,241,0.08)] transition-all duration-300 cursor-pointer hover:-translate-y-1 h-full"
          >
            <div>
              <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4 md:mb-5 group-hover:scale-105 transition-transform duration-300">
                <LayoutDashboard size={20} className="md:w-5 md:h-5" />
              </div>
              <h3 className="text-base md:text-lg font-bold text-slate-800 mb-1 md:mb-1.5 group-hover:text-indigo-600 transition-colors">CRM Portal</h3>
              <p className="text-[11px] md:text-xs text-slate-500 leading-relaxed mb-4">
                Manage leads, track clients, check follow-ups, and review team sales performance and analytics.
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-indigo-600 gap-1.5 group-hover:translate-x-1 transition-transform pt-2">
              <span>Enter CRM</span>
              <ArrowRight size={13} />
            </div>
          </div>

          {/* Card 2: HR Portal */}
          <div 
            onClick={handleHRPortalRedirect}
            className="group relative flex flex-col justify-between p-5 md:p-6 bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-200 hover:shadow-[0_12px_24px_-5px_rgba(16,185,129,0.08)] transition-all duration-300 cursor-pointer hover:-translate-y-1 h-full"
          >
            <div>
              <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 md:mb-5 group-hover:scale-105 transition-transform duration-300">
                <Users size={20} className="md:w-5 md:h-5" />
              </div>
              <h3 className="text-base md:text-lg font-bold text-slate-800 mb-1 md:mb-1.5 group-hover:text-emerald-600 transition-colors">HR Portal</h3>
              <p className="text-[11px] md:text-xs text-slate-500 leading-relaxed mb-4">
                Access employee directory, request leaves, view attendance logs, and download monthly payslips.
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-emerald-600 gap-1.5 group-hover:translate-x-1 transition-transform pt-2">
              <span>Launch HR Portal</span>
              <ArrowUpRight size={13} />
            </div>
          </div>

          {/* Card 3: Careers Portal */}
          <div 
            onClick={handleCareersRedirect}
            className="group relative flex flex-col justify-between p-5 md:p-6 bg-white rounded-2xl border border-slate-200/80 hover:border-purple-200 hover:shadow-[0_12px_24px_-5px_rgba(147,51,234,0.08)] transition-all duration-300 cursor-pointer hover:-translate-y-1 h-full"
          >
            <div>
              <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4 md:mb-5 group-hover:scale-105 transition-transform duration-300">
                <Briefcase size={20} className="md:w-5 md:h-5" />
              </div>
              <h3 className="text-base md:text-lg font-bold text-slate-800 mb-1 md:mb-1.5 group-hover:text-purple-600 transition-colors">Careers Portal</h3>
              <p className="text-[11px] md:text-xs text-slate-500 leading-relaxed mb-3">
                Manage job postings, review applicant profiles, schedule interviews, and track candidates.
              </p>

            </div>

            <div className="flex items-center text-xs font-bold text-purple-600 gap-1.5 group-hover:translate-x-1 transition-transform pt-1">
              <span>Launch Careers Portal</span>
              <ArrowUpRight size={13} />
            </div>
          </div>

          {/* Card 4: Invoice Portal */}
          <div 
            onClick={handleInvoiceRedirect}
            className="group relative flex flex-col justify-between p-5 md:p-6 bg-white rounded-2xl border border-slate-200/80 hover:border-sky-200 hover:shadow-[0_12px_24px_-5px_rgba(14,165,233,0.08)] transition-all duration-300 cursor-pointer hover:-translate-y-1 h-full"
          >
            <div>
              <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-4 md:mb-5 group-hover:scale-105 transition-transform duration-300">
                <Receipt size={20} className="md:w-5 md:h-5" />
              </div>
              <h3 className="text-base md:text-lg font-bold text-slate-800 mb-1 md:mb-1.5 group-hover:text-sky-600 transition-colors">Invoice Portal</h3>
              <p className="text-[11px] md:text-xs text-slate-500 leading-relaxed mb-4">
                Generate invoices, monitor recurring payments, record expenses, and check general billing statements.
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-sky-600 gap-1.5 group-hover:translate-x-1 transition-transform pt-2">
              <span>Open Invoice</span>
              <ArrowUpRight size={13} />
            </div>
          </div>

        </div>

        {/* Footer Text */}
        <div className="flex justify-center text-center shrink-0">
          <button 
            onClick={onCancel}
            className="text-xs text-slate-400 hover:text-red-500 hover:underline underline-offset-4 transition-colors font-medium"
          >
            Cancel and Return to Login
          </button>
        </div>

      </div>
    </div>
  );
}

export default PortalSelectionModal;