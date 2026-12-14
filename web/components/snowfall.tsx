export function Snowfall() {
  return (
    <div className="snowfall" aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${2 + (i * 37) % 96}%`,
            fontSize: 10 + (i * 5) % 9,
            animationDuration: `${12 + i % 7}s`,
            animationDelay: `-${(i * 7.3) % 17}s`,
          }}
        >
          ❄︎
        </span>
      ))}
    </div>
  );
}
