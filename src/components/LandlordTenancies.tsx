/* eslint-disable */
"use client";
import { useState, useMemo, useCallback, useRef, useEffect, Suspense } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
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

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Tenancy {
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
  renewalStatus: "active" | "deactivated" | "tenant_declined";
  moveOutDateSetByStaff?: boolean;
  moveOutConfirmed?: boolean;
  actualMoveOutDate?: string;
  refundDecision?: "yes" | "no" | null;
  refundDeductions?: { id: string; description: string; amount: number }[];
  refundDueDate?: string;
  refundMarkedSent?: boolean;
  refundMarkedSentDate?: string;
  noRefundReason?: string;
  coTenants?: CoTenant[];
  rentResponsibility?: RentResponsibility;
  history?: TenancyHistoryEntry[];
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

// MOCK: backend stores this
export interface CoTenant {
  id: string;
  name: string;
  whatsappNumber: string;
  relationship: "Spouse or partner" | "Family member" | "Friend or flatmate" | "Other";
  receives: { payments: boolean; maintenance: boolean };
}

export interface TenancyHistoryEntry {
  id: string;
  date: string;
  text: string;
  staffName: string;
}

export type RentResponsibility = "lead" | "joint" | string;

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
  // Case 1: active renewal, no move-out
  {
    id: "tn-m01",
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
    renewalStatus: "active",
    paymentHistory: [
      { id: "pay-001", date: "2025-01-05", amount: 1800000, type: "rent", label: "Annual Rent - Jan 2025", method: "Bank Transfer" },
      { id: "pay-002", date: "2025-01-05", amount: 90000, type: "deposit", label: "Security Deposit", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-001", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-01-01" },
      { id: "doc-002", name: "Payment Receipt - Jan 2025.pdf", type: "receipt", date: "2025-01-05" },
    ],
    whatsappHistory: [
      { id: "wa-001", direction: "sent", body: "Hi James, your rent payment of 1,800,000 has been confirmed. Thank you!", timestamp: "2025-01-05T10:30:00Z" },
      { id: "wa-002", direction: "received", body: "Thank you. Please confirm the outstanding balance.", timestamp: "2025-04-10T09:15:00Z" },
      { id: "wa-003", direction: "sent", body: "There is an outstanding balance of 120,000 for maintenance charges. Please settle at your earliest convenience.", timestamp: "2025-04-10T09:45:00Z" },
    ],
    invoices: [
      { id: "inv-001", ref: "INV-2025-001", date: "2025-01-01", amount: 1800000, status: "paid", description: "Annual Rent - Jan 2025 to Dec 2025" },
      { id: "inv-002", ref: "INV-2025-018", date: "2025-04-01", amount: 120000, status: "overdue", description: "Maintenance Charges Q1 2025" },
    ],
  },
  // Case 2: renewal deactivated, lease ends soon, no move-out date set
  {
    id: "tn-m02",
    tenantName: "Adaeze Nwosu",
    tenantPhone: "+234 806 332 9910",
    propertyName: "Ikoyi 2-Bed Apartment",
    propertyAddress: "3 Cameron Road, Ikoyi, Lagos",
    landlordName: "Michael Adeyemi",
    tenancyType: "Residential",
    startDate: "2025-12-31",
    endDate: "2026-12-31",
    rentAmount: 2400000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "expiring_soon",
    tenantId: "t-002",
    propertyId: "p-002",
    renewalStatus: "deactivated",
    fees: [
      { id: "fee-m02-1", name: "Caution Deposit", amount: 500000, refundable: true, date: "2025-12-31" },
      { id: "fee-m02-2", name: "Legal Fee", amount: 30000, refundable: false, date: "2025-12-31" },
    ],
    paymentHistory: [
      { id: "pay-003", date: "2025-12-31", amount: 2400000, type: "rent", label: "Annual Rent - Dec 2025", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-003", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-12-31" },
    ],
    whatsappHistory: [
      { id: "wa-004", direction: "sent", body: "Welcome, Adaeze! Your tenancy begins today.", timestamp: "2025-12-31T09:00:00Z" },
    ],
    invoices: [
      { id: "inv-003", ref: "INV-2025-007", date: "2025-12-31", amount: 2400000, status: "paid", description: "Annual Rent - Dec 2025 to Dec 2026" },
    ],
  },
  // Case 3: renewal deactivated, move-out date set by staff in 10 days
  {
    id: "tn-m03",
    tenantName: "Emmanuel Etim",
    tenantPhone: "+234 812 554 7723",
    propertyName: "Victoria Island Studio",
    propertyAddress: "22 Ozumba Mbadiwe Ave, Victoria Island, Lagos",
    landlordName: "Sarah Johnson",
    tenancyType: "Residential",
    startDate: "2025-12-31",
    endDate: "2026-12-31",
    moveOutDate: "2026-12-19",
    moveOutDateSetByStaff: true,
    rentAmount: 950000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "expiring_soon",
    tenantId: "t-003",
    propertyId: "p-003",
    renewalStatus: "deactivated",
    fees: [
      { id: "fee-m03-1", name: "Caution Deposit", amount: 500000, refundable: true, date: "2025-12-31" },
      { id: "fee-m03-2", name: "Legal Fee", amount: 30000, refundable: false, date: "2025-12-31" },
    ],
    paymentHistory: [
      { id: "pay-004", date: "2025-12-31", amount: 950000, type: "rent", label: "Annual Rent - Dec 2025", method: "Mobile Transfer" },
    ],
    documents: [
      { id: "doc-004", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-12-31" },
    ],
    whatsappHistory: [
      { id: "wa-005", direction: "sent", body: "Hi Emmanuel, a reminder that your tenancy at Victoria Island Studio expires on 31 Dec 2026.", timestamp: "2026-11-01T08:00:00Z" },
    ],
    invoices: [
      { id: "inv-004", ref: "INV-2025-012", date: "2025-12-31", amount: 950000, status: "paid", description: "Annual Rent - Dec 2025 to Dec 2026" },
    ],
  },
  // Case 4: tenant declined renewal, no move-out date
  {
    id: "tn-m04",
    tenantName: "Chidi Okonkwo",
    tenantPhone: "+234 708 991 2244",
    propertyName: "Greenfield Towers - Unit 4B",
    propertyAddress: "9 Walter Carrington Crescent, Lagos Island",
    landlordName: "Adeyemi Holdings Ltd",
    tenancyType: "Residential",
    startDate: "2025-02-28",
    endDate: "2027-02-28",
    rentAmount: 1200000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "active",
    tenantId: "t-004",
    propertyId: "p-004",
    renewalStatus: "tenant_declined",
    fees: [
      { id: "fee-m04-1", name: "Caution Deposit", amount: 500000, refundable: true, date: "2025-02-28" },
      { id: "fee-m04-2", name: "Legal Fee", amount: 30000, refundable: false, date: "2025-02-28" },
    ],
    paymentHistory: [
      { id: "pay-005", date: "2025-02-28", amount: 1200000, type: "rent", label: "Annual Rent - Feb 2025", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-006", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-02-28" },
    ],
    whatsappHistory: [
      { id: "wa-007", direction: "sent", body: "Hi Chidi, we have noted that you declined the renewal offer.", timestamp: "2026-11-01T09:00:00Z" },
    ],
    invoices: [
      { id: "inv-005", ref: "INV-2025-004", date: "2025-02-28", amount: 1200000, status: "paid", description: "Annual Rent - Feb 2025 to Feb 2027" },
    ],
  },
  // Case 5: holdover tenant, rich data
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
    moveOutDateSetByStaff: true,
    rentAmount: 500000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "holdover",
    tenantId: "t-holdover-1",
    propertyId: "p-holdover-1",
    renewalStatus: "deactivated",
    fees: [
      { id: "fee-h1-1", name: "Caution Deposit", amount: 500000, refundable: true, date: "2025-11-24" },
      { id: "fee-h1-2", name: "Legal Fee", amount: 30000, refundable: false, date: "2025-11-24" },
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
  // Case 6: holdover, move-out date was yesterday, not confirmed
  {
    id: "tn-m06",
    tenantName: "Folake Adeyemi",
    tenantPhone: "+234 811 100 2006",
    propertyName: "Parkview Terrace - Flat 2B",
    propertyAddress: "5 Gerrard Road, Ikoyi, Lagos",
    landlordName: "Michael Adeyemi",
    tenancyType: "Residential",
    startDate: "2025-11-30",
    endDate: "2026-11-30",
    moveOutDate: "2026-12-08",
    moveOutDateSetByStaff: true,
    moveOutConfirmed: false,
    rentAmount: 600000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "holdover",
    tenantId: "t-m06",
    propertyId: "p-m06",
    renewalStatus: "deactivated",
    fees: [
      { id: "fee-m06-1", name: "Caution Deposit", amount: 500000, refundable: true, date: "2025-11-30" },
      { id: "fee-m06-2", name: "Legal Fee", amount: 30000, refundable: false, date: "2025-11-30" },
    ],
    paymentHistory: [
      { id: "pay-m06-1", date: "2025-11-30", amount: 600000, type: "rent", label: "Annual Rent - Nov 2025", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-m06-1", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-11-30" },
    ],
    whatsappHistory: [
      { id: "wa-m06-1", direction: "sent", body: "Dear Folake, your move-out date is 8 Dec 2026. Please vacate by then.", timestamp: "2026-11-25T09:00:00Z" },
    ],
    invoices: [
      { id: "inv-m06-1", ref: "INV-2025-M06", date: "2025-11-30", amount: 600000, status: "paid", description: "Annual Rent - Nov 2025 to Nov 2026" },
    ],
  },
  // Case 7: moved out 2 days ago, confirmed, refund decision pending
  {
    id: "tn-m07",
    tenantName: "Nnamdi Obi",
    tenantPhone: "+234 811 100 2007",
    propertyName: "Marina Heights - Unit 12",
    propertyAddress: "18 Marina Street, Lagos Island",
    landlordName: "Sarah Johnson",
    tenancyType: "Residential",
    startDate: "2025-11-30",
    endDate: "2026-11-30",
    moveOutDate: "2026-12-07",
    moveOutDateSetByStaff: true,
    moveOutConfirmed: true,
    actualMoveOutDate: "2026-12-07",
    refundDecision: null,
    rentAmount: 750000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "ended",
    tenantId: "t-m07",
    propertyId: "p-m07",
    renewalStatus: "deactivated",
    fees: [
      { id: "fee-m07-1", name: "Caution Deposit", amount: 500000, refundable: true, date: "2025-11-30" },
      { id: "fee-m07-2", name: "Legal Fee", amount: 30000, refundable: false, date: "2025-11-30" },
    ],
    paymentHistory: [
      { id: "pay-m07-1", date: "2025-11-30", amount: 750000, type: "rent", label: "Annual Rent - Nov 2025", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-m07-1", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-11-30" },
    ],
    whatsappHistory: [
      { id: "wa-m07-1", direction: "sent", body: "Dear Nnamdi, we confirm you have vacated as of 7 Dec 2026.", timestamp: "2026-12-07T10:00:00Z" },
    ],
    invoices: [
      { id: "inv-m07-1", ref: "INV-2025-M07", date: "2025-11-30", amount: 750000, status: "paid", description: "Annual Rent - Nov 2025 to Nov 2026" },
    ],
  },
  // Case 8: moved out 3 days ago, refund decision yes, refund due in 4 days
  {
    id: "tn-m08",
    tenantName: "Blessing Chukwu",
    tenantPhone: "+234 811 100 2008",
    propertyName: "Oceanview Court",
    propertyAddress: "27 Kofo Abayomi Street, Victoria Island",
    landlordName: "Michael Adeyemi",
    tenancyType: "Residential",
    startDate: "2025-11-30",
    endDate: "2026-11-30",
    moveOutDate: "2026-12-06",
    moveOutDateSetByStaff: true,
    moveOutConfirmed: true,
    actualMoveOutDate: "2026-12-06",
    refundDecision: "yes",
    refundDeductions: [],
    refundDueDate: "2026-12-13",
    refundMarkedSent: false,
    rentAmount: 800000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "ended",
    tenantId: "t-m08",
    propertyId: "p-m08",
    renewalStatus: "deactivated",
    fees: [
      { id: "fee-m08-1", name: "Caution Deposit", amount: 500000, refundable: true, date: "2025-11-30" },
      { id: "fee-m08-2", name: "Legal Fee", amount: 30000, refundable: false, date: "2025-11-30" },
    ],
    paymentHistory: [
      { id: "pay-m08-1", date: "2025-11-30", amount: 800000, type: "rent", label: "Annual Rent - Nov 2025", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-m08-1", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-11-30" },
    ],
    whatsappHistory: [
      { id: "wa-m08-1", direction: "sent", body: "Dear Blessing, we confirm you have vacated. Your caution deposit refund is being processed.", timestamp: "2026-12-06T10:00:00Z" },
    ],
    invoices: [
      { id: "inv-m08-1", ref: "INV-2025-M08", date: "2025-11-30", amount: 800000, status: "paid", description: "Annual Rent - Nov 2025 to Nov 2026" },
    ],
  },
  // Case 9: moved out 10 days ago, refund overdue by 3 days (today 2026-12-09, due 2026-12-06)
  {
    id: "tn-m09",
    tenantName: "Tunde Fashola",
    tenantPhone: "+234 811 100 2009",
    propertyName: "Chevron Drive Duplex",
    propertyAddress: "11 Chevron Drive, Lekki",
    landlordName: "Funke Balogun",
    tenancyType: "Residential",
    startDate: "2025-11-15",
    endDate: "2026-11-15",
    moveOutDate: "2026-11-29",
    moveOutDateSetByStaff: true,
    moveOutConfirmed: true,
    actualMoveOutDate: "2026-11-29",
    refundDecision: "yes",
    refundDeductions: [
      { id: "ded-1", description: "Painting works", amount: 50000 },
    ],
    refundDueDate: "2026-12-06",
    refundMarkedSent: false,
    rentAmount: 900000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "ended",
    tenantId: "t-m09",
    propertyId: "p-m09",
    renewalStatus: "deactivated",
    fees: [
      { id: "fee-m09-1", name: "Caution Deposit", amount: 500000, refundable: true, date: "2025-11-15" },
      { id: "fee-m09-2", name: "Legal Fee", amount: 30000, refundable: false, date: "2025-11-15" },
    ],
    paymentHistory: [
      { id: "pay-m09-1", date: "2025-11-15", amount: 900000, type: "rent", label: "Annual Rent - Nov 2025", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-m09-1", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-11-15" },
    ],
    whatsappHistory: [
      { id: "wa-m09-1", direction: "sent", body: "Dear Tunde, we confirm you have vacated. Your refund is being processed.", timestamp: "2026-11-29T10:00:00Z" },
    ],
    invoices: [
      { id: "inv-m09-1", ref: "INV-2025-M09", date: "2025-11-15", amount: 900000, status: "paid", description: "Annual Rent - Nov 2025 to Nov 2026" },
    ],
  },
  // Case 10: refund sent
  {
    id: "tn-m10",
    tenantName: "Chioma Okafor",
    tenantPhone: "+234 811 100 2010",
    propertyName: "Banana Island Villa",
    propertyAddress: "6 Ocean Parade, Banana Island, Ikoyi",
    landlordName: "Kola Adeyanju",
    tenancyType: "Residential",
    startDate: "2025-10-31",
    endDate: "2026-10-31",
    moveOutDate: "2026-11-01",
    moveOutDateSetByStaff: true,
    moveOutConfirmed: true,
    actualMoveOutDate: "2026-11-01",
    refundDecision: "yes",
    refundDeductions: [],
    refundDueDate: "2026-11-08",
    refundMarkedSent: true,
    refundMarkedSentDate: "2026-11-07",
    rentAmount: 650000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "ended",
    tenantId: "t-m10",
    propertyId: "p-m10",
    renewalStatus: "deactivated",
    fees: [
      { id: "fee-m10-1", name: "Caution Deposit", amount: 500000, refundable: true, date: "2025-10-31" },
      { id: "fee-m10-2", name: "Legal Fee", amount: 30000, refundable: false, date: "2025-10-31" },
    ],
    paymentHistory: [
      { id: "pay-m10-1", date: "2025-10-31", amount: 650000, type: "rent", label: "Annual Rent - Oct 2025", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-m10-1", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-10-31" },
    ],
    whatsappHistory: [
      { id: "wa-m10-1", direction: "sent", body: "Dear Chioma, your caution deposit refund has been sent.", timestamp: "2026-11-07T10:00:00Z" },
    ],
    invoices: [
      { id: "inv-m10-1", ref: "INV-2025-M10", date: "2025-10-31", amount: 650000, status: "paid", description: "Annual Rent - Oct 2025 to Oct 2026" },
    ],
  },
  // Case 11: no refund decision recorded
  {
    id: "tn-m11",
    tenantName: "Sule Ibrahim",
    tenantPhone: "+234 811 100 2011",
    propertyName: "Magodo Phase 2 Terrace",
    propertyAddress: "42 CMD Road, Magodo, Lagos",
    landlordName: "Ibrahim Sanni",
    tenancyType: "Residential",
    startDate: "2025-10-31",
    endDate: "2026-10-31",
    moveOutDate: "2026-11-15",
    moveOutDateSetByStaff: true,
    moveOutConfirmed: true,
    actualMoveOutDate: "2026-11-15",
    refundDecision: "no",
    noRefundReason: "Deposit forfeited due to unpaid damages to property during tenancy.",
    rentAmount: 700000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "ended",
    tenantId: "t-m11",
    propertyId: "p-m11",
    renewalStatus: "deactivated",
    fees: [
      { id: "fee-m11-1", name: "Caution Deposit", amount: 500000, refundable: true, date: "2025-10-31" },
      { id: "fee-m11-2", name: "Legal Fee", amount: 30000, refundable: false, date: "2025-10-31" },
    ],
    paymentHistory: [
      { id: "pay-m11-1", date: "2025-10-31", amount: 700000, type: "rent", label: "Annual Rent - Oct 2025", method: "Bank Transfer" },
    ],
    documents: [
      { id: "doc-m11-1", name: "Lease Agreement - 2025.pdf", type: "lease", date: "2025-10-31" },
    ],
    whatsappHistory: [
      { id: "wa-m11-1", direction: "sent", body: "Dear Sule, regarding your caution deposit, please see our decision letter.", timestamp: "2026-11-16T10:00:00Z" },
    ],
    invoices: [
      { id: "inv-m11-1", ref: "INV-2025-M11", date: "2025-10-31", amount: 700000, status: "paid", description: "Annual Rent - Oct 2025 to Oct 2026" },
    ],
  },
  // MOCK: backend stores this
  {
    id: "tn-co01",
    tenantName: "Ifeanyi Obi",
    tenantPhone: "+234 802 100 0001",
    propertyName: "Flat 3B, Surulere",
    propertyAddress: "14 Ojuelegba Rd, Surulere",
    landlordName: "Lizt",
    tenancyType: "Residential",
    startDate: "2026-01-01",
    endDate: "2027-01-01",
    rentAmount: 850000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "active",
    tenantId: "kyc-co01",
    propertyId: "prop-co01",
    renewalStatus: "active",
    paymentHistory: [],
    documents: [],
    whatsappHistory: [],
    invoices: [],
    coTenants: [],
    rentResponsibility: "lead",
  },
  {
    id: "tn-co02",
    tenantName: "Amaka Eze",
    tenantPhone: "+234 802 100 0002",
    propertyName: "2 Bedroom, Victoria Island",
    propertyAddress: "5 Adeola Odeku St, VI",
    landlordName: "Lizt",
    tenancyType: "Residential",
    startDate: "2026-02-01",
    endDate: "2027-02-01",
    rentAmount: 1500000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "active",
    tenantId: "kyc-co02",
    propertyId: "prop-co02",
    renewalStatus: "active",
    paymentHistory: [],
    documents: [],
    whatsappHistory: [],
    invoices: [],
    coTenants: [
      { id: "ct-02a", name: "Kemi Eze", whatsappNumber: "+234 803 200 0002", relationship: "Spouse or partner", receives: { payments: true, maintenance: false } },
    ],
    rentResponsibility: "lead",
    history: [{ id: "h-co02a", date: "2026-02-10", text: "Co-tenants updated: Kemi Eze added for payments only. Rent responsibility: Lead tenant only.", staffName: "Admin" }],
  },
  {
    id: "tn-co03",
    tenantName: "Dare Adewale",
    tenantPhone: "+234 802 100 0003",
    propertyName: "Studio Apt, Yaba",
    propertyAddress: "7 Herbert Macaulay Way, Yaba",
    landlordName: "Lizt",
    tenancyType: "Residential",
    startDate: "2026-03-01",
    endDate: "2027-03-01",
    rentAmount: 500000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "active",
    tenantId: "kyc-co03",
    propertyId: "prop-co03",
    renewalStatus: "active",
    paymentHistory: [],
    documents: [],
    whatsappHistory: [],
    invoices: [],
    coTenants: [
      { id: "ct-03a", name: "Tobi Adewale", whatsappNumber: "+234 803 300 0003", relationship: "Family member", receives: { payments: false, maintenance: true } },
    ],
    rentResponsibility: "lead",
    history: [{ id: "h-co03a", date: "2026-03-05", text: "Co-tenants updated: Tobi Adewale added for maintenance only.", staffName: "Admin" }],
  },
  {
    id: "tn-co04",
    tenantName: "Ngozi Okonkwo",
    tenantPhone: "+234 802 100 0004",
    propertyName: "3 Bedroom, Lekki Phase 1",
    propertyAddress: "22 Admiralty Way, Lekki",
    landlordName: "Lizt",
    tenancyType: "Residential",
    startDate: "2026-04-01",
    endDate: "2027-04-01",
    rentAmount: 2000000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "active",
    tenantId: "kyc-co04",
    propertyId: "prop-co04",
    renewalStatus: "active",
    paymentHistory: [],
    documents: [],
    whatsappHistory: [],
    invoices: [],
    coTenants: [
      { id: "ct-04a", name: "Chuka Okonkwo", whatsappNumber: "+234 803 400 0004", relationship: "Spouse or partner", receives: { payments: true, maintenance: true } },
      { id: "ct-04b", name: "Ada Okonkwo", whatsappNumber: "+234 803 400 0005", relationship: "Family member", receives: { payments: true, maintenance: false } },
    ],
    rentResponsibility: "joint",
    history: [{ id: "h-co04a", date: "2026-04-10", text: "Co-tenants updated: Chuka Okonkwo added for payments and maintenance. Ada Okonkwo added for payments only. Rent responsibility changed to joint.", staffName: "Admin" }],
  },
  {
    id: "tn-co05",
    tenantName: "Funmi Afolabi",
    tenantPhone: "+234 802 100 0005",
    propertyName: "4 Bedroom, Ikoyi",
    propertyAddress: "9 Glover Rd, Ikoyi",
    landlordName: "Lizt",
    tenancyType: "Residential",
    startDate: "2026-05-01",
    endDate: "2027-05-01",
    rentAmount: 3500000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "active",
    tenantId: "kyc-co05",
    propertyId: "prop-co05",
    renewalStatus: "active",
    paymentHistory: [],
    documents: [],
    whatsappHistory: [],
    invoices: [],
    coTenants: [
      { id: "ct-05a", name: "Bola Afolabi", whatsappNumber: "+234 803 500 0005", relationship: "Spouse or partner", receives: { payments: true, maintenance: true } },
      { id: "ct-05b", name: "Temi Afolabi", whatsappNumber: "+234 803 500 0006", relationship: "Family member", receives: { payments: false, maintenance: true } },
      { id: "ct-05c", name: "Remi Johnson", whatsappNumber: "+234 803 500 0007", relationship: "Friend or flatmate", receives: { payments: true, maintenance: false } },
    ],
    rentResponsibility: "ct-05b",
    history: [{ id: "h-co05a", date: "2026-05-12", text: "Co-tenants updated: Bola Afolabi, Temi Afolabi, Remi Johnson added. Rent responsibility: Temi Afolabi.", staffName: "Admin" }],
  },
  {
    id: "tn-co06",
    tenantName: "Ola Bankole",
    tenantPhone: "+234 802 100 0006",
    propertyName: "1 Bedroom, Ikeja GRA",
    propertyAddress: "3 Isaac John St, Ikeja GRA",
    landlordName: "Lizt",
    tenancyType: "Residential",
    startDate: "2026-06-01",
    endDate: "2027-06-01",
    rentAmount: 700000,
    rentFrequency: "year",
    outstandingBalance: 0,
    status: "active",
    tenantId: "kyc-co06",
    propertyId: "prop-co06",
    renewalStatus: "active",
    paymentHistory: [],
    documents: [],
    whatsappHistory: [],
    invoices: [],
    coTenants: [],
    rentResponsibility: "lead",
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
      renewalStatus: "active" as const,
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

export function fmtCurrency(n: number) {
  return "₦" + n.toLocaleString("en-NG");
}

export function fmtDate(iso: string) {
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

export const MOCK_TODAY = "2026-12-09";
const REFUND_DAYS_AFTER_MOVE_OUT = 7;

// MOCK: backend calculates this
export function isTenancyHoldover(t: Tenancy): boolean {
  const moveOut = t.moveOutDate;
  if (!moveOut) return false;
  const today = new Date(MOCK_TODAY);
  const leaseEnd = new Date(t.endDate);
  const moveOutD = new Date(moveOut);
  return moveOutD > leaseEnd && today > leaseEnd && today <= moveOutD;
}

// MOCK: backend calculates this
export function isTenancyEarlyMoveOut(t: Tenancy): boolean {
  if (!t.moveOutDate) return false;
  return new Date(t.moveOutDate) < new Date(t.endDate);
}

// MOCK: backend calculates this
export function calcTenancyEarlyRefund(t: Tenancy) {
  if (!isTenancyEarlyMoveOut(t)) return null;
  const refundableDeposits = (t.fees ?? []).filter((f) => f.refundable);
  const totalRefund = refundableDeposits.reduce((s, f) => s + f.amount, 0);
  return { refundableDeposits, totalRefund };
}

// ── Move-out progress (localStorage-persisted per tenancy) ────────────────────

export interface MoveOutProgress {
  hasMovedOut: boolean | null;
  moveOutDate: string;
  refundDecision: "yes" | "no" | "partial" | null;
  noRefundReason: string;
  refundAmount: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  refundDetailsSaved: boolean;
  refundMarkedSent: boolean;
}

const MOVE_OUT_DEFAULTS: MoveOutProgress = {
  hasMovedOut: null,
  moveOutDate: "",
  refundDecision: null,
  noRefundReason: "",
  refundAmount: "",
  bankName: "",
  accountName: "",
  accountNumber: "",
  refundDetailsSaved: false,
  refundMarkedSent: false,
};

const _moveOutKey = (id: string) => `lizt.moveout.${id}`;
const _moveOutCache: Record<string, MoveOutProgress> = {};
const _moveOutListeners = new Set<() => void>();

export function loadMoveOutProgress(id: string): MoveOutProgress {
  if (typeof window === "undefined") return { ...MOVE_OUT_DEFAULTS };
  try {
    const raw = localStorage.getItem(_moveOutKey(id));
    return raw ? { ...MOVE_OUT_DEFAULTS, ...JSON.parse(raw) } : { ...MOVE_OUT_DEFAULTS };
  } catch { return { ...MOVE_OUT_DEFAULTS }; }
}

export function getMoveOutProgressCached(id: string): MoveOutProgress {
  if (!(id in _moveOutCache)) {
    _moveOutCache[id] = loadMoveOutProgress(id);
  }
  return _moveOutCache[id];
}

export function setMoveOutProgressCached(id: string, p: MoveOutProgress) {
  _moveOutCache[id] = p;
  if (typeof window !== "undefined") {
    try { localStorage.setItem(_moveOutKey(id), JSON.stringify(p)); } catch {}
  }
  _moveOutListeners.forEach(l => l());
}

function useMoveOutListenerTick() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const l = () => setTick(n => n + 1);
    _moveOutListeners.add(l);
    return () => { _moveOutListeners.delete(l); };
  }, []);
}

export function getMoveOutProgressStage(p: MoveOutProgress): "needs_confirmation" | "not_moved_out" | "needs_refund_decision" | "refund_pending" | "completed" {
  if (p.hasMovedOut === null || p.hasMovedOut === undefined) return "needs_confirmation";
  if (!p.hasMovedOut) return "not_moved_out";
  if (!p.refundDecision) return "needs_refund_decision";
  if (p.refundDecision === "no") return "completed";
  if (p.refundMarkedSent) return "completed";
  return "refund_pending";
}

// MOCK: backend calculates this
export function isInMoveOutPipeline(t: Tenancy): boolean {
  const endDate = new Date(t.endDate);
  const today = new Date(MOCK_TODAY);
  return endDate <= today;
}

// MOCK: backend calculates this
export type MoveOutStage = "moving_out" | "needs_date" | "awaiting_confirmation" | "refund_decision" | "refund_due" | "completed";
export function getMoveOutStage(t: Tenancy): MoveOutStage | null {
  if (!isInMoveOutPipeline(t)) return null;
  const p = getMoveOutProgressCached(t.id);
  const stage = getMoveOutProgressStage(p);
  if (stage === "needs_confirmation" || stage === "not_moved_out") return "awaiting_confirmation";
  if (stage === "needs_refund_decision") return "refund_decision";
  if (stage === "refund_pending") return "refund_due";
  if (stage === "completed") return "completed";
  return "moving_out";
}

// MOCK: backend calculates this
export function getEffectiveMoveOutDate(t: Tenancy): string {
  const p = getMoveOutProgressCached(t.id);
  if (p.moveOutDate) return p.moveOutDate;
  return t.moveOutDate ?? t.endDate;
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

  // ── Tab state ──
  const [mainTab, setMainTab] = useState<"active" | "vacant" | "move-outs">("active");
  const [, vacantTick] = useState(0);

  const activeCount = MOCK_TENANCIES.filter(t => t.status !== "ended").length;
  const vacantCount = MOCK_VACANT_PROPERTY_LIST.length;
  const moveOutsCount = useMemo(() => MOCK_TENANCIES.filter(isInMoveOutPipeline).length, []);

  // ── Move-outs tab state ──
  const [moveOutSearch, setMoveOutSearch] = useState("");
  const [moveOutSortCol, setMoveOutSortCol] = useState<"tenant" | "property" | "leaseEnd" | "moveOut">("moveOut");
  const [moveOutSortDir, setMoveOutSortDir] = useState<"asc" | "desc">("asc");
  const [moveOutPage, setMoveOutPage] = useState(1);
  const MOVE_OUT_PAGE_SIZE = 10;

  const moveOutRows = useMemo(() => {
    let base = MOCK_TENANCIES.filter(isInMoveOutPipeline);
    const q = moveOutSearch.toLowerCase();
    if (q) base = base.filter(t => t.tenantName.toLowerCase().includes(q) || t.propertyName.toLowerCase().includes(q));
    return [...base].sort((a, b) => {
      let diff = 0;
      if (moveOutSortCol === "tenant") diff = a.tenantName.localeCompare(b.tenantName);
      else if (moveOutSortCol === "property") diff = a.propertyName.localeCompare(b.propertyName);
      else if (moveOutSortCol === "leaseEnd") diff = a.endDate.localeCompare(b.endDate);
      else diff = getEffectiveMoveOutDate(a).localeCompare(getEffectiveMoveOutDate(b));
      return moveOutSortDir === "asc" ? diff : -diff;
    });
  }, [moveOutSearch, moveOutSortCol, moveOutSortDir]);

  function handleMoveOutSort(col: typeof moveOutSortCol) {
    if (moveOutSortCol === col) setMoveOutSortDir(d => d === "asc" ? "desc" : "asc");
    else { setMoveOutSortCol(col); setMoveOutSortDir("asc"); }
    setMoveOutPage(1);
  }

  const moveOutTotalPages = Math.max(1, Math.ceil(moveOutRows.length / MOVE_OUT_PAGE_SIZE));
  const moveOutSafePage = Math.min(moveOutPage, moveOutTotalPages);
  const moveOutPaginated = moveOutRows.slice((moveOutSafePage - 1) * MOVE_OUT_PAGE_SIZE, moveOutSafePage * MOVE_OUT_PAGE_SIZE);
  const moveOutRangeStart = moveOutRows.length === 0 ? 0 : (moveOutSafePage - 1) * MOVE_OUT_PAGE_SIZE + 1;
  const moveOutRangeEnd = Math.min(moveOutSafePage * MOVE_OUT_PAGE_SIZE, moveOutRows.length);

  function getMoveOutDepositCell(t: Tenancy): { text: string; cls: string } {
    const p = getMoveOutProgressCached(t.id);
    const stage = getMoveOutProgressStage(p);
    if (stage === "needs_confirmation" || stage === "not_moved_out") return { text: "After move-out", cls: "text-gray-400" };
    if (stage === "needs_refund_decision") return { text: "-", cls: "text-gray-300" };
    if (stage === "refund_pending") {
      if (p.refundMarkedSent) return { text: "Refunded", cls: "text-green-600" };
      return { text: "Refund pending", cls: "text-orange-600" };
    }
    if (stage === "completed") {
      if (p.refundDecision === "no") return { text: "No refund", cls: "text-gray-500" };
      return { text: "Refunded", cls: "text-green-600" };
    }
    return { text: "-", cls: "text-gray-300" };
  }

  function MoveOutStageBadge({ t }: { t: Tenancy }) {
    useMoveOutListenerTick();
    const p = getMoveOutProgressCached(t.id);
    const stage = getMoveOutProgressStage(p);
    if (stage === "needs_confirmation") return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">Awaiting confirmation</span>;
    if (stage === "not_moved_out") return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-orange-50 text-orange-700">Still in property</span>;
    if (stage === "needs_refund_decision") return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">Refund decision</span>;
    if (stage === "refund_pending") return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-orange-50 text-orange-700">Refund pending</span>;
    if (stage === "completed") {
      if (p.refundDecision === "no") return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">Completed</span>;
      return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-700">Refunded</span>;
    }
    return <span className="text-gray-300 text-sm">-</span>;
  }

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
      if (isInMoveOutPipeline(t)) return false;
      if (holdoverOnly && !isTenancyHoldover(t)) return false;
      const q = search.toLowerCase();
      if (q) {
        const inLead = t.tenantName.toLowerCase().includes(q) || t.propertyName.toLowerCase().includes(q) || t.tenantPhone.toLowerCase().includes(q);
        const inCoTenants = (t.coTenants ?? []).some(
          ct => ct.name.toLowerCase().includes(q) || ct.whatsappNumber.includes(q)
        );
        if (!inLead && !inCoTenants) return false;
      }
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
          {([
            { id: "active", label: "Active", count: activeCount },
            { id: "vacant", label: "Vacant", count: vacantCount },
            { id: "move-outs", label: "Move-outs", count: moveOutsCount },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setMainTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 -mb-px ${
                mainTab === tab.id
                  ? "border-[#FF5000] text-[#FF5000]"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab.label}
              <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${
                mainTab === tab.id ? "bg-[#FFF3EB] text-[#FF5000]" : "bg-gray-100 text-gray-500"
              }`}>
                {tab.count}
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

        {/* ── Move-outs tab content ── */}
        {mainTab === "move-outs" && (
          <>
            {/* Search */}
            <div className="mb-4">
              <div className="relative w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <input
                  value={moveOutSearch}
                  onChange={(e) => { setMoveOutSearch(e.target.value); setMoveOutPage(1); }}
                  placeholder="Search tenants, properties..."
                  className="w-full pl-10 h-9 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#FF5000]"
                />
              </div>
            </div>

            {moveOutRows.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-100 p-12 text-center shadow-sm">
                <p className="text-gray-700 text-sm font-medium">No move-outs right now</p>
              </div>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden sm:block bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="text-left px-4 py-3 pl-6">
                            <button onClick={() => handleMoveOutSort("tenant")} className="text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-[#FF5000] transition-colors flex items-center gap-1">
                              Tenant {moveOutSortCol === "tenant" && <span className="text-[#FF5000]">{moveOutSortDir === "asc" ? "↑" : "↓"}</span>}
                            </button>
                          </th>
                          <th className="text-left px-4 py-3">
                            <button onClick={() => handleMoveOutSort("property")} className="text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-[#FF5000] transition-colors flex items-center gap-1">
                              Property {moveOutSortCol === "property" && <span className="text-[#FF5000]">{moveOutSortDir === "asc" ? "↑" : "↓"}</span>}
                            </button>
                          </th>
                          <th className="text-left px-4 py-3">
                            <button onClick={() => handleMoveOutSort("leaseEnd")} className="text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-[#FF5000] transition-colors flex items-center gap-1">
                              Lease end {moveOutSortCol === "leaseEnd" && <span className="text-[#FF5000]">{moveOutSortDir === "asc" ? "↑" : "↓"}</span>}
                            </button>
                          </th>
                          <th className="text-left px-4 py-3">
                            <button onClick={() => handleMoveOutSort("moveOut")} className="text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-[#FF5000] transition-colors flex items-center gap-1">
                              Move-out date {moveOutSortCol === "moveOut" && <span className="text-[#FF5000]">{moveOutSortDir === "asc" ? "↑" : "↓"}</span>}
                            </button>
                          </th>
                          <th className="text-left px-4 py-3">
                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</span>
                          </th>
                          <th className="text-left px-4 py-3 pr-6">
                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Caution deposit</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {moveOutPaginated.map((t) => {
                          const effectiveMoveOut = getEffectiveMoveOutDate(t);
                          const holdover = isTenancyHoldover(t);
                          const deposit = getMoveOutDepositCell(t);
                          return (
                            <tr
                              key={t.id}
                              onClick={() => onSelect(t)}
                              className="bg-white hover:bg-gray-50 cursor-pointer transition-colors"
                            >
                              <td className="px-4 py-4 pl-6">
                                <span className="font-medium text-gray-900">{t.tenantName}</span>
                              </td>
                              <td className="px-4 py-4 text-gray-600">{t.propertyName}</td>
                              <td className="px-4 py-4 text-gray-900 whitespace-nowrap">{fmtDate(t.endDate)}</td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                {holdover ? (
                                  <span className="text-orange-600 font-medium">{fmtDate(effectiveMoveOut)}</span>
                                ) : t.moveOutDateSetByStaff ? (
                                  <span className="text-gray-900">{fmtDate(effectiveMoveOut)}</span>
                                ) : (
                                  <span className="text-gray-900">
                                    {fmtDate(effectiveMoveOut)}{" "}
                                    <span className="text-gray-400 text-xs">(default)</span>
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-4">
                                <MoveOutStageBadge t={t} />
                              </td>
                              <td className="px-4 py-4 pr-6">
                                <span className={`text-xs ${deposit.cls}`}>{deposit.text}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile cards */}
                <div className="sm:hidden bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden divide-y divide-gray-100">
                  {moveOutPaginated.map((t) => {
                    const effectiveMoveOut = getEffectiveMoveOutDate(t);
                    const holdover = isTenancyHoldover(t);
                    const deposit = getMoveOutDepositCell(t);
                    return (
                      <div
                        key={t.id}
                        onClick={() => onSelect(t)}
                        className="px-4 py-4 cursor-pointer hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-medium text-gray-900">{t.tenantName}</p>
                              <MoveOutStageBadge t={t} />
                            </div>
                            <p className="text-xs text-gray-500 mt-0.5 truncate">{t.propertyName}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-gray-300 shrink-0 mt-0.5" />
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mt-2">
                          <div>
                            <p className="text-gray-400">Lease end</p>
                            <p className="text-gray-900">{fmtDate(t.endDate)}</p>
                          </div>
                          <div>
                            <p className="text-gray-400">Move-out</p>
                            <p className={holdover ? "text-orange-600 font-medium" : "text-gray-900"}>
                              {fmtDate(effectiveMoveOut)}
                              {!t.moveOutDateSetByStaff && <span className="text-gray-400 ml-1">(default)</span>}
                            </p>
                          </div>
                          <div className="col-span-2 mt-1">
                            <p className="text-gray-400">Caution deposit</p>
                            <p className={deposit.cls}>{deposit.text}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination */}
                <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="text-xs text-gray-500 order-2 sm:order-1">
                    {moveOutRows.length === 0 ? "No results" : `Showing ${moveOutRangeStart}-${moveOutRangeEnd} of ${moveOutRows.length}`}
                  </span>
                  <div className="flex items-center gap-2 order-1 sm:order-2">
                    <button
                      onClick={() => setMoveOutPage((p) => Math.max(1, p - 1))}
                      disabled={moveOutSafePage === 1}
                      className="h-8 px-3 rounded-lg border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      Previous
                    </button>
                    <span className="text-xs text-gray-500">{moveOutSafePage} / {moveOutTotalPages}</span>
                    <button
                      onClick={() => setMoveOutPage((p) => Math.min(moveOutTotalPages, p + 1))}
                      disabled={moveOutSafePage === moveOutTotalPages}
                      className="h-8 px-3 rounded-lg border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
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
                          {(t.coTenants ?? []).length > 0 && (
                            <span className="text-xs text-gray-400 mt-0.5 block">
                              +{t.coTenants!.length} co-tenant{t.coTenants!.length > 1 ? "s" : ""}
                            </span>
                          )}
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
                      {(t.coTenants ?? []).length > 0 && (
                        <span className="text-xs text-gray-400">+{t.coTenants!.length} co-tenant{t.coTenants!.length > 1 ? "s" : ""}</span>
                      )}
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

  // Keep localFees for early move-out section
  const [localFees, setLocalFees] = useState<TenancyFee[]>(tenancy.fees ?? []);

  // Renewal
  const [localRenewalStatus, setLocalRenewalStatus] = useState<Tenancy["renewalStatus"]>(tenancy.renewalStatus ?? "active");
  const [showDeactivateRenewalDialog, setShowDeactivateRenewalDialog] = useState(false);
  const deactivateRenewalTriggerRef = useRef<HTMLButtonElement>(null);

  // Move-out progress (localStorage-persisted)
  const [progress, setProgress] = useState<MoveOutProgress>(() => getMoveOutProgressCached(tenancy.id));
  const [moveOutDateInput, setMoveOutDateInput] = useState("");
  const refundStepRef = useRef<HTMLDivElement>(null);
  const [showSendRefundModal, setShowSendRefundModal] = useState(false);

  const [showCoTenantsModal, setShowCoTenantsModal] = useState(false);
  const [showCoTenantsDialog, setShowCoTenantsDialog] = useState(false);
  const [localCoTenants, setLocalCoTenants] = useState<CoTenant[]>(tenancy.coTenants ?? []);
  const [localRentResponsibility, setLocalRentResponsibility] = useState<RentResponsibility>(tenancy.rentResponsibility ?? "lead");

  const [dialogCoTenants, setDialogCoTenants] = useState<CoTenant[]>([]);
  const [dialogRentResp, setDialogRentResp] = useState<RentResponsibility>("lead");
  const [dialogErrors, setDialogErrors] = useState<Record<string, string>>({});
  const [responsibilityResetWarning, setResponsibilityResetWarning] = useState(false);

  function updateProgress(partial: Partial<MoveOutProgress>) {
    const next = { ...progress, ...partial };
    setProgress(next);
    setMoveOutProgressCached(tenancy.id, next);
  }

  // Seed from mock data on first open (for demo purposes)
  useEffect(() => {
    if (!isInMoveOutPipeline(tenancy)) return;
    const existing = getMoveOutProgressCached(tenancy.id);
    const hasData = existing.hasMovedOut !== null || existing.refundDecision !== null || existing.refundMarkedSent;
    if (!hasData) {
      const causesFee = (tenancy.fees ?? []).find(f => f.refundable);
      const seeded: MoveOutProgress = {
        hasMovedOut: tenancy.moveOutConfirmed ?? null,
        moveOutDate: tenancy.actualMoveOutDate ?? tenancy.moveOutDate ?? "",
        refundDecision: tenancy.refundDecision ?? null,
        noRefundReason: tenancy.noRefundReason ?? "",
        refundAmount: String(causesFee?.amount ?? ""),
        bankName: "",
        accountName: "",
        accountNumber: "",
        refundMarkedSent: tenancy.refundMarkedSent ?? false,
      };
      setMoveOutProgressCached(tenancy.id, seeded);
      setProgress(seeded);
    } else {
      setProgress(existing);
    }
  }, [tenancy.id]);

  function receivesLabel(ct: CoTenant): string {
    if (ct.receives.payments && ct.receives.maintenance) return "Payments and maintenance";
    if (ct.receives.payments) return "Payments";
    if (ct.receives.maintenance) return "Maintenance";
    return "";
  }

  function rentResponsibilityLabel(resp: RentResponsibility, coTenants: CoTenant[]): string {
    if (resp === "lead") return "Lead tenant only";
    if (resp === "joint") return "Joint";
    const ct = coTenants.find(c => c.id === resp);
    return ct ? ct.name : "Lead tenant only";
  }

  // Computed values
  const causesCautionDeposit = (tenancy.fees ?? []).find((f) => f.refundable);
  const inMoveOutPipeline = isInMoveOutPipeline(tenancy);
  const isEarlyMoveOut = isTenancyEarlyMoveOut({ ...tenancy, moveOutDate: undefined });
  const earlyMoveOutRefund = calcTenancyEarlyRefund({ ...tenancy, moveOutDate: undefined, fees: localFees });

  // Handlers
  function handleDeactivateRenewal() {
    setLocalRenewalStatus("deactivated");
    setShowDeactivateRenewalDialog(false);
    setTimeout(() => deactivateRenewalTriggerRef.current?.focus(), 100);
    toast.success("Renewal deactivated");
  }

  function handleReactivateRenewal() {
    setLocalRenewalStatus("active");
    toast.success("Renewal reactivated");
  }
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
                  {progress.hasMovedOut === true && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      Moved out
                    </span>
                  )}
                </div>
                {progress.hasMovedOut === true && progress.moveOutDate && (
                  <p className="text-xs text-gray-400 mb-1">Moved out {fmtDate(progress.moveOutDate)}</p>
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

            {/* Renewal status line */}
            <div className="flex items-center gap-3 mb-4">
              <span className="text-xs text-gray-400">
                Renewal: {localRenewalStatus === "active" ? "Active" : localRenewalStatus === "tenant_declined" ? "Declined by tenant" : "Deactivated"}
              </span>
              {localRenewalStatus === "active" && progress.hasMovedOut !== true && !readOnly && (
                <button ref={deactivateRenewalTriggerRef} onClick={() => setShowDeactivateRenewalDialog(true)}
                  className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2">
                  Deactivate renewal
                </button>
              )}
              {localRenewalStatus === "deactivated" && progress.hasMovedOut !== true && !readOnly && (
                <button onClick={handleReactivateRenewal}
                  className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2">
                  Reactivate renewal
                </button>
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
            </div>

            {/* Move-out date row */}
            <div className="mb-4">
              <div>
                <p className="text-xs text-gray-400 mb-1">Move-out date</p>
                <p className="text-sm text-gray-900 font-medium">
                  {progress.moveOutDate ? fmtDate(progress.moveOutDate) : fmtDate(tenancy.endDate)}
                  {progress.hasMovedOut === true && <span className="ml-2 text-xs text-gray-400">(moved out)</span>}
                </p>
              </div>
            </div>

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

            {/* Co-tenants row */}
            {!inMoveOutPipeline && (
              <div className="mb-8 pt-6 border-t border-gray-100">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Co-tenants</p>
                <button
                  onClick={() => setShowCoTenantsModal(true)}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300 transition-colors text-left"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {localCoTenants.length === 0
                        ? "No co-tenants"
                        : localCoTenants.length === 1
                        ? `${localCoTenants[0].name}`
                        : `${localCoTenants[0].name} and ${localCoTenants.length - 1} other${localCoTenants.length - 1 > 1 ? "s" : ""}`}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {localCoTenants.length === 0
                        ? "Tap to add co-tenants"
                        : `${localCoTenants.length} co-tenant${localCoTenants.length > 1 ? "s" : ""} · Tap to view details`}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                </button>
              </div>
            )}

            {/* Move-out Process section */}
            {inMoveOutPipeline && (
              <div className="mb-8 pt-6 border-t border-gray-100">
                <p className="text-xl font-bold text-gray-900 mb-5">Move-out Process</p>

                {/* Step 1: Move-out confirmation */}
                <div className="mb-4 p-4 rounded-xl border border-gray-200 bg-white">
                  <div className="flex items-center gap-2.5 mb-3">
                    {progress.hasMovedOut === true
                      ? <span className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center shrink-0"><CheckCircle className="w-3 h-3 text-white" /></span>
                      : <span className="w-5 h-5 rounded-full border-2 border-gray-300 shrink-0 text-xs font-semibold text-gray-400 flex items-center justify-center">1</span>
                    }
                    <p className="text-sm font-semibold text-gray-900">Move-out confirmation</p>
                  </div>

                  <div className="ml-7">
                    {/* State 1: Question not yet answered */}
                    {(progress.hasMovedOut === null || progress.hasMovedOut === undefined) && (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-600">Has <span className="font-medium">{tenancy.tenantName}</span> moved out?</p>
                        {!readOnly && (
                          <div className="flex gap-2 flex-wrap">
                            <button
                              onClick={() => { setMoveOutDateInput(""); updateProgress({ hasMovedOut: true, moveOutDate: "" }); }}
                              className="text-xs font-medium bg-[#FF5000] hover:bg-[#E64500] text-white rounded-lg px-3 py-1.5"
                            >
                              Yes, confirmed
                            </button>
                            <button
                              onClick={() => updateProgress({ hasMovedOut: false })}
                              className="text-xs font-medium text-gray-600 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50"
                            >
                              Not yet
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* State 2: Tenant has not moved out */}
                    {progress.hasMovedOut === false && (
                      <div className="space-y-2">
                        <p className="text-xs text-orange-600 font-medium">Tenant has not vacated. Lease ended {fmtDate(tenancy.endDate)}.</p>
                        {!readOnly && (
                          <button onClick={() => updateProgress({ hasMovedOut: null })} className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2">
                            Change answer
                          </button>
                        )}
                      </div>
                    )}

                    {/* State 3: Yes selected, awaiting date */}
                    {progress.hasMovedOut === true && !progress.moveOutDate && (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-600">When did <span className="font-medium">{tenancy.tenantName}</span> move out?</p>
                        <input
                          type="date"
                          value={moveOutDateInput}
                          max={MOCK_TODAY}
                          onChange={(e) => setMoveOutDateInput(e.target.value)}
                          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#FF5000] w-48 block"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              if (!moveOutDateInput) return;
                              updateProgress({ moveOutDate: moveOutDateInput });
                              setTimeout(() => refundStepRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
                            }}
                            disabled={!moveOutDateInput}
                            className="text-xs font-medium bg-[#FF5000] hover:bg-[#E64500] text-white rounded-lg px-3 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Confirm date
                          </button>
                          <button
                            onClick={() => { setMoveOutDateInput(""); updateProgress({ hasMovedOut: null }); }}
                            className="text-xs text-gray-500 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* State 4: Confirmed with date */}
                    {progress.hasMovedOut === true && progress.moveOutDate && (
                      <div>
                        <p className="text-sm text-green-700 font-medium">
                          Confirmed moved out on {fmtDate(progress.moveOutDate)}
                        </p>
                        {!readOnly && (
                          <button onClick={() => { setMoveOutDateInput(""); updateProgress({ hasMovedOut: null, moveOutDate: "" }); }} className="text-xs text-gray-400 hover:text-gray-600 mt-1 underline underline-offset-2">
                            Undo
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Step 2: Caution deposit refund */}
                <div ref={refundStepRef} className={`p-4 rounded-xl border ${progress.hasMovedOut === true ? "border-gray-200 bg-white" : "border-gray-100 bg-gray-50/50"}`}>
                  <div className="flex items-center gap-2.5 mb-3">
                    {(progress.refundMarkedSent || progress.refundDecision === "no")
                      ? <span className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center shrink-0"><CheckCircle className="w-3 h-3 text-white" /></span>
                      : <span className={`w-5 h-5 rounded-full border-2 shrink-0 text-xs font-semibold flex items-center justify-center ${progress.hasMovedOut === true ? "border-gray-300 text-gray-400" : "border-gray-200 text-gray-300"}`}>2</span>
                    }
                    <p className={`text-sm font-semibold ${progress.hasMovedOut === true ? "text-gray-900" : "text-gray-400"}`}>Caution deposit refund</p>
                  </div>

                  <div className="ml-7">
                    {/* Locked until move-out confirmed */}
                    {progress.hasMovedOut !== true && (
                      <p className="text-xs text-gray-400">Available after move-out is confirmed</p>
                    )}

                    {/* Completed: refund sent */}
                    {progress.hasMovedOut === true && progress.refundMarkedSent && (
                      <div>
                        <p className="text-sm text-green-700 font-medium">Refund sent</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {progress.accountName} · {progress.bankName} · {progress.accountNumber}
                        </p>
                        {!readOnly && (
                          <button
                            onClick={() => updateProgress({ refundMarkedSent: false, refundDetailsSaved: false })}
                            className="text-xs text-gray-400 hover:text-gray-600 mt-2 underline underline-offset-2 block"
                          >
                            Undo
                          </button>
                        )}
                      </div>
                    )}

                    {/* Completed: no refund */}
                    {progress.hasMovedOut === true && !progress.refundMarkedSent && progress.refundDetailsSaved && progress.refundDecision === "no" && (
                      <div>
                        <p className="text-sm text-gray-700 font-medium">No refund recorded</p>
                        {progress.noRefundReason && <p className="text-xs text-gray-500 mt-0.5">{progress.noRefundReason}</p>}
                        {!readOnly && (
                          <button
                            onClick={() => updateProgress({ refundDecision: null, refundDetailsSaved: false, noRefundReason: "" })}
                            className="text-xs text-gray-400 hover:text-gray-600 mt-2 underline underline-offset-2 block"
                          >
                            Undo
                          </button>
                        )}
                      </div>
                    )}

                    {/* Saved: "Send refund now?" prompt */}
                    {progress.hasMovedOut === true && !progress.refundMarkedSent && progress.refundDetailsSaved && (progress.refundDecision === "yes" || progress.refundDecision === "partial") && (
                      <div className="space-y-3">
                        <div className="text-xs text-gray-500 space-y-0.5">
                          <p><span className="text-gray-400">Account</span> {progress.accountName}</p>
                          <p><span className="text-gray-400">Bank</span> {progress.bankName} · {progress.accountNumber}</p>
                          {progress.refundDecision === "partial" && progress.refundAmount && (
                            <p><span className="text-gray-400">Amount</span> {fmtCurrency(Number(progress.refundAmount))}</p>
                          )}
                          {progress.refundDecision === "yes" && causesCautionDeposit && (
                            <p><span className="text-gray-400">Amount</span> {fmtCurrency(causesCautionDeposit.amount)}</p>
                          )}
                        </div>
                        <p className="text-sm font-medium text-gray-900">Send refund now?</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setShowSendRefundModal(true)}
                            className="text-xs font-medium bg-[#FF5000] hover:bg-[#E64500] text-white rounded-lg px-3 py-1.5"
                          >
                            Yes, send now
                          </button>
                          <button
                            onClick={() => updateProgress({ refundDetailsSaved: false })}
                            className="text-xs text-gray-500 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50"
                          >
                            Edit details
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Form: decision + details */}
                    {progress.hasMovedOut === true && !progress.refundMarkedSent && !progress.refundDetailsSaved && !(progress.refundDecision === "no" && progress.refundDetailsSaved) && (
                      <div className="space-y-4">
                        {/* Decision selector */}
                        <div>
                          <p className="text-sm text-gray-600 mb-2">
                            Will the caution deposit{causesCautionDeposit ? ` (${fmtCurrency(causesCautionDeposit.amount)})` : ""} be refunded?
                          </p>
                          <div className="flex flex-col gap-2">
                            {(["yes", "partial", "no"] as const).map((opt) => {
                              const labels = { yes: "Yes, refund in full", partial: "Partial refund", no: "No refund" };
                              const sel = progress.refundDecision === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => updateProgress({ refundDecision: opt, refundDetailsSaved: false })}
                                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-left transition-colors ${sel ? "border-[#FF5000] bg-orange-50" : "border-gray-200 hover:border-gray-300 bg-white"}`}
                                >
                                  <span className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${sel ? "border-[#FF5000] bg-[#FF5000]" : "border-gray-300"}`}>
                                    {sel && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                  </span>
                                  <span className={`text-sm ${sel ? "text-orange-700 font-medium" : "text-gray-700"}`}>{labels[opt]}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Yes / Partial: bank details + Save */}
                        {(progress.refundDecision === "yes" || progress.refundDecision === "partial") && (
                          <div className="space-y-3">
                            {progress.refundDecision === "partial" && (
                              <div>
                                <label className="text-xs font-medium text-gray-700 mb-1 block">Refund amount (₦)</label>
                                <input
                                  type="number"
                                  value={progress.refundAmount}
                                  onChange={(e) => updateProgress({ refundAmount: e.target.value })}
                                  placeholder={causesCautionDeposit ? String(causesCautionDeposit.amount) : "e.g. 500000"}
                                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#FF5000]"
                                />
                              </div>
                            )}
                            <div>
                              <label className="text-xs font-medium text-gray-700 mb-1 block">Account name</label>
                              <input
                                type="text"
                                value={progress.accountName}
                                onChange={(e) => updateProgress({ accountName: e.target.value })}
                                placeholder="e.g. John Doe"
                                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#FF5000]"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-gray-700 mb-1 block">Bank name</label>
                              <input
                                type="text"
                                value={progress.bankName}
                                onChange={(e) => updateProgress({ bankName: e.target.value })}
                                placeholder="e.g. GTBank"
                                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#FF5000]"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-gray-700 mb-1 block">Account number</label>
                              <input
                                type="text"
                                value={progress.accountNumber}
                                onChange={(e) => updateProgress({ accountNumber: e.target.value })}
                                placeholder="e.g. 0123456789"
                                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#FF5000]"
                              />
                            </div>
                            {!readOnly && (
                              <button
                                onClick={() => {
                                  if (progress.accountName.trim() && progress.bankName.trim() && progress.accountNumber.trim()) {
                                    updateProgress({ refundDetailsSaved: true });
                                  }
                                }}
                                disabled={!progress.accountName.trim() || !progress.bankName.trim() || !progress.accountNumber.trim()}
                                className="w-full text-sm font-medium bg-gray-900 hover:bg-gray-800 text-white rounded-lg px-4 py-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        )}

                        {/* No: reason + Save */}
                        {progress.refundDecision === "no" && (
                          <div className="space-y-3">
                            <div>
                              <label className="text-xs font-medium text-gray-700 mb-1 block">Reason (optional)</label>
                              <textarea
                                value={progress.noRefundReason}
                                onChange={(e) => updateProgress({ noRefundReason: e.target.value.slice(0, 300) })}
                                rows={3}
                                placeholder="e.g. Deposit forfeited due to unpaid damages"
                                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#FF5000] resize-none"
                              />
                            </div>
                            {!readOnly && (
                              <button
                                onClick={() => updateProgress({ refundDetailsSaved: true })}
                                className="w-full text-sm font-medium bg-gray-900 hover:bg-gray-800 text-white rounded-lg px-4 py-2 transition-colors"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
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

      {/* Co-tenants View Modal */}
      <Dialog open={showCoTenantsModal} onOpenChange={(o) => { if (!o) setShowCoTenantsModal(false); }}>
        <DialogContent className="max-w-md bg-white rounded-xl border border-gray-200">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-base font-semibold text-gray-900">Co-tenants</DialogTitle>
              {!readOnly && (
                <button
                  onClick={() => {
                    setShowCoTenantsModal(false);
                    setDialogCoTenants(localCoTenants.map(ct => ({ ...ct, receives: { ...ct.receives } })));
                    setDialogRentResp(localRentResponsibility);
                    setDialogErrors({});
                    setResponsibilityResetWarning(false);
                    setShowCoTenantsDialog(true);
                  }}
                  className="text-xs font-medium border border-gray-200 text-gray-600 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors"
                >
                  Edit
                </button>
              )}
            </div>
          </DialogHeader>

          {localCoTenants.length === 0 ? (
            <div className="mt-4 text-center py-6">
              <p className="text-sm text-gray-400 mb-3">No co-tenants on this tenancy</p>
              {!readOnly && (
                <button
                  onClick={() => {
                    setShowCoTenantsModal(false);
                    setDialogCoTenants([]);
                    setDialogRentResp("lead");
                    setDialogErrors({});
                    setResponsibilityResetWarning(false);
                    setShowCoTenantsDialog(true);
                  }}
                  className="text-xs font-medium border border-gray-200 text-gray-600 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors"
                >
                  Add co-tenant
                </button>
              )}
            </div>
          ) : (
            <div className="mt-4 divide-y divide-gray-100">
              {/* Lead tenant */}
              {(() => {
                const leadIsResponsible = localRentResponsibility === "lead";
                return (
                  <div className="pb-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{tenancy.tenantName}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{tenancy.tenantPhone}</p>
                      </div>
                      <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full shrink-0">Lead tenant</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {leadIsResponsible || localRentResponsibility === "joint" ? (
                        <span className="text-xs bg-orange-50 text-orange-700 border border-orange-100 px-2 py-0.5 rounded-full">Pays rent</span>
                      ) : null}
                      <span className="text-xs bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full">Rent reminders</span>
                      <span className="text-xs bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full">Maintenance requests</span>
                      <span className="text-xs bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full">Renewal letters</span>
                    </div>
                  </div>
                );
              })()}

              {/* Co-tenants */}
              {localCoTenants.map((ct) => {
                const isResponsible = localRentResponsibility === ct.id || localRentResponsibility === "joint";
                return (
                  <div key={ct.id} className="py-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{ct.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{ct.relationship} · {ct.whatsappNumber}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {isResponsible && (
                        <span className="text-xs bg-orange-50 text-orange-700 border border-orange-100 px-2 py-0.5 rounded-full">Pays rent</span>
                      )}
                      {ct.receives.payments && (
                        <span className="text-xs bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full">Rent reminders</span>
                      )}
                      {ct.receives.maintenance && (
                        <span className="text-xs bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full">Maintenance updates</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Co-tenants Dialog */}
      <Dialog open={showCoTenantsDialog} onOpenChange={(o) => { if (!o) setShowCoTenantsDialog(false); }}>
        <DialogContent className="max-w-lg bg-white rounded-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-gray-900">Edit co-tenants</DialogTitle>
          </DialogHeader>

          <div className="mt-4 space-y-5">
            {dialogCoTenants.map((ct, idx) => (
              <div key={ct.id} className="border border-gray-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-700">Co-tenant {idx + 1}</p>
                  <button
                    onClick={() => {
                      const next = dialogCoTenants.filter((_, i) => i !== idx);
                      if (dialogRentResp === ct.id) {
                        setDialogRentResp("lead");
                        setResponsibilityResetWarning(true);
                      }
                      setDialogCoTenants(next);
                    }}
                    className="text-xs text-red-500 hover:text-red-700 transition-colors"
                  >
                    Remove
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Full name <span className="text-red-500">*</span></label>
                  <input
                    value={ct.name}
                    onChange={(e) => {
                      const next = [...dialogCoTenants];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setDialogCoTenants(next);
                    }}
                    placeholder="Full name"
                    className={`w-full h-10 px-3 text-sm border rounded-lg focus:outline-none focus:border-[#FF5000] ${dialogErrors[`name_${idx}`] ? "border-red-400" : "border-gray-200"}`}
                  />
                  {dialogErrors[`name_${idx}`] && <p className="text-xs text-red-500 mt-1">{dialogErrors[`name_${idx}`]}</p>}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">WhatsApp number <span className="text-red-500">*</span></label>
                  {(tenancy.coTenants ?? []).some(existing => existing.id === ct.id) ? (
                    <div>
                      <p className="text-sm text-gray-700 py-2">{ct.whatsappNumber}</p>
                      <p className="text-xs text-gray-400">To change the number, remove this co-tenant and add them again.</p>
                    </div>
                  ) : (
                    <>
                      <input
                        value={ct.whatsappNumber}
                        onChange={(e) => {
                          const next = [...dialogCoTenants];
                          next[idx] = { ...next[idx], whatsappNumber: e.target.value };
                          setDialogCoTenants(next);
                        }}
                        placeholder="e.g. +234 802 000 0000"
                        className={`w-full h-10 px-3 text-sm border rounded-lg focus:outline-none focus:border-[#FF5000] ${dialogErrors[`phone_${idx}`] ? "border-red-400" : "border-gray-200"}`}
                      />
                      {dialogErrors[`phone_${idx}`] && <p className="text-xs text-red-500 mt-1">{dialogErrors[`phone_${idx}`]}</p>}
                      <p className="text-xs text-gray-400 mt-1">They will get a WhatsApp message telling them they were added.</p>
                    </>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Relationship <span className="text-red-500">*</span></label>
                  <select
                    value={ct.relationship}
                    onChange={(e) => {
                      const next = [...dialogCoTenants];
                      next[idx] = { ...next[idx], relationship: e.target.value as CoTenant["relationship"] };
                      setDialogCoTenants(next);
                    }}
                    className="w-full h-10 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF5000] bg-white"
                  >
                    <option value="">Select relationship</option>
                    <option value="Spouse or partner">Spouse or partner</option>
                    <option value="Family member">Family member</option>
                    <option value="Friend or flatmate">Friend or flatmate</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-2">What should they receive on WhatsApp?</label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ct.receives.payments}
                        onChange={(e) => {
                          const next = [...dialogCoTenants];
                          next[idx] = { ...next[idx], receives: { ...next[idx].receives, payments: e.target.checked } };
                          setDialogCoTenants(next);
                        }}
                        className="w-4 h-4 accent-[#FF5000]"
                      />
                      <span className="text-sm text-gray-700">Payment messages (rent reminders, invoices and receipts)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ct.receives.maintenance}
                        onChange={(e) => {
                          const next = [...dialogCoTenants];
                          next[idx] = { ...next[idx], receives: { ...next[idx].receives, maintenance: e.target.checked } };
                          setDialogCoTenants(next);
                        }}
                        className="w-4 h-4 accent-[#FF5000]"
                      />
                      <span className="text-sm text-gray-700">Maintenance messages (repair updates and confirmations)</span>
                    </label>
                  </div>
                  {dialogErrors[`receives_${idx}`] && (
                    <p className="text-xs text-red-500 mt-1">{dialogErrors[`receives_${idx}`]}</p>
                  )}
                </div>
              </div>
            ))}

            {dialogCoTenants.length < 3 ? (
              <button
                onClick={() => {
                  setDialogCoTenants([
                    ...dialogCoTenants,
                    {
                      id: `ct-new-${Date.now()}`,
                      name: "",
                      whatsappNumber: "",
                      relationship: "Friend or flatmate",
                      receives: { payments: true, maintenance: true },
                    },
                  ]);
                }}
                className="text-sm font-medium text-[#FF5000] hover:text-[#E64500] transition-colors"
              >
                + Add co-tenant
              </button>
            ) : (
              <p className="text-xs text-gray-400 cursor-default" title="Maximum of 3 co-tenants">Maximum of 3 co-tenants reached</p>
            )}

            {dialogCoTenants.length > 0 && (
              <div className="pt-4 border-t border-gray-100">
                <label className="block text-xs font-medium text-gray-600 mb-2">Who is responsible for paying the rent?</label>
                <div className="space-y-2">
                  {[
                    { value: "lead", label: "Just the lead tenant" },
                    ...dialogCoTenants.filter(ct => ct.name.trim()).map(ct => ({ value: ct.id, label: ct.name })),
                    { value: "joint", label: "Everyone together (joint)" },
                  ].map((opt) => (
                    <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="dialogRentResp"
                        value={opt.value}
                        checked={dialogRentResp === opt.value}
                        onChange={() => { setDialogRentResp(opt.value); setResponsibilityResetWarning(false); }}
                        className="w-4 h-4 accent-[#FF5000]"
                      />
                      <span className="text-sm text-gray-700">{opt.label}</span>
                    </label>
                  ))}
                </div>
                {responsibilityResetWarning && (
                  <p className="text-xs text-gray-400 mt-2">The previously responsible co-tenant was removed. Responsibility has been reset to the lead tenant.</p>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setShowCoTenantsDialog(false)} className="border-gray-200 text-gray-600">Cancel</Button>
            <Button
              onClick={() => {
                const errors: Record<string, string> = {};
                dialogCoTenants.forEach((ct, idx) => {
                  if (!ct.name.trim()) errors[`name_${idx}`] = "Full name is required";
                  if (!ct.whatsappNumber.trim()) errors[`phone_${idx}`] = "WhatsApp number is required";
                  if (!ct.receives.payments && !ct.receives.maintenance) errors[`receives_${idx}`] = "Choose at least one";
                });
                if (Object.keys(errors).length > 0) {
                  setDialogErrors(errors);
                  return;
                }
                setLocalCoTenants(dialogCoTenants);
                setLocalRentResponsibility(dialogRentResp);
                setShowCoTenantsDialog(false);
                toast.success("Co-tenants saved.");
              }}
              className="bg-[#FF5000] hover:bg-[#E64500] text-white border-0"
            >
              Save changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Deactivate Renewal Dialog */}
      <Dialog open={showDeactivateRenewalDialog} onOpenChange={(o) => { if (!o) { setShowDeactivateRenewalDialog(false); setTimeout(() => deactivateRenewalTriggerRef.current?.focus(), 100); } }}>
        <DialogContent className="max-w-sm bg-white rounded-xl border border-gray-200">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-gray-900">Deactivate renewal</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-600 mt-1">Renewal will be turned off for this tenancy. Continue?</p>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => { setShowDeactivateRenewalDialog(false); setTimeout(() => deactivateRenewalTriggerRef.current?.focus(), 100); }} className="border-gray-200 text-gray-600">Cancel</Button>
            <Button onClick={handleDeactivateRenewal} className="bg-[#FF5000] hover:bg-[#E64500] text-white border-0">Deactivate renewal</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Send Refund Confirmation Dialog */}
      <Dialog open={showSendRefundModal} onOpenChange={(o) => { if (!o) setShowSendRefundModal(false); }}>
        <DialogContent className="max-w-sm bg-white rounded-xl border border-gray-200">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-gray-900">Confirm refund</DialogTitle>
          </DialogHeader>
          <div className="mt-3 space-y-2 text-sm text-gray-700">
            <div className="flex justify-between">
              <span className="text-gray-400">Tenant</span>
              <span className="font-medium">{tenancy.tenantName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Amount</span>
              <span className="font-medium">
                {progress.refundDecision === "partial"
                  ? (progress.refundAmount ? fmtCurrency(Number(progress.refundAmount)) : "—")
                  : causesCautionDeposit
                  ? fmtCurrency(causesCautionDeposit.amount)
                  : progress.refundAmount
                  ? fmtCurrency(Number(progress.refundAmount))
                  : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Account name</span>
              <span>{progress.accountName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Bank</span>
              <span>{progress.bankName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Account number</span>
              <span>{progress.accountNumber}</span>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-5">
            <Button variant="outline" onClick={() => setShowSendRefundModal(false)} className="border-gray-200 text-gray-600">Cancel</Button>
            <Button
              onClick={() => { updateProgress({ refundMarkedSent: true }); setShowSendRefundModal(false); }}
              className="bg-[#FF5000] hover:bg-[#E64500] text-white border-0"
            >
              Confirm &amp; send
            </Button>
          </div>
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

function LandlordTenanciesInner({ onMenuClick, isMobile, readOnly }: LandlordTenanciesProps) {
  const [selected, setSelected] = useState<Tenancy | null>(null);
  const [settingsTenancy, setSettingsTenancy] = useState<Tenancy | null>(null);
  const params = useSearchParams();
  const openId = params?.get("open");

  useEffect(() => {
    if (openId) {
      const t = MOCK_TENANCIES.find((x) => x.id === openId);
      if (t) {
        setSelected(t);
      }
    }
  }, [openId]);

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

export default function LandlordTenancies(props: LandlordTenanciesProps) {
  return (
    <Suspense fallback={null}>
      <LandlordTenanciesInner {...props} />
    </Suspense>
  );
}
