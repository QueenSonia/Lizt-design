"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

interface CautionDepositData {
  receiptId: string;
  tenantName: string;
  tenantPhone: string;
  propertyName: string;
  propertyAddress: string;
  landlordName: string;
  landlordPhone: string;
  landlordEmail: string;
  landlordAddress: string;
  cautionDepositAmount: number;
  paymentDate?: string;
  modeOfPayment?: string;
}

const MOCK_DATA: CautionDepositData = {
  receiptId: "CDP-2026-004821",
  tenantName: "Benjamin Udeogaranya",
  tenantPhone: "+234 901 234 5678",
  propertyName: "Three Bedroom Apartment (Ground Floor-Front)",
  propertyAddress: "3 Taye Olowu Street, Lekki Phase 1, Lagos",
  landlordName: "Property Kraft Limited",
  landlordPhone: "+234 803 456 7890",
  landlordEmail: "hello@propertykraft.com",
  landlordAddress: "21 Ibiyinka Salvador, Lekki",
  cautionDepositAmount: 1500000,
  modeOfPayment: "Bank Transfer",
};

function formatCurrency(amount: number) {
  return `₦${(amount ?? 0).toLocaleString("en-NG")}.00`;
}

function amountToWords(amount: number): string {
  if (amount === 0) return "Zero Naira Only";

  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convertHundreds(n: number): string {
    if (n === 0) return "";
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
    return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " and " + convertHundreds(n % 100) : "");
  }

  const billions = Math.floor(amount / 1_000_000_000);
  const millions = Math.floor((amount % 1_000_000_000) / 1_000_000);
  const thousands = Math.floor((amount % 1_000_000) / 1_000);
  const remainder = amount % 1_000;

  const parts: string[] = [];
  if (billions) parts.push(convertHundreds(billions) + " Billion");
  if (millions) parts.push(convertHundreds(millions) + " Million");
  if (thousands) parts.push(convertHundreds(thousands) + " Thousand");
  if (remainder) parts.push(convertHundreds(remainder));

  return parts.join(", ") + " Naira Only";
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1.5">{label}</p>
      {children}
    </div>
  );
}

function Divider() {
  return <div className="border-t border-gray-100" />;
}

function CautionDepositReceiptScreen({ data }: { data: CautionDepositData }) {
  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="flex justify-center">
        <div className="bg-white w-full max-w-[480px] shadow-sm">

          {/* Letterhead */}
          <div className="px-10 pt-10 pb-8">
            <Image
              alt="Property Kraft"
              src="/designs/receipt/property-kraft.png"
              width={130}
              height={44}
              className="h-[38px] w-auto mb-5"
            />
            <div className="space-y-0.5">
              <p className="text-xs text-gray-500">{data.landlordName}</p>
              <p className="text-xs text-gray-500">{data.landlordAddress}</p>
              <p className="text-xs text-gray-500">{data.landlordPhone} · {data.landlordEmail}</p>
            </div>
          </div>

          <Divider />

          {/* Title + meta */}
          <div className="px-10 py-7">
            <h1 className="text-lg font-bold text-gray-900 tracking-tight mb-4">
              Official Receipt
            </h1>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1">Receipt No.</p>
                <p className="text-sm text-gray-900 font-medium">{data.receiptId}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1">Date</p>
                <p className="text-sm text-gray-900 font-medium">{data.paymentDate}</p>
              </div>
            </div>
          </div>

          <Divider />

          {/* Body fields */}
          <div className="px-10 py-8 space-y-7">

            <Field label="Received from">
              <p className="text-sm font-semibold text-gray-900">{data.tenantName}</p>
              <p className="text-xs text-gray-500 mt-0.5">{data.tenantPhone}</p>
            </Field>

            <Field label="The sum of">
              <p className="text-2xl font-bold text-gray-900 tabular-nums tracking-tight">
                {formatCurrency(data.cautionDepositAmount)}
              </p>
              <p className="text-xs text-gray-400 mt-1.5 italic leading-relaxed">
                {amountToWords(data.cautionDepositAmount)}
              </p>
            </Field>

            <Field label="Being payment for">
              <p className="text-sm font-medium text-gray-900">Caution Deposit</p>
              <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                {data.propertyName},<br />{data.propertyAddress}
              </p>
            </Field>

            <Field label="Mode of payment">
              <p className="text-sm text-gray-900">{data.modeOfPayment}</p>
            </Field>

          </div>

          <Divider />

          {/* Note */}
          <div className="px-10 py-6">
            <p className="text-xs text-gray-400 leading-relaxed">
              This deposit is refundable at the end of the tenancy, less any lawful deductions for damages or outstanding obligations, in accordance with the terms of the tenancy agreement.
            </p>
          </div>

          <Divider />

          {/* Footer */}
          <div className="px-10 py-5 flex items-center justify-between">
            <p className="text-xs text-gray-400">Received with thanks.</p>
            <Image
              alt="Lizt"
              src="/designs/receipt/lizt.png"
              width={52}
              height={18}
              className="h-[18px] w-auto opacity-50"
            />
          </div>

        </div>
      </div>
    </div>
  );
}

export default function CautionDepositReceipt() {
  const [paymentDate, setPaymentDate] = useState<string>("");

  useEffect(() => {
    setPaymentDate(
      new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    );
  }, []);

  const data: CautionDepositData = {
    ...MOCK_DATA,
    paymentDate: paymentDate || "16 December 2026",
  };

  return <CautionDepositReceiptScreen data={data} />;
}
