export function computeDocumentTotals(items = [], discount = 0) {
  let subtotal = 0;
  let taxTotal = 0;
  const lines = items.map((item) => {
    const qty = Number(item.quantity || 0);
    const rate = Number(item.rate || 0);
    const gross = Math.round(qty * rate * 100) / 100;
    const tax = Math.round(gross * (Number(item.taxRate || 0) / 100) * 100) / 100;
    subtotal += gross;
    taxTotal += tax;
    return { ...item, quantity: qty, rate, taxRate: Number(item.taxRate || 0), amount: gross + tax };
  });
  const disc = Number(discount || 0);
  return {
    lines,
    subtotal: Math.round(subtotal * 100) / 100,
    taxTotal: Math.round(taxTotal * 100) / 100,
    discount: Math.round(disc * 100) / 100,
    total: Math.round((subtotal + taxTotal - disc) * 100) / 100,
  };
}
