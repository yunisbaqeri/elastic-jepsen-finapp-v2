import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import html2pdf from "html2pdf.js";

const BudgetApp = () => {
  // --- STATE MANAGEMENT ---
  const [step, setStep] = useState(1);

  // Project Metadata
  const [details, setDetails] = useState({
    donor: "",
    title: "",
    code: "",
    period: "",
  });

  // Default Categories (Point 4)
  const [categories, setCategories] = useState([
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
  ]);

  // Budget Items List
  const [items, setItems] = useState([]);

  // Form Input State
  const [formData, setFormData] = useState({
    category: "",
    name: "",
    unit: "",
    qty: "",
    cost: "",
  });

  // Ref for PDF printing
  const printRef = useRef();

  // --- HANDLERS ---

  const handleDetailChange = (e) => {
    setDetails({ ...details, [e.target.name]: e.target.value });
  };

  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Handle Category Selection (including "Add New")
  const handleCategoryChange = (e) => {
    const value = e.target.value;
    if (value === "ADD_NEW") {
      const newCat = prompt("Enter name for new Category/Activity:");
      if (newCat && newCat.trim() !== "") {
        setCategories([...categories, newCat.trim()]);
        setFormData({ ...formData, category: newCat.trim() });
      }
    } else {
      setFormData({ ...formData, category: value });
    }
  };

  const addItem = () => {
    if (!formData.category || !formData.name) {
      alert("Please select a category and enter a description.");
      return;
    }

    const qty = parseFloat(formData.qty) || 0;
    const cost = parseFloat(formData.cost) || 0;

    const newItem = {
      id: Date.now(),
      category: formData.category,
      name: formData.name,
      unit: formData.unit,
      qty: qty,
      cost: cost,
      total: qty * cost,
    };

    setItems([...items, newItem]);

    // Reset form but keep category for convenience? Or clear all. Let's clear inputs.
    setFormData({ ...formData, name: "", unit: "", qty: "", cost: "" });
  };

  const removeItem = (id) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const calculateGrandTotal = () => {
    return items.reduce((acc, curr) => acc + curr.total, 0);
  };

  // --- EXPORT FUNCTIONS ---

  const exportToExcel = () => {
    const grandTotal = calculateGrandTotal();

    // 1. Format Data for Professional Layout
    let data = [];

    // Header Info
    data.push(["Project Budget Report"]);
    data.push([""]);
    data.push(["Donor:", details.donor]);
    data.push(["Project Title:", details.title]);
    data.push(["Project Code:", details.code]);
    data.push(["Period:", details.period]);
    data.push([""]);

    // Table Headers
    data.push([
      "Category",
      "Description",
      "Unit",
      "Qty",
      "Unit Cost",
      "Total Cost",
    ]);

    // Sort items by Category order
    const sortedItems = [...items].sort(
      (a, b) => categories.indexOf(a.category) - categories.indexOf(b.category)
    );

    sortedItems.forEach((item) => {
      data.push([
        item.category,
        item.name,
        item.unit,
        item.qty,
        item.cost,
        item.total,
      ]);
    });

    // Footer
    data.push(["", "", "", "", "GRAND TOTAL", grandTotal]);

    // 2. Create Sheet
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Budget");

    // 3. Save
    XLSX.writeFile(wb, `${details.code || "Budget"}.xlsx`);
  };

  const exportToPDF = () => {
    const element = printRef.current;
    const opt = {
      margin: 0.5,
      filename: `${details.code || "Budget"}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: "in", format: "letter", orientation: "portrait" },
    };
    html2pdf().set(opt).from(element).save();
  };

  // --- RENDER HELPERS ---

  // Sort items for Preview
  const getSortedItems = () => {
    return [...items].sort(
      (a, b) => categories.indexOf(a.category) - categories.indexOf(b.category)
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8 font-sans">
      <div className="max-w-5xl mx-auto bg-white shadow-xl rounded-lg overflow-hidden">
        {/* Header */}
        <div className="bg-slate-800 text-white p-6">
          <h1 className="text-2xl font-bold">Project Budget Builder</h1>
        </div>

        {/* STEP 1: PROJECT DETAILS */}
        {step === 1 && (
          <div className="p-8">
            <h2 className="text-xl font-semibold mb-6 border-b pb-2">
              Step 1: Project Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Donor Name
                </label>
                <input
                  name="donor"
                  value={details.donor}
                  onChange={handleDetailChange}
                  className="border border-gray-300 rounded px-3 py-2 w-full focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. Global Fund"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Project Title
                </label>
                <input
                  name="title"
                  value={details.title}
                  onChange={handleDetailChange}
                  className="border border-gray-300 rounded px-3 py-2 w-full focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. Community Support Initiative"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Project Code
                </label>
                <input
                  name="code"
                  value={details.code}
                  onChange={handleDetailChange}
                  className="border border-gray-300 rounded px-3 py-2 w-full focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. PRJ-2024-001"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Period</label>
                <input
                  name="period"
                  value={details.period}
                  onChange={handleDetailChange}
                  className="border border-gray-300 rounded px-3 py-2 w-full focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. Jan 2024 - Dec 2024"
                />
              </div>
            </div>
            <div className="mt-8 text-right">
              <button
                onClick={() => {
                  if (!details.title)
                    return alert("Please enter a project title");
                  setStep(2);
                }}
                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition font-medium"
              >
                Next: Add Activities &raquo;
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: BUDGET ENTRY */}
        {step === 2 && (
          <div className="p-8">
            <div className="flex justify-between items-center mb-6 border-b pb-2">
              <h2 className="text-xl font-semibold">
                Step 2: Budget Activities
              </h2>
              <div className="text-sm text-gray-500 font-medium">
                {details.title} | {details.code}
              </div>
            </div>

            {/* Input Form */}
            <div className="bg-gray-50 p-6 rounded-lg border mb-8 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                {/* Category */}
                <div className="md:col-span-3">
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                    Category / Activity
                  </label>
                  <select
                    value={formData.category}
                    onChange={handleCategoryChange}
                    className="border border-gray-300 rounded px-3 py-2 w-full focus:outline-none"
                  >
                    <option value="" disabled>
                      Select Activity...
                    </option>
                    {categories.map((cat, idx) => (
                      <option key={idx} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="ADD_NEW" className="text-blue-600 font-bold">
                      + Add New Category...
                    </option>
                  </select>
                </div>

                {/* Name */}
                <div className="md:col-span-3">
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                    Item / Staff Name
                  </label>
                  <input
                    name="name"
                    value={formData.name}
                    onChange={handleFormChange}
                    type="text"
                    className="border border-gray-300 rounded px-3 py-2 w-full focus:outline-none"
                    placeholder="e.g. Staff Member 1"
                  />
                </div>

                {/* Unit */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                    Unit
                  </label>
                  <input
                    name="unit"
                    value={formData.unit}
                    onChange={handleFormChange}
                    type="text"
                    className="border border-gray-300 rounded px-3 py-2 w-full focus:outline-none"
                    placeholder="Month/Pcs"
                  />
                </div>

                {/* Qty */}
                <div className="md:col-span-1">
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                    Qty
                  </label>
                  <input
                    name="qty"
                    value={formData.qty}
                    onChange={handleFormChange}
                    type="number"
                    className="border border-gray-300 rounded px-3 py-2 w-full focus:outline-none"
                    placeholder="0"
                  />
                </div>

                {/* Cost (Hidden in List) */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                    Unit Cost ($)
                  </label>
                  <input
                    name="cost"
                    value={formData.cost}
                    onChange={handleFormChange}
                    type="number"
                    className="border border-gray-300 rounded px-3 py-2 w-full focus:outline-none"
                    placeholder="0.00"
                  />
                </div>

                {/* Add Button */}
                <div className="md:col-span-1">
                  <button
                    onClick={addItem}
                    className="bg-blue-600 text-white py-2 rounded w-full hover:bg-blue-700 font-bold text-xl"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Working List (Costs Hidden) */}
            <h3 className="font-bold text-gray-700 mb-3">
              Added Items (Costs Hidden)
            </h3>
            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full border-collapse">
                <thead className="bg-gray-100 text-gray-600 text-xs uppercase">
                  <tr>
                    <th className="p-3 text-left w-1/4">Category</th>
                    <th className="p-3 text-left w-1/3">Item Description</th>
                    <th className="p-3 text-center">Unit</th>
                    <th className="p-3 text-center">Qty</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-4 text-center text-gray-500">
                        No items added yet.
                      </td>
                    </tr>
                  ) : (
                    // Show newest first
                    [...items].reverse().map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="p-3 text-sm font-semibold text-gray-700">
                          {item.category}
                        </td>
                        <td className="p-3 text-sm">{item.name}</td>
                        <td className="p-3 text-center text-sm">{item.unit}</td>
                        <td className="p-3 text-center text-sm">{item.qty}</td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => removeItem(item.id)}
                            className="text-red-500 hover:text-red-700 text-xs font-bold"
                          >
                            REMOVE
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-8 flex justify-between">
              <button
                onClick={() => setStep(1)}
                className="text-gray-500 underline hover:text-gray-700"
              >
                Edit Project Details
              </button>
              <button
                onClick={() => setStep(3)}
                className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 transition font-medium"
              >
                Finish & Preview &raquo;
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: PREVIEW & EXPORT */}
        {step === 3 && (
          <div className="p-8 bg-gray-50">
            {/* Toolbar */}
            <div className="flex justify-between items-center mb-6">
              <button
                onClick={() => setStep(2)}
                className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
              >
                &laquo; Back to Editing
              </button>
              <div className="space-x-3">
                <button
                  onClick={exportToExcel}
                  className="bg-green-700 text-white px-4 py-2 rounded hover:bg-green-800 shadow"
                >
                  Export Excel
                </button>
                <button
                  onClick={exportToPDF}
                  className="bg-red-700 text-white px-4 py-2 rounded hover:bg-red-800 shadow"
                >
                  Print / PDF
                </button>
              </div>
            </div>

            {/* PREVIEW DOCUMENT (Target for PDF) */}
            <div
              ref={printRef}
              className="bg-white p-10 border shadow-md max-w-4xl mx-auto"
            >
              {/* Doc Header */}
              <div className="mb-8 border-b-2 border-gray-800 pb-4">
                <h2 className="text-3xl font-bold uppercase tracking-wide text-gray-800 mb-6">
                  Budget Proposal
                </h2>
                <div className="grid grid-cols-2 gap-x-12 gap-y-3 text-sm">
                  <div>
                    <span className="font-bold text-gray-600 block">
                      Donor:
                    </span>{" "}
                    {details.donor}
                  </div>
                  <div>
                    <span className="font-bold text-gray-600 block">
                      Project Code:
                    </span>{" "}
                    {details.code}
                  </div>
                  <div>
                    <span className="font-bold text-gray-600 block">
                      Project Title:
                    </span>{" "}
                    {details.title}
                  </div>
                  <div>
                    <span className="font-bold text-gray-600 block">
                      Period:
                    </span>{" "}
                    {details.period}
                  </div>
                </div>
              </div>

              {/* Doc Table */}
              <table className="w-full text-sm border-collapse border border-gray-300">
                <thead className="bg-gray-200 text-gray-800">
                  <tr>
                    <th className="border border-gray-300 p-2 text-left">
                      Category / Activity
                    </th>
                    <th className="border border-gray-300 p-2 text-left">
                      Description
                    </th>
                    <th className="border border-gray-300 p-2 text-center">
                      Unit
                    </th>
                    <th className="border border-gray-300 p-2 text-center">
                      Qty
                    </th>
                    <th className="border border-gray-300 p-2 text-right">
                      Unit Cost
                    </th>
                    <th className="border border-gray-300 p-2 text-right">
                      Total Cost
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {getSortedItems().map((item) => (
                    <tr key={item.id}>
                      <td className="border border-gray-300 p-2 font-medium bg-gray-50">
                        {item.category}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {item.name}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.unit}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.qty}
                      </td>
                      <td className="border border-gray-300 p-2 text-right">
                        {item.cost.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="border border-gray-300 p-2 text-right font-bold">
                        {item.total.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-800 text-white font-bold">
                  <tr>
                    <td colSpan="5" className="p-3 text-right">
                      GRAND TOTAL:
                    </td>
                    <td className="p-3 text-right">
                      $
                      {calculateGrandTotal().toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BudgetApp;
