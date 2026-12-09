/* eslint-disable */
"use client";
import { useState, useMemo } from "react";
import { Search, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import LandlordTopNav from "./LandlordTopNav";
import {
  MOCK_TENANCIES,
  getMoveOutStage,
  isInMoveOutPipeline,
  getEffectiveMoveOutDate,
  isTenancyHoldover,
  fmtDate,
  fmtCurrency,
  MOCK_TODAY,
  type Tenancy,
  type MoveOutStage,
} from "./LandlordTenancies";

type Segment = "all" | MoveOutStage;

const SEGMENTS: { id: Segment; label: string }[] = [
  { id: "all", label: "All" },
  { id: "moving_out", label: "Moving out" },
  { id: "needs_date", label: "Needs a date" },
  { id: "awaiting_confirmation", label: "Awaiting confirmation" },
  { id: "refund_decision", label: "Refund decision" },
  { id: "refund_due", label: "Refund due" },
  { id: "completed", label: "Completed" },
];

type SortCol = "tenant" | "property" | "leaseEnd" | "moveOut" | "stage";
type SortDir = "asc" | "desc";

const PAGE_SIZE = 10;

function getDepositCell(t: Tenancy): { text: string; cls: string } {
  const stage = getMoveOutStage(t);
  if (!stage) return { text: "", cls: "" };
  if (stage === "moving_out" || stage === "needs_date" || stage === "awaiting_confirmation") {
    return { text: "After move-out", cls: "text-gray-400" };
  }
  if (stage === "refund_decision") {
    return { text: "Decision needed", cls: "text-gray-500" };
  }
  if (stage === "refund_due") {
    if (!t.refundMarkedSent && t.refundDueDate) {
      const today = new Date(MOCK_TODAY);
      const dueDate = new Date(t.refundDueDate);
      if (dueDate < today) {
        const daysOverdue = Math.round((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
        return { text: `Refund overdue by ${daysOverdue} ${daysOverdue === 1 ? "day" : "days"}`, cls: "text-red-600" };
      }
      return { text: `Refund due ${fmtDate(t.refundDueDate)}`, cls: "text-gray-600" };
    }
    return { text: "After move-out", cls: "text-gray-400" };
  }
  if (stage === "completed") {
    if (t.refundDecision === "yes") return { text: "Refunded", cls: "text-green-600" };
    if (t.refundDecision === "no") return { text: "No refund", cls: "text-gray-500" };
  }
  return { text: "", cls: "" };
}

function StageBadge({ t }: { t: Tenancy }) {
  const confirmed = t.moveOutConfirmed;
  const holdover = isTenancyHoldover(t);
  if (confirmed) {
    return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">Moved out</span>;
  }
  if (holdover) {
    return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">Holdover</span>;
  }
  const stage = getMoveOutStage(t);
  if (stage === "moving_out") {
    return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">Moving out</span>;
  }
  if (stage === "needs_date") {
    return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">Needs a date</span>;
  }
  if (stage === "awaiting_confirmation") {
    return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-orange-50 text-orange-700">Awaiting confirmation</span>;
  }
  if (stage === "refund_decision") {
    return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">Refund decision</span>;
  }
  if (stage === "refund_due") {
    const today = new Date(MOCK_TODAY);
    const dueDate = t.refundDueDate ? new Date(t.refundDueDate) : null;
    if (dueDate && dueDate < today) {
      return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700">Refund overdue</span>;
    }
    return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-orange-50 text-orange-700">Refund due</span>;
  }
  if (stage === "completed") {
    return <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-700">Completed</span>;
  }
  return null;
}

export default function LandlordMoveOuts({
  onMenuClick,
  isMobile,
}: {
  onMenuClick?: () => void;
  isMobile?: boolean;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const userRole = user?.role ?? "landlord";

  const [segment, setSegment] = useState<Segment>("all");
  const [search, setSearch] = useState("");
  const [sortCol, setSortCol] = useState<SortCol>("moveOut");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);

  // All pipeline tenancies
  const pipeline = useMemo(() => MOCK_TENANCIES.filter(isInMoveOutPipeline), []);

  // Counts per segment
  const counts = useMemo(() => {
    const c: Record<Segment, number> = {
      all: pipeline.length,
      moving_out: 0,
      needs_date: 0,
      awaiting_confirmation: 0,
      refund_decision: 0,
      refund_due: 0,
      completed: 0,
    };
    for (const t of pipeline) {
      const s = getMoveOutStage(t);
      if (s) c[s]++;
    }
    return c;
  }, [pipeline]);

  const filtered = useMemo(() => {
    let base = pipeline;
    if (segment !== "all") {
      base = base.filter((t) => getMoveOutStage(t) === segment);
    }
    const q = search.toLowerCase();
    if (q) {
      base = base.filter(
        (t) =>
          t.tenantName.toLowerCase().includes(q) ||
          t.propertyName.toLowerCase().includes(q)
      );
    }
    // Sort
    return [...base].sort((a, b) => {
      let diff = 0;
      if (sortCol === "tenant") diff = a.tenantName.localeCompare(b.tenantName);
      else if (sortCol === "property") diff = a.propertyName.localeCompare(b.propertyName);
      else if (sortCol === "leaseEnd") diff = a.endDate.localeCompare(b.endDate);
      else if (sortCol === "moveOut")
        diff = getEffectiveMoveOutDate(a).localeCompare(getEffectiveMoveOutDate(b));
      else if (sortCol === "stage") {
        const sa = getMoveOutStage(a) ?? "";
        const sb = getMoveOutStage(b) ?? "";
        diff = sa.localeCompare(sb);
      }
      return sortDir === "asc" ? diff : -diff;
    });
  }, [pipeline, segment, search, sortCol, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, filtered.length);

  function handleSort(col: SortCol) {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
    setPage(1);
  }

  function handleSearch(v: string) {
    setSearch(v);
    setPage(1);
  }

  function handleSegment(s: Segment) {
    setSegment(s);
    setPage(1);
  }

  // Navigating to tenancy detail: open tenancies screen with the tenancy pre-selected via URL param
  function openTenancy(t: Tenancy) {
    router.push(`/${userRole}/tenancies?open=${t.id}`);
  }

  function SortTh({ col, children }: { col: SortCol; children: React.ReactNode }) {
    return (
      <th className="text-left px-4 py-3 first:pl-6">
        <button
          onClick={() => handleSort(col)}
          className="text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-[#FF5000] transition-colors flex items-center gap-1"
        >
          {children}
          {sortCol === col && (
            <span className="text-[#FF5000]">{sortDir === "asc" ? " ↑" : " ↓"}</span>
          )}
        </button>
      </th>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#F8F7F4] overflow-hidden">
      {/* Header */}
      <div className="lg:fixed top-0 right-0 left-0 lg:left-72 z-20 bg-white shadow-sm">
        <div className="px-4 lg:px-8 py-4 flex items-center gap-3">
          {isMobile && onMenuClick && (
            <button
              onClick={onMenuClick}
              className="shrink-0 h-9 w-9 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-slate-100"
            >
              <svg className="w-5 h-5 text-slate-900" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}
          <div>
            <h1 className="text-lg font-semibold text-slate-900">Move-outs</h1>
            <p className="text-xs text-gray-400 mt-0.5">Tenants who are leaving, and what is left to do</p>
          </div>
        </div>

        <div className="border-t border-gray-200" />

        {/* Segments */}
        <div className="px-4 lg:px-8 py-3 overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {SEGMENTS.map((seg) => (
              <button
                key={seg.id}
                onClick={() => handleSegment(seg.id)}
                className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${
                  segment === seg.id
                    ? "bg-[#FF5000] text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {seg.label}
                <span
                  className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${
                    segment === seg.id
                      ? "bg-white/20 text-white"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {counts[seg.id]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="px-4 lg:px-8 pb-3">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search tenants, properties..."
              className="w-full pl-10 h-9 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#FF5000] focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto lg:pt-[196px]">
        <div className="px-4 sm:px-6 pt-6 pb-5">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 p-12 text-center shadow-sm">
              <p className="text-gray-700 text-sm font-medium">
                {segment === "all" ? "No move-outs right now" : "Nothing here"}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden sm:block bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <SortTh col="tenant">Tenant</SortTh>
                        <SortTh col="property">Property</SortTh>
                        <SortTh col="leaseEnd">Lease end</SortTh>
                        <SortTh col="moveOut">Move-out date</SortTh>
                        <SortTh col="stage">Status</SortTh>
                        <th className="text-left px-4 py-3 pr-6">
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Caution deposit</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {paginated.map((t) => {
                        const effectiveMoveOut = getEffectiveMoveOutDate(t);
                        const isSetByStaff = t.moveOutDateSetByStaff;
                        const holdover = isTenancyHoldover(t);
                        const deposit = getDepositCell(t);
                        return (
                          <tr
                            key={t.id}
                            onClick={() => openTenancy(t)}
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
                              ) : isSetByStaff ? (
                                <span className="text-gray-900">{fmtDate(effectiveMoveOut)}</span>
                              ) : (
                                <span className="text-gray-900">
                                  {fmtDate(effectiveMoveOut)}{" "}
                                  <span className="text-gray-400 text-xs">(default)</span>
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              <StageBadge t={t} />
                            </td>
                            <td className="px-4 py-4 pr-6">
                              {deposit.text && (
                                <span className={`text-xs ${deposit.cls}`}>{deposit.text}</span>
                              )}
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
                {paginated.map((t) => {
                  const effectiveMoveOut = getEffectiveMoveOutDate(t);
                  const isSetByStaff = t.moveOutDateSetByStaff;
                  const holdover = isTenancyHoldover(t);
                  const deposit = getDepositCell(t);
                  return (
                    <div
                      key={t.id}
                      onClick={() => openTenancy(t)}
                      className="px-4 py-4 cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-gray-900">{t.tenantName}</p>
                            <StageBadge t={t} />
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
                            {!isSetByStaff && <span className="text-gray-400 ml-1">(default)</span>}
                          </p>
                        </div>
                        {deposit.text && (
                          <div className="col-span-2 mt-1">
                            <p className="text-gray-400">Caution deposit</p>
                            <p className={deposit.cls}>{deposit.text}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-xs text-gray-500 order-2 sm:order-1">
                  {filtered.length === 0
                    ? "No results"
                    : `Showing ${rangeStart}-${rangeEnd} of ${filtered.length}`}
                </span>
                <div className="flex items-center gap-2 order-1 sm:order-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                    className="h-8 px-3 rounded-lg border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-gray-500">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
                    className="h-8 px-3 rounded-lg border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
