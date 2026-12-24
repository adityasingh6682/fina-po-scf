import { describe, expect, test } from "bun:test";
import { FINA_BILLING_TEXT, billingMessage, billingShareLinks } from "./fina-billing";

describe("FINA billing details", () => {
  test("copies the entity, VAT number and address on separate lines", () => {
    expect(FINA_BILLING_TEXT).toBe(
      "Entity: Silq Solutions Company\nVAT Number: 300000000000003\nBilling Address: 1010, Main St, Central, Dammam, 32414, Saudi Arabia",
    );
  });

  test("the shared message names the order and carries the details", () => {
    expect(billingMessage(" PO-7 ")).toContain("purchase order PO-7 to FINA");
    expect(billingMessage("")).toContain("this purchase order to FINA");
    expect(billingMessage("PO-7")).toEndWith(FINA_BILLING_TEXT);
  });

  test("share links go to the supplier's number with the message encoded", () => {
    const links = billingShareLinks("a & b\nc", "+966 55 111 0002");
    expect(links.whatsapp).toBe("https://wa.me/966551110002?text=a%20%26%20b%0Ac");
    expect(links.sms).toBe("sms:+966551110002?&body=a%20%26%20b%0Ac");
  });

  test("share links still open without a number", () => {
    const links = billingShareLinks("hi");
    expect(links.whatsapp).toBe("https://wa.me/?text=hi");
    expect(links.sms).toBe("sms:?&body=hi");
  });
});
