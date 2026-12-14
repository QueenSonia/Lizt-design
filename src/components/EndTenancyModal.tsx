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
  const [errors, setErrors] = useState({ reason: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setFormData(EMPTY_FORM);
      setErrors({ reason: "" });
      setIsSubmitting(false);
      onClose();
    }
  };

  const handleInputChange = (field: keyof EndTenancyData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validate = () => {
    const next = { reason: "" };
    if (!formData.reason) next.reason = "Please select a reason";
    setErrors(next);
    return !next.reason;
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
