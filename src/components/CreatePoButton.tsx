import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Plus, Upload, FileText } from "lucide-react";
import { FinaButton } from "@/components/FinaButton";
import { MethodPickerDialog, type MethodOption } from "@/components/MethodPickerDialog";

const OPTIONS: MethodOption[] = [
  {
    icon: Upload,
    title: "Via Purchase Order",
    desc: "Upload your purchase order and let AI extract SKU details automatically.",
    points: ["10x faster than manual entry", "Reduces data entry errors", "Supports PDF"],
    cta: "Upload Purchase Order",
    recommended: true,
  },
  {
    icon: FileText,
    title: "Manual Entry",
    desc: "Enter order details manually using a form.",
    points: ["Full control over data entry", "Good for small orders", "No purchase order required"],
    cta: "Manual Entry",
  },
];

export function CreatePoDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate();
  return (
    <MethodPickerDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Create New Purchase Order"
      description="Choose how you'd like to create your order"
      options={OPTIONS}
      note="Purchase order upload is recommended for faster order creation. You can always review and modify the extracted data before confirming."
      onPick={(o) => navigate({ to: "/create-po", search: o.recommended ? {} : { entry: "manual" } })}
    />
  );
}

export function CreatePoButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <FinaButton
        variant="primary"
        size="md"
        className={`hidden md:inline-flex ${className ?? ""}`}
        onClick={() => setOpen(true)}
      >
        <Plus className="h-4 w-4" /> Create PO
      </FinaButton>
      <CreatePoDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
