// src/pages/NgoDashboard.jsx

import { useEffect, useState } from "react";
import {
  Camera,
  ShoppingCart,
  Package,
  Users,
  TrendingUp,
  Sparkles,
  Truck,
  ClipboardList,
  BarChart3,
  CheckCircle2,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
  XAxis,
} from "recharts";

import api from "../services/api";
import NgoLayout from "../components/NgoLayout";

const TREND_DATA = [
  { month: "Feb", value: 15 },
  { month: "Mar", value: 24 },
  { month: "Apr", value: 21 },
  { month: "May", value: 35 },
  { month: "Jun", value: 30 },
  { month: "Jul", value: 42 },
  { month: "Aug", value: 55 },
];

const REQUESTS = [
  {
    id: "REQ001",
    donor: "Rahul",
    item: "Blankets",
    qty: 15,
    status: "Pending",
  },
  {
    id: "REQ002",
    donor: "Priya",
    item: "Rice Bags",
    qty: 20,
    status: "Pending",
  },
  {
    id: "REQ003",
    donor: "Arun",
    item: "Books",
    qty: 40,
    status: "Accepted",
  },
];

const INVENTORY = [
  {
    item: "Rice",
    category: "Food",
    quantity: "150 Kg",
  },
  {
    item: "Blankets",
    category: "Clothing",
    quantity: "75",
  },
  {
    item: "Books",
    category: "Education",
    quantity: "130",
  },
  {
    item: "Medicines",
    category: "Medical",
    quantity: "48",
  },
];

const VOLUNTEERS = [
  {
    name: "Ravi",
    area: "Whitefield",
    status: "Active",
  },
  {
    name: "Kiran",
    area: "Marathahalli",
    status: "Active",
  },
  {
    name: "Suresh",
    area: "KR Puram",
    status: "Offline",
  },
];

export default function NgoDashboard() {

  const [profile,setProfile]=useState(null);
  const [loading,setLoading]=useState(true);

  const [activeSection,setActiveSection]=
  useState("dashboard");

  const fallbackName=
  localStorage.getItem("user_name") ||
  "NGO";

  useEffect(()=>{

    async function fetchProfile(){

      const token=
      localStorage.getItem("token");

      if(!token){

        setProfile({
          name:fallbackName,
          email:"N/A",
          city:"Bengaluru",
          state:"Karnataka",
        });

        setLoading(false);
        return;

      }

      try{

        const response=
        await api.get("accounts/profile/",{

          headers:{
            Authorization:`Bearer ${token}`,
          },

          params: { user_type: 'NGO' },

        });

        setProfile({
          name:response.data.name,
          email:response.data.email,
          city:response.data.city,
          state:response.data.state,
        });

      }catch{

        setProfile({
          name:fallbackName,
          email:"N/A",
          city:"Bengaluru",
          state:"Karnataka",
        });

      }

      setLoading(false);

    }

    fetchProfile();

  },[]);

  if(loading){

    return(
      <div className="h-screen flex items-center justify-center">
        Loading...
      </div>
    )

  }

  return(

<NgoLayout

profile={profile}

activeSection={activeSection}

setActiveSection={setActiveSection}

>

{/* HERO */}

<section className="rounded-3xl bg-gradient-to-br from-[#1b263b] via-[#334862] to-[#4c6482] px-10 py-10 text-white shadow-xl">

<div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-[#e2b96f]">

🏢 NGO Dashboard

</div>

<h1 className="mt-5 text-4xl font-black">

Welcome,

<span className="text-[#e2b96f]">

{" "}

{profile?.name}

</span>

</h1>

<p className="mt-3 text-white/70">

Manage all donations, inventory,
volunteers and beneficiaries.

</p>

<div className="mt-6 flex gap-4">

<button

className="bg-[#e2b96f] text-[#1b263b] px-5 py-3 rounded-2xl font-bold"

>

Donation Requests

</button>

<button

className="border border-white/30 px-5 py-3 rounded-2xl"

>

Inventory

</button>

</div>

</section>

{/* DASHBOARD */}

{activeSection==="dashboard" && (

<div className="space-y-6 mt-6">

<div className="grid md:grid-cols-4 gap-6">

<StatCard
title="Pending Requests"
value="28"
icon={<ClipboardList/>}
/>

<StatCard
title="Inventory"
value="356"
icon={<Package/>}
/>

<StatCard
title="Volunteers"
value="32"
icon={<Users/>}
/>

<StatCard
title="Families Helped"
value="182"
icon={<TrendingUp/>}
/>

</div>

<div className="grid lg:grid-cols-2 gap-6">

<Card>

<h2 className="font-bold text-xl">

Monthly Donations

</h2>

<div className="h-56 mt-4">

<ResponsiveContainer>

<AreaChart data={TREND_DATA}>

<defs>

<linearGradient
id="fill"
x1="0"
y1="0"
x2="0"
y2="1"
>

<stop
offset="0%"
stopColor="#e2b96f"
stopOpacity={0.5}
/>

<stop
offset="100%"
stopColor="#e2b96f"
stopOpacity={0}
/>

</linearGradient>

</defs>

<XAxis dataKey="month"/>

<Tooltip/>

<Area
type="monotone"
dataKey="value"
stroke="#1b263b"
fill="url(#fill)"
strokeWidth={3}
/>

</AreaChart>

</ResponsiveContainer>

</div>

</Card>

<Card>

<h2 className="font-bold text-xl">

Recent Requests

</h2>

<div className="mt-5 space-y-4">

{REQUESTS.map((r)=>(

<div
key={r.id}
className="flex justify-between items-center rounded-2xl bg-[#f7f9fc] p-4"
>

<div>

<h3 className="font-bold">

{r.item}

</h3>

<p className="text-sm text-slate-500">

{r.donor}

</p>

</div>

<span className="bg-[#eef1f7] rounded-full px-3 py-1 text-xs">

{r.status}

</span>

</div>

))}

</div>

</Card>

</div>

</div>

)}

{/* REQUESTS */}

{activeSection==="requests" && (

<Card>

<h2 className="text-xl font-bold">

Donation Requests

</h2>

<div className="mt-6 overflow-x-auto">

<table className="w-full">

<thead>

<tr>

<th>ID</th>
<th>Donor</th>
<th>Item</th>
<th>Qty</th>
<th>Status</th>
<th>Action</th>

</tr>

</thead>

<tbody>

{REQUESTS.map((r)=>(

<tr key={r.id}>

<td>{r.id}</td>
<td>{r.donor}</td>
<td>{r.item}</td>
<td>{r.qty}</td>
<td>{r.status}</td>

<td>

<button className="bg-[#1b263b] text-white px-4 py-2 rounded-xl">

Accept

</button>

</td>

</tr>

))}

</tbody>

</table>

</div>

</Card>

)}

{/* INVENTORY */}

{activeSection==="inventory" && (

<Card>

<h2 className="text-xl font-bold">

Inventory

</h2>

<div className="mt-6 grid md:grid-cols-2 gap-5">

{INVENTORY.map((item,index)=>(

<div
key={index}
className="rounded-2xl bg-[#f7f9fc] p-5"
>

<h3 className="font-bold">

{item.item}

</h3>

<p>{item.category}</p>

<p className="mt-2 font-semibold">

{item.quantity}

</p>

</div>

))}

</div>

</Card>

)}

{/* Continue similarly for:
AI Matches
Distribution
Volunteers
Reports
Profile
Settings */}

</NgoLayout>

);

}

function Card({children}){

return(

<div className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">

{children}

</div>

);

}

function StatCard({title,value,icon}){

return(

<div className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">

<div className="flex justify-between">

<div>

<p className="text-slate-500">

{title}

</p>

<h2 className="text-3xl font-bold text-[#1b263b] mt-2">

{value}

</h2>

</div>

<div className="text-[#e2b96f]">

{icon}

</div>

</div>

</div>

);

}