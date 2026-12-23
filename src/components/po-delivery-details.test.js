import { expect, test } from "bun:test";
import {
  applyPickedLocation,
  isDeliveryDetailsValid,
  sampleFetchedDeliveryDetails,
  validateDeliveryDetails,
} from "./po-delivery-details";

test("sample delivery address is an independent editable draft", () => {
  const first = sampleFetchedDeliveryDetails();
  first.address = "Updated delivery entrance";
  const second = sampleFetchedDeliveryDetails();
  expect(second.address).toBe("King Fahd Road, Al Olaya, Riyadh, Saudi Arabia");
  expect(second.city).toBe("Riyadh");
  expect(second.date).toBe("");
  expect(second.lat).toBeUndefined();
  expect(second.lng).toBeUndefined();
});

test("a pin with a resolved place fills an empty delivery address", () => {
  const draft = { address: "", city: "", date: "" };
  const pinned = applyPickedLocation(draft, {
    lat: 24.7136,
    lng: 46.6753,
    address: "King Fahd Road, Al Olaya, Riyadh",
    city: "Riyadh",
  });
  expect(pinned.address).toBe("King Fahd Road, Al Olaya, Riyadh");
  expect(pinned.city).toBe("Riyadh");
  expect(pinned.lat).toBe(24.7136);
  expect(pinned.lng).toBe(46.6753);
});

test("a pin without a resolved place keeps the address empty but records the spot", () => {
  const draft = { address: "", city: "", date: "" };
  const pinned = applyPickedLocation(draft, { lat: 24.7136, lng: 46.6753 });
  expect(pinned.address).toBe("");
  expect(pinned.city).toBe("");
  expect(pinned.lat).toBe(24.7136);
  expect(pinned.lng).toBe(46.6753);
});

test("an empty delivery draft reports every required field", () => {
  const errors = validateDeliveryDetails({ address: "", city: "", date: "" });
  expect(errors.address).toBe("Enter the delivery address");
  expect(errors.city).toBe("Enter the city");
  expect(errors.date).toBe("Select the expected delivery date");
  expect(isDeliveryDetailsValid({ address: "", city: "", date: "" })).toBe(false);
});

test("delivery is complete once address, city and date are filled", () => {
  const draft = { address: "King Fahd Road", city: "Riyadh", date: "2026-10-22" };
  expect(validateDeliveryDetails(draft)).toEqual({});
  expect(isDeliveryDetailsValid(draft)).toBe(true);
});

test("a blank delivery address still counts as missing", () => {
  const errors = validateDeliveryDetails({ address: "   ", city: "Riyadh", date: "2026-10-22" });
  expect(errors.address).toBe("Enter the delivery address");
  expect(errors.city).toBeUndefined();
  expect(errors.date).toBeUndefined();
});
