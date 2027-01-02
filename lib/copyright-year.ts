const yearFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Puerto_Rico",
  year: "numeric",
});

export function copyrightYear(now = new Date()) {
  return Number(yearFormat.format(now));
}
