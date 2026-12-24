import { isSaudiMobile, normalizeMobile } from "@/lib/po-supplier";

/** Who the supplier's tax invoice has to be made out to. */
export const FINA_BILLING = {
  entity: "Silq Solutions Company",
  vatNumber: "300000000000003",
  address: "1010, Main St, Central, Dammam, 32414, Saudi Arabia",
};

/** The billing details as plain text, exactly as they are copied. */
export const FINA_BILLING_TEXT = [
  `Entity: ${FINA_BILLING.entity}`,
  `VAT Number: ${FINA_BILLING.vatNumber}`,
  `Billing Address: ${FINA_BILLING.address}`,
].join("\n");

/** What the supplier receives: the instruction first, then the details. */
export function billingMessage(poReference?: string): string {
  const ref = poReference?.trim();
  const order = ref ? `purchase order ${ref}` : "this purchase order";
  return `Please bill the tax invoice for ${order} to FINA, not to our company.\n\n${FINA_BILLING_TEXT}`;
}

/** Links that open WhatsApp or SMS with the message ready, addressed to the supplier when the number is known. */
export function billingShareLinks(message: string, phone?: string) {
  const digits = phone && isSaudiMobile(phone) ? `966${normalizeMobile(phone)}` : "";
  const text = encodeURIComponent(message);
  return {
    whatsapp: `https://wa.me/${digits}?text=${text}`,
    // "?&body=" is the one form both iOS and Android read.
    sms: `sms:${digits ? `+${digits}` : ""}?&body=${text}`,
  };
}
