import { useEffect, useMemo, useRef, useState } from "react";

/* ── Animated counter hook ── */
function useCountUp(target, duration = 1200) {
  const [val, setVal] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const from = prev.current;
    const diff = target - from;
    if (diff === 0) return;
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(from + diff * eased));
      if (p < 1) requestAnimationFrame(step);
      else prev.current = target;
    };
    requestAnimationFrame(step);
  }, [target, duration]);
  return val;
}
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
  Calendar,
  Truck,
  Building2,
  X,
  ArrowRight,
  Clock,
  Activity,
  Zap,
  Trophy,
  Award,
  Flame,
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from "recharts";
import api from "../services/api";
import DashboardHeader from "../components/DashboardHeader";
import DashboardSidebar from "../components/DashboardSidebar";
import { DonationsTable, ProfileCard, Metric, StatCard, InputField, EmptyState } from "../components/DashboardWidgets";
import GivingHighlightsTicker from "../components/GivingHighlightsTicker";
import DonorRewardsSection from "../components/DonorRewardsSection";
import TopDonorsLeaderboard from "../components/TopDonorsLeaderboard";
import RankUpCelebrationModal from "../components/RankUpCelebrationModal";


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

const SMART_MATCHES = [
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

/* ── Animated Stat Card ── */
function AnimatedStatCard({ title, value, icon, color }) {
  const count = useCountUp(value);
  return (
    <div className="group rounded-3xl bg-white border border-slate-100 p-6 shadow-xl shadow-black/5 hover:shadow-2xl hover:-translate-y-0.5 transition-all duration-300">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{title}</span>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 ${color}`}>{icon}</div>
      </div>
      <div className={`text-4xl font-black tabular-nums ${color}`}>{count}</div>
      <div className="mt-2 h-1 w-full rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full bg-current transition-all duration-1000 ${color}`}
          style={{ width: `${Math.min(100, (count / Math.max(value, 1)) * 100)}%`, opacity: 0.25 }} />
      </div>
    </div>
  );
}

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
  const [targetNgoNeed, setTargetNgoNeed] = useState(null);

  // Professional UX states
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const [deleteDonationId, setDeleteDonationId] = useState(null);
  const [schedulingMatchId, setSchedulingMatchId] = useState(null);
  const [schedPickupTime, setSchedPickupTime] = useState("");
  const [schedPickupLocation, setSchedPickupLocation] = useState("");
  const [trackingMatch, setTrackingMatch] = useState(null);
  const [donationSearch, setDonationSearch] = useState("");
  const [donationFilter, setDonationFilter] = useState("All");
  const [unlockedTier, setUnlockedTier] = useState(null);

  useEffect(() => {
    const checkRankStatus = async () => {
      try {
        const res = await api.get("rewards/my-status/");
        if (res.data?.new_tier_unlocked) {
          setUnlockedTier(res.data.new_tier_unlocked);
        }
      } catch (e) {}
    };
    checkRankStatus();
  }, []);

  const triggerToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const [isListening, setIsListening] = useState(false);

  const handleStartVoiceRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      triggerToast("Web Speech API is not supported in this browser. Please try Google Chrome or Microsoft Edge.", "error");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    // Auto-detect Indian English / user locale with fallback
    recognition.lang = navigator.language || 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      setIsListening(true);
      triggerToast("🎙️ Listening... Speak naturally (e.g. 'I want to donate 5 shirts and 2 shoes' or '10 notebooks')");
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      console.log("Voice Transcript:", transcript);

      const NUMBER_WORDS = {
        "zero": 0, "a": 1, "an": 1, "one": 1, "single": 1,
        "two": 2, "pair": 2, "couple": 2, "three": 3,
        "four": 4, "five": 5, "six": 6, "seven": 7,
        "eight": 8, "nine": 9, "ten": 10, "eleven": 11,
        "twelve": 12, "dozen": 12, "thirteen": 13, "fourteen": 14,
        "fifteen": 15, "sixteen": 16, "seventeen": 17, "eighteen": 18,
        "nineteen": 19, "twenty": 20, "thirty": 30, "forty": 40,
        "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80,
        "ninety": 90, "hundred": 100
      };

      const SYNONYM_MAP = {
        "tshirt": "T-Shirt", "t-shirt": "T-Shirt", "tshirts": "T-Shirt", "tee": "T-Shirt", "tees": "T-Shirt",
        "shirt": "Shirt", "shirts": "Shirt", "formal shirt": "Shirt",
        "pant": "Pants", "pants": "Pants", "jean": "Jeans", "jeans": "Jeans", "trouser": "Trousers", "trousers": "Trousers",
        "dress": "Dress", "dresses": "Dress", "frock": "Dress", "saree": "Saree", "sari": "Saree", "sarees": "Saree",
        "jacket": "Jacket", "jackets": "Jacket", "sweater": "Sweater", "sweaters": "Sweater", "hoodie": "Sweater", "coat": "Coat", "coats": "Coat",
        "blanket": "Blanket", "blankets": "Blanket", "bedsheet": "Blanket", "bedsheets": "Blanket", "quilt": "Blanket", "quilts": "Blanket", "pillow": "Blanket",
        "book": "Book", "books": "Book", "novel": "Book", "novels": "Book",
        "notebook": "Notebook", "notebooks": "Notebook", "notes": "Notebook", "copy": "Notebook", "copies": "Notebook",
        "textbook": "Textbook", "textbooks": "Textbook", "text book": "Textbook", "text books": "Textbook",
        "pen": "Pen", "pens": "Pen", "pencil": "Pencil", "pencils": "Pencil",
        "bag": "School Bag", "bags": "School Bag", "schoolbag": "School Bag", "school bag": "School Bag", "school bags": "School Bag", "backpack": "Backpack", "backpacks": "Backpack",
        "handbag": "Handbag", "handbags": "Handbag", "purse": "Handbag", "wallet": "Wallet", "wallets": "Wallet",
        "stationery": "School Stationery", "stationeries": "School Stationery",
        "shoe": "Shoes", "shoes": "Shoes", "sneaker": "Shoes", "sneakers": "Shoes", "boot": "Shoes", "boots": "Shoes", "footwear": "Shoes",
        "slipper": "Slippers", "slippers": "Slippers", "chappal": "Slippers", "chappals": "Slippers", "flipflop": "Slippers", "flipflops": "Slippers",
        "sandal": "Sandals", "sandals": "Sandals",
        "rice": "Rice", "chawal": "Rice", "wheat": "Wheat", "gehu": "Wheat", "flour": "Flour", "atta": "Flour",
        "dal": "Dal / Pulses", "dhal": "Dal / Pulses", "pulse": "Dal / Pulses", "pulses": "Pulses", "lentils": "Dal / Pulses",
        "oil": "Cooking Oil", "cooking oil": "Cooking Oil", "mustard oil": "Cooking Oil", "sunflower oil": "Cooking Oil",
        "sugar": "Sugar", "grocery": "Groceries", "groceries": "Groceries",
        "milk": "Milk", "biscuit": "Biscuits", "biscuits": "Biscuits", "cookies": "Biscuits",
        "medicine": "Medicine", "medicines": "Medicine", "pills": "Medicine", "medical tablet": "Medicine", "syrup": "Medicine",
        "first aid": "First Aid Kit", "first aid kit": "First Aid Kit", "firstaid": "First Aid Kit", "bandage": "First Aid Kit", "bandages": "First Aid Kit",
        "toothbrush": "Toothbrush", "toothbrushes": "Toothbrush", "paste": "Toothbrush", "sanitary pad": "Sanitary Pads", "sanitary pads": "Sanitary Pads", "pads": "Sanitary Pads",
        "laptop": "Laptop", "laptops": "Laptop", "computer": "Desktop Computer", "desktop": "Desktop Computer", "pc": "Desktop Computer",
        "mobile": "Mobile Phone", "phone": "Mobile Phone", "smartphone": "Mobile Phone", "tablet": "Tablet", "ipad": "Tablet",
        "utensil": "Utensils", "utensils": "Utensils", "plate": "Utensils", "plates": "Utensils", "bottle": "Water Bottle", "water bottle": "Water Bottle", "bottles": "Water Bottle",
        "furniture": "Furniture", "chair": "Furniture", "table": "Furniture"
      };

      let clean = transcript.toLowerCase()
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      // Split into separate item clauses by connectors: " and ", " plus ", " also ", " with ", " as well as "
      const clauses = clean.split(/\s+(?:and|plus|also|with|as well as)\s+/);
      const parsedItems = [];

      for (const rawClause of clauses) {
        let clause = rawClause
          .replace(/\b(?:i want to|i would like to|i have got|i have|i want|want to|can i|please|donate|donating|give|giving|share|sharing|offering|offer|some|any|items|units|pack|packets|packet|boxes|box|pieces|piece|pairs|pair|kg|kilos|litres|litre)\b/g, " ")
          .replace(/\s+/g, " ")
          .trim();

        if (!clause) continue;

        // Extract quantity (digit or number word)
        let qty = 1;
        const tokens = clause.split(" ");
        const remainingTokens = [];

        for (let i = 0; i < tokens.length; i++) {
          const t = tokens[i];
          if (/^\d+$/.test(t)) {
            qty = parseInt(t, 10);
          } else if (NUMBER_WORDS[t] !== undefined) {
            qty = NUMBER_WORDS[t];
          } else {
            remainingTokens.push(t);
          }
        }

        const itemPhrase = remainingTokens.join(" ").trim();
        if (!itemPhrase) continue;

        // Try finding match in synonym map
        let matchedItemName = SYNONYM_MAP[itemPhrase] || null;

        if (!matchedItemName) {
          for (const [syn, target] of Object.entries(SYNONYM_MAP)) {
            if (itemPhrase === syn || itemPhrase.includes(syn) || syn.includes(itemPhrase)) {
              matchedItemName = target;
              break;
            }
          }
        }

        let catalogItem = null;
        if (itemsList && itemsList.length > 0) {
          if (matchedItemName) {
            catalogItem = itemsList.find(i => i.name.toLowerCase() === matchedItemName.toLowerCase());
          }
          if (!catalogItem) {
            catalogItem = itemsList.find(i => 
              i.name.toLowerCase() === itemPhrase ||
              i.name.toLowerCase().includes(itemPhrase) || 
              itemPhrase.includes(i.name.toLowerCase())
            );
          }
        }

        const finalName = catalogItem ? catalogItem.name : (matchedItemName || (itemPhrase.charAt(0).toUpperCase() + itemPhrase.slice(1)));
        const finalCategory = catalogItem ? catalogItem.category : "General";

        parsedItems.push({
          id: `voice-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          itemId: catalogItem ? String(catalogItem.id) : "",
          itemName: finalName,
          category: finalCategory,
          quantity: String(qty > 0 ? qty : 1),
          confidence: 0.98,
          notes: `Added via Voice: "${rawClause.trim()}"`
        });
      }

      if (parsedItems.length > 0) {
        setDetectedItemsList(current => [...current, ...parsedItems]);
        const summary = parsedItems.map(p => `${p.quantity}x ${p.itemName}`).join(", ");
        triggerToast(`✨ Voice Detected: ${summary}!`);
      } else {
        triggerToast(`Heard: "${transcript}". Please try specifying an item name.`, "error");
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech Recognition Error:", event.error);
      if (event.error === "not-allowed") {
        triggerToast("Microphone access blocked. Please allow microphone permission in browser settings.", "error");
      } else if (event.error === "no-speech") {
        triggerToast("No speech detected. Please speak closer to your microphone.", "error");
      } else {
        triggerToast(`Voice detection error: ${event.error}`, "error");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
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
    
    if (targetNgoNeed) {
      const nonMatchingItem = detectedItemsList.find(x => String(x.itemId) !== String(targetNgoNeed.itemId));
      if (nonMatchingItem) {
        triggerToast(`This item is not required by the NGO. (${targetNgoNeed.ngoName} requested ${targetNgoNeed.itemName})`, "error");
        return;
      }
    }
    
    try {
      const payload = {
        items: detectedItemsList.map((item) => ({
          item: parseInt(item.itemId, 10),
          quantity: parseInt(item.quantity, 10) || 1
        })),
        mode: matchingMode,
        donation_id: activeDonationId,
        ...(targetNgoNeed ? { target_ngo_request_id: parseInt(targetNgoNeed.ngoRequestId, 10) } : {})
      };
      
      const response = await api.post("donations/create/", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        triggerToast(response.data.message || "Donations submitted successfully!");
        fetchMyDonations();
        
        if (matchingMode === "auto" || targetNgoNeed) {
          fetchMyMatches();
          if (response.data.matched || targetNgoNeed) {
            triggerToast("Donation submitted and matched directly to NGO!");
            setActiveSection("pickup_schedule");
          } else {
            triggerToast("Donation submitted. No immediate matching requests found.");
            setActiveSection("donations");
          }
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
        setTargetNgoNeed(null);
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
        setActiveSection("pickup_schedule");
      }
    } catch (err) {
      console.error("Match confirmation error:", err);
      triggerToast("Failed to confirm match: " + (err.response?.data?.message || err.message), "error");
    }
  };

  const handleConfirmPickup = async (matchId) => {
    const token = localStorage.getItem("token");
    if (!schedPickupTime) {
      triggerToast("Please select a date and time.", "error");
      return;
    }
    if (!schedPickupLocation.trim()) {
      triggerToast("Please enter a pickup location.", "error");
      return;
    }
    try {
      const response = await api.post(`matching/matches/${matchId}/confirm-pickup/`, {
        pickup_time: new Date(schedPickupTime).toISOString(),
        pickup_location: schedPickupLocation
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        triggerToast("Pickup scheduled successfully!");
        setSchedulingMatchId(null);
        setSchedPickupTime("");
        setSchedPickupLocation("");
        fetchMyMatches();
      }
    } catch (err) {
      console.error("Pickup confirmation error:", err);
      triggerToast("Failed to confirm pickup: " + (err.response?.data?.message || err.message), "error");
    }
  };

  const handleDeleteMatch = async (matchId) => {
    const token = localStorage.getItem("token");
    if (!token) return;
    
    if (!window.confirm("Are you sure you want to cancel and delete this match? This will restore the available item quantity.")) {
      return;
    }

    try {
      const response = await api.delete(`matching/matches/${matchId}/delete/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        triggerToast("Match cancelled successfully!");
        fetchMyMatches();
        fetchMyDonations();
      }
    } catch (err) {
      console.error("Match deletion error:", err);
      triggerToast("Failed to delete match: " + (err.response?.data?.message || err.message), "error");
    }
  };

  const handleCompleteMatch = async (matchId) => {
    const token = localStorage.getItem("token");
    try {
      const response = await api.post(`matching/matches/${matchId}/complete/`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        triggerToast("Match marked as completed successfully!");
        fetchMyMatches();
        fetchMyDonations();
        setTrackingMatch(prev => prev && prev.id === matchId ? { ...prev, status: "Completed" } : prev);
      }
    } catch (err) {
      console.error("Match completion error:", err);
      triggerToast("Failed to complete match: " + (err.response?.data?.message || err.message), "error");
    }
  };

  const handleRunAiMatch = async (donationId) => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const response = await api.post("matching/run-ai-match/", {
        donation_id: donationId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        triggerToast(response.data.message || "Matching succeeded!");
        fetchMyMatches();
        fetchMyDonations();
        setActiveSection("pickup_schedule");
      }
    } catch (err) {
      console.error("Matching error:", err);
      triggerToast("Matching failed: " + (err.response?.data?.message || err.message), "error");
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
      if (activeSection === "matches" || activeSection === "pickup_schedule" || activeSection === "confirmed_pickups" || activeSection === "dashboard") {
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

  useEffect(() => {
    if (activeSection !== "upload" && activeSection !== "matches") {
      setTargetNgoNeed(null);
    }
  }, [activeSection]);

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
    { key: "leaderboard", label: "Top Donors & Rewards", icon: Trophy },
    { key: "upload", label: "Upload Donation", icon: Upload },
    { key: "donations", label: "My Donations", icon: Package },
    { key: "matches", label: "Matching", icon: Sparkles },
    { key: "pickup_schedule", label: "Pickup Schedule", icon: Calendar },
    { key: "confirmed_pickups", label: "Confirmed Pickups", icon: CheckCircle2 },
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

    console.log("OBJECT DETECTION RESPONSE:", response.data);

    const data = response.data;
    const objects = data?.objects || [];

    if (data?.success && objects.length > 0) {
      const mappedList = objects.map((item, idx) => {
        if (targetNgoNeed) {
          return {
            id: `det-${Date.now()}-${idx}`,
            itemId: String(targetNgoNeed.itemId),
            itemName: targetNgoNeed.itemName,
            category: targetNgoNeed.category || item.category || "General",
            quantity: String(item.quantity || 1),
            confidence: item.confidence || 0,
            notes: `Auto-mapped to NGO need (detected quantity: ${item.quantity || 1})`
          };
        }
        return {
          id: `det-${Date.now()}-${idx}`,
          itemId: item.item_id ? String(item.item_id) : "",
          itemName: item.item_name || item.object_name,
          category: item.category || "General",
          quantity: String(item.quantity || 1),
          confidence: item.confidence || 0,
          notes: `Detected with ${Math.round((item.confidence || 0) * 100)}% confidence`
        };
      });
      
      setDetectedItemsList(mappedList);
      if (targetNgoNeed) {
        const totalQty = mappedList.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 1), 0);
        setUploadStatus(`Mapped detected items to ${targetNgoNeed.itemName} (Quantity: ${totalQty})`);
      } else {
        setUploadStatus(`Detected ${objects.length} items.`);
      }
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
      "Object detection failed. Please enter the item details manually."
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
          {/* Live Horizontal Giving Highlights Ticker */}
          <GivingHighlightsTicker />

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
                      onClick={() => setActiveSection("leaderboard")}
                      className="rounded-2xl bg-white/20 hover:bg-white/30 text-white px-6 py-3.5 text-sm font-extrabold border border-white/30 transition cursor-pointer flex items-center gap-1.5"
                    >
                      <Trophy size={16} className="text-[#e2b96f]" />
                      <span>Leaderboard</span>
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

              {/* Statistics Grid — animated counters */}
              <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { title: "Total Donations", val: donorStats.totalDonations, icon: <Heart size={20} />, color: "text-rose-500" },
                  { title: "Available Qty",   val: donorStats.availableItems,  icon: <Package size={20} />, color: "text-blue-500" },
                  { title: "Matched Items",   val: donorStats.matchedItems,    icon: <Sparkles size={20} />, color: "text-violet-500" },
                  { title: "Completed",       val: donorStats.completedDonations, icon: <CheckCircle2 size={20} />, color: "text-emerald-500" },
                ].map(({ title, val, icon, color }) => (
                  <AnimatedStatCard key={title} title={title} value={val} icon={icon} color={color} />
                ))}
              </section>

              {/* Your Impact & Rewards Section */}
              <DonorRewardsSection onOpenLeaderboard={() => setActiveSection("leaderboard")} />

              {/* Bottom: Recent Activity + Quick Actions */}
              <div className="grid gap-5 lg:grid-cols-[1fr_320px]">

                {/* Donation Tracking Overview */}
                <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5 border border-slate-100">
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1b263b] text-white">
                        <Truck size={15} />
                      </div>
                      <div>
                        <h2 className="text-base font-extrabold text-[#1b263b]">Donation Tracking</h2>
                        <p className="text-[10px] text-slate-400 font-medium">Live phase of each active donation</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveSection("confirmed_pickups")}
                      className="flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-[#1b263b] transition cursor-pointer"
                    >
                      View all <ArrowRight size={13} />
                    </button>
                  </div>

                  {myMatchesList.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3">
                        <Truck size={22} />
                      </div>
                      <p className="text-sm font-bold text-slate-500">No active donations to track</p>
                      <p className="text-xs text-slate-400 mt-1">Matched items will appear here with live phase tracking</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {myMatchesList.slice(0, 4).map((match, idx) => {
                        // Phase logic
                        const phases = [
                          { key: "matched",   label: "Matched" },
                          { key: "scheduled", label: "Scheduled" },
                          { key: "confirmed", label: "Confirmed" },
                          { key: "completed", label: "Completed" },
                        ];
                        const phaseIndex =
                          match.status === "Completed"        ? 3 :
                          match.status === "Pickup Confirmed" ? 2 :
                          match.status === "Pickup Pending"   ? 1 : 0;

                        return (
                          <div
                            key={match.id || idx}
                            onClick={() => setTrackingMatch(match)}
                            className="rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-4 hover:bg-white hover:shadow-md hover:border-slate-200 transition duration-200 cursor-pointer group"
                          >
                            {/* Top row: item + NGO + status badge */}
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1b263b] text-white shadow-sm">
                                  <Package size={13} />
                                </div>
                                <div className="min-w-0">
                                  <span className="text-sm font-extrabold text-slate-800 truncate block">{match.item_name}</span>
                                  <div className="flex items-center gap-1 mt-0.5">
                                    <Building2 size={10} className="text-slate-400 shrink-0" />
                                    <span className="text-[10px] text-slate-500 truncate">{match.ngo_name}</span>
                                    <span className="text-[10px] text-slate-400">· {match.matched_quantity} {UNIT_LABELS[match.unit] || match.unit || "unit"}</span>
                                  </div>
                                </div>
                              </div>
                              <span className="text-[9px] font-black uppercase tracking-wide text-slate-400 group-hover:text-[#1b263b] transition shrink-0 ml-2">
                                Tap to track →
                              </span>
                            </div>

                            {/* 4-phase stepper */}
                            <div className="flex items-center gap-0">
                              {phases.map((phase, i) => {
                                const done   = i <= phaseIndex;
                                const active = i === phaseIndex;
                                return (
                                  <div key={phase.key} className="flex items-center flex-1 min-w-0">
                                    {/* Step dot + label */}
                                    <div className="flex flex-col items-center">
                                      <div className={`h-5 w-5 rounded-full flex items-center justify-center border-2 transition-all ${
                                        done
                                          ? "bg-emerald-500 border-emerald-500"
                                          : "bg-white border-slate-200"
                                      } ${active ? "ring-2 ring-emerald-300 ring-offset-1" : ""}`}>
                                        {done && (
                                          <svg className="h-2.5 w-2.5 text-white" fill="none" viewBox="0 0 12 12" stroke="currentColor" strokeWidth={3}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M2 6l3 3 5-5" />
                                          </svg>
                                        )}
                                      </div>
                                      <span className={`text-[8px] font-bold mt-0.5 text-center leading-tight ${done ? "text-emerald-600" : "text-slate-400"}`}>
                                        {phase.label}
                                      </span>
                                    </div>
                                    {/* Connector */}
                                    {i < phases.length - 1 && (
                                      <div className={`flex-1 h-0.5 mx-1 mb-3 rounded-full transition-all ${
                                        i < phaseIndex ? "bg-emerald-400" : "bg-slate-200"
                                      }`} />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Quick Actions Panel */}
                <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5 border border-slate-100 flex flex-col gap-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e2b96f]/20 text-[#b8862f]">
                      <Zap size={15} />
                    </div>
                    <h2 className="text-base font-extrabold text-[#1b263b]">Quick Actions</h2>
                  </div>

                  {[
                    { label: "Upload a Donation", desc: "Add items via image or manual", icon: <Upload size={16} />, section: "upload", color: "bg-[#1b263b] text-white" },
                    { label: "Find NGOs", desc: "Browse NGOs needing your items", icon: <MapPin size={16} />, section: "ngos", color: "bg-emerald-50 text-emerald-700" },
                    { label: "Pickup Schedule", desc: "Schedule or view pickups", icon: <Calendar size={16} />, section: "pickup_schedule", color: "bg-blue-50 text-blue-700" },
                    { label: "My Donations", desc: "Track all your submissions", icon: <Heart size={16} />, section: "donations", color: "bg-rose-50 text-rose-600" },
                    { label: "Confirmed Pickups", desc: "View completed deliveries", icon: <CheckCircle2 size={16} />, section: "confirmed_pickups", color: "bg-violet-50 text-violet-600" },
                  ].map((action) => (
                    <button
                      key={action.section}
                      onClick={() => setActiveSection(action.section)}
                      className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3.5 hover:border-slate-200 hover:shadow-md hover:bg-slate-50 transition duration-200 text-left w-full cursor-pointer group"
                    >
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${action.color}`}>
                        {action.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-extrabold text-slate-800">{action.label}</p>
                        <p className="text-[11px] text-slate-400 font-medium truncate">{action.desc}</p>
                      </div>
                      <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 transition shrink-0" />
                    </button>
                  ))}
                </section>
              </div>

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

                {/* Object Detection Status Indicator */}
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
                        <div className="text-xs font-black text-emerald-800">Object detection completed</div>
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

              {/* RIGHT: Object Detection Results */}
              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5 border border-slate-100">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#1b263b]">Detected Items</h2>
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
                                if (targetNgoNeed && selectedId && String(selectedId) !== String(targetNgoNeed.itemId)) {
                                  triggerToast(`This item is not required by the NGO. (${targetNgoNeed.ngoName} requested ${targetNgoNeed.itemName})`, "error");
                                  return;
                                }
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
                <div className="mt-6 pt-4 border-t border-slate-100 space-y-3.5">
                  {/* Buttons Row */}
                  <div className="grid grid-cols-2 gap-3 w-full">
                    <button
                      onClick={handleAddManualItem}
                      className="h-11 px-4 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#1b263b] hover:bg-slate-50 transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <span>➕</span>
                      <span>Add Manually</span>
                    </button>

                    <button
                      onClick={handleStartVoiceRecognition}
                      className={`h-11 px-4 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 shadow-xs ${
                        isListening
                          ? "bg-rose-600 border-rose-500 text-white animate-pulse"
                          : "bg-[#1b263b] border-[#1b263b] text-white hover:bg-[#23304a]"
                      }`}
                      title="Speak clearly, e.g. 'I want to donate 10 text books'"
                    >
                      <span>🎙️</span>
                      <span>{isListening ? "Listening..." : "Voice Input (Mic)"}</span>
                    </button>
                  </div>

                  {/* Mode Row */}
                  <div className="w-full">
                    {targetNgoNeed ? (
                      <div className="flex items-center justify-between bg-[#f8fafc] border border-slate-200 px-3 py-2.5 rounded-xl">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Mode:</span>
                          <span className="text-xs font-black text-purple-600">Direct Donation to {targetNgoNeed.ngoName}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setTargetNgoNeed(null);
                            setDetectedItemsList([]);
                            setUploadPreview("");
                            setUploadFileName("");
                            setUploadStatus("No file uploaded yet");
                          }}
                          className="text-[10px] font-extrabold uppercase bg-red-50 text-red-500 border border-red-200 px-2 py-1 rounded-lg hover:bg-red-100 transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 h-11 shadow-xs w-full cursor-pointer">
                        <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Donation Mode:</span>
                        <select
                          value={matchingMode}
                          onChange={(e) => setMatchingMode(e.target.value)}
                          className="bg-transparent text-xs font-bold text-[#1b263b] outline-none cursor-pointer border-none text-right focus:ring-0"
                        >
                          <option value="donor">Matching (Manual)</option>
                          <option value="auto">Matching (Automatic)</option>
                        </select>
                      </label>
                    )}
                  </div>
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
                            <div className="mt-2 text-xs text-slate-500">Suggestion: {item.notes}</div>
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
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 mb-4 gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-[#1b263b]">My Donations</h2>
                  <p className="text-xs text-slate-500 mt-1">Track quantities, statuses and history of your submissions.</p>
                </div>
                {/* Search + Filter */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search item..."
                      value={donationSearch}
                      onChange={(e) => setDonationSearch(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 pl-8 text-xs font-medium text-slate-700 outline-none focus:border-[#1b263b] focus:ring-1 focus:ring-[#1b263b]/20 w-40"
                    />
                    <svg className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 111 11a6 6 0 0116 0z" /></svg>
                  </div>
                  <select
                    value={donationFilter}
                    onChange={(e) => setDonationFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#1b263b] outline-none focus:border-[#1b263b] focus:ring-1 focus:ring-[#1b263b]/20 transition cursor-pointer"
                  >
                    <option value="All">All Status</option>
                    <option value="Available">Available</option>
                    <option value="Partially Matched">Partially Matched</option>
                    <option value="Fully Matched">Fully Matched</option>
                  </select>
                </div>
              </div>

              {myDonationsList.length === 0 ? (
                <EmptyState
                  title="No donations recorded yet"
                  text="Go to the 'Upload Item' tab to make your first donation."
                />
              ) : (() => {
                const filtered = myDonationsList.filter((d) => {
                  const original = parseInt(d.quantity, 10) || 0;
                  const remaining = parseInt(d.quantity_remaining, 10) || 0;
                  const status = remaining === 0 ? "FULLY MATCHED" : remaining === original ? "AVAILABLE" : "PARTIALLY MATCHED";
                  const matchesSearch = !donationSearch || (d.item_name || "").toLowerCase().includes(donationSearch.toLowerCase());
                  const matchesFilter = !donationFilter || donationFilter === "All" || (donationFilter && donationFilter.toUpperCase() === status);
                  return matchesSearch && matchesFilter;
                });
                if (filtered.length === 0) return (
                  <p className="text-center text-slate-400 text-sm font-medium py-8">No donations match your search/filter.</p>
                );
                return (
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
                      {filtered.map((d) => {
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

                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                );
              })()}
            </section>
          )}

          {activeSection === "matches" && activeDonationId ? (
            <div className="space-y-6">
              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <button
                      onClick={() => {
                        setActiveDonationId(null);
                        setPotentialMatches([]);
                      }}
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#1b263b] transition mb-3"
                    >
                      ← Back to Matching Dashboard
                    </button>
                    <h2 className="text-xl font-extrabold text-[#1b263b]">Dual Matching Mode</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Choose to automatically match or manually select an NGO for your donation of{" "}
                      <span className="font-extrabold text-[#1b263b]">
                        {(() => {
                          const selectedDonation = myDonationsList.find(d => d.donation_id === activeDonationId);
                          return selectedDonation ? `${selectedDonation.item_name} (Qty: ${selectedDonation.quantity_remaining})` : "your donation";
                        })()}
                      </span>.
                    </p>
                  </div>
                  <Sparkles size={18} className="text-amber-500" />
                </div>

                <div className="grid gap-6 md:grid-cols-3 mt-6">
                  {/* Left panel: Smart Match option */}
                  <div className="md:col-span-1 rounded-2xl border border-slate-100 bg-[#f8fafc] p-5 flex flex-col justify-between hover:shadow-md transition duration-200">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-[#1b263b] flex items-center gap-1.5">
                          <Sparkles size={14} className="text-amber-500" />
                          Smart Matching
                        </span>
                      </div>
                      <p className="mt-3 text-xs text-slate-500 leading-relaxed font-semibold">
                        Automatically pair this donation with the single highest priority NGO request based on urgency, quantity compatibility, and date.
                      </p>
                    </div>

                    <button
                      onClick={() => handleRunAiMatch(activeDonationId)}
                      className="mt-6 w-full rounded-xl bg-[#1b263b] hover:bg-[#23304a] text-white py-2.5 text-xs font-bold shadow transition hover:-translate-y-0.5 duration-200 cursor-pointer"
                    >
                      Run Smart Match 🚀
                    </button>
                  </div>

                  {/* Right panel: Manual Matching options */}
                  <div className="md:col-span-2 rounded-2xl border border-slate-100 bg-[#f8fafc] p-5 flex flex-col hover:shadow-md transition duration-200">
                    <h3 className="text-sm font-extrabold text-[#1b263b] mb-4">Manual Selection</h3>
                    {potentialMatches.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400 font-medium italic border border-dashed border-slate-200 rounded-2xl bg-white">
                        No active NGO requests match this item.
                      </div>
                    ) : (
                      <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                        {potentialMatches.map((req) => (
                          <div key={req.ngo_request_id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:shadow-sm transition duration-150">
                            <div>
                              <div className="text-sm font-bold text-[#1b263b]">{req.ngo_name}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5">Location: {req.location}</div>
                              <div className="flex items-center gap-2 mt-2">
                                {req.urgency === "High" && (
                                  <span className="rounded-full bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 text-[9px] font-bold uppercase">
                                    High Priority
                                  </span>
                                )}
                                {req.urgency === "Medium" && (
                                  <span className="rounded-full bg-amber-50 text-[#93650f] border border-amber-200 px-2 py-0.5 text-[9px] font-bold uppercase">
                                    Medium Priority
                                  </span>
                                )}
                                {req.urgency === "Low" && (
                                  <span className="rounded-full bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 text-[9px] font-bold uppercase">
                                    Low Priority
                                  </span>
                                )}
                                <span className="text-[10px] font-semibold text-slate-600">
                                  Request Qty: {req.quantity_remaining}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleConfirmManualMatch(req.ngo_request_id)}
                              className="rounded-xl bg-[#e2b96f] hover:bg-[#d9aa53] text-[#1b263b] px-3.5 py-2 text-xs font-black transition cursor-pointer self-start sm:self-center"
                            >
                              Confirm Match
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>
          ) : activeSection === "matches" ? (
            <div className="space-y-6">
              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#1b263b]">Run Matching</h2>
                    <p className="text-xs text-slate-500 mt-1">Select any of your available donations to automatically match with the most suitable NGO request.</p>
                  </div>
                  <Sparkles size={18} className="text-amber-500" />
                </div>

                {myDonationsList.filter(d => parseInt(d.quantity_remaining, 10) > 0).length === 0 ? (
                  <EmptyState
                    title="No unmatched donations available"
                    text="All of your current donations are already matched or distributed. Upload a new donation to run matching!"
                  />
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 mt-6">
                    {myDonationsList.filter(d => parseInt(d.quantity_remaining, 10) > 0).map((donation) => (
                      <div key={donation.donation_id} className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-5 flex flex-col justify-between hover:shadow-md transition duration-200">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-base font-extrabold text-[#1b263b]">{donation.item_name}</span>
                            <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-[#93650f] uppercase tracking-wide">
                              Available
                            </span>
                          </div>
                          <div className="mt-2 text-xs text-slate-500 font-semibold">
                            Category: {donation.category || "General"}
                          </div>
                          <div className="mt-2 text-xs text-slate-700 font-bold">
                            Quantity Available: {donation.quantity_remaining} {UNIT_LABELS[donation.unit] || donation.unit || "units"}
                          </div>
                        </div>

                        <div className="mt-5 flex gap-2">
                          <button
                            onClick={() => handleFindMatchesForDonation(donation.donation_id)}
                            className="flex-1 rounded-xl bg-[#e2b96f] hover:bg-[#d9aa53] text-[#1b263b] py-2.5 text-xs font-black shadow transition hover:-translate-y-0.5 duration-200 cursor-pointer text-center"
                          >
                            Manual Match
                          </button>
                          <button
                            onClick={() => handleRunAiMatch(donation.donation_id)}
                            className="flex-1 rounded-xl bg-[#1b263b] hover:bg-[#23304a] text-white py-2.5 text-xs font-bold shadow transition hover:-translate-y-0.5 duration-200 cursor-pointer text-center"
                          >
                            Smart Match 🚀
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : null}

          {activeSection === "pickup_schedule" && (
            <div className="space-y-6">
              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#1b263b]">Pickup Schedule</h2>
                    <p className="text-xs text-slate-500 mt-1">Specify date, time, and pickup locations for your matched donations.</p>
                  </div>
                  <Calendar size={18} className="text-purple-500" />
                </div>

                {myMatchesList.filter(m => m.status === 'Matched').length === 0 ? (
                  <EmptyState
                    title="No pending pickup schedules"
                    text="Matches that are waiting to be scheduled will appear here once matching operations complete."
                  />
                ) : (
                  <div className="space-y-4">
                    {myMatchesList.filter(m => m.status === 'Matched').map((match) => (
                      <div key={match.id} className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-5">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                          <div className="flex-1">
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
                          </div>

                          <div className="w-full sm:w-auto">
                            {schedulingMatchId === match.id ? (
                              <div className="p-4 bg-white border border-purple-100 rounded-2xl space-y-3 shadow-sm max-w-sm w-full">
                                <div className="text-xs font-bold text-slate-800">Schedule Pickup Details</div>
                                
                                <div>
                                  <label className="block text-[10px] uppercase font-bold text-slate-400">Date & Time</label>
                                  <input 
                                    type="datetime-local" 
                                    value={schedPickupTime}
                                    onChange={(e) => setSchedPickupTime(e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600/30"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] uppercase font-bold text-slate-400">Pickup Location</label>
                                  <input 
                                    type="text" 
                                    placeholder="Enter pickup address / location"
                                    value={schedPickupLocation}
                                    onChange={(e) => setSchedPickupLocation(e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600/30"
                                  />
                                </div>

                                <div className="flex gap-2 justify-end pt-1">
                                  <button 
                                    onClick={() => setSchedulingMatchId(null)}
                                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button 
                                    onClick={() => handleConfirmPickup(match.id)}
                                    className="rounded-xl bg-[#1b263b] hover:bg-[#23304a] text-white px-3 py-1.5 text-[10px] font-bold shadow transition cursor-pointer"
                                  >
                                    Submit
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto justify-end items-stretch sm:items-center">
                                <button
                                  onClick={() => {
                                    setSchedulingMatchId(match.id);
                                    setSchedPickupLocation(match.ngo_location || "");
                                    setSchedPickupTime(match.pickup_time ? new Date(match.pickup_time).toISOString().substring(0, 16) : "");
                                  }}
                                  className="w-full sm:w-auto rounded-xl bg-[#1b263b] hover:bg-[#23304a] text-white px-4 py-2.5 text-xs font-bold shadow transition hover:-translate-y-0.5 duration-200 cursor-pointer"
                                >
                                  Schedule Pickup
                                </button>
                                <button
                                  onClick={() => handleDeleteMatch(match.id)}
                                  className="w-full sm:w-auto rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 px-4 py-2.5 text-xs font-bold transition duration-200 cursor-pointer"
                                >
                                  Delete Match
                                </button>
                              </div>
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

          {activeSection === "confirmed_pickups" && (
            <div className="space-y-6">
              <section className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#1b263b]">Confirmed Pickups</h2>
                    <p className="text-xs text-slate-500 mt-1">Track scheduled and confirmed pickups, or complete them once distributed.</p>
                  </div>
                  <CheckCircle2 size={18} className="text-emerald-500" />
                </div>

                {myMatchesList.filter(m => m.status === 'Pickup Confirmed' || m.status === 'Completed').length === 0 ? (
                  <EmptyState
                    title="No confirmed pickups"
                    text="Your confirmed pickups will appear here once you schedule them under the 'Pickup Schedule' tab."
                  />
                ) : (
                  <div className="space-y-4">
                    {myMatchesList.filter(m => m.status === 'Pickup Confirmed' || m.status === 'Completed').map((match) => (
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
                            <div className="mt-2 text-xs text-[#93650f] font-semibold space-y-1">
                              <div>
                                Pickup Time: {match.pickup_time ? new Date(match.pickup_time).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "TBD"}
                              </div>
                              {match.pickup_location && (
                                <div className="text-slate-600">
                                  Pickup Location: <span className="font-bold text-slate-800">{match.pickup_location}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                            <span className={`self-start rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider border ${
                              match.status === 'Completed'
                                ? 'bg-slate-100 text-slate-500 border-slate-200'
                                : 'bg-emerald-50 text-emerald-600 border-emerald-200'
                            }`}>
                              {match.status}
                            </span>

                            {match.status === 'Pickup Confirmed' ? (
                              <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                                Awaiting NGO Receipt
                              </span>
                            ) : match.status === 'Completed' ? (
                              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl flex items-center gap-1">
                                <CheckCircle2 size={12} /> Received by NGO
                              </span>
                            ) : (
                              <span className="text-xs font-bold text-slate-400 mr-2">In Progress</span>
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
                                  <div className="flex items-center gap-3">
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
                                    <button
                                      onClick={() => {
                                        if (req.item) {
                                          setMatchingMode("auto");
                                          setTargetNgoNeed({
                                            ngoRequestId: String(req.id),
                                            itemId: String(req.item),
                                            itemName: req.item_name,
                                            ngoName: ngo.ngo_name,
                                            quantity: req.quantity_remaining
                                          });
                                          setDetectedItemsList([{
                                            id: `manual-ngo-${Date.now()}`,
                                            itemId: String(req.item),
                                            itemName: req.item_name,
                                            category: req.category || "General",
                                            quantity: String(req.quantity_remaining),
                                            confidence: null,
                                            notes: `Specifically donating to fulfill ${ngo.ngo_name}'s request`
                                          }]);
                                          setActiveSection("upload");
                                        }
                                      }}
                                      className="rounded-xl bg-[#1b263b] hover:bg-[#23304a] text-white px-3 py-2 text-xs font-bold transition cursor-pointer"
                                    >
                                      Donate
                                    </button>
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

          {activeSection === "leaderboard" && (
            <div className="space-y-6 animate-fadeIn">
              <DonorRewardsSection onOpenLeaderboard={null} />
              <TopDonorsLeaderboard />
            </div>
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

      {/* 6. DONATION PROGRESS TRACKING MODAL */}
      {trackingMatch && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 animate-fadeIn p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-100 shadow-2xl relative overflow-hidden animate-scaleUp">
            
            {/* Close Button */}
            <button 
              onClick={() => setTrackingMatch(null)}
              className="absolute right-4 top-4 p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition duration-150 cursor-pointer"
            >
              <X size={18} />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-6">
              <div className="p-3 bg-slate-100 text-slate-800 rounded-2xl">
                <Package size={22} />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-800 leading-tight">Donation Tracking</h3>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">Follow the current progress of your donation</p>
              </div>
            </div>

            {/* Timeline */}
            {(() => {
              const textHighlight = "text-slate-900 font-extrabold";
              const circleBg = "bg-emerald-600";
              const dateBadgeBg = "bg-slate-100 text-slate-800 border-slate-200";
              
              return (
                <div className="space-y-6 relative pl-8 before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-200">
                  
                  {/* Step 1: Donation Matched */}
                  <div className="relative">
                    <span className={`absolute -left-8 top-0 h-7 w-7 rounded-full ${circleBg} text-white border-2 border-white flex items-center justify-center shadow-md`}>
                      <CheckCircle2 size={14} />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm ${textHighlight}`}>Donation Matched</span>
                        <span className="rounded bg-emerald-50 text-emerald-600 border border-emerald-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">Completed</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">Your donation has been matched with an NGO.</p>
                    </div>
                  </div>

                  {/* Step 2: NGO Accepted */}
                  <div className="relative">
                    <span className={`absolute -left-8 top-0 h-7 w-7 rounded-full ${circleBg} text-white border-2 border-white flex items-center justify-center shadow-md`}>
                      <CheckCircle2 size={14} />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm ${textHighlight}`}>NGO Accepted</span>
                        <span className="rounded bg-emerald-50 text-emerald-600 border border-emerald-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">Completed</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">The NGO has accepted the donation for collection.</p>
                    </div>
                  </div>

                  {/* Step 3: Pickup Scheduled */}
                  {(() => {
                    const isScheduled = trackingMatch.status === 'Pickup Confirmed' || trackingMatch.status === 'Completed';
                    return (
                      <div className="relative">
                        {isScheduled ? (
                          <span className={`absolute -left-8 top-0 h-7 w-7 rounded-full ${circleBg} text-white border-2 border-white flex items-center justify-center shadow-md`}>
                            <CheckCircle2 size={14} />
                          </span>
                        ) : (
                          <span className="absolute -left-8 top-0 h-7 w-7 rounded-full bg-slate-100 text-slate-400 border-2 border-slate-200 flex items-center justify-center shadow-sm">
                            <Calendar size={14} />
                          </span>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`text-sm ${isScheduled ? textHighlight : 'text-slate-600 font-bold'}`}>Pickup Scheduled</span>
                            {isScheduled ? (
                              <span className="rounded bg-emerald-50 text-emerald-600 border border-emerald-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">Completed</span>
                            ) : (
                              <span className="rounded bg-slate-50 text-slate-400 border border-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">Pending</span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {isScheduled ? 'The NGO has scheduled the pickup.' : 'The NGO is waiting for the pickup to be scheduled.'}
                          </p>
                          {isScheduled && trackingMatch.pickup_time && (
                            <div className={`mt-2 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-extrabold shadow-sm ${dateBadgeBg}`}>
                              <Calendar size={12} />
                              {new Date(trackingMatch.pickup_time).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} • {new Date(trackingMatch.pickup_time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Step 4: NGO Receipt & Completion */}
                  {(() => {
                    const isCompleted = trackingMatch.status === 'Completed';
                    return (
                      <div className="relative">
                        {isCompleted ? (
                          <span className={`absolute -left-8 top-0 h-7 w-7 rounded-full ${circleBg} text-white border-2 border-white flex items-center justify-center shadow-md`}>
                            <CheckCircle2 size={14} />
                          </span>
                        ) : (
                          <span className="absolute -left-8 top-0 h-7 w-7 rounded-full bg-slate-100 text-slate-400 border-2 border-slate-200 flex items-center justify-center shadow-sm">
                            <Truck size={14} />
                          </span>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`text-sm ${isCompleted ? textHighlight : 'text-slate-600 font-bold'}`}>NGO Receipt & Completion</span>
                            {isCompleted ? (
                              <span className="rounded bg-emerald-50 text-emerald-600 border border-emerald-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">Completed</span>
                            ) : (
                              <span className="rounded bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">Awaiting NGO</span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {isCompleted
                              ? `The receiving NGO has verified and marked this donation as successfully received.`
                              : `The receiving NGO will confirm receipt upon handover to complete the tracking.`}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                </div>
              );
            })()}

            {/* NGO Information Footer */}
            <div className="mt-8 pt-6 border-t border-slate-100 space-y-4">
              <div className="flex items-center gap-2 text-slate-700 font-extrabold text-xs">
                <Building2 size={16} className="text-slate-400" />
                <span>NGO Information</span>
              </div>
              <div className="bg-[#f8fafc] border border-slate-100 rounded-2xl p-4 grid grid-cols-2 gap-4">
                <div>
                  <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider">NGO Name</span>
                  <span className="text-xs font-black text-slate-800 mt-0.5 block">{trackingMatch.ngo_name}</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider">Location</span>
                  <span className="text-xs font-bold text-slate-600 mt-0.5 block">{trackingMatch.ngo_location}</span>
                </div>
              </div>

              {trackingMatch.status === 'Pickup Confirmed' && (
                <div className="mt-4 pt-2 animate-slideUp">
                  <div className="w-full rounded-2xl bg-amber-50/80 border border-amber-200/80 p-3.5 text-xs font-medium text-amber-900 flex items-start gap-2.5">
                    <span className="text-base">⏳</span>
                    <div>
                      <span className="font-extrabold block text-amber-900">Awaiting NGO Receipt Confirmation</span>
                      <span className="text-[11px] text-amber-700/90 leading-tight block mt-0.5">
                        Pickup is confirmed. The receiving NGO will confirm receipt and complete this donation match upon handover.
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* Rank-Up Celebration Modal */}
      <RankUpCelebrationModal
        unlockedTier={unlockedTier}
        onDismiss={() => setUnlockedTier(null)}
      />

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