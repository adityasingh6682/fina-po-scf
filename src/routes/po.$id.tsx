import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { findSubmittedPo, type SubmittedPo } from "@/lib/submitted-pos";
import {
  Globe,
  ChevronRight,
  Send,
  CheckCircle2,
  Clock,
  Upload,
  FilePen,
  ShieldCheck,
  GitPullRequestArrow,
  AlertTriangle,
  XCircle,
  User,
  Users,
  FileText,
  Eye,
  Info,
  PackageCheck,

} from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { MobileChrome } from "@/components/MobileChrome";
import { FinaButton } from "@/components/FinaButton";
import { CreatePoButton } from "@/components/CreatePoButton";
import { ConfirmDeliveryFlow } from "@/components/ConfirmDeliveryFlow";
import { AuthorizePaymentFlow } from "@/components/AuthorizePaymentFlow";
import { ReviewRevisionFlow } from "@/components/ReviewRevisionFlow";
import { canBuyerCancel, nextRevisionStatus, readRevisionDecisions, saveRevisionDecision, type RevisionDecision } from "@/lib/po-revisions";
import { CancelOrderFlow } from "@/components/CancelOrderFlow";
import { toast } from "sonner";

type Initiator = "Self" | "Account Manager";

const INITIATORS: Record<string, Initiator> = {
  "001": "Self",
  "0187": "Account Manager",
  "0188": "Account Manager",
  "0189": "Self",
  "022": "Self",
  "045": "Account Manager",
  "067": "Self",
  "088": "Account Manager",
  "099": "Self",
  "110": "Account Manager",
  "115": "Self",
};

function InitiatorChip({ initiator }: { initiator: Initiator }) {
  const self = initiator === "Self";
  return (
    <span
      className={`inline-flex w-fit max-w-full items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-medium leading-snug border-border bg-secondary text-muted-foreground`}
    >
      {self ? (
        <User className="h-3 w-3 text-muted-foreground" />
      ) : (
        <Users className="h-3 w-3 text-muted-foreground" />
      )}
      {self ? "Self Initiated" : "Initiated by Account Manager"}
    </span>
  );
}

export const Route = createFileRoute("/po/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Purchase Order #${params.id.startsWith("PO-") ? params.id : `PO-2025-${params.id}`} — Fina` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "View details, timeline and tenure summary for this supply chain finance purchase order.",
      },
      { property: "og:title", content: `Purchase Order #${params.id.startsWith("PO-") ? params.id : `PO-2025-${params.id}`} — Fina` },
      {
        property: "og:description",
        content:
          "View details, timeline and tenure summary for this supply chain finance purchase order.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => {
    const initiator =
      search.initiator === "am" ? "am" : search.initiator === "self" ? "self" : undefined;
    return initiator ? { initiator } : {};
  },
  component: POPage,
});

// ---------- Data ----------

type Item = { sku: string; product: string; unit: number; qty: number; uom: string };
type TimelineStatus = "done" | "active" | "pending";
type TimelineItem = { label: string; ts: string; status: TimelineStatus };
type PoStatus =
  | "awaiting"
  | "upload-invoice"
  | "authorize-payment"
  | "review-revision"
  | "paid-supplier"
  | "confirm-delivery"
  | "order-fulfilled"
  | "rejected"
  | "cancelled";

// Account Manager–initiated POs use a simplified 4-step timeline
function amTimeline(status: PoStatus, source: TimelineItem[]): TimelineItem[] {
  const tsOf = (kw: string[]) =>
    source.find((t) => kw.some((k) => t.label.toLowerCase().includes(k)))?.ts;
  const order: PoStatus[] = [
    "awaiting",
    "review-revision",
    "authorize-payment",
    "upload-invoice",
    "paid-supplier",
    "confirm-delivery",
    "order-fulfilled",
  ];
  const idx = order.indexOf(status);
  const stage =
    status === "rejected"
      ? 1
      : idx <= 2
        ? 1 // verification
        : idx === 3
          ? 2 // disbursement
          : idx === 4 || idx === 5
            ? 3
            : 4; // fulfilled
  const mk = (label: string, i: number, ts?: string): TimelineItem => ({
    label,
    ts: i < stage ? (ts ?? "Completed") : i === stage ? (ts ?? "In progress") : "Pending",
    status: i < stage ? "done" : i === stage ? "active" : "pending",
  });
  return [
    mk("Purchase Order Created", 0, tsOf(["created"])),
    mk("Purchase Order Verification", 1, tsOf(["approv", "authoriz", "revision"])),
    mk("Supplier Disbursement", 2, tsOf(["disburse", "paid"])),
    mk("Order Fulfilled", 3, tsOf(["fulfilled", "delivery"])),
  ];
}



type PoData = {
  poNumber: string;
  submitted: string;
  ref: string;
  orderDate: string;
  status: PoStatus;
  supplierName: string;
  tenor: string;
  paymentMode: string;
  accountManager?: string;
  items: Item[];
  totals: {
    orderAmount: number;
    vat: number;
    subtotal: number;
    credit: number;
    disbursement: number;
    netPayable: number;
  };
  timeline: TimelineItem[];
};

const PO_DATA: Record<string, PoData> = {
  "001": {
    poNumber: "PO-2025-001",
    submitted: "Submitted on 15 Jan 2025",
    ref: "SCF-2025-8821",
    orderDate: "15-01-2025",
    status: "awaiting",
    supplierName: "TechParts Inc.",
    tenor: "30 Days",
    paymentMode: "Pay Before Delivery",
    items: [
      { sku: "SKU-001", product: "USB-C Hub Adapter", unit: 85, qty: 10, uom: "Piece" },
      { sku: "SKU-002", product: "HDMI Cable 2m", unit: 25, qty: 30, uom: "Piece" },
      { sku: "SKU-003", product: "Wireless Mouse", unit: 45, qty: 12, uom: "Piece" },
    ],
    totals: {
      orderAmount: 2140,
      vat: 321,
      subtotal: 2461,
      credit: 238.05,
      disbursement: 2461,
      netPayable: 2699.05,
    },
    timeline: [
      { label: "Purchase Order Created", ts: "Mar 8, 2026 • 10:15 AM", status: "done" },
      { label: "Supplier Approval Pending", ts: "Mar 8, 2026 • 10:18 AM", status: "active" },
      { label: "Authorization Pending", ts: "Pending", status: "pending" },
      { label: "Upload Invoice", ts: "Pending", status: "pending" },
      { label: "Confirm Delivery", ts: "Pending", status: "pending" },
      { label: "Order Fulfilled", ts: "Pending", status: "pending" },
    ],
  },
  "0187": {
    poNumber: "PO-2025-0187",
    submitted: "Submitted on 18 Feb 2026",
    ref: "SCF-2025-7370",
    orderDate: "18-02-2026",
    status: "upload-invoice",
    supplierName: "Tech Solutions LLC",
    tenor: "60 Days",
    paymentMode: "Pay After Delivery",
    accountManager: "Sarah Mitchell",
    items: [
      { sku: "SKU-001", product: "Server Rack Unit", unit: 450, qty: 20, uom: "Piece" },
      { sku: "SKU-002", product: "Network Switch 48-Port", unit: 380, qty: 15, uom: "Piece" },
      { sku: "SKU-003", product: "Cat6 Cable Bundle", unit: 45, qty: 60, uom: "Piece" },
    ],
    totals: {
      orderAmount: 17400,
      vat: 2610,
      subtotal: 20010,
      credit: 238.05,
      disbursement: 20010,
      netPayable: 20248.05,
    },
    timeline: [
      { label: "Purchase Order Created", ts: "Mar 8, 2026 • 10:15 AM", status: "done" },
      { label: "Supplier Approved", ts: "Mar 8, 2026 • 10:18 AM", status: "done" },
      { label: "Upload Invoice", ts: "Mar 10, 2026 • 11:30 AM", status: "active" },
      { label: "Confirm Delivery", ts: "Pending", status: "pending" },
      { label: "Order Fulfilled", ts: "Pending", status: "pending" },
    ],
  },
  "0188": {
    poNumber: "PO-2025-0188",
    submitted: "Submitted on 20 Feb 2026",
    ref: "SCF-2025-7369",
    orderDate: "20-02-2026",
    status: "authorize-payment",
    supplierName: "Tech Solutions LLC",
    tenor: "30 Days",
    paymentMode: "Pay Before Delivery",
    accountManager: "Sarah Mitchell",
    items: [
      { sku: "SKU-001", product: "Industrial Sensor Kit", unit: 520, qty: 12, uom: "Piece" },
      { sku: "SKU-002", product: "PLC Controller Module", unit: 890, qty: 8, uom: "Piece" },
      { sku: "SKU-003", product: "Relay Board Pack", unit: 65, qty: 40, uom: "Piece" },
    ],
    totals: {
      orderAmount: 15960,
      vat: 2394,
      subtotal: 18354,
      credit: 238.05,
      disbursement: 18354,
      netPayable: 18592.05,
    },
    timeline: [
      { label: "Purchase Order Created", ts: "Mar 8, 2026 • 10:15 AM", status: "done" },
      { label: "Supplier Approved", ts: "Mar 8, 2026 • 10:18 AM", status: "done" },
      { label: "Authorization Pending", ts: "Mar 9, 2026 • 02:45 PM", status: "active" },
      { label: "Upload Invoice", ts: "Pending", status: "pending" },
      { label: "Confirm Delivery", ts: "Pending", status: "pending" },
      { label: "Order Fulfilled", ts: "Pending", status: "pending" },
    ],
  },
  "022": {
    poNumber: "PO-2025-022",
    submitted: "Submitted on 5 Feb 2025",
    ref: "SCF-2025-8758",
    orderDate: "05-02-2025",
    status: "authorize-payment",
    supplierName: "Innovative Tech Co.",
    tenor: "30 Days",
    paymentMode: "Pay Before Delivery",
    items: [
      { sku: "SKU-001", product: "Smart Watch Pro", unit: 350, qty: 5, uom: "Piece" },
      { sku: "SKU-002", product: "Fitness Band", unit: 120, qty: 10, uom: "Piece" },
    ],
    totals: {
      orderAmount: 2950,
      vat: 442.5,
      subtotal: 3392.5,
      credit: 238.05,
      disbursement: 3392.5,
      netPayable: 3630.55,
    },
    timeline: [
      { label: "Purchase Order Created", ts: "Mar 8, 2026 • 10:15 AM", status: "done" },
      { label: "Supplier Approved", ts: "Mar 8, 2026 • 10:18 AM", status: "done" },
      { label: "Authorization Pending", ts: "Mar 9, 2026 • 02:45 PM", status: "active" },
      { label: "Upload Invoice", ts: "Pending", status: "pending" },
      { label: "Confirm Delivery", ts: "Pending", status: "pending" },
      { label: "Order Fulfilled", ts: "Pending", status: "pending" },
    ],
  },
  "110": {
    poNumber: "PO-2025-110",
    submitted: "Submitted on 14 Mar 2025",
    ref: "SCF-2025-7830",
    orderDate: "14-03-2025",
    status: "upload-invoice",
    supplierName: "Digital Innovations LLC",
    tenor: "60 Days",
    paymentMode: "Pay After Delivery",
    accountManager: "James Anderson",
    items: [
      { sku: "SKU-001", product: 'Smart Display 10"', unit: 280, qty: 5, uom: "Piece" },
      { sku: "SKU-002", product: "IoT Gateway Hub", unit: 195, qty: 4, uom: "Piece" },
      { sku: "SKU-003", product: "Motion Sensor 6-Pack", unit: 55, qty: 8, uom: "Piece" },
    ],
    totals: {
      orderAmount: 2620,
      vat: 393,
      subtotal: 3013,
      credit: 238.05,
      disbursement: 3013,
      netPayable: 3251.05,
    },
    timeline: [
      { label: "Purchase Order Created", ts: "Mar 8, 2026 • 10:15 AM", status: "done" },
      { label: "Supplier Approved", ts: "Mar 8, 2026 • 10:18 AM", status: "done" },
      { label: "Upload Invoice", ts: "Mar 10, 2026 • 11:30 AM", status: "active" },
      { label: "Confirm Delivery", ts: "Pending", status: "pending" },
      { label: "Order Fulfilled", ts: "Pending", status: "pending" },
    ],
  },
  "0189": {
    poNumber: "PO-2025-0189",
    submitted: "Submitted on 22 Feb 2026",
    ref: "SCF-2025-7368",
    orderDate: "22-02-2026",
    status: "review-revision",
    supplierName: "Tech Solutions LLC",
    tenor: "30 Days",
    paymentMode: "Pay Before Delivery",
    items: [
      { sku: "SKU-001", product: "Thermal Printer", unit: 320, qty: 10, uom: "Piece" },
      { sku: "SKU-002", product: "Barcode Scanner", unit: 185, qty: 15, uom: "Piece" },
      { sku: "SKU-003", product: "Receipt Paper Roll 50pk", unit: 40, qty: 80, uom: "Piece" },
    ],
    totals: {
      orderAmount: 9175,
      vat: 1376.25,
      subtotal: 10551.25,
      credit: 238.05,
      disbursement: 10551.25,
      netPayable: 10789.3,
    },
    timeline: [
      { label: "Purchase Order Created", ts: "Mar 8, 2026 • 10:15 AM", status: "done" },
      { label: "Supplier Approved", ts: "Mar 8, 2026 • 10:18 AM", status: "done" },
      { label: "Review Revision", ts: "Mar 9, 2026 • 02:40 PM", status: "active" },
      { label: "Authorization Pending", ts: "Pending", status: "pending" },
      { label: "Upload Invoice", ts: "Pending", status: "pending" },
      { label: "Confirm Delivery", ts: "Pending", status: "pending" },
      { label: "Order Fulfilled", ts: "Pending", status: "pending" },
    ],
  },
  "045": {
    poNumber: "PO-2025-045",
    submitted: "Submitted on 20 Jan 2025",
    ref: "SCF-2025-8693",
    orderDate: "20-01-2025",
    status: "paid-supplier",
    supplierName: "Future Gadgets Ltd.",
    tenor: "30 Days",
    paymentMode: "Pay Before Delivery",
    accountManager: "James Anderson",
    items: [
      { sku: "SKU-001", product: "Bluetooth Speaker", unit: 150, qty: 20, uom: "Piece" },
      { sku: "SKU-002", product: "Noise Cancelling Earbuds", unit: 200, qty: 10, uom: "Piece" },
      { sku: "SKU-003", product: "Portable Charger 20K", unit: 75, qty: 15, uom: "Piece" },
    ],
    totals: {
      orderAmount: 6125,
      vat: 918.75,
      subtotal: 7043.75,
      credit: 238.05,
      disbursement: 7043.75,
      netPayable: 7281.8,
    },
    timeline: [
      { label: "Purchase Order Created", ts: "Mar 8, 2026 • 10:15 AM", status: "done" },
      { label: "Supplier Approved", ts: "Mar 8, 2026 • 10:18 AM", status: "done" },
      { label: "Authorization Approved", ts: "Mar 9, 2026 • 02:45 PM", status: "done" },
      { label: "Invoice Submitted", ts: "Mar 10, 2026 • 11:30 AM", status: "done" },
      { label: "Delivery Confirmed", ts: "Mar 12, 2026 • 11:20 AM", status: "done" },
      { label: "Order Fulfilled", ts: "Pending", status: "pending" },
    ],
  },
  "067": {
    poNumber: "PO-2025-067",
    submitted: "Submitted on 10 Mar 2025",
    ref: "SCF-2025-8629",
    orderDate: "10-03-2025",
    status: "paid-supplier",
    supplierName: "NextGen Electronics",
    tenor: "60 Days",
    paymentMode: "Pay After Delivery",
    items: [
      { sku: "SKU-001", product: "LED Desk Lamp", unit: 65, qty: 8, uom: "Piece" },
      { sku: "SKU-002", product: "Webcam HD 1080p", unit: 95, qty: 5, uom: "Piece" },
    ],
    totals: {
      orderAmount: 995,
      vat: 149.25,
      subtotal: 1144.25,
      credit: 238.05,
      disbursement: 1144.25,
      netPayable: 1382.3,
    },
    timeline: [
      { label: "Purchase Order Created", ts: "Mar 8, 2026 • 10:15 AM", status: "done" },
      { label: "Supplier Approved", ts: "Mar 8, 2026 • 10:18 AM", status: "done" },
      { label: "Invoice Submitted", ts: "Mar 10, 2026 • 11:30 AM", status: "done" },
      { label: "Delivery Confirmed", ts: "Mar 12, 2026 • 11:20 AM", status: "done" },
      { label: "Order Fulfilled", ts: "Pending", status: "pending" },
    ],
  },
  "115": {
    poNumber: "PO-2025-115",
    submitted: "Submitted on 22 Mar 2026",
    ref: "SCF-2026-4417",
    orderDate: "22-03-2026",
    status: "confirm-delivery",
    supplierName: "Emirates Electro Supply",
    tenor: "30 Days",
    paymentMode: "Pay After Delivery",
    items: [
      { sku: "SKU-001", product: "Industrial Water Pump", unit: 650, qty: 6, uom: "Piece" },
      { sku: "SKU-002", product: "Cable Tray 3m", unit: 210, qty: 5, uom: "Piece" },
    ],
    totals: {
      orderAmount: 4950,
      vat: 742.5,
      subtotal: 5692.5,
      credit: 238.05,
      disbursement: 5692.5,
      netPayable: 5930.55,
    },
    timeline: [
      { label: "Purchase Order Created", ts: "Mar 20, 2026 • 09:10 AM", status: "done" },
      { label: "Supplier Approved", ts: "Mar 20, 2026 • 09:40 AM", status: "done" },
      { label: "Invoice Submitted", ts: "Mar 21, 2026 • 02:15 PM", status: "done" },
      { label: "Confirm Delivery", ts: "In progress", status: "active" },
      { label: "Order Fulfilled", ts: "Pending", status: "pending" },
    ],
  },
  "088": {
    poNumber: "PO-2025-088",
    submitted: "Submitted on 12 Dec 2024",
    ref: "SCF-2025-8566",
    orderDate: "12-12-2024",
    status: "order-fulfilled",
    supplierName: "Advanced Robotics Corp.",
    tenor: "60 Days",
    paymentMode: "Pay After Delivery",
    accountManager: "Sarah Mitchell",
    items: [
      { sku: "SKU-001", product: "Robotic Arm Kit", unit: 430, qty: 5, uom: "Piece" },
      { sku: "SKU-002", product: "Servo Motor Pack", unit: 85, qty: 20, uom: "Piece" },
      { sku: "SKU-003", product: "Sensor Module Set", unit: 60, qty: 10, uom: "Piece" },
    ],
    totals: {
      orderAmount: 4450,
      vat: 667.5,
      subtotal: 5117.5,
      credit: 238.05,
      disbursement: 5117.5,
      netPayable: 5355.55,
    },
    timeline: [
      { label: "Purchase Order Created", ts: "Mar 8, 2026 • 10:15 AM", status: "done" },
      { label: "Supplier Approved", ts: "Mar 8, 2026 • 10:18 AM", status: "done" },
      { label: "Invoice Submitted", ts: "Mar 10, 2026 • 11:30 AM", status: "done" },
      { label: "Delivery Confirmed", ts: "Mar 12, 2026 • 11:20 AM", status: "done" },
      { label: "Order Fulfilled", ts: "Mar 12, 2026 • 11:20 AM", status: "done" },
    ],
  },
  "099": {
    poNumber: "PO-2025-099",
    submitted: "Submitted on 28 Jan 2025",
    ref: "SCF-2025-8534",
    orderDate: "28-01-2025",
    status: "rejected",
    supplierName: "Smart Devices Inc.",
    tenor: "30 Days",
    paymentMode: "Pay Before Delivery",
    items: [
      { sku: "SKU-001", product: "Smart Thermostat", unit: 250, qty: 12, uom: "Piece" },
      { sku: "SKU-002", product: "Smart Plug 4-Pack", unit: 80, qty: 15, uom: "Piece" },
      { sku: "SKU-003", product: "WiFi Range Extender", unit: 120, qty: 10, uom: "Piece" },
    ],
    totals: {
      orderAmount: 5400,
      vat: 810,
      subtotal: 6210,
      credit: 238.05,
      disbursement: 6210,
      netPayable: 6448.05,
    },
    timeline: [
      { label: "Purchase Order Created", ts: "Pending", status: "pending" },
      { label: "Supplier Approval Pending", ts: "Pending", status: "pending" },
      { label: "Authorization Pending", ts: "Pending", status: "pending" },
      { label: "Upload Invoice", ts: "Pending", status: "pending" },
      { label: "Confirm Delivery", ts: "Pending", status: "pending" },
      { label: "Order Fulfilled", ts: "Pending", status: "pending" },
    ],
  },
};

// Second preview order lets both agreed payment paths be reviewed from the list.
PO_DATA["0190"] = { ...PO_DATA["0189"], poNumber: "PO-2025-0190", ref: "SCF-2025-7367", paymentMode: "Pay After Delivery" };

// ---------- Small building blocks ----------

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass-card rounded-xl border p-4">
      <div className="mb-3 border-b border-border pb-3 text-[15px] font-semibold text-foreground">
        {title}
      </div>
      {children}
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-[12px] text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-[13px] text-foreground">{value}</div>
    </div>
  );
}

function PartyCard({
  title,
  name,
  contact,
  orderDate,
  address,
  email,
  simple,
}: {
  title: string;
  name: string;
  contact: string;
  orderDate: string;
  address: string;
  email: string;
  simple?: boolean;
}) {
  return (
    <Card title={title}>
      <div className="mb-3 text-[15px] font-semibold text-foreground">{name}</div>
      {!simple && (
        <>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <Field label="Contact:" value={contact} />
            <Field label="Order Date:" value={orderDate} />
          </div>
          <div className="mt-3">
            <Field label="Address:" value={address} />
          </div>
        </>
      )}
      <div className="mt-3">
        <Field label="Email:" value={email} />
      </div>
    </Card>
  );
}

function DocumentsSection() {
  const docs = ["Customer PO", "Supplier Invoice"];
  return (
    <div className="glass-card mb-4 rounded-xl border p-4">
      <div className="mb-3 text-[15px] font-semibold">Documents</div>
      <ul className="divide-y divide-[#E7EAE2]">
        {docs.map((d) => (
          <li key={d} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
            <span className="flex items-center gap-2 text-[14px] text-foreground">
              <FileText className="h-4 w-4 text-muted-foreground" />
              {d}
            </span>
            <FinaButton variant="secondary" size="sm">
              <Eye className="h-4 w-4" /> View
            </FinaButton>
          </li>
        ))}
      </ul>
    </div>
  );
}


function StatusPill({ status }: { status: PoStatus }) {
  if (status === "upload-invoice") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff4d6] px-3 py-1 text-xs font-semibold text-[#8a5a00] dark:bg-[#3a2b00] dark:text-[#ffce4f]">
        <FilePen className="h-3.5 w-3.5" /> Upload Invoice
      </span>
    );
  }
  if (status === "authorize-payment") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffe5d6] px-3 py-1 text-xs font-semibold text-[#a24a00] dark:bg-[#3a2200] dark:text-[#ffa45c]">
        <ShieldCheck className="h-3.5 w-3.5" /> Pending Authorization
      </span>
    );
  }
  if (status === "review-revision") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f0e6ff] px-3 py-1 text-xs font-semibold text-brand dark:bg-[#2a1f5e] dark:text-[#b7a5ff]">
        <GitPullRequestArrow className="h-3.5 w-3.5" /> Revision Pending Review
      </span>
    );
  }
  if (status === "paid-supplier") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f7ee] px-3 py-1 text-xs font-semibold text-[#127a4a] dark:bg-[#0d3b27] dark:text-[#4ade80]">
        <CheckCircle2 className="h-3.5 w-3.5" /> Paid to Supplier
      </span>
    );
  }
  if (status === "confirm-delivery") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d7f2ee] px-3 py-1 text-xs font-semibold text-[#0f766e] dark:bg-[#073a35] dark:text-[#5eead4]">
        <PackageCheck className="h-3.5 w-3.5" /> Confirm Delivery
      </span>
    );
  }
  if (status === "order-fulfilled") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f7ee] px-3 py-1 text-xs font-semibold text-[#127a4a] dark:bg-[#0d3b27] dark:text-[#4ade80]">
        <CheckCircle2 className="h-3.5 w-3.5" /> Order Fulfilled
      </span>
    );
  }
  if (status === "cancelled") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
        <XCircle className="h-3.5 w-3.5" /> Cancelled
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffe4e4] px-3 py-1 text-xs font-semibold text-[#b3261e] dark:bg-[#4a1414] dark:text-[#ff8a8a]">
        <XCircle className="h-3.5 w-3.5" /> Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7D8] px-3 py-1 text-xs font-semibold text-[#365314] dark:bg-[#233506] dark:text-[#D4FA7C]">
      <Send className="h-3.5 w-3.5" /> Awaiting Supplier
    </span>
  );
}

// AM-initiated POs show the current activity-timeline stage as their status
function amStatusLabel(steps: TimelineItem[], status: PoStatus) {
  if (status === "rejected") return "Rejected";
  const active = steps.find((t) => t.status === "active");
  return active ? active.label : "Order Fulfilled";
}

const AM_STAGE_STYLE: Record<string, string> = {
  "Purchase Order Verification": "bg-[#d7f2ee] text-[#0f766e] dark:bg-[#073a35] dark:text-[#5eead4]",
  "Supplier Disbursement": "bg-[#dcf1fb] text-[#06638e] dark:bg-[#0b3247] dark:text-[#7cd4fd]",
  "Order Fulfilled": "bg-[#d1fadf] text-[#05603a] dark:bg-[#0d3b27] dark:text-[#4ade80]",
  Rejected: "bg-[#ffe4e4] text-[#b3261e] dark:bg-[#4a1414] dark:text-[#ff8a8a]",
};

function AmStatusPill({ label }: { label: string }) {
  const done = label === "Order Fulfilled";
  const rejected = label === "Rejected";
  const cls = AM_STAGE_STYLE[label] ?? "bg-[#f1f5f9] text-[#334155]";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>
      {rejected ? (
        <XCircle className="h-3.5 w-3.5" />
      ) : done ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <Clock className="h-3.5 w-3.5" />
      )}
      {label}
    </span>
  );
}

function money(n: number) {
  return `SAR ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function SummaryRow({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 ${
        bold ? "font-semibold" : "text-foreground/80"
      }`}
    >
      <span className="min-w-0">{label}</span>
      <span
        className={`shrink-0 whitespace-nowrap text-right tabular-nums ${
          bold ? "font-semibold" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}

// ---------- User-created POs ----------

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function fromSubmitted(p: SubmittedPo): PoData {
  const at = new Date(p.submittedAt);
  const ts = `${at.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} • ${at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  const [y, m, d] = p.orderDate.split("-");
  return {
    poNumber: p.poNumber,
    submitted: `Submitted on ${fmtDate(at)}`,
    ref: p.poNumber,
    orderDate: y && m && d ? `${d}-${m}-${y}` : p.orderDate,
    status: "awaiting",
    supplierName: p.supplierName,
    tenor: `${p.tenorDays} Days`,
    paymentMode: p.paymentMode,
    items: p.items,
    totals: p.totals,
    timeline: [
      { label: "Purchase Order Created", ts, status: "done" },
      { label: "Supplier Approval Pending", ts, status: "active" },
      { label: "Authorization Pending", ts: "Pending", status: "pending" },
      ...(p.paymentMode === "Pay After Delivery"
        ? [{ label: "Confirm Delivery", ts: "Pending", status: "pending" as const }]
        : [{ label: "Upload Invoice", ts: "Pending", status: "pending" as const }]),
      { label: "Order Fulfilled", ts: "Pending", status: "pending" },
    ],
  };
}

// ---------- Page ----------

function POPage() {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [decision, setDecision] = useState<RevisionDecision | undefined>();
  useEffect(() => setDecision(readRevisionDecisions()[id]), [id]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [userPo, setUserPo] = useState<SubmittedPo | undefined>();
  useEffect(() => setUserPo(findSubmittedPo(id)), [id]);
  const sourceData = userPo ? fromSubmitted(userPo) : (PO_DATA[id] ?? PO_DATA["001"]);
  const data = decision ? { ...sourceData, ...decision, timeline: [
    ...sourceData.timeline.filter((t) => t.status === "done"),
    { label: decision.status === "cancelled" ? "Cancelled by buyer · before supplier approval" : decision.status === "rejected" ? "Purchase Order Rejected" : decision.status === "awaiting" ? "New Quote Requested" : decision.items === sourceData.items ? "Supplier Approved" : "Revision Accepted", ts: decision.cancelledAt ?? "Recorded", status: "done" as const },
    ...(decision.status === "authorize-payment" || decision.status === "confirm-delivery" ? [
      { label: decision.status === "authorize-payment" ? "Authorize Payment" : "Confirm Delivery", ts: "In progress", status: "active" as const },
      { label: "Order Fulfilled", ts: "Pending", status: "pending" as const },
    ] : decision.status === "awaiting" ? [{ label: "Awaiting Supplier", ts: "In progress", status: "active" as const }] : []),
  ] } : sourceData;
  const {
    poNumber,
    submitted,
    ref,
    orderDate,
    status,
    supplierName,
    tenor,
    paymentMode,
    items,
    totals,
    timeline,
  } = data;
  const isAM = (INITIATORS[id] ?? "Self") === "Account Manager";
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [authorizeOpen, setAuthorizeOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [notice, setNotice] = useState<"cancelled" | "conflict" | null>(null);
  const canCancel = !isAM && canBuyerCancel(status);
  const handleCancel = (outcome: "cancelled" | "conflict") => {
    setCancelOpen(false);
    const next: RevisionDecision = outcome === "cancelled"
      ? { status: "cancelled", items, totals, paymentMode, cancelledAt: new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).replace(/, (\d+:)/, " • $1"), cancellationStage: "pre_supplier_approval" }
      : { status: nextRevisionStatus(paymentMode), items, totals, paymentMode };
    saveRevisionDecision(id, next);
    setDecision(next);
    setNotice(outcome);
  };
  const steps = isAM ? amTimeline(status, timeline) : timeline;
  const disbStep = steps.find((t) => t.label === "Supplier Disbursement");
  const disbursedSoFar =
    disbStep?.status === "done"
      ? totals.disbursement
      : disbStep?.status === "active"
        ? Math.round(totals.disbursement * 0.6 * 100) / 100
        : 0;


  // Contextual action: shown in the title block on desktop, pinned to the
  // bottom of the screen on mobile.
  const cta =
    !isAM && status === "upload-invoice"
      ? { label: "Upload Invoice", Icon: Upload, variant: "secondary" as const }
      : !isAM && status === "authorize-payment"
        ? {
            label: "Authorize Payment",
            Icon: ShieldCheck,
            variant: "primary" as const,
          }
        : !isAM && status === "review-revision"
          ? {
              label: "Review Revision",
              Icon: GitPullRequestArrow,
              variant: "primary" as const,
            }
          : !isAM && status === "confirm-delivery"
            ? {
                label: "Confirm Delivery",
                Icon: PackageCheck,
                variant: "primary" as const,
              }
            : null;

  return (
    <div className="flex h-screen overflow-hidden bg-[image:var(--shell-gradient)] font-sans text-foreground">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <MobileChrome
        actionBar={
          canCancel ? (
            <FinaButton variant="secondary" size="lg" fullWidth onClick={() => setCancelOpen(true)}>
              <XCircle className="h-5 w-5" /> Cancel order
            </FinaButton>
          ) : cta ? (
            <FinaButton
              variant={cta.variant}
              size="lg"
              fullWidth
              onClick={
                status === "confirm-delivery"
                  ? () => setConfirmOpen(true)
                  : status === "authorize-payment"
                    ? () => setAuthorizeOpen(true)
                    : status === "review-revision" ? () => setReviewOpen(true) : undefined
              }
            >
              <cta.Icon className="h-5 w-5" /> {cta.label}
            </FinaButton>
          ) : undefined
        }
      />
      <main
        className={`h-screen flex-1 overflow-y-auto px-4 py-4 pt-[72px] ${
          cta || canCancel ? "pb-[128px]" : "pb-24"
        } md:pt-4 md:pb-4`}
      >
        <div className="mb-4 hidden flex-wrap items-center justify-between gap-3 pb-4 md:flex md:border-b md:border-border">
          <h1 className="text-2xl font-bold">Purchase Order</h1>
          <div className="flex items-center gap-3">
            <CreatePoButton />
            <FinaButton variant="tertiary" size="md" className="hidden md:inline-flex">
              <Globe className="h-4 w-4" /> عربي
            </FinaButton>
          </div>
        </div>

        {/* Breadcrumb */}
        <div className="mb-3 flex items-center gap-2 text-[13px]">
          {isAM ? (
            <Link
              to="/purchase-orders"
              search={{ initiator: "am" }}
              className="text-muted-foreground hover:text-foreground"
            >
              All Account Manager Orders
            </Link>
          ) : (
            <Link
              to="/purchase-orders"
              search={{ initiator: "self" }}
              className="text-muted-foreground hover:text-foreground"
            >
              All Self Initiated Orders
            </Link>
          )}
          <ChevronRight className="h-4 w-4 text-muted-foreground/70" />
          <span className="font-medium text-brand underline underline-offset-2">
            #{poNumber}
          </span>
        </div>

        {/* Title Block */}
        <div className="mb-4 flex items-start justify-between">
          <div className="space-y-2">
            <h2 className="text-xl font-bold">#{poNumber}</h2>
            <div className="text-[13px] text-muted-foreground">{submitted}</div>
            <div className="text-[13px] text-muted-foreground">
              Ref:{" "}
              <span className="text-brand underline underline-offset-2">{ref}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {isAM ? (
                <AmStatusPill label={amStatusLabel(steps, status)} />
              ) : (
                <StatusPill status={status} />
              )}
              <InitiatorChip initiator={INITIATORS[id] ?? "Self"} />
            </div>
          </div>
          {canCancel && (
            <FinaButton variant="secondary" size="md" className="hidden md:inline-flex" onClick={() => setCancelOpen(true)}>
              <XCircle className="h-4 w-4" /> Cancel order
            </FinaButton>
          )}
          {cta && (
            <FinaButton
              variant={cta.variant}
              size="md"
              className="hidden md:inline-flex"
              onClick={
                status === "confirm-delivery"
                  ? () => setConfirmOpen(true)
                  : status === "authorize-payment"
                    ? () => setAuthorizeOpen(true)
                    : status === "review-revision" ? () => setReviewOpen(true) : undefined
              }
            >
              <cta.Icon className="h-4 w-4" /> {cta.label}
            </FinaButton>
          )}
        </div>

        {isAM && (
          <div className="mb-4 flex items-start gap-3 rounded-lg border border-input bg-muted p-4">
            <Info className="mt-0.5 h-5 w-5 flex-none text-muted-foreground" />
            <div className="text-[13px] text-foreground/80">
              This is for view-only, no action needed.
            </div>
          </div>
        )}

        {notice === "cancelled" && status === "cancelled" && (
          <div role="status" className="mb-4 flex items-start gap-3 rounded-lg border border-border bg-secondary p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-success" />
            <div className="text-[13px] text-foreground">
              <p className="font-semibold">Order cancelled</p>
              <p className="mt-1 text-muted-foreground">{money(totals.subtotal)} credit hold released and {supplierName} has been notified.</p>
            </div>
          </div>
        )}
        {notice === "conflict" && (
          <div role="alert" className="mb-4 flex items-start gap-3 rounded-lg border border-border bg-badge-alert p-4 text-badge-alert-fg">
            <AlertTriangle className="mt-0.5 h-5 w-5 flex-none" />
            <div className="text-[13px]">
              <p className="font-semibold">This order can no longer be cancelled</p>
              <p className="mt-1">The supplier approved it just now. We've refreshed the order — continue with {status === "authorize-payment" ? "Authorize Payment" : "Confirm Delivery"}.</p>
            </div>
          </div>
        )}
        {!isAM && status === "review-revision" && (
          <div className="mb-4 flex items-start gap-3 rounded-lg border border-border bg-secondary p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 flex-none text-brand" />
            <div className="text-[13px] text-foreground">
              This purchase order has been updated by the supplier. Please review the changes before proceeding.
            </div>
          </div>
        )}

        {/* Parties */}
        <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <PartyCard
            title="Bill To"
            name="SILQ"
            contact="+996 5654871212"
            orderDate={orderDate}
            address="Al Ma'azar North District, Prince Sultan bin Abdulaziz Road, Riyadh 12312-6769, Saudi Arabia."
            email="fina@finance.in"
            simple={isAM}
          />
          <PartyCard
            title="Deliver To (Customer)"
            name="Ahmed's Electronics Store"
            contact="+996 5654871212"
            orderDate={orderDate}
            address="Ahmed's Electronics Store, 675 King Jamil Road, 213 Alamal District, Riyadh 23142 – 4536, Saudi Arabia."
            email="ahmed@ahmendelectronic.sa"
            simple={isAM}
          />
          <Card title="Supplier Details">
            <div className="mb-3 text-[15px] font-semibold text-foreground">
              {supplierName}
            </div>
            {!isAM && (
              <>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  <Field label="Contact:" value="+966 50 123 4567" />
                  <Field label="PO Number:" value={poNumber} />
                  <Field label="VAT Number:" value="00123456789" />
                  <Field label="Bank Account:" value="****5678" />
                </div>
                <div className="mt-3">
                  <Field
                    label="Address:"
                    value="Tech Solutions LLC, 675 King Jamil Road, 213 Alamal District, Riyadh 23142 – 4536, Saudi Arabia."
                  />
                </div>
              </>
            )}
            <div className="mt-3">
              <Field label="Email:" value="tech@techsolutionsllc.in" />
            </div>
          </Card>
        </div>

        {isAM && (
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="glass-card flex items-center justify-between rounded-xl border p-4">
              <span className="text-[14px] text-muted-foreground">Account Manager</span>
              <span className="text-[14px] font-semibold">{data.accountManager}</span>
            </div>
            <div className="glass-card flex items-center justify-between rounded-xl border p-4">
              <span className="text-[14px] text-muted-foreground">Repayment Tenor</span>
              <span className="text-[14px] font-semibold">{tenor}</span>
            </div>
          </div>
        )}

        {isAM && <DocumentsSection />}

        {/* Repayment / Payment */}
        {!isAM && (
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="glass-card flex items-center justify-between rounded-xl border p-4">
              <span className="text-[14px] text-muted-foreground">Repayment Tenor</span>
              <span className="text-[14px] font-semibold">{tenor}</span>
            </div>
            <div className="glass-card flex items-center justify-between rounded-xl border p-4">
              <span className="text-[14px] text-muted-foreground">Payment Mode</span>
              <span className="text-[14px] font-semibold">{paymentMode}</span>
            </div>
          </div>
        )}


        {/* Order Items — hidden for AM-initiated POs */}
        {!isAM && (
          <div className="mb-4">
            <div className="mb-3 text-[15px] font-semibold">Order Items</div>

            {/* Phones: one card per item instead of a six-column table */}
            <div className="space-y-3 md:hidden">
              {items.map((it) => (
                <div key={it.sku} className="glass-card rounded-xl border p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-semibold text-foreground">
                        {it.product}
                      </div>
                      <div className="mt-0.5 text-[12px] text-muted-foreground">
                        {it.sku}
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-[14px] font-bold text-foreground">
                      {money(it.unit * it.qty)}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[13px] text-muted-foreground">
                    <span>
                      Qty {it.qty} × {it.uom}
                    </span>
                    <span>{money(it.unit)} each</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Tablet and desktop: keep the table */}
            <div className="hidden overflow-hidden md:block">
              <div className="grid grid-cols-[1fr_2fr_1fr_0.6fr_0.8fr_1fr] items-center bg-muted px-4 py-3 text-sm font-semibold text-foreground/80">
                <span>SKU</span>
                <span>Product</span>
                <span>Unit Price</span>
                <span>Qty</span>
                <span>UOM</span>
                <span>Line Total</span>
              </div>
              {items.map((it) => (
                <div
                  key={it.sku}
                  className="grid grid-cols-[1fr_2fr_1fr_0.6fr_0.8fr_1fr] items-center border-b border-border px-4 py-4 text-sm"
                >
                  <span>{it.sku}</span>
                  <span>{it.product}</span>
                  <span>{Math.round(it.unit * 100) / 100}</span>
                  <span>{it.qty}</span>
                  <span>{it.uom}</span>
                  <span className="font-semibold">{money(it.unit * it.qty)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tenure Summary */}
        <div className="glass-card mb-4 rounded-xl border p-4">
          <div className="mb-3 text-[15px] font-semibold">Tenure Summary</div>
          <div className="space-y-2 text-[14px]">
            <SummaryRow label="Order Amount" value={money(totals.orderAmount)} />
            <SummaryRow label="VAT (15%)" value={money(totals.vat)} />
            <SummaryRow label="Subtotal" value={money(totals.subtotal)} bold />
            <SummaryRow label="Extended Credit Cost" value={money(totals.credit)} />
            <SummaryRow
              label="Disbursement to Supplier"
              value={money(totals.disbursement)}
            />
            <div className="mt-2 flex items-center justify-between gap-4 border-t border-border pt-3 text-[15px] font-bold">
              <span className="min-w-0">Net Payable by Buyer ({tenor})</span>
              <span className="shrink-0 whitespace-nowrap text-right tabular-nums">
                {money(totals.netPayable)}
              </span>
            </div>
          </div>
        </div>

        {/* Activity Timeline */}
        <div className="glass-card mb-6 rounded-xl border p-4">
          <div className="mb-4 text-[15px] font-semibold">Activity Timeline</div>
          <ol className="relative ml-3">
            {steps.map((t, i) => {
              const isLast = i === steps.length - 1;
              return (
                <li key={t.label} className="relative flex gap-3 pb-5">
                  {!isLast && (
                    <span
                      className={`absolute left-[9px] top-5 bottom-0 w-px ${
                        t.status === "done" ? "bg-[#127a4a]" : "bg-[#E7EAE2]"
                      }`}
                    />
                  )}
                  <span
                    className={`relative z-10 mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full ${
                      t.status === "done"
                        ? "bg-[#e6f7ee] text-[#127a4a]"
                        : t.status === "active"
                          ? "bg-[#fff4d6] text-[#8a5a00]"
                          : "bg-muted text-muted-foreground/70"
                    }`}
                  >
                    {t.status === "done" ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                  </span>
                  <div>
                    <div
                      className={`text-[13px] ${
                        t.status === "pending"
                          ? "text-muted-foreground"
                          : "font-semibold text-foreground"
                      }`}
                    >
                      {t.label}
                    </div>
                    <div className="mt-0.5 text-[12px] text-muted-foreground">
                      {isAM && t.label === "Supplier Disbursement"
                        ? `${money(disbursedSoFar)} disbursed of ${money(totals.disbursement)}`
                        : t.ts}
                    </div>
                    {isAM && t.label === "Supplier Disbursement" && (
                      <div className="mt-2 h-1.5 w-[260px] max-w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-[#e0a013]"
                          style={{
                            width: `${Math.min(100, Math.round((disbursedSoFar / (totals.disbursement || 1)) * 100))}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </main>
      <ReviewRevisionFlow
        key={id}
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        items={items}
        supplierName={supplierName}
        paymentMode={paymentMode}
        tenor={tenor.startsWith("90") ? 90 : tenor.startsWith("60") ? 60 : 30}
        onDecision={(next) => {
          saveRevisionDecision(id, next);
          setDecision(next);
          if (next.status === "authorize-payment") setAuthorizeOpen(true);
          else if (next.status === "confirm-delivery") setConfirmOpen(true);
          else toast.success(next.status === "rejected" ? "Purchase order closed." : "New quote requested from the supplier.", { duration: 2500 });
        }}
        onRecreate={() => {
          saveRevisionDecision(id, { status: "rejected", items, totals, paymentMode });
          window.sessionStorage.setItem("fina.recreatePo", JSON.stringify({ items, tenor, paymentMode, orderDate }));
          setReviewOpen(false);
          navigate({ to: "/create-po", search: { entry: "manual" } });
        }}
      />
      <CancelOrderFlow
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        poNumber={poNumber}
        supplierName={supplierName}
        principal={totals.subtotal}
        onConfirm={handleCancel}
      />
      <ConfirmDeliveryFlow
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        poNumber={poNumber}
        supplierName={supplierName}
        totals={{ ...totals, orderAmount: totals.subtotal }}
      />
      <AuthorizePaymentFlow
        open={authorizeOpen}
        onOpenChange={setAuthorizeOpen}
        supplierName={supplierName}
        totals={{ ...totals, orderAmount: totals.subtotal }}
        tenor={tenor}
      />
    </div>
  );
}
