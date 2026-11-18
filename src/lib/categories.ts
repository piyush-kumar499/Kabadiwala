export const CATEGORIES = [
  { value: "paper", label: "Paper & Cardboard", emoji: "📦", hint: "Newspaper, books, cartons" },
  { value: "plastic", label: "Plastic", emoji: "🧴", hint: "Bottles, cans, hard plastic" },
  { value: "metal", label: "Iron & Metal", emoji: "🔩", hint: "Iron, aluminium, brass, copper" },
  { value: "ewaste", label: "E-Waste", emoji: "🔌", hint: "Wires, boards, chargers" },
  { value: "glass", label: "Glass", emoji: "🍾", hint: "Bottles, jars, broken glass" },
  { value: "textile", label: "Clothes & Textile", emoji: "👕", hint: "Old clothes, bedsheets" },
  { value: "appliance", label: "Appliances", emoji: "📺", hint: "Fridge, TV, washing machine" },
  { value: "battery", label: "Batteries", emoji: "🔋", hint: "Inverter, car, laptop cells" },
  { value: "other", label: "Other Scrap", emoji: "♻️", hint: "Anything else of value" },
] as const;

export type CategoryValue = (typeof CATEGORIES)[number]["value"];

export function categoryMeta(value: string) {
  return CATEGORIES.find((c) => c.value === value) ?? CATEGORIES[CATEGORIES.length - 1];
}

export const LISTING_STATUS_LABEL: Record<string, string> = {
  open: "Accepting bids",
  assigned: "Pickup scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const BID_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Not selected",
  withdrawn: "Withdrawn",
};
