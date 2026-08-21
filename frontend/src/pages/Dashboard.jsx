import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import {
  Heart,
  Package,
  Users,
  Sparkles,
  MapPin,
  Settings,
  TrendingUp,
  Upload,
  ShoppingCart,
  Trash2,
  Camera,
  WandSparkles,
  ScanSearch,
  CheckCircle2,
  BarChart3,
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from "recharts";
import api from "../services/api";
import DashboardHeader from "../components/DashboardHeader";
import DashboardSidebar from "../components/DashboardSidebar";
import { DonationsTable, ProfileCard, Metric, StatCard, InputField, EmptyState } from "../components/DashboardWidgets";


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

const TREND_DATA = [
  { month: "Feb", value: 12 },
  { month: "Mar", value: 19 },
  { month: "Apr", value: 14 },
  { month: "May", value: 27 },
  { month: "Jun", value: 22 },
  { month: "Jul", value: 34 },
  { month: "Aug", value: 41 },
];

const RECENT_DONATIONS = [
  { id: "DN-1042", item: "Winter clothing (32 kg)", ngo: "Asha Foundation", date: "3 Aug", status: "Delivered" },
  { id: "DN-1039", item: "Rice & pulses (50 kg)", ngo: "Anna Seva Trust", date: "29 Jul", status: "In transit" },
  { id: "DN-1031", item: "Textbooks (18 units)", ngo: "Deeksha Learning Circle", date: "21 Jul", status: "Delivered" },
  { id: "DN-1027", item: "First-aid kits (10 units)", ngo: "Sahaya Health Collective", date: "14 Jul", status: "Matched" },
];

const ALL_DONATIONS = [
  { id: "DN-1042", item: "Winter clothing (32 kg)", ngo: "Asha Foundation", date: "3 Aug", status: "Delivered" },
  { id: "DN-1039", item: "Rice & pulses (50 kg)", ngo: "Anna Seva Trust", date: "29 Jul", status: "In transit" },
  { id: "DN-1031", item: "Textbooks (18 units)", ngo: "Deeksha Learning Circle", date: "21 Jul", status: "Delivered" },
  { id: "DN-1027", item: "First-aid kits (10 units)", ngo: "Sahaya Health Collective", date: "14 Jul", status: "Matched" },
  { id: "DN-1019", item: "Blankets (15 units)", ngo: "Asha Foundation", date: "2 Jul", status: "Delivered" },
  { id: "DN-1012", item: "Stationery kits (40 units)", ngo: "Deeksha Learning Circle", date: "24 Jun", status: "Delivered" },
  { id: "DN-1005", item: "Cooked meals (80 servings)", ngo: "Anna Seva Trust", date: "15 Jun", status: "Delivered" },
];

const AI_MATCHES = [
  { name: "Asha Foundation", need: "Needs winter clothing", distance: "2.1 km", score: 96 },
  { name: "Sahaya Health Collective", need: "Needs first-aid supplies", distance: "4.6 km", score: 91 },
  { name: "Deeksha Learning Circle", need: "Needs school stationery", distance: "5.8 km", score: 84 },
];

// Removed static NGO_LIST mock array

const STATUS_STYLES = {
  Delivered: "bg-[#e3efe6] text-[#1f7a45]",
  "In transit": "bg-[#fdf1dc] text-[#93650f]",
  Matched: "bg-[#eef1f7] text-[#1b263b]",
};

const DEFAULT_UPLOAD_FORM = {
  itemId: "",
  itemName: "",
  category: "",
  quantity: "1",
  condition: "Good",
  notes: "",
  suggestedNgo: "",
};

function Dashboard() {
  const userType = localStorage.getItem("user_type") || "donor";
  if (userType === "ngo") {
    return <Navigate to="/ngo-dashboard" replace />;
  }
  const fallbackName = localStorage.getItem("user_name") || (userType === "ngo" ? "NGO Partner" : "Donor");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [uploadPreview, setUploadPreview] = useState("");
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadForm, setUploadForm] = useState(DEFAULT_UPLOAD_FORM);
  const [detectedItems, setDetectedItems] = useState([]);
  const [detectionSummary, setDetectionSummary] = useState("");
  const [uploadStatus, setUploadStatus] = useState("No file uploaded yet");

  // Custom live matching states
  const [itemsList, setItemsList] = useState([]);
  const [myDonationsList, setMyDonationsList] = useState([]);
  const [myMatchesList, setMyMatchesList] = useState([]);
  const [potentialMatches, setPotentialMatches] = useState([]);
  const [activeDonationId, setActiveDonationId] = useState(null);
  const [matchingMode, setMatchingMode] = useState("donor");
  const [detectedItemsList, setDetectedItemsList] = useState([]);

  // Professional UX states
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const [deleteDonationId, setDeleteDonationId] = useState(null);

  const triggerToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const handleAddManualItem = () => {
    setDetectedItemsList((current) => [
      ...current,
      {
        id: `manual-${Date.now()}`,
        itemId: "",
        itemName: "",
        category: "",
        quantity: "1",
        confidence: null,
        notes: "Manually added item"
      }
    ]);
  };

  // Dynamic approved NGO states
  const [approvedNgos, setApprovedNgos] = useState([]);
  const [loadingNgos, setLoadingNgos] = useState(false);
  const [ngoError, setNgoError] = useState("");
  const [settingsForm, setSettingsForm] = useState({
    name: "",
    email: "",
    phone_number: "",
    language_preference: "",
    city: "",
    state: "",
    address: "",
    pincode: "",
  });

  const donorStats = useMemo(() => {
    let totalDonations = myDonationsList.length;
    let availableItems = 0;
    let matchedItems = 0;
    let completedDonations = 0;

    myDonationsList.forEach(d => {
      const qty = parseInt(d.quantity, 10) || 0;
      const rem = parseInt(d.quantity_remaining, 10) || 0;
      availableItems += rem;
      matchedItems += (qty - rem);
      if (qty > 0 && rem === 0) {
        completedDonations += 1;
      }
    });

    return {
      totalDonations,
      availableItems,
      matchedItems,
      completedDonations
    };
  }, [myDonationsList]);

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

  const fetchMyDonations = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const response = await api.get("donations/my-donations/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (Array.isArray(response.data)) {
        setMyDonationsList(response.data);
      }
    } catch (err) {
      console.error("Failed to load donations list:", err);
    }
  };

  const fetchMyMatches = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const response = await api.get("matching/donor-matches/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (Array.isArray(response.data)) {
        setMyMatchesList(response.data);
      }
    } catch (err) {
      console.error("Failed to load donor matches:", err);
    }
  };

  const handleSubmitDonation = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      triggerToast("Please log in first.", "error");
      return;
    }
    
    if (detectedItemsList.length === 0) {
      triggerToast("Please add or verify at least one item.", "error");
      return;
    }
    
    const invalidItem = detectedItemsList.find(x => !x.itemId);
    if (invalidItem) {
      triggerToast(`Please select a catalog item for "${invalidItem.itemName || "Unnamed Item"}".`, "error");
      return;
    }
    
    try {
      const payload = {
        items: detectedItemsList.map((item) => ({
          item: parseInt(item.itemId, 10),
          quantity: parseInt(item.quantity, 10) || 1
        })),
        mode: matchingMode,
        donation_id: activeDonationId
      };
      
      const response = await api.post("donations/create/", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        triggerToast(response.data.message || "Donations submitted successfully!");
        fetchMyDonations();
        
        if (matchingMode === "auto") {
          fetchMyMatches();
          setActiveSection("matches");
        } else {
          const firstCreated = response.data.donations?.[0];
          if (firstCreated) {
            const matchRes = await api.post("matching/find-matches/", {
              donation_id: firstCreated.donation_id
            }, {
              headers: { Authorization: `Bearer ${token}` }
            });
            setPotentialMatches(matchRes.data);
            setActiveDonationId(firstCreated.donation_id);
          }
          setActiveSection("matches");
        }
        
        setUploadPreview("");
        setUploadFileName("");
        setUploadStatus("No file uploaded yet");
        setDetectedItemsList([]);
      }
    } catch (error) {
      console.error("Failed to submit donation:", error);
      triggerToast("Submission failed: " + (error.response?.data?.message || error.message), "error");
    }
  };

  const handleConfirmManualMatch = async (ngoRequestId) => {
    const token = localStorage.getItem("token");
    try {
      const response = await api.post("matching/confirm-match/", {
        donation_id: activeDonationId,
        ngo_request_id: ngoRequestId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        triggerToast(response.data.message);
        setPotentialMatches([]);
        setActiveDonationId(null);
        fetchMyMatches();
        fetchMyDonations();
      }
    } catch (err) {
      console.error("Match confirmation error:", err);
      triggerToast("Failed to confirm match: " + (err.response?.data?.message || err.message), "error");
    }
  };

  const handleConfirmPickup = async (matchId) => {
    const token = localStorage.getItem("token");
    try {
      const response = await api.post(`matching/matches/${matchId}/confirm-pickup/`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        triggerToast("Pickup confirmed successfully!");
        fetchMyMatches();
      }
    } catch (err) {
      console.error("Pickup confirmation error:", err);
      triggerToast("Failed to confirm pickup: " + (err.response?.data?.message || err.message), "error");
    }
  };

  const handleDeleteDonation = async (donationId) => {
    setDeleteDonationId(donationId);
  };

  const handleFindMatchesForDonation = async (donationId) => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const matchRes = await api.post("matching/find-matches/", {
        donation_id: donationId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPotentialMatches(matchRes.data);
      setActiveDonationId(donationId);
      setActiveSection("matches");
      triggerToast("NGO requests retrieved! Choose a match below.");
    } catch (err) {
      console.error("Error finding matches:", err);
      triggerToast("Failed to find matches: " + (err.response?.data?.message || err.message), "error");
    }
  };

  const handleEditDonation = async (donation) => {
    const matched = donation.quantity - donation.quantity_remaining;
    const input = window.prompt(
      `Enter new quantity for ${donation.item_name} (minimum: ${matched} since ${matched} is already matched):`, 
      donation.quantity
    );
    if (input === null) return; // Cancelled
    const val = parseInt(input, 10);
    if (isNaN(val) || val <= 0) {
      triggerToast("Please enter a valid positive number.", "error");
      return;
    }
    if (val < matched) {
      triggerToast(`Cannot reduce quantity below matched quantity (${matched}).`, "error");
      return;
    }

    const token = localStorage.getItem("token");
    try {
      const res = await api.post(`donations/${donation.donation_id}/update/`, {
        quantity: val
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        triggerToast(res.data.message);
        fetchMyDonations();
      }
    } catch (err) {
      console.error("Failed to update donation:", err);
      triggerToast("Update failed: " + (err.response?.data?.message || err.message), "error");
    }
  };

  const fetchApprovedNgos = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setLoadingNgos(true);
    setNgoError("");
    try {
      const response = await api.get("ngos/approved/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (Array.isArray(response.data)) {
        setApprovedNgos(response.data);
      } else {
        setNgoError("Unable to load NGOs. Please try again.");
      }
    } catch (err) {
      console.error("Failed to load approved NGOs:", err);
      setNgoError("Unable to load NGOs. Please try again.");
    } finally {
      setLoadingNgos(false);
    }
  };

  useEffect(() => {
    fetchItems();
    fetchMyDonations();
    fetchMyMatches();
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      if (activeSection === "donations") {
        fetchMyDonations();
      }
      if (activeSection === "matches" || activeSection === "dashboard") {
        fetchMyMatches();
      }
      if (activeSection === "ngos") {
        fetchApprovedNgos();
      }
    }
  }, [activeSection]);

  useEffect(() => {
    const storedCart = localStorage.getItem("donation_cart");
    if (storedCart) {
      try {
        setCartItems(JSON.parse(storedCart));
      } catch {
        setCartItems([]);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("donation_cart", JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setProfile({
          name: fallbackName,
          email: "N/A",
          phone_number: "N/A",
          city: "N/A",
          state: "N/A",
          status: userType === "ngo" ? "Pending approval" : "Active",
          language_preference: "English",
        });
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("accounts/profile/", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            user_type: userType.toUpperCase(),
          },
        });

        setProfile({
          username: response.data.username || null,
          name: response.data.name || response.data.username || fallbackName,
          email: response.data.email || "N/A",
          phone_number: response.data.phone_number || "N/A",
          city: response.data.city || "N/A",
          state: response.data.state || "N/A",
          address: response.data.address || "",
          pincode: response.data.pincode || "",
          status: response.data.status || (userType === "ngo" ? "Pending approval" : "Active"),
          language_preference: response.data.language_preference || "English",
        });
      } catch {
        setProfile({
          name: fallbackName,
          email: "N/A",
          phone_number: "N/A",
          city: "N/A",
          state: "N/A",
          status: userType === "ngo" ? "Pending approval" : "Active",
          language_preference: "English",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [fallbackName, userType]);

  useEffect(() => {
    if (profile) {
      setSettingsForm({
        name: profile.username || profile.name || "",
        email: profile.email || "",
        phone_number: profile.phone_number || "",
        language_preference: profile.language_preference || "English",
        city: profile.city || "",
        state: profile.state || "",
        address: profile.address || "",
        pincode: profile.pincode || "",
      });
    }
  }, [profile]);

  useEffect(() => {
    return () => {
      if (uploadPreview) {
        URL.revokeObjectURL(uploadPreview);
      }
    };
  }, [uploadPreview]);

  const initials = useMemo(() => {
    const name = profile?.username || profile?.name || fallbackName;
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  }, [fallbackName, profile]);

  const navItems = [
    { key: "dashboard", label: "Dashboard", icon: BarChart3 },
    { key: "upload", label: "Upload Donation", icon: Upload },
    { key: "donations", label: "My Donations", icon: Package },
    { key: "matches", label: "AI Matches", icon: Sparkles },
    { key: "ngos", label: "Find NGOs", icon: MapPin },
    { key: "settings", label: "Settings", icon: Settings },
  ];

const handleUploadFile = async (event) => {
  const file = event.target.files?.[0];

  if (!file) return;

  if (uploadPreview) {
    URL.revokeObjectURL(uploadPreview);
  }

  const nextPreview = URL.createObjectURL(file);

  setUploadPreview(nextPreview);
  setUploadFileName(file.name);

  setUploadStatus("Analyzing image...");
  setDetectedItemsList([]);

  const token = localStorage.getItem("token");

  if (!token) {
    setUploadStatus("Please login before uploading an image.");
    return;
  }

  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post(
      "donations/detect/",
      formData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      }
    );

    console.log("AI DETECTION RESPONSE:", response.data);

    const data = response.data;
    const objects = data?.objects || [];

    if (data?.success && objects.length > 0) {
      const mappedList = objects.map((item, idx) => ({
        id: `det-${Date.now()}-${idx}`,
        itemId: item.item_id ? String(item.item_id) : "",
        itemName: item.item_name || item.object_name,
        category: item.category || "General",
        quantity: String(item.quantity || 1),
        confidence: item.confidence || 0,
        notes: `Detected with ${Math.round((item.confidence || 0) * 100)}% confidence`
      }));
      
      setDetectedItemsList(mappedList);
      setUploadStatus(`Detected ${objects.length} items.`);
      setActiveDonationId(data.donation_id);
    } else {
      setDetectedItemsList([]);
      setUploadStatus(
        data.message || "No items were confidently detected. Please select item details manually."
      );
    }

  } catch (error) {
    console.error("Detection API error:", error);
    setDetectedItemsList([]);
    setUploadStatus(
      "AI detection failed. Please enter the item details manually."
    );
  }

  setActiveSection("upload");
};

  const handleFormChange = (field, value) => {
    setUploadForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleAddToCart = () => {
    if (!uploadPreview) {
      alert("Please upload an image first.");
      return;
    }

    if (!uploadForm.itemName.trim()) {
      alert("Please fill the item name before adding to cart.");
      return;
    }

    setCartItems((current) => [
      {
        id: `${Date.now()}`,
        preview: uploadPreview,
        fileName: uploadFileName,
        ...uploadForm,
      },
      ...current,
    ]);

    setActiveSection("cart");
  };

  const removeCartItem = (id) => {
    setCartItems((current) => current.filter((item) => item.id !== id));
  };

  const handleSaveSettings = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      triggerToast('You must be logged in to save settings', 'error');
      return;
    }

    try {
      const payload = {
        name: settingsForm.name,
        email: settingsForm.email,
        phone_number: settingsForm.phone_number,
        language_preference: settingsForm.language_preference,
        address: settingsForm.address || '',
        city: settingsForm.city,
        state: settingsForm.state,
        pincode: settingsForm.pincode || '',
      };

      setLoading(true);

      await api.put('accounts/update-profile/', payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // reflect saved values in profile state and localStorage
      const updated = {
        ...profile,
        name: settingsForm.name || profile.name,
        email: settingsForm.email || profile.email,
        phone_number: settingsForm.phone_number || profile.phone_number,
        language_preference: settingsForm.language_preference || profile.language_preference,
        city: settingsForm.city || profile.city,
        state: settingsForm.state || profile.state,
      };

      setProfile(updated);
      if (updated.username) localStorage.setItem('user_name', updated.username);

      triggerToast('Settings saved successfully');
    } catch (err) {
      console.error('save settings error', err);
      triggerToast('Failed to save settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb]">
      <DashboardHeader
        name={profile?.name || fallbackName}
        username={profile?.username || fallbackName}
        initials={initials}
        subtitle={`Welcome back, ${(profile?.username || profile?.name || fallbackName).split('@')[0]} 👋`}
        onMenuClick={() => setSidebarOpen(true)}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        isNgo={false}
      />
      <DashboardSidebar
        navItems={navItems}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        onLogout={handleLogout}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      <main className="ml-0 md:ml-[260px] pt-24 px-4 sm:px-10 pb-8 min-h-screen bg-slate-100 transition-all duration-300">
        <div className="mx-auto max-w-7xl space-y-6">
          {activeSection === "dashboard" && (
            <div className="space-y-6 animate-fadeIn">
              {/* Top Hero Section */}
              <section className="rounded-3xl bg-gradient-to-br from-[#1b263b] via-[#2a3c58] to-[#4c6482] p-8 md:p-10 text-white shadow-xl relative overflow-hidden">
                <div className="absolute right-0 top-0 h-44 w-44 rounded-full bg-white/5 blur-2xl pointer-events-none" />
                <div className="relative z-10">
                  <h1 className="text-3xl md:text-4xl font-black text-white">Welcome back 👋</h1>
                  <p className="mt-2 text-sm text-slate-300 max-w-xl font-medium">
                    "Turn unused items into meaningful support."
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      onClick={() => setActiveSection("upload")}
                      className="rounded-2xl bg-[#e2b96f] hover:bg-[#d9aa53] text-[#1b263b] px-6 py-3.5 text-sm font-extrabold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition duration-200 cursor-pointer"
                    >
                      Upload Donation
                    </button>
                    <button
                      onClick={() => setActiveSection("ngos")}
                      className="rounded-2xl border border-white/30 hover:border-white hover:bg-white/10 text-white px-6 py-3.5 text-sm font-semibold transition cursor-pointer"
                    >
                      Find NGOs
                    </button>
                  </div>
                </div>
              </section>

              {/* Statistics Grid */}
              <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Total Donations" value={donorStats.totalDonations.toString()} icon={<Heart size={20} />} />
                <StatCard title="Available Qty" value={donorStats.availableItems.toString()} icon={<Package size={20} />} />
                <StatCard title="Matched Items" value={donorStats.matchedItems.toString()} icon={<Sparkles size={20} />} />
                <StatCard title="Completed" value={donorStats.completedDonations.toString()} icon={<CheckCircle2 size={20} />} />
              </section>
            </div>
          )}

          {activeSection === "profile" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-extrabold text-[#1b263b]">Profile details</h2>
                  <span className="rounded-full bg-[#eef1f7] px-3 py-1 text-xs font-bold text-[#1b263b]">
                    {userType.toUpperCase()}
                  </span>
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <ProfileCard label="Name" value={profile?.name || fallbackName} />
                  <ProfileCard label="Email" value={profile?.email || "N/A"} />
                  <ProfileCard label="Phone" value={profile?.phone_number || "N/A"} />
                  <ProfileCard label="Status" value={profile?.status || (userType === "ngo" ? "Pending approval" : "Active")} />
                  <ProfileCard label="City" value={profile?.city || "N/A"} />
                  <ProfileCard label="State" value={profile?.state || "N/A"} />
                  <ProfileCard label="Address" value={profile?.address || "N/A"} />
                  <ProfileCard label="Pincode" value={profile?.pincode || "N/A"} />
                </div>
              </section>

              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-extrabold text-[#1b263b]">Donation activity</h2>
                  <TrendingUp size={16} className="text-[#e2b96f]" />
                </div>
                <div className="mt-4 h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={TREND_DATA} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                      <defs>
                        <linearGradient id="fillGold" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#e2b96f" stopOpacity={0.45} />
                          <stop offset="100%" stopColor="#e2b96f" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} />
                      <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 12 }} cursor={{ stroke: "#e2b96f", strokeWidth: 1 }} />
                      <Area type="monotone" dataKey="value" stroke="#1b263b" strokeWidth={2.5} fill="url(#fillGold)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Metric label="Donations" value="41" />
                  <Metric label="NGOs" value="9" />
                  <Metric label="Matches" value="96%" />
                  <Metric label="Impact" value="₹18K" />
                </div>
              </section>
            </div>
          )}

          {activeSection === "upload" && (
            <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] animate-fadeIn">
              {/* LEFT: Upload Donation Image */}
              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5 border border-slate-100 flex flex-col justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-[#1b263b]">Upload Donation Image</h2>
                  <p className="mt-1 text-xs text-slate-500 font-medium">Supported formats: JPG, PNG, JPEG</p>

                  <label className="mt-6 flex min-h-[300px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-6 py-8 text-center transition-all duration-200 hover:border-[#e2b96f] hover:bg-[#e2b96f]/5">
                    {uploadPreview ? (
                      <div className="flex w-full flex-col items-center gap-4">
                        <img src={uploadPreview} alt="Uploaded preview" className="max-h-52 rounded-2xl object-cover shadow-md border border-slate-200" />
                        <div className="text-xs font-bold text-slate-700 truncate max-w-xs">{uploadFileName}</div>
                      </div>
                    ) : (
                      <>
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 border border-slate-200 shadow-xs mb-4">
                          <Camera size={22} />
                        </div>
                        <div className="text-sm font-black text-slate-800">Drag & drop your donation image here</div>
                        <p className="mt-1 text-xs text-slate-400 font-semibold">or</p>
                        <span className="mt-3 inline-block rounded-xl bg-[#1b263b] hover:bg-[#23304a] text-white px-5 py-2.5 text-xs font-bold transition">
                          Browse Image
                        </span>
                      </>
                    )}
                    <input type="file" accept="image/*" className="hidden" onChange={handleUploadFile} />
                  </label>
                </div>

                {/* AI Detection Status Indicator */}
                <div className="mt-6">
                  {uploadStatus === "Analyzing image..." ? (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-center gap-3 animate-pulse">
                      <span className="text-amber-500">⏳</span>
                      <div className="text-xs font-bold text-amber-800">Analyzing image & detecting donation items...</div>
                    </div>
                  ) : detectedItemsList.length > 0 ? (
                    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                      <span className="text-emerald-500 text-base">✓</span>
                      <div>
                        <div className="text-xs font-black text-emerald-800">AI detection completed</div>
                        <div className="text-[11px] text-emerald-600 font-bold mt-0.5">{detectedItemsList.length} donation items detected.</div>
                      </div>
                    </div>
                  ) : uploadStatus.includes("failed") || uploadStatus.includes("Unable") ? (
                    <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3">
                      <span className="text-rose-500">×</span>
                      <div className="text-xs font-bold text-rose-800">Unable to analyze image. Please try another image or add manually.</div>
                    </div>
                  ) : uploadStatus !== "No file uploaded yet" ? (
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex items-center gap-3">
                      <span className="text-slate-500">ℹ️</span>
                      <div className="text-xs font-bold text-slate-700">{uploadStatus}</div>
                    </div>
                  ) : null}
                </div>
              </section>

              {/* RIGHT: AI Detection Results */}
              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5 border border-slate-100">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#1b263b]">AI Detected Items</h2>
                    <p className="mt-1 text-xs text-slate-500 font-medium">Verify catalog item mapping, quantities, and correct details below.</p>
                  </div>
                  <WandSparkles size={18} className="text-[#e2b96f]" />
                </div>

                <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
                  {detectedItemsList.map((item, idx) => {
                    return (
                      <div key={item.id} className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-4 relative transition-all hover:shadow-xs">
                        {/* Upper row header */}
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex items-center gap-2">
                            <div>
                              <h4 className="text-sm font-black text-[#1b263b]">
                                {item.itemName || "Unnamed Item"}
                              </h4>
                              {item.confidence ? (
                                <div className="text-[10px] font-bold text-slate-400 mt-0.5">
                                  Confidence: <span className="text-emerald-600 font-extrabold">{Math.round(item.confidence * 100)}%</span>
                                </div>
                              ) : (
                                <div className="text-[10px] font-bold text-slate-400 mt-0.5">Manually Added</div>
                              )}
                            </div>
                          </div>
                          
                          <button
                            onClick={() => {
                              setDetectedItemsList(current => current.filter(x => x.id !== item.id));
                            }}
                            className="rounded-xl border border-rose-200 bg-white p-2 text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                            title="Remove this item"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>

                        {/* Fields row */}
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Map to Catalog Item *</span>
                            <select
                              value={item.itemId}
                              onChange={(e) => {
                                const selectedId = e.target.value;
                                const selectedItem = itemsList.find(i => String(i.id) === String(selectedId));
                                setDetectedItemsList(current => current.map(x => x.id === item.id ? {
                                  ...x,
                                  itemId: selectedId,
                                  itemName: selectedItem ? selectedItem.name : "",
                                  category: selectedItem ? selectedItem.category : ""
                                } : x));
                              }}
                              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#1b263b] outline-none focus:border-[#e2b96f] transition cursor-pointer"
                            >
                              <option value="">-- Choose Item --</option>
                              {itemsList.map(catItem => (
                                <option key={catItem.id} value={catItem.id}>{catItem.name} ({catItem.category})</option>
                              ))}
                            </select>
                          </label>

                          <label className="block">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Quantity</span>
                            <div className="mt-1 flex rounded-xl border border-slate-200 bg-white overflow-hidden focus-within:border-[#e2b96f] transition">
                              <input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  setDetectedItemsList(current => current.map(x => x.id === item.id ? { ...x, quantity: value } : x));
                                }}
                                placeholder="1"
                                className="flex-1 bg-transparent px-3 py-2 text-xs text-[#1b263b] outline-none"
                              />
                              <div className="flex items-center bg-slate-100 border-l border-slate-200 px-3 text-[10px] font-bold text-slate-500 select-none">
                                {(() => {
                                  const selectedItem = itemsList.find(i => String(i.id) === String(item.itemId));
                                  return selectedItem ? (UNIT_LABELS[selectedItem.default_unit] || selectedItem.default_unit) : "unit";
                                })()}
                              </div>
                            </div>
                          </label>
                        </div>
                      </div>
                    );
                  })}

                  {detectedItemsList.length === 0 && (
                    <div className="py-8 text-center text-xs text-slate-400 font-medium italic border border-dashed border-slate-200 rounded-2xl bg-slate-50">
                      No items uploaded yet. Click "+ Add Item Manually" or upload an image.
                    </div>
                  )}
                </div>

                {/* Bottom Options Row */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-4 items-center justify-between">
                  <button
                    onClick={handleAddManualItem}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#1b263b] hover:bg-slate-50 transition cursor-pointer"
                  >
                    + Add Item Manually
                  </button>

                  <label className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Mode:</span>
                    <select
                      value={matchingMode}
                      onChange={(e) => setMatchingMode(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#1b263b] outline-none focus:border-[#e2b96f] transition cursor-pointer"
                    >
                      <option value="donor">Donor Matching (Manual)</option>
                      <option value="auto">AI Matching (Automatic)</option>
                    </select>
                  </label>
                </div>

                {/* Submit Action */}
                <div className="mt-6 pt-5 border-t border-slate-100">
                  <button
                    onClick={handleSubmitDonation}
                    disabled={detectedItemsList.length === 0}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#1b263b] hover:bg-[#23304a] disabled:bg-slate-300 disabled:cursor-not-allowed text-white py-3.5 text-sm font-extrabold shadow-lg hover:shadow-xl hover:-translate-y-0.5 duration-200 transition cursor-pointer"
                  >
                    <Heart size={16} className="text-[#e2b96f]" />
                    Submit Donation
                  </button>
                </div>
              </section>
            </div>
          )}

          {activeSection === "cart" && (
            <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-[#1b263b]">Donation cart</h2>
                  <p className="mt-1 text-sm text-slate-500">Review uploaded items before final submission.</p>
                </div>
                <ShoppingCart size={18} className="text-[#e2b96f]" />
              </div>

              {cartItems.length === 0 ? (
                <EmptyState
                  title="Your cart is empty"
                  text="Upload an image, verify the details, and click Add to cart to save the item here."
                />
              ) : (
                <div className="mt-6 space-y-4">
                  {cartItems.map((item) => (
                    <div key={item.id} className="rounded-3xl border border-slate-100 bg-[#f8fafc] p-4">
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="flex gap-4">
                          <img
                            src={item.preview}
                            alt={item.itemName}
                            className="h-24 w-24 rounded-2xl object-cover shadow-md"
                          />
                          <div>
                            <div className="text-lg font-bold text-[#1b263b]">{item.itemName}</div>
                            <div className="mt-1 text-sm text-slate-500">{item.category} · Qty {item.quantity} · {item.condition}</div>
                            <div className="mt-2 text-xs text-slate-500">AI suggestion: {item.notes}</div>
                            <div className="mt-2 text-xs font-semibold text-[#93650f]">Suggested NGO: {item.suggestedNgo || "Auto matched"}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => removeCartItem(item.id)}
                            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                          >
                            <Trash2 size={15} />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeSection === "donations" && (
            <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-[#1b263b]">My donations</h2>
                  <p className="text-xs text-slate-500 mt-1">Check quantities, available balances, and statuses of your submissions.</p>
                </div>
                <span className="text-xs font-semibold text-slate-400">{myDonationsList.length} total</span>
              </div>

              {myDonationsList.length === 0 ? (
                <EmptyState
                  title="No donations recorded yet"
                  text="Go to the 'Upload Item' tab to make your first donation."
                />
              ) : (
                <div className="overflow-x-auto mt-4">
                  <table className="w-full border-collapse text-sm text-left">
                    <thead>
                      <tr className="text-slate-400 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200/85">
                        <th className="pb-3.5 pl-2">ITEM</th>
                        <th className="pb-3.5 text-center">ORIGINAL</th>
                        <th className="pb-3.5 text-center">MATCHED</th>
                        <th className="pb-3.5 text-center">AVAILABLE</th>
                        <th className="pb-3.5 text-center">UNIT</th>
                        <th className="pb-3.5">STATUS</th>
                        <th className="pb-3.5">DATE</th>
                        <th className="pb-3.5 pl-2">ACTION</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {myDonationsList.map((d) => {
                        const original = parseInt(d.quantity, 10) || 0;
                        const remaining = parseInt(d.quantity_remaining, 10) || 0;
                        const matched = original - remaining;
                        const status = remaining === 0 
                          ? "FULLY MATCHED" 
                          : remaining === original 
                            ? "AVAILABLE" 
                            : "PARTIALLY MATCHED";
                        const badgeStyle = status === "AVAILABLE"
                          ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                          : status === "PARTIALLY MATCHED"
                            ? "bg-amber-50 text-amber-600 border-amber-200"
                            : "bg-slate-100 text-slate-500 border-slate-200";

                        return (
                          <tr key={d.donation_id} className="hover:bg-slate-50/50 transition duration-150">
                            <td className="py-4 pl-2">
                              <span className="font-bold text-[#1b263b]">{d.item_name}</span>
                            </td>
                            <td className="py-4 font-bold text-slate-700 text-center">{original}</td>
                            <td className="py-4 font-bold text-slate-700 text-center">{matched}</td>
                            <td className="py-4 font-bold text-amber-600 text-center">{remaining}</td>
                            <td className="py-4 font-bold text-slate-600 text-center">{UNIT_LABELS[d.unit] || d.unit || "unit"}</td>
                            <td className="py-4">
                              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[9px] font-extrabold uppercase border ${badgeStyle}`}>
                                {status}
                              </span>
                            </td>
                            <td className="py-4 text-slate-500 text-xs font-semibold">
                              {new Date(d.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                            </td>
                            <td className="py-4 pl-2">
                              <div className="flex flex-wrap gap-2">
                                {remaining > 0 && (
                                  <>
                                    <button
                                      onClick={() => handleFindMatchesForDonation(d.donation_id)}
                                      className="rounded-xl bg-[#e2b96f] hover:bg-[#d9aa53] text-[#1b263b] px-3 py-1.5 text-xs font-black transition cursor-pointer"
                                    >
                                      Donate
                                    </button>
                                    <button
                                      onClick={() => handleEditDonation(d)}
                                      className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 text-xs font-bold transition cursor-pointer"
                                    >
                                      Edit
                                    </button>
                                  </>
                                )}
                                {remaining === original && (
                                  <button
                                    onClick={() => handleDeleteDonation(d.donation_id)}
                                    className="rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-rose-50 transition cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                )}
                                {remaining === 0 && (
                                  <button
                                    disabled
                                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-400 cursor-not-allowed"
                                    title="Matched donation cannot be deleted."
                                  >
                                    Matched
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {activeSection === "matches" && (
            <div className="space-y-6">
              {/* Potential Manual Matches (Mode 1 Select) */}
              {potentialMatches.length > 0 && (
                <section className="rounded-3xl bg-gradient-to-br from-[#1b263b] to-[#334862] p-6 text-white shadow-xl animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                    <div>
                      <h2 className="text-lg font-black text-[#e2b96f]">NGO Requests Matched (Donor Matching Mode)</h2>
                      <p className="text-xs text-white/70 mt-1">Select an NGO request from the list below to confirm your donation match.</p>
                    </div>
                    <Sparkles size={18} className="text-[#e2b96f]" />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-4">
                    {potentialMatches.map((req) => (
                      <div key={req.ngo_request_id} className="rounded-2xl bg-white/5 border border-white/10 p-5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-white">{req.ngo_name}</span>
                            <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-bold text-red-300 border border-red-500/30">
                              {req.urgency} Priority
                            </span>
                          </div>
                          <div className="mt-2 text-xs text-white/70 leading-relaxed font-medium">
                            Location: {req.location}
                          </div>
                          <div className="mt-2 text-xs text-[#e2b96f] font-bold">
                            Needed: {req.quantity_required} {UNIT_LABELS[req.unit] || req.unit || "unit"} · Remaining: {req.quantity_remaining} {UNIT_LABELS[req.unit] || req.unit || "unit"}
                          </div>
                        </div>

                        <button
                          onClick={() => handleConfirmManualMatch(req.ngo_request_id)}
                          className="mt-5 w-full rounded-xl bg-[#e2b96f] hover:bg-[#d9aa53] text-[#1b263b] py-2.5 text-xs font-bold transition hover:-translate-y-0.5 duration-200 cursor-pointer"
                        >
                          Confirm Match ({req.matchable_quantity} {UNIT_LABELS[req.unit] || req.unit || "unit"})
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Confirmed Matches List */}
              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#1b263b]">Confirmed Matches & Pickups</h2>
                    <p className="text-xs text-slate-500 mt-1">Track matched distributions and confirm pickup times.</p>
                  </div>
                  <CheckCircle2 size={18} className="text-emerald-500" />
                </div>

                {myMatchesList.length === 0 ? (
                  <EmptyState
                    title="No confirmed matches found"
                    text="Your confirmed matches and pickup details will appear here once matching operations complete."
                  />
                ) : (
                  <div className="space-y-4">
                    {myMatchesList.map((match) => (
                      <div key={match.id} className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-5">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-base font-extrabold text-[#1b263b]">{match.item_name}</span>
                              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                                {match.matched_quantity} {UNIT_LABELS[match.unit] || match.unit || "unit"}
                              </span>
                            </div>
                            <div className="mt-1 text-xs text-slate-500">
                              Matched with <span className="font-bold text-[#1b263b]">{match.ngo_name}</span> · {match.ngo_location}
                            </div>
                            <div className="mt-2 flex items-center gap-2">
                              {match.ngo_urgency === "High" && (
                                <span className="rounded-full bg-red-50 text-red-600 border border-red-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                                  [ HIGH PRIORITY ]
                                </span>
                              )}
                              {match.ngo_urgency === "Medium" && (
                                <span className="rounded-full bg-amber-50 text-[#93650f] border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                                  [ MEDIUM PRIORITY ]
                                </span>
                              )}
                              {match.ngo_urgency === "Low" && (
                                <span className="rounded-full bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                                  [ LOW PRIORITY ]
                                </span>
                              )}
                            </div>
                            <div className="mt-2 text-xs text-[#93650f] font-semibold">
                              Pickup Time: {match.pickup_time ? new Date(match.pickup_time).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "TBD"}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider border ${
                              match.status === 'Pickup Confirmed' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' :
                              match.status === 'Cancelled' ? 'bg-red-50 text-red-600 border-red-200' : 'bg-amber-50 text-[#93650f] border-amber-200'
                            }`}>
                              {match.status}
                            </span>

                            {!match.pickup_confirmed && match.status !== 'Cancelled' && (
                              <button
                                onClick={() => handleConfirmPickup(match.id)}
                                className="rounded-xl bg-[#1b263b] hover:bg-[#23304a] text-white px-4 py-2 text-xs font-bold shadow transition hover:-translate-y-0.5 duration-200 cursor-pointer"
                              >
                                Confirm Pickup Time
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeSection === "ngos" && (
            <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-[#1b263b]">Find NGOs</h2>
                  <p className="text-xs text-slate-500 mt-1">Discover verified NGOs and their current active requests.</p>
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  {approvedNgos.length} {approvedNgos.length === 1 ? 'NGO' : 'NGOs'} available
                </span>
              </div>

              {loadingNgos ? (
                <div className="py-12 text-center text-sm font-semibold text-slate-500">
                  Loading approved NGOs...
                </div>
              ) : ngoError ? (
                <div className="py-12 text-center text-sm font-bold text-red-500">
                  {ngoError}
                </div>
              ) : approvedNgos.length === 0 ? (
                <EmptyState
                  title="No approved NGOs are currently available."
                  text="Check back later for newly registered and approved organizations."
                />
              ) : (
                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                  {approvedNgos.map((ngo) => (
                    <div key={ngo.id} className="rounded-3xl border border-slate-100 bg-[#f8fafc] p-6 flex flex-col justify-between hover:shadow-md transition duration-200">
                      <div>
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="text-lg font-black text-[#1b263b]">{ngo.ngo_name}</div>
                            <div className="mt-1 text-xs text-slate-500 font-semibold">
                              {ngo.city ? `${ngo.city}, ${ngo.state || ""}` : "Bangalore, Karnataka"}
                            </div>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-600 border border-emerald-200 uppercase tracking-wide">
                            ✓ Approved NGO
                          </span>
                        </div>

                        {ngo.description && (
                          <p className="mt-3 text-sm text-slate-600 leading-relaxed line-clamp-3">
                            {ngo.description}
                          </p>
                        )}

                        <div className="mt-5 pt-4 border-t border-slate-200/60">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                            Current Needs
                          </h4>
                          {ngo.active_requests && ngo.active_requests.length > 0 ? (
                            <div className="space-y-3">
                              {ngo.active_requests.map((req) => (
                                <div key={req.id} className="rounded-2xl bg-white p-3 border border-slate-100 flex items-center justify-between">
                                  <div>
                                    <div className="text-sm font-bold text-[#1b263b]">
                                      {req.item_name}
                                    </div>
                                    <div className="text-[10px] font-bold text-slate-400 mt-0.5 uppercase tracking-wide">
                                      {req.category}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-xs font-black text-[#93650f]">
                                      Remaining: {req.quantity_remaining}
                                    </div>
                                    <span className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${
                                      req.urgency === "High" ? "bg-red-50 text-red-600 border border-red-200" :
                                      req.urgency === "Medium" ? "bg-amber-50 text-[#93650f] border border-amber-200" :
                                      "bg-slate-100 text-slate-600 border border-slate-200"
                                    }`}>
                                      {req.urgency}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-xs font-medium text-slate-400 italic py-2">
                              No active requirements listed.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeSection === "settings" && (
            <section className="max-w-2xl rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#1b263b]">Account settings</h2>
                <button
                  onClick={handleSaveSettings}
                  className="rounded-2xl bg-[#1b263b] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#23304a]"
                >
                  {loading ? 'Saving...' : 'Save changes'}
                </button>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <InputField label="Full name" value={settingsForm.name} onChange={(value) => setSettingsForm((current) => ({ ...current, name: value }))} placeholder="Name" />
                <InputField label="Email" value={settingsForm.email} onChange={(value) => setSettingsForm((current) => ({ ...current, email: value }))} placeholder="Email" />
                <InputField label="Phone" value={settingsForm.phone_number} onChange={(value) => setSettingsForm((current) => ({ ...current, phone_number: value }))} placeholder="Phone" />
                <InputField label="Language" value={settingsForm.language_preference} onChange={(value) => setSettingsForm((current) => ({ ...current, language_preference: value }))} placeholder="Language" />
                <InputField label="City" value={settingsForm.city} onChange={(value) => setSettingsForm((current) => ({ ...current, city: value }))} placeholder="City" />
                <InputField label="State" value={settingsForm.state} onChange={(value) => setSettingsForm((current) => ({ ...current, state: value }))} placeholder="State" />
                <InputField label="Address" value={settingsForm.address} onChange={(value) => setSettingsForm((current) => ({ ...current, address: value }))} placeholder="Address" />
                <InputField label="Pincode" value={settingsForm.pincode} onChange={(value) => setSettingsForm((current) => ({ ...current, pincode: value }))} placeholder="Pincode" />
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Professional Deletion Modal */}
      {deleteDonationId && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-100 shadow-2xl mx-4 animate-scaleUp">
            <h3 className="text-lg font-black text-slate-800">Confirm Deletion</h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Are you sure you want to delete this donation? This action is permanent and cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeleteDonationId(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#1b263b] hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const id = deleteDonationId;
                  setDeleteDonationId(null);
                  const token = localStorage.getItem("token");
                  try {
                    const response = await api.delete(`donations/${id}/delete/`, {
                      headers: { Authorization: `Bearer ${token}` }
                    });
                    triggerToast(response.data.message || "Donation deleted successfully.");
                    fetchMyDonations();
                  } catch (err) {
                    console.error("Failed to delete donation:", err);
                    triggerToast("Failed to delete donation: " + (err.response?.data?.message || err.message), "error");
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Professional Toast Popup */}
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
    </div>
  );
}

function mapDetectedClassToCategory(className) {
  if (!className) {
    return "General";
  }

  const normalized = className.toLowerCase();

  if (
    /(rice|food|meal|grain|pulse|groceries|vegetable|banana|apple|orange|sandwich|pizza)/
      .test(normalized)
  ) {
    return "Food";
  }

  if (
    /(shirt|cloth|dress|jacket|sweater|jeans|blanket|shoe|shoes|pants|saree|skirt|coat)/
      .test(normalized)
  ) {
    return "Clothing";
  }

  if (
    /(book|notebook|stationery|pen|pencil|school|laptop|cell phone|phone)/
      .test(normalized)
  ) {
    return "Education";
  }

  if (
    /(medicine|first aid|medical|health|kit|toothbrush|syringe|pill)/
      .test(normalized)
  ) {
    return "Healthcare";
  }

  if (
    /(toy|ball|doll|puzzle|game)/
      .test(normalized)
  ) {
    return "Toys";
  }

  return "General";
}

export default Dashboard;