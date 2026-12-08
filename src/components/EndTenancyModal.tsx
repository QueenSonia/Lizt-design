import { useState } from "react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Label } from "./ui/label";
import { toast } from "sonner";

interface EndTenancyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: EndTenancyData) => void;
  tenantName?: string;
  propertyName?: string;
  leaseEndDate?: string;
}

interface EndTenancyData {
  reason: string;
  notes: string;
  effectiveDate: string;
  moveOutDate: string;
  cautionRefund: "yes" | "no" | "partial" | "";
  cautionRefundAmount?: string;
}

const endTenancyReasons = [
  "Rent expired",
  "Tenant requested",
  "Eviction",
  "Other",
];

const EMPTY_FORM: EndTenancyData = {
  reason: "",
  notes: "",
  effectiveDate: "",
  moveOutDate: "",
  cautionRefund: "",
  cautionRefundAmount: "",
};

export function EndTenancyModal({
  isOpen,
  onClose,
  onConfirm,
  tenantName = "Unknown Tenant",
  propertyName = "Unknown Property",
  leaseEndDate,
}: EndTenancyModalProps) {
  const [formData, setFormData] = useState<EndTenancyData>(EMPTY_FORM);
  const [errors, setErrors] = useState({ reason: "", moveOutDate: "", cautionRefund: "", cautionRefundAmount: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setFormData(EMPTY_FORM);
      setErrors({ reason: "", moveOutDate: "", cautionRefund: "", cautionRefundAmount: "" });
      setIsSubmitting(false);
      onClose();
    }
  };

  const handleInputChange = (field: keyof EndTenancyData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const isHoldover = (() => {
    if (!formData.moveOutDate || !leaseEndDate) return false;
    return new Date(formData.moveOutDate) > new Date(leaseEndDate);
  })();

  const validate = () => {
    const next = { reason: "", moveOutDate: "", cautionRefund: "", cautionRefundAmount: "" };
    if (!formData.reason) next.reason = "Please select a reason";
    if (!formData.moveOutDate) next.moveOutDate = "Please enter a move-out date";
    if (!formData.cautionRefund) next.cautionRefund = "Please select an option";
    if (formData.cautionRefund === "partial" && !formData.cautionRefundAmount?.trim()) {
      next.cautionRefundAmount = "Please enter the refund amount";
    }
    setErrors(next);
    return !next.reason && !next.moveOutDate && !next.cautionRefund && !next.cautionRefundAmount;
  };

  const handleConfirm = async () => {
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      onConfirm({
        ...formData,
        effectiveDate: new Date().toISOString().split("T")[0],
      });
      toast.success("Tenancy ended successfully.");
      handleOpenChange(false);
    } catch {
      toast.error("Failed to end tenancy. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle = (hasError: boolean) => ({
    width: "100%",
    height: 40,
    padding: "0 12px",
    fontSize: 14,
    border: `1px solid ${hasError ? "#ef4444" : "#cbd5e1"}`,
    borderRadius: 8,
    outline: "none",
    color: "#0f172a",
    backgroundColor: "#fff",
  });

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg bg-white rounded-xl shadow-xl border border-slate-200">
        <DialogHeader className="pb-5 border-b border-slate-100">
          <DialogTitle className="text-xl text-slate-900">End Tenancy</DialogTitle>
          <DialogDescription className="text-slate-500 mt-1">
            {tenantName} • {propertyName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-5">
          {/* Reason */}
          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-slate-700">
              Reason <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.reason}
              onValueChange={(value) => handleInputChange("reason", value)}
            >
              <SelectTrigger className="h-10 border-slate-300 focus:border-orange-500 focus:ring-orange-500">
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {endTenancyReasons.map((reason) => (
                  <SelectItem key={reason} value={reason}>
                    {reason}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.reason && <p className="text-xs text-red-500">{errors.reason}</p>}
          </div>

          {/* Move-out date */}
          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-slate-700">
              Move-out date <span className="text-red-500">*</span>
            </Label>
            {leaseEndDate && (
              <p className="text-xs text-slate-400">
                Lease ends {new Date(leaseEndDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
              </p>
            )}
            <input
              type="date"
              value={formData.moveOutDate}
              onChange={(e) => handleInputChange("moveOutDate", e.target.value)}
              style={inputStyle(!!errors.moveOutDate)}
              onFocus={(e) => { e.currentTarget.style.borderColor = "#f97316"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = errors.moveOutDate ? "#ef4444" : "#cbd5e1"; }}
            />
            {errors.moveOutDate && <p className="text-xs text-red-500">{errors.moveOutDate}</p>}
            {isHoldover && (
              <div style={{
                marginTop: 6, padding: "7px 10px",
                backgroundColor: "#fef9f0", border: "1px solid #fed7aa",
                borderRadius: 7, fontSize: 12, color: "#92400e", lineHeight: 1.5,
              }}>
                Move-out is after the lease end date. Daily holdover charges will apply from the day after lease expiry until the tenant vacates.
              </div>
            )}
          </div>

          {/* Caution deposit refund */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-slate-700">
              Caution deposit refund <span className="text-red-500">*</span>
            </Label>
            <p className="text-xs text-slate-400">Will the caution deposit be refunded to the tenant?</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(["yes", "partial", "no"] as const).map((opt) => {
                const labels = { yes: "Yes, refund in full", partial: "Partial refund", no: "No refund" };
                const selected = formData.cautionRefund === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleInputChange("cautionRefund", opt)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: `1px solid ${selected ? "#f97316" : errors.cautionRefund ? "#ef4444" : "#e2e8f0"}`,
                      backgroundColor: selected ? "#fff7ed" : "#fff",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span style={{
                      width: 16, height: 16, borderRadius: "50%", flexShrink: 0,
                      border: `2px solid ${selected ? "#f97316" : "#cbd5e1"}`,
                      backgroundColor: selected ? "#f97316" : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      {selected && <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#fff" }} />}
                    </span>
                    <span style={{ fontSize: 13, color: selected ? "#c2410c" : "#334155", fontWeight: selected ? 500 : 400 }}>
                      {labels[opt]}
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.cautionRefund && <p className="text-xs text-red-500">{errors.cautionRefund}</p>}

            {/* Partial amount input */}
            {formData.cautionRefund === "partial" && (
              <div className="space-y-1.5" style={{ marginTop: 4 }}>
                <Label className="text-sm font-medium text-slate-700">
                  Refund amount (₦) <span className="text-red-500">*</span>
                </Label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 250000"
                  value={formData.cautionRefundAmount ?? ""}
                  onChange={(e) => handleInputChange("cautionRefundAmount", e.target.value)}
                  style={inputStyle(!!errors.cautionRefundAmount)}
                  onFocus={(e) => { e.currentTarget.style.borderColor = "#f97316"; }}
                  onBlur={(e) => { e.currentTarget.style.borderColor = errors.cautionRefundAmount ? "#ef4444" : "#cbd5e1"; }}
                />
                {errors.cautionRefundAmount && <p className="text-xs text-red-500">{errors.cautionRefundAmount}</p>}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-5 border-t border-slate-100">
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
            className="border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="bg-red-600 hover:bg-red-700 text-white border-0"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Processing...
              </>
            ) : (
              "Confirm End Tenancy"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
