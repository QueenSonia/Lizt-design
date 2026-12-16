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
  leaseStartDate: string;
  leaseEndDate: string;
  paymentDate?: string;
  modeOfPayment?: string;
  transactionId?: string;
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
  leaseStartDate: "January 1, 2027",
  leaseEndDate: "December 31, 2027",
  modeOfPayment: "Bank Transfer",
  transactionId: "TXN-CDP-2026-004821",
};

function formatCurrency(amount: number) {
  return `₦${(amount ?? 0).toLocaleString("en-NG")}`;
}

function CautionDepositReceiptScreen({
  data,
}: {
  data: CautionDepositData;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="px-6 py-4">
        <Image
          alt="Lizt"
          src="/designs/receipt/lizt.png"
          width={120}
          height={40}
          className="h-[40px] w-auto"
        />
      </div>

      <div className="flex justify-center px-4 pb-8 sm:pb-12">
        <div className="bg-white max-w-[800px] w-full px-6 sm:px-8 md:px-12 lg:px-16 py-10 sm:py-12 md:py-16">

          {/* Mobile header */}
          <div className="sm:hidden mb-10">
            <div className="flex justify-between items-start mb-6">
              <Image
                alt="Property Kraft"
                src="/designs/receipt/property-kraft.png"
                width={120}
                height={40}
                className="h-[40px] w-auto"
              />
              <div className="text-right">
                <h1 className="text-base font-bold text-gray-900 mb-1.5 tracking-tight">
                  CAUTION DEPOSIT RECEIPT
                </h1>
                <p className="text-[10px] text-gray-600">
                  Receipt #{data.receiptId}
                </p>
              </div>
            </div>
          </div>

          {/* Desktop header */}
          <div className="hidden sm:flex justify-between items-start mb-16 md:mb-20">
            <Image
              alt="Property Kraft"
              src="/designs/receipt/property-kraft.png"
              width={150}
              height={50}
              className="h-[50px] w-auto"
            />
            <div className="text-right">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2 tracking-tight">
                CAUTION DEPOSIT RECEIPT
              </h1>
              <p className="text-xs text-gray-600">
                Receipt #{data.receiptId}
              </p>
            </div>
          </div>

          {/* Info section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-16 mb-10 sm:mb-14 md:mb-16">
            <div className="space-y-5 sm:space-y-6">
              <div>
                <p className="text-[10px] sm:text-[11px] text-gray-500 mb-2">Tenant</p>
                <p className="text-[13px] sm:text-sm font-medium text-gray-900">
                  {data.tenantName}
                </p>
              </div>
              <div>
                <p className="text-[10px] sm:text-[11px] text-gray-500 mb-2">Phone</p>
                <p className="text-[13px] sm:text-sm text-gray-900">
                  {data.tenantPhone}
                </p>
              </div>
              <div>
                <p className="text-[10px] sm:text-[11px] text-gray-500 mb-2">Property</p>
                <p className="text-[13px] sm:text-sm text-gray-900 leading-relaxed">
                  {data.propertyName}
                </p>
                <p className="text-[11px] sm:text-xs text-gray-500 mt-1 leading-relaxed">
                  {data.propertyAddress}
                </p>
              </div>
            </div>

            <div className="space-y-5 sm:space-y-6">
              <div>
                <p className="text-[10px] sm:text-[11px] text-gray-500 mb-2">Date</p>
                <p className="text-[13px] sm:text-sm text-gray-900">
                  {data.paymentDate}
                </p>
              </div>
              <div>
                <p className="text-[10px] sm:text-[11px] text-gray-500 mb-2">Mode of Payment</p>
                <p className="text-[13px] sm:text-sm text-gray-900">
                  {data.modeOfPayment}
                </p>
              </div>
              <div>
                <p className="text-[10px] sm:text-[11px] text-gray-500 mb-2">Transaction Reference</p>
                <p className="text-[13px] sm:text-sm text-gray-900 font-mono">
                  {data.transactionId}
                </p>
              </div>
              <div>
                <p className="text-[10px] sm:text-[11px] text-gray-500 mb-2">Lease Period</p>
                <p className="text-[13px] sm:text-sm text-gray-900">
                  {data.leaseStartDate} to {data.leaseEndDate}
                </p>
              </div>
            </div>
          </div>

          {/* Deposit breakdown */}
          <div className="mb-10 sm:mb-14 md:mb-16">
            <div className="bg-gray-900 text-white px-4 sm:px-5 py-3.5 sm:py-4 flex justify-between items-center mb-1">
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide">
                Description
              </span>
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide">
                Amount
              </span>
            </div>

            <div>
              <div className="px-4 sm:px-5 py-4 sm:py-5 flex justify-between items-start gap-3 sm:gap-4 bg-gray-50">
                <div className="flex-1">
                  <span className="text-[13px] sm:text-sm text-gray-700 leading-relaxed">
                    Caution Deposit
                  </span>
                  <p className="text-[11px] sm:text-xs text-gray-400 mt-1">
                    Refundable at the end of tenancy, subject to the terms of the tenancy agreement
                  </p>
                </div>
                <span className="text-[13px] sm:text-sm font-medium text-gray-900 tabular-nums whitespace-nowrap">
                  {formatCurrency(data.cautionDepositAmount)}
                </span>
              </div>

              <div className="border-t-2 border-gray-300 mt-2 pt-3 px-4 sm:px-5 py-2 sm:py-3 flex justify-between items-center gap-3 sm:gap-4">
                <span className="text-[13px] sm:text-sm font-bold text-gray-900 flex-1">
                  Total Paid
                </span>
                <span className="text-[15px] sm:text-lg font-bold text-green-700 tabular-nums whitespace-nowrap">
                  {formatCurrency(data.cautionDepositAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 sm:mt-16 md:mt-20 pt-8 sm:pt-10 border-t border-gray-200">
            <p className="text-[11px] sm:text-xs text-gray-500 leading-relaxed mb-10 sm:mb-12">
              This receipt confirms the payment of a caution deposit for the property and lease period stated above. The deposit is held in trust and will be refunded at the end of the tenancy, less any deductions for damages or outstanding obligations as permitted by the tenancy agreement.
            </p>

            <div className="text-center space-y-1">
              <p className="text-[10px] sm:text-[11px] text-gray-500">
                {data.landlordPhone}
              </p>
              <p className="text-[10px] sm:text-[11px] text-gray-500">
                {data.landlordEmail}
              </p>
              <p className="text-[10px] sm:text-[11px] text-gray-500">
                {data.landlordAddress}
              </p>
            </div>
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
