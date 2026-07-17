export function MarqueeStrip() {
  const items = [
    'CONSULTA-CONTEXTO',
    'METRICOOL-BROWSER-OPERATOR',
    'INTERFACE-DESIGNING',
    'SYSTEMATIC-DEBUGGING',
    'BRAINSTORMING',
    'WRITING-PLANS',
    'VERIFICATION-BEFORE-COMPLETION',
  ];

  const allItems = [...items, ...items];

  return (
    <div className="w-full overflow-hidden border-y border-[var(--divider)] py-3 bg-[var(--bg-primary)] transition-colors duration-500">
      <div className="flex animate-marquee whitespace-nowrap">
        {allItems.map((item, i) => (
          <span
            key={i}
            className="font-display text-[clamp(1.5rem,4vw,3rem)] uppercase tracking-wide mx-6 select-none"
            style={{
              color: 'transparent',
              WebkitTextStroke: i % 7 === 0 || i % 7 === 4
                ? '1.5px #FF4444'
                : '1px var(--border-hover)',
            }}
          >
            {item}
            <span className="inline-block w-2 h-2 rounded-full bg-[#FF4444] mx-6 align-middle opacity-60" />
          </span>
        ))}
      </div>
    </div>
  );
}
