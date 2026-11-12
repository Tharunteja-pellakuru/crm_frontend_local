import { useEffect, useState, useRef, useCallback } from "react";
import { BellRing, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { playChime } from "../../utils/audio";
import parivartanLeaf from "../../assets/Parivartan-Leaf.png";

// Centralized safe date parser
const parseDateSafe = (f) => {
  const raw = f.dueDate || f.datetime || f.followup_datetime;
  if (!raw) return null;
  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
};

const NotificationManager = ({ followUps = [], userRole }) => {
  const [permission, setPermission] = useState(
    "Notification" in window ? Notification.permission : "denied"
  );
  const [showBanner, setShowBanner] = useState(true);
  const [simulatedNotifications, setSimulatedNotifications] = useState([]);

  // Use a ref to always have the latest followUps in the interval without resetting the interval
  const followUpsRef = useRef(followUps);
  const permissionRef = useRef(permission);
  
  useEffect(() => {
    // TEMPORARY FOR TESTING: Clear notified followups on mount so it triggers again
    localStorage.removeItem("crm_notified_followups");
    followUpsRef.current = followUps;
  }, [followUps]);

  useEffect(() => {
    permissionRef.current = permission;
  }, [permission]);

  const dismissSimulatedNotification = (id) => {
    setSimulatedNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const triggerNotification = useCallback((title, body) => {
    // 1. Play synthesized audio chime
    playChime('success');

    // 2. Fire Native Browser Notification if available and granted
    let nativeTriggered = false;
    if (permissionRef.current === "granted") {
      try {
        const notify = new Notification(title, {
          body,
          icon: "/favicon.ico",
        });
        nativeTriggered = true;
      } catch (e) {
        console.warn('Native notification instantiation failed:', e);
      }
    }

    // 3. Always display clean, rich simulated toast notification as a fallback/in-app alert
    const simId = Math.random().toString(36).substring(2, 9);
    setSimulatedNotifications((prev) => [
      ...prev,
      { id: simId, title, body }
    ]);

  }, []);

  const checkNotifications = useCallback(() => {
    // We allow checking even if native permission is denied, to show the simulated in-app ones.
    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const todayStr = now.toISOString().split("T")[0];
    const currentFollowUps = followUpsRef.current;

    console.log(`[NotificationManager] checkNotifications running. Total followups in ref: ${currentFollowUps?.length}`);

    // 1. Allow a 5-minute window for the 11 AM summary
    if (currentHours === 11 && currentMinutes <= 5) {
      const lastSummary = localStorage.getItem("crm_last_summary_date");

      if (lastSummary !== todayStr) {
        const todaysFollowUps = currentFollowUps.filter(f => {
          if ((f.status || f.followup_status || "").toLowerCase() !== "pending") return false;
          const fDate = parseDateSafe(f);
          if (!fDate) return false;
          return (
            fDate.getDate() === now.getDate() &&
            fDate.getMonth() === now.getMonth() &&
            fDate.getFullYear() === now.getFullYear()
          );
        });

        if (todaysFollowUps.length > 0) {
          triggerNotification("Daily Follow-up Summary", `Good morning! You have ${todaysFollowUps.length} pending follow-up(s) today.`);
        }
        localStorage.setItem("crm_last_summary_date", todayStr);
      }
    }

    // Clear stale notified IDs from previous days
    const lastNotifDate = localStorage.getItem("crm_notified_date");
    if (lastNotifDate !== todayStr) {
      localStorage.setItem("crm_notified_followups", "[]");
      localStorage.setItem("crm_notified_date", todayStr);
    }

    const notifiedStr = localStorage.getItem("crm_notified_followups") || "[]";
    let notifiedIds = [];
    try {
      notifiedIds = JSON.parse(notifiedStr);
    } catch {
      notifiedIds = [];
    }

    let modified = false;

    currentFollowUps.forEach(f => {
      if ((f.status || f.followup_status || "").toLowerCase() !== "pending") return;
      if (notifiedIds.includes(f.id || f.followup_id)) return;

      const fDate = parseDateSafe(f);
      if (!fDate) return;

      const diffMs = fDate.getTime() - now.getTime();
      const diffMins = Math.floor(diffMs / 60000);

      console.log(`[NotificationManager] Checking followup ID ${f.id || f.followup_id} ("${f.title || f.followup_title}")`);
      console.log(`   - Target Date: ${fDate.toLocaleTimeString()}`);
      console.log(`   - Current Time: ${now.toLocaleTimeString()}`);
      console.log(`   - diffMins: ${diffMins}`);

      // Trigger if it's within -10 to 2 minutes away (expanded window for testing)
      if (diffMins >= -10 && diffMins <= 2) {
        console.log(`   -> TRIGGERING NOTIFICATION!`);
        triggerNotification("Upcoming Follow-up", `Follow-up for "${f.title || f.followup_title || "Task"}" is in ${Math.max(0, diffMins)} minute(s)!`);
        notifiedIds.push(f.id || f.followup_id);
        modified = true;
      }
    });

    if (modified) {
      localStorage.setItem("crm_notified_followups", JSON.stringify(notifiedIds));
    }
  }, [triggerNotification]);

  useEffect(() => {
    console.log(`[NotificationManager] Mount useEffect evaluated. userRole: "${userRole}"`);
    if (userRole !== "BDM" && userRole !== "Manager") {
      return;
    }



    checkNotifications();
    const intervalId = setInterval(checkNotifications, 60000); // Check every 60s

    return () => clearInterval(intervalId);
  }, [userRole, checkNotifications, triggerNotification]);

  const handleRequestPermission = () => {
    if ("Notification" in window) {
      Notification.requestPermission().then(perm => {
        setPermission(perm);
        if (perm === "granted") {
          triggerNotification("Notifications Enabled!", "You will now receive alerts for upcoming follow-ups.");
        }
      });
    }
  };

  if (userRole !== "BDM" && userRole !== "Manager") return null;

  return (
    <>
      {permission === "default" && showBanner && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[99999] bg-white border border-primary/20 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4 shadow-xl shadow-slate-200/50 w-[95%] max-w-lg animate-in fade-in slide-in-from-top-4">
          <div className="p-2 bg-primary/5 rounded-full border border-primary/10 shrink-0">
            <img src={parivartanLeaf} alt="Parivartan" className="w-8 h-8 object-contain" />
          </div>
          
          <div className="flex-grow text-center sm:text-left space-y-1">
            <h2 className="text-slate-800 font-bold text-[15px]">
              Enable Notifications
            </h2>
            <p className="text-slate-500 text-[13px] leading-snug">
              Allow Parivartan CRM to send you alerts for upcoming follow-ups and tasks.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto mt-2 sm:mt-0">
            <button
              onClick={() => setShowBanner(false)}
              className="px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 rounded-lg transition-colors flex-grow sm:flex-grow-0 cursor-pointer"
            >
              Not Now
            </button>
            <button
              onClick={handleRequestPermission}
              className="px-4 py-2 text-xs font-bold text-white bg-primary hover:bg-primary/90 rounded-lg shadow-sm transition-colors flex-grow sm:flex-grow-0 cursor-pointer"
            >
              Allow
            </button>
          </div>
        </div>
      )}

      {/* 3. Sliding OS-style simulated warning alert toast mockup */}
      <div className="fixed bottom-6 right-6 z-[99999] flex flex-col gap-3 max-w-sm w-full pointer-events-none" id="simulated-alerts-pool">
        <AnimatePresence>
          {simulatedNotifications.map((sim) => (
            <motion.div
              key={sim.id}
              initial={{ opacity: 0, x: 50, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 30, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 220, damping: 20 }}
              className="bg-white/95 backdrop-blur shadow-[0_20px_50px_rgba(0,0,0,0.15)] rounded-xl border border-slate-200 overflow-hidden pointer-events-auto relative w-full text-left"
            >
              {/* Native header simulation bar */}
              <div className="bg-slate-50/80 px-4 py-2 border-b border-primary/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img src={parivartanLeaf} alt="Parivartan" className="w-4 h-4 object-contain" />
                  <span className="text-[10px] font-bold text-primary uppercase tracking-wider">Parivartan CRM</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-mono text-slate-400">just now</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      dismissSimulatedNotification(sim.id);
                    }}
                    className="text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              {/* Main payload body */}
              <div className="p-4 flex gap-4 items-start">
                <div className="p-2 bg-primary/5 border border-primary/10 rounded-full shrink-0 flex items-center justify-center shadow-sm">
                  <img src={parivartanLeaf} alt="Leaf" className="w-6 h-6 object-contain" />
                </div>
                <div className="flex-grow min-w-0">
                  <h4 className="text-[13px] font-bold text-slate-800 leading-tight mb-1">
                    {sim.title}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed truncate">
                    {sim.body}
                  </p>
                </div>
              </div>

              {/* Removed bottom action block */}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
};

export default NotificationManager;