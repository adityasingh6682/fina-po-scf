import { useState } from "react";
import { Check, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { FinaButton } from "@/components/FinaButton";
import { Field } from "@/components/FormField";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  findAddress,
  lastUsedAddress,
  removeAddress,
  upsertAddress,
  type SavedAddress,
} from "@/lib/saved-addresses";

type Form = { id: string | null; label: string; street: string; city: string };
const EMPTY_FORM: Form = { id: null, label: "", street: "", city: "" };

/**
 * Delivery location for a requirement: shows the chosen saved address and
 * opens the saved list (popup on desktop, drawer on phones) to pick, add,
 * edit or delete one.
 */
export function SavedAddressPicker({
  addresses,
  selectedId,
  onSelect,
  onAddressesChange,
}: {
  addresses: SavedAddress[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onAddressesChange: (list: SavedAddress[]) => void;
}) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [reveal, setReveal] = useState(false);
  const selected = findAddress(addresses, selectedId);

  const close = (o: boolean) => {
    setOpen(o);
    if (!o) {
      setForm(null);
      setReveal(false);
    }
  };

  const saveForm = () => {
    if (!form) return;
    if (!form.label.trim() || !form.street.trim() || !form.city.trim()) {
      setReveal(true);
      return;
    }
    const id = form.id ?? `addr_${crypto.randomUUID()}`;
    onAddressesChange(
      upsertAddress(addresses, { id, label: form.label.trim(), street: form.street.trim(), city: form.city.trim() }),
    );
    if (!form.id) onSelect(id);
    setForm(null);
    setReveal(false);
  };

  const deleteAddress = (id: string) => {
    const rest = removeAddress(addresses, id);
    onAddressesChange(rest);
    if (id === selectedId) onSelect(lastUsedAddress(rest)?.id ?? null);
  };

  const body = form ? (
    <div className="space-y-4">
      <Field
        label="Address name"
        placeholder="e.g. Main Warehouse"
        value={form.label}
        onChange={(label) => setForm({ ...form, label })}
        error={reveal && !form.label.trim() ? "Give this address a name." : undefined}
      />
      <Field
        label="Street and district"
        placeholder="e.g. King Fahad Road, Al Olaya"
        value={form.street}
        onChange={(street) => setForm({ ...form, street })}
        error={reveal && !form.street.trim() ? "Enter the street and district." : undefined}
      />
      <Field
        label="City"
        placeholder="e.g. Riyadh"
        value={form.city}
        onChange={(city) => setForm({ ...form, city })}
        error={reveal && !form.city.trim() ? "Enter the city." : undefined}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FinaButton
          variant="secondary"
          fullWidth
          onClick={() => {
            setForm(null);
            setReveal(false);
          }}
        >
          Cancel
        </FinaButton>
        <FinaButton fullWidth onClick={saveForm}>
          {form.id ? "Save address" : "Add address"}
        </FinaButton>
      </div>
    </div>
  ) : (
    <div className="space-y-2">
      {addresses.length === 0 && (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          No saved addresses yet.
        </p>
      )}
      <ul className="space-y-2" role="radiogroup" aria-label="Saved delivery addresses">
        {addresses.map((a) => {
          const isSelected = a.id === selectedId;
          return (
            <li
              key={a.id}
              className={`flex items-center gap-2 rounded-xl border p-3 ${
                isSelected ? "border-brand/50 bg-brand/10" : "border-border bg-card"
              }`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  onSelect(a.id);
                  close(false);
                }}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                    isSelected ? "border-brand bg-brand text-primary-foreground" : "border-border"
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-foreground">{a.label}</span>
                    {a.lastUsed && <LastUsedTag />}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted-foreground">
                    {a.street}, {a.city}
                  </span>
                </span>
              </button>
              <button
                type="button"
                aria-label={`Edit ${a.label}`}
                onClick={() => setForm({ id: a.id, label: a.label, street: a.street, city: a.city })}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={`Delete ${a.label}`}
                onClick={() => deleteAddress(a.id)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
      <FinaButton variant="secondary" fullWidth className="mt-2" onClick={() => setForm(EMPTY_FORM)}>
        <Plus className="h-4 w-4" /> Add new address
      </FinaButton>
    </div>
  );

  const title = form ? (form.id ? "Edit address" : "Add new address") : "Select Delivery Address";
  const description = form
    ? "Saved addresses can be reused on future requests."
    : "Choose from your saved addresses or add a new delivery location.";

  return (
    <div>
      <h3 className="text-[14px] font-semibold text-foreground">Delivery Location</h3>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-secondary/60 px-4 py-3">
        {selected ? (
          <div className="flex min-w-0 items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-semibold text-foreground">{selected.label}</span>
                {selected.lastUsed && <LastUsedTag />}
              </div>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {selected.street}, {selected.city}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No delivery address selected.</p>
        )}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="shrink-0 text-sm font-semibold text-brand hover:underline"
        >
          {selected ? "Change" : "Add address"}
        </button>
      </div>

      {isMobile ? (
        <Drawer open={open} onOpenChange={close}>
          <DrawerContent>
            <DrawerHeader className="text-left">
              <DrawerTitle>{title}</DrawerTitle>
              <DrawerDescription>{description}</DrawerDescription>
            </DrawerHeader>
            <div className="max-h-[70vh] overflow-y-auto px-4 pb-8">{body}</div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={open} onOpenChange={close}>
          <DialogContent className="max-h-[90vh] max-w-[520px] overflow-y-auto rounded-2xl border-border bg-card p-6">
            <DialogHeader className="text-left">
              <DialogTitle className="text-[18px] font-semibold">{title}</DialogTitle>
              <DialogDescription className="text-[14px] text-muted-foreground">{description}</DialogDescription>
            </DialogHeader>
            {body}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function LastUsedTag() {
  return (
    <span className="shrink-0 rounded-full bg-foreground/10 px-2 py-0.5 text-[11px] font-medium text-foreground/70">
      Last used
    </span>
  );
}
