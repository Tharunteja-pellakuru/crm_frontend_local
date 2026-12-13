import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import {
  Puzzle,
  Plus,
  Edit2,
  Trash2,
  Loader2,
  CheckSquare,
  Layers,
  X,
} from "lucide-react";
import { BASE_URL } from "../../constants/config";
import { getAuthHeaders } from "../../utils/auth";
import {
  fetchServiceTypes,
  createServiceType,
  updateServiceType,
  deleteServiceType,
} from "../../services/serviceTypeService";

const AddOnsPage = () => {
  const [activeTab, setActiveTab] = useState("Tasks");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTask, setNewTask] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");

  // Service Types state
  const [serviceTypes, setServiceTypes] = useState([]);
  const [serviceTypesLoading, setServiceTypesLoading] = useState(true);
  const [newServiceType, setNewServiceType] = useState("");
  const [isSavingServiceType, setIsSavingServiceType] = useState(false);
  const [editingServiceTypeId, setEditingServiceTypeId] = useState(null);
  const [editingServiceTypeName, setEditingServiceTypeName] = useState("");

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/api/get-tasks`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(Array.isArray(data.tasks) ? data.tasks : []);
      } else {
        setTasks([]);
      }
    } catch {
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  const loadServiceTypes = async () => {
    setServiceTypesLoading(true);
    try {
      const rows = await fetchServiceTypes();
      setServiceTypes(
        [...(rows || [])].sort((a, b) =>
          (a?.service_name || "").localeCompare(b?.service_name || "", undefined, { sensitivity: "base" })
        )
      );
    } catch {
      setServiceTypes([]);
    } finally {
      setServiceTypesLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    loadServiceTypes();
  }, []);

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    setIsSaving(true);
    try {
      const res = await fetch(`${BASE_URL}/api/add-task`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ task: newTask.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.task) setTasks((prev) => [data.task, ...prev]);
        setNewTask("");
        toast.success("Task added!");
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message || "Failed to add task.");
      }
    } catch {
      toast.error("Error adding task.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveEdit = async (id) => {
    if (!editingText.trim()) return;
    setIsSaving(true);
    try {
      const res = await fetch(`${BASE_URL}/api/update-task/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ task: editingText.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.task) {
          setTasks((prev) => prev.map((t) => (t.id === id ? data.task : t)));
        }
        setEditingId(null);
        setEditingText("");
        toast.success("Task updated!");
      } else {
        toast.error("Failed to update task.");
      }
    } catch {
      toast.error("Error updating task.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      const res = await fetch(`${BASE_URL}/api/delete-task/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setTasks((prev) => prev.filter((t) => t.id !== id));
        toast.success("Task deleted!");
      } else {
        toast.error("Failed to delete task.");
      }
    } catch {
      toast.error("Error deleting task.");
    }
  };

  const handleAddServiceType = async (e) => {
    e.preventDefault();
    if (!newServiceType.trim()) return;
    setIsSavingServiceType(true);
    try {
      const created = await createServiceType(newServiceType.trim());
      if (created) setServiceTypes((prev) => [created, ...prev]);
      setNewServiceType("");
      toast.success("Service type added!");
    } catch (err) {
      toast.error(err.message || "Failed to add service type.");
    } finally {
      setIsSavingServiceType(false);
    }
  };

  const handleSaveServiceTypeEdit = async (id) => {
    if (!editingServiceTypeName.trim()) return;
    setIsSavingServiceType(true);
    try {
      const updated = await updateServiceType(id, editingServiceTypeName.trim());
      if (updated) {
        setServiceTypes((prev) =>
          prev.map((st) => (st.id === id ? updated : st))
        );
      }
      setEditingServiceTypeId(null);
      setEditingServiceTypeName("");
      toast.success("Service type updated!");
    } catch (err) {
      toast.error(err.message || "Failed to update service type.");
    } finally {
      setIsSavingServiceType(false);
    }
  };

  const handleDeleteServiceType = async (id) => {
    try {
      await deleteServiceType(id);
      setServiceTypes((prev) => prev.filter((st) => st.id !== id));
      toast.success("Service type deleted!");
    } catch (err) {
      toast.error(err.message || "Failed to delete service type.");
    }
  };

  return (
    <div className="w-full space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-[#18254D] tracking-tight flex items-center gap-2.5">
            <Puzzle className="text-[#56B82F]" size={26} />
            Add ons
          </h2>
          <p className="text-xs md:text-sm text-slate-500 font-medium mt-1">
            Manage CRM add-ons, quick tasks, and service types.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto no-scrollbar gap-2 sm:gap-3 w-full pb-1">
        {[
          { id: "Tasks", label: "Tasks", icon: <CheckSquare size={16} /> },
          { id: "Service Types", label: "Service Types", icon: <Layers size={16} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 sm:px-5 sm:py-2 rounded-full text-[12px] sm:text-[13px] font-bold flex items-center gap-2 transition-all cursor-pointer border whitespace-nowrap flex-shrink-0 ${
              activeTab === tab.id
                ? "bg-blue-50 text-blue-600 border-blue-200"
                : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-700"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "Tasks" && (
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_6px_28px_rgba(24,37,77,0.08)] border border-slate-200 space-y-5 max-w-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-[#56B82F] flex items-center justify-center">
              <CheckSquare size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#18254D]">Tasks</h3>
              <p className="text-xs text-slate-500">Create and manage quick tasks</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
            {tasks.length} {tasks.length === 1 ? "Task" : "Tasks"}
          </span>
        </div>

        <form onSubmit={handleAddTask} className="space-y-3">
          <textarea
            rows={2}
            required
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Write a task..."
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#56B82F] outline-none transition-all resize-y min-h-[72px]"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving || !newTask.trim()}
              className="px-5 py-2 bg-[#18254D] text-white rounded-xl text-xs font-bold tracking-wider flex items-center gap-2 hover:bg-slate-800 transition-all disabled:opacity-50"
            >
              {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Add Task
            </button>
          </div>
        </form>

        {loading ? (
          <div className="flex items-center justify-center py-8 text-slate-400 text-xs font-semibold gap-2">
            <Loader2 size={16} className="animate-spin" /> Loading tasks...
          </div>
        ) : tasks.length === 0 ? (
          <div className="text-center py-8 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <CheckSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-600">No tasks yet</p>
            <p className="text-xs text-slate-400 mt-1">Add a task above to get started.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2"
              >
                {editingId === item.id ? (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-[#18254D] outline-none focus:border-[#56B82F] resize-y min-h-[64px]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditingText("");
                        }}
                        className="px-3 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-200/60 rounded-lg flex items-center gap-1"
                      >
                        <X size={12} /> Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveEdit(item.id)}
                        className="px-3 py-1 text-xs font-bold text-white bg-[#18254D] rounded-lg hover:bg-slate-800 disabled:opacity-50"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#18254D] whitespace-pre-wrap">
                        {item.task}
                      </p>
                      <span className="text-[11px] text-slate-400 font-medium block mt-1">
                        {item.created_by_name || "Admin"} •{" "}
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label="Edit Task"
                        title="Edit Task"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditingText(item.task || "");
                        }}
                        className="w-7 h-7 flex items-center justify-center bg-blue-50 text-blue-500 border border-blue-100 hover:bg-blue-100 hover:text-blue-600 rounded-lg transition-colors"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete Task"
                        title="Delete Task"
                        onClick={() => handleDeleteTask(item.id)}
                        className="w-7 h-7 flex items-center justify-center bg-rose-50 text-rose-500 border border-rose-100 hover:bg-rose-100 hover:text-rose-600 rounded-lg transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {activeTab === "Service Types" && (
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_6px_28px_rgba(24,37,77,0.08)] border border-slate-200 space-y-5 max-w-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-[#56B82F] flex items-center justify-center">
              <Layers size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#18254D]">Service Types</h3>
              <p className="text-xs text-slate-500">Create and manage CRM service types</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
            {serviceTypes.length} {serviceTypes.length === 1 ? "Service Type" : "Service Types"}
          </span>
        </div>

        <form onSubmit={handleAddServiceType} className="space-y-3">
          <input
            type="text"
            required
            value={newServiceType}
            onChange={(e) => setNewServiceType(e.target.value)}
            placeholder="Enter service type name..."
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-[#18254D] placeholder:text-slate-400 focus:bg-white focus:border-[#56B82F] outline-none transition-all"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSavingServiceType || !newServiceType.trim()}
              className="px-5 py-2 bg-[#18254D] text-white rounded-xl text-xs font-bold tracking-wider flex items-center gap-2 hover:bg-slate-800 transition-all disabled:opacity-50"
            >
              {isSavingServiceType ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Add Service Type
            </button>
          </div>
        </form>

        {serviceTypesLoading ? (
          <div className="flex items-center justify-center py-8 text-slate-400 text-xs font-semibold gap-2">
            <Loader2 size={16} className="animate-spin" /> Loading service types...
          </div>
        ) : serviceTypes.length === 0 ? (
          <div className="text-center py-8 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <Layers className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-600">No service types yet</p>
            <p className="text-xs text-slate-400 mt-1">Add a service type above to get started.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {serviceTypes.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2"
              >
                {editingServiceTypeId === item.id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editingServiceTypeName}
                      onChange={(e) => setEditingServiceTypeName(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-[#18254D] outline-none focus:border-[#56B82F]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingServiceTypeId(null);
                          setEditingServiceTypeName("");
                        }}
                        className="px-3 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-200/60 rounded-lg flex items-center gap-1"
                      >
                        <X size={12} /> Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isSavingServiceType || !editingServiceTypeName.trim()}
                        onClick={() => handleSaveServiceTypeEdit(item.id)}
                        className="px-3 py-1 text-xs font-bold text-white bg-[#18254D] rounded-lg hover:bg-slate-800 disabled:opacity-50"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#18254D]">
                        {item.service_name}
                      </p>
                      <span className="text-[11px] text-slate-400 font-medium block mt-1">
                        {item.created_by_name || "Admin"} •{" "}
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label="Edit Service Type"
                        title="Edit Service Type"
                        onClick={() => {
                          setEditingServiceTypeId(item.id);
                          setEditingServiceTypeName(item.service_name || "");
                        }}
                        className="w-7 h-7 flex items-center justify-center bg-blue-50 text-blue-500 border border-blue-100 hover:bg-blue-100 hover:text-blue-600 rounded-lg transition-colors"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete Service Type"
                        title="Delete Service Type"
                        onClick={() => handleDeleteServiceType(item.id)}
                        className="w-7 h-7 flex items-center justify-center bg-rose-50 text-rose-500 border border-rose-100 hover:bg-rose-100 hover:text-rose-600 rounded-lg transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  );
};

export default AddOnsPage;
