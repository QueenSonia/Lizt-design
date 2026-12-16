"use client";
import React, { useEffect } from "react";
import { FormStepProps } from "../../types";
import { CoTenantFormEntry } from "@/schemas/kyc.schemas";

const RELATIONSHIPS = [
  "Spouse or partner",
  "Family member",
  "Friend or flatmate",
  "Other",
] as const;

const EMPTY_CO_TENANT = (): CoTenantFormEntry => ({
  id: `ct-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  name: "",
  whatsapp: "",
  relationship: "",
  receives_payments: true,
  receives_maintenance: true,
});

const CoTenantsStep: React.FC<FormStepProps> = ({
  formData,
  onDataChange,
  onValidationChange,
  isFieldTouched,
}) => {
  const choice = (formData as any).co_tenants_choice ?? "none";
  const coTenants: CoTenantFormEntry[] = (formData as any).co_tenants ?? [];
  const rentResp: string = (formData as any).rent_responsibility ?? "lead";

  useEffect(() => {
    if (choice === "none") {
      onValidationChange(true);
      return;
    }
    const valid = coTenants.length === 0 || coTenants.every(ct =>
      ct.name.trim() &&
      ct.whatsapp.trim() &&
      ct.relationship &&
      (ct.receives_payments || ct.receives_maintenance)
    );
    onValidationChange(valid);
  }, [choice, coTenants, onValidationChange]);

  function setChoice(val: "none" | "yes") {
    onDataChange({
      co_tenants_choice: val,
      co_tenants: val === "none" ? [] : coTenants,
      rent_responsibility: "lead",
    } as any);
  }

  function addCoTenant() {
    if (coTenants.length >= 3) return;
    onDataChange({ co_tenants: [...coTenants, EMPTY_CO_TENANT()] } as any);
  }

  function removeCoTenant(idx: number) {
    const next = coTenants.filter((_, i) => i !== idx);
    const removedId = coTenants[idx].id;
    const nextResp = rentResp === removedId ? "lead" : rentResp;
    onDataChange({ co_tenants: next, rent_responsibility: nextResp } as any);
  }

  function updateCoTenant(idx: number, patch: Partial<CoTenantFormEntry>) {
    const next = coTenants.map((ct, i) => i === idx ? { ...ct, ...patch } : ct);
    onDataChange({ co_tenants: next } as any);
  }

  const applicantPhone = (formData as any).phone_number ?? "";

  function phoneError(idx: number, val: string): string {
    if (!val.trim()) return "";
    const normalised = val.replace(/\s/g, "");
    if (normalised === applicantPhone.replace(/\s/g, "")) return "Cannot be your own number";
    const dup = coTenants.some((ct, i) => i !== idx && ct.whatsapp.replace(/\s/g, "") === normalised);
    if (dup) return "This number is already used by another co-tenant";
    return "";
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-gray-900 mb-3">Will anyone else live in the property with you?</p>
        <div className="grid grid-cols-2 gap-3">
          {(["none", "yes"] as const).map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setChoice(val)}
              className={`min-h-[44px] px-4 py-3 rounded-xl border-2 text-sm font-medium transition-colors ${
                choice === val
                  ? "border-[#FF5000] bg-orange-50 text-[#FF5000]"
                  : "border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              {val === "none" ? "No, just me" : "Yes"}
            </button>
          ))}
        </div>
      </div>

      {choice === "yes" && (
        <>
          <div className="space-y-4">
            {coTenants.map((ct, idx) => {
              const pErr = isFieldTouched(`co_tenant_phone_${idx}`) ? phoneError(idx, ct.whatsapp) : "";
              return (
                <div key={ct.id} className="border border-gray-200 rounded-xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-800">Co-tenant {idx + 1}</p>
                    <button
                      type="button"
                      onClick={() => removeCoTenant(idx)}
                      className="text-xs text-red-500 hover:text-red-700 transition-colors"
                    >
                      Remove
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Full name <span className="text-red-500">*</span>
                    </label>
                    <input
                      value={ct.name}
                      onChange={(e) => updateCoTenant(idx, { name: e.target.value })}
                      placeholder="Full name"
                      className={`w-full h-11 px-3 text-sm border rounded-xl focus:outline-none focus:border-[#FF5000] transition-colors ${
                        isFieldTouched(`co_tenant_name_${idx}`) && !ct.name.trim() ? "border-red-400" : "border-gray-200"
                      }`}
                    />
                    {isFieldTouched(`co_tenant_name_${idx}`) && !ct.name.trim() && (
                      <p className="text-xs text-red-500 mt-1">Full name is required</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      WhatsApp number <span className="text-red-500">*</span>
                    </label>
                    <input
                      value={ct.whatsapp}
                      onChange={(e) => updateCoTenant(idx, { whatsapp: e.target.value })}
                      placeholder="+234 802 000 0000"
                      className={`w-full h-11 px-3 text-sm border rounded-xl focus:outline-none focus:border-[#FF5000] transition-colors ${
                        (isFieldTouched(`co_tenant_phone_${idx}`) && (!ct.whatsapp.trim() || pErr)) ? "border-red-400" : "border-gray-200"
                      }`}
                    />
                    {isFieldTouched(`co_tenant_phone_${idx}`) && !ct.whatsapp.trim() && (
                      <p className="text-xs text-red-500 mt-1">WhatsApp number is required</p>
                    )}
                    {pErr && <p className="text-xs text-red-500 mt-1">{pErr}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Relationship to you <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {RELATIONSHIPS.map((rel) => (
                        <button
                          key={rel}
                          type="button"
                          onClick={() => updateCoTenant(idx, { relationship: rel })}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors text-left ${
                            ct.relationship === rel
                              ? "border-[#FF5000] bg-orange-50 text-[#FF5000]"
                              : "border-gray-200 text-gray-700 hover:border-gray-300"
                          }`}
                        >
                          {rel}
                        </button>
                      ))}
                    </div>
                    {isFieldTouched(`co_tenant_rel_${idx}`) && !ct.relationship && (
                      <p className="text-xs text-red-500 mt-1">Please select a relationship</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-2">
                      What should they receive on WhatsApp?
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
                        <input
                          type="checkbox"
                          checked={ct.receives_payments}
                          onChange={(e) => updateCoTenant(idx, { receives_payments: e.target.checked })}
                          className="w-4 h-4 accent-[#FF5000] shrink-0"
                        />
                        <span className="text-sm text-gray-700">Payment messages (rent reminders, invoices and receipts)</span>
                      </label>
                      <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
                        <input
                          type="checkbox"
                          checked={ct.receives_maintenance}
                          onChange={(e) => updateCoTenant(idx, { receives_maintenance: e.target.checked })}
                          className="w-4 h-4 accent-[#FF5000] shrink-0"
                        />
                        <span className="text-sm text-gray-700">Maintenance messages (repair updates and confirmations)</span>
                      </label>
                    </div>
                    {isFieldTouched(`co_tenant_receives_${idx}`) && !ct.receives_payments && !ct.receives_maintenance && (
                      <p className="text-xs text-red-500 mt-1">Choose at least one</p>
                    )}
                  </div>

                  <p className="text-xs text-gray-400 pt-1 border-t border-gray-100">
                    They will not receive renewal letters or verification codes. Only you will.
                  </p>
                </div>
              );
            })}
          </div>

          {coTenants.length < 3 && (
            <button
              type="button"
              onClick={addCoTenant}
              className="text-sm font-medium text-[#FF5000] hover:text-[#E64500] transition-colors"
            >
              + Add another co-tenant
            </button>
          )}

          {coTenants.length > 0 && (
            <div className="pt-4 border-t border-gray-100">
              <p className="text-sm font-medium text-gray-900 mb-3">Who will be responsible for paying the rent?</p>
              <div className="space-y-2">
                {[
                  { value: "lead", label: "Just me" },
                  ...coTenants.filter(ct => ct.name.trim()).map(ct => ({ value: ct.id, label: ct.name })),
                  { value: "joint", label: "Everyone together (joint)" },
                ].map((opt) => (
                  <label key={opt.value} className="flex items-center gap-3 cursor-pointer min-h-[44px]">
                    <input
                      type="radio"
                      name="rent_responsibility"
                      value={opt.value}
                      checked={rentResp === opt.value}
                      onChange={() => onDataChange({ rent_responsibility: opt.value } as any)}
                      className="w-4 h-4 accent-[#FF5000] shrink-0"
                    />
                    <span className="text-sm text-gray-700">{opt.label}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-2">
                Payment messages will go to the person responsible and to anyone you chose above.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CoTenantsStep;
