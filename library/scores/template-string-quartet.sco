# Template · string quartet, A3 portrait. Keep the frame, replace the material.
# Each staff is an alias: vn1, vn2, va, vc. A line names it and lists items in seconds.
sco[
!t STRING QUARTET
!composer Azzigotti
!year 2026
!for string quartet
!paper A3 portrait
!cover zz

@vn1 vn "Vn. I"
@vn2 vn "Vn. II"
@va va "Va."
@vc vc "Vc."

§ 40 n1 =60 "senza vibrato · flautando"
mark 0 20
| 10 20 30
vn1 0-18 note E5 <o> pp "sul tasto" ; 20-40 note F#5 o ppp
vn2 4-22 note B4 <o> pp ; 24-40 note Cn5 pp
va 8-30 note F3 p "molto sul ponticello"
vc 0-40 note C2 o ppp
below 30 "lasciar vibrare"

§ 40
mark 12
| 12 26
vn1 0-12 note G5 mp ; 12-16 wedge ^ ; 26 dot ; 28 dot ; 30 dot
vn2 0-12 note Eb5 mp ; 12-16 wedge ^ ; 27 dot ; 29 dot
va 0-26 note A3 <> #green pp "col legno tratto"
vc 12-40 curve 12:.9 26:.2 40:.6 ; 26 text "[o]"

§ 40
| 20
vn1,vn2 0-20 note D5 <o> ppp ; 20-40 haze #grey
va 20-40 note G#3 mf
vc 0-20 note E2 f ; 20-40 note Bb1 <o> pp

# syNo pitch lists: a span divides its list (like '), or the list keeps its own time.
§ 20 =72 "syNo lists"
vn1[n5 e f# g a]'8 mp
8vn1[n5 b c6 d6]'12
vn2[pc4 0 4 7 11]'2 p
4vn2[n4 g [a b] c5]'16
va[m 53 55 57]:2 pp
8va[m 60 59]'12 <>
vc[n2 c g]'20 f
]
