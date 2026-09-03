import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import {
  Users,
  Building2,
  FileText,
  Truck,
  Power,
  ShieldCheck,
  ShieldAlert,
  Download,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Menu,
  Activity,
  ArrowRight,
  TrendingUp,
  Package,
  Heart,
} from "lucide-react";
import api from "../services/api";

const CATEGORY_ICONS = {
  Clothing: "👕",
  Education: "📚",
  Food: "🍚",
  Healthcare: "💊",
  Footwear: "👟",
  Accessories: "🎒",
  Electronics: "💻",
  Household: "🏠",
  General: "📦",
};

export default function AdminDashboard() {
  const token = localStorage.getItem("token");
  const userType = localStorage.getItem("user_type") || "";

  // Route Protection: Admin access only
  if (!token || userType.toLowerCase() !== "admin") {
    return <Navigate to="/login?role=admin" replace />;
  }

  // Active section state
  const [activeTab, setActiveTab] = useState("overview");

  // Backend data states
  const [stats, setStats] = useState({
    total_donors: 0,
    total_ngos: 0,
    total_requests: 0,
    total_completed_deliveries: 0,
  });

  const [donors, setDonors] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [donations, setDonations] = useState([]);

  // Filter/Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [ngoStatusFilter, setNgoStatusFilter] = useState("All");
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState("All");
  const [donationCategoryFilter, setDonationCategoryFilter] = useState("All");

  // UI States
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const [confirmNgoAction, setConfirmNgoAction] = useState(null); // { ngoId, status }

  const triggerToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 4000);
  };

  // Fetch data functions
  const fetchStats = async () => {
    try {
      const res = await api.get("accounts/admin/stats/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats(res.data);
    } catch (err) {
      console.error("Failed to load statistics:", err);
    }
  };

  const fetchDonors = async () => {
    try {
      const res = await api.get("accounts/admin/donors/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDonors(res.data);
    } catch (err) {
      console.error("Failed to load donors:", err);
    }
  };

  const fetchNgos = async () => {
    try {
      const res = await api.get("accounts/admin/ngos/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNgos(res.data);
    } catch (err) {
      console.error("Failed to load NGOs:", err);
    }
  };

  const fetchDeliveries = async () => {
    try {
      const res = await api.get("accounts/admin/deliveries/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDeliveries(res.data);
    } catch (err) {
      console.error("Failed to load deliveries:", err);
    }
  };

  const fetchDonations = async () => {
    try {
      const res = await api.get("accounts/admin/donations/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDonations(res.data);
    } catch (err) {
      console.error("Failed to load donations:", err);
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    await Promise.all([fetchStats(), fetchDonors(), fetchNgos(), fetchDeliveries(), fetchDonations()]);
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Action handlers
  const handleToggleDonorActive = async (userId, currentActive) => {
    try {
      const res = await api.post(
        `accounts/admin/donors/${userId}/toggle-active/`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        triggerToast(
          `Donor account ${res.data.is_active ? "activated" : "deactivated"} successfully!`
        );
        fetchDonors();
      }
    } catch (err) {
      triggerToast("Failed to toggle donor active status.", "error");
    }
  };

  const handleToggleNgoActive = async (userId, currentActive) => {
    try {
      const res = await api.post(
        `accounts/admin/ngos/${userId}/toggle-active/`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        triggerToast(
          `NGO account ${res.data.is_active ? "activated" : "deactivated"} successfully!`
        );
        fetchNgos();
      }
    } catch (err) {
      triggerToast("Failed to toggle NGO active status.", "error");
    }
  };

  const handleVerifyNgo = async (ngoId, verificationStatus) => {
    try {
      const res = await api.post(
        `accounts/admin/ngos/${ngoId}/verify/`,
        { status: verificationStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        triggerToast(`NGO status updated to ${verificationStatus}!`);
        fetchNgos();
        fetchStats();
      }
    } catch (err) {
      triggerToast("Failed to verify NGO.", "error");
    }
    setConfirmNgoAction(null);
  };

  const handleUpdateDeliveryStatus = async (matchId, newStatus) => {
    try {
      const res = await api.post(
        `accounts/admin/deliveries/${matchId}/update-status/`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        triggerToast(`Delivery status updated to ${newStatus}!`);
        fetchDeliveries();
        fetchStats();
      }
    } catch (err) {
      triggerToast("Failed to update delivery status.", "error");
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  // Searching & Filtering lists
  const filteredDonors = donors.filter(
    (d) =>
      d.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.phone_number.includes(searchQuery)
  );

  const filteredNgos = ngos.filter((n) => {
    const matchesSearch =
      n.ngo_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.phone_number.includes(searchQuery) ||
      (n.registration_number && n.registration_number.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesFilter = ngoStatusFilter === "All" || n.status === ngoStatusFilter;

    return matchesSearch && matchesFilter;
  });

  const filteredDeliveries = deliveries.filter((d) => {
    const matchesSearch =
      d.donor_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.ngo_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.item_name.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFilter = deliveryStatusFilter === "All" || d.status === deliveryStatusFilter;

    return matchesSearch && matchesFilter;
  });

  const filteredDonations = donations.filter((d) => {
    const matchesSearch =
      d.donor_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.item_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.donor_email.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      donationCategoryFilter === "All" || d.category === donationCategoryFilter;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-outfit text-slate-800">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-xl transition-all duration-300 animate-slideUp text-white text-sm font-bold ${
          toast.type === "error" ? "bg-rose-600" : "bg-emerald-600"
        }`}>
          {toast.type === "error" ? <XCircle className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header bar */}
      <header className="bg-slate-900 text-white shadow-md z-10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-500 flex items-center justify-center shadow-md">
            <span className="text-xl">🛠️</span>
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight leading-none">DonateBridge</h1>
            <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-widest">
              Central Administration Control
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-xs font-bold text-slate-200">Logged in as</span>
            <span className="text-xs font-extrabold text-amber-400">System Admin</span>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-900/60 hover:text-rose-200 transition text-xs font-bold border border-slate-700 cursor-pointer"
          >
            <Power className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Sidebar Nav */}
        <aside className="w-full md:w-64 bg-slate-900 text-slate-400 border-t border-slate-800 p-4 md:p-6 space-y-2 shrink-0 md:min-h-[calc(100h-72px)]">
          <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider px-3 mb-2">
            Navigation Menu
          </div>
          <button
            onClick={() => { setActiveTab("overview"); setSearchQuery(""); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-extrabold transition cursor-pointer ${
              activeTab === "overview"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10"
                : "hover:bg-slate-800 hover:text-slate-200"
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Overview Dashboard</span>
          </button>

          <button
            onClick={() => { setActiveTab("donors"); setSearchQuery(""); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-extrabold transition cursor-pointer ${
              activeTab === "donors"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10"
                : "hover:bg-slate-800 hover:text-slate-200"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Manage Donors</span>
          </button>

          <button
            onClick={() => { setActiveTab("ngos"); setSearchQuery(""); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-extrabold transition cursor-pointer ${
              activeTab === "ngos"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10"
                : "hover:bg-slate-800 hover:text-slate-200"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Manage NGOs</span>
          </button>

          <button
            onClick={() => { setActiveTab("deliveries"); setSearchQuery(""); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-extrabold transition cursor-pointer ${
              activeTab === "deliveries"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10"
                : "hover:bg-slate-800 hover:text-slate-200"
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Donation Deliveries</span>
          </button>

          <button
            onClick={() => { setActiveTab("donations"); setSearchQuery(""); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-extrabold transition cursor-pointer ${
              activeTab === "donations"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10"
                : "hover:bg-slate-800 hover:text-slate-200"
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Donated Items List</span>
          </button>
        </aside>

        {/* Content Panel */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-amber-500 border-t-transparent" />
              <p className="text-slate-500 font-extrabold text-sm uppercase tracking-wider">
                Loading Administration Data...
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* TAB 1: OVERVIEW */}
              {activeTab === "overview" && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-2xl font-black tracking-tight">System Performance & Analytics</h2>
                    <p className="text-slate-500 text-xs font-bold">
                      Real-time key statistics tracking across DonateBridge platform
                    </p>
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Donors Stat */}
                    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                      <div className="flex items-center justify-between mb-3 text-indigo-600">
                        <span className="text-slate-400 text-[10px] font-bold tracking-wider uppercase">
                          Total Registered Donors
                        </span>
                        <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-100">
                          <Users className="w-5 h-5" />
                        </div>
                      </div>
                      <div className="text-3xl font-black text-slate-900">{stats.total_donors}</div>
                      <div className="mt-2 text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>Active community members</span>
                      </div>
                    </div>

                    {/* NGOs Stat */}
                    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                      <div className="flex items-center justify-between mb-3 text-teal-600">
                        <span className="text-slate-400 text-[10px] font-bold tracking-wider uppercase">
                          Registered NGOs
                        </span>
                        <div className="p-2 rounded-xl bg-teal-50 border border-teal-100">
                          <Building2 className="w-5 h-5" />
                        </div>
                      </div>
                      <div className="text-3xl font-black text-slate-900">{stats.total_ngos}</div>
                      <div className="mt-2 text-[10px] text-teal-600 font-bold flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Verified social partners</span>
                      </div>
                    </div>

                    {/* Requests Stat */}
                    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                      <div className="flex items-center justify-between mb-3 text-amber-600">
                        <span className="text-slate-400 text-[10px] font-bold tracking-wider uppercase">
                          Total Item Requests
                        </span>
                        <div className="p-2 rounded-xl bg-amber-50 border border-amber-100">
                          <FileText className="w-5 h-5" />
                        </div>
                      </div>
                      <div className="text-3xl font-black text-slate-900">{stats.total_requests}</div>
                      <div className="mt-2 text-[10px] text-slate-500 font-bold">
                        Outstanding wishlists logged
                      </div>
                    </div>

                    {/* Completed Deliveries Stat */}
                    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                      <div className="flex items-center justify-between mb-3 text-emerald-600">
                        <span className="text-slate-400 text-[10px] font-bold tracking-wider uppercase">
                          Successful Deliveries
                        </span>
                        <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100">
                          <Truck className="w-5 h-5" />
                        </div>
                      </div>
                      <div className="text-3xl font-black text-slate-900">{stats.total_completed_deliveries}</div>
                      <div className="mt-2 text-[10px] text-emerald-600 font-bold">
                        Completed matching pipelines
                      </div>
                    </div>
                  </div>

                  {/* Summary/Shortcut Row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                      <h3 className="font-extrabold text-sm text-slate-900 mb-3 uppercase tracking-wider text-slate-450">
                        Quick Administrator Shortcuts
                      </h3>
                      <div className="space-y-2.5">
                        <button
                          onClick={() => setActiveTab("ngos")}
                          className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition cursor-pointer text-left"
                        >
                          <div>
                            <h4 className="font-bold text-xs">Verify NGO Accounts</h4>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              Pending registrations require certificate approvals
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-amber-500" />
                        </button>

                        <button
                          onClick={() => setActiveTab("donations")}
                          className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition cursor-pointer text-left"
                        >
                          <div>
                            <h4 className="font-bold text-xs">Manage Donated Items</h4>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              Review donor submissions and available inventory
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-amber-500" />
                        </button>

                        <button
                          onClick={() => setActiveTab("deliveries")}
                          className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition cursor-pointer text-left"
                        >
                          <div>
                            <h4 className="font-bold text-xs">Audit Pickups & Statuses</h4>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              Monitor and track pending matching deliveries
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-amber-500" />
                        </button>
                      </div>
                    </div>

                    <div className="bg-slate-900 text-slate-300 rounded-2xl p-6 flex flex-col justify-between shadow-lg">
                      <div>
                        <span className="text-[9px] font-black tracking-widest uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-full px-2 py-0.5">
                          Admin Operations Info
                        </span>
                        <h3 className="text-white font-extrabold text-sm mt-3">Accounts Management Instructions</h3>
                        <p className="text-[11px] text-slate-400 mt-2 leading-relaxed font-semibold">
                          As an Admin, you verify newly registered NGOs by checking their uploaded government NGO certificates. Approved status allows them to post request items, while rejected or pending status locks them out from using the portal.
                        </p>
                      </div>
                      <div className="text-[10px] text-slate-500 font-extrabold mt-4 border-t border-slate-800 pt-3 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-amber-500" />
                        <span>Audit logging operates on all action clicks automatically.</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: MANAGE DONORS */}
              {activeTab === "donors" && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-black tracking-tight">Registered Donors List</h2>
                      <p className="text-slate-500 text-xs font-bold">
                        Activate, deactivate, and view registered donor user credentials
                      </p>
                    </div>

                    {/* Search bar */}
                    <div className="relative w-full sm:w-72">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search donors by name..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-white rounded-xl text-xs outline-none focus:border-amber-500 transition font-bold"
                      />
                    </div>
                  </div>

                  {/* Table view */}
                  <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="bg-slate-900 text-white text-[10px] uppercase font-black tracking-wider border-b border-slate-100">
                            <th className="py-4 px-5">ID</th>
                            <th className="py-4 px-5">Username</th>
                            <th className="py-4 px-5">Email</th>
                            <th className="py-4 px-5">Phone</th>
                            <th className="py-4 px-5">Registered At</th>
                            <th className="py-4 px-5">Status</th>
                            <th className="py-4 px-5 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150 text-xs font-bold">
                          {filteredDonors.length > 0 ? (
                            filteredDonors.map((d) => (
                              <tr key={d.id} className="hover:bg-slate-50/50 transition">
                                <td className="py-3 px-5 text-slate-400">#{d.id}</td>
                                <td className="py-3 px-5 font-black text-slate-900">{d.username}</td>
                                <td className="py-3 px-5 text-slate-500">{d.email || "No Email"}</td>
                                <td className="py-3 px-5 text-slate-500">{d.phone_number}</td>
                                <td className="py-3 px-5 text-slate-400">
                                  {new Date(d.registered_at).toLocaleDateString()}
                                </td>
                                <td className="py-3 px-5">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                    d.is_active
                                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                      : "bg-slate-500/10 text-slate-500 border border-slate-500/20"
                                  }`}>
                                    {d.is_active ? "Active" : "Inactive"}
                                  </span>
                                </td>
                                <td className="py-3 px-5 text-center">
                                  <button
                                    onClick={() => handleToggleDonorActive(d.user_id, d.is_active)}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase transition tracking-wider cursor-pointer ${
                                      d.is_active
                                        ? "bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200"
                                        : "bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200"
                                    }`}
                                  >
                                    {d.is_active ? "Deactivate" : "Activate"}
                                  </button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={7} className="py-12 text-center text-slate-400 font-bold">
                                No donors found matching your query.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: MANAGE NGOS */}
              {activeTab === "ngos" && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-black tracking-tight">NGO Verification Portal</h2>
                      <p className="text-slate-500 text-xs font-bold">
                        Approve registrations via certificate tracking and manage active status
                      </p>
                    </div>

                    {/* Filter and search bar */}
                    <div className="flex flex-col sm:flex-row items-center gap-3">
                      <div className="flex items-center gap-2 border border-slate-200 bg-white px-3 py-1.5 rounded-xl shrink-0">
                        <Filter className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-[10px] font-black text-slate-400 uppercase">Status:</span>
                        <select
                          value={ngoStatusFilter}
                          onChange={(e) => setNgoStatusFilter(e.target.value)}
                          className="bg-transparent text-xs font-bold outline-none cursor-pointer"
                        >
                          <option value="All">All NGOs</option>
                          <option value="Pending">Pending Verification</option>
                          <option value="Approved">Approved</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </div>

                      <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search NGOs by name..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-white rounded-xl text-xs outline-none focus:border-amber-500 transition font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* NGO Verification action warning */}
                  {confirmNgoAction && (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-start gap-4 shadow-sm animate-scaleUp">
                      <div className="text-2xl mt-0.5">⚠️</div>
                      <div className="flex-1">
                        <h4 className="font-extrabold text-xs text-slate-900">
                          Confirm NGO Verification status update
                        </h4>
                        <p className="text-[11px] text-slate-500 leading-relaxed mt-1 font-semibold">
                          Are you sure you want to mark this NGO as{" "}
                          <span className={`font-black uppercase ${
                            confirmNgoAction.status === "Approved" ? "text-emerald-600" : "text-rose-600"
                          }`}>
                            {confirmNgoAction.status}
                          </span>
                          ? An Approved NGO is immediately allowed to access the portal.
                        </p>
                        <div className="mt-3 flex gap-3">
                          <button
                            onClick={() => handleVerifyNgo(confirmNgoAction.ngoId, confirmNgoAction.status)}
                            className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-[10px] uppercase cursor-pointer"
                          >
                            Confirm Status
                          </button>
                          <button
                            onClick={() => setConfirmNgoAction(null)}
                            className="px-4 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold text-[10px] uppercase cursor-pointer border border-slate-200"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Table view */}
                  <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="bg-slate-900 text-white text-[10px] uppercase font-black tracking-wider border-b border-slate-100">
                            <th className="py-4 px-5">NGO Name</th>
                            <th className="py-4 px-5">Registration No</th>
                            <th className="py-4 px-5">Certificate</th>
                            <th className="py-4 px-5">Verification</th>
                            <th className="py-4 px-5">User Status</th>
                            <th className="py-4 px-5 text-center">Verify Action</th>
                            <th className="py-4 px-5 text-center">Toggle User</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150 text-xs font-bold">
                          {filteredNgos.length > 0 ? (
                            filteredNgos.map((n) => (
                              <tr key={n.id} className="hover:bg-slate-50/50 transition">
                                <td className="py-3 px-5">
                                  <div className="flex flex-col gap-0.5">
                                    <span className="font-black text-slate-900">{n.ngo_name}</span>
                                    <span className="text-[10px] text-slate-400 font-medium">
                                      {n.email} | {n.phone_number || "No Phone"}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 px-5 text-slate-500 font-semibold uppercase tracking-wider">
                                  {n.registration_number || "N/A"}
                                </td>
                                <td className="py-3 px-5">
                                  {n.certificate_file ? (
                                    <a
                                      href={n.certificate_file}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-amber-600 hover:text-amber-700 transition"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      <span>View File</span>
                                    </a>
                                  ) : (
                                    <span className="text-[10px] text-slate-400">No Document</span>
                                  )}
                                </td>
                                <td className="py-3 px-5">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                    n.status === "Approved"
                                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                      : n.status === "Rejected"
                                      ? "bg-rose-500/10 text-rose-600 border border-rose-500/20"
                                      : "bg-amber-500/10 text-amber-600 border border-amber-500/20 animate-pulse"
                                  }`}>
                                    {n.status}
                                  </span>
                                </td>
                                <td className="py-3 px-5">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                    n.is_active
                                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                      : "bg-slate-500/10 text-slate-500 border border-slate-500/20"
                                  }`}>
                                    {n.is_active ? "Active" : "Inactive"}
                                  </span>
                                </td>
                                <td className="py-3 px-5 text-center">
                                  {n.status === "Pending" ? (
                                    <div className="flex items-center justify-center gap-1.5">
                                      <button
                                        onClick={() => setConfirmNgoAction({ ngoId: n.id, status: "Approved" })}
                                        className="p-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-250 transition cursor-pointer"
                                        title="Approve NGO"
                                      >
                                        <CheckCircle className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => setConfirmNgoAction({ ngoId: n.id, status: "Rejected" })}
                                        className="p-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-250 transition cursor-pointer"
                                        title="Reject NGO"
                                      >
                                        <XCircle className="w-4 h-4" />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => setConfirmNgoAction({ ngoId: n.id, status: n.status === "Approved" ? "Rejected" : "Approved" })}
                                      className="px-2.5 py-1 rounded bg-slate-50 hover:bg-slate-100 text-[9px] font-extrabold uppercase tracking-wider text-slate-600 border border-slate-200 cursor-pointer"
                                    >
                                      Change Verification
                                    </button>
                                  )}
                                </td>
                                <td className="py-3 px-5 text-center">
                                  <button
                                    onClick={() => handleToggleNgoActive(n.user_id, n.is_active)}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase transition tracking-wider cursor-pointer ${
                                      n.is_active
                                        ? "bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200"
                                        : "bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200"
                                    }`}
                                  >
                                    {n.is_active ? "Deactivate" : "Activate"}
                                  </button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={7} className="py-12 text-center text-slate-400 font-bold">
                                No NGOs found matching your filter options.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: DONATION DELIVERIES */}
              {activeTab === "deliveries" && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-black tracking-tight">Matching Deliveries Audit</h2>
                      <p className="text-slate-500 text-xs font-bold">
                        Monitor item matches and update pickup/completion status codes
                      </p>
                    </div>

                    {/* Filter and search bar */}
                    <div className="flex flex-col sm:flex-row items-center gap-3">
                      <div className="flex items-center gap-2 border border-slate-200 bg-white px-3 py-1.5 rounded-xl shrink-0">
                        <Filter className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-[10px] font-black text-slate-400 uppercase">Status:</span>
                        <select
                          value={deliveryStatusFilter}
                          onChange={(e) => setDeliveryStatusFilter(e.target.value)}
                          className="bg-transparent text-xs font-bold outline-none cursor-pointer"
                        >
                          <option value="All">All Deliveries</option>
                          <option value="Matched">Matched</option>
                          <option value="Pickup Pending">Pickup Pending</option>
                          <option value="Pickup Confirmed">Pickup Confirmed</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>

                      <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search deliveries..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-white rounded-xl text-xs outline-none focus:border-amber-500 transition font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Table view */}
                  <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="bg-slate-900 text-white text-[10px] uppercase font-black tracking-wider border-b border-slate-100">
                            <th className="py-4 px-5">Match ID</th>
                            <th className="py-4 px-5">Donor Name</th>
                            <th className="py-4 px-5">Target NGO</th>
                            <th className="py-4 px-5">Item Details</th>
                            <th className="py-4 px-5">Match Status</th>
                            <th className="py-4 px-5">Pickup Info</th>
                            <th className="py-4 px-5 text-center font-bold">Update Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150 text-xs font-bold">
                          {filteredDeliveries.length > 0 ? (
                            filteredDeliveries.map((d) => (
                              <tr key={d.id} className="hover:bg-slate-50/50 transition">
                                <td className="py-3 px-5 text-slate-400">#{d.id}</td>
                                <td className="py-3 px-5 font-black text-slate-900">{d.donor_name}</td>
                                <td className="py-3 px-5 font-black text-slate-900">{d.ngo_name}</td>
                                <td className="py-3 px-5">
                                  <div className="flex flex-col gap-0.5">
                                    <span className="text-slate-800 font-extrabold">{d.item_name}</span>
                                    <span className="text-[10px] text-slate-500 font-bold">
                                      Quantity: {d.quantity}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 px-5">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                    d.status === "Completed"
                                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                      : d.status === "Cancelled"
                                      ? "bg-rose-500/10 text-rose-600 border border-rose-500/20"
                                      : d.status === "Pickup Confirmed"
                                      ? "bg-indigo-500/10 text-indigo-600 border border-indigo-500/20"
                                      : "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                                  }`}>
                                    {d.status}
                                  </span>
                                </td>
                                <td className="py-3 px-5">
                                  <div className="flex flex-col gap-0.5 max-w-[180px]">
                                    <span className="text-[10px] text-slate-700 font-bold truncate">
                                      {d.pickup_location || "Location not set"}
                                    </span>
                                    <span className="text-[9px] text-slate-400 font-medium">
                                      {d.pickup_time
                                        ? new Date(d.pickup_time).toLocaleString()
                                        : "No schedule set"}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 px-5 text-center">
                                  <select
                                    value={d.status}
                                    onChange={(e) => handleUpdateDeliveryStatus(d.id, e.target.value)}
                                    className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold outline-none cursor-pointer"
                                  >
                                    <option value="Matched">Matched</option>
                                    <option value="Pickup Pending">Pickup Pending</option>
                                    <option value="Pickup Confirmed">Pickup Confirmed</option>
                                    <option value="Completed">Completed</option>
                                    <option value="Cancelled">Cancelled</option>
                                  </select>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={7} className="py-12 text-center text-slate-400 font-bold">
                                No matching deliveries found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: DONATED ITEMS LIST */}
              {activeTab === "donations" && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-black tracking-tight">Donated Items Catalog</h2>
                      <p className="text-slate-500 text-xs font-bold">
                        Review all donation submissions, current available quantities, and item statuses
                      </p>
                    </div>

                    {/* Filter and search bar */}
                    <div className="flex flex-col sm:flex-row items-center gap-3">
                      <div className="flex items-center gap-2 border border-slate-200 bg-white px-3 py-1.5 rounded-xl shrink-0">
                        <Filter className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-[10px] font-black text-slate-400 uppercase">Category:</span>
                        <select
                          value={donationCategoryFilter}
                          onChange={(e) => setDonationCategoryFilter(e.target.value)}
                          className="bg-transparent text-xs font-bold outline-none cursor-pointer"
                        >
                          <option value="All">All Categories</option>
                          <option value="Food">Food</option>
                          <option value="Clothing">Clothing</option>
                          <option value="Education">Education</option>
                          <option value="Healthcare">Healthcare</option>
                          <option value="Household">Household</option>
                          <option value="General">General/Other</option>
                        </select>
                      </div>

                      <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search items or donors..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-white rounded-xl text-xs outline-none focus:border-amber-500 transition font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Table view */}
                  <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="bg-slate-900 text-white text-[10px] uppercase font-black tracking-wider border-b border-slate-100">
                            <th className="py-4 px-5">ID</th>
                            <th className="py-4 px-5">Donor Details</th>
                            <th className="py-4 px-5">Item Details</th>
                            <th className="py-4 px-5">Quantity (Total / Rem)</th>
                            <th className="py-4 px-5">Submitted Date</th>
                            <th className="py-4 px-5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150 text-xs font-bold">
                          {filteredDonations.length > 0 ? (
                            filteredDonations.map((d) => {
                              const status =
                                d.quantity_remaining === 0
                                  ? "Fully Matched"
                                  : d.quantity_remaining < d.quantity
                                  ? "Partially Matched"
                                  : "Available";
                              return (
                                <tr key={d.id} className="hover:bg-slate-50/50 transition">
                                  <td className="py-3 px-5 text-slate-400">#{d.id}</td>
                                  <td className="py-3 px-5">
                                    <div className="flex flex-col gap-0.5">
                                      <span className="text-slate-900 font-extrabold">{d.donor_name}</span>
                                      <span className="text-[10px] text-slate-500 font-semibold">{d.donor_email}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-5">
                                    <div className="flex items-center gap-3">
                                      <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/80 flex items-center justify-center text-base shrink-0 shadow-xs">
                                        {CATEGORY_ICONS[d.category] || "📦"}
                                      </div>
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-slate-900 font-black">{d.item_name}</span>
                                        <span className="text-[10px] text-slate-400 font-bold uppercase">{d.category}</span>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3 px-5">
                                    <div className="flex items-center gap-2">
                                      <span className="text-slate-800 font-extrabold">{d.quantity}</span>
                                      <span className="text-slate-300">/</span>
                                      <span className="text-amber-600 font-black">{d.quantity_remaining}</span>
                                      <span className="text-[10px] text-slate-400 font-medium">{d.unit}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-5 text-slate-500">
                                    {new Date(d.created_at).toLocaleDateString()}
                                  </td>
                                  <td className="py-3 px-5">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                      status === "Fully Matched"
                                        ? "bg-slate-500/10 text-slate-500 border border-slate-500/20"
                                        : status === "Partially Matched"
                                        ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                                        : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                    }`}>
                                      {status}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan={6} className="py-12 text-center text-slate-400 font-bold">
                                No donated items found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}
        </main>
      </div>
    </div>
  );
}
