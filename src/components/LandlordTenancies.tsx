/* eslint-disable */
"use client";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Search, ChevronRight, X, Phone, MessageSquare, FileText,
  Download, Upload, RefreshCw, Edit, AlertCircle, CheckCircle,
  Clock, Calendar, DollarSign, Building, User, Send,
  ChevronLeft, MoreHorizontal, Paperclip, Receipt, Info, Plus, Trash2, SlidersHorizontal, Settings,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "./ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "./ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { DatePickerInput } from "@/components/ui/date-picker-input";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import LandlordTopNav from "./LandlordTopNav";
import { toast } from "sonner";
import { EditTenancyModal, EditTenancyData } from "./EditTenancyModal";
import { EndTenancyModal } from "./EndTenancyModal";
import { RenewTenancyScreen, type RenewTenancyData } from "./RenewTenancyScreen";
import { TenancyReminderSettings, InvoiceDrawer, MOCK_INVOICES, type Invoice } from "./InvoicesPage";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { GlobalSearchDropdown } from "./GlobalSearch";
import { getPaymentPlanThreads, getCurrentRevision } from "@/lib/paymentPlanThreadStore";
import { LATE_PAYMENTS_SUMMARY } from "./LandlordLatePayments";
import { MOCK_VACANT_PROPERTY_LIST } from "@/services/property/query";
import { isMarketingReadyById, toggleMarketingReady, subscribeToMarketingReady } from "@/lib/marketingReadyStore";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Tenancy {
  id: string;
  tenantName: string;
  tenantPhone: string;
  propertyName: string;
  propertyAddress: string;
  landlordName: string;
  tenancyType: "Residential" | "Commercial";
  startDate: string;
  endDate: string;
  rentAmount: number;
  rentFrequency: "year" | "month";
  outstandingBalance: number;
  status: "active" | "expiring_soon" | "ended" | "outstanding" | "holdover";
  tenantId: string;
  propertyId: string;
  paymentHistory: Payment[];
  documents: TenancyDocument[];
  whatsappHistory: WhatsAppMsg[];
  invoices: Invoice[];
  moveOutDate?: string;
  fees?: TenancyFee[];
  moveOutDateHistory?: MoveOutChange[];
}

interface TenancyFee {
  id: string;
  name: string;
  amount: number;
  refundable: boolean;
  date: string;
}

interface MoveOutChange {
  id: string;
  previousDate: string;
  newDate: string;
  reason: string;
  changedBy: string;
  changedAt: string;
}

interface Payment {
  id: string;
  date: string;
  amount: number;
  type: "rent" | "fee" | "deposit";
  label: string;
  method: string;
}

interface TenancyDocument {
  id: string;
  name: string;
  type: "lease" | "receipt" | "other";
  date: string;
}

interface WhatsAppMsg {
  id: string;
  direction: "sent" | "received";
  body: string;
  timestamp: string;
}


interface Invoice {
  id: string;
  ref: string;
  date: string;
  amount: number;
  status: "paid" | "unpaid" | "overdue";
  description: string;
}

// ── Mock Data ─────────────────────────────────────────────────────────────────

export const MOCK_TENANCIES: Tenancy[] = [
  {
    id: "tn-001",
    tenantName: "James Okafor",
    tenantPhone: "+234 803 214 5678",
    propertyName: "Lekki Phase 1 Duplex",
    propertyAddress: "14 Admiralty Way, Lekki Phase 1, Lagos",
    landlordName: "Michael Adeyemi",
    tenancyType: "Residential",
    startDate: "2025-01-01",
    endDate: "2026-12-31",
    rentAmount: 1800000,
    rentFrequency: "year",
    outstandingBalance: 120000,
    status: "outstanding",
    tenantId: "t-001",
    propertyId: "p-001",
    paymentHistory: [
      { id: "pay-001", date: "2025-01-05", amount: 1800000, type: "rent", label: "Annual Rent – Jan 2025", method: "Bank Transfer" },
      { id: "pay-002", date: "2025-01-05", amount: 90000, type: "deposit", label: "Security Deposit", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-001", name: "Lease Agreement – 2025.pdf", type: "lease", date: "2025-01-01" },
      { id: "doc-002", name: "Payment Receipt – Jan 2025.pdf", type: "receipt", date: "2025-01-05" },
    ],
    whatsappHistory: [
      { id: "wa-001", direction: "sent", body: "Hi James, your rent payment of ₦1,800,000 has been confirmed. Thank you!", timestamp: "2025-01-05T10:30:00Z" },
      { id: "wa-002", direction: "received", body: "Thank you. Please confirm the outstanding balance.", timestamp: "2025-04-10T09:15:00Z" },
      { id: "wa-003", direction: "sent", body: "There is an outstanding balance of ₦120,000 for maintenance charges. Please settle at your earliest convenience.", timestamp: "2025-04-10T09:45:00Z" },
    ],
    invoices: [
      { id: "inv-001", ref: "INV-2025-001", date: "2025-01-01", amount: 1800000, status: "paid", description: "Annual Rent – Jan 2025 to Dec 2025" },
      { id: "inv-002", ref: "INV-2025-018", date: "2025-04-01", amount: 120000, status: "overdue", description: "Maintenance Charges Q1 2025" },
    ],
  },
  {
    id: "tn-002",
    tenantName: "Adaeze Nwosu",
    tenantPhone: "+234 806 332 9910",
    propertyName: "Ikoyi 2-Bed Apartment",
    propertyAddress: "3 Cameron Road, Ikoyi, Lagos",
    landlordName: "Michael Adeyemi",
    tenancyType: "Residential",
    startDate: "2025-03-15",
    endDate: "2026-03-14",
    rentAmount: 2400000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "active",
    tenantId: "t-002",
    propertyId: "p-002",
    paymentHistory: [
      { id: "pay-003", date: "2025-03-15", amount: 2400000, type: "rent", label: "Annual Rent – Mar 2025", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-003", name: "Lease Agreement – 2025.pdf", type: "lease", date: "2025-03-15" },
    ],
    whatsappHistory: [
      { id: "wa-004", direction: "sent", body: "Welcome, Adaeze! Your tenancy at Ikoyi 2-Bed Apartment begins today. Lease and receipts are attached.", timestamp: "2025-03-15T09:00:00Z" },
    ],
    invoices: [
      { id: "inv-003", ref: "INV-2025-007", date: "2025-03-15", amount: 2400000, status: "paid", description: "Annual Rent – Mar 2025 to Mar 2026" },
    ],
  },
  {
    id: "tn-003",
    tenantName: "Emmanuel Etim",
    tenantPhone: "+234 812 554 7723",
    propertyName: "Victoria Island Studio",
    propertyAddress: "22 Ozumba Mbadiwe Ave, Victoria Island, Lagos",
    landlordName: "Sarah Johnson",
    tenancyType: "Residential",
    startDate: "2025-06-01",
    endDate: "2026-05-31",
    rentAmount: 950000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "expiring_soon",
    tenantId: "t-003",
    propertyId: "p-003",
    paymentHistory: [
      { id: "pay-004", date: "2025-06-01", amount: 950000, type: "rent", label: "Annual Rent – Jun 2025", method: "Mobile Transfer" },
    ],
    documents: [
      { id: "doc-004", name: "Lease Agreement – 2025.pdf", type: "lease", date: "2025-06-01" },
      { id: "doc-005", name: "Payment Receipt – Jun 2025.pdf", type: "receipt", date: "2025-06-01" },
    ],
    whatsappHistory: [
      { id: "wa-005", direction: "sent", body: "Hi Emmanuel, a reminder that your tenancy at Victoria Island Studio expires on 31 May 2026. Please let us know if you'd like to renew.", timestamp: "2026-03-01T08:00:00Z" },
      { id: "wa-006", direction: "received", body: "I would like to renew. Can you send me the new terms?", timestamp: "2026-03-02T11:30:00Z" },
    ],
    invoices: [
      { id: "inv-004", ref: "INV-2025-012", date: "2025-06-01", amount: 950000, status: "paid", description: "Annual Rent – Jun 2025 to May 2026" },
    ],
  },
  {
    id: "tn-004",
    tenantName: "Chidi Okafor",
    tenantPhone: "+234 708 991 2244",
    propertyName: "Greenfield Towers – Unit 4B",
    propertyAddress: "9 Walter Carrington Crescent, Lagos Island",
    landlordName: "Adeyemi Holdings Ltd",
    tenancyType: "Residential",
    startDate: "2023-08-01",
    endDate: "2025-07-31",
    rentAmount: 1200000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "ended",
    tenantId: "t-004",
    propertyId: "p-004",
    paymentHistory: [
      { id: "pay-005", date: "2023-08-01", amount: 1200000, type: "rent", label: "Annual Rent – Aug 2023", method: "Bank Transfer" },
      { id: "pay-006", date: "2024-08-01", amount: 1200000, type: "rent", label: "Annual Rent – Aug 2024", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-006", name: "Lease Agreement – 2023.pdf", type: "lease", date: "2023-08-01" },
      { id: "doc-007", name: "Tenancy End Notice.pdf", type: "other", date: "2025-07-01" },
    ],
    whatsappHistory: [
      { id: "wa-007", direction: "sent", body: "Hi Chidi, your tenancy ended on 31 July 2025. Thank you for your time at Greenfield Towers. We hope to have you back.", timestamp: "2025-08-01T09:00:00Z" },
    ],
    invoices: [
      { id: "inv-005", ref: "INV-2023-004", date: "2023-08-01", amount: 1200000, status: "paid", description: "Annual Rent – Aug 2023 to Jul 2024" },
      { id: "inv-006", ref: "INV-2024-009", date: "2024-08-01", amount: 1200000, status: "paid", description: "Annual Rent – Aug 2024 to Jul 2025" },
    ],
  },
  {
    id: "tn-holdover-1",
    tenantName: "Rahamat Alimi",
    tenantPhone: "+234 811 100 2001",
    propertyName: "Ibiyinka Court, Unit 3A",
    propertyAddress: "12 Ibiyinka Olorunbe Close, Ikoyi, Lagos",
    landlordName: "Michael Adeyemi",
    tenancyType: "Residential",
    startDate: "2025-11-24",
    endDate: "2026-11-24",
    moveOutDate: "2026-12-11",
    rentAmount: 500000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "holdover",
    tenantId: "t-holdover-1",
    propertyId: "p-holdover-1",
    fees: [
      { id: "fee-h1-1", name: "Caution Deposit", amount: 500000, refundable: true, date: "2025-11-24" },
      { id: "fee-h1-2", name: "Legal Fee", amount: 150000, refundable: false, date: "2025-11-24" },
    ],
    moveOutDateHistory: [
      { id: "moh-1", previousDate: "2026-11-24", newDate: "2026-12-11", reason: "Tenant requested extension to complete relocation", changedBy: "Sonia Kraft", changedAt: "2026-11-20T10:00:00Z" },
    ],
    paymentHistory: [
      { id: "pay-h1-1", date: "2025-11-24", amount: 500000, type: "rent", label: "Annual Rent - Nov 2025", method: "Bank Transfer" },
      { id: "pay-h1-2", date: "2025-11-24", amount: 650000, type: "deposit", label: "Caution Deposit + Legal Fee", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-h1-1", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-11-24" },
    ],
    whatsappHistory: [
      { id: "wa-h1-1", direction: "sent", body: "Dear Rahamat, your lease ended on 24 Nov 2026. As agreed, your move-out date has been extended to 11 Dec 2026. Daily occupation charges apply from 25 Nov.", timestamp: "2026-11-25T09:00:00Z" },
    ],
    invoices: [
      { id: "inv-h1-1", ref: "INV-2025-H01", date: "2025-11-24", amount: 500000, status: "paid", description: "Annual Rent - Nov 2025 to Nov 2026" },
    ],
  },
  {
    id: "tn-holdover-2",
    tenantName: "Nkechi Eze",
    tenantPhone: "+234 811 100 2002",
    propertyName: "Ibiyinka Court, Unit 5B",
    propertyAddress: "12 Ibiyinka Olorunbe Close, Ikoyi, Lagos",
    landlordName: "Michael Adeyemi",
    tenancyType: "Residential",
    startDate: "2026-04-30",
    endDate: "2027-04-30",
    moveOutDate: "2027-01-31",
    rentAmount: 650000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "active",
    tenantId: "t-holdover-2",
    propertyId: "p-holdover-2",
    fees: [
      { id: "fee-h2-1", name: "Caution Deposit", amount: 750000, refundable: true, date: "2026-04-30" },
      { id: "fee-h2-2", name: "Legal Fee", amount: 200000, refundable: false, date: "2026-04-30" },
    ],
    moveOutDateHistory: [],
    paymentHistory: [
      { id: "pay-h2-1", date: "2026-04-30", amount: 650000, type: "rent", label: "Annual Rent - Apr 2026", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-h2-1", name: "Lease Agreement - 2026.pdf", type: "lease", date: "2026-04-30" },
    ],
    whatsappHistory: [
      { id: "wa-h2-1", direction: "sent", body: "Hello Nkechi, we have noted your request to vacate early on 31 Jan 2027, ahead of your lease end date of 30 Apr 2027. We will process the refund of your caution deposit.", timestamp: "2026-12-01T09:00:00Z" },
    ],
    invoices: [
      { id: "inv-h2-1", ref: "INV-2026-H02", date: "2026-04-30", amount: 650000, status: "paid", description: "Annual Rent - Apr 2026 to Apr 2027" },
    ],
  },
  {
    id: "tn-holdover-3",
    tenantName: "Emeka Dike",
    tenantPhone: "+234 811 100 2003",
    propertyName: "Ibiyinka Court, Unit 1C",
    propertyAddress: "12 Ibiyinka Olorunbe Close, Ikoyi, Lagos",
    landlordName: "Sarah Johnson",
    tenancyType: "Residential",
    startDate: "2025-10-31",
    endDate: "2026-10-31",
    moveOutDate: "2026-12-31",
    rentAmount: 250000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "holdover",
    tenantId: "t-holdover-3",
    propertyId: "p-holdover-3",
    fees: [
      { id: "fee-h3-1", name: "Caution Deposit", amount: 150000, refundable: true, date: "2025-10-31" },
      { id: "fee-h3-2", name: "Legal Fee", amount: 100000, refundable: false, date: "2025-10-31" },
    ],
    moveOutDateHistory: [],
    paymentHistory: [
      { id: "pay-h3-1", date: "2025-10-31", amount: 250000, type: "rent", label: "Annual Rent - Oct 2025", method: "Mobile Transfer" },
    ],
    documents: [
      { id: "doc-h3-1", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-10-31" },
    ],
    whatsappHistory: [
      { id: "wa-h3-1", direction: "sent", body: "Dear Emeka, your lease ended on 31 Oct 2026. Occupation charges are accruing daily at approx. ₦9,333/day. Your caution deposit of ₦150,000 has been exceeded. Please arrange to vacate.", timestamp: "2026-11-01T09:00:00Z" },
    ],
    invoices: [
      { id: "inv-h3-1", ref: "INV-2025-H03", date: "2025-10-31", amount: 250000, status: "paid", description: "Annual Rent - Oct 2025 to Oct 2026" },
    ],
  },
  ...generateMockTenancies(),
];

// Generates additional varied, realistic-looking tenancy records so the list is long enough to
// require vertical scrolling — used to exercise the sticky table header. Kept separate from the
// hand-authored records above (which carry richer nested history for the detail screen) since
// these only need to be valid, not narratively rich.
function generateMockTenancies(): Tenancy[] {
  const firstNames = [
    "Tunde", "Ifeoma", "Bola", "Segun", "Ngozi", "Yusuf", "Amaka", "Kunle", "Halima", "Chinedu",
    "Funmi", "Damilola", "Aisha", "Obinna", "Blessing", "Tayo", "Chiamaka", "Ibrahim", "Zainab", "Uche",
    "Femi", "Grace", "Emeka", "Ronke", "Musa", "Nkechi", "Wale", "Patience", "Suleiman", "Adaobi",
    "Kayode", "Rita", "Bashir", "Chioma", "Seun", "Maryam", "Chukwuemeka", "Folasade", "Ahmed", "Ijeoma",
    "Tobiloba", "Comfort", "Nnamdi", "Aminat", "Gbenga", "Ogechi", "Salisu", "Temitope", "Chinwe", "Lekan",
  ];
  const lastNames = [
    "Adewale", "Okoro", "Balogun", "Ibrahim", "Eze", "Yusuf", "Nwachukwu", "Fashola", "Musa", "Okonkwo",
    "Adeyinka", "Chukwu", "Bello", "Igwe", "Suleiman", "Afolabi", "Umeh", "Garba", "Nnaji", "Adekunle",
  ];
  const properties: { name: string; address: string }[] = [
    { name: "Parkview Terrace – Block A", address: "5 Gerrard Road, Ikoyi, Lagos" },
    { name: "Marina Heights – Unit 12", address: "18 Marina Street, Lagos Island" },
    { name: "Oceanview Court", address: "27 Kofo Abayomi Street, Victoria Island" },
    { name: "Chevron Drive Duplex", address: "11 Chevron Drive, Lekki" },
    { name: "Banana Island Villa", address: "6 Ocean Parade, Banana Island, Ikoyi" },
    { name: "Magodo Phase 2 Terrace", address: "42 CMD Road, Magodo, Lagos" },
    { name: "Surulere Court – Flat 3B", address: "9 Adeniran Ogunsanya St, Surulere" },
    { name: "Yaba Tech Residences", address: "31 Herbert Macaulay Way, Yaba" },
    { name: "Ajah Garden Estate", address: "Block 14, Abraham Adesanya Estate, Ajah" },
    { name: "GRA Heights", address: "7 Osborne Road, Ikoyi" },
    { name: "Ikeja City Mall Annex", address: "23 Obafemi Awolowo Way, Ikeja" },
    { name: "Lekki Gardens Phase 3", address: "15 Chisco Bus Stop, Lekki" },
    { name: "Ogudu GRA Duplex", address: "8 Ogudu Road, Ogudu GRA" },
    { name: "Festac Town Block 220", address: "220 22 Road, Festac Town" },
    { name: "Maryland Mall View", address: "4 Mobolaji Bank Anthony Way, Maryland" },
    { name: "Chevy View Estate", address: "Plot 9, Chevy View Estate, Lekki" },
    { name: "Admiralty Way Flats", address: "36 Admiralty Way, Lekki Phase 1" },
    { name: "Awolowo Road Suites", address: "13 Awolowo Road, Ikoyi" },
    { name: "Allen Avenue Residences", address: "52 Allen Avenue, Ikeja" },
    { name: "Ilupeju Court", address: "6 Town Planning Way, Ilupeju" },
  ];
  const landlords = [
    "Michael Adeyemi", "Sarah Johnson", "Adeyemi Holdings Ltd", "Funke Balogun",
    "Emeka Okonkwo", "Adaeze Properties Ltd", "Ibrahim Sanni", "Chuka Realty Group",
    "Blessing Nwafor", "Kola Adeyanju",
  ];
  const rentFrequencies: Tenancy["rentFrequency"][] = ["year", "month"];
  const statuses: Tenancy["status"][] = ["active", "expiring_soon", "ended", "outstanding"];

  function seededRand(seed: number) {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  }

  const records: Tenancy[] = [];
  const count = 55;
  for (let i = 0; i < count; i++) {
    const n = i + 5; // continue numbering after tn-001..tn-004
    const first = firstNames[i % firstNames.length];
    const last = lastNames[(i * 3 + 7) % lastNames.length];
    const property = properties[i % properties.length];
    const landlord = landlords[i % landlords.length];
    const rentFrequency = rentFrequencies[i % 2];
    const status = statuses[i % statuses.length];

    const rentAmount = rentFrequency === "year"
      ? 600000 + Math.floor(seededRand(i * 13.1) * 24) * 100000 // 600k .. 3M
      : 80000 + Math.floor(seededRand(i * 13.1) * 20) * 10000; // 80k .. 280k

    const outstandingBalance =
      status === "outstanding" ? 30000 + Math.floor(seededRand(i * 7.7) * 25) * 10000 : 0;

    const startYear = 2023 + (i % 3);
    const startMonth = String(1 + (i % 12)).padStart(2, "0");
    const startDate = `${startYear}-${startMonth}-01`;
    const endYear = status === "ended" ? startYear + 1 : 2026 + (i % 2);
    const endMonth = String(((i + 11) % 12) + 1).padStart(2, "0");
    const endDay = ["04", "06", "09", "11"].includes(endMonth) ? "30" : endMonth === "02" ? "28" : "31";
    const endDate = `${endYear}-${endMonth}-${endDay}`;

    const tenantId = `t-gen-${String(n).padStart(3, "0")}`;
    const propertyId = `p-gen-${String((i % properties.length) + 1).padStart(3, "0")}`;
    const phoneMid = 700 + (i % 99);
    const phoneEnd = 1000 + ((i * 37) % 8999);

    records.push({
      id: `tn-${String(n).padStart(3, "0")}`,
      tenantName: `${first} ${last}`,
      tenantPhone: `+234 ${phoneMid} ${String(phoneEnd).padStart(4, "0")}`,
      propertyName: property.name,
      propertyAddress: property.address,
      landlordName: landlord,
      tenancyType: i % 6 === 0 ? "Commercial" : "Residential",
      startDate,
      endDate,
      rentAmount,
      rentFrequency,
      outstandingBalance,
      status,
      tenantId,
      propertyId,
      paymentHistory: [
        {
          id: `pay-gen-${n}`,
          date: startDate,
          amount: rentAmount,
          type: "rent",
          label: `${rentFrequency === "year" ? "Annual" : "Monthly"} Rent – ${startDate.slice(0, 7)}`,
          method: i % 2 === 0 ? "Bank Transfer" : "Mobile Transfer",
        },
      ],
      documents: [
        { id: `doc-gen-${n}`, name: `Lease Agreement – ${startYear}.pdf`, type: "lease", date: startDate },
      ],
      whatsappHistory: [
        {
          id: `wa-gen-${n}`,
          direction: "sent",
          body: `Hi ${first}, this is a confirmation regarding your tenancy at ${property.name}.`,
          timestamp: `${startDate}T09:00:00Z`,
        },
      ],
      invoices: [
        {
          id: `inv-gen-${n}`,
          ref: `INV-${startYear}-${String(100 + n)}`,
          date: startDate,
          amount: rentAmount,
          status: status === "outstanding" ? "overdue" : "paid",
          description: `${rentFrequency === "year" ? "Annual" : "Monthly"} Rent – ${property.name}`,
        },
      ],
    });
  }
  return records;
}


// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtCurrency(n: number) {
  return "₦" + n.toLocaleString("en-NG");
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function fmtTimestamp(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

const STATUS_CONFIG = {
  active: { label: "Active", bg: "bg-green-100", text: "text-green-700", dot: "bg-green-500" },
  expiring_soon: { label: "Expiring Soon", bg: "bg-amber-100", text: "text-amber-700", dot: "bg-amber-500" },
  outstanding: { label: "Outstanding Balance", bg: "bg-red-100", text: "text-red-700", dot: "bg-red-500" },
  ended: { label: "Ended", bg: "bg-gray-100", text: "text-gray-500", dot: "bg-gray-400" },
  holdover: { label: "Holdover", bg: "bg-gray-100", text: "text-gray-600", dot: "bg-gray-400" },
};

const MOCK_TODAY = "2026-12-08";

function isTenancyHoldover(t: Tenancy): boolean {
  if (!t.moveOutDate) return false;
  const today = new Date(MOCK_TODAY);
  const leaseEnd = new Date(t.endDate);
  const moveOut = new Date(t.moveOutDate);
  return moveOut > leaseEnd && today > leaseEnd && today <= moveOut;
}

function isTenancyEarlyMoveOut(t: Tenancy): boolean {
  if (!t.moveOutDate) return false;
  return new Date(t.moveOutDate) < new Date(t.endDate);
}

function calcTenancyHoldover(t: Tenancy) {
  if (!t.moveOutDate) return null;
  const leaseEnd = new Date(t.endDate);
  const moveOut = new Date(t.moveOutDate);
  const today = new Date(MOCK_TODAY);
  if (moveOut <= leaseEnd) return null;
  const holdoverStart = new Date(leaseEnd);
  holdoverStart.setDate(holdoverStart.getDate() + 1);
  const holdoverEnd = today < moveOut ? today : moveOut;
  const msPerDay = 1000 * 60 * 60 * 24;
  const holdoverDays = Math.max(0, Math.round((holdoverEnd.getTime() - holdoverStart.getTime()) / msPerDay) + 1);
  const dailyRate = Math.round((t.rentAmount + 50000) / 30);
  const accruedAmount = holdoverDays * dailyRate;
  const refundableDeposits = (t.fees ?? []).filter((f) => f.refundable);
  const totalDeposits = refundableDeposits.reduce((s, f) => s + f.amount, 0);
  const balance = totalDeposits - accruedAmount;
  return { holdoverDays, dailyRate, accruedAmount, refundableDeposits, totalDeposits, balance };
}

function calcTenancyEarlyRefund(t: Tenancy) {
  if (!isTenancyEarlyMoveOut(t)) return null;
  const refundableDeposits = (t.fees ?? []).filter((f) => f.refundable);
  const totalRefund = refundableDeposits.reduce((s, f) => s + f.amount, 0);
  return { refundableDeposits, totalRefund };
}

// ── Billing overrides (in-memory, shared across list + detail) ────────────────
// Keyed by tenancy ID. Stores only the fields that have been edited.
interface BillingOverride {
  rentAmount: number;
  serviceCharge: number;
  paymentFrequency: string;
}
const _billingOverrides = new Map<string, BillingOverride>();
const _billingListeners = new Set<() => void>();

function getBillingOverride(tenancyId: string): BillingOverride | null {
  return _billingOverrides.get(tenancyId) ?? null;
}

function setBillingOverride(tenancyId: string, data: BillingOverride) {
  _billingOverrides.set(tenancyId, data);
  _billingListeners.forEach((l) => l());
}

function useBillingOverride(tenancyId: string) {
  const [, forceUpdate] = useState(0);
  useMemo(() => {
    const listener = () => forceUpdate((n) => n + 1);
    _billingListeners.add(listener);
    return () => _billingListeners.delete(listener);
  }, []);
  return getBillingOverride(tenancyId);
}

// ── Tenancy List ──────────────────────────────────────────────────────────────

type SortColumn = "tenant" | "property" | "rent" | "outstanding" | "endDate" | "daysLeft" | null;
type SortDir = "asc" | "desc";
type OutstandingFilter = "has" | "none" | null;
type RentRangeFilter = "under1m" | "1m-2m" | "over2m" | null;
type ExpiryFilter = 30 | 60 | 90 | null;

interface TenancyFilters {
  outstanding: OutstandingFilter;
  rentRange: RentRangeFilter;
  expiry: ExpiryFilter;
}

const EMPTY_FILTERS: TenancyFilters = { outstanding: null, rentRange: null, expiry: null };

function activeFilterCount(f: TenancyFilters) {
  return [f.outstanding, f.rentRange, f.expiry].filter(Boolean).length;
}

function filterChips(f: TenancyFilters): { key: keyof TenancyFilters; label: string }[] {
  const chips: { key: keyof TenancyFilters; label: string }[] = [];
  if (f.outstanding === "has") chips.push({ key: "outstanding", label: "Has Outstanding Balance" });
  if (f.outstanding === "none") chips.push({ key: "outstanding", label: "No Outstanding Balance" });
  if (f.rentRange === "under1m") chips.push({ key: "rentRange", label: "Under ₦1,000,000" });
  if (f.rentRange === "1m-2m") chips.push({ key: "rentRange", label: "₦1m – ₦2m" });
  if (f.rentRange === "over2m") chips.push({ key: "rentRange", label: "Above ₦2,000,000" });
  if (f.expiry === 30) chips.push({ key: "expiry", label: "Expiring in 30 Days" });
  if (f.expiry === 60) chips.push({ key: "expiry", label: "Expiring in 60 Days" });
  if (f.expiry === 90) chips.push({ key: "expiry", label: "Expiring in 90 Days" });
  return chips;
}

function daysUntilExpiry(endDate: string): number {
  return Math.ceil((new Date(endDate).getTime() - Date.now()) / 86400000);
}

function DaysLeftCell({ endDate }: { endDate: string }) {
  const days = daysUntilExpiry(endDate);
  if (days <= 0) return <span className="text-red-500 font-medium">Expired</span>;
  if (days <= 7) return <span className="text-red-500">{days} Days</span>;
  if (days <= 30) return <span className="text-amber-500">{days} Days</span>;
  return <span className="text-gray-700">{days} Days</span>;
}

// ── Column visibility ────────────────────────────────────────────────────────

type ColumnId = "landlord" | "tenant" | "property" | "rent" | "outstanding" | "endDate" | "daysLeft";

const COLUMN_DEFS: { id: ColumnId; label: string }[] = [
  { id: "landlord", label: "Landlord" },
  { id: "tenant", label: "Tenant" },
  { id: "property", label: "Property" },
  { id: "rent", label: "Rent" },
  { id: "outstanding", label: "Outstanding" },
  { id: "endDate", label: "End Date" },
  { id: "daysLeft", label: "Days Left" },
];

// At least one of these must always stay visible — the table needs a primary identifying column.
const PRIMARY_COLUMNS: ColumnId[] = ["tenant", "property"];

const ALL_COLUMNS_VISIBLE: Record<ColumnId, boolean> = {
  landlord: true, tenant: true, property: true, rent: true, outstanding: true, endDate: true, daysLeft: true,
};

const COLUMN_VISIBILITY_STORAGE_KEY = "lizt.tenancies.columnVisibility";

function loadColumnVisibility(): Record<ColumnId, boolean> {
  if (typeof window === "undefined") return ALL_COLUMNS_VISIBLE;
  try {
    const raw = window.localStorage.getItem(COLUMN_VISIBILITY_STORAGE_KEY);
    if (!raw) return ALL_COLUMNS_VISIBLE;
    const parsed = JSON.parse(raw);
    return { ...ALL_COLUMNS_VISIBLE, ...parsed };
  } catch {
    return ALL_COLUMNS_VISIBLE;
  }
}

function saveColumnVisibility(visibility: Record<ColumnId, boolean>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COLUMN_VISIBILITY_STORAGE_KEY, JSON.stringify(visibility));
  } catch {
    // localStorage unavailable (private mode, quota, etc.) — visibility just won't persist
  }
}

function TenancyListScreen({
  onSelect,
  onMenuClick,
  isMobile,
  readOnly,
}: {
  onSelect: (t: Tenancy) => void;
  onMenuClick?: () => void;
  isMobile?: boolean;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const userRole = user?.role ?? "landlord";

  const [search, setSearch] = useState("");
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const searchWrapperRef = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState<TenancyFilters>(EMPTY_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<TenancyFilters>(EMPTY_FILTERS);
  const filterBtnRef = useRef<HTMLButtonElement>(null);
  const [filterPos, setFilterPos] = useState({ top: 0, left: 0 });
  const [sortCol, setSortCol] = useState<SortColumn>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [holdoverOnly, setHoldoverOnly] = useState(false);

  const [columnVisibility, setColumnVisibility] = useState<Record<ColumnId, boolean>>(ALL_COLUMNS_VISIBLE);
  const [columnsLoaded, setColumnsLoaded] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const columnsBtnRef = useRef<HTMLButtonElement>(null);
  const [columnsPos, setColumnsPos] = useState({ top: 0, left: 0 });

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  // ── Vacant tab state ──
  const [mainTab, setMainTab] = useState<"active" | "vacant">("active");
  const [, vacantTick] = useState(0);

  const activeCount = MOCK_TENANCIES.filter(t => t.status !== "ended").length;
  const vacantCount = MOCK_VACANT_PROPERTY_LIST.length;

  useEffect(() => subscribeToMarketingReady(() => vacantTick(n => n + 1)), []);

  useEffect(() => {
    setColumnVisibility(loadColumnVisibility());
    setColumnsLoaded(true);
  }, []);

  useEffect(() => {
    if (columnsLoaded) saveColumnVisibility(columnVisibility);
  }, [columnVisibility, columnsLoaded]);

  const visibleCount = COLUMN_DEFS.filter((c) => columnVisibility[c.id]).length;

  const toggleColumn = (id: ColumnId) => {
    setColumnVisibility((prev) => {
      const nextValue = !prev[id];
      // Block hiding a primary column if it's the last one still visible.
      if (!nextValue) {
        const stillVisiblePrimary = PRIMARY_COLUMNS.some(
          (p) => p !== id && prev[p]
        );
        if (PRIMARY_COLUMNS.includes(id) && !stillVisiblePrimary) return prev;
      }
      return { ...prev, [id]: nextValue };
    });
  };

  const openColumns = () => {
    if (columnsBtnRef.current) {
      const rect = columnsBtnRef.current.getBoundingClientRect();
      setColumnsPos({ top: rect.bottom + 8, left: Math.max(8, rect.right - 224) });
    }
    setColumnsOpen(true);
  };

  // Tracks whether the table body has scrolled beneath the sticky header, so we can add a
  // subtle border/shadow to visually separate the header from rows once scrolling begins.
  const [tableScrolled, setTableScrolled] = useState(false);
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const handleTableScroll = () => {
    setTableScrolled((tableScrollRef.current?.scrollTop ?? 0) > 0);
  };

  const handleSort = (col: SortColumn) => {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  const openFilter = () => {
    if (filterBtnRef.current) {
      const rect = filterBtnRef.current.getBoundingClientRect();
      // Anchor dropdown below button, right-aligned to button's right edge
      setFilterPos({ top: rect.bottom + 8, left: Math.max(8, rect.right - 288) });
    }
    setDraftFilters(filters);
    setFilterOpen(true);
  };
  const applyFilters = () => { setFilters(draftFilters); setFilterOpen(false); };
  const clearFilters = () => { setFilters(EMPTY_FILTERS); setFilterOpen(false); };
  const removeChip = (key: keyof TenancyFilters) => setFilters(prev => ({ ...prev, [key]: null }));
  const chips = filterChips(filters);

  const sorted = useMemo(() => {
    const base = MOCK_TENANCIES.filter((t) => {
      if (t.status === "ended") return false;
      if (holdoverOnly && !isTenancyHoldover(t)) return false;
      const q = search.toLowerCase();
      if (q && !t.tenantName.toLowerCase().includes(q) && !t.propertyName.toLowerCase().includes(q)) return false;
      if (filters.outstanding === "has" && t.outstandingBalance <= 0) return false;
      if (filters.outstanding === "none" && t.outstandingBalance > 0) return false;
      if (filters.rentRange === "under1m" && t.rentAmount >= 1_000_000) return false;
      if (filters.rentRange === "1m-2m" && (t.rentAmount < 1_000_000 || t.rentAmount > 2_000_000)) return false;
      if (filters.rentRange === "over2m" && t.rentAmount <= 2_000_000) return false;
      if (filters.expiry) {
        const days = daysUntilExpiry(t.endDate);
        if (days < 0 || days > filters.expiry) return false;
      }
      return true;
    });
    if (!sortCol) return base;
    return [...base].sort((a, b) => {
      let diff = 0;
      if (sortCol === "tenant") diff = a.tenantName.localeCompare(b.tenantName);
      if (sortCol === "property") diff = a.propertyName.localeCompare(b.propertyName);
      if (sortCol === "rent") diff = a.rentAmount - b.rentAmount;
      if (sortCol === "outstanding") diff = a.outstandingBalance - b.outstandingBalance;
      if (sortCol === "endDate") diff = new Date(a.endDate).getTime() - new Date(b.endDate).getTime();
      if (sortCol === "daysLeft") diff = daysUntilExpiry(a.endDate) - daysUntilExpiry(b.endDate);
      return sortDir === "asc" ? diff : -diff;
    });
  }, [search, filters, sortCol, sortDir, holdoverOnly]);

  // Reset to page 1 whenever the result set changes shape (new search, filters, sort, or page
  // size) — navigating between pages of the same result set should NOT trigger this.
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filters, sortCol, sortDir, itemsPerPage]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginated = useMemo(
    () => sorted.slice((safeCurrentPage - 1) * itemsPerPage, safeCurrentPage * itemsPerPage),
    [sorted, safeCurrentPage, itemsPerPage]
  );
  const rangeStart = sorted.length === 0 ? 0 : (safeCurrentPage - 1) * itemsPerPage + 1;
  const rangeEnd = Math.min(safeCurrentPage * itemsPerPage, sorted.length);

  function getPageNumbers(): (number | string)[] {
    const maxVisible = 5;
    if (totalPages <= maxVisible) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | string)[] = [1];
    let start = Math.max(2, safeCurrentPage - 1);
    let end = Math.min(totalPages - 1, safeCurrentPage + 1);
    if (safeCurrentPage <= 2) end = Math.min(totalPages - 1, 4);
    if (safeCurrentPage >= totalPages - 1) start = Math.max(2, totalPages - 3);
    if (start > 2) pages.push("...");
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < totalPages - 1) pages.push("...");
    pages.push(totalPages);
    return pages;
  }

  function FilterBtn({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
          active ? "border-[#FF5000] bg-[#FFF3EB] text-[#FF5000]" : "border-gray-200 text-gray-600 hover:border-gray-300 bg-white"
        }`}
      >
        {label}
      </button>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#F8F7F4] overflow-hidden">

      {/* Unified header — title + search + filter */}
      <div className="lg:fixed top-0 right-0 left-0 lg:left-72 z-20 bg-white shadow-sm">
        {/* Title row */}
        <div className="px-4 lg:px-8 py-4 flex items-center gap-3">
          {isMobile && onMenuClick && (
            <button onClick={onMenuClick} className="shrink-0 h-9 w-9 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-slate-100">
              <svg className="w-5 h-5 text-slate-900" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
            </button>
          )}
          <h1 className="text-lg font-semibold text-slate-900">Tenancies</h1>
        </div>

        <div className="border-t border-gray-200" />

        {/* Main tab bar */}
        <div className="px-4 lg:px-8 border-b border-gray-100 flex gap-0">
          {(["active", "vacant"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setMainTab(tab)}
              className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 -mb-px ${
                mainTab === tab
                  ? "border-[#FF5000] text-[#FF5000]"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "active" ? "Active" : "Vacant"}
              <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${
                mainTab === tab ? "bg-[#FFF3EB] text-[#FF5000]" : "bg-gray-100 text-gray-500"
              }`}>
                {tab === "active" ? activeCount : vacantCount}
              </span>
            </button>
          ))}
        </div>

        {/* Search + filter row — active tab only */}
        {mainTab === "active" && (
        <div className="px-4 lg:px-8 py-4 flex flex-wrap items-center gap-2">
          <div ref={searchWrapperRef} className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => setShowGlobalSearch(true)}
              onBlur={() => setTimeout(() => setShowGlobalSearch(false), 150)}
              placeholder="Search landlords, properties, tenants..."
              className="pl-10 h-9 bg-gray-50 border-gray-200 focus:bg-white focus:ring-1 focus:ring-orange-200 text-sm"
            />
            {showGlobalSearch && search.length >= 2 && (
              <GlobalSearchDropdown
                query={search}
                anchorRef={searchWrapperRef}
                onClose={() => { setShowGlobalSearch(false); setSearch(""); }}
              />
            )}
          </div>
          <div className="relative">
            <button
              ref={filterBtnRef}
              type="button"
              onClick={openFilter}
              title="Filter tenancies"
              className={`flex items-center gap-1.5 h-9 px-3 rounded-lg border text-sm font-medium transition-colors ${
                activeFilterCount(filters) > 0
                  ? "border-[#FF5000] text-[#FF5000] bg-[#FFF3EB]"
                  : "border-gray-200 text-gray-500 hover:text-gray-700 hover:border-gray-300 bg-white"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Filter</span>
              {activeFilterCount(filters) > 0 && (
                <span className="w-4 h-4 rounded-full bg-[#FF5000] text-white text-[10px] font-bold flex items-center justify-center">
                  {activeFilterCount(filters)}
                </span>
              )}
            </button>

            {/* Filter dropdown — rendered via portal to escape overflow:hidden containers */}
            {filterOpen && typeof document !== "undefined" && createPortal(
              <>
                <div className="fixed inset-0 z-[90]" onClick={() => setFilterOpen(false)} />
                <div className="fixed z-[100] w-72 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden"
                  style={{ top: filterPos.top, left: filterPos.left }}>
                  <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-900">Filters</p>
                    <button onClick={() => setFilterOpen(false)} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
                  </div>

                  <div className="px-4 py-4 space-y-5">
                    {/* Outstanding Balance */}
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Outstanding Balance</p>
                      <div className="flex flex-wrap gap-2">
                        <FilterBtn label="Has Outstanding" active={draftFilters.outstanding === "has"} onClick={() => setDraftFilters(f => ({ ...f, outstanding: f.outstanding === "has" ? null : "has" }))} />
                        <FilterBtn label="No Outstanding" active={draftFilters.outstanding === "none"} onClick={() => setDraftFilters(f => ({ ...f, outstanding: f.outstanding === "none" ? null : "none" }))} />
                      </div>
                    </div>

                    {/* Rent Range */}
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Rent Range</p>
                      <div className="flex flex-wrap gap-2">
                        <FilterBtn label="Under ₦1m" active={draftFilters.rentRange === "under1m"} onClick={() => setDraftFilters(f => ({ ...f, rentRange: f.rentRange === "under1m" ? null : "under1m" }))} />
                        <FilterBtn label="₦1m – ₦2m" active={draftFilters.rentRange === "1m-2m"} onClick={() => setDraftFilters(f => ({ ...f, rentRange: f.rentRange === "1m-2m" ? null : "1m-2m" }))} />
                        <FilterBtn label="Above ₦2m" active={draftFilters.rentRange === "over2m"} onClick={() => setDraftFilters(f => ({ ...f, rentRange: f.rentRange === "over2m" ? null : "over2m" }))} />
                      </div>
                    </div>

                    {/* Expiry */}
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Tenancy End Date</p>
                      <div className="flex flex-wrap gap-2">
                        {([30, 60, 90] as const).map(d => (
                          <FilterBtn key={d} label={`Expiring in ${d}d`} active={draftFilters.expiry === d} onClick={() => setDraftFilters(f => ({ ...f, expiry: f.expiry === d ? null : d }))} />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-gray-100 flex gap-2 justify-end">
                    <button onClick={() => setDraftFilters(EMPTY_FILTERS)} className="px-3 py-1.5 text-xs text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">Reset</button>
                    <button onClick={applyFilters} className="px-3 py-1.5 text-xs font-medium text-white bg-[#FF5000] rounded-lg hover:bg-[#e04600] transition-colors">Apply</button>
                  </div>
                </div>
              </>,
              document.body
            )}
          </div>

          <div className="relative">
            <button
              ref={columnsBtnRef}
              type="button"
              onClick={openColumns}
              title="Manage columns"
              className={`flex items-center gap-1.5 h-9 px-3 rounded-lg border text-sm font-medium transition-colors ${
                visibleCount < COLUMN_DEFS.length
                  ? "border-[#FF5000] text-[#FF5000] bg-[#FFF3EB]"
                  : "border-gray-200 text-gray-500 hover:text-gray-700 hover:border-gray-300 bg-white"
              }`}
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Columns</span>
            </button>

            {/* Columns popover — rendered via portal to escape overflow:hidden containers */}
            {columnsOpen && typeof document !== "undefined" && createPortal(
              <>
                <div className="fixed inset-0 z-[90]" onClick={() => setColumnsOpen(false)} />
                <div className="fixed z-[100] w-56 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden"
                  style={{ top: columnsPos.top, left: columnsPos.left }}>
                  <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-900">Columns</p>
                    <button onClick={() => setColumnsOpen(false)} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
                  </div>
                  <div className="px-2 py-2 max-h-72 overflow-y-auto">
                    {COLUMN_DEFS.map((col) => {
                      const isLastPrimary =
                        PRIMARY_COLUMNS.includes(col.id) &&
                        columnVisibility[col.id] &&
                        !PRIMARY_COLUMNS.some((p) => p !== col.id && columnVisibility[p]);
                      return (
                        <label
                          key={col.id}
                          className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm ${
                            isLastPrimary ? "text-gray-400 cursor-not-allowed" : "text-gray-700 hover:bg-gray-50 cursor-pointer"
                          }`}
                          title={isLastPrimary ? "At least one of Tenant or Property must stay visible" : undefined}
                        >
                          <input
                            type="checkbox"
                            checked={columnVisibility[col.id]}
                            disabled={isLastPrimary}
                            onChange={() => toggleColumn(col.id)}
                            className="w-4 h-4 rounded border-gray-300 text-[#FF5000] focus:ring-[#FF5000] focus:ring-offset-0 disabled:opacity-50"
                          />
                          {col.label}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </>,
              document.body
            )}
          </div>

          {/* ── Holdover filter pills ── */}
          <div className="flex items-center gap-1 ml-1">
            <button
              type="button"
              onClick={() => setHoldoverOnly(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                !holdoverOnly ? "border-[#FF5000] bg-[#FFF3EB] text-[#FF5000]" : "border-gray-200 text-gray-600 hover:border-gray-300 bg-white"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setHoldoverOnly(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                holdoverOnly ? "border-[#FF5000] bg-[#FFF3EB] text-[#FF5000]" : "border-gray-200 text-gray-600 hover:border-gray-300 bg-white"
              }`}
            >
              Holdover
            </button>
          </div>

          {/* ── Late payments toolbar chip ── */}
          {!readOnly && LATE_PAYMENTS_SUMMARY.count > 0 && (
            <button
              onClick={() => router.push(`/${userRole}/late-payments`)}
              className="flex items-center gap-1.5 h-9 px-3 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-medium transition-colors shrink-0 ml-auto"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {LATE_PAYMENTS_SUMMARY.count} late
              <span className="text-red-400 select-none">·</span>
              ₦{(LATE_PAYMENTS_SUMMARY.totalOverdue / 1_000_000).toFixed(1)}M
            </button>
          )}
        </div>
        )} {/* end mainTab === "active" search row */}

        {/* Active filter chips — active tab only */}
        {mainTab === "active" && chips.length > 0 && (
          <div className="px-4 lg:px-8 pb-3 flex flex-wrap gap-2 items-center">
            {chips.map(({ key, label }) => (
              <span key={key} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-100 text-xs text-gray-700 font-medium">
                {label}
                <button onClick={() => removeChip(key)} className="text-gray-400 hover:text-gray-600 ml-0.5">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <button onClick={clearFilters} className="text-xs text-[#FF5000] hover:underline font-medium ml-1">
              Clear All
            </button>
          </div>
        )}
      </div>{/* end unified header */}

      <div className={`flex-1 overflow-y-auto ${mainTab === "active" ? "lg:pt-[174px]" : "lg:pt-[112px]"}`}>
        <div className="px-4 sm:px-6 pt-6 pb-5">

        {/* ── Vacant tab content ── */}
        {mainTab === "vacant" && (
          <>
            {MOCK_VACANT_PROPERTY_LIST.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-100 p-12 text-center shadow-sm">
                <p className="text-gray-700 text-sm font-medium mb-1">No vacant properties right now.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {MOCK_VACANT_PROPERTY_LIST.map((vp) => {
                  const isReady = isMarketingReadyById(vp.id);
                  return (
                    <div
                      key={vp.id}
                      className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden"
                    >
                      <div className="px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
                        {/* Clickable area: name + address */}
                        <button
                          type="button"
                          onClick={() => router.push(`/${userRole}/property-detail/${vp.id}`)}
                          className="min-w-0 flex-1 text-left group"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-gray-900 text-sm group-hover:text-[#FF5000] transition-colors">{vp.name}</p>
                            {isReady && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-100">
                                <CheckCircle className="w-3 h-3" />
                                Ready for marketing
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5">{vp.address}</p>
                        </button>
                        {/* Marketing toggle — separate from navigation */}
                        <button
                          type="button"
                          onClick={() => toggleMarketingReady(vp.id)}
                          className={`shrink-0 flex items-center gap-1.5 h-8 px-3 rounded-lg border text-xs font-medium transition-colors ${
                            isReady
                              ? "border-green-300 bg-green-50 text-green-700 hover:bg-green-100"
                              : "border-gray-200 text-gray-600 hover:border-gray-300 bg-white"
                          }`}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          {isReady ? "Unmark" : "Ready for marketing"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {mainTab === "active" && sorted.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center shadow-sm">
            <p className="text-gray-700 text-sm font-medium mb-1">No tenancies found</p>
            <p className="text-gray-400 text-xs">Try adjusting your search or filters.</p>
          </div>
        )}
        {mainTab === "active" && sorted.length > 0 && (
          <>
            {/* ── Desktop table ── */}
            <div className="hidden sm:block bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div
                ref={tableScrollRef}
                onScroll={handleTableScroll}
                className="max-h-[70vh] overflow-y-auto"
              >
              <table className="w-full text-sm">
                <thead
                  className={`bg-gray-50 border-b sticky top-0 z-10 transition-shadow duration-150 ${
                    tableScrolled ? "border-gray-300 shadow-sm" : "border-gray-200"
                  }`}
                >
                  <tr>
                    {columnVisibility.landlord && (
                      <th className="text-left px-6 py-3">
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Landlord</span>
                      </th>
                    )}
                    {columnVisibility.tenant && (
                      <th className="text-left px-4 py-3 first:pl-6">
                        <button onClick={() => handleSort("tenant")} className="flex items-center gap-0.5 text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-[#FF5000] transition-colors">
                          Tenant                      </button>
                      </th>
                    )}
                    {columnVisibility.property && (
                      <th className="text-left px-4 py-3 first:pl-6">
                        <button onClick={() => handleSort("property")} className="flex items-center gap-0.5 text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-[#FF5000] transition-colors">
                          Property                      </button>
                      </th>
                    )}
                    {columnVisibility.rent && (
                      <th className="text-left px-4 py-3 first:pl-6">
                        <button onClick={() => handleSort("rent")} className="flex items-center gap-0.5 text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-[#FF5000] transition-colors">
                          Rent                      </button>
                      </th>
                    )}
                    {columnVisibility.outstanding && (
                      <th className="text-left px-4 py-3 first:pl-6">
                        <button onClick={() => handleSort("outstanding")} className="flex items-center gap-0.5 text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-[#FF5000] transition-colors">
                          Outstanding                      </button>
                      </th>
                    )}
                    {columnVisibility.endDate && (
                      <th className="text-left px-4 py-3 first:pl-6">
                        <button onClick={() => handleSort("endDate")} className="flex items-center gap-0.5 text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-[#FF5000] transition-colors">
                          End Date                      </button>
                      </th>
                    )}
                    {columnVisibility.daysLeft && (
                      <th className="text-left px-4 py-3 pr-6 first:pl-6">
                        <button onClick={() => handleSort("daysLeft")} className="flex items-center gap-0.5 text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-[#FF5000] transition-colors">
                          Days Left
                        </button>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginated.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => onSelect(t)}
                      className="bg-white hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      {columnVisibility.landlord && (
                        <td className="px-6 py-4 text-gray-600 text-sm">{t.landlordName}</td>
                      )}
                      {columnVisibility.tenant && (
                        <td className="px-4 py-4 first:pl-6">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              onClick={(e) => { e.stopPropagation(); router.push(`/${userRole}/kyc-application-detail/${t.tenantId}`); }}
                              className="font-medium text-gray-900 hover:text-[#FF5000] hover:underline transition-colors text-left"
                            >
                              {t.tenantName}
                            </button>
                            {isTenancyHoldover(t) && (
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 shrink-0">
                                Holdover
                              </span>
                            )}
                          </div>
                        </td>
                      )}
                      {columnVisibility.property && (
                        <td className="px-4 py-4 first:pl-6">
                          <button
                            onClick={(e) => { e.stopPropagation(); router.push(`/${userRole}/property-detail/${t.propertyId}`); }}
                            className="text-gray-600 hover:text-[#FF5000] hover:underline transition-colors text-left"
                          >
                            {t.propertyName}
                          </button>
                        </td>
                      )}
                      {columnVisibility.rent && (
                        <td className="px-4 py-4 first:pl-6 text-gray-900 tabular-nums">{fmtCurrency(t.rentAmount)}</td>
                      )}
                      {columnVisibility.outstanding && (
                        <td className="px-4 py-4 first:pl-6 tabular-nums">
                          {t.outstandingBalance > 0
                            ? <span className="text-red-600 font-medium">{fmtCurrency(t.outstandingBalance)}</span>
                            : <span className="text-gray-400">—</span>}
                        </td>
                      )}
                      {columnVisibility.endDate && (
                        <td className="px-4 py-4 first:pl-6 text-gray-900 whitespace-nowrap">
                          {fmtDate(t.endDate)}
                        </td>
                      )}
                      {columnVisibility.daysLeft && (
                        <td className="px-4 py-4 pr-6 first:pl-6 text-sm whitespace-nowrap">
                          <DaysLeftCell endDate={t.endDate} />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>

            {/* ── Mobile cards ── */}
            <div className="sm:hidden bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden divide-y divide-gray-100">
              {paginated.map((t) => (
                <div
                  key={t.id}
                  onClick={() => onSelect(t)}
                  className="px-4 py-4 cursor-pointer hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-gray-900">{t.tenantName}</p>
                        {isTenancyHoldover(t) && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                            Holdover
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{t.propertyName}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{t.landlordName}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300 shrink-0 mt-0.5" />
                  </div>
                  <div className="grid grid-cols-3 gap-x-3 text-xs">
                    <div>
                      <p className="text-gray-400 mb-0.5">Rent</p>
                      <p className="text-gray-900 font-medium">{fmtCurrency(t.rentAmount)}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 mb-0.5">Outstanding</p>
                      <p className={t.outstandingBalance > 0 ? "text-red-600 font-medium" : "text-gray-400"}>
                        {t.outstandingBalance > 0 ? fmtCurrency(t.outstandingBalance) : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400 mb-0.5">Days Left</p>
                      <DaysLeftCell endDate={t.endDate} />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* ── Pagination ── */}
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-gray-500 order-2 sm:order-1">
                <span className="whitespace-nowrap">
                  {sorted.length === 0
                    ? "No tenancies"
                    : `Showing ${rangeStart}–${rangeEnd} of ${sorted.length} tenancies`}
                </span>
                <div className="flex items-center gap-1.5 ml-2">
                  <span className="whitespace-nowrap hidden sm:inline">Rows per page</span>
                  <Select value={String(itemsPerPage)} onValueChange={(v) => setItemsPerPage(Number(v))}>
                    <SelectTrigger className="h-8 w-[70px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[10, 20, 50, 100].map((n) => (
                        <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-1.5 order-1 sm:order-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safeCurrentPage === 1}
                  className="h-8 w-8 rounded-lg border-gray-200 hover:bg-[#FFF3EB] hover:border-[#FF5000] disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:border-gray-200"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>

                {getPageNumbers().map((page, index) =>
                  typeof page === "number" ? (
                    <Button
                      key={index}
                      variant={safeCurrentPage === page ? "default" : "outline"}
                      onClick={() => setCurrentPage(page)}
                      className={`h-8 w-8 rounded-lg text-xs p-0 ${
                        safeCurrentPage === page
                          ? "bg-white border-2 border-[#FF5000] text-[#FF5000] hover:bg-[#FFF3EB]"
                          : "border-gray-200 hover:bg-[#FFF3EB] hover:border-[#FF5000]"
                      }`}
                    >
                      {page}
                    </Button>
                  ) : (
                    <span key={index} className="px-0.5 text-gray-400 text-xs">{page}</span>
                  )
                )}

                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safeCurrentPage === totalPages}
                  className="h-8 w-8 rounded-lg border-gray-200 hover:bg-[#FFF3EB] hover:border-[#FF5000] disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:border-gray-200"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        )}
        </div>
      </div>

    </div>
  );
}

// ── Tenancy Detail ────────────────────────────────────────────────────────────

type DetailTab = "overview";

function TenancyDetailScreen({
  tenancy,
  onBack,
  onOpenSettings,
  isMobile,
  readOnly,
}: {
  tenancy: Tenancy;
  onBack: () => void;
  onOpenSettings: (t: Tenancy) => void;
  isMobile?: boolean;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const userRole = user?.role ?? "landlord";
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const [msgInput, setMsgInput] = useState("");
  const [editBillingOpen, setEditBillingOpen] = useState(false);
  const [showBillingBreakdown, setShowBillingBreakdown] = useState(false);
  const [showEndTenancyModal, setShowEndTenancyModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const upcomingInvoice = MOCK_INVOICES.find(i => i.status === "upcoming") ?? MOCK_INVOICES[0];
  const [showRenewTenancyModal, setShowRenewTenancyModal] = useState(false);
  const [showEditTenancyModal, setShowEditTenancyModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoiceStep, setInvoiceStep] = useState<"form" | "preview">("form");

  // Holdover local state
  const [localMoveOutDate, setLocalMoveOutDate] = useState<string | undefined>(tenancy.moveOutDate);
  const [localFees, setLocalFees] = useState<TenancyFee[]>(tenancy.fees ?? []);
  const moveOutTriggerRef = useRef<HTMLButtonElement>(null);
  const [showMoveOutDrawer, setShowMoveOutDrawer] = useState(false);
  const [moveOutStep, setMoveOutStep] = useState<"form" | "confirm">("form");
  const [moveOutDateInput, setMoveOutDateInput] = useState("");
  const [moveOutReason, setMoveOutReason] = useState("");
  const [moveOutErrors, setMoveOutErrors] = useState({ date: "", reason: "" });
  const [isSavingMoveOut, setIsSavingMoveOut] = useState(false);
  const [showAddFeeDialog, setShowAddFeeDialog] = useState(false);
  const [feeForm, setFeeForm] = useState({ name: "", amount: "", refundable: false });
  const [feeErrors, setFeeErrors] = useState({ name: "", amount: "" });
  const [showRefundDialog, setShowRefundDialog] = useState(false);
  const [refundStep, setRefundStep] = useState<"form" | "confirm">("form");
  const [isSendingRefund, setIsSendingRefund] = useState(false);

  const effectiveMoveOut = localMoveOutDate ?? null;
  const isHoldover = isTenancyHoldover({ ...tenancy, moveOutDate: effectiveMoveOut ?? undefined });
  const isEarlyMoveOut = isTenancyEarlyMoveOut({ ...tenancy, moveOutDate: effectiveMoveOut ?? undefined });
  const holdoverFigures = calcTenancyHoldover({ ...tenancy, moveOutDate: effectiveMoveOut ?? undefined, fees: localFees });
  const earlyMoveOutRefund = calcTenancyEarlyRefund({ ...tenancy, moveOutDate: effectiveMoveOut ?? undefined, fees: localFees });

  const moveOutPreview = (() => {
    if (!moveOutDateInput) return null;
    const leaseEnd = new Date(tenancy.endDate);
    const moveOut = new Date(moveOutDateInput);
    const today = new Date(MOCK_TODAY);
    if (moveOut > leaseEnd && today > leaseEnd) {
      const holdoverStart = new Date(leaseEnd);
      holdoverStart.setDate(holdoverStart.getDate() + 1);
      const holdoverEnd = today < moveOut ? today : moveOut;
      const days = Math.max(0, Math.round((holdoverEnd.getTime() - holdoverStart.getTime()) / (1000 * 60 * 60 * 24)) + 1);
      const dailyRate = Math.round((tenancy.rentAmount + 50000) / 30);
      return { scenario: "holdover" as const, days, dailyRate, accrued: days * dailyRate };
    }
    if (moveOut < leaseEnd) return { scenario: "early" as const };
    return { scenario: "same" as const };
  })();

  const validateMoveOutForm = () => {
    const errs = { date: "", reason: "" };
    let valid = true;
    if (!moveOutDateInput) { errs.date = "Date is required"; valid = false; }
    if (!moveOutReason.trim()) { errs.reason = "Reason is required"; valid = false; }
    else if (moveOutReason.trim().length < 10) { errs.reason = "Please provide more detail (at least 10 characters)"; valid = false; }
    setMoveOutErrors(errs);
    return valid;
  };

  const handleSaveMoveOutDate = async () => {
    setIsSavingMoveOut(true);
    await new Promise((r) => setTimeout(r, 800));
    setLocalMoveOutDate(moveOutDateInput);
    setIsSavingMoveOut(false);
    setShowMoveOutDrawer(false);
    setMoveOutStep("form");
    setMoveOutDateInput("");
    setMoveOutReason("");
    toast.success("Move-out date updated");
    setTimeout(() => moveOutTriggerRef.current?.focus(), 100);
  };

  const handleAddFee = () => {
    const errs = { name: "", amount: "" };
    let valid = true;
    if (!feeForm.name.trim()) { errs.name = "Fee name is required"; valid = false; }
    const n = parseFloat(feeForm.amount.replace(/,/g, ""));
    if (!feeForm.amount.trim()) { errs.amount = "Amount is required"; valid = false; }
    else if (isNaN(n) || n <= 0) { errs.amount = "Enter a valid amount"; valid = false; }
    setFeeErrors(errs);
    if (!valid) return;
    setLocalFees((prev) => [...prev, { id: `fee-${Date.now()}`, name: feeForm.name.trim(), amount: n, refundable: feeForm.refundable, date: MOCK_TODAY }]);
    setFeeForm({ name: "", amount: "", refundable: false });
    setFeeErrors({ name: "", amount: "" });
    setShowAddFeeDialog(false);
    toast.success("Fee added");
  };

  const handleSendRefund = async () => {
    setIsSendingRefund(true);
    await new Promise((r) => setTimeout(r, 800));
    setIsSendingRefund(false);
    setShowRefundDialog(false);
    setRefundStep("form");
    toast.success("Refund initiated");
  };
  const [invoiceForm, setInvoiceForm] = useState<{
    items: { feeName: string; amount: string }[];
    dueDate: Date | null;
    frequency: "one_time" | "weekly" | "monthly" | "quarterly" | "annually";
  }>({ items: [{ feeName: "", amount: "" }], dueDate: null, frequency: "one_time" });
  const [invoiceItemErrors, setInvoiceItemErrors] = useState<{ feeName: string; amount: string }[]>([{ feeName: "", amount: "" }]);
  const [invoiceDueDateError, setInvoiceDueDateError] = useState("");

  const resetInvoiceModal = () => {
    setInvoiceStep("form");
    setInvoiceForm({ items: [{ feeName: "", amount: "" }], dueDate: null, frequency: "one_time" });
    setInvoiceItemErrors([{ feeName: "", amount: "" }]);
    setInvoiceDueDateError("");
  };

  const invoiceTotal = invoiceForm.items.reduce((sum, item) => {
    const n = parseFloat(item.amount.replace(/,/g, ""));
    return sum + (isNaN(n) ? 0 : n);
  }, 0);

  const validateInvoiceForm = () => {
    let valid = true;
    const errs = invoiceForm.items.map((item) => {
      const e = { feeName: "", amount: "" };
      if (!item.feeName.trim()) { e.feeName = "Fee name is required"; valid = false; }
      const n = parseFloat(item.amount.replace(/,/g, ""));
      if (!item.amount.trim() || isNaN(n) || n <= 0) { e.amount = "Enter a valid amount"; valid = false; }
      return e;
    });
    setInvoiceItemErrors(errs);
    if (!invoiceForm.dueDate) { setInvoiceDueDateError("Due date is required"); valid = false; }
    return valid;
  };

  const billingOverride = useBillingOverride(tenancy.id);
  const effectiveRent = billingOverride?.rentAmount ?? tenancy.rentAmount;
  const effectiveServiceCharge = billingOverride?.serviceCharge ?? 0;
  const effectivePaymentFrequency = billingOverride?.paymentFrequency ?? (tenancy.rentFrequency === "year" ? "Annually" : "Monthly");

  const handleSaveBilling = useCallback((data: EditTenancyData) => {
    setBillingOverride(tenancy.id, {
      rentAmount: data.rentAmount,
      serviceCharge: data.serviceCharge,
      paymentFrequency: data.paymentFrequency,
    });
    setEditBillingOpen(false);
    toast.success("Billing updated.");
  }, [tenancy.id]);

  const s = STATUS_CONFIG[tenancy.status];

  const tabs: { id: DetailTab; label: string }[] = [
    { id: "overview", label: "Overview" },

  ];

  const handleAction = (label: string) => {
    toast.success(`${label} — sent via WhatsApp.`);
  };

  return (
    <div className="flex flex-col h-full bg-[#F8F7F4] overflow-hidden">
      {/* Top nav */}
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3 flex items-center gap-3 shrink-0">
        <button
          onClick={onBack}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">Tenancy Details</p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 shrink-0 overflow-x-auto">
        <div className="flex gap-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? "border-[#FF5000] text-[#FF5000]"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">

        {/* ── Overview ── */}
        {activeTab === "overview" && (
          <div className="bg-white rounded-xl shadow-sm p-8 max-w-5xl">
            {/* Tenant block */}
            <div className="flex items-start gap-5 mb-8 pb-8 border-b border-gray-100">
              <div className="w-12 h-12 rounded-full bg-[#FFF3EB] flex items-center justify-center shrink-0">
                <User className="w-6 h-6 text-[#FF5000]" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <button
                    onClick={() => router.push(`/${userRole}/kyc-application-detail/${tenancy.tenantId}`)}
                    className="flex items-center gap-1 text-gray-900 font-semibold underline decoration-[#FF5000] underline-offset-2 hover:decoration-2 transition-all cursor-pointer text-left"
                  >
                    <span>{tenancy.tenantName}</span>
                  </button>
                  {isHoldover && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      Holdover
                    </span>
                  )}
                </div>
                {isHoldover && effectiveMoveOut && (
                  <p className="text-xs text-gray-400 mb-1">
                    Holdover until {new Date(effectiveMoveOut).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                )}
                <button
                  onClick={() => router.push(`/${userRole}/property-detail/${tenancy.propertyId}`)}
                  className="flex items-center gap-1 text-gray-900 text-sm underline decoration-[#FF5000] underline-offset-2 hover:decoration-2 transition-all cursor-pointer text-left"
                >
                  <span>{tenancy.propertyName}</span>
                </button>
                {tenancy.outstandingBalance > 0 && (
                  <div className="mt-2">
                    <p className="text-xs text-gray-400">Outstanding Balance</p>
                    <p className="text-base font-bold text-red-500">{fmtCurrency(tenancy.outstandingBalance)}</p>
                  </div>
                )}
              </div>
              {!readOnly && (
              <div className="flex items-start gap-4 shrink-0">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors" aria-label="Tenancy actions">
                      <MoreHorizontal className="w-5 h-5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48 bg-white border-gray-200 shadow-lg">
                    <DropdownMenuItem onClick={() => setShowRenewTenancyModal(true)} className="gap-2 cursor-pointer text-gray-700">
                      <RefreshCw className="w-4 h-4 text-gray-400" /> Renew Tenancy
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setShowEditTenancyModal(true)} className="gap-2 cursor-pointer text-gray-700">
                      <Edit className="w-4 h-4 text-gray-400" /> Edit Tenancy
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onOpenSettings(tenancy)} className="gap-2 cursor-pointer text-gray-700">
                      <Settings className="w-4 h-4 text-gray-400" /> Tenancy Settings
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setShowEndTenancyModal(true)} className="gap-2 cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50">
                      <AlertCircle className="w-4 h-4" /> End Tenancy
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              )}
            </div>

            {/* Tenancy info grid */}
            <div className="mb-4 grid grid-cols-2 sm:grid-cols-3 gap-x-20 gap-y-6">
              <div>
                <p className="text-xs text-gray-400 mb-1">Tenancy Type</p>
                <p className="text-sm text-gray-900 font-medium">{tenancy.rentFrequency === "year" ? "Annually" : "Monthly"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Tenancy Start Date</p>
                <p className="text-sm text-gray-900 font-medium">{fmtDate(tenancy.startDate)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Lease End Date</p>
                <p className="text-sm text-gray-900 font-medium">{fmtDate(tenancy.endDate)}</p>
              </div>
              {effectiveMoveOut && (
                <div>
                  <p className="text-xs text-gray-400 mb-1">Move-out Date</p>
                  <p className={`text-sm font-medium ${isHoldover ? "text-orange-600" : "text-gray-900"}`}>
                    {fmtDate(effectiveMoveOut)}
                  </p>
                </div>
              )}
            </div>

            {!readOnly && (
              <div className="mb-8">
                <button
                  ref={moveOutTriggerRef}
                  onClick={() => { setMoveOutStep("form"); setMoveOutDateInput(localMoveOutDate ?? ""); setMoveOutReason(""); setShowMoveOutDrawer(true); }}
                  className="text-xs font-medium text-[#FF5000] hover:underline border border-[#FF5000] rounded-lg px-3 py-1.5"
                >
                  Change move-out date
                </button>
              </div>
            )}

            {/* Charges grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-20 gap-y-7 mb-10">
              <div>
                <p className="text-xs text-gray-400 mb-1">Rent</p>
                <p className="text-sm font-semibold text-gray-900 tabular-nums">{fmtCurrency(tenancy.rentAmount)}</p>
                <p className="text-xs text-gray-400 mt-1">{tenancy.rentFrequency === "year" ? "Annually" : "Monthly"} · Next due: {fmtDate(tenancy.endDate)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Service Charge</p>
                <p className="text-sm font-semibold text-gray-900 tabular-nums">₦50,000</p>
                <p className="text-xs text-gray-400 mt-1">Annually · Next due: {fmtDate(tenancy.endDate)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Legal Fee</p>
                <p className="text-sm font-semibold text-gray-900 tabular-nums">₦30,000</p>
                <p className="text-xs text-gray-400 mt-1">One-time · Due: {fmtDate(tenancy.endDate)}</p>
              </div>
            </div>

            {/* Holdover Charges - internal only */}
            {isHoldover && holdoverFigures && (
              <div className="mb-8 pt-6 border-t border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xl font-bold text-gray-900">Holdover Charges</p>
                    <p className="text-xs text-gray-400 mt-0.5">Internal only</p>
                  </div>
                  {!readOnly && (
                    <button
                      onClick={() => setShowAddFeeDialog(true)}
                      className="text-xs font-medium text-[#FF5000] hover:underline border border-[#FF5000] rounded-lg px-3 py-1.5"
                    >
                      Add fee
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-20 gap-y-5 mb-4">
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Days in holdover</p>
                    <p className="text-sm font-semibold text-gray-900">{holdoverFigures.holdoverDays} days</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Daily rate</p>
                    <p className="text-sm font-semibold text-gray-900">{fmtCurrency(holdoverFigures.dailyRate)}/day</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Accrued charges</p>
                    <p className="text-sm font-semibold text-gray-900">{fmtCurrency(holdoverFigures.accruedAmount)}</p>
                  </div>
                </div>
                {holdoverFigures.refundableDeposits.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs text-gray-400 mb-2">Refundable deposits held</p>
                    <div className="space-y-1">
                      {holdoverFigures.refundableDeposits.map((f) => (
                        <div key={f.id} className="flex justify-between text-sm">
                          <span className="text-gray-700">{f.name}</span>
                          <span className="text-gray-900">{fmtCurrency(f.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className={`pt-3 border-t ${holdoverFigures.balance < 0 ? "border-red-100" : "border-gray-100"}`}>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">Balance (deposits minus charges)</span>
                    <span className={`text-sm font-semibold ${holdoverFigures.balance < 0 ? "text-red-600" : "text-green-600"}`}>
                      {holdoverFigures.balance < 0 ? "-" : ""}{fmtCurrency(Math.abs(holdoverFigures.balance))}
                    </span>
                  </div>
                  {holdoverFigures.balance < 0 && (
                    <p className="text-xs text-red-500 mt-1">Charges exceed deposits held.</p>
                  )}
                </div>
                {localFees.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs text-gray-400 mb-2">Fees on record</p>
                    <div className="space-y-1">
                      {localFees.map((f) => (
                        <div key={f.id} className="flex justify-between text-sm items-center">
                          <span className="text-gray-700">
                            {f.name}
                            {f.refundable && <span className="ml-2 text-xs text-gray-400">(Refundable)</span>}
                          </span>
                          <span className="text-gray-900">{fmtCurrency(f.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Early move-out refund */}
            {isEarlyMoveOut && earlyMoveOutRefund && earlyMoveOutRefund.totalRefund > 0 && (
              <div className="mb-8 pt-6 border-t border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xl font-bold text-gray-900">Early Move-Out</p>
                    <p className="text-xs text-gray-400 mt-0.5">Internal only</p>
                  </div>
                  {!readOnly && (
                    <button
                      onClick={() => { setRefundStep("form"); setShowRefundDialog(true); }}
                      className="text-xs font-medium text-white bg-[#FF5000] hover:bg-[#E64500] rounded-lg px-3 py-1.5"
                    >
                      Start refund
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {earlyMoveOutRefund.refundableDeposits.map((f) => (
                    <div key={f.id} className="flex justify-between text-sm">
                      <span className="text-gray-700">{f.name}</span>
                      <span className="text-gray-900">{fmtCurrency(f.amount)}</span>
                    </div>
                  ))}
                  <div className="pt-2 mt-2 border-t border-gray-100 flex justify-between font-medium text-sm">
                    <span>Total refund</span>
                    <span className="text-green-600">{fmtCurrency(earlyMoveOutRefund.totalRefund)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Next Invoice */}
            <div className="pt-8 border-t border-gray-100">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xl font-bold text-gray-900">Next Invoice</p>
                {!readOnly && (
                  <Button
                    size="sm"
                    className="bg-[#FF5000] hover:bg-[#e04600] text-white shrink-0"
                    onClick={() => { resetInvoiceModal(); setShowInvoiceModal(true); }}
                  >
                    <FileText className="w-3.5 h-3.5 mr-1.5" /> Generate Invoice
                  </Button>
                )}
              </div>

              <p className="text-sm text-gray-900 mb-2">
                The tenant is expected to pay{" "}
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(upcomingInvoice)}
                  className="font-semibold text-gray-900 underline decoration-[#FF5000] underline-offset-2 hover:decoration-2 transition-all"
                >
                  {fmtCurrency(effectiveRent + (effectiveServiceCharge ?? 0))}
                </button>
                {" "}by {fmtDate(tenancy.endDate)}.
              </p>

              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    const params = new URLSearchParams({
                      property: tenancy.propertyName,
                      tenant: tenancy.tenantName,
                      tab: "invoices",
                    });
                    router.push(`/landlord/invoices?${params.toString()}`);
                  }}
                  className="flex items-center gap-1 text-left group cursor-pointer mb-8"
                >
                  <span className="text-sm font-medium text-[#FF5000] underline-offset-2 group-hover:underline transition-all">View All Invoices</span>
                  <svg className="w-3.5 h-3.5 text-[#FF5000] opacity-70 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              )}
            </div>

            {/* Payment Plans */}
            {(() => {
              const threads = getPaymentPlanThreads(tenancy.propertyName, tenancy.tenantId);
              // Find next pending installment across all threads' current revisions
              const nextInstallment = threads.flatMap((t) => {
                const revision = getCurrentRevision(t);
                if (!revision) return [];
                return revision.installments
                  .filter((i) => i.status === "pending")
                  .map((i) => ({
                    inst: i,
                    installmentNumber: revision.installments.indexOf(i) + 1,
                    total: revision.installments.length,
                  }));
              }).sort((a, b) => a.inst.dueDate.localeCompare(b.inst.dueDate))[0];
              const fmtInstDate = (iso: string) =>
                new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
              return (
                <div className="pt-8 border-t border-gray-100">
                  <p className="text-xl font-bold text-gray-900 mb-3">Payment Plans</p>
                  {nextInstallment ? (
                    <p className="text-sm text-gray-900 mb-3">
                      The tenant is expected to pay{" "}
                      <span className="font-semibold">{fmtCurrency(nextInstallment.inst.amount)}</span>
                      {" "}representing Installment {nextInstallment.installmentNumber} of {nextInstallment.total} by{" "}
                      {fmtInstDate(nextInstallment.inst.dueDate)}.
                    </p>
                  ) : (
                    <p className="text-sm text-gray-500 mb-3">No active payment plan has been created for this tenancy.</p>
                  )}
                  {!readOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      const charges = [
                        { name: "Rent", amount: effectiveRent },
                        ...(effectiveServiceCharge > 0 ? [{ name: "Service Charge", amount: effectiveServiceCharge }] : []),
                        { name: "Legal Fee", amount: 30000 },
                      ];
                      const params = new URLSearchParams({
                        property: tenancy.propertyName,
                        tenant: tenancy.tenantId,
                        charges: JSON.stringify(charges),
                      });
                      router.push(`/landlord/payment-plans?${params.toString()}`);
                    }}
                    className="flex items-center gap-1 text-left group cursor-pointer"
                  >
                    <span className="text-sm font-medium text-[#FF5000] underline-offset-2 group-hover:underline transition-all">View Payment Plans</span>
                    <svg className="w-3.5 h-3.5 text-[#FF5000] opacity-70 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                  </button>
                  )}
                </div>
              );
            })()}
          </div>
        )}


      </div>

      {/* Invoice Detail Drawer */}
      {selectedInvoice && (
        <InvoiceDrawer
          invoice={selectedInvoice}
          propertyName={tenancy.propertyName}
          tenantName={tenancy.tenantName}
          onClose={() => setSelectedInvoice(null)}
        />
      )}

      {/* End Tenancy Modal */}
      <EndTenancyModal
        isOpen={showEndTenancyModal}
        onClose={() => setShowEndTenancyModal(false)}
        onConfirm={() => { setShowEndTenancyModal(false); toast.success("Tenancy ended."); }}
        tenantName={tenancy.tenantName}
        propertyName={tenancy.propertyName}
        leaseEndDate={tenancy.endDate}
      />

      {/* Renew Tenancy Screen */}
      {showRenewTenancyModal && (
        <RenewTenancyScreen
          onClose={() => setShowRenewTenancyModal(false)}
          onConfirm={() => { setShowRenewTenancyModal(false); toast.success("Tenancy renewed successfully."); }}
          tenantName={tenancy.tenantName}
          propertyName={tenancy.propertyName}
          propertyAddress={tenancy.propertyAddress}
          landlordName="Olatunji Oginni"
          currentExpiryDate={tenancy.endDate}
          currentRentAmount={effectiveRent}
          currentPaymentFrequency={effectivePaymentFrequency}
          currentServiceCharge={effectiveServiceCharge}
        />
      )}

      {/* Edit Tenancy Modal (current period) */}
      <EditTenancyModal
        isOpen={showEditTenancyModal}
        onClose={() => setShowEditTenancyModal(false)}
        onConfirm={(data) => {
          setBillingOverride(tenancy.id, {
            rentAmount: data.rentAmount,
            serviceCharge: data.serviceCharge,
            paymentFrequency: data.paymentFrequency,
          });
          setShowEditTenancyModal(false);
          toast.success("Tenancy updated.");
        }}
        mode="current"
        currentRentAmount={effectiveRent}
        currentServiceCharge={effectiveServiceCharge}
        currentPaymentFrequency={effectivePaymentFrequency}
      />

      {/* Generate Invoice Modal */}
      <Dialog
        open={showInvoiceModal}
        onOpenChange={(open) => { if (!open) { setShowInvoiceModal(false); resetInvoiceModal(); } }}
      >
        <DialogContent className="bg-white max-w-lg max-h-[90vh] overflow-y-auto">
          {invoiceStep === "form" ? (
            <>
              <DialogHeader>
                <DialogTitle>Generate Invoice</DialogTitle>
              </DialogHeader>
              <div className="space-y-5 py-2">
                {/* Tenant (read-only) */}
                <div>
                  <label className="block text-sm text-gray-700 mb-1.5">Tenant</label>
                  <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm text-gray-900">
                    {tenancy.tenantName}
                  </div>
                </div>
                {/* Invoice Items */}
                <div>
                  <label className="block text-sm text-gray-700 mb-2">
                    Invoice Items <span className="text-red-500">*</span>
                  </label>
                  <div className="space-y-3">
                    {invoiceForm.items.map((item, idx) => (
                      <div key={idx} className="flex gap-2 items-start">
                        <div className="flex-1 space-y-1">
                          <Input
                            placeholder="Fee name (e.g. Diesel Fee)"
                            value={item.feeName}
                            onChange={(e) => {
                              const items = [...invoiceForm.items];
                              items[idx] = { ...items[idx], feeName: e.target.value };
                              setInvoiceForm((f) => ({ ...f, items }));
                              const errs = [...invoiceItemErrors];
                              errs[idx] = { ...errs[idx], feeName: "" };
                              setInvoiceItemErrors(errs);
                            }}
                            className={invoiceItemErrors[idx]?.feeName ? "border-red-500" : ""}
                          />
                          {invoiceItemErrors[idx]?.feeName && (
                            <p className="text-xs text-red-500">{invoiceItemErrors[idx].feeName}</p>
                          )}
                        </div>
                        <div className="w-36 space-y-1">
                          <Input
                            placeholder="Amount"
                            value={item.amount}
                            onChange={(e) => {
                              const items = [...invoiceForm.items];
                              items[idx] = { ...items[idx], amount: e.target.value };
                              setInvoiceForm((f) => ({ ...f, items }));
                              const errs = [...invoiceItemErrors];
                              errs[idx] = { ...errs[idx], amount: "" };
                              setInvoiceItemErrors(errs);
                            }}
                            className={invoiceItemErrors[idx]?.amount ? "border-red-500" : ""}
                          />
                          {invoiceItemErrors[idx]?.amount && (
                            <p className="text-xs text-red-500">{invoiceItemErrors[idx].amount}</p>
                          )}
                        </div>
                        {invoiceForm.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setInvoiceForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));
                              setInvoiceItemErrors((e) => e.filter((_, i) => i !== idx));
                            }}
                            className="mt-2 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setInvoiceForm((f) => ({ ...f, items: [...f.items, { feeName: "", amount: "" }] }));
                      setInvoiceItemErrors((e) => [...e, { feeName: "", amount: "" }]);
                    }}
                    className="mt-3 flex items-center gap-1.5 text-sm text-[#FF5000] hover:text-[#E64500] transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Add Item
                  </button>
                  <div className="mt-4 flex items-center justify-between px-3 py-2.5 bg-gray-50 rounded-md border border-gray-200">
                    <span className="text-sm text-gray-600">Total Amount</span>
                    <span className="text-sm font-semibold text-gray-900">₦{invoiceTotal.toLocaleString()}</span>
                  </div>
                </div>
                {/* Due Date */}
                <div>
                  <label className="block text-sm text-gray-700 mb-1.5">Due Date <span className="text-red-500">*</span></label>
                  <DatePickerInput
                    value={invoiceForm.dueDate}
                    onChange={(date) => { setInvoiceForm((f) => ({ ...f, dueDate: date })); setInvoiceDueDateError(""); }}
                    placeholder="Select due date"
                    className={invoiceDueDateError ? "border-red-500" : ""}
                  />
                  {invoiceDueDateError && <p className="text-xs text-red-500 mt-1">{invoiceDueDateError}</p>}
                </div>
                {/* Frequency */}
                <div>
                  <label className="block text-sm text-gray-700 mb-1.5">Frequency</label>
                  <Select value={invoiceForm.frequency} onValueChange={(v) => setInvoiceForm((f) => ({ ...f, frequency: v as typeof f.frequency }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="one_time">One-time</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                      <SelectItem value="annually">Annually</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <Button variant="outline" onClick={() => { setShowInvoiceModal(false); resetInvoiceModal(); }}>Cancel</Button>
                <Button className="bg-[#FF5000] hover:bg-[#E64500] text-white" onClick={() => { if (validateInvoiceForm()) setInvoiceStep("preview"); }}>Continue</Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Invoice Preview</DialogTitle>
              </DialogHeader>
              <div className="py-2">
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <div className="bg-[#FF5000] px-6 py-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-white/80 text-xs uppercase tracking-wide mb-1">Invoice</p>
                        <p className="text-white font-semibold text-lg">#{String(Date.now()).slice(-6)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-white/80 text-xs mb-0.5">Date Issued</p>
                        <p className="text-white text-sm">{new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                      </div>
                    </div>
                  </div>
                  <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Billed To</p>
                      <p className="text-sm font-semibold text-gray-900">{tenancy.tenantName}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{tenancy.tenantPhone}</p>
                    </div>
                    <div className="sm:text-right">
                      <div className="mb-3">
                        <p className="text-xs text-gray-500 uppercase tracking-wide mb-0.5">Due Date</p>
                        <p className="text-sm font-semibold text-gray-900">
                          {invoiceForm.dueDate ? invoiceForm.dueDate.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide mb-0.5">Frequency</p>
                        <p className="text-sm text-gray-900 capitalize">{invoiceForm.frequency.replace("_", " ")}</p>
                      </div>
                    </div>
                  </div>
                  <div className="px-6 py-4">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-left py-2 text-xs text-gray-500 font-medium uppercase tracking-wide">Description</th>
                          <th className="text-right py-2 text-xs text-gray-500 font-medium uppercase tracking-wide">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoiceForm.items.map((item, idx) => (
                          <tr key={idx} className="border-b border-gray-50 last:border-0">
                            <td className="py-3 text-gray-900">{item.feeName}</td>
                            <td className="py-3 text-right text-gray-900">₦{(parseFloat(item.amount.replace(/,/g, "")) || 0).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-700">Total Due</span>
                    <span className="text-lg font-bold text-[#FF5000]">₦{invoiceTotal.toLocaleString()}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <Button variant="outline" onClick={() => setInvoiceStep("form")}>Back / Edit</Button>
                <Button
                  className="bg-[#FF5000] hover:bg-[#E64500] text-white"
                  onClick={() => {
                    setShowInvoiceModal(false);
                    resetInvoiceModal();
                    toast.success("Invoice generated successfully");
                  }}
                >
                  Confirm &amp; Generate Invoice
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <EditTenancyModal
        isOpen={editBillingOpen}
        onClose={() => setEditBillingOpen(false)}
        onConfirm={handleSaveBilling}
        mode="next-period"
        currentRentAmount={effectiveRent}
        currentServiceCharge={effectiveServiceCharge}
        currentPaymentFrequency={effectivePaymentFrequency}
        currentExpiryDate={tenancy.endDate}
      />

      {/* Change move-out date Sheet */}
      <Sheet open={showMoveOutDrawer} onOpenChange={(open) => { if (!open) { setShowMoveOutDrawer(false); setMoveOutStep("form"); } }}>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Change Move-out Date</SheetTitle>
          </SheetHeader>
          <div className="mt-6 space-y-4">
            {moveOutStep === "form" ? (
              <>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">New move-out date</label>
                  <input
                    type="date"
                    value={moveOutDateInput}
                    onChange={(e) => setMoveOutDateInput(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#FF5000]"
                  />
                  {moveOutErrors.date && <p className="text-xs text-red-500 mt-1">{moveOutErrors.date}</p>}
                </div>
                {moveOutDateInput && moveOutPreview && (
                  <div className="text-xs rounded-lg p-3 bg-gray-50 border border-gray-100">
                    {moveOutPreview.scenario === "holdover" && (
                      <p className="text-orange-600">Holdover: {moveOutPreview.days} days at {fmtCurrency(moveOutPreview.dailyRate)}/day = {fmtCurrency(moveOutPreview.accrued)} accrued</p>
                    )}
                    {moveOutPreview.scenario === "early" && (
                      <p className="text-blue-600">Early move-out: refund of refundable deposits will apply</p>
                    )}
                    {moveOutPreview.scenario === "same" && (
                      <p className="text-gray-500">Move-out on lease end date: no holdover or early exit</p>
                    )}
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">Reason <span className="text-gray-400 font-normal">(required)</span></label>
                  <textarea
                    value={moveOutReason}
                    onChange={(e) => setMoveOutReason(e.target.value.slice(0, 300))}
                    rows={3}
                    placeholder="Explain the reason for this change"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:border-[#FF5000]"
                  />
                  <div className="flex justify-between mt-1">
                    {moveOutErrors.reason ? <p className="text-xs text-red-500">{moveOutErrors.reason}</p> : <span />}
                    <span className="text-xs text-gray-400">{moveOutReason.length}/300</span>
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button onClick={() => setShowMoveOutDrawer(false)} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                  <button onClick={() => { if (validateMoveOutForm()) setMoveOutStep("confirm"); }} className="flex-1 bg-[#FF5000] hover:bg-[#E64500] text-white rounded-lg py-2 text-sm font-medium">Review</button>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-lg bg-gray-50 border border-gray-100 p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">New move-out date</span>
                    <span className="font-medium">{fmtDate(moveOutDateInput)}</span>
                  </div>
                  <div className="pt-2 border-t border-gray-200">
                    <span className="text-gray-500">Reason</span>
                    <p className="mt-1 text-gray-700">{moveOutReason}</p>
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button onClick={() => setMoveOutStep("form")} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Back</button>
                  <button
                    onClick={handleSaveMoveOutDate}
                    disabled={isSavingMoveOut}
                    className="flex-1 bg-[#FF5000] hover:bg-[#E64500] disabled:opacity-60 text-white rounded-lg py-2 text-sm font-medium"
                  >
                    {isSavingMoveOut ? "Saving..." : "Confirm"}
                  </button>
                </div>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Add fee Dialog */}
      <Dialog open={showAddFeeDialog} onOpenChange={setShowAddFeeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Fee</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Fee name</label>
              <Input value={feeForm.name} onChange={(e) => setFeeForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Caution Deposit" />
              {feeErrors.name && <p className="text-xs text-red-500 mt-1">{feeErrors.name}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Amount (Naira)</label>
              <Input value={feeForm.amount} onChange={(e) => setFeeForm((p) => ({ ...p, amount: e.target.value }))} placeholder="e.g. 500000" />
              {feeErrors.amount && <p className="text-xs text-red-500 mt-1">{feeErrors.amount}</p>}
            </div>
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">Refundable deposit</label>
                <p className="text-xs text-gray-400 mt-0.5">Toggle on if this is a refundable security deposit</p>
              </div>
              <Switch checked={feeForm.refundable} onCheckedChange={(v) => setFeeForm((p) => ({ ...p, refundable: v }))} />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowAddFeeDialog(false)} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
              <button onClick={handleAddFee} className="flex-1 bg-[#FF5000] hover:bg-[#E64500] text-white rounded-lg py-2 text-sm font-medium">Add fee</button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Refund Dialog */}
      <Dialog open={showRefundDialog} onOpenChange={(open) => { if (!open) { setShowRefundDialog(false); setRefundStep("form"); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start Refund</DialogTitle>
          </DialogHeader>
          {refundStep === "form" ? (
            <div className="space-y-4 mt-2">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Tenant</label>
                <p className="text-sm text-gray-900">{tenancy.tenantName}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Amount</label>
                <p className="text-sm text-gray-900">{earlyMoveOutRefund ? fmtCurrency(earlyMoveOutRefund.totalRefund) : "—"}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Reason</label>
                <p className="text-sm text-gray-500">Early move-out: refundable deposits returned</p>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowRefundDialog(false)} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                <button onClick={() => setRefundStep("confirm")} className="flex-1 bg-[#FF5000] hover:bg-[#E64500] text-white rounded-lg py-2 text-sm font-medium">Review</button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 mt-2">
              <p className="text-sm text-gray-600">Send refund of <strong>{earlyMoveOutRefund ? fmtCurrency(earlyMoveOutRefund.totalRefund) : "—"}</strong> to {tenancy.tenantName}?</p>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setRefundStep("form")} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Back</button>
                <button onClick={handleSendRefund} disabled={isSendingRefund} className="flex-1 bg-[#FF5000] hover:bg-[#E64500] disabled:opacity-60 text-white rounded-lg py-2 text-sm font-medium">
                  {isSendingRefund ? "Sending..." : "Send refund"}
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/60">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{title}</p>
      </div>
      <div className="px-4 py-3">{children}</div>
    </div>
  );
}

function Row({ label, value, valueClass = "text-gray-900" }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-400 shrink-0 mt-0.5 min-w-[120px]">{label}</span>
      <span className={`text-sm text-right ${valueClass}`}>{value}</span>
    </div>
  );
}

function ActionButton({
  icon, label, description, onClick, variant = "default",
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  onClick: () => void;
  variant?: "primary" | "danger" | "default";
}) {
  const styles = {
    primary: "border-[#FF5000] bg-[#FFF3EB] hover:bg-[#FFE8D8] text-[#FF5000]",
    danger: "border-red-200 bg-red-50 hover:bg-red-100 text-red-600",
    default: "border-gray-200 bg-white hover:bg-gray-50 text-gray-700",
  };
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-start gap-3 p-4 rounded-xl border text-left transition-colors ${styles[variant]}`}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div>
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs mt-0.5 opacity-70">{description}</p>
      </div>
    </button>
  );
}

// ── Root export ───────────────────────────────────────────────────────────────

interface LandlordTenanciesProps {
  onMenuClick?: () => void;
  isMobile?: boolean;
  readOnly?: boolean;
}

export default function LandlordTenancies({ onMenuClick, isMobile, readOnly }: LandlordTenanciesProps) {
  const [selected, setSelected] = useState<Tenancy | null>(null);
  const [settingsTenancy, setSettingsTenancy] = useState<Tenancy | null>(null);

  if (settingsTenancy) {
    return (
      <div className="flex flex-col h-full bg-[#F8F7F4] overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3 flex items-center gap-3 shrink-0">
          <button
            onClick={() => setSettingsTenancy(null)}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <p className="text-sm font-semibold text-gray-900">Tenancy Settings</p>
            <p className="text-xs text-gray-400 mt-0.5">{settingsTenancy.tenantName} · {settingsTenancy.propertyName}</p>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          <div className="bg-white rounded-xl shadow-sm p-6 max-w-3xl">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">Rent Reminders</p>
            <TenancyReminderSettings
              propertyName={settingsTenancy.propertyName}
              tenantName={settingsTenancy.tenantName}
            />
          </div>
        </div>
      </div>
    );
  }

  if (selected) {
    return (
      <TenancyDetailScreen
        tenancy={selected}
        onBack={() => setSelected(null)}
        onOpenSettings={(t) => setSettingsTenancy(t)}
        isMobile={isMobile}
        readOnly={readOnly}
      />
    );
  }

  return (
    <TenancyListScreen
      onSelect={setSelected}
      onMenuClick={onMenuClick}
      isMobile={isMobile}
      readOnly={readOnly}
    />
  );
}
