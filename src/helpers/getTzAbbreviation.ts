function getTzAbbreviation(timezone: string, date: Date = new Date()): string {
  const options: Intl.DateTimeFormatOptions = {
    timeZone: timezone,
    timeZoneName: "short",
  };
  const formatter = new Intl.DateTimeFormat("en-AU", options);
  const parts = formatter.formatToParts(date);
  const tzPart = parts.find((part) => part.type === "timeZoneName");
  return tzPart ? tzPart.value : "";
}

export { getTzAbbreviation };
