# Bass clarinet study: every sco innovation on one instrument, written pitch (in Bb, treble).
# Multiphonics three ways: M1 from the bcl catalog (src/packages/sco/techniques.ts),
# M[g#5 c6+] described by two of its pitches (the catalog finds it and draws its keymap),
# M[…] k[holes | left keys | right keys] with its own tablature, as LilyPond's woodwind-diagram.
sco[
!t MULTIPHONICS
!for bass clarinet and electronics
!paper A4 portrait
!cover none
!separation 4 9
@bcl bcl "B. Cl."

§ 4/4 3/4 5/8 =60 "fragile, airy"
bcl 0-3 M3 pp<mp "N.A." ; 3 [n4 e f# g a b]'1 mp<f
bcl 4-7 M[g#5 c6+] f>pp
bcl 7 [pc4 0 [2 4 7] 11 [9 7] 4]:n8 p<mf
bcl.el 0-4 haze "freeze M3" ; 4-9.5 curve 4:0.8 7:0.2 9.5:0.5 "filter"

§ 3/4 4/4 =52 "suspended"
bcl 0-3.46 M2 p<f "slow beating"
bcl 3.46-8.07 M[d4 a4+ f#5] k[T 1 2 3 4 5 | | f] ff>p "own tablature"
bcl.el 3.46-8.07 haze

§ 20 "free, no pulse"
bcl 0.8-8 M1 ppp<f ; 9 [n4 c d e f# g# a#]'4 mf>pp ; 14-20 M3 pp
bcl.el 0-20 curve 0:0.8 10:0.2 20:0.6 "spectral filter follows the beating"
]
