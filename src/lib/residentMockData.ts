// Shared mock data for Residents list and detail pages.

import { ServiceRequest } from "@/lib/landlordFacilityTypes";

export interface Building {
  id: string;
  name: string;
  address: string;
  commonAreas: string[];
}

export interface ResidentFee {
  id: string;
  name: string;
  amount: number;
  refundable: boolean;
  dateAdded: string;
}

export interface MoveOutDateChangeEntry {
  id: string;
  changedAt: string;
  changedBy: string;
  fromDate: string | null;
  toDate: string | null;
  reason: string;
}

export interface Resident {
  id: string;
  name: string;
  phone: string;
  unit: string;
  building: string;
  dateAdded: string;
  leaseEndDate?: string;
  moveOutDate?: string;
  fees?: ResidentFee[];
  moveOutDateHistory?: MoveOutDateChangeEntry[];
}

export interface ResidentRequest {
  id: string;
  title: string;
  location: string;
  status: "Open" | "In Progress" | "Resolved";
  date: string;
  raisedAt?: string;    // ISO datetime e.g. "2026-09-10T09:30:00"
  images?: string[];    // paths served from /public, e.g. ["/1.jpeg"]
  assignedTo?: string;  // facility manager name
}

export interface ResidentInvoice {
  id: string;
  dateGenerated: string;
  dueDate: string;
  category: "Diesel" | "Service Charge";
  amount: number;
  status: "Paid" | "Pending" | "Overdue";
}

export const MOCK_BUILDINGS: Building[] = [
  {
    id: "b-1",
    name: "Palm Grove Estate",
    address: "Ajah, Lagos",
    commonAreas: ["Main Lobby", "Generator Room", "Parking Lot"],
  },
  {
    id: "b-2",
    name: "Maple Court",
    address: "Lekki Phase 1, Lagos",
    commonAreas: ["Lobby", "Rooftop Garden", "Laundry Room"],
  },
  {
    id: "b-3",
    name: "Sapphire Heights",
    address: "Victoria Island, Lagos",
    commonAreas: ["Reception", "Swimming Pool", "Gym"],
  },
  {
    id: "b-4",
    name: "Ibiyinka",
    address: "Ikoyi, Lagos",
    commonAreas: ["Lobby", "Generator Room", "Car Park"],
  },
];

export const MOCK_RESIDENTS: Resident[] = [
  {
    id: "RES-001",
    name: "Chibuike Okonkwo",
    phone: "+234 803 441 2211",
    unit: "Flat 1A",
    building: "Palm Grove Estate",
    dateAdded: "2026-01-15",
  },
  {
    id: "RES-002",
    name: "Funmilola Adeyemi",
    phone: "+234 806 887 3344",
    unit: "Flat 2B",
    building: "Palm Grove Estate",
    dateAdded: "2026-02-03",
  },
  {
    id: "RES-003",
    name: "Aminu Suleiman",
    phone: "+234 812 223 9900",
    unit: "Flat 3C",
    building: "Maple Court",
    dateAdded: "2026-01-28",
  },
  {
    id: "RES-004",
    name: "Adaeze Nwosu",
    phone: "+234 809 551 7762",
    unit: "Flat 1B",
    building: "Maple Court",
    dateAdded: "2026-03-10",
  },
  {
    id: "RES-005",
    name: "Babatunde Fashola",
    phone: "+234 702 334 8810",
    unit: "Penthouse",
    building: "Sapphire Heights",
    dateAdded: "2026-03-22",
  },
  {
    id: "RES-006",
    name: "Chiamaka Igwe",
    phone: "+234 815 662 5531",
    unit: "Flat 4D",
    building: "Sapphire Heights",
    dateAdded: "2026-04-01",
  },
  {
    id: "RES-007",
    name: "Rahamat Alimi",
    phone: "+234 801 234 5678",
    unit: "2 Bedroom, Unit 4",
    building: "Ibiyinka",
    dateAdded: "2026-01-20",
    leaseEndDate: "2026-11-24",
    moveOutDate: "2026-12-11",
    fees: [
      { id: "fee-007-1", name: "Caution Deposit", amount: 500_000, refundable: true,  dateAdded: "2026-01-20" },
      { id: "fee-007-2", name: "Legal Fee",        amount: 150_000, refundable: false, dateAdded: "2026-01-20" },
    ],
    moveOutDateHistory: [
      {
        id: "mod-007-1",
        changedAt: "2026-11-15T10:30:00",
        changedBy: "Sonia Kraft",
        fromDate: "2026-11-24",
        toDate: "2026-12-11",
        reason: "Tenant requested additional time to complete relocation arrangements.",
      },
    ],
  },
  {
    id: "RES-008",
    name: "Nkechi Eze",
    phone: "+234 807 654 3210",
    unit: "3 Bedroom, Unit 2",
    building: "Ibiyinka",
    dateAdded: "2026-04-28",
    leaseEndDate: "2027-04-30",
    moveOutDate: "2027-01-31",
    fees: [
      { id: "fee-008-1", name: "Caution Deposit", amount: 750_000, refundable: true,  dateAdded: "2026-04-28" },
      { id: "fee-008-2", name: "Legal Fee",        amount: 200_000, refundable: false, dateAdded: "2026-04-28" },
    ],
    moveOutDateHistory: [],
  },
  {
    id: "RES-009",
    name: "Emeka Dike",
    phone: "+234 803 987 6543",
    unit: "1 Bedroom, Unit 7",
    building: "Ibiyinka",
    dateAdded: "2026-10-01",
    leaseEndDate: "2026-10-31",
    moveOutDate: "2026-12-31",
    fees: [
      { id: "fee-009-1", name: "Caution Deposit", amount: 150_000, refundable: true,  dateAdded: "2026-10-01" },
      { id: "fee-009-2", name: "Legal Fee",        amount: 100_000, refundable: false, dateAdded: "2026-10-01" },
    ],
    moveOutDateHistory: [],
  },
];

export const MOCK_RESIDENT_REQUESTS: Record<string, ResidentRequest[]> = {
  "RES-001": [
    {
      id: "rr-001-1",
      title: "Generator in Generator Room not starting — no backup power on upper floors since fault was first reported on 10 September",
      location: "Generator Room",
      status: "Open",
      date: "2026-09-10",
      raisedAt: "2026-09-10T09:30:00",
      images: ["/1.jpeg"],
      assignedTo: "Jide Akinola",
    },
    {
      id: "rr-001-2",
      title: "Main Lobby lights flickering",
      location: "Main Lobby",
      status: "In Progress",
      date: "2026-09-14",
      raisedAt: "2026-09-14T11:05:00",
      assignedTo: "Sarah Okonkwo",
    },
    {
      id: "rr-001-3",
      title: "Parking lot gate jammed",
      location: "Parking Lot",
      status: "Resolved",
      date: "2026-08-28",
      raisedAt: "2026-08-28T08:15:00",
      assignedTo: "Jide Akinola",
    },
  ],
  "RES-002": [
    {
      id: "rr-002-1",
      title: "Generator not supplying power to Flat 2B",
      location: "Generator Room",
      status: "Open",
      date: "2026-09-18",
      raisedAt: "2026-09-18T14:45:00",
      assignedTo: "Taiwo Adesanya",
    },
    {
      id: "rr-002-2",
      title: "Water pressure low at Main Lobby taps",
      location: "Main Lobby",
      status: "Resolved",
      date: "2026-09-02",
      raisedAt: "2026-09-02T10:00:00",
      assignedTo: "Sarah Okonkwo",
    },
  ],
  "RES-003": [
    {
      id: "rr-003-1",
      title: "Rooftop Garden drain blocked after rain",
      location: "Rooftop Garden",
      status: "Open",
      date: "2026-09-15",
      raisedAt: "2026-09-15T08:00:00",
      images: ["/2.jpeg", "/3.jpeg"],
      assignedTo: "Jide Akinola",
    },
    {
      id: "rr-003-2",
      title: "Laundry Room door handle broken",
      location: "Laundry Room",
      status: "In Progress",
      date: "2026-09-20",
      raisedAt: "2026-09-20T16:20:00",
    },
  ],
  "RES-004": [],
  "RES-005": [
    {
      id: "rr-005-1",
      title: "Swimming Pool pump making grinding noise",
      location: "Swimming Pool",
      status: "In Progress",
      date: "2026-09-22",
      raisedAt: "2026-09-22T09:00:00",
      images: ["/5.jpeg"],
      assignedTo: "Sarah Okonkwo",
    },
  ],
  "RES-006": [
    {
      id: "rr-006-1",
      title: "Reception entrance door closer faulty",
      location: "Reception",
      status: "Open",
      date: "2026-09-25",
      raisedAt: "2026-09-25T07:30:00",
    },
  ],
  "RES-007": [
    {
      id: "rr-007-1",
      title: "End-of-tenancy inspection requested before move-out",
      location: "2 Bedroom, Unit 4",
      status: "Open",
      date: "2026-11-20",
      raisedAt: "2026-11-20T10:00:00",
      assignedTo: "Jide Akinola",
    },
  ],
  "RES-008": [],
  "RES-009": [],
};

// Unified invoice records
export const MOCK_RESIDENT_INVOICES: Record<string, ResidentInvoice[]> = {
  "RES-001": [
    { id: "inv-001-1", dateGenerated: "2026-10-01", dueDate: "2026-10-03", category: "Service Charge", amount: 120_000, status: "Overdue" },
    { id: "inv-001-2", dateGenerated: "2026-10-01", dueDate: "2026-10-10", category: "Diesel",         amount:  45_000, status: "Pending" },
    { id: "inv-001-3", dateGenerated: "2026-09-01", dueDate: "2026-09-15", category: "Service Charge", amount: 120_000, status: "Paid" },
    { id: "inv-001-4", dateGenerated: "2026-09-01", dueDate: "2026-09-10", category: "Diesel",         amount:  45_000, status: "Paid" },
    { id: "inv-001-5", dateGenerated: "2026-08-01", dueDate: "2026-08-15", category: "Service Charge", amount: 120_000, status: "Paid" },
    { id: "inv-001-6", dateGenerated: "2026-08-01", dueDate: "2026-08-10", category: "Diesel",         amount:  45_000, status: "Paid" },
  ],
  "RES-002": [
    { id: "inv-002-1", dateGenerated: "2026-10-01", dueDate: "2026-10-15", category: "Service Charge", amount: 120_000, status: "Pending" },
    { id: "inv-002-2", dateGenerated: "2026-09-01", dueDate: "2026-09-15", category: "Service Charge", amount: 120_000, status: "Paid" },
    { id: "inv-002-3", dateGenerated: "2026-09-01", dueDate: "2026-09-10", category: "Diesel",         amount:  45_000, status: "Paid" },
  ],
  "RES-003": [
    { id: "inv-003-1", dateGenerated: "2026-10-01", dueDate: "2026-10-10", category: "Diesel",         amount:  38_000, status: "Pending" },
    { id: "inv-003-2", dateGenerated: "2026-09-01", dueDate: "2026-09-15", category: "Service Charge", amount:  80_000, status: "Paid" },
    { id: "inv-003-3", dateGenerated: "2026-09-01", dueDate: "2026-09-10", category: "Diesel",         amount:  38_000, status: "Overdue" },
  ],
  "RES-004": [
    { id: "inv-004-1", dateGenerated: "2026-10-01", dueDate: "2026-10-15", category: "Service Charge", amount:  80_000, status: "Paid" },
    { id: "inv-004-2", dateGenerated: "2026-09-01", dueDate: "2026-09-15", category: "Service Charge", amount:  80_000, status: "Paid" },
  ],
  "RES-005": [
    { id: "inv-005-1", dateGenerated: "2026-10-01", dueDate: "2026-10-10", category: "Diesel",         amount:  60_000, status: "Pending" },
    { id: "inv-005-2", dateGenerated: "2026-09-01", dueDate: "2026-09-15", category: "Service Charge", amount: 200_000, status: "Paid" },
    { id: "inv-005-3", dateGenerated: "2026-09-01", dueDate: "2026-09-10", category: "Diesel",         amount:  60_000, status: "Paid" },
  ],
  "RES-006": [
    { id: "inv-006-1", dateGenerated: "2026-09-01", dueDate: "2026-09-15", category: "Service Charge", amount: 200_000, status: "Paid" },
    { id: "inv-006-2", dateGenerated: "2026-09-01", dueDate: "2026-09-10", category: "Diesel",         amount:  60_000, status: "Overdue" },
  ],
  "RES-007": [
    { id: "inv-007-1", dateGenerated: "2026-11-01", dueDate: "2026-11-15", category: "Service Charge", amount:  50_000, status: "Paid" },
    { id: "inv-007-2", dateGenerated: "2026-10-01", dueDate: "2026-10-15", category: "Service Charge", amount:  50_000, status: "Paid" },
    { id: "inv-007-3", dateGenerated: "2026-10-01", dueDate: "2026-10-10", category: "Diesel",         amount:  25_000, status: "Paid" },
  ],
  "RES-008": [
    { id: "inv-008-1", dateGenerated: "2026-12-01", dueDate: "2026-12-15", category: "Service Charge", amount:  65_000, status: "Pending" },
    { id: "inv-008-2", dateGenerated: "2026-11-01", dueDate: "2026-11-15", category: "Service Charge", amount:  65_000, status: "Paid" },
  ],
  "RES-009": [
    { id: "inv-009-1", dateGenerated: "2026-10-01", dueDate: "2026-10-15", category: "Service Charge", amount:  30_000, status: "Paid" },
    { id: "inv-009-2", dateGenerated: "2026-10-01", dueDate: "2026-10-10", category: "Diesel",         amount:  15_000, status: "Paid" },
  ],
};

// ── New exports for resident tabbed profile ────────────────────────────────────

export interface ResidentChatLog {
  id: string;
  direction: "INBOUND" | "OUTBOUND";
  content: string;
  status: string;
  created_at: string;
  phone_number: string;
  message_type: string;
}

export const MOCK_RESIDENT_CHATS: Record<string, ResidentChatLog[]> = {
  "RES-001": [
    {
      id: "chat-001-1",
      direction: "OUTBOUND",
      content: "Hi Chibuike, this is a reminder that your October Service Charge of ₦120,000 is now overdue. Please make payment at your earliest convenience to avoid service disruption.",
      status: "delivered",
      created_at: "2026-10-01T09:05:00.000Z",
      phone_number: "+2348034412211",
      message_type: "text",
    },
    {
      id: "chat-001-2",
      direction: "INBOUND",
      content: "Good morning. I saw the invoice. I'll settle it by end of week. Also wanted to report that the generator in the generator room still hasn't been fixed — it's been over 3 weeks now.",
      status: "read",
      created_at: "2026-10-01T10:22:00.000Z",
      phone_number: "+2348034412211",
      message_type: "text",
    },
    {
      id: "chat-001-3",
      direction: "OUTBOUND",
      content: "Thank you for the update, Chibuike. We've escalated the generator issue and a technician has been scheduled for this week. We'll notify you once the visit is confirmed.",
      status: "delivered",
      created_at: "2026-10-01T11:00:00.000Z",
      phone_number: "+2348034412211",
      message_type: "text",
    },
    {
      id: "chat-001-4",
      direction: "INBOUND",
      content: "Also the lobby lights are still flickering at night. It's been reported before. Please look into it as well.",
      status: "read",
      created_at: "2026-10-02T08:45:00.000Z",
      phone_number: "+2348034412211",
      message_type: "text",
    },
    {
      id: "chat-001-5",
      direction: "OUTBOUND",
      content: "Noted, Chibuike. The lobby lights issue is already logged as In Progress. Our electrician will attend to both the generator and the lobby lights this week.",
      status: "delivered",
      created_at: "2026-10-02T09:30:00.000Z",
      phone_number: "+2348034412211",
      message_type: "text",
    },
    {
      id: "chat-001-6",
      direction: "INBOUND",
      content: "Alright, thank you. I'll make the payment by Friday.",
      status: "read",
      created_at: "2026-10-02T09:55:00.000Z",
      phone_number: "+2348034412211",
      message_type: "text",
    },
  ],
  "RES-002": [
    {
      id: "chat-002-1",
      direction: "OUTBOUND",
      content: "Hello Funmilola, your October Service Charge invoice of ₦120,000 has been generated and is due on 15 October 2026. Please make payment before the due date.",
      status: "delivered",
      created_at: "2026-10-01T09:10:00.000Z",
      phone_number: "+2348068873344",
      message_type: "text",
    },
    {
      id: "chat-002-2",
      direction: "INBOUND",
      content: "Thank you. I'll pay before the 15th. Please can you also update me on the generator issue? Power hasn't been stable in Flat 2B since last week.",
      status: "read",
      created_at: "2026-10-01T12:04:00.000Z",
      phone_number: "+2348068873344",
      message_type: "text",
    },
    {
      id: "chat-002-3",
      direction: "OUTBOUND",
      content: "Hi Funmilola, your complaint is logged and a technician has been assigned. We expect the generator supply to Flat 2B to be restored within 48 hours.",
      status: "delivered",
      created_at: "2026-10-01T13:15:00.000Z",
      phone_number: "+2348068873344",
      message_type: "text",
    },
    {
      id: "chat-002-4",
      direction: "INBOUND",
      content: "Okay, thank you. I hope it's sorted soon. The heat has been unbearable without the AC running properly.",
      status: "read",
      created_at: "2026-10-02T07:50:00.000Z",
      phone_number: "+2348068873344",
      message_type: "text",
    },
    {
      id: "chat-002-5",
      direction: "OUTBOUND",
      content: "We understand, and we apologise for the inconvenience. The technician's visit has been confirmed for tomorrow morning between 9am and 12pm. You don't need to be present.",
      status: "delivered",
      created_at: "2026-10-02T08:30:00.000Z",
      phone_number: "+2348068873344",
      message_type: "text",
    },
  ],
  "RES-003": [
    {
      id: "chat-003-1",
      direction: "OUTBOUND",
      content: "Dear Aminu, this is a reminder that your September Diesel invoice of ₦38,000 is now overdue. Your October Diesel invoice of ₦38,000 has also been generated and is due 10 October. Kindly settle both outstanding amounts.",
      status: "delivered",
      created_at: "2026-10-01T09:00:00.000Z",
      phone_number: "+2348122239900",
      message_type: "text",
    },
    {
      id: "chat-003-2",
      direction: "INBOUND",
      content: "Good morning. I'm aware of the overdue invoice — I had a travel issue last month. I'll pay both this week. Also the rooftop garden drain is still blocked. Water pools on the deck after any rain.",
      status: "read",
      created_at: "2026-10-01T10:30:00.000Z",
      phone_number: "+2348122239900",
      message_type: "text",
    },
    {
      id: "chat-003-3",
      direction: "OUTBOUND",
      content: "Thank you for the update, Aminu. We'll process both payments once received. The rooftop drain blockage has been escalated — our maintenance team will inspect it this week.",
      status: "delivered",
      created_at: "2026-10-01T11:10:00.000Z",
      phone_number: "+2348122239900",
      message_type: "text",
    },
    {
      id: "chat-003-4",
      direction: "INBOUND",
      content: "Also the laundry room door handle is still broken. I reported it last week and someone came but said they needed a spare part. Any update on that?",
      status: "read",
      created_at: "2026-10-03T08:15:00.000Z",
      phone_number: "+2348122239900",
      message_type: "text",
    },
    {
      id: "chat-003-5",
      direction: "OUTBOUND",
      content: "Hi Aminu, the spare part for the laundry room door handle is confirmed and will be installed by Thursday. We apologise for the delay.",
      status: "delivered",
      created_at: "2026-10-03T09:45:00.000Z",
      phone_number: "+2348122239900",
      message_type: "text",
    },
    {
      id: "chat-003-6",
      direction: "INBOUND",
      content: "Okay, thanks. I'll make the invoice payments tomorrow.",
      status: "read",
      created_at: "2026-10-03T10:05:00.000Z",
      phone_number: "+2348122239900",
      message_type: "text",
    },
  ],
  "RES-004": [
    {
      id: "chat-004-1",
      direction: "OUTBOUND",
      content: "Hello Adaeze, your October Service Charge invoice of ₦80,000 has been generated. It is due on 15 October 2026. Please make payment before the due date.",
      status: "delivered",
      created_at: "2026-10-01T09:15:00.000Z",
      phone_number: "+2348095517762",
      message_type: "text",
    },
    {
      id: "chat-004-2",
      direction: "INBOUND",
      content: "Thank you. I'll process the payment this week. I don't have any issues to report at the moment — everything has been fine so far.",
      status: "read",
      created_at: "2026-10-01T11:40:00.000Z",
      phone_number: "+2348095517762",
      message_type: "text",
    },
    {
      id: "chat-004-3",
      direction: "OUTBOUND",
      content: "That's great to hear, Adaeze! We appreciate the prompt response. Let us know if you ever need anything.",
      status: "delivered",
      created_at: "2026-10-01T12:00:00.000Z",
      phone_number: "+2348095517762",
      message_type: "text",
    },
    {
      id: "chat-004-4",
      direction: "INBOUND",
      content: "Will do. One small thing — the common area cleaning schedule for the lobby seems to have shifted. Is it still Monday and Thursday?",
      status: "read",
      created_at: "2026-10-04T09:00:00.000Z",
      phone_number: "+2348095517762",
      message_type: "text",
    },
    {
      id: "chat-004-5",
      direction: "OUTBOUND",
      content: "Good catch, Adaeze. The schedule was adjusted to Tuesday and Friday starting this month. We'll circulate an updated notice to all Maple Court residents shortly.",
      status: "delivered",
      created_at: "2026-10-04T09:30:00.000Z",
      phone_number: "+2348095517762",
      message_type: "text",
    },
  ],
  "RES-005": [
    {
      id: "chat-005-1",
      direction: "OUTBOUND",
      content: "Hello Babatunde, your October Diesel invoice of ₦60,000 has been generated and is due by 10 October 2026. Kindly make payment before the due date.",
      status: "delivered",
      created_at: "2026-10-01T09:20:00.000Z",
      phone_number: "+2347023348810",
      message_type: "text",
    },
    {
      id: "chat-005-2",
      direction: "INBOUND",
      content: "Got it, I'll pay today. On another note — the pool pump is making a very loud grinding noise. It started about a week ago. Is a technician coming to look at it?",
      status: "read",
      created_at: "2026-10-01T10:05:00.000Z",
      phone_number: "+2347023348810",
      message_type: "text",
    },
    {
      id: "chat-005-3",
      direction: "OUTBOUND",
      content: "Thank you, Babatunde. We've logged the pool pump issue — it is currently In Progress. A specialist technician has been engaged and will inspect it this week to prevent further damage.",
      status: "delivered",
      created_at: "2026-10-01T10:40:00.000Z",
      phone_number: "+2347023348810",
      message_type: "text",
    },
    {
      id: "chat-005-4",
      direction: "INBOUND",
      content: "Good. The noise is really disturbing, especially at night. It woke me up twice this week. Please make it a priority.",
      status: "read",
      created_at: "2026-10-02T07:30:00.000Z",
      phone_number: "+2347023348810",
      message_type: "text",
    },
    {
      id: "chat-005-5",
      direction: "OUTBOUND",
      content: "Understood, Babatunde. We've flagged this as urgent and the technician is scheduled for tomorrow morning. We'll update you once the inspection is complete.",
      status: "delivered",
      created_at: "2026-10-02T08:00:00.000Z",
      phone_number: "+2347023348810",
      message_type: "text",
    },
    {
      id: "chat-005-6",
      direction: "INBOUND",
      content: "Thank you. I'll transfer the diesel payment now.",
      status: "read",
      created_at: "2026-10-02T08:20:00.000Z",
      phone_number: "+2347023348810",
      message_type: "text",
    },
  ],
  "RES-006": [
    {
      id: "chat-006-1",
      direction: "OUTBOUND",
      content: "Dear Chiamaka, your September Diesel invoice of ₦60,000 remains overdue. Please make payment as soon as possible to avoid any interruption to your diesel allocation.",
      status: "delivered",
      created_at: "2026-10-01T09:25:00.000Z",
      phone_number: "+2348156625531",
      message_type: "text",
    },
    {
      id: "chat-006-2",
      direction: "INBOUND",
      content: "I'm sorry about the delay. I've been travelling. I'll make the payment by Wednesday. Also I want to report that the reception entrance door closer is faulty — the door doesn't shut properly.",
      status: "read",
      created_at: "2026-10-01T13:00:00.000Z",
      phone_number: "+2348156625531",
      message_type: "text",
    },
    {
      id: "chat-006-3",
      direction: "OUTBOUND",
      content: "Thank you, Chiamaka. We've logged the reception door issue — our maintenance team will attend to it this week. Please make the overdue payment at your earliest convenience.",
      status: "delivered",
      created_at: "2026-10-01T14:00:00.000Z",
      phone_number: "+2348156625531",
      message_type: "text",
    },
    {
      id: "chat-006-4",
      direction: "INBOUND",
      content: "Will do. The door is a security concern especially at night. Can it be looked at as a priority?",
      status: "read",
      created_at: "2026-10-02T10:10:00.000Z",
      phone_number: "+2348156625531",
      message_type: "text",
    },
    {
      id: "chat-006-5",
      direction: "OUTBOUND",
      content: "Absolutely, Chiamaka. We've re-classified the reception door issue as urgent. A technician will be on site tomorrow morning to fix the door closer. We take security very seriously.",
      status: "delivered",
      created_at: "2026-10-02T10:45:00.000Z",
      phone_number: "+2348156625531",
      message_type: "text",
    },
  ],
  "RES-007": [
    {
      id: "chat-007-1",
      direction: "OUTBOUND",
      content: "Dear Rahamat, your lease ended on 24 Nov 2026. As agreed, your move-out date has been extended to 11 Dec 2026. Daily occupation charges apply from 25 Nov. Please ensure all arrangements are in place.",
      status: "delivered",
      created_at: "2026-11-25T09:00:00.000Z",
      phone_number: "+2348012345678",
      message_type: "text",
    },
    {
      id: "chat-007-2",
      direction: "INBOUND",
      content: "Thank you for the reminder. I'm on track to clear out by the 11th. I will also need an inspection done before I leave.",
      status: "read",
      created_at: "2026-11-25T11:30:00.000Z",
      phone_number: "+2348012345678",
      message_type: "text",
    },
    {
      id: "chat-007-3",
      direction: "OUTBOUND",
      content: "Noted, Rahamat. We've logged a move-out inspection request. Our team will contact you to schedule a suitable time before 11 Dec.",
      status: "delivered",
      created_at: "2026-11-25T12:00:00.000Z",
      phone_number: "+2348012345678",
      message_type: "text",
    },
  ],
  "RES-008": [
    {
      id: "chat-008-1",
      direction: "OUTBOUND",
      content: "Hello Nkechi, we have noted your request to vacate early on 31 Jan 2027, ahead of your lease end date of 30 Apr 2027. Please confirm and we will process the refund of your caution deposit per clause 7.",
      status: "delivered",
      created_at: "2026-12-01T10:00:00.000Z",
      phone_number: "+2348076543210",
      message_type: "text",
    },
    {
      id: "chat-008-2",
      direction: "INBOUND",
      content: "Yes, confirmed. I'll be moving out on 31 January. Please process the refund as soon as possible after I hand over the keys.",
      status: "read",
      created_at: "2026-12-01T11:45:00.000Z",
      phone_number: "+2348076543210",
      message_type: "text",
    },
  ],
  "RES-009": [
    {
      id: "chat-009-1",
      direction: "OUTBOUND",
      content: "Dear Emeka, your lease ended on 31 Oct 2026. Occupation charges are accruing daily at ₦9,333/day. Your caution deposit of ₦150,000 has been exceeded. Please arrange to vacate as soon as possible.",
      status: "delivered",
      created_at: "2026-12-05T09:00:00.000Z",
      phone_number: "+2348039876543",
      message_type: "text",
    },
    {
      id: "chat-009-2",
      direction: "INBOUND",
      content: "I understand. I am sorting out the final arrangements and will be out by 31 December as agreed. I will pay the balance owed on departure.",
      status: "read",
      created_at: "2026-12-05T14:00:00.000Z",
      phone_number: "+2348039876543",
      message_type: "text",
    },
  ],
};

export interface ResidentOtherDoc {
  id: string;
  name: string;
  date: string; // ISO date
}

export const MOCK_RESIDENT_OTHER_DOCS: Record<string, ResidentOtherDoc[]> = {
  "RES-001": [
    { id: "odoc-001-1", name: "Tenancy Agreement", date: "2026-01-15" },
    { id: "odoc-001-2", name: "Move-In Inspection Report", date: "2026-01-15" },
  ],
  "RES-002": [
    { id: "odoc-002-1", name: "Tenancy Agreement", date: "2026-02-03" },
    { id: "odoc-002-2", name: "Move-In Inspection Report", date: "2026-02-03" },
  ],
  "RES-003": [
    { id: "odoc-003-1", name: "Tenancy Agreement", date: "2026-01-28" },
    { id: "odoc-003-2", name: "Move-In Inspection Report", date: "2026-01-28" },
  ],
  "RES-004": [
    { id: "odoc-004-1", name: "Tenancy Agreement", date: "2026-03-10" },
    { id: "odoc-004-2", name: "Move-In Inspection Report", date: "2026-03-10" },
  ],
  "RES-005": [
    { id: "odoc-005-1", name: "Tenancy Agreement", date: "2026-03-22" },
    { id: "odoc-005-2", name: "Move-In Inspection Report", date: "2026-03-22" },
  ],
  "RES-006": [
    { id: "odoc-006-1", name: "Tenancy Agreement", date: "2026-04-01" },
    { id: "odoc-006-2", name: "Move-In Inspection Report", date: "2026-04-01" },
  ],
  "RES-007": [
    { id: "odoc-007-1", name: "Tenancy Agreement", date: "2026-01-20" },
    { id: "odoc-007-2", name: "Move-In Inspection Report", date: "2026-01-20" },
    { id: "odoc-007-3", name: "Move-Out Extension Letter", date: "2026-11-15" },
  ],
  "RES-008": [
    { id: "odoc-008-1", name: "Tenancy Agreement", date: "2026-04-28" },
    { id: "odoc-008-2", name: "Move-In Inspection Report", date: "2026-04-28" },
    { id: "odoc-008-3", name: "Early Vacation Notice", date: "2026-11-30" },
  ],
  "RES-009": [
    { id: "odoc-009-1", name: "Tenancy Agreement", date: "2026-10-01" },
    { id: "odoc-009-2", name: "Move-In Inspection Report", date: "2026-10-01" },
  ],
};

export const MOCK_RESIDENT_SERVICE_REQUESTS: Record<string, ServiceRequest> = {
  "rr-001-1": {
    id: "rr-001-1", request_id: "RR-001-1",
    tenant_name: "Chibuike Okonkwo", reporter_name: "Chibuike Okonkwo",
    property_name: "Palm Grove Estate", issue_category: "Electrical",
    description: "Generator in Generator Room not starting — no backup power on upper floors since fault was first reported on 10 September",
    status: "open", date_reported: "2026-09-10T09:30:00.000Z",
    tenant_id: "RES-001", property_id: "b-1",
    source: "resident",
    attachments: [{ url: "/1.jpeg", type: "image", group: "original" }],
  },
  "rr-001-2": {
    id: "rr-001-2", request_id: "RR-001-2",
    tenant_name: "Chibuike Okonkwo", reporter_name: "Chibuike Okonkwo",
    property_name: "Palm Grove Estate", issue_category: "Electrical",
    description: "Main Lobby lights flickering",
    status: "in_progress", date_reported: "2026-09-14T11:05:00.000Z",
    tenant_id: "RES-001", property_id: "b-1",
    source: "resident",
  },
  "rr-002-1": {
    id: "rr-002-1", request_id: "RR-002-1",
    tenant_name: "Funmilola Adeyemi", reporter_name: "Funmilola Adeyemi",
    property_name: "Palm Grove Estate", issue_category: "Electrical",
    description: "Generator not supplying power to Flat 2B",
    status: "open", date_reported: "2026-09-18T14:45:00.000Z",
    tenant_id: "RES-002", property_id: "b-1",
    source: "resident",
  },
  "rr-003-1": {
    id: "rr-003-1", request_id: "RR-003-1",
    tenant_name: "Aminu Suleiman", reporter_name: "Aminu Suleiman",
    property_name: "Maple Court", issue_category: "Plumbing",
    description: "Rooftop Garden drain blocked after rain",
    status: "open", date_reported: "2026-09-15T08:00:00.000Z",
    tenant_id: "RES-003", property_id: "b-2",
    source: "resident",
    attachments: [
      { url: "/2.jpeg", type: "image", group: "original" },
      { url: "/3.jpeg", type: "image", group: "original" },
    ],
  },
  "rr-003-2": {
    id: "rr-003-2", request_id: "RR-003-2",
    tenant_name: "Aminu Suleiman", reporter_name: "Aminu Suleiman",
    property_name: "Maple Court", issue_category: "General",
    description: "Laundry Room door handle broken",
    status: "in_progress", date_reported: "2026-09-20T16:20:00.000Z",
    tenant_id: "RES-003", property_id: "b-2",
    source: "resident",
  },
  "rr-005-1": {
    id: "rr-005-1", request_id: "RR-005-1",
    tenant_name: "Babatunde Fashola", reporter_name: "Babatunde Fashola",
    property_name: "Sapphire Heights", issue_category: "Plumbing",
    description: "Swimming Pool pump making grinding noise",
    status: "in_progress", date_reported: "2026-09-22T09:00:00.000Z",
    tenant_id: "RES-005", property_id: "b-3",
    source: "resident",
    attachments: [{ url: "/5.jpeg", type: "image", group: "original" }],
  },
  "rr-006-1": {
    id: "rr-006-1", request_id: "RR-006-1",
    tenant_name: "Chiamaka Igwe", reporter_name: "Chiamaka Igwe",
    property_name: "Sapphire Heights", issue_category: "General",
    description: "Reception entrance door closer faulty",
    status: "open", date_reported: "2026-09-25T07:30:00.000Z",
    tenant_id: "RES-006", property_id: "b-3",
    source: "resident",
  },
  "rr-007-1": {
    id: "rr-007-1", request_id: "RR-007-1",
    tenant_name: "Rahamat Alimi", reporter_name: "Rahamat Alimi",
    property_name: "Ibiyinka", issue_category: "General",
    description: "End-of-tenancy inspection requested before move-out",
    status: "open", date_reported: "2026-11-20T10:00:00.000Z",
    tenant_id: "RES-007", property_id: "b-4",
    source: "resident",
  },
};

// ── Holdover / tenancy calculations ───────────────────────────────────────────

// Fixed reference date used throughout all mock calculations
export const MOCK_CURRENT_DATE = "2026-12-08";

// MOCK: backend calculates these figures
export const RESIDENT_MONTHLY_RENT: Record<string, number> = {
  "RES-007": 500_000,
  "RES-008": 650_000,
  "RES-009": 250_000,
};

// MOCK: backend calculates these figures
export const RESIDENT_MONTHLY_SERVICE_CHARGE: Record<string, number> = {
  "RES-007":  50_000,
  "RES-008":  65_000,
  "RES-009":  30_000,
};

export interface HoldoverFigures {
  holdoverDays: number;
  dailyRate: number;
  accruedAmount: number;
  refundableDeposits: ResidentFee[];
  totalDeposits: number;
  balance: number;
}

export interface EarlyMoveOutRefund {
  refundableDeposits: ResidentFee[];
  totalRefund: number;
}

// MOCK: backend calculates this
export function calcHoldoverFigures(resident: Resident): HoldoverFigures | null {
  if (!resident.leaseEndDate || !resident.moveOutDate) return null;
  const leaseEnd = new Date(resident.leaseEndDate);
  const moveOut = new Date(resident.moveOutDate);
  if (moveOut <= leaseEnd) return null;

  const today = new Date(MOCK_CURRENT_DATE);
  const holdoverStart = new Date(leaseEnd);
  holdoverStart.setDate(holdoverStart.getDate() + 1);
  const holdoverEnd = today < moveOut ? today : moveOut;

  const msPerDay = 1000 * 60 * 60 * 24;
  const holdoverDays = Math.max(
    0,
    Math.round((holdoverEnd.getTime() - holdoverStart.getTime()) / msPerDay) + 1
  );

  const monthlyRent = RESIDENT_MONTHLY_RENT[resident.id] ?? 300_000;
  const monthlyServiceCharge = RESIDENT_MONTHLY_SERVICE_CHARGE[resident.id] ?? 50_000;
  const dailyRate = Math.round((monthlyRent + monthlyServiceCharge) / 30);
  const accruedAmount = holdoverDays * dailyRate;

  const refundableDeposits = (resident.fees ?? []).filter((f) => f.refundable);
  const totalDeposits = refundableDeposits.reduce((s, f) => s + f.amount, 0);
  const balance = totalDeposits - accruedAmount;

  return { holdoverDays, dailyRate, accruedAmount, refundableDeposits, totalDeposits, balance };
}

// MOCK: backend calculates this
export function calcEarlyMoveOutRefund(resident: Resident): EarlyMoveOutRefund | null {
  if (!resident.leaseEndDate || !resident.moveOutDate) return null;
  const leaseEnd = new Date(resident.leaseEndDate);
  const moveOut = new Date(resident.moveOutDate);
  if (moveOut >= leaseEnd) return null;

  const refundableDeposits = (resident.fees ?? []).filter((f) => f.refundable);
  const totalRefund = refundableDeposits.reduce((s, f) => s + f.amount, 0);

  return { refundableDeposits, totalRefund };
}
