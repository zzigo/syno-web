// Generated from library/**/instrument.json by scripts/sync-library.mjs.
export const LIBRARY_INSTRUMENTS = [
  {
    "id": "piano",
    "name": "piano",
    "aliases": [
      "pno"
    ],
    "catalogue": "04",
    "kind": "sample",
    "manifest": "/library/orchestral/04-keyboard/piano/instrument.json",
    "defaultBank": "piano",
    "defaultVolume": 3,
    "defaultFacets": {},
    "facets": {},
    "layerAnchors": {},
    "dynamics": {
      "ppp": 1,
      "pp": 2,
      "p": 3,
      "mp": 4,
      "mf": 5,
      "f": 6,
      "ff": 7,
      "fff": 8,
      "ffff": 9
    },
    "banks": {
      "piano": {}
    }
  },
  {
    "id": "choir",
    "name": "choir",
    "aliases": [
      "cho"
    ],
    "catalogue": "10",
    "kind": "sample",
    "manifest": "/library/orchestral/10-vocal/choir/instrument.json",
    "defaultBank": "choir",
    "defaultVolume": 6,
    "defaultFacets": {
      "voice": "male",
      "vowel": "ah",
      "layer": "f"
    },
    "facets": {
      "voice": [
        "male",
        "female"
      ],
      "vowel": [
        "ah",
        "eh",
        "ee",
        "ih",
        "oh",
        "oo",
        "uh",
        "mm"
      ]
    },
    "layerAnchors": {
      "p": 3,
      "f": 6,
      "n": 6
    },
    "dynamics": {
      "ppp": 1,
      "pp": 2,
      "p": 3,
      "mp": 4,
      "mf": 5,
      "f": 6,
      "ff": 7,
      "fff": 8,
      "ffff": 9
    },
    "banks": {
      "choir_f_ah": {
        "voice": "female",
        "vowel": "ah",
        "layer": "n"
      },
      "choir_f_oh": {
        "voice": "female",
        "vowel": "oh",
        "layer": "n"
      },
      "choir_f_oo": {
        "voice": "female",
        "vowel": "oo",
        "layer": "n"
      },
      "choir_m_ah_f": {
        "voice": "male",
        "vowel": "ah",
        "layer": "f"
      },
      "choir_m_ah_p": {
        "voice": "male",
        "vowel": "ah",
        "layer": "p"
      },
      "choir_m_ee_f": {
        "voice": "male",
        "vowel": "ee",
        "layer": "f"
      },
      "choir_m_ee_p": {
        "voice": "male",
        "vowel": "ee",
        "layer": "p"
      },
      "choir_m_eh_f": {
        "voice": "male",
        "vowel": "eh",
        "layer": "f"
      },
      "choir_m_eh_p": {
        "voice": "male",
        "vowel": "eh",
        "layer": "p"
      },
      "choir_m_ih_f": {
        "voice": "male",
        "vowel": "ih",
        "layer": "f"
      },
      "choir_m_ih_p": {
        "voice": "male",
        "vowel": "ih",
        "layer": "p"
      },
      "choir_m_mm_p": {
        "voice": "male",
        "vowel": "mm",
        "layer": "p"
      },
      "choir_m_oh_f": {
        "voice": "male",
        "vowel": "oh",
        "layer": "f"
      },
      "choir_m_oh_p": {
        "voice": "male",
        "vowel": "oh",
        "layer": "p"
      },
      "choir_m_oo_f": {
        "voice": "male",
        "vowel": "oo",
        "layer": "f"
      },
      "choir_m_oo_p": {
        "voice": "male",
        "vowel": "oo",
        "layer": "p"
      },
      "choir_m_uh_f": {
        "voice": "male",
        "vowel": "uh",
        "layer": "f"
      },
      "choir_m_uh_p": {
        "voice": "male",
        "vowel": "uh",
        "layer": "p"
      },
      "choir": {
        "voice": "male",
        "vowel": "ah",
        "layer": "f"
      }
    }
  }
] as const;
