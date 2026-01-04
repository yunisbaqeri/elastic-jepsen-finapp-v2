import React, { useState, useEffect, useRef } from "react";
import * as XLSX from "xlsx";
import html2pdf from "html2pdf.js";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  PlusCircle,
  FileText,
  CheckCircle2,
  Clock,
  Trash2,
  Edit3,
  ChevronRight,
  Calendar,
  Users,
  LogOut,
  Lock,
} from "lucide-react";

const ORG_NAME = "Safety and Risk Mitigation Organisation";
const LOGO_URL = "https://via.placeholder.com/150x50?text=SRMO+LOGO";
const API_URL = "https://finapp.5thgensolution.com/api.php";

const DEFAULT_CATEGORIES = [
  "Personal cost",
  "Program/Project cost",
  "WHRDs/HRDs Emergency Support",
  "Communication",
  "Travel and Advocacy",
  "Security of shelter",
  "Supplies, Commodities and Materials",
  "Contractual Services",
  "Equipment, Vehicles and Furniture",
  "Admin/Overhead cost",
];

export default function App() {
  // --- AUTH & DATABASE STATE ---
  const [user, setUser] = useState(null);
  const [usersList, setUsersList] = useState([
    { email: "admin@srmo.co.uk", password: "admin123", role: "admin" },
  ]);
  const [loading, setLoading] = useState(false);

  // --- APP STATE ---
  const [view, setView] = useState("dashboard");
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [activeTab, setActiveTab] = useState(DEFAULT_CATEGORIES[0]);
  const [details, setDetails] = useState({
    donor: "",
    title: "",
    code: "",
    startDate: "",
    endDate: "",
    status: "Pending",
  });
  const [items, setItems] = useState([]);
  const [formItem, setFormItem] = useState({
    name: "",
    unit: "",
    qty: "",
    cost: "",
  });

  // Overhead Logic
  const [isAutoOverhead, setIsAutoOverhead] = useState(true);
  const [overheadPercentage, setOverheadPercentage] = useState(7);

  const printRef = useRef();

  // --- DATABASE SYNC ---

  // Load from MySQL via API
  const fetchProjects = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_URL);
      const data = await response.json();
      if (Array.isArray(data)) {
        setProjects(
          data.map((p) => ({
            ...p,
            id: p.id,
            title: p.project_title,
            code: p.project_code,
            donor: p.donor,
            status: p.status,
            totalCost: Number(p.total_cost),
            items: JSON.parse(p.project_data),
          }))
        );
      }
    } catch (err) {
      console.error("Database Load Error:", err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProjects();
    const savedUsers = localStorage.getItem("srmo_users");
    if (savedUsers) setUsersList(JSON.parse(savedUsers));
  }, []);

  // Save to MySQL via API
  const saveToDatabase = async (projectData) => {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(projectData),
      });
      if (response.ok) fetchProjects();
    } catch (err) {
      console.error("Database Save Error:", err);
    }
  };

  // --- CALCULATIONS ---
  const getUnitMultiplier = (val) => {
    const num = Number(val);
    return isNaN(num) || val === "" ? 1 : num;
  };

  const directCostsTotal = items
    .filter((i) => i.category !== "Admin/Overhead cost")
    .reduce((sum, i) => sum + (Number(i.total) || 0), 0);

  const calculatedOverhead = isAutoOverhead
    ? directCostsTotal * (Number(overheadPercentage) / 100)
    : 0;

  const totalBudgetCost =
    directCostsTotal +
    (isAutoOverhead
      ? calculatedOverhead
      : items
          .filter((i) => i.category === "Admin/Overhead cost")
          .reduce((sum, i) => sum + (Number(i.total) || 0), 0));

  const currentItemTotal =
    getUnitMultiplier(formItem.unit) *
    (Number(formItem.qty) || 0) *
    (Number(formItem.cost) || 0);

  const stats = {
    total: projects.reduce((s, p) => s + (Number(p.totalCost) || 0), 0),
    approved: projects
      .filter((p) => p.status === "Approved")
      .reduce((s, p) => s + (Number(p.totalCost) || 0), 0),
    pending: projects
      .filter((p) => p.status === "Pending")
      .reduce((s, p) => s + (Number(p.totalCost) || 0), 0),
  };

  const chartData = [
    { name: "Approved", value: stats.approved, color: "#10b981" },
    { name: "Pending", value: stats.pending, color: "#f59e0b" },
  ];

  // --- HANDLERS ---
  const handleLogin = (e) => {
    e.preventDefault();
    const foundUser = usersList.find(
      (u) =>
        u.email === e.target.email.value &&
        u.password === e.target.password.value
    );
    if (foundUser) {
      setUser(foundUser);
      setView("dashboard");
    } else {
      alert("Invalid credentials.");
    }
  };

  const addItem = () => {
    if (!formItem.name || !formItem.qty || !formItem.cost)
      return alert("Please fill Description, Qty, and Cost");
    const m = getUnitMultiplier(formItem.unit);
    const i = {
      ...formItem,
      category: activeTab,
      qty: Number(formItem.qty),
      cost: Number(formItem.cost),
      total: m * Number(formItem.qty) * Number(formItem.cost),
      id: Date.now(),
    };
    setItems([...items, i]);
    setFormItem({ name: "", unit: "", qty: "", cost: "" });
  };

  const saveFullProject = () => {
    if (!details.title) return alert("Title is required");
    const period = `${details.startDate} to ${details.endDate}`;
    const projectData = {
      ...details,
      period,
      items,
      totalCost: totalBudgetCost,
      isAutoOverhead,
      overheadPercentage,
    };
    saveToDatabase(projectData);
    setView("dashboard");
  };

  // --- RENDER VIEWS ---

  if (!user)
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
          <h1 className="text-2xl font-black text-center text-slate-800 mb-6 uppercase tracking-tighter">
            {ORG_NAME}
          </h1>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="flex flex-col">
              <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1">
                Email
              </label>
              <input
                name="email"
                required
                className="bg-slate-50 border-2 border-slate-50 focus:border-blue-900 outline-none p-3 font-bold rounded-xl"
              />
            </div>
            <div className="flex flex-col">
              <label className="text-[10px] font-black uppercase text-slate-400 mb-1 ml-1">
                Password
              </label>
              <input
                name="password"
                type="password"
                required
                className="bg-slate-50 border-2 border-slate-50 focus:border-blue-900 outline-none p-3 font-bold rounded-xl"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-900 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 mt-4 hover:bg-blue-800"
            >
              <Lock size={18} /> Access System
            </button>
          </form>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <nav className="bg-blue-900 text-white p-4 px-8 flex justify-between items-center sticky top-0 z-50 shadow-xl">
        <div className="flex items-center gap-3">
          <div
            className="bg-white text-blue-900 px-2 py-1 rounded font-black text-xs cursor-pointer"
            onClick={() => setView("dashboard")}
          >
            SRMO
          </div>
          <h1 className="font-bold text-sm hidden md:block uppercase tracking-widest">
            {ORG_NAME}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          {view !== "dashboard" && (
            <button
              onClick={saveFullProject}
              className="bg-green-500 hover:bg-green-600 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest shadow-lg transition"
            >
              Save to Database
            </button>
          )}
          <button
            onClick={() => setUser(null)}
            className="p-2 hover:bg-white/10 rounded-full transition"
          >
            <LogOut size={20} />
          </button>
        </div>
      </nav>

      {view === "dashboard" ? (
        <main className="max-w-7xl mx-auto w-full p-8">
          <div className="flex justify-between items-end mb-8 border-b pb-6">
            <div>
              <h2 className="text-3xl font-black text-slate-800 tracking-tighter">
                Budget Control Center
              </h2>
              <p className="text-slate-500 font-medium italic">
                Connected to Hostinger MySQL Database
              </p>
            </div>
            <button
              onClick={() => {
                setDetails({
                  donor: "",
                  title: "",
                  code: "",
                  startDate: "",
                  endDate: "",
                  status: "Pending",
                });
                setItems([]);
                setActiveProject(null);
                setView("create");
              }}
              className="bg-blue-900 text-white px-6 py-3 rounded-2xl font-black uppercase text-xs tracking-widest flex items-center gap-2 hover:scale-105 transition"
            >
              <PlusCircle size={16} /> Create Project
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <StatCard
              title="Portfolio Value"
              val={stats.total}
              color="text-slate-900"
            />
            <StatCard
              title="Approved Funding"
              val={stats.approved}
              color="text-green-600"
            />
            <StatCard
              title="Awaiting Review"
              val={stats.pending}
              color="text-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-[2rem] border shadow-sm h-80 flex flex-col">
              <h3 className="text-[10px] font-black uppercase text-slate-400 mb-6 tracking-widest text-center">
                Funding Status Chart
              </h3>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[10, 10, 0, 0]}>
                    {chartData.map((e, i) => (
                      <Cell key={i} fill={e.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-8 rounded-[2rem] border shadow-sm max-h-[400px] overflow-y-auto">
              <h3 className="text-[10px] font-black uppercase text-slate-400 mb-6 tracking-widest border-b pb-2">
                Central Ledger
              </h3>
              {loading ? (
                <p className="text-center py-10 font-bold animate-pulse text-blue-900">
                  Syncing with server...
                </p>
              ) : (
                <div className="space-y-3">
                  {projects.map((p) => (
                    <div
                      key={p.id}
                      className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-transparent hover:border-blue-200 transition group"
                    >
                      <div>
                        <p className="font-bold text-slate-800">{p.title}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          {p.code} • {p.donor}
                        </p>
                      </div>
                      <div className="flex gap-2 items-center">
                        <p className="font-black text-slate-800 mr-4 text-sm">
                          ${p.totalCost.toLocaleString()}
                        </p>
                        <button
                          onClick={() => {
                            setActiveProject(p);
                            setDetails(p);
                            setItems(p.items);
                            setIsAutoOverhead(p.isAutoOverhead ?? true);
                            setOverheadPercentage(p.overheadPercentage ?? 7);
                            setView("edit");
                          }}
                          className="bg-white p-2 rounded-lg shadow-sm text-blue-600 hover:bg-blue-600 hover:text-white transition"
                        >
                          <Edit3 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      ) : (
        <div className="max-w-7xl mx-auto w-full p-8 grid grid-cols-12 gap-8">
          {/* Meta Inputs */}
          <div className="col-span-12 bg-white p-8 rounded-[2rem] shadow-sm border grid grid-cols-1 md:grid-cols-6 gap-6">
            <EditorInput
              label="Project Title"
              val={details.title}
              set={(v) => setDetails({ ...details, title: v })}
            />
            <EditorInput
              label="Donor"
              val={details.donor}
              set={(v) => setDetails({ ...details, donor: v })}
            />
            <EditorInput
              label="Project Code"
              val={details.code}
              set={(v) => setDetails({ ...details, code: v })}
            />
            <EditorInput
              label="Start Date"
              type="date"
              val={details.startDate}
              set={(v) => setDetails({ ...details, startDate: v })}
            />
            <EditorInput
              label="End Date"
              type="date"
              val={details.endDate}
              set={(v) => setDetails({ ...details, endDate: v })}
            />
            <div className="flex flex-col">
              <label className="text-[9px] font-black uppercase text-slate-400 mb-1 ml-1">
                Status
              </label>
              <select
                value={details.status}
                onChange={(e) =>
                  setDetails({ ...details, status: e.target.value })
                }
                className="bg-slate-50 p-3 rounded-xl font-bold border-2 border-slate-50 outline-none transition focus:border-blue-900"
              >
                <option>Pending</option>
                <option>Approved</option>
                <option>Revised</option>
              </select>
            </div>
          </div>

          {/* Sidebar Tabs */}
          <div className="col-span-3 space-y-2">
            {DEFAULT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveTab(cat)}
                className={`w-full text-left p-4 rounded-2xl text-[9px] font-black uppercase tracking-widest transition-all ${
                  activeTab === cat
                    ? "bg-blue-900 text-white shadow-xl translate-x-3"
                    : "bg-white text-slate-500 hover:bg-blue-50"
                }`}
              >
                {cat}
              </button>
            ))}
            <div className="mt-8 bg-slate-900 text-white p-6 rounded-3xl shadow-xl border-t-4 border-blue-500">
              <p className="text-[10px] uppercase font-black opacity-50 mb-1 tracking-widest text-center">
                Grand Total
              </p>
              <p className="text-3xl font-black tracking-tighter text-center">
                $
                {totalBudgetCost.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </p>
            </div>
          </div>

          {/* Main Editor Content */}
          <div className="col-span-9 bg-white rounded-[2rem] shadow-sm border p-8">
            <div className="flex justify-between items-center mb-8 border-b pb-4">
              <h2 className="text-xl font-black text-blue-900 uppercase tracking-tighter">
                {activeTab}
              </h2>
              <button
                onClick={() => {
                  const opt = {
                    margin: 0.5,
                    filename: `${details.code}.pdf`,
                    html2canvas: { scale: 2 },
                    jsPDF: { unit: "in", format: "letter" },
                  };
                  html2pdf().set(opt).from(printRef.current).save();
                }}
                className="text-[9px] font-black uppercase tracking-widest flex items-center gap-2 bg-slate-100 px-4 py-2 rounded-xl hover:bg-slate-200 transition"
              >
                <FileText size={14} /> Generate PDF
              </button>
            </div>

            {activeTab === "Admin/Overhead cost" ? (
              <div className="bg-blue-50/50 p-6 rounded-2xl mb-8 border border-blue-100">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-bold text-blue-900 uppercase text-xs tracking-widest">
                    Calculation Method
                  </h3>
                  <div className="flex bg-white p-1 rounded-xl border">
                    <button
                      onClick={() => setIsAutoOverhead(true)}
                      className={`px-4 py-2 rounded-lg text-xs font-black uppercase transition ${
                        isAutoOverhead
                          ? "bg-blue-900 text-white shadow-md"
                          : "text-slate-400"
                      }`}
                    >
                      Automatic (%)
                    </button>
                    <button
                      onClick={() => setIsAutoOverhead(false)}
                      className={`px-4 py-2 rounded-lg text-xs font-black uppercase transition ${
                        !isAutoOverhead
                          ? "bg-blue-900 text-white shadow-md"
                          : "text-slate-400"
                      }`}
                    >
                      Manual Fixed
                    </button>
                  </div>
                </div>

                {isAutoOverhead && (
                  <div className="flex items-center gap-8 bg-white p-6 rounded-2xl shadow-sm border border-blue-100">
                    <div className="flex-1 border-r pr-8 border-slate-100">
                      <label className="text-[10px] font-black uppercase text-blue-800">
                        Set Overhead Percentage
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          className="w-full border-b-4 border-blue-900 p-2 text-3xl font-black outline-none bg-transparent"
                          value={overheadPercentage}
                          onChange={(e) =>
                            setOverheadPercentage(e.target.value)
                          }
                        />
                        <span className="text-3xl font-black text-blue-900">
                          %
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 text-right">
                      <p className="text-[9px] font-black uppercase text-slate-400">
                        Project Subtotal (Direct Costs)
                      </p>
                      <p className="text-xl font-bold text-slate-600">
                        ${directCostsTotal.toLocaleString()}
                      </p>
                      <div className="mt-4 p-3 bg-blue-900 rounded-xl inline-block">
                        <p className="text-[9px] font-black uppercase text-white/50 mb-1">
                          Calculated Admin Fee
                        </p>
                        <p className="text-2xl font-black text-white">
                          $
                          {calculatedOverhead.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {/* Entry Form */}
            {(!isAutoOverhead || activeTab !== "Admin/Overhead cost") && (
              <div className="grid grid-cols-4 gap-4 mb-8 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <div className="col-span-4 grid grid-cols-4 gap-4">
                  <div className="col-span-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-1">
                      Description
                    </label>
                    <input
                      className="w-full border-2 border-white p-3 rounded-xl mt-1 outline-none shadow-sm font-bold"
                      value={formItem.name}
                      onChange={(e) =>
                        setFormItem({ ...formItem, name: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-1">
                      Multiplier
                    </label>
                    <input
                      className="w-full border-2 border-white p-3 rounded-xl mt-1 outline-none shadow-sm font-bold"
                      value={formItem.unit}
                      onChange={(e) =>
                        setFormItem({ ...formItem, unit: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-1">
                      Qty
                    </label>
                    <input
                      type="number"
                      className="w-full border-2 border-white p-3 rounded-xl mt-1 outline-none shadow-sm font-bold"
                      value={formItem.qty}
                      onChange={(e) =>
                        setFormItem({ ...formItem, qty: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="col-span-4 flex items-center justify-between border-t border-slate-200 pt-4 mt-2">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-1">
                      Unit Cost ($)
                    </label>
                    <input
                      type="number"
                      className="border-2 border-white p-3 rounded-xl outline-none shadow-sm ml-4 font-bold"
                      value={formItem.cost}
                      onChange={(e) =>
                        setFormItem({ ...formItem, cost: e.target.value })
                      }
                    />
                  </div>
                  <div className="flex items-center gap-6">
                    <p className="text-[10px] font-black uppercase text-blue-900">
                      Total:{" "}
                      <span className="text-2xl ml-2 font-black">
                        ${currentItemTotal.toLocaleString()}
                      </span>
                    </p>
                    <button
                      onClick={addItem}
                      className="bg-blue-900 text-white px-8 py-3 rounded-xl font-black uppercase text-[10px] shadow-lg tracking-widest hover:bg-blue-800 active:scale-95 transition"
                    >
                      Add Item
                    </button>
                  </div>
                </div>
              </div>
            )}

            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-400 font-black uppercase border-b text-[9px] tracking-widest">
                  <th className="text-left py-4">Description</th>
                  <th className="text-center">Multiplier</th>
                  <th className="text-center">Qty</th>
                  <th className="text-right">Total Cost</th>
                  <th className="text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {items
                  .filter((i) => i.category === activeTab)
                  .map((it) => (
                    <tr
                      key={it.id}
                      className="hover:bg-slate-50 transition group"
                    >
                      <td className="py-4 font-bold text-slate-700">
                        {it.name}
                      </td>
                      <td className="text-center text-slate-400 font-black uppercase">
                        {it.unit}
                      </td>
                      <td className="text-center font-bold">{it.qty}</td>
                      <td className="text-right font-black text-slate-800">
                        ${it.total.toLocaleString()}
                      </td>
                      <td className="text-right">
                        <button
                          onClick={() =>
                            setItems(items.filter((x) => x.id !== it.id))
                          }
                          className="text-red-300 hover:text-red-600 transition p-2"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PDF HIDDEN TEMPLATE */}
      <div className="hidden">
        <div
          ref={printRef}
          className="p-12 text-slate-900 bg-white min-h-[11in]"
        >
          <div className="flex justify-between items-start border-b-8 border-blue-900 pb-8 mb-8">
            <div>
              <h1 className="text-3xl font-black text-blue-900 leading-none uppercase tracking-tighter">
                {ORG_NAME}
              </h1>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-700 mt-2">
                Official Financial Budget Report
              </p>
            </div>
            <img
              src={LOGO_URL}
              alt="Logo"
              className="h-14 grayscale opacity-80"
            />
          </div>
          <div className="grid grid-cols-2 gap-12 mb-12 bg-slate-50 p-8 rounded-[2rem]">
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">
                Project Identification
              </p>
              <h2 className="text-2xl font-bold">{details.title}</h2>
              <p className="text-blue-700 font-black text-sm tracking-widest">
                {details.code}
              </p>
              <p className="mt-2 text-[10px] font-bold uppercase inline-block bg-white px-2 py-1 rounded shadow-sm border tracking-widest">
                {details.status}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">
                Project Summary
              </p>
              <p className="font-black text-slate-800 uppercase text-xs mb-1">
                {details.donor}
              </p>
              <p className="text-xs text-slate-500">
                {details.startDate} - {details.endDate}
              </p>
              <div className="mt-4 bg-blue-900 text-white p-3 rounded-xl inline-block">
                <p className="text-[8px] opacity-60 uppercase mb-1">
                  Budget Total
                </p>
                <p className="text-3xl font-black">
                  $
                  {totalBudgetCost.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>
          </div>
          <table className="w-full text-[10px] border-collapse">
            <thead>
              <tr className="bg-slate-100 border-y-2 border-slate-200 uppercase font-black tracking-widest text-[8px] text-slate-500">
                <th className="p-4 text-left w-1/2">
                  Category & Detailed Description
                </th>
                <th className="p-4 text-center">Unit</th>
                <th className="p-4 text-center">Qty</th>
                <th className="p-4 text-right">Total Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} className="border-b border-slate-100">
                  <td className="p-4">
                    <span className="text-[8px] font-black text-blue-800 uppercase block mb-1 tracking-tighter">
                      {it.category}
                    </span>
                    {it.name}
                  </td>
                  <td className="p-4 text-center text-slate-400 font-bold uppercase">
                    {it.unit}
                  </td>
                  <td className="p-4 text-center font-bold">{it.qty}</td>
                  <td className="p-4 text-right font-black text-blue-900">
                    ${it.total.toLocaleString()}
                  </td>
                </tr>
              ))}
              {isAutoOverhead && (
                <tr className="bg-blue-50/50">
                  <td className="p-4 font-bold">
                    <span className="text-[8px] font-black text-blue-800 uppercase block mb-1">
                      Admin/Overhead cost
                    </span>
                    Automatic Percentage Allocation ({overheadPercentage}%)
                  </td>
                  <td className="p-4 text-center">-</td>
                  <td className="p-4 text-center">-</td>
                  <td className="p-4 text-right font-black text-blue-900">
                    ${calculatedOverhead.toLocaleString()}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <div className="mt-20 flex justify-end items-center gap-8">
            <div className="text-right opacity-40">
              <p className="text-[8px] uppercase font-black">
                Generated by SRMO Budget Control
              </p>
              <p className="text-[8px] uppercase font-black tracking-widest">
                Reference: {details.code}
              </p>
            </div>
            <div className="w-80 bg-blue-900 text-white p-10 rounded-l-[4rem] shadow-2xl">
              <p className="text-[10px] font-black uppercase opacity-60 text-right mb-2 tracking-widest">
                Grand Total Project Budget
              </p>
              <p className="text-5xl font-black text-right tracking-tighter leading-none">
                $
                {totalBudgetCost.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const StatCard = ({ title, val, color }) => (
  <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col justify-center hover:shadow-lg transition cursor-default">
    <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-2 border-b pb-1 inline-block">
      {title}
    </p>
    <p className={`text-3xl font-black ${color} tracking-tighter`}>
      ${val.toLocaleString()}
    </p>
  </div>
);

const EditorInput = ({ label, val, set, type = "text" }) => (
  <div className="flex flex-col">
    <label className="text-[9px] font-black text-slate-400 uppercase mb-1 ml-1 tracking-widest">
      {label}
    </label>
    <input
      type={type}
      value={val}
      onChange={(e) => set(e.target.value)}
      className="bg-slate-50 border-2 border-slate-50 focus:border-blue-900 outline-none p-3 font-bold text-slate-700 transition rounded-xl shadow-inner"
    />
  </div>
);
