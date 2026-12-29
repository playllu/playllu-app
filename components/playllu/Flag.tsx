/** A country's whole flag, where the design shows one bigger than the app's small circles. */
export function Flag({ code, className }: { code: string; className: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a 1 KB SVG the optimizer would only pass through.
    <img src={`/flags/3x2/${code.toUpperCase()}.svg`} alt="" className={`rounded-[5px] object-cover ring-1 ring-ground/40 ${className}`} />
  );
}
