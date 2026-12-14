import "./hero-tools.css";

// Silhouettes in the original photograph's 900 × 300 coordinate system.
const tools = {
  drill: `M0 83L60 61Q95 43 125 39L148 30L157 32Q184 14 210 28L215 34
    L299 1L307 7L304 19L222 49Q224 64 207 78L170 95L166 100L169 129
    Q207 139 172 155L201 267Q200 280 147 283L128 164Q110 163 109 151
    L89 178L82 181L75 222L69 224L67 231L59 237L44 295L49 300H0Z`,
  grinder: `M862 0H900V64L829 100L828 109L873 135
    C900 150 875 194 848 176L809 151Q811 189 756 200L755 191
    Q653 211 663 160Q660 136 701 117L700 108L737 76L745 50
    L779 32L797 32Z`,
  cordless: `M692 233Q698 215 749 211Q784 199 831 204
    Q897 205 887 253L880 265L849 265L844 300H773L770 276
    Q699 275 692 254Q678 250 685 235Z`,
};

export function HeroTools() {
  return (
    <div className="hero-tools" aria-hidden="true">
      <svg viewBox="0 0 900 300" preserveAspectRatio="none">
        <defs>
          <pattern id="tool-photo" width="900" height="300" patternUnits="userSpaceOnUse">
            <image href="/tools.webp" width="900" height="300" />
          </pattern>
          <linearGradient id="tool-backdrop">
            <stop stopColor="#392712" />
            <stop offset=".5" stopColor="#ffba00" />
            <stop offset="1" stopColor="#ffce00" />
          </linearGradient>
        </defs>
        {Object.entries(tools).map(([name, outline]) => (
          <g key={name}>
            <path d={outline} fill="url(#tool-backdrop)" stroke="url(#tool-photo)" strokeWidth="2" />
            <path d={outline} fill="url(#tool-photo)" />
          </g>
        ))}
      </svg>
    </div>
  );
}
