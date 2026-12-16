// src/components/AdminCorporateActionsClient.jsx
"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AdminSidebar from "./AdminSidebar";
import UserProfileDropdown from "./UserProfileDropdown";
import {
  Save,
  Plus,
  Trash2,
  Loader2,
  CheckCircle,
  Edit2,
  X,
  RefreshCw,
  Menu,
  ChevronUp,
  ChevronDown,
  Search,
  Upload,
} from "lucide-react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { parse, format } from "date-fns";

const AdminCorporateActionsClient = () => {
  const router = useRouter();
  const supabase = createClient();

  const [activeTab, setActiveTab] = useState("buyback");
  const [submitLoading, setSubmitLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [existingRecords, setExistingRecords] = useState([]);
  const [editModal, setEditModal] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState({
    key: "company",
    direction: "asc",
  });

  const fileInputRef = useRef(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importErrors, setImportErrors] = useState([]);

  const parseDate = (value) => {
    if (!value) return null;
    const formats = ["yyyy-MM-dd", "dd/MM/yyyy", "dd-MM-yyyy", "dd-MMM-yyyy", "dd MMM yyyy"];
    for (const f of formats) {
      const parsed = parse(value, f, new Date());
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return null;
  };

  const formatDate = (date) => {
    if (!date) return null;
    return format(date, "yyyy-MM-dd");
  };

  const formatDateOnly = (dateValue) => {
    if (!dateValue) return "";
    try {
      return format(new Date(dateValue), "dd-MM-yyyy");
    } catch {
      return dateValue;
    }
  };

  const toNumericOrNull = (val) => {
    if (val === null || val === undefined || val === "") return null;
    const cleaned = String(val).replace(/[₹%,\s]/g, "").trim();
    if (!cleaned) return null;
    const num = parseFloat(cleaned);
    return Number.isFinite(num) ? num : null;
  };

  const [data, setData] = useState({
    buyback: [{ company: "", buyback_price: "", cmp: "", premium: "", announcement: "", record: "", ex_date: "", size: "" }],
    dividends: [{ company: "", type: "Final Dividend", percentage: "", dividend_share: "", announcement: "", record: "", ex_date: "", payment_date: "" }],
    rights: [{ company: "", ratio: "", rights_price: "", market_price: "", discount: "", announcement: "", record: "", ex_date: "" }],
    bonus: [{ company: "", ratio: "", announcement: "", record: "", ex_date: "" }],
    splits: [{ company: "", ratio: "", old_fv: "", new_fv: "", announcement: "", record: "", ex_date: "" }],
    other: [{ company: "", action_type: "", key_detail: "", announcement: "", record: "", ex_date: "", status: "Completed" }],
  });

  const tabs = [
    { id: "buyback", label: "Buyback", dbType: "buyback" },
    { id: "dividends", label: "Dividends", dbType: "dividend" },
    { id: "rights", label: "Rights Issue", dbType: "rights" },
    { id: "bonus", label: "Bonus Issue", dbType: "bonus" },
    { id: "splits", label: "Stock Split", dbType: "split" },
    { id: "other", label: "Other Actions", dbType: "other" },
  ];

  const currentTabConfig = tabs.find((t) => t.id === activeTab);
  const currentData = data[activeTab];
  const setCurrentData = (newData) => setData((prev) => ({ ...prev, [activeTab]: newData }));

  const otherActionTypes = [
    "Merger", "Demerger", "Takeover / Acquisition", "Open Offer", "Delisting",
    "OFS", "QIP", "Preferential Allotment", "Warrants Issue", "ESOP Allotment",
    "AGM", "EGM", "Board Meeting", "Postal Ballot", "E-Voting",
    "Promoter Stake Increase", "Promoter Stake Sale", "Pledge Release",
    "FPO", "Bond Issue", "NCD Issue", "Insolvency Resolution", "CIRP Process",
    "Subsidiary Incorporation", "Joint Venture", "Change of Company Name",
    "IPO Listing", "Change in Director", "CEO Appointment", "Auditor Appointment",
    "Regulatory Action", "Trading Suspension", "Revocation of Suspension",
    "Distribution", "Unit Split"
  ];

  const fetchRecords = async () => {
    setFetchLoading(true);
    try {
      const { data: records, error } = await supabase
        .from("corporate_actions")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setExistingRecords(records || []);
    } catch (err) {
      console.error("Error fetching records:", err);
    } finally {
      setFetchLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  // Reset search + sort when the tab changes
  useEffect(() => {
    setSearchQuery("");
    setSortConfig({ key: "company", direction: "asc" });
  }, [activeTab]);

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  const getBlankRow = (tabId) => {
    switch (tabId) {
      case "buyback":
        return { company: "", buyback_price: "", cmp: "", premium: "", announcement: "", record: "", ex_date: "", size: "" };
      case "dividends":
        return { company: "", type: "Final Dividend", percentage: "", dividend_share: "", announcement: "", record: "", ex_date: "", payment_date: "" };
      case "rights":
        return { company: "", ratio: "", rights_price: "", market_price: "", discount: "", announcement: "", record: "", ex_date: "" };
      case "bonus":
        return { company: "", ratio: "", announcement: "", record: "", ex_date: "" };
      case "splits":
        return { company: "", ratio: "", old_fv: "", new_fv: "", announcement: "", record: "", ex_date: "" };
      case "other":
        return { company: "", action_type: "", key_detail: "", announcement: "", record: "", ex_date: "", status: "Completed" };
      default:
        return { company: "" };
    }
  };

  const addNewRow = () => {
    setCurrentData([...currentData, getBlankRow(activeTab)]);
  };

  const removeRow = (index) => {
    if (currentData.length === 1) return;
    setCurrentData(currentData.filter((_, i) => i !== index));
  };

  const handleInputChange = (index, field, value) => {
    const updated = [...currentData];
    updated[index][field] = value;
    setCurrentData(updated);
  };

  // ==================== EXCEL / CSV IMPORT ====================

  const normalizeHeader = (value) =>
    String(value || "")
      .toLowerCase()
      .trim()
      .replace(/[%₹]/g, "")
      .replace(/[^a-z0-9]/g, "");

  const getCell = (row, aliases) => {
    const keys = Object.keys(row);

    for (const alias of aliases) {
      const normalizedAlias = normalizeHeader(alias);
      const matchedKey = keys.find(
        (key) => normalizeHeader(key) === normalizedAlias
      );

      if (matchedKey !== undefined) {
        return row[matchedKey];
      }
    }

    return "";
  };

  const cleanValue = (value) => {
    if (value === null || value === undefined) return "";
    return String(value).trim();
  };

  const parseExcelDate = (value, XLSX) => {
    if (!value) return "";

    // Excel date serial number
    if (typeof value === "number") {
      const date = XLSX.SSF.parse_date_code(value);
      if (!date) return "";

      return `${date.y}-${String(date.m).padStart(2, "0")}-${String(
        date.d
      ).padStart(2, "0")}`;
    }

    // Excel may return an actual Date object
    if (value instanceof Date && !isNaN(value.getTime())) {
      return format(value, "yyyy-MM-dd");
    }

    const text = String(value).trim();
    if (!text) return "";

    // ISO date
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      const parsed = new Date(`${text}T00:00:00`);
      return !isNaN(parsed.getTime()) ? text : "";
    }

    const parsed = parseDate(text);
    return parsed ? format(parsed, "yyyy-MM-dd") : "";
  };

  const cleanNumericInput = (value) => {
    if (value === null || value === undefined || value === "") return "";
    const cleaned = String(value).replace(/[₹,\s]/g, "").replace(/%$/, "").trim();
    const num = Number(cleaned);
    return Number.isFinite(num) ? String(num) : "";
  };

  // Maps an Excel/CSV row directly into the form's row state shape so the user can edit inline
  const parseRowToFormState = (row, XLSX) => {
    const company = cleanValue(
      getCell(row, ["Company", "Company Name", "Stock", "Name", "CompanyName"])
    );

    const announcement = parseExcelDate(
      getCell(row, ["Announcement", "Announcement Date", "AnnouncementDate"]),
      XLSX
    );

    const record = parseExcelDate(
      getCell(row, ["Record Date", "Record", "RecordDate"]),
      XLSX
    );

    const ex_date = parseExcelDate(
      getCell(row, ["Ex Date", "Ex-Date", "ExDate"]),
      XLSX
    );

    const paymentDateValue = getCell(row, ["Payment Date", "PaymentDate"]);
    const payment_date =
      typeof paymentDateValue === "number"
        ? parseExcelDate(paymentDateValue, XLSX)
        : paymentDateValue instanceof Date && !isNaN(paymentDateValue.getTime())
        ? format(paymentDateValue, "yyyy-MM-dd")
        : cleanValue(paymentDateValue);

    const ratio = cleanValue(
      getCell(row, ["Ratio", "Bonus Ratio", "Split Ratio", "Rights Ratio"])
    );

    const percentage = cleanValue(
      getCell(row, ["Percentage", "Yield", "Yield %", "Dividend Percentage"])
    );

    switch (activeTab) {
      case "buyback":
        return {
          company,
          buyback_price: cleanNumericInput(
            getCell(row, ["Buyback Price", "BuybackPrice", "Price"])
          ),
          cmp: cleanNumericInput(
            getCell(row, ["CMP", "Market Price", "Current Price"])
          ),
          premium: cleanNumericInput(getCell(row, ["Premium", "Premium %"])),
          size: cleanValue(getCell(row, ["Size", "Buyback Size", "Issue Size"])),
          announcement,
          record,
          ex_date,
        };

      case "dividends":
        return {
          company,
          type:
            cleanValue(getCell(row, ["Type", "Dividend Type"])) ||
            "Final Dividend",
          percentage,
          dividend_share: cleanNumericInput(
            getCell(row, [
              "Dividend Share",
              "Dividend Per Share",
              "Dividend/Share",
              "DPS",
            ])
          ),
          announcement,
          record,
          ex_date,
          payment_date,
        };

      case "rights":
        return {
          company,
          ratio,
          rights_price: cleanNumericInput(
            getCell(row, ["Rights Price", "Issue Price", "Subscription Price"])
          ),
          market_price: cleanNumericInput(
            getCell(row, ["Market Price", "CMP", "Current Price"])
          ),
          discount: cleanNumericInput(getCell(row, ["Discount", "Discount %"])),
          announcement,
          record,
          ex_date,
        };

      case "bonus":
        return {
          company,
          ratio,
          announcement,
          record,
          ex_date,
        };

      case "splits":
        return {
          company,
          ratio,
          old_fv: cleanNumericInput(
            getCell(row, ["Old FV", "Old Face Value", "Old FaceValue"])
          ),
          new_fv: cleanNumericInput(
            getCell(row, ["New FV", "New Face Value", "New FaceValue"])
          ),
          announcement,
          record,
          ex_date,
        };

      case "other":
        return {
          company,
          action_type: cleanValue(
            getCell(row, ["Action Type", "Category", "Type"])
          ),
          key_detail: cleanValue(
            getCell(row, ["Key Detail", "Details", "Description"])
          ),
          status: cleanValue(getCell(row, ["Status"])) || "Completed",
          announcement,
          record,
          ex_date,
        };

      default:
        return { company };
    }
  };

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportLoading(true);
    setImportErrors([]);

    try {
      const XLSX = await import("xlsx");

      const buffer = await file.arrayBuffer();

      const workbook = XLSX.read(buffer, {
        type: "array",
        cellDates: true,
      });

      const sheetName = workbook.SheetNames[0];

      if (!sheetName) {
        throw new Error("The uploaded file contains no worksheet.");
      }

      const worksheet = workbook.Sheets[sheetName];

      const rows = XLSX.utils.sheet_to_json(worksheet, {
        defval: "",
        raw: true,
      });

      if (!rows.length) {
        throw new Error("No records found in the uploaded file.");
      }

      const existingCompaniesInDb = new Set(
        existingRecords
          .filter((record) => record.action_type === currentTabConfig.dbType)
          .map((record) => record.company?.trim().toLowerCase())
      );

      const warnings = [];
      const extractedRows = [];
      const seenInFile = new Set();

      rows.forEach((rawRow, index) => {
        // Skip completely blank lines
        const hasAnyValue = Object.values(rawRow).some(
          (val) => val !== null && val !== undefined && String(val).trim() !== ""
        );
        if (!hasAnyValue) return;

        const rowNum = index + 2;
        const formRow = parseRowToFormState(rawRow, XLSX);

        if (!formRow.company) {
          warnings.push(`Row ${rowNum}: Company name is missing (row skipped).`);
          return;
        }

        const normalizedCompany = formRow.company.toLowerCase();

        if (seenInFile.has(normalizedCompany)) {
          warnings.push(
            `Row ${rowNum}: Duplicate company "${formRow.company}" in uploaded file.`
          );
        } else {
          seenInFile.add(normalizedCompany);
        }

        if (existingCompaniesInDb.has(normalizedCompany)) {
          warnings.push(
            `Row ${rowNum}: "${formRow.company}" already exists in ${currentTabConfig?.label} database.`
          );
        }

        if (
          ["rights", "bonus", "splits"].includes(activeTab) &&
          !formRow.ratio
        ) {
          warnings.push(`Row ${rowNum}: Ratio is empty for ${formRow.company}.`);
        }

        if (activeTab === "buyback" && !formRow.buyback_price) {
          warnings.push(`Row ${rowNum}: Buyback Price is empty for ${formRow.company}.`);
        }

        if (activeTab === "rights" && !formRow.rights_price) {
          warnings.push(`Row ${rowNum}: Rights Price is empty for ${formRow.company}.`);
        }

        extractedRows.push(formRow);
      });

      if (!extractedRows.length) {
        setImportErrors(warnings);
        alert("No valid records found. Please check your Excel/CSV file.");
        return;
      }

      // Keep any non-empty rows already typed in the form and append the extracted dataset rows
      const existingNonEmptyRows = currentData.filter((row) =>
        Object.entries(row).some(
          ([k, v]) =>
            k !== "type" &&
            k !== "status" &&
            v !== null &&
            v !== undefined &&
            String(v).trim() !== ""
        )
      );

      setCurrentData([...existingNonEmptyRows, ...extractedRows]);
      setImportErrors(warnings);
    } catch (error) {
      console.error("Import error:", error);
      alert("Unable to read file: " + error.message);
    } finally {
      setImportLoading(false);
      event.target.value = "";
    }
  };

  const clearImportNotice = () => {
    setImportErrors([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validEntries = currentData.filter((item) => item.company?.trim());
    if (validEntries.length === 0) return alert("Please fill at least one company name");

    setSubmitLoading(true);
    try {
      const formattedData = validEntries.map((item) => ({
        action_type: currentTabConfig.dbType,
        company: item.company.trim(),
        type: item.type || null,
        ratio_or_percentage: item.ratio || item.percentage || null,
        dividend_share: toNumericOrNull(item.dividend_share),
        rights_price: toNumericOrNull(item.rights_price),
        market_price: toNumericOrNull(item.market_price),
        discount: toNumericOrNull(item.discount),
        buyback_price: toNumericOrNull(item.buyback_price),
        cmp: toNumericOrNull(item.cmp),
        premium: toNumericOrNull(item.premium),
        size: item.size || null,
        key_detail: item.key_detail || null,
        action_type_detail: item.action_type || null,
        announcement: item.announcement && item.announcement.trim() ? formatDate(parseDate(item.announcement)) : null,
        record: item.record && item.record.trim() ? formatDate(parseDate(item.record)) : null,
        ex_date: item.ex_date && item.ex_date.trim() ? formatDate(parseDate(item.ex_date)) : null,
        payment_date: item.payment_date?.trim() || null,
        status: item.status || null,
        old_fv: item.old_fv ? parseInt(item.old_fv, 10) : null,
        new_fv: item.new_fv ? parseInt(item.new_fv, 10) : null,
      }));

      const { error } = await supabase.from("corporate_actions").insert(formattedData);
      if (error) throw error;

      setSuccess(true);
      clearImportNotice();
      fetchRecords();

      setData((prev) => ({ ...prev, [activeTab]: [getBlankRow(activeTab)] }));
      setTimeout(() => setSuccess(false), 2500);
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this corporate action record?")) return;
    const { error } = await supabase.from("corporate_actions").delete().eq("id", id);
    if (error) alert(error.message);
    else fetchRecords();
  };

  const openEdit = (record) => {
    setEditModal({
      ...record,
      ratio: record.ratio_or_percentage,
      percentage: record.ratio_or_percentage,
      action_type: record.action_type_detail,
      dividend_share: record.dividend_share ?? "",
      old_fv: record.old_fv ?? "",
      new_fv: record.new_fv ?? "",
      announcement: formatDateOnly(record.announcement) || "",
      record: formatDateOnly(record.record) || "",
      ex_date: formatDateOnly(record.ex_date) || "",
      payment_date: record.payment_date || "",
    });
  };

  const handleUpdate = async () => {
    if (!editModal) return;
    const { error } = await supabase
      .from("corporate_actions")
      .update({
        company: editModal.company,
        type: editModal.type || null,
        ratio_or_percentage: activeTab === "dividends" ? editModal.percentage : editModal.ratio || null,
        dividend_share: toNumericOrNull(editModal.dividend_share),
        rights_price: toNumericOrNull(editModal.rights_price),
        market_price: toNumericOrNull(editModal.market_price),
        discount: toNumericOrNull(editModal.discount),
        buyback_price: toNumericOrNull(editModal.buyback_price),
        cmp: toNumericOrNull(editModal.cmp),
        premium: toNumericOrNull(editModal.premium),
        size: editModal.size || null,
        key_detail: editModal.key_detail || null,
        action_type_detail: editModal.action_type || null,
        announcement: editModal.announcement && editModal.announcement.trim() ? formatDate(parseDate(editModal.announcement)) : null,
        record: editModal.record && editModal.record.trim() ? formatDate(parseDate(editModal.record)) : null,
        ex_date: editModal.ex_date && editModal.ex_date.trim() ? formatDate(parseDate(editModal.ex_date)) : null,
        payment_date: editModal.payment_date?.trim() || null,
        status: editModal.status || null,
        old_fv: editModal.old_fv ? parseInt(editModal.old_fv, 10) : null,
        new_fv: editModal.new_fv ? parseInt(editModal.new_fv, 10) : null,
      })
      .eq("id", editModal.id);

    if (error) {
      alert(error.message);
    } else {
      setEditModal(null);
      fetchRecords();
    }
  };

  const updateEditModal = (field, value) => {
    setEditModal((prev) => ({ ...prev, [field]: value }));
  };

  // ==================== SORT HELPERS ====================

  const toNumber = (value) => {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  };

  const toDateValue = (value) => {
    if (!value) return null;
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d.getTime();
  };

  const getSortValue = (record, key) => {
    switch (key) {
      case "company":
        return String(record.company || "").toLowerCase();
      case "type":
        return String(record.type || "").toLowerCase();
      case "percentage":
      case "ratio":
        return String(record.ratio_or_percentage || "").toLowerCase();
      case "dividend_share":
        return toNumber(record.dividend_share);
      case "rights_price":
        return toNumber(record.rights_price);
      case "market_price":
        return toNumber(record.market_price);
      case "discount":
        return toNumber(record.discount);
      case "buyback_price":
        return toNumber(record.buyback_price);
      case "cmp":
        return toNumber(record.cmp);
      case "premium":
        return toNumber(record.premium);
      case "size":
        return String(record.size || "").toLowerCase();
      case "old_fv":
        return toNumber(record.old_fv);
      case "new_fv":
        return toNumber(record.new_fv);
      case "action_type_detail":
        return String(record.action_type_detail || "").toLowerCase();
      case "key_detail":
        return String(record.key_detail || "").toLowerCase();
      case "status":
        return String(record.status || "").toLowerCase();
      case "announcement":
        return toDateValue(record.announcement);
      case "record":
        return toDateValue(record.record);
      case "ex_date":
        return toDateValue(record.ex_date);
      case "payment_date":
        return toDateValue(record.payment_date) || String(record.payment_date || "").toLowerCase();
      default:
        return "";
    }
  };

  const SortableHeader = ({ label, sortKey, align = "left", width }) => {
    const isActive = sortConfig.key === sortKey;
    const isAscending = sortConfig.direction === "asc";

    return (
      <th
        className={`px-4 py-3 text-${align} ${width || ""}`}
      >
        <button
          onClick={() => handleSort(sortKey)}
          className={`inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider transition ${
            isActive ? "text-emerald-700" : "text-gray-500 hover:text-gray-900"
          }`}
        >
          {label}
          <span className="flex flex-col -space-y-1">
            {isActive ? (
              isAscending ? (
                <ChevronUp size={14} strokeWidth={2.5} />
              ) : (
                <ChevronDown size={14} strokeWidth={2.5} />
              )
            ) : (
              <>
                <ChevronUp size={11} className="text-gray-300" />
                <ChevronDown size={11} className="text-gray-300" />
              </>
            )}
          </span>
        </button>
      </th>
    );
  };

  // ==================== FILTER + SORT ====================

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const base = existingRecords.filter(
      (record) => record.action_type === currentTabConfig?.dbType
    );

    const searched = !q
      ? base
      : base.filter((record) => {
          const haystack = [
            record.company,
            record.type,
            record.ratio_or_percentage,
            record.dividend_share,
            record.rights_price,
            record.market_price,
            record.discount,
            record.buyback_price,
            record.cmp,
            record.premium,
            record.size,
            record.old_fv,
            record.new_fv,
            record.action_type_detail,
            record.key_detail,
            record.status,
            formatDateOnly(record.announcement),
            formatDateOnly(record.record),
            formatDateOnly(record.ex_date),
            record.payment_date,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          return haystack.includes(q);
        });

    const sorted = [...searched].sort((a, b) => {
      const av = getSortValue(a, sortConfig.key);
      const bv = getSortValue(b, sortConfig.key);

      // Nulls last, regardless of direction
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;

      if (typeof av === "string" && typeof bv === "string") {
        const cmp = av.localeCompare(bv, undefined, {
          numeric: true,
          sensitivity: "base",
        });
        return sortConfig.direction === "asc" ? cmp : -cmp;
      }

      if (av < bv) return sortConfig.direction === "asc" ? -1 : 1;
      if (av > bv) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [existingRecords, currentTabConfig, searchQuery, sortConfig]);

  const hasActiveSearch = searchQuery.trim() !== "";

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminSidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <main className="flex-1 md:ml-64 min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden sticky top-0 z-10 bg-white border-gray-200 px-4 py-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileOpen(true)} className="p-2.5 rounded-xl border border-gray-200 bg-white shadow-sm">
                <Menu size={22} />
              </button>
              <div>
                <h1 className="text-xl font-bold leading-tight text-gray-900">Corporate Actions</h1>
                <p className="text-xs text-gray-500">Manager</p>
              </div>
            </div>
            <UserProfileDropdown />
          </div>
        </header>

        {/* Desktop Header */}
        <header className="hidden md:flex bg-white px-8 py-6 shadow-xs border-b border-gray-200">
          <div className="max-w-[1600px] mx-auto w-full flex justify-between items-center gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">Corporate Actions Manager</h1>
              <p className="text-gray-500 text-sm mt-0.5">Maintain splits, dividends, buybacks, rights issues, and general structural announcements</p>
            </div>
            <UserProfileDropdown />
          </div>
        </header>

        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
          {success && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-3 font-medium text-sm animate-fadeIn">
              <CheckCircle className="text-emerald-600" size={18} /> Database updated successfully!
            </div>
          )}

          <div className="flex border-b border-gray-200 overflow-x-auto bg-white rounded-xl shadow-xs p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  clearImportNotice();
                }}
                className={`px-4 sm:px-6 py-3 text-xs uppercase tracking-wider whitespace-nowrap rounded-lg transition-all ${
                  activeTab === tab.id
                    ? "bg-slate-100 text-emerald-700 shadow-xs font-semibold"
                    : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl shadow-xs p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row justify-between gap-4 mb-5">
              <div>
                <h2 className="text-lg text-gray-900 uppercase tracking-wider">
                  New {currentTabConfig?.label}
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Add records manually or import from Excel/CSV directly into editable dataset rows below.
                </p>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={importLoading}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold disabled:opacity-50"
                >
                  {importLoading ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Upload size={15} />
                  )}
                  {importLoading ? "Reading File..." : "Import Excel / CSV"}
                </button>
              </div>
            </div>

            {importErrors.length > 0 && (
              <div className="mb-5 p-3.5 rounded-xl border border-amber-200 bg-amber-50/70 flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-amber-800 mb-1">
                    {importErrors.length} row warning(s):
                  </p>
                  <ul className="text-xs text-amber-700 space-y-0.5 max-h-28 overflow-y-auto">
                    {importErrors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={clearImportNotice}
                  className="text-amber-700 hover:text-amber-900"
                  aria-label="Dismiss warnings"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="overflow-x-auto border border-gray-100 rounded-xl">
                <table className="w-full border-collapse min-w-[1400px]">
                  <thead>
                    <tr className="bg-gray-50/70 text-[11px] uppercase tracking-widest text-gray-500 border-b border-gray-200">
                      <th className="px-4 py-3 text-left w-72">Company</th>
                      {activeTab === "dividends" && (
                        <>
                          <th className="px-4 py-3 text-left w-48">Dividend Type</th>
                          <th className="px-4 py-3 text-left w-36">Yield %</th>
                          <th className="px-4 py-3 text-left w-40">Dividend/Share</th>
                        </>
                      )}
                      {activeTab === "rights" && (
                        <>
                          <th className="px-4 py-3 text-left w-36">Ratio</th>
                          <th className="px-4 py-3 text-left w-36">Rights Price</th>
                          <th className="px-4 py-3 text-left w-36">Market Price</th>
                          <th className="px-4 py-3 text-left w-36">Discount</th>
                        </>
                      )}
                      {activeTab === "bonus" && <th className="px-4 py-3 text-left w-36">Bonus Ratio</th>}
                      {activeTab === "splits" && (
                        <>
                          <th className="px-4 py-3 text-left w-36">Split Ratio</th>
                          <th className="px-4 py-3 text-left w-36">Old FV</th>
                          <th className="px-4 py-3 text-left w-36">New FV</th>
                        </>
                      )}
                      {activeTab === "buyback" && (
                        <>
                          <th className="px-4 py-3 text-left w-36">Buyback Price</th>
                          <th className="px-4 py-3 text-left w-36">CMP</th>
                          <th className="px-4 py-3 text-left w-36">Premium %</th>
                          <th className="px-4 py-3 text-left w-44">Size</th>
                        </>
                      )}
                      {activeTab === "other" && (
                        <>
                          <th className="px-4 py-3 text-left w-64">Action Type</th>
                          <th className="px-4 py-3 text-left w-72">Key Detail</th>
                          <th className="px-4 py-3 text-left w-40">Status</th>
                        </>
                      )}
                      <th className="px-4 py-3 text-left w-40">Announcement</th>
                      <th className="px-4 py-3 text-left w-40">Record Date</th>
                      <th className="px-4 py-3 text-left w-40">Ex Date</th>
                      {activeTab === "dividends" && <th className="px-4 py-3 text-left w-44">Payment Date</th>}
                      <th className="w-12"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {currentData.map((row, index) => (
                      <tr key={index} className="hover:bg-gray-50/50">
                        <td className="px-3 py-3">
                          <input
                            type="text"
                            value={row.company || ""}
                            onChange={(e) => handleInputChange(index, "company", e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                            placeholder="e.g. Reliance Industries"
                            required
                          />
                        </td>

                        {activeTab === "dividends" && (
                          <>
                            <td className="px-3 py-3">
                              <select
                                value={row.type || ""}
                                onChange={(e) => handleInputChange(index, "type", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              >
                                <option value="Final Dividend">Final Dividend</option>
                                <option value="Interim Dividend">Interim Dividend</option>
                                <option value="Special Dividend">Special Dividend</option>
                              </select>
                            </td>
                            <td className="px-3 py-3">
                              <input
                                type="text"
                                value={row.percentage || ""}
                                onChange={(e) => handleInputChange(index, "percentage", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                placeholder="1.40%"
                              />
                            </td>
                            <td className="px-3 py-3">
                              <input
                                type="text"
                                value={row.dividend_share || ""}
                                onChange={(e) => handleInputChange(index, "dividend_share", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                placeholder="₹15.50"
                              />
                            </td>
                          </>
                        )}

                        {activeTab === "rights" && (
                          <>
                            <td className="px-3 py-3"><input type="text" value={row.ratio || ""} onChange={(e) => handleInputChange(index, "ratio", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="01:15" /></td>
                            <td className="px-3 py-3"><input type="number" value={row.rights_price || ""} onChange={(e) => handleInputChange(index, "rights_price", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="1257" /></td>
                            <td className="px-3 py-3"><input type="number" value={row.market_price || ""} onChange={(e) => handleInputChange(index, "market_price", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="1500" /></td>
                            <td className="px-3 py-3"><input type="text" value={row.discount || ""} onChange={(e) => handleInputChange(index, "discount", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="~16%" /></td>
                          </>
                        )}

                        {activeTab === "bonus" && (
                          <td className="px-3 py-3">
                            <input type="text" value={row.ratio || ""} onChange={(e) => handleInputChange(index, "ratio", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="1:1" />
                          </td>
                        )}

                        {activeTab === "splits" && (
                          <>
                            <td className="px-3 py-3">
                              <input type="text" value={row.ratio || ""} onChange={(e) => handleInputChange(index, "ratio", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="1:5" />
                            </td>
                            <td className="px-3 py-3">
                              <input type="number" value={row.old_fv || ""} onChange={(e) => handleInputChange(index, "old_fv", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="10" />
                            </td>
                            <td className="px-3 py-3">
                              <input type="number" value={row.new_fv || ""} onChange={(e) => handleInputChange(index, "new_fv", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="2" />
                            </td>
                          </>
                        )}

                        {activeTab === "buyback" && (
                          <>
                            <td className="px-3 py-3"><input type="number" value={row.buyback_price || ""} onChange={(e) => handleInputChange(index, "buyback_price", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="445" /></td>
                            <td className="px-3 py-3"><input type="number" value={row.cmp || ""} onChange={(e) => handleInputChange(index, "cmp", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="380" /></td>
                            <td className="px-3 py-3"><input type="text" value={row.premium || ""} onChange={(e) => handleInputChange(index, "premium", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="17.10%" /></td>
                            <td className="px-3 py-3"><input type="text" value={row.size || ""} onChange={(e) => handleInputChange(index, "size", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none" placeholder="₹12,000 Cr" /></td>
                          </>
                        )}

                        {activeTab === "other" && (
                          <>
                            <td className="px-3 py-3">
                              <select
                                value={row.action_type || ""}
                                onChange={(e) => handleInputChange(index, "action_type", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none"
                              >
                                <option value="">Select Category</option>
                                {otherActionTypes.map((type, i) => (
                                  <option key={i} value={type}>{type}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-3 py-3">
                              <input
                                type="text"
                                value={row.key_detail || ""}
                                onChange={(e) => handleInputChange(index, "key_detail", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none"
                                placeholder="Details / Issue scale"
                              />
                            </td>
                            <td className="px-3 py-3">
                              <input
                                type="text"
                                value={row.status || ""}
                                onChange={(e) => handleInputChange(index, "status", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none"
                                placeholder="Completed / Ongoing"
                              />
                            </td>
                          </>
                        )}

                        <td className="px-3 py-3">
                          <DatePicker
                            selected={parseDate(row.announcement)}
                            onChange={(date) => handleInputChange(index, "announcement", formatDate(date))}
                            onChangeRaw={(e) => handleInputChange(index, "announcement", e.target.value)}
                            dateFormat="dd-MM-yyyy"
                            placeholderText="DD-MM-YYYY"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          />
                        </td>

                        <td className="px-3 py-3">
                          <DatePicker
                            selected={parseDate(row.record)}
                            onChange={(date) => handleInputChange(index, "record", formatDate(date))}
                            onChangeRaw={(e) => handleInputChange(index, "record", e.target.value)}
                            dateFormat="dd-MM-yyyy"
                            placeholderText="DD-MM-YYYY"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          />
                        </td>

                        <td className="px-3 py-3">
                          <DatePicker
                            selected={parseDate(row.ex_date)}
                            onChange={(date) => handleInputChange(index, "ex_date", formatDate(date))}
                            onChangeRaw={(e) => handleInputChange(index, "ex_date", e.target.value)}
                            dateFormat="dd-MM-yyyy"
                            placeholderText="DD-MM-YYYY"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          />
                        </td>

                        {activeTab === "dividends" && (
                          <td className="px-3 py-3">
                            <input
                              type="text"
                              value={row.payment_date || ""}
                              onChange={(e) => handleInputChange(index, "payment_date", e.target.value)}
                              placeholder="e.g. Post 15 Aug 2026 or 2026-08-15"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            />
                          </td>
                        )}

                        <td className="px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => removeRow(index)}
                            className="text-gray-400 hover:text-red-600 transition-colors"
                            disabled={currentData.length === 1}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={addNewRow}
                  className="flex items-center gap-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2.5 rounded-lg font-medium transition"
                >
                  <Plus size={14} /> Add Dataset Row
                </button>

                <button
                  type="submit"
                  disabled={submitLoading}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white text-xs tracking-wider uppercase px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 transition"
                >
                  {submitLoading ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                  Commit Entries
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl shadow-xs p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <h2 className="text-lg text-gray-900 tracking-tight uppercase">Database Directory</h2>
                <p className="text-xs text-gray-400">
                  Current live records stored inside database category
                  {hasActiveSearch && (
                    <span className="ml-2 text-emerald-600 font-medium">
                      · {filteredRecords.length} match{filteredRecords.length === 1 ? "" : "es"}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                {/* Search */}
                <div className="relative flex-1 sm:flex-initial sm:w-64">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search records…"
                    className="w-full pl-8 pr-8 py-1.5 text-xs border border-gray-200 rounded-lg bg-white text-slate-700 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-400"
                  />
                  {hasActiveSearch && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                      aria-label="Clear search"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                <button
                  onClick={fetchRecords}
                  className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium border border-emerald-100 bg-emerald-50/50 hover:bg-emerald-50 px-3 py-1.5 rounded-lg transition whitespace-nowrap"
                >
                  <RefreshCw size={12} className={fetchLoading ? "animate-spin" : ""} /> Refresh Stack
                </button>
              </div>
            </div>

            {fetchLoading ? (
              <p className="text-center py-12 text-sm text-gray-400 tracking-wide">Querying cloud schema database...</p>
            ) : filteredRecords.length === 0 ? (
              <p className="text-center py-12 text-sm text-gray-400">
                {hasActiveSearch
                  ? "No records match the current search."
                  : `No active ${currentTabConfig?.label} records indexed.`}
              </p>
            ) : (
              <div className="overflow-x-auto border border-gray-100 rounded-xl">
                <table className="w-full border-collapse text-xs text-left">
                  <thead>
                    <tr className="bg-gray-50 text-gray-500 font-medium border-b border-gray-200">
                      <SortableHeader label="Company" sortKey="company" width="w-72" />

                      {activeTab === "dividends" && (
                        <>
                          <SortableHeader label="Dividend Type" sortKey="type" width="w-48" />
                          <SortableHeader label="Yield %" sortKey="percentage" width="w-36" />
                          <SortableHeader label="Dividend/Share" sortKey="dividend_share" width="w-40" />
                        </>
                      )}

                      {activeTab === "rights" && (
                        <>
                          <SortableHeader label="Ratio" sortKey="ratio" width="w-36" />
                          <SortableHeader label="Rights Price" sortKey="rights_price" width="w-36" />
                          <SortableHeader label="Market Price" sortKey="market_price" width="w-36" />
                          <SortableHeader label="Discount" sortKey="discount" width="w-36" />
                        </>
                      )}

                      {activeTab === "bonus" && (
                        <SortableHeader label="Bonus Ratio" sortKey="ratio" width="w-36" />
                      )}

                      {activeTab === "splits" && (
                        <>
                          <SortableHeader label="Split Ratio" sortKey="ratio" width="w-36" />
                          <SortableHeader label="Old FV" sortKey="old_fv" width="w-36" />
                          <SortableHeader label="New FV" sortKey="new_fv" width="w-36" />
                        </>
                      )}

                      {activeTab === "buyback" && (
                        <>
                          <SortableHeader label="Buyback Price" sortKey="buyback_price" width="w-36" />
                          <SortableHeader label="CMP" sortKey="cmp" width="w-36" />
                          <SortableHeader label="Premium %" sortKey="premium" width="w-36" />
                          <SortableHeader label="Size" sortKey="size" width="w-44" />
                        </>
                      )}

                      {activeTab === "other" && (
                        <>
                          <SortableHeader label="Action Type" sortKey="action_type_detail" width="w-64" />
                          <SortableHeader label="Key Detail" sortKey="key_detail" width="w-72" />
                          <SortableHeader label="Status" sortKey="status" width="w-40" />
                        </>
                      )}

                      <SortableHeader label="Announcement" sortKey="announcement" width="w-40" />
                      <SortableHeader label="Record Date" sortKey="record" width="w-40" />
                      <SortableHeader label="Ex Date" sortKey="ex_date" width="w-40" />

                      {activeTab === "dividends" && (
                        <SortableHeader label="Payment Date" sortKey="payment_date" width="w-44" />
                      )}

                      <th className="w-20 text-center px-4 py-3 text-xs font-medium uppercase tracking-wider text-gray-500">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white text-sm">
                    {filteredRecords.map((record) => (
                      <tr key={record.id} className="hover:bg-gray-50/50">
                        <td className="px-4 py-3.5 font-semibold text-gray-900">{record.company}</td>

                        {activeTab === "dividends" && (
                          <>
                            <td className="px-4 py-3.5">{record.type || "-"}</td>
                            <td className="px-4 py-3.5">{record.ratio_or_percentage || "-"}</td>
                            <td className="px-4 py-3.5 font-medium text-emerald-700">
                              {record.dividend_share != null ? `₹${record.dividend_share}` : "-"}
                            </td>
                          </>
                        )}

                        {activeTab === "rights" && (
                          <>
                            <td className="px-4 py-3.5">{record.ratio_or_percentage || "-"}</td>
                            <td className="px-4 py-3.5">{record.rights_price ?? "-"}</td>
                            <td className="px-4 py-3.5">{record.market_price ?? "-"}</td>
                            <td className="px-4 py-3.5">
                              {record.discount != null ? `${record.discount}%` : "-"}
                            </td>
                          </>
                        )}

                        {activeTab === "bonus" && (
                          <td className="px-4 py-3.5">{record.ratio_or_percentage || "-"}</td>
                        )}

                        {activeTab === "splits" && (
                          <>
                            <td className="px-4 py-3.5">{record.ratio_or_percentage || "-"}</td>
                            <td className="px-4 py-3.5">{record.old_fv ?? "-"}</td>
                            <td className="px-4 py-3.5">{record.new_fv ?? "-"}</td>
                          </>
                        )}

                        {activeTab === "buyback" && (
                          <>
                            <td className="px-4 py-3.5">
                              {record.buyback_price != null ? `₹${record.buyback_price}` : "-"}
                            </td>
                            <td className="px-4 py-3.5">
                              {record.cmp != null ? `₹${record.cmp}` : "-"}
                            </td>
                            <td className="px-4 py-3.5">
                              {record.premium != null ? `${record.premium}%` : "-"}
                            </td>
                            <td className="px-4 py-3.5">{record.size || "-"}</td>
                          </>
                        )}

                        {activeTab === "other" && (
                          <>
                            <td className="px-4 py-3.5">{record.action_type_detail || "-"}</td>
                            <td className="px-4 py-3.5">{record.key_detail || "-"}</td>
                            <td className="px-4 py-3.5">{record.status || "-"}</td>
                          </>
                        )}

                        <td className="px-4 py-3.5 text-gray-500 font-mono">
                          {formatDateOnly(record.announcement) || "-"}
                        </td>
                        <td className="px-4 py-3.5 text-gray-500 font-mono">
                          {formatDateOnly(record.record) || "-"}
                        </td>
                        <td className="px-4 py-3.5 text-gray-500 font-mono">
                          {formatDateOnly(record.ex_date) || "-"}
                        </td>

                        {activeTab === "dividends" && (
                          <td className="px-4 py-3.5 text-gray-500 font-mono">
                            {formatDateOnly(record.payment_date) || "-"}
                          </td>
                        )}

                        <td className="px-4 py-3.5 text-center">
                          <div className="flex gap-3 justify-center">
                            <button 
                              onClick={() => openEdit(record)} 
                              className="text-blue-600 hover:text-blue-800"
                            >
                              <Edit2 size={15} />
                            </button>
                            <button 
                              onClick={() => handleDelete(record.id)} 
                              className="text-red-500 hover:text-red-700"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      {editModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-xl animate-scaleUp">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-2xl">
              <h3 className="text-md font-medium text-gray-900 uppercase tracking-wider">Modify {currentTabConfig?.label}</h3>
              <button onClick={() => setEditModal(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1 text-sm">
              <div>
                <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Company Name</label>
                <input
                  type="text"
                  value={editModal.company || ""}
                  onChange={(e) => updateEditModal("company", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              {activeTab === "dividends" && (
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Dividend Type</label>
                    <select
                      value={editModal.type || ""}
                      onChange={(e) => updateEditModal("type", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      <option value="Final Dividend">Final Dividend</option>
                      <option value="Interim Dividend">Interim Dividend</option>
                      <option value="Special Dividend">Special Dividend</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Yield %</label>
                    <input
                      type="text"
                      value={editModal.percentage || ""}
                      onChange={(e) => updateEditModal("percentage", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Dividend/Share</label>
                    <input
                      type="text"
                      value={editModal.dividend_share || ""}
                      onChange={(e) => updateEditModal("dividend_share", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      placeholder="₹15.50"
                    />
                  </div>
                </div>
              )}

              {activeTab === "rights" && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Ratio</label>
                    <input type="text" value={editModal.ratio || ""} onChange={(e) => updateEditModal("ratio", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Rights Price</label>
                    <input type="number" value={editModal.rights_price || ""} onChange={(e) => updateEditModal("rights_price", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Market Price</label>
                    <input type="number" value={editModal.market_price || ""} onChange={(e) => updateEditModal("market_price", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Discount</label>
                    <input type="text" value={editModal.discount || ""} onChange={(e) => updateEditModal("discount", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                </div>
              )}

              {activeTab === "bonus" && (
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Bonus Ratio</label>
                  <input type="text" value={editModal.ratio || ""} onChange={(e) => updateEditModal("ratio", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                </div>
              )}

              {activeTab === "splits" && (
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Split Ratio</label>
                    <input type="text" value={editModal.ratio || ""} onChange={(e) => updateEditModal("ratio", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Old FV</label>
                    <input type="number" value={editModal.old_fv || ""} onChange={(e) => updateEditModal("old_fv", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">New FV</label>
                    <input type="number" value={editModal.new_fv || ""} onChange={(e) => updateEditModal("new_fv", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                </div>
              )}

              {activeTab === "buyback" && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Buyback Price</label>
                    <input type="number" value={editModal.buyback_price || ""} onChange={(e) => updateEditModal("buyback_price", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">CMP</label>
                    <input type="number" value={editModal.cmp || ""} onChange={(e) => updateEditModal("cmp", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Premium %</label>
                    <input type="text" value={editModal.premium || ""} onChange={(e) => updateEditModal("premium", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Size</label>
                    <input type="text" value={editModal.size || ""} onChange={(e) => updateEditModal("size", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                </div>
              )}

              {activeTab === "other" && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Action Type</label>
                    <select
                      value={editModal.action_type || ""}
                      onChange={(e) => updateEditModal("action_type", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-slate-900 focus:outline-none"
                    >
                      <option value="">Select Category</option>
                      {otherActionTypes.map((type, i) => (
                        <option key={i} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Key Detail</label>
                    <input type="text" value={editModal.key_detail || ""} onChange={(e) => updateEditModal("key_detail", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Status</label>
                    <input type="text" value={editModal.status || ""} onChange={(e) => updateEditModal("status", e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none" />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Announcement</label>
                  <DatePicker
                    selected={parseDate(editModal.announcement)}
                    onChange={(date) => updateEditModal("announcement", formatDate(date))}
                    onChangeRaw={(e) => updateEditModal("announcement", e.target.value)}
                    dateFormat="dd-MM-yyyy"
                    placeholderText="DD-MM-YYYY"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Record Date</label>
                  <DatePicker
                    selected={parseDate(editModal.record)}
                    onChange={(date) => updateEditModal("record", formatDate(date))}
                    onChangeRaw={(e) => updateEditModal("record", e.target.value)}
                    dateFormat="dd-MM-yyyy"
                    placeholderText="DD-MM-YYYY"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Ex Date</label>
                  <DatePicker
                    selected={parseDate(editModal.ex_date)}
                    onChange={(date) => updateEditModal("ex_date", formatDate(date))}
                    onChangeRaw={(e) => updateEditModal("ex_date", e.target.value)}
                    dateFormat="dd-MM-yyyy"
                    placeholderText="DD-MM-YYYY"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900"
                  />
                </div>
                {activeTab === "dividends" && (
                  <div>
                    <label className="block text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Payment Date</label>
                    <input
                      type="text"
                      value={editModal.payment_date || ""}
                      onChange={(e) => updateEditModal("payment_date", e.target.value)}
                      placeholder="DD-MM-YYYY or Post 15 Aug 2026"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="p-5 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
              <button type="button" onClick={() => setEditModal(null)} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 text-xs font-medium transition">
                Cancel
              </button>
              <button type="button" onClick={handleUpdate} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium transition">
                Save Adjustments
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCorporateActionsClient;