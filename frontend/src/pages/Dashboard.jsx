import { useEffect, useMemo, useState } from "react";
import {
  Heart,
  Package,
  Users,
  Sparkles,
  MapPin,
  Settings,
  LogOut,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  TrendingUp,
  Upload,
  ShoppingCart,
  Trash2,
  Camera,
  WandSparkles,
  ScanSearch,
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from "recharts";
import api from "../services/api";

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

const NGO_LIST = [
  { name: "Asha Foundation", focus: "Clothing & shelter", city: "Bengaluru", verified: true, need: "Winter clothing" },
  { name: "Anna Seva Trust", focus: "Food security", city: "Bengaluru", verified: true, need: "Rice & pulses" },
  { name: "Deeksha Learning Circle", focus: "Education", city: "Mysuru", verified: true, need: "School stationery" },
  { name: "Sahaya Health Collective", focus: "Healthcare access", city: "Bengaluru", verified: false, need: "First-aid supplies" },
];

const STATUS_STYLES = {
  Delivered: "bg-[#e3efe6] text-[#1f7a45]",
  "In transit": "bg-[#fdf1dc] text-[#93650f]",
  Matched: "bg-[#eef1f7] text-[#1b263b]",
};

const DEFAULT_UPLOAD_FORM = {
  itemName: "",
  category: "",
  quantity: "1",
  condition: "Good",
  estimatedValue: "",
  notes: "",
  suggestedNgo: "",
};

function Dashboard() {
  const userType = localStorage.getItem("user_type") || "donor";
  const fallbackName = localStorage.getItem("user_name") || (userType === "ngo" ? "NGO Partner" : "Donor");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [cartItems, setCartItems] = useState([]);
  const [uploadPreview, setUploadPreview] = useState("");
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadForm, setUploadForm] = useState(DEFAULT_UPLOAD_FORM);
  const [uploadStatus, setUploadStatus] = useState("No file uploaded yet");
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

  const handleUploadFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (uploadPreview) {
      URL.revokeObjectURL(uploadPreview);
    }

    const nextPreview = URL.createObjectURL(file);
    setUploadPreview(nextPreview);
    setUploadFileName(file.name);

    const token = localStorage.getItem('token');

    const callBackendDetect = async () => {
      if (!token) return null;
      try {
        const form = new FormData();
        form.append('file', file);

        setUploadStatus('Detecting object (server)...');

        const resp = await api.post('donations/detect/', form, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
        });

        if (resp?.data?.primary) {
          const p = resp.data.primary;
          const detectedPayload = {
            itemName: p.name || 'Donation item',
            category: p.name && /food|rice|meal/.test(p.name.toLowerCase()) ? 'Food' : 'General',
            quantity: '1',
            condition: 'Good',
            estimatedValue: String(p.estimated_value || ''),
            suggestedNgo: '',
            notes: `Detected ${p.name} (${(p.confidence*100).toFixed(1)}% confidence)`,
          };

          setUploadStatus(`AI detected ${detectedPayload.itemName.toLowerCase()} from ${file.name}`);
          setUploadForm((current) => ({ ...current, ...detectedPayload }));
          return detectedPayload;
        }

        setUploadStatus('No confident detection from server.');
        return null;
      } catch (err) {
        console.error('detection error', err);
        setUploadStatus('Server detection failed, using local heuristic.');
        return null;
      }
    };

    // try server detection, fall back to local helper
    callBackendDetect().then((detected) => {
      if (!detected) {
        const localDetected = detectItemDetails(file.name);
        setUploadStatus(`AI detected ${localDetected.itemName.toLowerCase()} from ${file.name}`);
        setUploadForm((current) => ({ ...current, ...localDetected, notes: localDetected.notes }));
      }
    });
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
        username: settingsForm.name,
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
        username: settingsForm.name || profile.username,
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

  return (
<div className="min-h-screen bg-[#f4f7fb]">
    <header className="fixed top-0 left-[260px] right-0 h-20 bg-white border-b shadow-sm z-40">
  <div className="h-full flex items-center justify-between px-8">

    <div>
      <h1 className="text-2xl font-bold text-slate-800">
        AI Donation Management
      </h1>
      <p className="text-sm text-slate-500">
        Welcome back 👋
      </p>
    </div>

    <div className="flex items-center gap-4">

      <div className="text-right">
       
        
      </div>

      <div className="h-11 w-11 rounded-full bg-slate-700 flex items-center justify-center text-white font-bold">
        {initials}
      </div>

      <button
        onClick={()=>{
          localStorage.clear();
          window.location.href="/";
        }}
        className="bg-slate-500 hover:bg-grey-600 text-white px-4 py-2 rounded-xl"
      >
        Logout
      </button>

    </div>

  </div>
</header>

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8 lg:flex-row lg:px-10">
<aside className="fixed left-0 top-0 w-[260px] bg-[#324764] h-screen #334766 text-white flex flex-col">

<div className="px-6 py-7 border-b border-slate-700">

<h2 className="text-2xl font-bold">
🤝 DonateAI
</h2>

<p className="text-sm text-slate-400 mt-1">
Donation Dashboard
</p>

</div>


<div className="px-6 mt-8">

<div className="flex items-center gap-3">

<div className="w-14 h-14 rounded-full bg-black-600 flex items-center justify-center font-bold text-xl">

{initials}

</div>

<div>

<h3 className="font-semibold">

{profile?.username || profile?.name || fallbackName}

</h3>

<p className="text-xs text-slate-300">

{userType.toUpperCase()}

</p>

</div>

</div>

</div>


<nav className="flex-1 mt-10 px-4 space-y-2">

{navItems.map(({key,label,icon:Icon})=>(

<button

key={key}

onClick={()=>setActiveSection(key)}

className={`

w-full

flex

items-center

gap-3

px-4

py-4

rounded-xl

transition

${
activeSection===key

?

"bg-slate-600 text-white"

:

"text-slate-300 hover:bg-slate-700"

}

`}

>

<Icon size={18}/>

{label}

</button>

))}

</nav>


<div className="p-5">



</div>

</aside>

<main className="ml-[260px] pt-24 px-8 pb-8 bg-slate-100 min-h-screen">
          {activeSection === "dashboard" && (
            <section className="grid gap-6 lg:grid-cols-3">
              <StatCard title="Donations" value="41" icon={<Heart size={24} />} />
              <StatCard title="Cart Items" value={cartItems.length.toString()} icon={<ShoppingCart size={24} />} />
              <StatCard title="AI Matches" value="96%" icon={<Sparkles size={24} />} />
            </section>
          )}

          {activeSection === "profile" && (
<div className="grid grid-cols-2 gap-6">           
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
                  <InputField label="Item name" value={uploadForm.itemName} onChange={(value) => handleFormChange("itemName", value)} placeholder="e.g. Winter jacket" />
                  <InputField label="Category" value={uploadForm.category} onChange={(value) => handleFormChange("category", value)} placeholder="e.g. Clothing" />
                  <InputField label="Quantity" value={uploadForm.quantity} onChange={(value) => handleFormChange("quantity", value)} placeholder="1" />
                  <InputField label="Condition" value={uploadForm.condition} onChange={(value) => handleFormChange("condition", value)} placeholder="Good" />
                  <InputField label="Estimated value" value={uploadForm.estimatedValue} onChange={(value) => handleFormChange("estimatedValue", value)} placeholder="500" />
                  <InputField label="Suggested NGO" value={uploadForm.suggestedNgo} onChange={(value) => handleFormChange("suggestedNgo", value)} placeholder="Auto matched NGO" />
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
                    onClick={handleAddToCart}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#1b263b] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#1b263b]/20 transition hover:bg-[#23304a]"
                  >
                    <ShoppingCart size={16} />
                    Add to cart
                  </button>
                  <button
                    onClick={() => setActiveSection("cart")}
                    className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-[#1b263b] transition hover:bg-slate-50"
                  >
                    View cart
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
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#1b263b]">My donations</h2>
                <span className="text-xs font-semibold text-slate-400">{ALL_DONATIONS.length} total</span>
              </div>
              <DonationsTable rows={ALL_DONATIONS} />
            </section>
          )}

          {activeSection === "matches" && (
            <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#1b263b]">AI matches</h2>
                <Sparkles size={16} className="text-[#e2b96f]" />
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {AI_MATCHES.map((match) => (
                  <div key={match.name} className="rounded-2xl bg-[#f7f9fc] p-5">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-[#1b263b]">{match.name}</div>
                      <div className="text-xs font-bold text-[#e2b96f]">{match.score}% match</div>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{match.need} · {match.distance} away</div>
                    <button className="mt-4 w-full rounded-xl bg-[#1b263b] py-2 text-xs font-bold text-white transition hover:bg-[#23304a]">
                      Offer donation
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeSection === "ngos" && (
            <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#1b263b]">Find NGOs</h2>
                <span className="text-xs font-semibold text-slate-400">{NGO_LIST.length} nearby</span>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {NGO_LIST.map((ngo) => (
                  <div key={ngo.name} className="rounded-2xl bg-[#f7f9fc] p-5">
                    <div className="flex items-start justify-between">
                      <div className="text-sm font-bold text-[#1b263b]">{ngo.name}</div>
                      {ngo.verified && <CheckCircle2 size={15} className="text-[#1f7a45]" />}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{ngo.focus} · {ngo.city}</div>
                    <div className="mt-2 text-xs font-semibold text-[#93650f]">Currently needs: {ngo.need}</div>
                  </div>
                ))}
              </div>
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
        </main>
      </div>
    </div>
  );
}

function detectItemDetails(fileName) {
  const normalized = fileName.toLowerCase().replace(/[-_]+/g, " ");

  if (/(shirt|cloth|dress|jacket|sweater|jeans|blanket)/.test(normalized)) {
    return {
      itemName: "Clothing item",
      category: "Clothing",
      quantity: "1",
      condition: "Good",
      estimatedValue: "500",
      suggestedNgo: "Asha Foundation",
      notes: `AI detected clothing from ${fileName}. Please verify size and condition manually.`,
    };
  }

  if (/(rice|food|meal|grain|pulse|groceries|vegetable)/.test(normalized)) {
    return {
      itemName: "Food item",
      category: "Food",
      quantity: "1",
      condition: "Fresh",
      estimatedValue: "300",
      suggestedNgo: "Anna Seva Trust",
      notes: `AI detected food donation from ${fileName}. Please verify quantity and freshness.`,
    };
  }

  if (/(book|notebook|stationery|pen|pencil|school)/.test(normalized)) {
    return {
      itemName: "Education item",
      category: "Education",
      quantity: "1",
      condition: "Good",
      estimatedValue: "250",
      suggestedNgo: "Deeksha Learning Circle",
      notes: `AI detected learning material from ${fileName}. Please verify count and quality.`,
    };
  }

  if (/(medicine|first aid|medical|health|kit)/.test(normalized)) {
    return {
      itemName: "Medical supply",
      category: "Healthcare",
      quantity: "1",
      condition: "Sealed",
      estimatedValue: "750",
      suggestedNgo: "Sahaya Health Collective",
      notes: `AI detected a healthcare item from ${fileName}. Please verify expiry and packaging.`,
    };
  }

  return {
    itemName: "Donation item",
    category: "General",
    quantity: "1",
    condition: "Good",
    estimatedValue: "400",
    suggestedNgo: "Auto matched after save",
    notes: `AI could not confidently classify ${fileName}. Please correct the details manually.`,
  };
}

function LineItem({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-slate-500">{label}</span>
      <span className="max-w-44 text-right font-semibold text-[#1b263b]">{value}</span>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-2xl bg-white px-2 py-2">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className="truncate text-[11px] font-bold text-[#1b263b]">{value}</div>
    </div>
  );
}

function DonationsTable({ rows }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-slate-400">
            <th className="pb-3">ID</th>
            <th className="pb-3">Item</th>
            <th className="pb-3">NGO</th>
            <th className="pb-3">Date</th>
            <th className="pb-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((donation) => (
            <tr key={donation.id} className="border-t border-slate-100">
              <td className="py-3 font-mono text-xs text-slate-400">{donation.id}</td>
              <td className="py-3 font-medium text-[#1b263b]">{donation.item}</td>
              <td className="py-3 text-[#1b263b]">{donation.ngo}</td>
              <td className="py-3 text-slate-500">{donation.date}</td>
              <td className="py-3">
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_STYLES[donation.status]}`}>
                  {donation.status === "Delivered" ? <CheckCircle2 size={12} /> : <Clock3 size={12} />}
                  {donation.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProfileCard({ label, value }) {
  return (
    <div className="rounded-2xl bg-[#f7f9fc] p-4">
      <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 text-sm font-semibold text-[#1b263b]">{value}</div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-2xl bg-[#f7f9fc] p-4 text-center">
      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 text-xl font-black text-[#1b263b]">{value}</div>
    </div>
  );
}

function StatCard({ title, value, icon }) {
  return (
    <div className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">{title}</p>
          <h3 className="mt-3 text-3xl font-black text-[#1b263b]">{value}</h3>
        </div>
        <div className="rounded-2xl bg-[#e2b96f]/15 p-3 text-[#1b263b]">{icon}</div>
      </div>
    </div>
  );
}

function InputField({ label, value, onChange, placeholder }) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-slate-500">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30"
      />
    </label>
  );
}

function EmptyState({ title, text }) {
  return (
    <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-[#f8fafc] p-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#1b263b] shadow-lg shadow-black/5">
        <ShoppingCart size={22} />
      </div>
      <h3 className="mt-4 text-lg font-bold text-[#1b263b]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{text}</p>
    </div>
  );
}

export default Dashboard;