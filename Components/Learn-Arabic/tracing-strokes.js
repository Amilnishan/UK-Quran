/**
 * Pre-defined Arabic letter bezier stroke & diacritic guide datasets
 * for all 5 tracing modes (plain, fathah, kesrah, dammah, sukoon).
 */

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function ptOnSeg(seg, t) {
  if (seg.p1) {
    const mt = 1 - t;
    return {
      x: mt * mt * seg.p0.x + 2 * mt * t * seg.p1.x + t * t * seg.p2.x,
      y: mt * mt * seg.p0.y + 2 * mt * t * seg.p1.y + t * t * seg.p2.y
    };
  }
  return {
    x: lerp(seg.p0.x, seg.p2.x, t),
    y: lerp(seg.p0.y, seg.p2.y, t)
  };
}

function buildGuide(segments, perSeg) {
  const n = perSeg || 12;
  const pts = [];
  segments.forEach((seg, si) => {
    const startI = si === 0 ? 0 : 1;
    for (let i = startI; i <= n; i++) {
      pts.push(ptOnSeg(seg, i / n));
    }
  });
  return pts;
}

const STROKE_BUILDERS = {};

STROKE_BUILDERS.plain = function() {
const BOWL = [

    {
      p0:{x:245,y:65},
      p1:{x:245,y:85},
      p2:{x:245,y:105}
    },

    {
      p0:{x:245,y:105},
      p1:{x:245,y:145},
      p2:{x:205,y:150}
    },

    {
      p0:{x:205,y:150},
      p1:{x:160,y:155},
      p2:{x:115,y:150}
    },

    {
      p0:{x:115,y:150},
      p1:{x:75,y:145},
      p2:{x:75,y:105}
    },

    {
      p0:{x:75,y:105},
      p1:{x:75,y:85},
      p2:{x:75,y:65}
    }

  ];


  const HOOK = [

    {
      p0:{x:125,y:75},
      p1:{x:165,y:68},
      p2:{x:215,y:80}
    },

    {
      p0:{x:215,y:80},
      p1:{x:200,y:84},
      p2:{x:185,y:90}
    },

    {
      p0:{x:185,y:90},
      p1:{x:155,y:108},
      p2:{x:128,y:140}
    },

    {
      p0:{x:128,y:140},
      p1:{x:105,y:180},
      p2:{x:140,y:210}
    },

    {
      p0:{x:140,y:210},
      p1:{x:175,y:225},
      p2:{x:220,y:200}
    }

  ];


  const DAL = [

    {
      p0:{x:165,y:75},
      p1:{x:205,y:110},
      p2:{x:200,y:165}
    },

    {
      p0:{x:200,y:165},
      p1:{x:165,y:175},
      p2:{x:135,y:165}
    }

  ];


  const RA = [

    {
      p0:{x:190,y:70},
      p1:{x:215,y:110},
      p2:{x:200,y:150}
    },

    {
      p0:{x:200,y:150},
      p1:{x:175,y:185},
      p2:{x:120,y:180}
    }

  ];


  const SEEN = [

    {
      p0:{x:235,y:70},
      p1:{x:235,y:110},
      p2:{x:235,y:150}
    },

    {
      p0:{x:235,y:150},
      p1:{x:215,y:175},
      p2:{x:195,y:150}
    },

    {
      p0:{x:195,y:150},
      p1:{x:195,y:130},
      p2:{x:195,y:110}
    },

    {
      p0:{x:195,y:150},
      p1:{x:175,y:175},
      p2:{x:155,y:150}
    },

    {
      p0:{x:155,y:150},
      p1:{x:155,y:130},
      p2:{x:155,y:110}
    },

    {
      p0:{x:155,y:150},
      p1:{x:155,y:220},
      p2:{x:105,y:220}
    },

    {
      p0:{x:105,y:220},
      p1:{x:80,y:220},
      p2:{x:80,y:145}
    }

  ];


  const SAAD = [

    {
      p0:{x:180,y:150},
      p1:{x:200,y:80},
      p2:{x:260,y:110}
    },

    {
      p0:{x:260,y:110},
      p1:{x:270,y:150},
      p2:{x:180,y:150}
    },

    {
      p0:{x:180,y:150},
      p1:{x:160,y:150},
      p2:{x:155,y:125}
    },

    {
      p0:{x:155,y:125},
      p1:{x:155,y:220},
      p2:{x:105,y:220}
    },

    {
      p0:{x:105,y:220},
      p1:{x:75,y:220},
      p2:{x:75,y:145}
    }

  ];


  const TAA = [

    {
      p0:{x:160,y:10},
      p1:{x:160,y:100},
      p2:{x:160,y:190}
    },

    {
      p0:{x:160,y:190},
      p1:{x:180,y:90},
      p2:{x:270,y:130}
    },

    {
      p0:{x:270,y:130},
      p1:{x:280,y:190},
      p2:{x:90,y:190}
    }

  ];


const AIN = [

  {
    p0:{x:201,y:53},
    p1:{x:137,y:53},
    p2:{x:137,y:102}
  },

  {
    p0:{x:137,y:102},
    p1:{x:137,y:121},
    p2:{x:205,y:106}
  },

  {
    p0:{x:205,y:106},
    p1:{x:122,y:129},
    p2:{x:122,y:178}
  },

  {
    p0:{x:122,y:178},
    p1:{x:122,y:212},
    p2:{x:227,y:193}
  }

];


  const FA = [

    {
      p0:{x:225,y:170},
      p1:{x:175,y:120},
      p2:{x:220,y:100}
    },

    {
      p0:{x:220,y:100},
      p1:{x:245,y:120},
      p2:{x:235,y:155}
    },

    {
      p0:{x:235,y:155},
      p1:{x:200,y:200},
      p2:{x:110,y:200}
    },

    {
      p0:{x:110,y:200},
      p1:{x:80,y:200},
      p2:{x:80,y:155}
    }

  ];


  const KAF_BODY = [

    {
      p0:{x:230,y:55},
      p1:{x:230,y:135},
      p2:{x:230,y:190}
    },

    {
      p0:{x:230,y:190},
      p1:{x:200,y:220},
      p2:{x:120,y:220}
    },

    {
      p0:{x:120,y:220},
      p1:{x:90,y:220},
      p2:{x:90,y:170}
    }

  ];


  const KAF_INNER = [

    {
      p0:{x:180,y:110},
      p1:{x:150,y:95},
      p2:{x:145,y:130}
    },

    {
      p0:{x:145,y:130},
      p1:{x:150,y:145},
      p2:{x:175,y:142}
    },

    {
      p0:{x:175,y:142},
      p1:{x:155,y:162},
      p2:{x:135,y:168}
    }

  ];


  const KAF = [
    ...KAF_BODY,
    ...KAF_INNER
  ];


  const LAM = [

    {
      p0:{x:195,y:70},
      p2:{x:195,y:150}
    },

    {
      p0:{x:195,y:150},
      p1:{x:185,y:195},
      p2:{x:140,y:180}
    }

  ];


  const MEEM = [

    {
      p0:{x:155,y:100},
      p1:{x:150,y:55},
      p2:{x:175,y:48}
    },

    {
      p0:{x:175,y:48},
      p1:{x:195,y:50},
      p2:{x:195,y:100}
    },

    {
      p0:{x:195,y:100},
      p1:{x:175,y:100},
      p2:{x:155,y:100}
    },

    {
      p0:{x:155,y:100},
      p1:{x:130,y:115},
      p2:{x:130,y:140}
    },

    {
      p0:{x:130,y:140},
      p1:{x:135,y:175},
      p2:{x:150,y:205}
    }

  ];


  const MEEM_ALT = [

    {
      p0:{x:155,y:100},
      p1:{x:175,y:100},
      p2:{x:195,y:100}
    },

    {
      p0:{x:195,y:100},
      p1:{x:195,y:50},
      p2:{x:175,y:48}
    },

    {
      p0:{x:175,y:48},
      p1:{x:150,y:55},
      p2:{x:155,y:100}
    },

    {
      p0:{x:155,y:100},
      p1:{x:130,y:115},
      p2:{x:130,y:140}
    },

    {
      p0:{x:130,y:140},
      p1:{x:135,y:175},
      p2:{x:150,y:205}
    }

  ];


  const HA = [

    {
      p0:{x:165,y:100},
      p1:{x:205,y:105},
      p2:{x:220,y:145}
    },

    {
      p0:{x:220,y:145},
      p1:{x:205,y:170},
      p2:{x:165,y:160}
    },

    {
      p0:{x:165,y:160},
      p1:{x:145,y:135},
      p2:{x:160,y:110}
    },

    {
      p0:{x:160,y:110},
      p1:{x:180,y:110},
      p2:{x:175,y:140}
    },

    {
      p0:{x:175,y:140},
      p1:{x:155,y:165},
      p2:{x:120,y:180}
    },

    {
      p0:{x:120,y:180},
      p1:{x:95,y:190},
      p2:{x:75,y:195}
    }

  ];


  const WAW = [

    {
      p0:{x:215,y:110},
      p1:{x:180,y:115},
      p2:{x:145,y:110}
    },

    {
      p0:{x:145,y:110},
      p1:{x:130,y:40},
      p2:{x:175,y:35}
    },

    {
      p0:{x:175,y:35},
      p1:{x:215,y:40},
      p2:{x:215,y:110}
    },

    {
      p0:{x:215,y:110},
      p1:{x:215,y:175},
      p2:{x:180,y:200}
    },

    {
      p0:{x:180,y:200},
      p1:{x:145,y:220},
      p2:{x:100,y:220}
    }

  ];


  const YAA = [

    {
      p0:{x:235,y:20},
      p1:{x:245,y:10},
      p2:{x:200,y:15}
    },

    {
      p0:{x:200,y:15},
      p1:{x:155,y:35},
      p2:{x:155,y:80}
    },

    {
      p0:{x:155,y:80},
      p1:{x:165,y:115},
      p2:{x:230,y:110}
    },

    {
      p0:{x:230,y:110},
      p1:{x:220,y:190},
      p2:{x:115,y:170}
    },

    {
      p0:{x:115,y:170},
      p1:{x:75,y:150},
      p2:{x:75,y:85}
    }

  ];


  const ALIF = [

    {
      p0:{x:160,y:55},
      p2:{x:160,y:180}
    }

  ];


  /* =========================================================
     LETTER DATA
  ========================================================= */

  const RAW_LETTERS = [

    {
      char:"ا",
      arName:"ألف",
      enName:"Alif",
      shape:ALIF,
      dots:[]
    },

    {
      char:"ب",
      arName:"باء",
      enName:"Ba",
      shape:BOWL,
      dots:[{x:160,y:190}]
    },

    {
      char:"ت",
      arName:"تاء",
      enName:"Ta",
      shape:BOWL,
      dots:[
        {x:145,y:85},
        {x:175,y:85}
      ]
    },

    {
      char:"ث",
      arName:"ثاء",
      enName:"Tha",
      shape:BOWL,
      dots:[
        {x:145,y:85},
        {x:160,y:70},
        {x:175,y:85}
      ]
    },

    {
      char:"ج",
      arName:"جيم",
      enName:"Jeem",
      shape:HOOK,
      dots:[{x:163,y:159}]
    },

    {
      char:"ح",
      arName:"حاء",
      enName:"Haa",
      shape:HOOK,
      dots:[]
    },

    {
      char:"خ",
      arName:"خاء",
      enName:"Khaa",
      shape:HOOK,
      dots:[{x:167,y:40}]
    },

    {
      char:"د",
      arName:"دال",
      enName:"Dal",
      shape:DAL,
      dots:[]
    },

    {
      char:"ذ",
      arName:"ذال",
      enName:"Thal",
      shape:DAL,
      dots:[{x:160,y:30}]
    },

    {
      char:"ر",
      arName:"راء",
      enName:"Ra",
      shape:RA,
      dots:[]
    },

    {
      char:"ز",
      arName:"زاي",
      enName:"Zay",
      shape:RA,
      dots:[{x:182,y:30}]
    },

    {
      char:"س",
      arName:"سين",
      enName:"Seen",
      shape:SEEN,
      dots:[]
    },

    {
      char:"ش",
      arName:"شين",
      enName:"Sheen",
      shape:SEEN,
      dots:[
        {x:175,y:70},
        {x:190,y:55},
        {x:205,y:70}
      ]
    },

    {
      char:"ص",
      arName:"صاد",
      enName:"Saad",
      shape:SAAD,
      dots:[]
    },

    {
      char:"ض",
      arName:"ضاد",
      enName:"Dad",
      shape:SAAD,
      dots:[{x:214,y:72}]
    },

    {
      char:"ط",
      arName:"طاء",
      enName:"Taa",
      shape:TAA,
      dots:[]
    },

    {
      char:"ظ",
      arName:"ظاء",
      enName:"Dhaa",
      shape:TAA,
      dots:[{x:215,y:73}]
    },

    {
      char:"ع",
      arName:"عين",
      enName:"Ain",
      shape:AIN,
      dots:[]
    },

    {
      char:"غ",
      arName:"غين",
      enName:"Ghain",
      shape:AIN,
      dots:[{x:179,y:15}]
    },

    {
      char:"ف",
      arName:"فاء",
      enName:"Fa",
      shape:FA,
      dots:[{x:205,y:60}]
    },

    {
      char:"ق",
      arName:"قاف",
      enName:"Qaf",
      shape:FA,
      dots:[
        {x:195,y:60},
        {x:218,y:60}
      ]
    },

    {
      char:"ك",
      arName:"كاف",
      enName:"Kaf",
      shape:KAF,
      dots:[],
      subShapes:[
        KAF_BODY,
        KAF_INNER
      ]
    },

    {
      char:"ل",
      arName:"لام",
      enName:"Lam",
      shape:LAM,
      dots:[]
    },

    {
      char:"م",
      arName:"ميم",
      enName:"Meem",
      shape:MEEM,
      dots:[]
    },

    {
      char:"ن",
      arName:"نون",
      enName:"Nun",
      shape:BOWL,
      dots:[{x:160,y:85}]
    },

    {
      char:"هـ",
      arName:"هاء",
      enName:"Ha",
      shape:HA,
      dots:[]
    },

    {
      char:"و",
      arName:"واو",
      enName:"Waw",
      shape:WAW,
      dots:[]
    },

    {
      char:"ي",
      arName:"ياء",
      enName:"Ya",
      shape:YAA,
      dots:[
        {x:145,y:225},
        {x:175,y:225}
      ]
    }

  ];


  const MEEM_ALT_GUIDE =
    buildGuide(MEEM_ALT,7);


  const LETTERS =
    RAW_LETTERS.map(l=>({

      char:l.char,
      arName:l.arName,
      enName:l.enName,

      guideDots:
        buildGuide(
          l.shape,
          7
        ),

      diacriticDots:
        l.dots.slice(),

      altGuideDots:
        l.shape === MEEM
          ? MEEM_ALT_GUIDE
          : null,

      subGuideDots:
        l.subShapes
          ? l.subShapes.map(
              s=>buildGuide(s,7)
            )
          : null

    }));


  /* =========================================================
     AUDIO
  ========================================================= */
  return LETTERS;
};

STROKE_BUILDERS.fathah = function() {
const BOWL = [

    {
      p0:{x:245,y:95},
      p1:{x:245,y:115},
      p2:{x:245,y:135}
    },

    {
      p0:{x:245,y:135},
      p1:{x:245,y:175},
      p2:{x:205,y:180}
    },

    {
      p0:{x:205,y:180},
      p1:{x:160,y:185},
      p2:{x:115,y:180}
    },

    {
      p0:{x:115,y:180},
      p1:{x:75,y:175},
      p2:{x:75,y:135}
    },

    {
      p0:{x:75,y:135},
      p1:{x:75,y:115},
      p2:{x:75,y:95}
    }

  ];


const HOOK = [
  {
    p0: { x: 136, y: 92 },
    p1: { x: 166, y: 87 },
    p2: { x: 204, y: 96 }
  },
  {
    p0: { x: 204, y: 96 },
    p1: { x: 192, y: 99 },
    p2: { x: 181, y: 104 }
  },
  {
    p0: { x: 181, y: 104 },
    p1: { x: 159, y: 117 },
    p2: { x: 138, y: 141 }
  },
  {
    p0: { x: 138, y: 141 },
    p1: { x: 121, y: 171 },
    p2: { x: 147, y: 194 }
  },
  {
    p0: { x: 147, y: 194 },
    p1: { x: 174, y: 205 },
    p2: { x: 207, y: 186 }
  }
];


  const DAL = [

    {
      p0:{x:165,y:105},
      p1:{x:205,y:140},
      p2:{x:200,y:195}
    },

    {
      p0:{x:200,y:195},
      p1:{x:165,y:205},
      p2:{x:135,y:195}
    }

  ];


  const RA = [

    {
      p0:{x:190,y:100},
      p1:{x:215,y:140},
      p2:{x:200,y:180}
    },

    {
      p0:{x:200,y:180},
      p1:{x:175,y:215},
      p2:{x:120,y:210}
    }

  ];


const SEEN = [
  {
    p0: { x: 216, y: 99 },
    p1: { x: 216, y: 129 },
    p2: { x: 216, y: 159 }
  },
  {
    p0: { x: 216, y: 159 },
    p1: { x: 201, y: 178 },
    p2: { x: 186, y: 159 }
  },
  {
    p0: { x: 186, y: 159 },
    p1: { x: 186, y: 144 },
    p2: { x: 186, y: 129 }
  },
  {
    p0: { x: 186, y: 159 },
    p1: { x: 171, y: 178 },
    p2: { x: 156, y: 159 }
  },
  {
    p0: { x: 156, y: 159 },
    p1: { x: 156, y: 144 },
    p2: { x: 156, y: 129 }
  },
  {
    p0: { x: 156, y: 159 },
    p1: { x: 156, y: 211 },
    p2: { x: 118, y: 211 }
  },
  {
    p0: { x: 118, y: 211 },
    p1: { x: 100, y: 211 },
    p2: { x: 100, y: 155 }
  }
];


  const SAAD = [

    {
      p0:{x:180,y:150},
      p1:{x:200,y:80},
      p2:{x:260,y:110}
    },

    {
      p0:{x:260,y:110},
      p1:{x:270,y:150},
      p2:{x:180,y:150}
    },

    {
      p0:{x:180,y:150},
      p1:{x:160,y:150},
      p2:{x:155,y:125}
    },

    {
      p0:{x:155,y:125},
      p1:{x:155,y:220},
      p2:{x:105,y:220}
    },

    {
      p0:{x:105,y:220},
      p1:{x:75,y:220},
      p2:{x:75,y:145}
    }

  ];


const TAA = [
  {
    p0: { x: 166, y: 76 },
    p1: { x: 166, y: 144 },
    p2: { x: 166, y: 211 }
  },
  {
    p0: { x: 166, y: 211 },
    p1: { x: 181, y: 136 },
    p2: { x: 249, y: 166 }
  },
  {
    p0: { x: 249, y: 166 },
    p1: { x: 256, y: 211 },
    p2: { x: 114, y: 211 }
  }
];


const AIN = [
  {
    p0: { x: 195, y: 103 },
    p1: { x: 147, y: 103 },
    p2: { x: 147, y: 140 }
  },
  {
    p0: { x: 147, y: 140 },
    p1: { x: 147, y: 154 },
    p2: { x: 198, y: 143 }
  },
  {
    p0: { x: 198, y: 143 },
    p1: { x: 135, y: 160 },
    p2: { x: 135, y: 197 }
  },
  {
    p0: { x: 135, y: 197 },
    p1: { x: 135, y: 222 },
    p2: { x: 214, y: 208 }
  }
];


  const FA = [

    {
      p0:{x:225,y:170},
      p1:{x:175,y:120},
      p2:{x:220,y:100}
    },

    {
      p0:{x:220,y:100},
      p1:{x:245,y:120},
      p2:{x:235,y:155}
    },

    {
      p0:{x:235,y:155},
      p1:{x:200,y:200},
      p2:{x:110,y:200}
    },

    {
      p0:{x:110,y:200},
      p1:{x:80,y:200},
      p2:{x:80,y:155}
    }

  ];


  const KAF_BODY = [

    {
      p0:{x:230,y:55},
      p1:{x:230,y:135},
      p2:{x:230,y:190}
    },

    {
      p0:{x:230,y:190},
      p1:{x:200,y:220},
      p2:{x:120,y:220}
    },

    {
      p0:{x:120,y:220},
      p1:{x:90,y:220},
      p2:{x:90,y:170}
    }

  ];


  const KAF_INNER = [

    {
      p0:{x:180,y:110},
      p1:{x:150,y:95},
      p2:{x:145,y:130}
    },

    {
      p0:{x:145,y:130},
      p1:{x:150,y:145},
      p2:{x:175,y:142}
    },

    {
      p0:{x:175,y:142},
      p1:{x:155,y:162},
      p2:{x:135,y:168}
    }

  ];


  const KAF = [
    ...KAF_BODY,
    ...KAF_INNER
  ];


  const LAM = [

    {
      p0:{x:195,y:70},
      p2:{x:195,y:150}
    },

    {
      p0:{x:195,y:150},
      p1:{x:185,y:195},
      p2:{x:140,y:180}
    }

  ];


  const MEEM = [

    {
      p0:{x:155,y:120},
      p1:{x:150,y:75},
      p2:{x:175,y:68}
    },

    {
      p0:{x:175,y:68},
      p1:{x:195,y:70},
      p2:{x:195,y:120}
    },

    {
      p0:{x:195,y:120},
      p1:{x:175,y:120},
      p2:{x:155,y:120}
    },

    {
      p0:{x:155,y:120},
      p1:{x:130,y:135},
      p2:{x:130,y:160}
    },

    {
      p0:{x:130,y:160},
      p1:{x:135,y:195},
      p2:{x:150,y:225}
    }

  ];


  const MEEM_ALT = [

    {
      p0:{x:155,y:100},
      p1:{x:175,y:100},
      p2:{x:195,y:100}
    },

    {
      p0:{x:195,y:100},
      p1:{x:195,y:50},
      p2:{x:175,y:48}
    },

    {
      p0:{x:175,y:48},
      p1:{x:150,y:55},
      p2:{x:155,y:100}
    },

    {
      p0:{x:155,y:100},
      p1:{x:130,y:115},
      p2:{x:130,y:140}
    },

    {
      p0:{x:130,y:140},
      p1:{x:135,y:175},
      p2:{x:150,y:205}
    }

  ];


  const HA = [

    {
      p0:{x:165,y:100},
      p1:{x:205,y:105},
      p2:{x:220,y:145}
    },

    {
      p0:{x:220,y:145},
      p1:{x:205,y:170},
      p2:{x:165,y:160}
    },

    {
      p0:{x:165,y:160},
      p1:{x:145,y:135},
      p2:{x:160,y:110}
    },

    {
      p0:{x:160,y:110},
      p1:{x:180,y:110},
      p2:{x:175,y:140}
    },

    {
      p0:{x:175,y:140},
      p1:{x:155,y:165},
      p2:{x:120,y:180}
    },

    {
      p0:{x:120,y:180},
      p1:{x:95,y:190},
      p2:{x:75,y:195}
    }

  ];

const WAW = [
  {
    p0: { x: 201, y: 125 },
    p1: { x: 175, y: 128 },
    p2: { x: 148, y: 125 }
  },
  {
    p0: { x: 148, y: 125 },
    p1: { x: 137, y: 72 },
    p2: { x: 171, y: 68 }
  },
  {
    p0: { x: 171, y: 68 },
    p1: { x: 201, y: 72 },
    p2: { x: 201, y: 125 }
  },
  {
    p0: { x: 201, y: 125 },
    p1: { x: 201, y: 173 },
    p2: { x: 175, y: 192 }
  },
  {
    p0: { x: 175, y: 192 },
    p1: { x: 148, y: 207 },
    p2: { x: 115, y: 207 }
  }
];


const YAA = [
  {
    p0: { x: 216, y: 70 },
    p1: { x: 224, y: 63 },
    p2: { x: 190, y: 66 }
  },
  {
    p0: { x: 190, y: 66 },
    p1: { x: 156, y: 81 },
    p2: { x: 156, y: 115 }
  },
  {
    p0: { x: 156, y: 115 },
    p1: { x: 164, y: 141 },
    p2: { x: 213, y: 138 }
  },
  {
    p0: { x: 213, y: 138 },
    p1: { x: 205, y: 198 },
    p2: { x: 126, y: 183 }
  },
  {
    p0: { x: 126, y: 183 },
    p1: { x: 96, y: 168 },
    p2: { x: 96, y: 129 }
  }
];


  const FATHAH = [
    {
      p0: { x: 195, y: 20 },
      p2: { x: 125, y: 45 }
    }
  ];


const ALIF = [
  // Alif (vertical body)
  {
    p0: { x: 160, y: 65 },
    p2: { x: 160, y: 190 }
  }
];


  /* =========================================================
     LETTER DATA
  ========================================================= */

  const RAW_LETTERS = [

    {
      char:"ا",
      arName:"ألف",
      enName:"Alif",
      shape:ALIF,
      dots:[]
    },

    {
      char:"ب",
      arName:"باء",
      enName:"Ba",
      shape:BOWL,
      dots:[{x:160,y:215}]
    },

    {
      char:"ت",
      arName:"تاء",
      enName:"Ta",
      shape:BOWL,
      dots:[
        {x:145,y:105},
        {x:175,y:105}
      ]
    },

    {
      char:"ث",
      arName:"ثاء",
      enName:"Tha",
      shape:BOWL,
      dots:[
        {x:145,y:105},
        {x:160,y:90},
        {x:175,y:105}
      ]
    },

    {
      char:"ج",
      arName:"جيم",
      enName:"Jeem",
      shape:HOOK,
      dots:[{x:168,y:159}]
    },

    {
      char:"ح",
      arName:"حاء",
      enName:"Haa",
      shape:HOOK,
      dots:[]
    },

    {
      char:"خ",
      arName:"خاء",
      enName:"Khaa",
      shape:HOOK,
      dots:[{x:167,y:60}]
    },

    {
      char:"د",
      arName:"دال",
      enName:"Dal",
      shape:DAL,
      dots:[]
    },

    {
      char:"ذ",
      arName:"ذال",
      enName:"Thal",
      shape:DAL,
      dots:[{x:160,y:70}]
    },

    {
      char:"ر",
      arName:"راء",
      enName:"Ra",
      shape:RA,
      dots:[]
    },

    {
      char:"ز",
      arName:"زاي",
      enName:"Zay",
      shape:RA,
      dots:[{x:182,y:70}]
    },

    {
      char:"س",
      arName:"سين",
      enName:"Seen",
      shape:SEEN,
      dots:[]
    },

    {
      char:"ش",
      arName:"شين",
      enName:"Sheen",
      shape:SEEN,
      dots:[
        {x:155,y:85},
        {x:170,y:70},
        {x:185,y:85}
      ]
    },

    {
      char:"ص",
      arName:"صاد",
      enName:"Saad",
      shape:SAAD,
      dots:[]
    },

    {
      char:"ض",
      arName:"ضاد",
      enName:"Dad",
      shape:SAAD,
      dots:[{x:214,y:72}]
    },

    {
      char:"ط",
      arName:"طاء",
      enName:"Taa",
      shape:TAA,
      dots:[]
    },

    {
      char:"ظ",
      arName:"ظاء",
      enName:"Dhaa",
      shape:TAA,
      dots:[{x:215,y:113}]
    },

    {
      char:"ع",
      arName:"عين",
      enName:"Ain",
      shape:AIN,
      dots:[]
    },

    {
      char:"غ",
      arName:"غين",
      enName:"Ghain",
      shape:AIN,
      dots:[{x:179,y:65}]
    },

    {
      char:"ف",
      arName:"فاء",
      enName:"Fa",
      shape:FA,
      dots:[{x:205,y:60}]
    },

    {
      char:"ق",
      arName:"قاف",
      enName:"Qaf",
      shape:FA,
      dots:[
        {x:195,y:60},
        {x:218,y:60}
      ]
    },

    {
      char:"ك",
      arName:"كاف",
      enName:"Kaf",
      shape:KAF,
      dots:[],
      subShapes:[
        KAF_BODY,
        KAF_INNER
      ]
    },

    {
      char:"ل",
      arName:"لام",
      enName:"Lam",
      shape:LAM,
      dots:[]
    },

    {
      char:"م",
      arName:"ميم",
      enName:"Meem",
      shape:MEEM,
      dots:[]
    },

    {
      char:"ن",
      arName:"نون",
      enName:"Nun",
      shape:BOWL,
      dots:[{x:160,y:105}]
    },

    {
      char:"هـ",
      arName:"هاء",
      enName:"Ha",
      shape:HA,
      dots:[]
    },

    {
      char:"و",
      arName:"واو",
      enName:"Waw",
      shape:WAW,
      dots:[]
    },

    {
      char:"ي",
      arName:"ياء",
      enName:"Ya",
      shape:YAA,
      dots:[
        {x:145,y:225},
        {x:175,y:225}
      ]
    }

  ];


  const MEEM_ALT_GUIDE =
    buildGuide(MEEM_ALT,7);


  const LETTERS =
    RAW_LETTERS.map(l=>({

      char:l.char,
      arName:l.arName,
      enName:l.enName,

      guideDots:
        buildGuide(
          l.shape,
          7
        ),

      fathahGuideDots:
        buildGuide(
          FATHAH,
          7
        ),

      diacriticDots:
        l.dots.slice(),

      altGuideDots:
        l.shape === MEEM
          ? MEEM_ALT_GUIDE
          : null,

      subGuideDots:
        l.subShapes
          ? l.subShapes.map(
              s=>buildGuide(s,7)
            )
          : null

    }));


  /* =========================================================
     AUDIO
  ========================================================= */
  return LETTERS;
};

STROKE_BUILDERS.kesrah = function() {
const BOWL = [

    {
      p0:{x:245,y:65},
      p1:{x:245,y:85},
      p2:{x:245,y:105}
    },

    {
      p0:{x:245,y:105},
      p1:{x:245,y:145},
      p2:{x:205,y:150}
    },

    {
      p0:{x:205,y:150},
      p1:{x:160,y:155},
      p2:{x:115,y:150}
    },

    {
      p0:{x:115,y:150},
      p1:{x:75,y:145},
      p2:{x:75,y:105}
    },

    {
      p0:{x:75,y:105},
      p1:{x:75,y:85},
      p2:{x:75,y:65}
    }

  ];


const HOOK = [
  {
    p0: { x: 136, y: 62 },
    p1: { x: 166, y: 57 },
    p2: { x: 204, y: 66 }
  },
  {
    p0: { x: 204, y: 66 },
    p1: { x: 192, y: 69 },
    p2: { x: 181, y: 74 }
  },
  {
    p0: { x: 181, y: 74 },
    p1: { x: 159, y: 87 },
    p2: { x: 138, y: 111 }
  },
  {
    p0: { x: 138, y: 111 },
    p1: { x: 121, y: 141 },
    p2: { x: 147, y: 164 }
  },
  {
    p0: { x: 147, y: 164 },
    p1: { x: 174, y: 175 },
    p2: { x: 207, y: 156 }
  }
];


  const DAL = [

    {
      p0:{x:165,y:75},
      p1:{x:205,y:110},
      p2:{x:200,y:165}
    },

    {
      p0:{x:200,y:165},
      p1:{x:165,y:175},
      p2:{x:135,y:165}
    }

  ];


  const RA = [

    {
      p0:{x:190,y:70},
      p1:{x:215,y:110},
      p2:{x:200,y:150}
    },

    {
      p0:{x:200,y:150},
      p1:{x:175,y:185},
      p2:{x:120,y:180}
    }

  ];


const SEEN = [
  {
    p0: { x: 216, y: 69 },
    p1: { x: 216, y: 99 },
    p2: { x: 216, y: 129 }
  },
  {
    p0: { x: 216, y: 129 },
    p1: { x: 201, y: 148 },
    p2: { x: 186, y: 129 }
  },
  {
    p0: { x: 186, y: 129 },
    p1: { x: 186, y: 114 },
    p2: { x: 186, y: 99 }
  },
  {
    p0: { x: 186, y: 129 },
    p1: { x: 171, y: 148 },
    p2: { x: 156, y: 129 }
  },
  {
    p0: { x: 156, y: 129 },
    p1: { x: 156, y: 114 },
    p2: { x: 156, y: 99 }
  },
  {
    p0: { x: 156, y: 129 },
    p1: { x: 156, y: 181 },
    p2: { x: 118, y: 181 }
  },
  {
    p0: { x: 118, y: 181 },
    p1: { x: 100, y: 181 },
    p2: { x: 100, y: 125 }
  }
];


  const SAAD = [

    {
      p0:{x:180,y:120},
      p1:{x:200,y:50},
      p2:{x:260,y:80}
    },

    {
      p0:{x:260,y:80},
      p1:{x:270,y:120},
      p2:{x:180,y:120}
    },

    {
      p0:{x:180,y:120},
      p1:{x:160,y:120},
      p2:{x:155,y:95}
    },

    {
      p0:{x:155,y:95},
      p1:{x:155,y:190},
      p2:{x:105,y:190}
    },

    {
      p0:{x:105,y:190},
      p1:{x:75,y:190},
      p2:{x:75,y:115}
    }

  ];


const TAA = [
  {
    p0: { x: 166, y: 46 },
    p1: { x: 166, y: 114 },
    p2: { x: 166, y: 181 }
  },
  {
    p0: { x: 166, y: 181 },
    p1: { x: 181, y: 106 },
    p2: { x: 249, y: 136 }
  },
  {
    p0: { x: 249, y: 136 },
    p1: { x: 256, y: 181 },
    p2: { x: 114, y: 181 }
  }
];


const AIN = [
  {
    p0: { x: 195, y: 73 },
    p1: { x: 147, y: 73 },
    p2: { x: 147, y: 110 }
  },
  {
    p0: { x: 147, y: 110 },
    p1: { x: 147, y: 124 },
    p2: { x: 198, y: 113 }
  },
  {
    p0: { x: 198, y: 113 },
    p1: { x: 135, y: 130 },
    p2: { x: 135, y: 167 }
  },
  {
    p0: { x: 135, y: 167 },
    p1: { x: 135, y: 192 },
    p2: { x: 214, y: 178 }
  }
];


  const FA = [

    {
      p0:{x:225,y:140},
      p1:{x:175,y:90},
      p2:{x:220,y:70}
    },

    {
      p0:{x:220,y:70},
      p1:{x:245,y:90},
      p2:{x:235,y:125}
    },

    {
      p0:{x:235,y:125},
      p1:{x:200,y:170},
      p2:{x:110,y:170}
    },

    {
      p0:{x:110,y:170},
      p1:{x:80,y:170},
      p2:{x:80,y:125}
    }

  ];


  const KAF_BODY = [

    {
      p0:{x:230,y:25},
      p1:{x:230,y:105},
      p2:{x:230,y:160}
    },

    {
      p0:{x:230,y:160},
      p1:{x:200,y:190},
      p2:{x:120,y:190}
    },

    {
      p0:{x:120,y:190},
      p1:{x:90,y:190},
      p2:{x:90,y:140}
    }

  ];


  const KAF_INNER = [

    {
      p0:{x:180,y:80},
      p1:{x:150,y:65},
      p2:{x:145,y:100}
    },

    {
      p0:{x:145,y:100},
      p1:{x:150,y:115},
      p2:{x:175,y:112}
    },

    {
      p0:{x:175,y:112},
      p1:{x:155,y:132},
      p2:{x:135,y:138}
    }

  ];


  const KAF = [
    ...KAF_BODY,
    ...KAF_INNER
  ];


  const LAM = [

    {
      p0:{x:195,y:40},
      p2:{x:195,y:120}
    },

    {
      p0:{x:195,y:120},
      p1:{x:185,y:165},
      p2:{x:140,y:150}
    }

  ];


  const MEEM = [

    {
      p0:{x:155,y:90},
      p1:{x:150,y:45},
      p2:{x:175,y:38}
    },

    {
      p0:{x:175,y:38},
      p1:{x:195,y:40},
      p2:{x:195,y:90}
    },

    {
      p0:{x:195,y:90},
      p1:{x:175,y:90},
      p2:{x:155,y:90}
    },

    {
      p0:{x:155,y:90},
      p1:{x:130,y:105},
      p2:{x:130,y:130}
    },

    {
      p0:{x:130,y:130},
      p1:{x:135,y:165},
      p2:{x:150,y:195}
    }

  ];


  const MEEM_ALT = [

    {
      p0:{x:155,y:70},
      p1:{x:175,y:70},
      p2:{x:195,y:70}
    },

    {
      p0:{x:195,y:70},
      p1:{x:195,y:20},
      p2:{x:175,y:18}
    },

    {
      p0:{x:175,y:18},
      p1:{x:150,y:25},
      p2:{x:155,y:70}
    },

    {
      p0:{x:155,y:70},
      p1:{x:130,y:85},
      p2:{x:130,y:110}
    },

    {
      p0:{x:130,y:110},
      p1:{x:135,y:145},
      p2:{x:150,y:175}
    }

  ];


  const HA = [

    {
      p0:{x:165,y:70},
      p1:{x:205,y:75},
      p2:{x:220,y:115}
    },

    {
      p0:{x:220,y:115},
      p1:{x:205,y:140},
      p2:{x:165,y:130}
    },

    {
      p0:{x:165,y:130},
      p1:{x:145,y:105},
      p2:{x:160,y:80}
    },

    {
      p0:{x:160,y:80},
      p1:{x:180,y:80},
      p2:{x:175,y:110}
    },

    {
      p0:{x:175,y:110},
      p1:{x:155,y:135},
      p2:{x:120,y:150}
    },

    {
      p0:{x:120,y:150},
      p1:{x:95,y:160},
      p2:{x:75,y:165}
    }

  ];

const WAW = [
  {
    p0: { x: 201, y: 95 },
    p1: { x: 175, y: 98 },
    p2: { x: 148, y: 95 }
  },
  {
    p0: { x: 148, y: 95 },
    p1: { x: 137, y: 42 },
    p2: { x: 171, y: 38 }
  },
  {
    p0: { x: 171, y: 38 },
    p1: { x: 201, y: 42 },
    p2: { x: 201, y: 95 }
  },
  {
    p0: { x: 201, y: 95 },
    p1: { x: 201, y: 143 },
    p2: { x: 175, y: 162 }
  },
  {
    p0: { x: 175, y: 162 },
    p1: { x: 148, y: 177 },
    p2: { x: 115, y: 177 }
  }
];


const YAA = [
  {
    p0: { x: 216, y: 20 },
    p1: { x: 224, y: 13 },
    p2: { x: 190, y: 16 }
  },
  {
    p0: { x: 190, y: 16 },
    p1: { x: 156, y: 31 },
    p2: { x: 156, y: 65 }
  },
  {
    p0: { x: 156, y: 65 },
    p1: { x: 164, y: 91 },
    p2: { x: 213, y: 88 }
  },
  {
    p0: { x: 213, y: 88 },
    p1: { x: 205, y: 148 },
    p2: { x: 126, y: 133 }
  },
  {
    p0: { x: 126, y: 133 },
    p1: { x: 96, y: 118 },
    p2: { x: 96, y: 79 }
  }
];


  const KASRAH = [
    {
      p0: { x: 195, y: 205 },
      p2: { x: 125, y: 225 }
    }
  ];


const ALIF = [
  {
    p0: { x: 160, y: 35 },
    p2: { x: 160, y: 160 }
  }
];


  /* =========================================================
     LETTER DATA
  ========================================================= */

  const RAW_LETTERS = [

    {
      char:"ا",
      arName:"ألف",
      enName:"Alif",
      shape:ALIF,
      dots:[]
    },

    {
      char:"ب",
      arName:"باء",
      enName:"Ba",
      shape:BOWL,
      dots:[{x:160,y:185}]
    },

    {
      char:"ت",
      arName:"تاء",
      enName:"Ta",
      shape:BOWL,
      dots:[
        {x:145,y:75},
        {x:175,y:75}
      ]
    },

    {
      char:"ث",
      arName:"ثاء",
      enName:"Tha",
      shape:BOWL,
      dots:[
        {x:145,y:75},
        {x:160,y:60},
        {x:175,y:75}
      ]
    },

    {
      char:"ج",
      arName:"جيم",
      enName:"Jeem",
      shape:HOOK,
      dots:[{x:168,y:129}]
    },

    {
      char:"ح",
      arName:"حاء",
      enName:"Haa",
      shape:HOOK,
      dots:[]
    },

    {
      char:"خ",
      arName:"خاء",
      enName:"Khaa",
      shape:HOOK,
      dots:[{x:167,y:30}]
    },

    {
      char:"د",
      arName:"دال",
      enName:"Dal",
      shape:DAL,
      dots:[]
    },

    {
      char:"ذ",
      arName:"ذال",
      enName:"Thal",
      shape:DAL,
      dots:[{x:160,y:40}]
    },

    {
      char:"ر",
      arName:"راء",
      enName:"Ra",
      shape:RA,
      dots:[]
    },

    {
      char:"ز",
      arName:"زاي",
      enName:"Zay",
      shape:RA,
      dots:[{x:182,y:40}]
    },

    {
      char:"س",
      arName:"سين",
      enName:"Seen",
      shape:SEEN,
      dots:[]
    },

    {
      char:"ش",
      arName:"شين",
      enName:"Sheen",
      shape:SEEN,
      dots:[
        {x:155,y:55},
        {x:170,y:40},
        {x:185,y:55}
      ]
    },

    {
      char:"ص",
      arName:"صاد",
      enName:"Saad",
      shape:SAAD,
      dots:[]
    },

    {
      char:"ض",
      arName:"ضاد",
      enName:"Dad",
      shape:SAAD,
      dots:[{x:214,y:42}]
    },

    {
      char:"ط",
      arName:"طاء",
      enName:"Taa",
      shape:TAA,
      dots:[]
    },

    {
      char:"ظ",
      arName:"ظاء",
      enName:"Dhaa",
      shape:TAA,
      dots:[{x:215,y:83}]
    },

    {
      char:"ع",
      arName:"عين",
      enName:"Ain",
      shape:AIN,
      dots:[]
    },

    {
      char:"غ",
      arName:"غين",
      enName:"Ghain",
      shape:AIN,
      dots:[{x:179,y:35}]
    },

    {
      char:"ف",
      arName:"فاء",
      enName:"Fa",
      shape:FA,
      dots:[{x:205,y:30}]
    },

    {
      char:"ق",
      arName:"قاف",
      enName:"Qaf",
      shape:FA,
      dots:[
        {x:195,y:30},
        {x:218,y:30}
      ]
    },

    {
      char:"ك",
      arName:"كاف",
      enName:"Kaf",
      shape:KAF,
      dots:[],
      subShapes:[
        KAF_BODY,
        KAF_INNER
      ]
    },

    {
      char:"ل",
      arName:"لام",
      enName:"Lam",
      shape:LAM,
      dots:[]
    },

    {
      char:"م",
      arName:"ميم",
      enName:"Meem",
      shape:MEEM,
      dots:[]
    },

    {
      char:"ن",
      arName:"نون",
      enName:"Nun",
      shape:BOWL,
      dots:[{x:160,y:75}]
    },

    {
      char:"هـ",
      arName:"هاء",
      enName:"Ha",
      shape:HA,
      dots:[]
    },

    {
      char:"و",
      arName:"واو",
      enName:"Waw",
      shape:WAW,
      dots:[]
    },

    {
      char:"ي",
      arName:"ياء",
      enName:"Ya",
      shape:YAA,
      dots:[
        {x:145,y:175},
        {x:175,y:175}
      ]
    }

  ];


  const MEEM_ALT_GUIDE =
    buildGuide(MEEM_ALT,7);


  const LETTERS =
    RAW_LETTERS.map(l=>({

      char:l.char,
      arName:l.arName,
      enName:l.enName,

      guideDots:
        buildGuide(
          l.shape,
          7
        ),

      fathahGuideDots:
        buildGuide(
          KASRAH,
          7
        ),

      diacriticDots:
        l.dots.slice(),

      altGuideDots:
        l.shape === MEEM
          ? MEEM_ALT_GUIDE
          : null,

      subGuideDots:
        l.subShapes
          ? l.subShapes.map(
              s=>buildGuide(s,7)
            )
          : null

    }));


  /* =========================================================
     AUDIO
  ========================================================= */
  return LETTERS;
};

STROKE_BUILDERS.dammah = function() {
const BOWL = [

    {
      p0:{x:245,y:95},
      p1:{x:245,y:115},
      p2:{x:245,y:135}
    },

    {
      p0:{x:245,y:135},
      p1:{x:245,y:175},
      p2:{x:205,y:180}
    },

    {
      p0:{x:205,y:180},
      p1:{x:160,y:185},
      p2:{x:115,y:180}
    },

    {
      p0:{x:115,y:180},
      p1:{x:75,y:175},
      p2:{x:75,y:135}
    },

    {
      p0:{x:75,y:135},
      p1:{x:75,y:115},
      p2:{x:75,y:95}
    }

  ];


const HOOK = [
  {
    p0: { x: 136, y: 92 },
    p1: { x: 166, y: 87 },
    p2: { x: 204, y: 96 }
  },
  {
    p0: { x: 204, y: 96 },
    p1: { x: 192, y: 99 },
    p2: { x: 181, y: 104 }
  },
  {
    p0: { x: 181, y: 104 },
    p1: { x: 159, y: 117 },
    p2: { x: 138, y: 141 }
  },
  {
    p0: { x: 138, y: 141 },
    p1: { x: 121, y: 171 },
    p2: { x: 147, y: 194 }
  },
  {
    p0: { x: 147, y: 194 },
    p1: { x: 174, y: 205 },
    p2: { x: 207, y: 186 }
  }
];


  const DAL = [

    {
      p0:{x:165,y:105},
      p1:{x:205,y:140},
      p2:{x:200,y:195}
    },

    {
      p0:{x:200,y:195},
      p1:{x:165,y:205},
      p2:{x:135,y:195}
    }

  ];


  const RA = [

    {
      p0:{x:190,y:100},
      p1:{x:215,y:140},
      p2:{x:200,y:180}
    },

    {
      p0:{x:200,y:180},
      p1:{x:175,y:215},
      p2:{x:120,y:210}
    }

  ];


const SEEN = [
  {
    p0: { x: 216, y: 99 },
    p1: { x: 216, y: 129 },
    p2: { x: 216, y: 159 }
  },
  {
    p0: { x: 216, y: 159 },
    p1: { x: 201, y: 178 },
    p2: { x: 186, y: 159 }
  },
  {
    p0: { x: 186, y: 159 },
    p1: { x: 186, y: 144 },
    p2: { x: 186, y: 129 }
  },
  {
    p0: { x: 186, y: 159 },
    p1: { x: 171, y: 178 },
    p2: { x: 156, y: 159 }
  },
  {
    p0: { x: 156, y: 159 },
    p1: { x: 156, y: 144 },
    p2: { x: 156, y: 129 }
  },
  {
    p0: { x: 156, y: 159 },
    p1: { x: 156, y: 211 },
    p2: { x: 118, y: 211 }
  },
  {
    p0: { x: 118, y: 211 },
    p1: { x: 100, y: 211 },
    p2: { x: 100, y: 155 }
  }
];


  const SAAD = [

    {
      p0:{x:180,y:150},
      p1:{x:200,y:80},
      p2:{x:260,y:110}
    },

    {
      p0:{x:260,y:110},
      p1:{x:270,y:150},
      p2:{x:180,y:150}
    },

    {
      p0:{x:180,y:150},
      p1:{x:160,y:150},
      p2:{x:155,y:125}
    },

    {
      p0:{x:155,y:125},
      p1:{x:155,y:220},
      p2:{x:105,y:220}
    },

    {
      p0:{x:105,y:220},
      p1:{x:75,y:220},
      p2:{x:75,y:145}
    }

  ];


const TAA = [
  {
    p0: { x: 166, y: 76 },
    p1: { x: 166, y: 144 },
    p2: { x: 166, y: 211 }
  },
  {
    p0: { x: 166, y: 211 },
    p1: { x: 181, y: 136 },
    p2: { x: 249, y: 166 }
  },
  {
    p0: { x: 249, y: 166 },
    p1: { x: 256, y: 211 },
    p2: { x: 114, y: 211 }
  }
];


const AIN = [
  {
    p0: { x: 195, y: 103 },
    p1: { x: 147, y: 103 },
    p2: { x: 147, y: 140 }
  },
  {
    p0: { x: 147, y: 140 },
    p1: { x: 147, y: 154 },
    p2: { x: 198, y: 143 }
  },
  {
    p0: { x: 198, y: 143 },
    p1: { x: 135, y: 160 },
    p2: { x: 135, y: 197 }
  },
  {
    p0: { x: 135, y: 197 },
    p1: { x: 135, y: 222 },
    p2: { x: 214, y: 208 }
  }
];


  const FA = [

    {
      p0:{x:225,y:170},
      p1:{x:175,y:120},
      p2:{x:220,y:100}
    },

    {
      p0:{x:220,y:100},
      p1:{x:245,y:120},
      p2:{x:235,y:155}
    },

    {
      p0:{x:235,y:155},
      p1:{x:200,y:200},
      p2:{x:110,y:200}
    },

    {
      p0:{x:110,y:200},
      p1:{x:80,y:200},
      p2:{x:80,y:155}
    }

  ];


  const KAF_BODY = [

    {
      p0:{x:230,y:55},
      p1:{x:230,y:135},
      p2:{x:230,y:190}
    },

    {
      p0:{x:230,y:190},
      p1:{x:200,y:220},
      p2:{x:120,y:220}
    },

    {
      p0:{x:120,y:220},
      p1:{x:90,y:220},
      p2:{x:90,y:170}
    }

  ];


  const KAF_INNER = [

    {
      p0:{x:180,y:110},
      p1:{x:150,y:95},
      p2:{x:145,y:130}
    },

    {
      p0:{x:145,y:130},
      p1:{x:150,y:145},
      p2:{x:175,y:142}
    },

    {
      p0:{x:175,y:142},
      p1:{x:155,y:162},
      p2:{x:135,y:168}
    }

  ];


  const KAF = [
    ...KAF_BODY,
    ...KAF_INNER
  ];


  const LAM = [

    {
      p0:{x:195,y:70},
      p2:{x:195,y:150}
    },

    {
      p0:{x:195,y:150},
      p1:{x:185,y:195},
      p2:{x:140,y:180}
    }

  ];


  const MEEM = [

    {
      p0:{x:155,y:120},
      p1:{x:150,y:75},
      p2:{x:175,y:68}
    },

    {
      p0:{x:175,y:68},
      p1:{x:195,y:70},
      p2:{x:195,y:120}
    },

    {
      p0:{x:195,y:120},
      p1:{x:175,y:120},
      p2:{x:155,y:120}
    },

    {
      p0:{x:155,y:120},
      p1:{x:130,y:135},
      p2:{x:130,y:160}
    },

    {
      p0:{x:130,y:160},
      p1:{x:135,y:195},
      p2:{x:150,y:225}
    }

  ];


  const MEEM_ALT = [

    {
      p0:{x:155,y:100},
      p1:{x:175,y:100},
      p2:{x:195,y:100}
    },

    {
      p0:{x:195,y:100},
      p1:{x:195,y:50},
      p2:{x:175,y:48}
    },

    {
      p0:{x:175,y:48},
      p1:{x:150,y:55},
      p2:{x:155,y:100}
    },

    {
      p0:{x:155,y:100},
      p1:{x:130,y:115},
      p2:{x:130,y:140}
    },

    {
      p0:{x:130,y:140},
      p1:{x:135,y:175},
      p2:{x:150,y:205}
    }

  ];


  const HA = [

    {
      p0:{x:165,y:100},
      p1:{x:205,y:105},
      p2:{x:220,y:145}
    },

    {
      p0:{x:220,y:145},
      p1:{x:205,y:170},
      p2:{x:165,y:160}
    },

    {
      p0:{x:165,y:160},
      p1:{x:145,y:135},
      p2:{x:160,y:110}
    },

    {
      p0:{x:160,y:110},
      p1:{x:180,y:110},
      p2:{x:175,y:140}
    },

    {
      p0:{x:175,y:140},
      p1:{x:155,y:165},
      p2:{x:120,y:180}
    },

    {
      p0:{x:120,y:180},
      p1:{x:95,y:190},
      p2:{x:75,y:195}
    }

  ];

const WAW = [
  {
    p0: { x: 201, y: 125 },
    p1: { x: 175, y: 128 },
    p2: { x: 148, y: 125 }
  },
  {
    p0: { x: 148, y: 125 },
    p1: { x: 137, y: 72 },
    p2: { x: 171, y: 68 }
  },
  {
    p0: { x: 171, y: 68 },
    p1: { x: 201, y: 72 },
    p2: { x: 201, y: 125 }
  },
  {
    p0: { x: 201, y: 125 },
    p1: { x: 201, y: 173 },
    p2: { x: 175, y: 192 }
  },
  {
    p0: { x: 175, y: 192 },
    p1: { x: 148, y: 207 },
    p2: { x: 115, y: 207 }
  }
];


const YAA = [
  {
    p0: { x: 216, y: 70 },
    p1: { x: 224, y: 63 },
    p2: { x: 190, y: 66 }
  },
  {
    p0: { x: 190, y: 66 },
    p1: { x: 156, y: 81 },
    p2: { x: 156, y: 115 }
  },
  {
    p0: { x: 156, y: 115 },
    p1: { x: 164, y: 141 },
    p2: { x: 213, y: 138 }
  },
  {
    p0: { x: 213, y: 138 },
    p1: { x: 205, y: 198 },
    p2: { x: 126, y: 183 }
  },
  {
    p0: { x: 126, y: 183 },
    p1: { x: 96, y: 168 },
    p2: { x: 96, y: 129 }
  }
];
const DAMMAH = [

  {
    p0: { x: 194, y: 35 },
    p2: { x: 171, y: 29 }
  },
{
  p0: { x: 164, y: 5 },
  p2: { x: 161, y: 25 }
},

{
  p0: { x: 170, y: 9 },
  p2: { x: 179, y: 25 }
},
  {
    p0: { x: 166, y: 30 },
    p2: { x: 137, y: 44 }
  }
];


const ALIF = [
  // Alif (vertical body)
  {
    p0: { x: 160, y: 65 },
    p2: { x: 160, y: 190 }
  }
];


  /* =========================================================
     LETTER DATA
  ========================================================= */

  const RAW_LETTERS = [

    {
      char:"ا",
      arName:"ألف",
      enName:"Alif",
      shape:ALIF,
      dots:[]
    },

    {
      char:"ب",
      arName:"باء",
      enName:"Ba",
      shape:BOWL,
      dots:[{x:160,y:215}]
    },

    {
      char:"ت",
      arName:"تاء",
      enName:"Ta",
      shape:BOWL,
      dots:[
        {x:145,y:105},
        {x:175,y:105}
      ]
    },

    {
      char:"ث",
      arName:"ثاء",
      enName:"Tha",
      shape:BOWL,
      dots:[
        {x:145,y:105},
        {x:160,y:90},
        {x:175,y:105}
      ]
    },

    {
      char:"ج",
      arName:"جيم",
      enName:"Jeem",
      shape:HOOK,
      dots:[{x:168,y:159}]
    },

    {
      char:"ح",
      arName:"حاء",
      enName:"Haa",
      shape:HOOK,
      dots:[]
    },

    {
      char:"خ",
      arName:"خاء",
      enName:"Khaa",
      shape:HOOK,
      dots:[{x:167,y:60}]
    },

    {
      char:"د",
      arName:"دال",
      enName:"Dal",
      shape:DAL,
      dots:[]
    },

    {
      char:"ذ",
      arName:"ذال",
      enName:"Thal",
      shape:DAL,
      dots:[{x:160,y:70}]
    },

    {
      char:"ر",
      arName:"راء",
      enName:"Ra",
      shape:RA,
      dots:[]
    },

    {
      char:"ز",
      arName:"زاي",
      enName:"Zay",
      shape:RA,
      dots:[{x:182,y:70}]
    },

    {
      char:"س",
      arName:"سين",
      enName:"Seen",
      shape:SEEN,
      dots:[]
    },

    {
      char:"ش",
      arName:"شين",
      enName:"Sheen",
      shape:SEEN,
      dots:[
        {x:155,y:85},
        {x:170,y:70},
        {x:185,y:85}
      ]
    },

    {
      char:"ص",
      arName:"صاد",
      enName:"Saad",
      shape:SAAD,
      dots:[]
    },

    {
      char:"ض",
      arName:"ضاد",
      enName:"Dad",
      shape:SAAD,
      dots:[{x:214,y:72}]
    },

    {
      char:"ط",
      arName:"طاء",
      enName:"Taa",
      shape:TAA,
      dots:[]
    },

    {
      char:"ظ",
      arName:"ظاء",
      enName:"Dhaa",
      shape:TAA,
      dots:[{x:215,y:113}]
    },

    {
      char:"ع",
      arName:"عين",
      enName:"Ain",
      shape:AIN,
      dots:[]
    },

    {
      char:"غ",
      arName:"غين",
      enName:"Ghain",
      shape:AIN,
      dots:[{x:179,y:65}]
    },

    {
      char:"ف",
      arName:"فاء",
      enName:"Fa",
      shape:FA,
      dots:[{x:205,y:60}]
    },

    {
      char:"ق",
      arName:"قاف",
      enName:"Qaf",
      shape:FA,
      dots:[
        {x:195,y:60},
        {x:218,y:60}
      ]
    },

    {
      char:"ك",
      arName:"كاف",
      enName:"Kaf",
      shape:KAF,
      dots:[],
      subShapes:[
        KAF_BODY,
        KAF_INNER
      ]
    },

    {
      char:"ل",
      arName:"لام",
      enName:"Lam",
      shape:LAM,
      dots:[]
    },

    {
      char:"م",
      arName:"ميم",
      enName:"Meem",
      shape:MEEM,
      dots:[]
    },

    {
      char:"ن",
      arName:"نون",
      enName:"Nun",
      shape:BOWL,
      dots:[{x:160,y:105}]
    },

    {
      char:"هـ",
      arName:"هاء",
      enName:"Ha",
      shape:HA,
      dots:[]
    },

    {
      char:"و",
      arName:"واو",
      enName:"Waw",
      shape:WAW,
      dots:[]
    },

    {
      char:"ي",
      arName:"ياء",
      enName:"Ya",
      shape:YAA,
      dots:[
        {x:145,y:225},
        {x:175,y:225}
      ]
    }

  ];


  const MEEM_ALT_GUIDE =
    buildGuide(MEEM_ALT,7);


  const LETTERS =
    RAW_LETTERS.map(l=>({

      char:l.char,
      arName:l.arName,
      enName:l.enName,

      guideDots:
        buildGuide(
          l.shape,
          7
        ),

      fathahGuideDots:
        buildGuide(
          DAMMAH,
          7
        ),

      diacriticDots:
        l.dots.slice(),

      altGuideDots:
        l.shape === MEEM
          ? MEEM_ALT_GUIDE
          : null,

      subGuideDots:
        l.subShapes
          ? l.subShapes.map(
              s=>buildGuide(s,7)
            )
          : null

    }));


  /* =========================================================
     AUDIO
  ========================================================= */
  return LETTERS;
};

STROKE_BUILDERS.sukoon = function() {
const BOWL = [

    {
      p0:{x:245,y:95},
      p1:{x:245,y:115},
      p2:{x:245,y:135}
    },

    {
      p0:{x:245,y:135},
      p1:{x:245,y:175},
      p2:{x:205,y:180}
    },

    {
      p0:{x:205,y:180},
      p1:{x:160,y:185},
      p2:{x:115,y:180}
    },

    {
      p0:{x:115,y:180},
      p1:{x:75,y:175},
      p2:{x:75,y:135}
    },

    {
      p0:{x:75,y:135},
      p1:{x:75,y:115},
      p2:{x:75,y:95}
    }

  ];


const HOOK = [
  {
    p0: { x: 136, y: 92 },
    p1: { x: 166, y: 87 },
    p2: { x: 204, y: 96 }
  },
  {
    p0: { x: 204, y: 96 },
    p1: { x: 192, y: 99 },
    p2: { x: 181, y: 104 }
  },
  {
    p0: { x: 181, y: 104 },
    p1: { x: 159, y: 117 },
    p2: { x: 138, y: 141 }
  },
  {
    p0: { x: 138, y: 141 },
    p1: { x: 121, y: 171 },
    p2: { x: 147, y: 194 }
  },
  {
    p0: { x: 147, y: 194 },
    p1: { x: 174, y: 205 },
    p2: { x: 207, y: 186 }
  }
];


  const DAL = [

    {
      p0:{x:165,y:105},
      p1:{x:205,y:140},
      p2:{x:200,y:195}
    },

    {
      p0:{x:200,y:195},
      p1:{x:165,y:205},
      p2:{x:135,y:195}
    }

  ];


  const RA = [

    {
      p0:{x:190,y:100},
      p1:{x:215,y:140},
      p2:{x:200,y:180}
    },

    {
      p0:{x:200,y:180},
      p1:{x:175,y:215},
      p2:{x:120,y:210}
    }

  ];


const SEEN = [
  {
    p0: { x: 216, y: 99 },
    p1: { x: 216, y: 129 },
    p2: { x: 216, y: 159 }
  },
  {
    p0: { x: 216, y: 159 },
    p1: { x: 201, y: 178 },
    p2: { x: 186, y: 159 }
  },
  {
    p0: { x: 186, y: 159 },
    p1: { x: 186, y: 144 },
    p2: { x: 186, y: 129 }
  },
  {
    p0: { x: 186, y: 159 },
    p1: { x: 171, y: 178 },
    p2: { x: 156, y: 159 }
  },
  {
    p0: { x: 156, y: 159 },
    p1: { x: 156, y: 144 },
    p2: { x: 156, y: 129 }
  },
  {
    p0: { x: 156, y: 159 },
    p1: { x: 156, y: 211 },
    p2: { x: 118, y: 211 }
  },
  {
    p0: { x: 118, y: 211 },
    p1: { x: 100, y: 211 },
    p2: { x: 100, y: 155 }
  }
];


  const SAAD = [

    {
      p0:{x:180,y:150},
      p1:{x:200,y:80},
      p2:{x:260,y:110}
    },

    {
      p0:{x:260,y:110},
      p1:{x:270,y:150},
      p2:{x:180,y:150}
    },

    {
      p0:{x:180,y:150},
      p1:{x:160,y:150},
      p2:{x:155,y:125}
    },

    {
      p0:{x:155,y:125},
      p1:{x:155,y:220},
      p2:{x:105,y:220}
    },

    {
      p0:{x:105,y:220},
      p1:{x:75,y:220},
      p2:{x:75,y:145}
    }

  ];


const TAA = [
  {
    p0: { x: 166, y: 76 },
    p1: { x: 166, y: 144 },
    p2: { x: 166, y: 211 }
  },
  {
    p0: { x: 166, y: 211 },
    p1: { x: 181, y: 136 },
    p2: { x: 249, y: 166 }
  },
  {
    p0: { x: 249, y: 166 },
    p1: { x: 256, y: 211 },
    p2: { x: 114, y: 211 }
  }
];


const AIN = [
  {
    p0: { x: 195, y: 103 },
    p1: { x: 147, y: 103 },
    p2: { x: 147, y: 140 }
  },
  {
    p0: { x: 147, y: 140 },
    p1: { x: 147, y: 154 },
    p2: { x: 198, y: 143 }
  },
  {
    p0: { x: 198, y: 143 },
    p1: { x: 135, y: 160 },
    p2: { x: 135, y: 197 }
  },
  {
    p0: { x: 135, y: 197 },
    p1: { x: 135, y: 222 },
    p2: { x: 214, y: 208 }
  }
];


  const FA = [

    {
      p0:{x:225,y:170},
      p1:{x:175,y:120},
      p2:{x:220,y:100}
    },

    {
      p0:{x:220,y:100},
      p1:{x:245,y:120},
      p2:{x:235,y:155}
    },

    {
      p0:{x:235,y:155},
      p1:{x:200,y:200},
      p2:{x:110,y:200}
    },

    {
      p0:{x:110,y:200},
      p1:{x:80,y:200},
      p2:{x:80,y:155}
    }

  ];


  const KAF_BODY = [

    {
      p0:{x:230,y:55},
      p1:{x:230,y:135},
      p2:{x:230,y:190}
    },

    {
      p0:{x:230,y:190},
      p1:{x:200,y:220},
      p2:{x:120,y:220}
    },

    {
      p0:{x:120,y:220},
      p1:{x:90,y:220},
      p2:{x:90,y:170}
    }

  ];


  const KAF_INNER = [

    {
      p0:{x:180,y:110},
      p1:{x:150,y:95},
      p2:{x:145,y:130}
    },

    {
      p0:{x:145,y:130},
      p1:{x:150,y:145},
      p2:{x:175,y:142}
    },

    {
      p0:{x:175,y:142},
      p1:{x:155,y:162},
      p2:{x:135,y:168}
    }

  ];


  const KAF = [
    ...KAF_BODY,
    ...KAF_INNER
  ];


  const LAM = [

    {
      p0:{x:195,y:70},
      p2:{x:195,y:150}
    },

    {
      p0:{x:195,y:150},
      p1:{x:185,y:195},
      p2:{x:140,y:180}
    }

  ];


  const MEEM = [

    {
      p0:{x:155,y:120},
      p1:{x:150,y:75},
      p2:{x:175,y:68}
    },

    {
      p0:{x:175,y:68},
      p1:{x:195,y:70},
      p2:{x:195,y:120}
    },

    {
      p0:{x:195,y:120},
      p1:{x:175,y:120},
      p2:{x:155,y:120}
    },

    {
      p0:{x:155,y:120},
      p1:{x:130,y:135},
      p2:{x:130,y:160}
    },

    {
      p0:{x:130,y:160},
      p1:{x:135,y:195},
      p2:{x:150,y:225}
    }

  ];


  const MEEM_ALT = [

    {
      p0:{x:155,y:100},
      p1:{x:175,y:100},
      p2:{x:195,y:100}
    },

    {
      p0:{x:195,y:100},
      p1:{x:195,y:50},
      p2:{x:175,y:48}
    },

    {
      p0:{x:175,y:48},
      p1:{x:150,y:55},
      p2:{x:155,y:100}
    },

    {
      p0:{x:155,y:100},
      p1:{x:130,y:115},
      p2:{x:130,y:140}
    },

    {
      p0:{x:130,y:140},
      p1:{x:135,y:175},
      p2:{x:150,y:205}
    }

  ];


  const HA = [

    {
      p0:{x:165,y:100},
      p1:{x:205,y:105},
      p2:{x:220,y:145}
    },

    {
      p0:{x:220,y:145},
      p1:{x:205,y:170},
      p2:{x:165,y:160}
    },

    {
      p0:{x:165,y:160},
      p1:{x:145,y:135},
      p2:{x:160,y:110}
    },

    {
      p0:{x:160,y:110},
      p1:{x:180,y:110},
      p2:{x:175,y:140}
    },

    {
      p0:{x:175,y:140},
      p1:{x:155,y:165},
      p2:{x:120,y:180}
    },

    {
      p0:{x:120,y:180},
      p1:{x:95,y:190},
      p2:{x:75,y:195}
    }

  ];

const WAW = [
  {
    p0: { x: 201, y: 125 },
    p1: { x: 175, y: 128 },
    p2: { x: 148, y: 125 }
  },
  {
    p0: { x: 148, y: 125 },
    p1: { x: 137, y: 72 },
    p2: { x: 171, y: 68 }
  },
  {
    p0: { x: 171, y: 68 },
    p1: { x: 201, y: 72 },
    p2: { x: 201, y: 125 }
  },
  {
    p0: { x: 201, y: 125 },
    p1: { x: 201, y: 173 },
    p2: { x: 175, y: 192 }
  },
  {
    p0: { x: 175, y: 192 },
    p1: { x: 148, y: 207 },
    p2: { x: 115, y: 207 }
  }
];


const YAA = [
  {
    p0: { x: 216, y: 70 },
    p1: { x: 224, y: 63 },
    p2: { x: 190, y: 66 }
  },
  {
    p0: { x: 190, y: 66 },
    p1: { x: 156, y: 81 },
    p2: { x: 156, y: 115 }
  },
  {
    p0: { x: 156, y: 115 },
    p1: { x: 164, y: 141 },
    p2: { x: 213, y: 138 }
  },
  {
    p0: { x: 213, y: 138 },
    p1: { x: 205, y: 198 },
    p2: { x: 126, y: 183 }
  },
  {
    p0: { x: 126, y: 183 },
    p1: { x: 96, y: 168 },
    p2: { x: 96, y: 129 }
  }
];
const SUKOON = [
  {
    p0: { x: 165, y: 8 },
    p1: { x: 182, y: 8 },
    p2: { x: 182, y: 20 }
  },
  {
    p0: { x: 182, y: 20 },
    p1: { x: 182, y: 32 },
    p2: { x: 165, y: 32 }
  },
  {
    p0: { x: 165, y: 32 },
    p1: { x: 148, y: 32 },
    p2: { x: 148, y: 20 }
  },
  {
    p0: { x: 148, y: 20 },
    p1: { x: 148, y: 8 },
    p2: { x: 165, y: 8 }
  }
];


const ALIF_TOP = [
  {
    p0: { x: 168, y: 63 },
    p1: { x: 153, y: 55 },
    p2: { x: 150, y: 73 }
  },
  {
    p0: { x: 150, y: 73 },
    p1: { x: 153, y: 80 },
    p2: { x: 165, y: 79 }
  },
  {
    p0: { x: 165, y: 79 },
    p1: { x: 155, y: 89 },
    p2: { x: 145, y: 92 }
  }
];

const ALIF_BODY = [
  {
    p0: { x: 160, y: 115 },
    p2: { x: 160, y: 200 }
  }
];

const ALIF = [
  ...ALIF_TOP,
  ...ALIF_BODY
];


  /* =========================================================
     LETTER DATA
  ========================================================= */

  const RAW_LETTERS = [

    {
      char:"ا",
      arName:"ألف",
      enName:"Alif",
      shape:ALIF,
      dots:[],
      subShapes:[
        ALIF_BODY,
        ALIF_TOP
      ]
    },

    {
      char:"ب",
      arName:"باء",
      enName:"Ba",
      shape:BOWL,
      dots:[{x:160,y:215}]
    },

    {
      char:"ت",
      arName:"تاء",
      enName:"Ta",
      shape:BOWL,
      dots:[
        {x:145,y:105},
        {x:175,y:105}
      ]
    },

    {
      char:"ث",
      arName:"ثاء",
      enName:"Tha",
      shape:BOWL,
      dots:[
        {x:145,y:105},
        {x:160,y:90},
        {x:175,y:105}
      ]
    },

    {
      char:"ج",
      arName:"جيم",
      enName:"Jeem",
      shape:HOOK,
      dots:[{x:168,y:159}]
    },

    {
      char:"ح",
      arName:"حاء",
      enName:"Haa",
      shape:HOOK,
      dots:[]
    },

    {
      char:"خ",
      arName:"خاء",
      enName:"Khaa",
      shape:HOOK,
      dots:[{x:167,y:60}]
    },

    {
      char:"د",
      arName:"دال",
      enName:"Dal",
      shape:DAL,
      dots:[]
    },

    {
      char:"ذ",
      arName:"ذال",
      enName:"Thal",
      shape:DAL,
      dots:[{x:160,y:70}]
    },

    {
      char:"ر",
      arName:"راء",
      enName:"Ra",
      shape:RA,
      dots:[]
    },

    {
      char:"ز",
      arName:"زاي",
      enName:"Zay",
      shape:RA,
      dots:[{x:182,y:70}]
    },

    {
      char:"س",
      arName:"سين",
      enName:"Seen",
      shape:SEEN,
      dots:[]
    },

    {
      char:"ش",
      arName:"شين",
      enName:"Sheen",
      shape:SEEN,
      dots:[
        {x:155,y:85},
        {x:170,y:70},
        {x:185,y:85}
      ]
    },

    {
      char:"ص",
      arName:"صاد",
      enName:"Saad",
      shape:SAAD,
      dots:[]
    },

    {
      char:"ض",
      arName:"ضاد",
      enName:"Dad",
      shape:SAAD,
      dots:[{x:214,y:72}]
    },

    {
      char:"ط",
      arName:"طاء",
      enName:"Taa",
      shape:TAA,
      dots:[]
    },

    {
      char:"ظ",
      arName:"ظاء",
      enName:"Dhaa",
      shape:TAA,
      dots:[{x:215,y:113}]
    },

    {
      char:"ع",
      arName:"عين",
      enName:"Ain",
      shape:AIN,
      dots:[]
    },

    {
      char:"غ",
      arName:"غين",
      enName:"Ghain",
      shape:AIN,
      dots:[{x:179,y:65}]
    },

    {
      char:"ف",
      arName:"فاء",
      enName:"Fa",
      shape:FA,
      dots:[{x:205,y:60}]
    },

    {
      char:"ق",
      arName:"قاف",
      enName:"Qaf",
      shape:FA,
      dots:[
        {x:195,y:60},
        {x:218,y:60}
      ]
    },

    {
      char:"ك",
      arName:"كاف",
      enName:"Kaf",
      shape:KAF,
      dots:[],
      subShapes:[
        KAF_BODY,
        KAF_INNER
      ]
    },

    {
      char:"ل",
      arName:"لام",
      enName:"Lam",
      shape:LAM,
      dots:[]
    },

    {
      char:"م",
      arName:"ميم",
      enName:"Meem",
      shape:MEEM,
      dots:[]
    },

    {
      char:"ن",
      arName:"نون",
      enName:"Nun",
      shape:BOWL,
      dots:[{x:160,y:105}]
    },

    {
      char:"هـ",
      arName:"هاء",
      enName:"Ha",
      shape:HA,
      dots:[]
    },

    {
      char:"و",
      arName:"واو",
      enName:"Waw",
      shape:WAW,
      dots:[]
    },

    {
      char:"ي",
      arName:"ياء",
      enName:"Ya",
      shape:YAA,
      dots:[
        {x:145,y:225},
        {x:175,y:225}
      ]
    }

  ];


  const MEEM_ALT_GUIDE =
    buildGuide(MEEM_ALT,7);


  const LETTERS =
    RAW_LETTERS.map(l=>({

      char:l.char,
      arName:l.arName,
      enName:l.enName,

      guideDots:
        buildGuide(
          l.shape,
          7
        ),

      sukoonGuideDots:
        buildGuide(
          SUKOON,
          7
        ),

      diacriticDots:
        l.dots.slice(),

      altGuideDots:
        l.shape === MEEM
          ? MEEM_ALT_GUIDE
          : null,

      subGuideDots:
        l.subShapes
          ? l.subShapes.map(
              s=>buildGuide(s,7)
            )
          : null

    }));


  /* =========================================================
     AUDIO
  ========================================================= */
  return LETTERS;
};

export function getTracingLetters(mode) {
  const builder = STROKE_BUILDERS[mode] || STROKE_BUILDERS.plain;
  const list = builder();
  return list.map((item) => ({
    ...item,
    harakatGuideDots: item.fathahGuideDots || item.sukoonGuideDots || []
  }));
}
