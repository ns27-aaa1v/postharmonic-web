/** The postharmonic mark: one string at its first three harmonics. */
const wave = (n: number, amp: number) => {
  const pts: string[] = [];
  for (let i = 0; i <= 48; i++) pts.push(`${(3 + (26 * i) / 48).toFixed(2)},${(16 - amp * Math.sin((n * Math.PI * i) / 48)).toFixed(2)}`);
  return `M${pts.join(" L")}`;
};

export function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" fill="none" strokeLinecap="round" strokeWidth="2.2">
      <path d={wave(1, 11)} stroke="#ff7a3c" />
      <path d={wave(2, 7)} stroke="currentColor" />
      <path d={wave(3, 4.5)} stroke="currentColor" opacity="0.45" />
      <circle cx="3" cy="16" r="2.2" fill="#ee2b47" />
      <circle cx="29" cy="16" r="2.2" fill="#ee2b47" />
    </svg>
  );
}
