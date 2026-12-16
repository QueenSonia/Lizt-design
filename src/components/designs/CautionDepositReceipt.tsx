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

function Row({ label, value, valueClass }: { label: string; value: React.ReactNode; valueClass?: string }) {
  return (
    <div className="flex gap-0 border-b border-gray-200 last:border-b-0">
      <div className="w-[38%] sm:w-[32%] shrink-0 py-3 sm:py-3.5 px-4 sm:px-6 bg-gray-50 border-r border-gray-200">
        <span className="text-[11px] sm:text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</span>
      </div>
      <div className={`flex-1 py-3 sm:py-3.5 px-4 sm:px-6 ${valueClass ?? ""}`}>
        {value}
      </div>
    </div>
  );
}

function CautionDepositReceiptScreen({ data }: { data: CautionDepositData }) {
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="px-6 py-4">
        <Image
          alt="Lizt"
          src="/designs/receipt/lizt.png"
          width={120}
          height={40}
          className="h-[36px] w-auto"
        />
      </div>

      <div className="flex justify-center px-4 pb-10 sm:pb-14">
        <div className="bg-white w-full max-w-[720px] shadow-sm border border-gray-200">

          {/* Letterhead */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5 px-6 sm:px-10 pt-8 sm:pt-10 pb-6 border-b border-gray-200">
            <Image
              alt="Property Kraft"
              src="/designs/receipt/property-kraft.png"
              width={140}
              height={48}
              className="h-[44px] w-auto"
            />
            <div className="text-left sm:text-right space-y-0.5">
              <p className="text-[11px] sm:text-xs text-gray-500">{data.landlordName}</p>
              <p className="text-[11px] sm:text-xs text-gray-500">{data.landlordAddress}</p>
              <p className="text-[11px] sm:text-xs text-gray-500">{data.landlordPhone}</p>
              <p className="text-[11px] sm:text-xs text-gray-500">{data.landlordEmail}</p>
            </div>
          </div>

          {/* Receipt title band */}
          <div className="bg-gray-900 px-6 sm:px-10 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
            <h1 className="text-sm sm:text-base font-bold text-white tracking-widest uppercase">
              Official Receipt
            </h1>
            <div className="text-left sm:text-right space-y-0.5">
              <p className="text-[10px] sm:text-[11px] text-gray-300">
                Receipt No: <span className="text-white font-medium">{data.receiptId}</span>
              </p>
              <p className="text-[10px] sm:text-[11px] text-gray-300">
                Date: <span className="text-white font-medium">{data.paymentDate}</span>
              </p>
            </div>
          </div>

          {/* Receipt body */}
          <div className="border-b border-gray-200">
            <Row
              label="Received from"
              value={
                <div>
                  <p className="text-[13px] sm:text-sm font-semibold text-gray-900">{data.tenantName}</p>
                  <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">{data.tenantPhone}</p>
                </div>
              }
            />
            <Row
              label="The sum of"
              value={
                <div>
                  <p className="text-lg sm:text-xl font-bold text-gray-900 tabular-nums">
                    {formatCurrency(data.cautionDepositAmount)}
                  </p>
                  <p className="text-[11px] sm:text-xs text-gray-500 mt-1 italic leading-relaxed">
                    ({amountToWords(data.cautionDepositAmount)})
                  </p>
                </div>
              }
            />
            <Row
              label="Being payment for"
              value={
                <div>
                  <p className="text-[13px] sm:text-sm font-medium text-gray-900">
                    Caution Deposit
                  </p>
                  <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5 leading-relaxed">
                    {data.propertyName}, {data.propertyAddress}
                  </p>
                </div>
              }
            />
            <Row
              label="Mode of payment"
              value={
                <p className="text-[13px] sm:text-sm text-gray-900">{data.modeOfPayment}</p>
              }
            />
          </div>

          {/* Note */}
          <div className="px-6 sm:px-10 py-5 border-b border-gray-200 bg-gray-50">
            <p className="text-[11px] sm:text-xs text-gray-500 leading-relaxed">
              This deposit is refundable at the end of the tenancy, less any lawful deductions for damages or outstanding obligations, in accordance with the terms of the tenancy agreement.
            </p>
          </div>

          {/* Signature section */}
          <div className="px-6 sm:px-10 py-8 sm:py-10">
            <div className="flex flex-col sm:flex-row sm:justify-between gap-10 sm:gap-16">
              <div className="flex-1">
                <div className="border-b border-gray-400 mb-2 h-8" />
                <p className="text-[10px] sm:text-[11px] text-gray-500 uppercase tracking-wide">Authorized Signature</p>
              </div>
              <div className="flex-1">
                <div className="border-b border-gray-400 mb-2 h-8" />
                <p className="text-[10px] sm:text-[11px] text-gray-500 uppercase tracking-wide">Date</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 px-6 sm:px-10 py-4 flex items-center justify-between">
            <p className="text-[10px] sm:text-[11px] text-gray-400">Received with thanks.</p>
            <Image
              alt="Lizt"
              src="/designs/receipt/lizt.png"
              width={60}
              height={20}
              className="h-[22px] w-auto opacity-60"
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
