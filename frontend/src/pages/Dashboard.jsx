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
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from "recharts";
import api from "../services/api";
import DashboardHeader from "../components/DashboardHeader";
import DashboardSidebar from "../components/DashboardSidebar";
import { DonationsTable, ProfileCard, Metric, StatCard, InputField, EmptyState } from "../components/DashboardWidgets";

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
      alert("Please log in first.");
      return;
    }
    
    if (!uploadForm.itemId) {
      alert("Please select a catalog item.");
      return;
    }
    
    try {
      const payload = {
        donation_id: activeDonationId,
        item: parseInt(uploadForm.itemId, 10),
        quantity: parseInt(uploadForm.quantity, 10) || 1,
        mode: matchingMode,
      };
      
      const response = await api.post("donations/create/", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        const submittedId = response.data.donation_id;
        alert(response.data.message);
        
        fetchMyDonations();
        
        if (matchingMode === "auto") {
          fetchMyMatches();
          setActiveSection("matches");
        } else {
          // Manual matching: fetch potential NGO requests for this item
          const matchRes = await api.post("matching/find-matches/", {
            donation_id: submittedId
          }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          
          setPotentialMatches(matchRes.data);
          setActiveDonationId(submittedId);
          setActiveSection("matches");
        }
        
        // Reset form
        setUploadPreview("");
        setUploadFileName("");
        setUploadForm(DEFAULT_UPLOAD_FORM);
        setUploadStatus("No file uploaded yet");
        setDetectedItems([]);
        setDetectionSummary("");
      }
    } catch (error) {
      console.error("Failed to submit donation:", error);
      alert("Submission failed: " + (error.response?.data?.message || error.message));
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
        alert(response.data.message);
        setPotentialMatches([]);
        setActiveDonationId(null);
        fetchMyMatches();
        fetchMyDonations();
      }
    } catch (err) {
      console.error("Match confirmation error:", err);
      alert("Failed to confirm match: " + (err.response?.data?.message || err.message));
    }
  };

  const handleConfirmPickup = async (matchId) => {
    const token = localStorage.getItem("token");
    try {
      const response = await api.post(`matching/matches/${matchId}/confirm-pickup/`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        alert("Pickup confirmed successfully!");
        fetchMyMatches();
      }
    } catch (err) {
      console.error("Pickup confirmation error:", err);
      alert("Failed to confirm pickup: " + (err.response?.data?.message || err.message));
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
    { key: "profile", label: "Profile", icon: Users },
    { key: "upload", label: "Upload Item", icon: Upload },
    { key: "cart", label: `Cart (${cartItems.length})`, icon: ShoppingCart },
    { key: "donations", label: "My Donations", icon: Package },
    { key: "matches", label: "AI Matches", icon: Sparkles },
    { key: "ngos", label: "Find NGOs", icon: MapPin },
    { key: "settings", label: "Settings", icon: Settings },
  ];

const handleUploadFile = async (event) => {
  const file = event.target.files?.[0];

  if (!file) return;

  // Remove previous preview
  if (uploadPreview) {
    URL.revokeObjectURL(uploadPreview);
  }

  const nextPreview = URL.createObjectURL(file);

  setUploadPreview(nextPreview);
  setUploadFileName(file.name);

  setUploadStatus("Analyzing image...");
  setDetectedItems([]);
  setDetectionSummary("");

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
    const modelUsed = data?.model_used || "Unknown";

    if (data?.success && objects.length > 0) {

      // Store all detected objects
      setDetectedItems(
        objects.map((item) => ({
          name: item.item_name || item.object_name,
          count: item.quantity || 1,
          confidence: item.confidence || 0,
        }))
      );

      // Summary
      const summary = objects
        .map(
          (item) =>
            `${item.quantity || 1}× ${item.item_name || item.object_name}`
        )
        .join(", ");

      setDetectionSummary(summary);

      // Primary object
      const primaryItem = objects[0];

      const itemName = primaryItem.item_name || primaryItem.object_name;
      const itemId = String(primaryItem.item_id || "");
      const quantity = String(primaryItem.quantity || 1);
      const category = primaryItem.category || mapDetectedClassToCategory(primaryItem.object_name);

      setActiveDonationId(data.donation_id);

      // Update form using REAL AI result
      setUploadForm((current) => ({
        ...current,
        itemId: itemId,
        itemName: itemName,
        category: category,
        quantity: quantity,
        condition: current.condition || "Good",
        suggestedNgo: "",
        notes: `Detected ${summary} using ${modelUsed}.`,
      }));

      // Model status
      if (modelUsed === "RT-DETR") {
        setUploadStatus("Detected using RT-DETR");
      } else if (modelUsed === "YOLO") {
        setUploadStatus(
          "RT-DETR failed. Detected using YOLO."
        );
      } else if (modelUsed === "GenAI") {
        setUploadStatus(
          "RT-DETR and YOLO failed. Detected using GenAI."
        );
      } else {
        setUploadStatus(`Detected using ${modelUsed}`);
      }

    } else {

      // No detection
      setDetectedItems([]);
      setDetectionSummary("");

      setUploadStatus(
        "Unable to confidently identify the item. Please enter the details manually."
      );

      setUploadForm((current) => ({
        ...current,
        itemName: "",
        category: "",
        quantity: "1",
        suggestedNgo: "",
        notes:
          "AI could not confidently identify this item. Please enter the details manually.",
      }));
    }

  } catch (error) {

    console.error("Detection API error:", error);

    console.error(
      "Backend response:",
      error?.response?.data
    );

    setDetectedItems([]);
    setDetectionSummary("");

    setUploadStatus(
      "AI detection failed. Please enter the item details manually."
    );

    setUploadForm((current) => ({
      ...current,
      itemName: "",
      category: "",
      quantity: "1",
      suggestedNgo: "",
      notes:
        "AI detection could not be completed. Please enter the item details manually.",
    }));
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
      alert('You must be logged in to save settings');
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

      alert('Settings saved successfully');
    } catch (err) {
      console.error('save settings error', err);
      alert('Failed to save settings');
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
      <DashboardHeader initials={initials} onLogout={handleLogout} />
      <DashboardSidebar
        profile={profile}
        userType={userType}
        navItems={navItems}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        initials={initials}
      />

      <main className="ml-65 pt-24 px-10 pb-8 min-h-screen bg-slate-100">
        <div className="mx-auto max-w-7xl space-y-6">
          {activeSection === "dashboard" && (
            <section className="grid gap-6 lg:grid-cols-3">
              <StatCard title="Donations" value="41" icon={<Heart size={24} />} />
              <StatCard title="Cart Items" value={cartItems.length.toString()} icon={<ShoppingCart size={24} />} />
              <StatCard title="AI Matches" value="96%" icon={<Sparkles size={24} />} />
            </section>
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
            <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#1b263b]">Upload donation image</h2>
                    <p className="mt-1 text-sm text-slate-500">File upload first, camera later. You can verify every field manually.</p>
                  </div>
                  <Upload size={18} className="text-[#e2b96f]" />
                </div>

                <label className="mt-6 flex min-h-70 cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#d7dde6] bg-[#f8fafc] px-6 text-center transition hover:border-[#e2b96f] hover:bg-[#fffaf0]">
                  {uploadPreview ? (
                    <div className="flex w-full flex-col items-center gap-4">
                      <img src={uploadPreview} alt="Uploaded preview" className="max-h-44 rounded-2xl object-cover shadow-lg" />
                      <div className="text-sm font-semibold text-[#1b263b]">{uploadFileName}</div>
                    </div>
                  ) : (
                    <>
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1b263b] text-white shadow-lg shadow-[#1b263b]/20">
                        <Camera size={24} />
                      </div>
                      <div className="mt-4 text-lg font-bold text-[#1b263b]">Drop or choose an image</div>
                      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                        Upload a photo of the donation item. The system will suggest details, then you can correct them before adding to the cart.
                      </p>
                    </>
                  )}
                  <input type="file" accept="image/*" className="hidden" onChange={handleUploadFile} />
                </label>

                <div className="mt-4 rounded-2xl bg-[#f7f9fc] p-4 text-sm text-slate-600">
                  <div className="flex items-center gap-2 font-semibold text-[#1b263b]">
                    <ScanSearch size={15} className="text-[#e2b96f]" />
                    AI detection status
                  </div>
                  <p className="mt-2">{uploadStatus}</p>
                  {detectionSummary && (
                    <p className="mt-2 text-sm text-slate-700">Summary: {detectionSummary}</p>
                  )}
                  {detectedItems.length > 0 && (
                    <div className="mt-3 space-y-2 rounded-2xl bg-white p-3 text-xs text-slate-600">
                      <div className="font-semibold text-slate-800">Detected items</div>
                      {detectedItems.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-3">
                          <span>{item.count}× {item.name}</span>
                          <span className="text-slate-500">{Math.round((item.confidence || 0) * 100)}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="mt-2 text-xs text-slate-500">AI can be wrong sometimes, so review the details below before adding to cart.</p>
                </div>
              </section>

              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#1b263b]">Verify item details</h2>
                    <p className="mt-1 text-sm text-slate-500">Edit the AI prediction manually before saving.</p>
                  </div>
                  <WandSparkles size={18} className="text-[#e2b96f]" />
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Item Name *</span>
                    <select
                      value={uploadForm.itemId}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        const selectedItem = itemsList.find(i => String(i.id) === String(selectedId));
                        setUploadForm(current => ({
                          ...current,
                          itemId: selectedId,
                          itemName: selectedItem ? selectedItem.name : "",
                          category: selectedItem ? selectedItem.category : ""
                        }));
                      }}
                      className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition cursor-pointer"
                    >
                      <option value="">-- Select Item --</option>
                      {itemsList.map(item => (
                        <option key={item.id} value={item.id}>{item.name} ({item.category})</option>
                      ))}
                    </select>
                  </label>

                  <InputField label="Category" value={uploadForm.category} disabled placeholder="Category (auto-populated)" />
                  <InputField label="Quantity" value={uploadForm.quantity} onChange={(value) => handleFormChange("quantity", value)} placeholder="1" />
                  <InputField label="Condition" value={uploadForm.condition} onChange={(value) => handleFormChange("condition", value)} placeholder="Good" />

                  {/* Matching Mode Selector */}
                  <label className="block col-span-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Matching Mode</span>
                    <select
                      value={matchingMode}
                      onChange={(e) => setMatchingMode(e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30 transition cursor-pointer"
                    >
                      <option value="donor">Donor Matching (Accept proposed NGO matches manually)</option>
                      <option value="auto">AI Matching (Automatic optimization and pickup scheduling)</option>
                    </select>
                  </label>
                </div>

                <div className="mt-4">
                  <label className="text-xs font-bold uppercase tracking-wide text-slate-500">Notes</label>
                  <textarea
                    value={uploadForm.notes}
                    onChange={(event) => handleFormChange("notes", event.target.value)}
                    rows="4"
                    className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30"
                    placeholder="Add manual notes before carting the item"
                  />
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    onClick={handleSubmitDonation}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#1b263b] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#1b263b]/20 transition hover:bg-[#23304a] cursor-pointer hover:-translate-y-0.5 duration-200"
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
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm text-left">
                    <thead>
                      <tr className="text-slate-400 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200/80">
                        <th className="pb-3.5 pl-2">Item Name</th>
                        <th className="pb-3.5">Category</th>
                        <th className="pb-3.5 text-center">Original Qty</th>
                        <th className="pb-3.5 text-center">Available Qty</th>
                        <th className="pb-3.5">Image</th>
                        <th className="pb-3.5">Date Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {myDonationsList.map((d) => (
                        <tr key={d.donation_id} className="hover:bg-slate-50/50 transition duration-150">
                          <td className="py-4 pl-2 font-bold text-[#1b263b]">{d.item_name}</td>
                          <td className="py-4 text-slate-600">{d.category}</td>
                          <td className="py-4 font-bold text-slate-700 text-center">{d.quantity}</td>
                          <td className="py-4 font-bold text-[#93650f] text-center">{d.quantity_remaining}</td>
                          <td className="py-4">
                            {d.image ? (
                              <img src={d.image} alt={d.item_name} className="h-10 w-10 rounded-lg object-cover shadow-sm" />
                            ) : (
                              "No Image"
                            )}
                          </td>
                          <td className="py-4 text-slate-500 text-xs">
                            {new Date(d.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </td>
                        </tr>
                      ))}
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
                            Needed: {req.quantity_required} · Remaining: {req.quantity_remaining}
                          </div>
                        </div>

                        <button
                          onClick={() => handleConfirmManualMatch(req.ngo_request_id)}
                          className="mt-5 w-full rounded-xl bg-[#e2b96f] hover:bg-[#d9aa53] text-[#1b263b] py-2.5 text-xs font-bold transition hover:-translate-y-0.5 duration-200 cursor-pointer"
                        >
                          Confirm Match ({req.matchable_quantity} units)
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
                                {match.matched_quantity} units
                              </span>
                            </div>
                            <div className="mt-1 text-xs text-slate-500">
                              Matched with <span className="font-bold text-[#1b263b]">{match.ngo_name}</span> · {match.ngo_location}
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