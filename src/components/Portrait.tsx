// Original character portraits, drawn in code. Each suspect is assembled from
// a small kit of parts (hair, hat, outfit, props) so the cast shares one style.
// Only public information lives here: a face, never a secret.

type Hair = "sidepart" | "tousled" | "bun" | "bob" | "long" | "curly" | "bald" | "slick" | "sweep" | "short";
type Hat = "toque" | "captain" | "flatcap" | "bellhop" | "visor";
type Outfit = "suit" | "chef" | "peacoat" | "turtleneck" | "tux" | "overalls" | "uniform" | "shawl" | "vest" | "denim" | "coat";
type Prop = "glasses" | "halfmoon" | "shades" | "beard" | "pipe" | "stethoscope" | "pencil" | "flower" | "hairflower" | "camera" | "key" | "square" | "tie" | "bowtie" | "loosebow" | "moustache";

interface Look {
  bg: [string, string];
  skin: string;
  hair: Hair;
  hairColor: string;
  hat?: Hat;
  hatColor?: string;
  outfit: Outfit;
  cloth: string;
  accent: string;
  props: Prop[];
}

const LOOKS: Record<string, Look> = {
  marlowe: { bg: ["#4a3a1c", "#1b1711"], skin: "#d9a57c", hair: "sidepart", hairColor: "#2b211a", outfit: "vest", cloth: "#2f3640", accent: "#eba63f", props: ["tie", "key"] },
  remy: { bg: ["#5a2230", "#1d1216"], skin: "#f0c8a4", hair: "tousled", hairColor: "#9a4a22", outfit: "tux", cloth: "#6d1f2f", accent: "#f3e6cf", props: ["loosebow"] },
  crane: { bg: ["#1f4a4c", "#101c1d"], skin: "#c98f68", hair: "bun", hairColor: "#c9c9c9", outfit: "coat", cloth: "#e9e4d8", accent: "#2d7f82", props: ["glasses", "stethoscope"] },
  sasha: { bg: ["#57351a", "#1d150e"], skin: "#e6b58c", hair: "short", hairColor: "#3b2a1e", hat: "toque", hatColor: "#f4efe4", outfit: "chef", cloth: "#f4efe4", accent: "#b9741a", props: [] },
  pike: { bg: ["#1d3557", "#0f1622"], skin: "#d6a27d", hair: "short", hairColor: "#e8e8e8", hat: "captain", hatColor: "#16233b", outfit: "peacoat", cloth: "#1b2c4a", accent: "#e8c46a", props: ["beard", "pipe"] },
  wren: { bg: ["#5c4a12", "#1c180c"], skin: "#f1cfae", hair: "bob", hairColor: "#c2571f", outfit: "turtleneck", cloth: "#c9972b", accent: "#3a2a12", props: ["glasses", "pencil"] },
  jules: { bg: ["#3a2a52", "#15101d"], skin: "#a9714d", hair: "sweep", hairColor: "#d9d5e2", outfit: "tux", cloth: "#17151c", accent: "#f3e6cf", props: ["bowtie", "flower"] },
  kit: { bg: ["#2f4a2a", "#121b10"], skin: "#7a4a30", hair: "short", hairColor: "#1c1512", hat: "flatcap", hatColor: "#55683a", outfit: "overalls", cloth: "#3d5a80", accent: "#b5523a", props: ["key"] },
  marsh: { bg: ["#3d4046", "#15161a"], skin: "#e3b693", hair: "bald", hairColor: "#8d8d8d", outfit: "suit", cloth: "#4a4e57", accent: "#7a1f2b", props: ["halfmoon", "tie", "square"] },
  bellamy: { bg: ["#14504f", "#0c1b1b"], skin: "#f0c39a", hair: "slick", hairColor: "#e3c56d", outfit: "suit", cloth: "#1f8a86", accent: "#f2d16b", props: ["shades", "square"] },
  grey: { bg: ["#5c1f1f", "#1c0f0f"], skin: "#c08a63", hair: "short", hairColor: "#2a2220", hat: "bellhop", hatColor: "#a32828", outfit: "uniform", cloth: "#a32828", accent: "#e8c46a", props: [] },
  vale: { bg: ["#1f4d33", "#0e1a13"], skin: "#9c6a45", hair: "long", hairColor: "#1e1a18", outfit: "shawl", cloth: "#2f7d57", accent: "#e88fb0", props: ["hairflower"] },
  ferris: { bg: ["#3b3f52", "#14151c"], skin: "#f2d2b6", hair: "sidepart", hairColor: "#6b4a2e", outfit: "vest", cloth: "#7b6a45", accent: "#2b3a67", props: ["glasses", "bowtie"] },
  ashby: { bg: ["#24456b", "#0e1622"], skin: "#8a5a3c", hair: "curly", hairColor: "#231a15", outfit: "denim", cloth: "#4b6f9c", accent: "#eba63f", props: ["camera"] },
  // Curtain Down at the Orpheum
  hugo: { bg: ["#1f3d2a", "#0e1711"], skin: "#e8bf9a", hair: "sweep", hairColor: "#3a3a3f", outfit: "turtleneck", cloth: "#17151c", accent: "#2f9e5b", props: ["glasses", "pencil", "moustache"] },
  tabby: { bg: ["#5a2a4a", "#1b0f18"], skin: "#f3d3b8", hair: "bob", hairColor: "#1e1a18", outfit: "shawl", cloth: "#b0457e", accent: "#f2d16b", props: ["hairflower"] },
  dorian: { bg: ["#4a3a1c", "#19140c"], skin: "#d9a57c", hair: "slick", hairColor: "#17120f", outfit: "tux", cloth: "#f1ede2", accent: "#17151c", props: ["bowtie", "flower", "moustache"] },
  pearl: { bg: ["#44405a", "#15141d"], skin: "#b98360", hair: "bun", hairColor: "#8e8a92", outfit: "vest", cloth: "#5b4a7a", accent: "#e8c46a", props: ["halfmoon"] },
  felix: { bg: ["#23323f", "#0e1419"], skin: "#f0c8a4", hair: "short", hairColor: "#7a4a22", hat: "flatcap", hatColor: "#2b3440", outfit: "denim", cloth: "#2b3440", accent: "#eba63f", props: ["pencil", "key"] },
  gideon: { bg: ["#4d2020", "#180c0c"], skin: "#ecd0b6", hair: "bald", hairColor: "#b9b9b9", outfit: "suit", cloth: "#2a2a30", accent: "#a32828", props: ["glasses", "bowtie", "square"] },
  sol: { bg: ["#1f4d33", "#0e1a13"], skin: "#8a5a3c", hair: "curly", hairColor: "#cfcfcf", outfit: "overalls", cloth: "#6b6f52", accent: "#2f9e5b", props: ["beard"] },
  winnie: { bg: ["#5c1f3a", "#1a0c13"], skin: "#f2d2b6", hair: "curly", hairColor: "#c9a36b", outfit: "uniform", cloth: "#8c1d40", accent: "#e8c46a", props: ["glasses"] },
  tull: { bg: ["#3d4046", "#15161a"], skin: "#d6a27d", hair: "short", hairColor: "#dcdcdc", hat: "bellhop", hatColor: "#2b3a67", outfit: "uniform", cloth: "#2b3a67", accent: "#e8c46a", props: ["moustache"] },
  celeste: { bg: ["#5a4a12", "#1a160a"], skin: "#f4d6bf", hair: "long", hairColor: "#d9b24a", outfit: "shawl", cloth: "#c9972b", accent: "#d7263d", props: ["hairflower", "shades"] },
  pryce: { bg: ["#14504f", "#0c1b1b"], skin: "#f0b898", hair: "bald", hairColor: "#6b4a2e", outfit: "suit", cloth: "#7a5a2a", accent: "#d7263d", props: ["tie", "square", "pipe", "moustache"] },
  nell: { bg: ["#24456b", "#0e1622"], skin: "#c98f68", hair: "tousled", hairColor: "#2b1c14", outfit: "denim", cloth: "#3d5a80", accent: "#eba63f", props: ["pencil"] },
  pym: { bg: ["#3a2a52", "#15101d"], skin: "#e3b693", hair: "sidepart", hairColor: "#e8e8e8", outfit: "tux", cloth: "#17151c", accent: "#f3e6cf", props: ["halfmoon", "bowtie", "stethoscope", "beard"] },
  rosie: { bg: ["#1d4a57", "#0c181c"], skin: "#f1cfae", hair: "long", hairColor: "#9a4a22", outfit: "turtleneck", cloth: "#2d7f82", accent: "#f2d16b", props: [] },
  // Last Stop on the Aurora Express
  wickes: { bg: ["#4a3a1c", "#19140c"], skin: "#e3b693", hair: "sidepart", hairColor: "#9a9a9a", outfit: "vest", cloth: "#5a4632", accent: "#e8c46a", props: ["halfmoon", "tie", "key"] },
  beatrix: { bg: ["#3a2a52", "#15101d"], skin: "#f2d2b6", hair: "bun", hairColor: "#6b4a2e", outfit: "shawl", cloth: "#4a3a7a", accent: "#d9b24a", props: ["hairflower"] },
  pell: { bg: ["#1f4a4c", "#101c1d"], skin: "#c98f68", hair: "bob", hairColor: "#2b211a", hat: "visor", hatColor: "#f4efe4", outfit: "chef", cloth: "#f4efe4", accent: "#2d7f82", props: ["stethoscope"] },
  tilly: { bg: ["#5c4a12", "#1c180c"], skin: "#f1cfae", hair: "tousled", hairColor: "#c2571f", outfit: "overalls", cloth: "#6b5a3a", accent: "#c9972b", props: ["pencil", "key"] },
  brandt: { bg: ["#1d3557", "#0f1622"], skin: "#d6a27d", hair: "short", hairColor: "#3b2a1e", hat: "captain", hatColor: "#16233b", outfit: "uniform", cloth: "#1b2c4a", accent: "#e8c46a", props: ["moustache"] },
  zora: { bg: ["#5a2230", "#1d1216"], skin: "#a9714d", hair: "long", hairColor: "#17120f", outfit: "shawl", cloth: "#8c1d40", accent: "#e8c46a", props: ["hairflower"] },
  quince: { bg: ["#4d2020", "#180c0c"], skin: "#f0b898", hair: "bald", hairColor: "#e8e8e8", outfit: "peacoat", cloth: "#7a1f2b", accent: "#e8c46a", props: ["moustache", "pipe"] },
  merriweather: { bg: ["#14504f", "#0c1b1b"], skin: "#8a5a3c", hair: "curly", hairColor: "#231a15", outfit: "turtleneck", cloth: "#d7263d", accent: "#f2d16b", props: ["glasses"] },
  nutt: { bg: ["#3d4046", "#15161a"], skin: "#f0c8a4", hair: "short", hairColor: "#9a4a22", hat: "bellhop", hatColor: "#2f5a3a", outfit: "uniform", cloth: "#2f5a3a", accent: "#e8c46a", props: [] },
  lowe: { bg: ["#24456b", "#0e1622"], skin: "#f3d3b8", hair: "tousled", hairColor: "#d9b24a", outfit: "denim", cloth: "#b5523a", accent: "#f3e6cf", props: ["loosebow"] },
  volkova: { bg: ["#2a2a3f", "#0f0f17"], skin: "#ecd0b6", hair: "bun", hairColor: "#e8e8e8", outfit: "coat", cloth: "#17151c", accent: "#b0457e", props: ["shades", "hairflower"] },
  crowe: { bg: ["#2f4a2a", "#121b10"], skin: "#7a4a30", hair: "short", hairColor: "#cfcfcf", outfit: "turtleneck", cloth: "#17151c", accent: "#f4efe4", props: ["glasses"] },
  lind: { bg: ["#1f4d4a", "#0e1a19"], skin: "#e8bf9a", hair: "sweep", hairColor: "#17120f", outfit: "coat", cloth: "#e9e4d8", accent: "#a32828", props: ["stethoscope", "halfmoon"] },
  hooke: { bg: ["#3b3f52", "#14151c"], skin: "#d9a57c", hair: "slick", hairColor: "#2b211a", outfit: "suit", cloth: "#1f2330", accent: "#2f9e5b", props: ["shades", "tie", "square"] },
  // Fireworks at Starlight Pier
  leo: { bg: ["#4a1c3a", "#170b13"], skin: "#d9a57c", hair: "slick", hairColor: "#17120f", outfit: "tux", cloth: "#f4efe4", accent: "#17151c", props: ["bowtie", "moustache"] },
  dolly: { bg: ["#6b2a4a", "#1d0f17"], skin: "#f3d3b8", hair: "curly", hairColor: "#c2571f", outfit: "chef", cloth: "#f4a7c0", accent: "#f4efe4", props: ["hairflower"] },
  rex: { bg: ["#6b3a12", "#1c1208"], skin: "#c98f68", hair: "tousled", hairColor: "#2b1c14", outfit: "turtleneck", cloth: "#d7263d", accent: "#f2d16b", props: [] },
  mabel: { bg: ["#3b3f52", "#14151c"], skin: "#ecd0b6", hair: "bun", hairColor: "#8d8d8d", hat: "visor", hatColor: "#2f7d57", outfit: "vest", cloth: "#4a4e57", accent: "#e8c46a", props: ["glasses"] },
  sparks: { bg: ["#1d3557", "#0f1622"], skin: "#f0b898", hair: "short", hairColor: "#9a4a22", hat: "flatcap", hatColor: "#3a3f4a", outfit: "overalls", cloth: "#2b3a67", accent: "#b9741a", props: ["pencil", "key"] },
  ivy: { bg: ["#2a2a4f", "#0e0e1a"], skin: "#8a5a3c", hair: "bob", hairColor: "#17120f", outfit: "shawl", cloth: "#c9c9d6", accent: "#d7263d", props: ["hairflower"] },
  bland: { bg: ["#2f3a2a", "#11150f"], skin: "#e3b693", hair: "short", hairColor: "#dcdcdc", hat: "captain", hatColor: "#23291f", outfit: "peacoat", cloth: "#2a3326", accent: "#e8c46a", props: ["beard", "key"] },
  kitty: { bg: ["#14504f", "#0c1b1b"], skin: "#f2d2b6", hair: "bob", hairColor: "#d9b24a", outfit: "coat", cloth: "#1f8a86", accent: "#f2d16b", props: [] },
  flint: { bg: ["#4d2020", "#180c0c"], skin: "#d6a27d", hair: "bald", hairColor: "#3b2a1e", outfit: "suit", cloth: "#6b5a2a", accent: "#a32828", props: ["shades", "tie", "moustache"] },
  holt: { bg: ["#1f3d4d", "#0c161c"], skin: "#b98360", hair: "short", hairColor: "#e8e8e8", hat: "captain", hatColor: "#1b2c4a", outfit: "turtleneck", cloth: "#e9e4d8", accent: "#e8c46a", props: ["beard", "pipe"] },
  queenie: { bg: ["#5a4a12", "#1a160a"], skin: "#f0c8a4", hair: "curly", hairColor: "#e3e3e3", outfit: "chef", cloth: "#f4efe4", accent: "#8c1d40", props: ["halfmoon"] },
  swann: { bg: ["#3a2a52", "#15101d"], skin: "#f1cfae", hair: "sidepart", hairColor: "#6b4a2e", outfit: "vest", cloth: "#7b6a45", accent: "#eba63f", props: ["glasses", "bowtie", "camera"] },
  thorne: { bg: ["#44203a", "#150a12"], skin: "#e8bf9a", hair: "bun", hairColor: "#5a3a2a", outfit: "suit", cloth: "#5b2a5a", accent: "#e8c46a", props: ["halfmoon", "square", "hairflower"] },
  toby: { bg: ["#1f4a4c", "#101c1d"], skin: "#7a4a30", hair: "short", hairColor: "#17120f", outfit: "tux", cloth: "#f4efe4", accent: "#17151c", props: ["bowtie"] },
};

export const PORTRAIT_IDS = Object.keys(LOOKS);

function HairBack({ look }: { look: Look }) {
  const c = look.hairColor;
  if (look.hair === "long") return <path d="M33 62 Q30 28 60 28 Q90 28 87 62 L92 112 Q76 104 60 104 Q44 104 28 112Z" fill={c} />;
  if (look.hair === "bob") return <path d="M34 60 Q32 28 60 28 Q88 28 86 60 L88 84 Q74 90 60 88 Q46 90 32 84Z" fill={c} />;
  if (look.hair === "curly") {
    return (
      <g fill={c}>
        {[[40, 44], [48, 34], [60, 30], [72, 34], [80, 44], [36, 56], [84, 56], [38, 68], [82, 68]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="10" />
        ))}
      </g>
    );
  }
  if (look.hair === "bun") return <circle cx="60" cy="27" r="10" fill={c} />;
  return null;
}

function HairFront({ look }: { look: Look }) {
  const c = look.hairColor;
  switch (look.hair) {
    case "sidepart":
      return <path d="M37 60 Q34 32 60 31 Q88 32 83 62 Q82 48 70 44 Q54 47 46 42 Q39 48 37 60Z" fill={c} />;
    case "tousled":
      return <path d="M36 60 Q30 40 42 34 Q44 26 54 30 Q62 22 70 30 Q82 28 82 40 Q90 48 83 62 Q80 46 70 46 Q62 40 54 46 Q44 44 36 60Z" fill={c} />;
    case "bun":
    case "bob":
      return <path d="M37 58 Q36 32 60 31 Q84 32 83 58 Q78 44 60 42 Q42 44 37 58Z" fill={c} />;
    case "long":
      return <path d="M37 60 Q36 31 60 30 Q84 31 83 60 Q76 42 58 40 Q46 44 37 60Z" fill={c} />;
    case "curly":
      return (
        <g fill={c}>
          {[[46, 42], [56, 38], [66, 38], [75, 43]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="8" />
          ))}
        </g>
      );
    case "bald":
      return (
        <g fill={c}>
          <path d="M37 66 Q35 56 39 52 L41 68Z" />
          <path d="M83 66 Q85 56 81 52 L79 68Z" />
        </g>
      );
    case "slick":
      return <path d="M38 56 Q38 31 60 30 Q84 30 82 56 Q78 40 60 38 Q44 38 38 56Z" fill={c} />;
    case "sweep":
      return <path d="M37 60 Q32 30 58 28 Q90 24 84 60 Q82 44 66 40 Q50 36 44 46 Q39 50 37 60Z" fill={c} />;
    default:
      return <path d="M38 56 Q38 33 60 32 Q82 33 82 56 Q78 43 60 42 Q42 43 38 56Z" fill={c} />;
  }
}

function HatPart({ look }: { look: Look }) {
  const c = look.hatColor ?? "#222";
  switch (look.hat) {
    case "toque":
      return (
        <g>
          <path d="M38 40 Q24 34 30 20 Q34 8 48 12 Q56 2 68 10 Q84 6 90 20 Q96 34 82 40Z" fill={c} />
          <rect x="38" y="36" width="44" height="12" rx="3" fill={c} stroke="#d9d0bd" strokeWidth="1" />
        </g>
      );
    case "captain":
      return (
        <g>
          <path d="M34 40 Q36 20 60 20 Q84 20 86 40Z" fill="#f1ede2" />
          <rect x="34" y="38" width="52" height="8" rx="2" fill={c} />
          <path d="M34 46 Q60 56 86 46 L84 44 Q60 50 36 44Z" fill="#0c1422" />
          <circle cx="60" cy="33" r="5" fill={look.accent} />
        </g>
      );
    case "flatcap":
      return (
        <g>
          <path d="M33 46 Q34 26 60 26 Q88 26 88 44 Q74 40 60 42 Q46 42 33 46Z" fill={c} />
          <path d="M33 46 Q24 46 22 50 Q34 52 46 46Z" fill={c} />
          <circle cx="62" cy="27" r="2.5" fill="#0006" />
        </g>
      );
    case "bellhop":
      return (
        <g>
          <rect x="40" y="22" width="40" height="18" rx="4" fill={c} />
          <rect x="40" y="33" width="40" height="3" fill={look.accent} />
          <circle cx="60" cy="27" r="2.5" fill={look.accent} />
          <path d="M42 40 Q38 70 52 88" fill="none" stroke="#1a0d0d" strokeWidth="1.5" />
        </g>
      );
    case "visor":
      return (
        <g>
          <path d="M36 48 Q60 40 84 48 L84 44 Q60 36 36 44Z" fill={c} />
          <path d="M36 48 Q60 56 84 48 Q60 46 36 48Z" fill={c} opacity="0.75" />
        </g>
      );
    default:
      return null;
  }
}

function OutfitPart({ look }: { look: Look }) {
  const { cloth, accent } = look;
  const body = <path d="M6 150 Q6 110 40 102 L60 98 L80 102 Q114 110 114 150Z" fill={cloth} />;
  switch (look.outfit) {
    case "suit":
    case "tux":
      return (
        <g>
          {body}
          <path d="M48 100 L60 132 L72 100 L60 96Z" fill="#f4efe4" />
          <path d="M44 101 L60 140 L50 150 L30 150 Q30 120 44 101Z" fill={look.outfit === "tux" ? "#0006" : "#0003"} />
          <path d="M76 101 L60 140 L70 150 L90 150 Q90 120 76 101Z" fill={look.outfit === "tux" ? "#0006" : "#0003"} />
        </g>
      );
    case "vest":
      return (
        <g>
          <path d="M6 150 Q6 110 40 102 L60 98 L80 102 Q114 110 114 150Z" fill="#f4efe4" />
          <path d="M34 150 Q32 116 46 101 L60 134 L74 101 Q88 116 86 150Z" fill={cloth} />
          {[138, 146].map((y) => (
            <circle key={y} cx="60" cy={y} r="1.6" fill={accent} />
          ))}
        </g>
      );
    case "chef":
      return (
        <g>
          {body}
          <path d="M46 100 L60 112 L74 100 L60 96Z" fill="#e6dfd0" />
          <path d="M60 112 L60 150" stroke="#d2c9b6" strokeWidth="1.5" />
          {[120, 132, 144].flatMap((y) => [50, 70].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill={accent} />))}
        </g>
      );
    case "peacoat":
    case "coat":
      return (
        <g>
          {body}
          <path d="M48 100 L60 124 L72 100 L60 96Z" fill={look.outfit === "coat" ? accent : "#f4efe4"} />
          <path d="M42 102 L60 132 L46 150 L26 150 Q28 118 42 102Z" fill="#0002" />
          <path d="M78 102 L60 132 L74 150 L94 150 Q92 118 78 102Z" fill="#0002" />
          {look.outfit === "peacoat" && [136, 146].flatMap((y) => [52, 68].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" fill={accent} />))}
        </g>
      );
    case "turtleneck":
      return (
        <g>
          {body}
          <path d="M46 92 Q60 98 74 92 L76 106 Q60 112 44 106Z" fill={cloth} stroke="#0003" strokeWidth="1" />
        </g>
      );
    case "overalls":
      return (
        <g>
          <path d="M6 150 Q6 110 40 102 L60 98 L80 102 Q114 110 114 150Z" fill={accent} />
          <path d="M40 150 L40 126 L80 126 L80 150Z" fill={cloth} />
          <path d="M42 104 L46 128 M78 104 L74 128" stroke={cloth} strokeWidth="6" />
          <circle cx="45" cy="127" r="2" fill="#e8c46a" />
          <circle cx="75" cy="127" r="2" fill="#e8c46a" />
          <path d="M20 122 L100 122 M24 136 L96 136" stroke="#0002" strokeWidth="2" />
        </g>
      );
    case "uniform":
      return (
        <g>
          {body}
          <path d="M50 98 L60 106 L70 98 L70 104 L60 112 L50 104Z" fill="#1a0d0d" />
          {[116, 126, 136, 146].map((y) => (
            <circle key={y} cx="60" cy={y} r="2.2" fill={accent} />
          ))}
          <path d="M22 112 L40 106 M98 112 L80 106" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case "shawl":
      return (
        <g>
          <path d="M6 150 Q6 110 40 102 L60 98 L80 102 Q114 110 114 150Z" fill="#e9e1cf" />
          <path d="M6 150 Q6 112 42 102 L62 130 L40 150Z" fill={cloth} />
          <path d="M114 150 Q114 112 78 102 L58 130 L80 150Z" fill={cloth} opacity="0.9" />
        </g>
      );
    case "denim":
      return (
        <g>
          {body}
          <path d="M48 100 L60 118 L72 100 L60 96Z" fill="#f4efe4" />
          <path d="M40 102 L52 100 L56 116 L44 120Z" fill="#0002" />
          <path d="M80 102 L68 100 L64 116 L76 120Z" fill="#0002" />
          <path d="M60 118 L60 150" stroke="#0003" strokeWidth="1.5" />
        </g>
      );
  }
}

function PropPart({ prop, look }: { prop: Prop; look: Look }) {
  const a = look.accent;
  switch (prop) {
    case "glasses":
      return (
        <g fill="#ffffff22" stroke="#1a1a1a" strokeWidth="1.8">
          <circle cx="51" cy="64" r="6.5" />
          <circle cx="69" cy="64" r="6.5" />
          <path d="M57.5 64 L62.5 64" fill="none" />
        </g>
      );
    case "halfmoon":
      return (
        <g fill="#ffffff22" stroke="#c9a24a" strokeWidth="1.6">
          <path d="M45 66 Q51 74 57 66Z" />
          <path d="M63 66 Q69 74 75 66Z" />
          <path d="M57 66 L63 66" fill="none" />
        </g>
      );
    case "shades":
      return (
        <g fill="#0d0d0d">
          <rect x="43" y="59" width="15" height="9" rx="4" />
          <rect x="62" y="59" width="15" height="9" rx="4" />
          <rect x="57" y="61" width="6" height="2" />
        </g>
      );
    case "beard":
      return <path d="M39 68 Q40 96 60 98 Q80 96 81 68 Q76 80 60 80 Q44 80 39 68Z" fill={look.hairColor} />;
    case "moustache":
      return <path d="M50 76 Q60 70 70 76 Q60 80 50 76Z" fill={look.hairColor} />;
    case "pipe":
      return (
        <g>
          <path d="M66 82 L84 88" stroke="#3a2416" strokeWidth="3" strokeLinecap="round" />
          <rect x="82" y="80" width="9" height="11" rx="2" fill="#5a3620" />
          <path className="pipe-smoke" d="M86 78 Q82 70 88 64 Q92 58 87 52" fill="none" stroke="#ffffff55" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "stethoscope":
      return (
        <g fill="none" stroke="#2a2a2a" strokeWidth="2.2" strokeLinecap="round">
          <path d="M46 102 Q40 124 54 132 Q66 136 70 124" />
          <circle cx="71" cy="121" r="4" fill="#c9c9c9" stroke="#2a2a2a" />
        </g>
      );
    case "pencil":
      return (
        <g>
          <path d="M80 50 L92 34" stroke="#f2c230" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M92 34 L94 31" stroke="#3a2a12" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );
    case "flower":
      return (
        <g>
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="40" cy="112" rx="3" ry="5" fill="#d7263d" transform={`rotate(${r} 40 116)`} />
          ))}
          <circle cx="40" cy="116" r="2.2" fill="#f2c230" />
        </g>
      );
    case "hairflower":
      return (
        <g>
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="82" cy="40" rx="3.4" ry="5.6" fill={a} transform={`rotate(${r} 82 45)`} />
          ))}
          <circle cx="82" cy="45" r="2.4" fill="#f2c230" />
        </g>
      );
    case "camera":
      return (
        <g>
          <path d="M44 102 L52 128 M76 102 L68 128" stroke="#1a1a1a" strokeWidth="2.5" />
          <rect x="47" y="126" width="26" height="17" rx="3" fill="#1d1d1f" />
          <circle cx="60" cy="135" r="6" fill="#3a3a40" stroke={a} strokeWidth="1.5" />
          <rect x="50" y="123" width="7" height="4" rx="1" fill="#1d1d1f" />
        </g>
      );
    case "key":
      return (
        <g stroke={look.outfit === "overalls" ? "#e8c46a" : a} strokeWidth="2" fill="none" strokeLinecap="round">
          <circle cx="82" cy="124" r="3.5" />
          <path d="M82 127.5 L82 138 M82 134 L85 134 M82 138 L85 138" />
        </g>
      );
    case "square":
      return <path d="M74 122 L84 120 L85 127 L75 128Z" fill={a} />;
    case "tie":
      return <path d="M57 102 L63 102 L65 108 L62 132 L60 136 L58 132 L55 108Z" fill={a} />;
    case "bowtie":
      return (
        <g fill={a}>
          <path d="M60 104 L48 98 L48 110Z" />
          <path d="M60 104 L72 98 L72 110Z" />
          <circle cx="60" cy="104" r="2.6" />
        </g>
      );
    case "loosebow":
      return <path d="M52 100 Q56 108 54 120 M68 100 Q64 108 67 118" stroke="#17151c" strokeWidth="3" fill="none" strokeLinecap="round" />;
  }
}

export function Portrait({ id, size = 64, className = "" }: { id: string; size?: number; className?: string }) {
  const look = LOOKS[id];
  if (!look) return null;
  const gid = `pg-${id}`;
  const dark = look.props.includes("shades");
  const behindHead: Prop[] = ["pencil"];
  return (
    <svg
      className={`portrait ${className}`}
      width={size}
      height={size * 1.25}
      viewBox="0 0 120 150"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={gid} cx="0.5" cy="0.32" r="0.85">
          <stop offset="0" stopColor={look.bg[0]} />
          <stop offset="1" stopColor={look.bg[1]} />
        </radialGradient>
        <clipPath id={`${gid}-clip`}>
          <rect width="120" height="150" rx="16" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${gid}-clip)`}>
        <rect width="120" height="150" fill={`url(#${gid})`} />
        <path d="M-10 30 L50 -10 M30 160 L130 60 M70 160 L130 110" stroke="#ffffff0d" strokeWidth="10" />
        <HairBack look={look} />
        {look.props.filter((p) => behindHead.includes(p)).map((p) => (
          <PropPart key={p} prop={p} look={look} />
        ))}
        <OutfitPart look={look} />
        <path d="M51 84 L51 100 Q60 106 69 100 L69 84Z" fill={look.skin} />
        <path d="M51 90 Q60 98 69 90 L69 86 L51 86Z" fill="#00000026" />
        <ellipse cx="60" cy="62" rx="22" ry="26" fill={look.skin} />
        <path d="M60 36 A22 26 0 0 1 60 88 Q70 74 60 36Z" fill="#0000001a" />
        <ellipse cx="38" cy="65" rx="3" ry="5" fill={look.skin} />
        <ellipse cx="82" cy="65" rx="3" ry="5" fill={look.skin} />
        {!dark && (
          <g fill="#1d1612">
            <ellipse cx="51" cy="64" rx="2" ry="2.6" />
            <ellipse cx="69" cy="64" rx="2" ry="2.6" />
          </g>
        )}
        <path d="M54 77 Q60 81 66 77" fill="none" stroke="#00000055" strokeWidth="1.6" strokeLinecap="round" />
        <HairFront look={look} />
        <HatPart look={look} />
        {look.props.filter((p) => !behindHead.includes(p)).map((p) => (
          <PropPart key={p} prop={p} look={look} />
        ))}
      </g>
      <rect x="1.5" y="1.5" width="117" height="147" rx="15" fill="none" stroke="#eba63f" strokeOpacity="0.55" strokeWidth="2" />
    </svg>
  );
}
