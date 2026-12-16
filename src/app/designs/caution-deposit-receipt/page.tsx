import type { Metadata } from "next";
import CautionDepositReceipt from "@/components/designs/CautionDepositReceipt";

export const metadata: Metadata = {
  title: "Caution Deposit Receipt",
};

export default function Page() {
  return <CautionDepositReceipt />;
}
