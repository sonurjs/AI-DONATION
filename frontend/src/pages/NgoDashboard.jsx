import { useEffect, useMemo, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import {
  Package,
  Sparkles,
  ClipboardList,
  MapPin,
  Calendar,
  Trash2,
  CheckCircle2,
  Clock3,
  Globe,
  Database,
  ArrowRightLeft,
} from "lucide-react";
import api from "../services/api";
import NgoLayout from "../components/NgoLayout";
import { StatCard, EmptyState } from "../components/DashboardWidgets";

const UNIT_LABELS = {
  kg: "kg",
  gram: "g",
  litre: "L",
  ml: "ml",
  unit: "unit",
  piece: "pieces",
  pair: "pairs",
  packet: "packets",
  box: "boxes",
  strip: "strips",
  bottle: "bottles"
};

const DEFAULT_REQUEST_FORM = {
  itemId: "",
  category: "Clothing",
  quantityRequired: "1",
  urgency: "Medium",
  description: "",
  neededBy: "",
  location: "",
};

export default function NgoDashboard() {
  const token = localStorage.getItem("token");
  const userType = localStorage.getItem("user_type") || "donor";

  // Task 1 & 8: Protect route for unauthenticated or non-NGO users
  if (!token || userType !== "ngo") {
    return <Navigate to="/login?role=ngo" replace />;
  }

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Tab URL synchronization
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = searchParams.get("tab") || "dashboard";
  const setActiveSection = (tab) => setSearchParams({ tab });

  // Requests state - initialized as empty array (no mock data fallback)
  const [requests, setRequests] = useState([]);
  const [itemsList, setItemsList] = useState([]);
  const [matches, setMatches] = useState([]);

  // Request form state
  const [formRequest, setFormRequest] = useState(DEFAULT_REQUEST_FORM);
  const [submittingRequest, setSubmittingRequest] = useState(false);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    ngo_name: "",
    description: "",
    registration_number: "",
    email: "",
    phone_number: "",
    website_link: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    language: "English",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Professional UX states
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const [cancelRequestId, setCancelRequestId] = useState(null);

  const triggerToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  // Fetch requests from backend
  const fetchRequests = async () => {
    const activeToken = localStorage.getItem("token");
    if (!activeToken) return;
    try {
      const response = await api.get("ngos/requests/", {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (Array.isArray(response.data)) {
        setRequests(response.data);
      }
    } catch (err) {
      console.error("Failed to load requests from backend:", err);
    }
  };

  const fetchItems = async () => {
    try {
      const response = await api.get("items/");
      if (Array.isArray(response.data)) {
        setItemsList(response.data);
      }
    } catch (err) {
      console.error("Failed to load catalog items:", err);
    }
  };

  const fetchMatches = async () => {
    const activeToken = localStorage.getItem("token");
    if (!activeToken) return;
    try {
      const response = await api.get("matching/ngo-matches/", {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (Array.isArray(response.data)) {
        setMatches(response.data);
      }
    } catch (err) {
      console.error("Failed to load NGO matches:", err);
    }
  };

  // Fetch initial data
  useEffect(() => {
    async function loadData() {
      const activeToken = localStorage.getItem("token");
      if (!activeToken) {
        setLoading(false);
        return;
      }

      // Load Profile & check NGO status
      try {
        const profileRes = await api.get("accounts/profile/", {
          headers: { Authorization: `Bearer ${activeToken}` },
          params: { user_type: "NGO" },
        });
        const data = profileRes.data;

        // Redirect to login if NGO is unapproved/pending
        if (data.status && data.status !== "Approved") {
          alert("NGO account not approved yet. Please wait for admin approval.");
          localStorage.clear();
          window.location.href = "/login?role=ngo";
          return;
        }

        setProfile(data);
        setProfileForm({
          ngo_name: data.ngo_name || data.name || "",
          description: data.description || "",
          registration_number: data.registration_number || "",
          email: data.email || "",
          phone_number: data.phone_number || "",
          website_link: data.website_link || "",
          address: data.address || "",
          city: data.city || "",
          state: data.state || "",
          pincode: data.pincode || "",
          language: data.language || "English",
        });
      } catch (err) {
        console.error("Failed to load profile:", err);

        // If the backend returns 403 Forbidden, the NGO is not approved yet
        if (err.response?.status === 403) {
          alert("Your NGO account is not approved yet.");
          localStorage.clear();
          window.location.href = "/login?role=ngo";
          return;
        }

        // Redirect if auth token is expired or invalid
        if (err.response?.status === 401) {
          alert("Session expired. Please log in again.");
          localStorage.clear();
          window.location.href = "/login?role=ngo";
          return;
        }

        // Fallback for development/offline mode when backend is unreachable
        setProfile({
          name: localStorage.getItem("user_name") || "NGO Partner",
          email: "contact@ngo.org",
        });
      }

      // Load requests, items, and matches
      await fetchRequests();
      await fetchItems();
      await fetchMatches();
      setLoading(false);
    }

    loadData();
  }, []);

  // Refresh matches/requests when tab changes
  useEffect(() => {
    const activeToken = localStorage.getItem("token");
    if (activeToken) {
      if (activeSection === "matched_donations" || activeSection === "dashboard") {
        fetchMatches();
      }
      if (activeSection === "my_requests") {
        fetchRequests();
      }
    }
  }, [activeSection]);

  // Compute status counters
  const stats = useMemo(() => {
    let pending = 0;
    let matched = 0;
    let fulfilled = 0;
    let active = 0;

    requests.forEach((req) => {
      const statusValue = req.status || "Pending";
      if (statusValue === "Pending") pending++;
      if (statusValue === "Matched") matched++;
      if (statusValue === "Fulfilled") fulfilled++;
      if (statusValue !== "Cancelled" && statusValue !== "Fulfilled") {
        active++;
      }
    });

    return {
      totalActive: active,
      pending,
      matched,
      fulfilled,
    };
  }, [requests]);

  // Handle logout
  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  // Submit request form (connected directly to endpoint, no fallbacks)
  const handleSubmitRequest = async (e) => {
    e.preventDefault();

    if (!formRequest.itemId) {
      triggerToast("Please select an item from the catalog.", "error");
      return;
    }
    if (!formRequest.location.trim()) {
      triggerToast("Please enter the location.", "error");
      return;
    }

    setSubmittingRequest(true);
    const activeToken = localStorage.getItem("token");
    const payload = {
      item: parseInt(formRequest.itemId, 10),
      quantity_required: parseInt(formRequest.quantityRequired, 10) || 1,
      urgency: formRequest.urgency,
      description: formRequest.description,
      needed_by: formRequest.neededBy || null,
      location: formRequest.location,
    };

    try {
      const response = await api.post("ngos/requests/", payload, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });

      if (response.status === 201) {
        triggerToast("Request created successfully");
        setFormRequest(DEFAULT_REQUEST_FORM);
        setActiveSection("my_requests");
        await fetchRequests(); // Refresh requests list from database
      }
    } catch (err) {
      console.error("NGO request submission error:", err);
      const statusVal = err.response?.status;
      
      if (statusVal === 400) {
        // Display exact backend validation errors
        triggerToast("Validation errors: " + JSON.stringify(err.response.data), "error");
      } else if (statusVal === 401) {
        triggerToast("Session expired. Please log in again.", "error");
        localStorage.clear();
        window.location.href = "/login?role=ngo";
      } else if (statusVal === 403) {
        triggerToast("Your NGO account is not approved yet.", "error");
      } else {
        triggerToast("Failed to submit request: " + (err.response?.data?.message || err.message), "error");
      }
    } finally {
      setSubmittingRequest(false);
    }
  };

  // Handle request cancellation
  const handleCancelRequest = async (id) => {
    setCancelRequestId(id);
  };

  // Submit profile edit form
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    const activeToken = localStorage.getItem("token");

    try {
      await api.put("ngos/update-profile/", profileForm, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      triggerToast("NGO Profile updated successfully!");
      setProfile((prev) => ({
        ...prev,
        name: profileForm.ngo_name,
        email: profileForm.email,
      }));
      localStorage.setItem("user_name", profileForm.ngo_name);
    } catch (err) {
      console.error("Backend update profile failed:", err);
      triggerToast("Failed to update profile: " + (err.response?.data?.message || err.message), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  // Badge utility functions
  const getUrgencyStyle = (urgency) => {
    switch (urgency) {
      case "High":
        return "bg-red-50 text-red-600 border border-red-200/80 px-2.5 py-0.5 rounded-full font-bold text-xs";
      case "Medium":
        return "bg-amber-50 text-amber-600 border border-amber-200/80 px-2.5 py-0.5 rounded-full font-bold text-xs";
      case "Low":
      default:
        return "bg-emerald-50 text-emerald-600 border border-emerald-200/80 px-2.5 py-0.5 rounded-full font-bold text-xs";
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case "Pending":
        return "bg-yellow-50 text-yellow-700 border border-yellow-200/60 px-2.5 py-0.5 rounded-full font-bold text-xs";
      case "Matched":
        return "bg-sky-50 text-sky-700 border border-sky-200/60 px-2.5 py-0.5 rounded-full font-bold text-xs";
      case "Fulfilled":
        return "bg-emerald-50 text-emerald-700 border border-emerald-200/60 px-2.5 py-0.5 rounded-full font-bold text-xs";
      case "Cancelled":
      default:
        return "bg-slate-50 text-slate-500 border border-slate-200/60 px-2.5 py-0.5 rounded-full font-bold text-xs";
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-[#f4f7fb]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-700 border-t-transparent mb-4"></div>
        <p className="text-slate-600 font-semibold">Verifying credentials & loading workspace...</p>
      </div>
    );
  }

  return (
    <NgoLayout
      profile={profile}
      activeSection={activeSection}
      setActiveSection={setActiveSection}
      onLogout={handleLogout}
    >
      {/* 1. OVERVIEW SECTION */}
      {activeSection === "dashboard" && (
        <div className="space-y-6 animate-fadeIn">
          {/* Welcome Banner */}
          <section className="rounded-3xl bg-gradient-to-br from-[#1b263b] via-[#334862] to-[#4c6482] px-10 py-10 text-white shadow-xl relative overflow-hidden">
            <div className="absolute right-0 top-0 h-44 w-44 rounded-full bg-white/5 blur-2xl pointer-events-none" />
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold text-[#e2b96f] uppercase tracking-wide">
                🏢 NGO Workspace
              </div>
            </div>

            <h1 className="mt-5 text-4xl font-black">
              Welcome, <span className="text-[#e2b96f]">{profile?.name}</span>
            </h1>
            <p className="mt-3 text-white/70 max-w-2xl leading-relaxed text-sm">
              Use this dashboard to manage your requests for donation resources. Create new requests, check live matches, and view fulfilled distributions.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => setActiveSection("create_request")}
                className="bg-[#e2b96f] hover:bg-[#d9aa53] text-[#1b263b] px-6 py-3 rounded-2xl font-bold transition shadow-lg hover:shadow-xl hover:-translate-y-0.5 duration-200 cursor-pointer"
              >
                Create New Request +
              </button>
              <button
                onClick={() => setActiveSection("my_requests")}
                className="bg-transparent border border-white/30 hover:border-white hover:bg-white/10 text-white px-6 py-3 rounded-2xl font-semibold transition"
              >
                View Requests List
              </button>
            </div>
          </section>

          {/* Stats Grid */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Active Requests" value={stats.totalActive.toString()} icon={<ClipboardList size={22} />} />
            <StatCard title="Pending" value={stats.pending.toString()} icon={<Clock3 size={22} />} />
            <StatCard title="Matched" value={stats.matched.toString()} icon={<Sparkles size={22} />} />
            <StatCard title="Fulfilled" value={stats.fulfilled.toString()} icon={<CheckCircle2 size={22} />} />
          </div>

          {/* Layout Columns */}
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            {/* Recent Requests panel */}
            <div className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5 border border-slate-100/80">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <h2 className="font-extrabold text-lg text-[#1b263b]">Recent Requests</h2>
                <button
                  onClick={() => setActiveSection("my_requests")}
                  className="text-xs font-semibold text-slate-500 hover:text-[#1b263b] transition"
                >
                  View All Requests →
                </button>
              </div>

              {requests.length === 0 ? (
                <p className="text-slate-400 py-6 text-center text-sm font-medium">No donation requests created yet.</p>
              ) : (
                <div className="space-y-3">
                  {requests.slice(0, 3).map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-col sm:flex-row justify-between sm:items-center rounded-2xl bg-[#f8fafc] border border-slate-100 hover:border-slate-200/80 hover:shadow-sm transition duration-200 p-4 gap-3"
                    >
                      <div className="flex-1">
                        <h3 className="font-bold text-sm text-[#1b263b]">{r.item_name}</h3>
                        <p className="text-xs text-slate-400 font-medium mt-0.5">
                          Category: <span className="font-semibold text-slate-600">{r.category}</span>
                        </p>
                        <div className="mt-2 space-y-1">
                          <div className="flex justify-between text-[10px] font-bold text-slate-500">
                            <span>{r.quantity_fulfilled} {UNIT_LABELS[r.unit] || r.unit || "unit"} / {r.quantity_required} {UNIT_LABELS[r.unit] || r.unit || "unit"} fulfilled</span>
                            <span className="text-amber-600">{r.quantity_remaining} {UNIT_LABELS[r.unit] || r.unit || "unit"} remaining</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                            <div 
                              className="h-full bg-emerald-500 rounded-full" 
                              style={{ width: `${Math.min(100, (r.quantity_fulfilled / r.quantity_required) * 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <span className={getStatusStyle(r.status)}>
                          {r.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Matched Donations Sidebar preview */}
            <div className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5 border border-slate-100/80 flex flex-col justify-between">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <h2 className="font-extrabold text-lg text-[#1b263b]">Matches Preview</h2>
                <Sparkles size={16} className="text-[#e2b96f]" />
              </div>
              <div className="flex-1 flex flex-col justify-center items-center py-6 text-center">
                <div className="h-12 w-12 rounded-full bg-slate-50 border border-dashed border-slate-300 flex items-center justify-center text-slate-400 mb-3">
                  <Sparkles size={20} />
                </div>
                <p className="text-sm font-bold text-slate-700">No donations matched yet.</p>
                <p className="text-xs text-slate-500 mt-1 max-w-[200px] leading-relaxed">
                  Matched donations will appear once donors post items matching your active listings.
                </p>
              </div>
              <button
                onClick={() => setActiveSection("matched_donations")}
                className="w-full text-center text-xs font-semibold bg-[#1b263b] hover:bg-[#23304a] text-white py-2.5 rounded-xl transition duration-200"
              >
                View Matched Donations Page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. CREATE REQUEST SECTION */}
      {activeSection === "create_request" && (
        <div className="max-w-3xl mx-auto animate-fadeIn">
          <div className="rounded-3xl bg-white p-8 shadow-xl shadow-black/5 border border-slate-100/80">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-5 mb-6">
              <div className="p-3 bg-[#e2b96f]/15 text-[#1b263b] rounded-2xl">
                <ClipboardList size={22} />
              </div>
              <div>
                <h2 className="text-2xl font-black text-[#1b263b]">Create Donation Request</h2>
                <p className="text-sm text-slate-500 mt-0.5">Define donation resources your organization currently needs.</p>
              </div>
            </div>

            <form onSubmit={handleSubmitRequest} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                {/* Item Catalog Select Dropdown */}
                <label className="block col-span-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Select Item *</span>
                  <select
                    required
                    value={formRequest.itemId}
                    onChange={(e) => {
                      const selectedId = e.target.value;
                      const selectedItem = itemsList.find(item => String(item.id) === String(selectedId));
                      setFormRequest({
                        ...formRequest,
                        itemId: selectedId,
                        category: selectedItem ? selectedItem.category : "Clothing"
                      });
                    }}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition duration-200 cursor-pointer"
                  >
                    <option value="">-- Choose Item --</option>
                    {itemsList.map(item => (
                      <option key={item.id} value={item.id}>{item.name} ({item.category})</option>
                    ))}
                  </select>
                </label>

                {/* Category Display (auto-populated, read-only) */}
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Category</span>
                  <input
                    type="text"
                    disabled
                    value={formRequest.category}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#eef1f7] px-4 py-3 text-sm text-slate-500 outline-none transition"
                  />
                </label>

                {/* Quantity Required */}
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Quantity Required *</span>
                  <div className="mt-1.5 flex rounded-2xl border border-slate-200 bg-[#f7f9fc] overflow-hidden focus-within:border-[#e2b96f] focus-within:ring-2 focus-within:ring-[#e2b96f]/30 transition duration-200">
                    <input
                      type="number"
                      min="1"
                      required
                      value={formRequest.quantityRequired}
                      onChange={(e) => setFormRequest({ ...formRequest, quantityRequired: e.target.value })}
                      placeholder="e.g. 10"
                      className="flex-1 bg-transparent px-4 py-3 text-sm text-[#1b263b] outline-none"
                    />
                    <div className="flex items-center bg-slate-100 border-l border-slate-200 px-4 text-sm font-bold text-slate-500 select-none">
                      {(() => {
                        const selectedItem = itemsList.find(item => String(item.id) === String(formRequest.itemId));
                        return selectedItem ? (UNIT_LABELS[selectedItem.default_unit] || selectedItem.default_unit) : "unit";
                      })()}
                    </div>
                  </div>
                </label>

                {/* Urgency */}
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Urgency Level *</span>
                  <select
                    value={formRequest.urgency}
                    onChange={(e) => setFormRequest({ ...formRequest, urgency: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition cursor-pointer appearance-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </label>

                {/* Needed By Date */}
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Needed By Date</span>
                  <input
                    type="date"
                    value={formRequest.neededBy}
                    onChange={(e) => setFormRequest({ ...formRequest, neededBy: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>

                {/* Location */}
                <label className="block col-span-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Delivery / Pickup Location *</span>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={formRequest.location}
                      onChange={(e) => setFormRequest({ ...formRequest, location: e.target.value })}
                      placeholder="e.g. Koramangala Center, Bengaluru"
                      className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] pl-10 pr-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                    />
                    <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 mt-1" />
                  </div>
                </label>

                {/* Description */}
                <label className="block col-span-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Request Notes / Details</span>
                  <textarea
                    value={formRequest.description}
                    onChange={(e) => setFormRequest({ ...formRequest, description: e.target.value })}
                    rows="3"
                    placeholder="Specify sizing, styles, or other preferences..."
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setFormRequest(DEFAULT_REQUEST_FORM);
                    setActiveSection("dashboard");
                  }}
                  className="rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRequest}
                  className="rounded-2xl bg-[#1b263b] hover:bg-[#23304a] disabled:bg-slate-400 text-white px-8 py-3 text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 duration-200 transition flex items-center gap-2 cursor-pointer"
                >
                  {submittingRequest ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. MY REQUESTS SECTION */}
      {activeSection === "my_requests" && (
        <div className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5 border border-slate-100 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-100 pb-5 mb-6">
            <div>
              <h2 className="text-2xl font-black text-[#1b263b]">My Requests</h2>
              <p className="text-sm text-slate-500 mt-0.5">Manage and cancel your submitted donation requests.</p>
            </div>
            <span className="rounded-full bg-[#1b263b]/15 px-4 py-1.5 text-xs font-bold text-[#1b263b]">
              {requests.length} requests
            </span>
          </div>

          {requests.length === 0 ? (
            <div className="py-12 text-center text-slate-500 font-medium">
              You haven't requested any donations yet. Go to "Create Request" to add your first resource need.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm text-left">
                <thead>
                  <tr className="text-slate-400 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200/80">
                    <th className="pb-3.5 pl-2">Item Name</th>
                    <th className="pb-3.5">Category</th>
                    <th className="pb-3.5 text-center">Required</th>
                    <th className="pb-3.5 text-center">Received</th>
                    <th className="pb-3.5 text-center">Remaining</th>
                    <th className="pb-3.5 text-center">Unit</th>
                    <th className="pb-3.5">Priority</th>
                    <th className="pb-3.5">Needed By</th>
                    <th className="pb-3.5">Location</th>
                    <th className="pb-3.5">Status</th>
                    <th className="pb-3.5">Created Date</th>
                    <th className="pb-3.5 pr-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 transition duration-150">
                      <td className="py-4 pl-2 font-bold text-[#1b263b]">{r.item_name}</td>
                      <td className="py-4 text-slate-600">{r.category}</td>
                      <td className="py-4 font-bold text-slate-700 text-center">{r.quantity_required}</td>
                      <td className="py-4 font-bold text-emerald-600 text-center">{r.quantity_fulfilled}</td>
                      <td className="py-4 text-center">
                        <div className="flex flex-col items-center min-w-[120px]">
                          <span className="font-bold text-amber-600">
                            {r.quantity_remaining} {UNIT_LABELS[r.unit] || r.unit || "unit"} remaining
                          </span>
                          <span className="text-[10px] text-slate-400 font-bold mt-0.5">
                            {r.quantity_fulfilled} {UNIT_LABELS[r.unit] || r.unit || "unit"} / {r.quantity_required} {UNIT_LABELS[r.unit] || r.unit || "unit"} fulfilled
                          </span>
                          <div className="w-full max-w-[100px] h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden border border-slate-200">
                            <div 
                              className="h-full bg-emerald-500 rounded-full" 
                              style={{ width: `${Math.min(100, (r.quantity_fulfilled / r.quantity_required) * 100)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-4 font-bold text-slate-600 text-center">{UNIT_LABELS[r.unit] || r.unit || "unit"}</td>
                      <td className="py-4">
                        <span className={getUrgencyStyle(r.urgency)}>
                          {r.urgency}
                        </span>
                      </td>
                      <td className="py-4 text-slate-600">
                        {r.needed_by ? (
                          <span className="flex items-center gap-1.5 text-xs font-medium">
                            <Calendar size={13} className="text-slate-400" />
                            {new Date(r.needed_by).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </span>
                        ) : (
                          "Flexible"
                        )}
                      </td>
                      <td className="py-4 text-slate-600 font-medium max-w-44 truncate" title={r.location}>{r.location}</td>
                      <td className="py-4">
                        <span className={getStatusStyle(r.status)}>
                          {r.status}
                        </span>
                      </td>
                      <td className="py-4 text-slate-500 text-xs">
                        {new Date(r.created_at || Date.now()).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </td>
                      <td className="py-4 pr-2 text-right">
                        {r.status !== "Cancelled" && r.status !== "Fulfilled" ? (
                          <button
                            onClick={() => handleCancelRequest(r.id)}
                            className="inline-flex items-center gap-1 text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100/80 border border-red-100/60 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer"
                          >
                            <Trash2 size={12} />
                            Cancel
                          </button>
                        ) : (
                          <span className="text-slate-400 text-xs font-semibold">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 4. MATCHED DONATIONS SECTION */}
      {activeSection === "matched_donations" && (
        <div className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5 border border-slate-100 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-100 pb-5 mb-6">
            <div>
              <h2 className="text-2xl font-black text-[#1b263b]">Matched Donations</h2>
              <p className="text-sm text-slate-500 mt-0.5">Review donor objects matched to your active requirements.</p>
            </div>
            <div className="p-2 bg-[#e2b96f]/15 text-[#1b263b] rounded-xl">
              <Sparkles size={20} />
            </div>
          </div>

          {matches.length === 0 ? (
            <EmptyState
              title="No donations matched yet."
              text="When a donor registers an item matching your category and location, it will be paired and shown here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm text-left">
                <thead>
                  <tr className="text-slate-400 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200/80">
                    <th className="pb-3.5 pl-2">Item Name</th>
                    <th className="pb-3.5">Matched Qty</th>
                    <th className="pb-3.5">Donor Username</th>
                    <th className="pb-3.5">Donor Contact</th>
                    <th className="pb-3.5">Pickup Time</th>
                    <th className="pb-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {matches.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/50 transition duration-150">
                      <td className="py-4 pl-2 font-bold text-[#1b263b]">{m.item_name}</td>
                      <td className="py-4 font-bold text-slate-700">{m.matched_quantity} {UNIT_LABELS[m.unit] || m.unit || "unit"}</td>
                      <td className="py-4 text-slate-600 font-medium">{m.donor_name}</td>
                      <td className="py-4 text-slate-500 text-xs">{m.donor_phone || "N/A"}</td>
                      <td className="py-4 text-slate-600">
                        {m.pickup_time ? (
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-[#93650f]">
                            <Calendar size={13} />
                            {new Date(m.pickup_time).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                            {m.pickup_confirmed && <span className="ml-1 text-emerald-600 font-bold">(Confirmed)</span>}
                          </span>
                        ) : (
                          "Not scheduled yet"
                        )}
                      </td>
                      <td className="py-4">
                        <span className={getStatusStyle(m.status)}>
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 5. NGO PROFILE SECTION */}
      {activeSection === "profile" && (
        <div className="max-w-4xl mx-auto animate-fadeIn">
          <div className="rounded-3xl bg-white p-8 shadow-xl shadow-black/5 border border-slate-100">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-5 mb-6">
              <div className="p-3 bg-[#e2b96f]/15 text-[#1b263b] rounded-2xl">
                <Users size={22} />
              </div>
              <div>
                <h2 className="text-2xl font-black text-[#1b263b]">NGO Profile Details</h2>
                <p className="text-sm text-slate-500 mt-0.5">Manage details shown to donors and administrative units.</p>
              </div>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                {/* NGO Name */}
                <label className="block col-span-2 md:col-span-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">NGO Name</span>
                  <input
                    type="text"
                    required
                    value={profileForm.ngo_name}
                    onChange={(e) => setProfileForm({ ...profileForm, ngo_name: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>

                {/* Registration Number */}
                <label className="block col-span-2 md:col-span-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Registration Number</span>
                  <input
                    type="text"
                    required
                    value={profileForm.registration_number}
                    onChange={(e) => setProfileForm({ ...profileForm, registration_number: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>

                {/* Email Address */}
                <label className="block col-span-2 md:col-span-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Email Address</span>
                  <input
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>

                {/* Phone Number */}
                <label className="block col-span-2 md:col-span-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Phone Number</span>
                  <input
                    type="text"
                    required
                    value={profileForm.phone_number}
                    onChange={(e) => setProfileForm({ ...profileForm, phone_number: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>

                {/* Website Link */}
                <label className="block col-span-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Website Link</span>
                  <div className="relative">
                    <input
                      type="url"
                      value={profileForm.website_link}
                      onChange={(e) => setProfileForm({ ...profileForm, website_link: e.target.value })}
                      placeholder="https://yourorganisation.org"
                      className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] pl-10 pr-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                    />
                    <Globe size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 mt-1" />
                  </div>
                </label>

                {/* Description */}
                <label className="block col-span-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">NGO Mission / Description</span>
                  <textarea
                    value={profileForm.description}
                    onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
                    rows="3"
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>

                {/* Address */}
                <label className="block col-span-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Address</span>
                  <input
                    type="text"
                    required
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>

                {/* City */}
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">City</span>
                  <input
                    type="text"
                    required
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>

                {/* State */}
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">State</span>
                  <input
                    type="text"
                    required
                    value={profileForm.state}
                    onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>

                {/* Pincode */}
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Pincode</span>
                  <input
                    type="text"
                    required
                    value={profileForm.pincode}
                    onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>

                {/* Language */}
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Language Preference</span>
                  <input
                    type="text"
                    value={profileForm.language}
                    onChange={(e) => setProfileForm({ ...profileForm, language: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition"
                  />
                </label>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-2xl bg-[#1b263b] hover:bg-[#23304a] disabled:bg-slate-400 text-white px-8 py-3 text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 duration-200 transition flex items-center gap-2 cursor-pointer"
                >
                  {savingProfile ? "Saving Profile..." : "Save NGO Profile"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {cancelRequestId && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-100 shadow-2xl mx-4 animate-scaleUp">
            <h3 className="text-lg font-black text-slate-800">Cancel Request</h3>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">
              Are you sure you want to cancel this request? This action is permanent and cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setCancelRequestId(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#1b263b] hover:bg-slate-50 transition cursor-pointer"
              >
                Go Back
              </button>
              <button
                onClick={async () => {
                  const id = cancelRequestId;
                  setCancelRequestId(null);
                  const activeToken = localStorage.getItem("token");
                  try {
                    await api.put(`ngos/requests/${id}/`, { status: "Cancelled" }, {
                      headers: { Authorization: `Bearer ${activeToken}` },
                    });
                    triggerToast("Request cancelled successfully.");
                    await fetchRequests();
                  } catch (err) {
                    console.error("Could not cancel request:", err);
                    triggerToast("Failed to cancel request on the server.", "error");
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast.show && (
        <div className={`fixed bottom-6 right-6 px-5 py-3.5 rounded-2xl shadow-2xl z-50 flex items-center gap-2.5 border text-xs font-bold transition-all duration-300 animate-slideUp text-white ${
          toast.type === "error"
            ? "bg-rose-600 border-rose-500"
            : "bg-slate-900 border-slate-800"
        }`}>
          <span>{toast.type === "error" ? "❌" : "✨"}</span>
          <span>{toast.message}</span>
        </div>
      )}
    </NgoLayout>
  );
}