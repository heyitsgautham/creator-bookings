/** Whole rupees. Prices and refunds never carry paise. */
export type Rupees = number & { readonly __brand: "Rupees" };

export function toRupees(amount: number): Rupees {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError(`Rupees must be a whole, non-negative amount, got ${amount}`);
  }
  return amount as Rupees;
}

const rupeeFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** "₹1,500", with Indian digit grouping ("₹1,00,000"). */
export function formatRupees(amount: Rupees): string {
  return rupeeFormat.format(amount);
}
