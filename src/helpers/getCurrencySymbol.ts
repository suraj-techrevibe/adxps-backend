function getCurrencySymbol(
  currencyCode: string,
  locale: string = "en"
): string {
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  return formatter.format(0).replace(/\d/g, "").trim();
}

export { getCurrencySymbol };
