/** Named sample banks served from the same origin by the glip sample service.
 *  The client only knows this neutral route; the service's host stays server-side. */
const piano = '/samples/lib/piano';
const choir = '/samples/lib/choir';

export const INTERNAL_SAMPLE_LIBRARIES = [
  {name: 'piano', path: piano, sounds: ['piano']},
  {
    name: 'choir',
    path: choir,
    sounds: [
      'choir',
      'choir_f_ah', 'choir_f_oh', 'choir_f_oo',
      'choir_m_ah_f', 'choir_m_ah_p',
      'choir_m_eh_f', 'choir_m_eh_p',
      'choir_m_ee_f', 'choir_m_ee_p',
      'choir_m_ih_f', 'choir_m_ih_p',
      'choir_m_oh_f', 'choir_m_oh_p',
      'choir_m_oo_f', 'choir_m_oo_p',
      'choir_m_uh_f', 'choir_m_uh_p',
      'choir_m_mm_p',
    ],
  },
] as const;

/** Every bank name usable directly inside s[…], mapped to its manifest base. */
export const INTERNAL_SAMPLES: Readonly<Record<string,string>> = Object.fromEntries(
  INTERNAL_SAMPLE_LIBRARIES.flatMap(library => library.sounds.map(sound => [sound, library.path]))
);
