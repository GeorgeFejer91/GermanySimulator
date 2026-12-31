"""North and east street miniatures. See docs/engineering/REGIONAL-NORTH-EAST.md.

Blender coordinates, front at negative Y. Projecting masonry carries the
silhouette. Fine painted divisions sit on their respective glazing planes.
"""
from math import cos, pi, sin

STONE = '#d6c3a3'
LIME = '#ede7d6'
GLASS = '#364651'
SKY = '#536975'
DARK = '#302e32'
RED = '#a64c38'
SLATE = '#4d4a4b'
BRASS = '#deb35a'
COPPER = '#72a397'


def pane(m, x, y, z, width, height, paint, side=False):
    """Single opaque pane or painted strip, facing away from the core."""
    w, h = width / 2, height / 2
    pts = [(u, y, v) for u, v in ((x-w, z-h), (x+w, z-h), (x+w, z+h), (x-w, z+h))]
    if side:
        pts = [(b, a, c) for a, b, c in pts]
    if (y > 0) != side:
        pts.reverse()
    m.add(pts, [(0, 1, 2, 3)], paint)


def light(m, x, y, z, w, h, frame=STONE, glass=GLASS, side=False, bars=1):
    out = .022 if y > 0 else -.022
    pane(m, x, y+out, z, w+.17, h+.16, frame, side)
    pane(m, x, y+2*out, z, w, h, glass, side)
    for i in range(bars):
        pane(m, x+w*((i+1)/(bars+1)-.5), y+3*out, z, .065, h, frame, side)
    pane(m, x, y+4*out, z+.15*h, w, .065, frame, side)
    if side:
        m.box((y+out, x, z-h/2-.08), (.21, w+.28, .11), frame)
    else:
        m.box((x, y+out, z-h/2-.08), (w+.28, .21, .11), frame)


def court(m, w, d, rows, n, trim=STONE):
    """Secondary elevations, including windows visible between adjacent houses."""
    for z in rows:
        for i in range(n):
            for side in (-1, 1):
                light(m, d*((i+.5)/n-.5), side*w/2, z, 1.12, 1.5, trim, SKY, True)
        for x in (-w*.29, 0, w*.29):
            if x == 0 and z == rows[0]:
                m.box((0, d/2+.03, 1.39), (1.84,.12,2.78), trim)
                pane(m, 0, d/2+.125, 1.32, 1.57, 2.64, DARK)
                for u in (-.37,.37):
                    pane(m, u, d/2+.15, 1.26, .64, 2.35, '#604734')
                    pane(m, u, d/2+.18, 1.83, .51, .92, GLASS)
                m.box((0,d/2+.18,2.82), (2.16,.65,.13), trim)
            else:
                light(m, x, d/2, z, 1.18, 1.68, trim)


def arch(m, x, y, base, spring, r, trim, fill=DARK, pointed=False):
    """Arched reveal with visible jambs and voussoirs."""
    pane(m, x, y-.03, (base+spring)/2, 2*r, spring-base, fill)
    for s in (-1, 1):
        m.box((x+s*(r+.07), y-.07, (base+spring)/2), (.14, .16, spring-base), trim)
    path = [(-1, 0), (-.7, .72), (0, 1.45), (.7, .72), (1, 0)] if pointed else [
        (-cos(i*pi/10), sin(i*pi/10)) for i in range(11)]
    for (u, v), (a, b) in zip(path, path[1:]):
        m.add([(x, y-.03, spring), (x+r*a, y-.03, spring+r*b),
               (x+r*u, y-.03, spring+r*v)], [(0, 1, 2)], fill)
        m.add([(x+t*j, y-.145, spring+t*k) for j, k, t in
               [(a,b,r), (a,b,r+.15), (u,v,r+.15), (u,v,r)]], [(0,1,2,3)], trim)


def roof(m, w, d, eave, peak, color=RED, x=0, y=0, hip=0):
    """Front gable, or a hipped roof when the ridge is set back."""
    a, b = w/2, d/2
    m.add([(x+u, y+v, eave) for u, v in [(-a,-b), (a,-b), (a,b), (-a,b)]] +
          [(x, y-b+hip, peak), (x, y+b-hip, peak)],
          [(0,3,2,1), (0,1,4), (1,2,5,4), (2,3,5), (3,0,4,5)], color)
    m.box((x, y, peak), (.16, d-2*hip+.08, .14), color)


def tiles(m, w, d, eave, peak, color):
    # Rear loft windows below the ridge, then courses to break up the pitched roof in the overhead view.
    m.box((0,d/2+.04,eave+.09),(w,.18,.18),color)
    for x in (-.136*w,.136*w):
        light(m,x,d/2+.054,eave+(peak-eave)*.32,.94,1.3,STONE)
    for sign in (-1, 1):
        for i in range(1, 12):
            m.box((sign*w*i/24, 0, peak+(eave-peak)*i/12), (.071,d,.083), color)


def profile(m, y, depth, base, path, color, cap):
    """Solid symmetric gable with an articulated coping along a curved rim."""
    left = [(-x, z) for x, z in path]
    outline = left + list(reversed(path))
    for (x, z), (u, v) in zip(outline, outline[1:]):
        m.add([(a, b, c) for b in (y, y+depth) for a, c in
               [(x, base), (u, base), (u, v), (x, z)]],
              [(0,1,2,3), (4,7,6,5), (3,2,6,7), (0,4,5,1)], color)
        m.cylinder((x,y-.025,z), (u,y-.025,v), .096, .096, cap, 6)
    for s in (-1, 1):
        a, b = path[0]
        pts = [(s*a,j,k) for j,k in [(y,base),(y+depth,base),(y+depth,b),(y,b)]]
        m.add(pts[::s], [(0,1,2,3)], color)


def wasserschloss(m):
    # Canal end, small projecting service house, copper corner turret.
    brick, plaster = '#804c3e', '#e3d6c7'
    m.box((0,0,5.25), (13,13,10.5), brick)
    court(m, 13, 13, [1.85,5.15,8.52], 4)
    for z in (3.4,6.6,10.3):
        m.box((0,0,z), (13.22,13.3,.16), '#673e36')
    m.box((0,-6.52,9.95), (13,.28,1.05), plaster)
    for i in range(-2,3):
        x = i*2.15-.7
        for z in (5,8.5):
            arch(m,x,-6.7,z-1,z+.41,.8,plaster,GLASS,True)
            pane(m,x,-6.84,z-.32,.1,1.39,plaster)
            pane(m,x,-6.86,z+.38,1.61,.12,plaster)
    roof(m,13.3,13.3,10.5,16,SLATE,hip=5.5)
    for s in (-1,1):
        for y in (-4.65,-3.15,-1.65,-.15,1.35,2.85,4.35):
            m.cylinder((s*6.66,y,10.48),(0,y*.219,16.04),.054,.051,'#605d5c',4)
        for y in (-6.14,-3.21,0,3.21,6.14):
            m.box((s*6.59,y,5.25),(.26,.26,10.5),'#743b32')
    for x,w in [(-3.7,1.42),(.45,2.52)]:
        m.box((x,-4.98,11.38), (w,1.8,1.58), DARK)
        light(m,x,-5.88,11.46,w-.34,1.07,plaster,bars=2)
        m.box((x,-4.98,12.16), (w+.22,2,.19), COPPER)
        m.cylinder((x,-5.42,12.22),(x,-5.42,12.83), w*.49,.14,COPPER,10)
        m.cylinder((x,-5.42,12.75),(x,-5.42,13.57), .065,.025,BRASS,6)
    for x in (-3,3):
        m.box((x,1.5,14.4),(1.2,1.3,4), brick)
        m.box((x,1.5,16.22),(1.38,1.51,.35), plaster)
    for a,b,r,t,c in [(0,7.2,1.47,1.47,brick),(7.2,11.7,1.47,1.47,plaster),
                      (11.7,12,1.7,1.7,SLATE),(12,15.77,1.7,.1,COPPER),(15.77,16.72,.1,.03,BRASS)]:
        m.cylinder((5.72,-5.92,a),(5.72,-5.92,b),r,t,c,8)
    for dy,r,c in [(-7.34,.5,DARK),(-7.4,.4,COPPER)]:
        m.cylinder((5.72,dy,10.54),(5.72,dy-.08,10.54),r,r,c,12)
    m.box((0,-7.77,2.16),(9.1,3.54,4.32), '#935544')
    roof(m,9.38,3.74,4.32,5.77,brick,y=-7.77)
    for x in (-1.9,1.9):
        light(m,x,-9.54,3.58,2.4,.84,STONE,GLASS,bars=3)
    pane(m,0,-9.58,1.3,2.4,2.6,DARK)
    for x in (-.58,.58):
        pane(m,x,-9.62,1.26,1.07,2.44,'#4e4038')
    for s in (-1,1):
        for y in (-7.35,-8.63):
            light(m,y,s*4.55,2,.72,1.7,side=True)


def stadtwaage(m):
    # Paired loading arches and a five-tier polychrome Weser Renaissance gable.
    brick, lintel = '#8e4835', '#bb946f'
    m.box((0,0,5.5), (13,14,11), brick)
    court(m,13,14,[2.15,6.62,9.5],4,lintel)
    roof(m,12.95,14,11,18.75,'#874134')
    tiles(m,12.95,13.97,11,18.75,'#9b5039')
    for z in (.47,4.68,5.34,6.18,7.01,7.84,8.4,9.16,10.07,10.95):
        m.box((0,-7.05,z),(13.1,.19,.16 if z not in (4.68,8.4,10.95) else .3),lintel)
    for x in (-2.85,2.85):
        arch(m,x,-7.18,.08,2.55,1.62,STONE)
        for dx in (-1,0,1):
            pane(m,x+dx,-7.26,1.38,.085,2.57,lintel)
        for t in range(1,10):
            a = pi*t/10
            pane(m,x+1.69*cos(a),-7.35,2.55+1.69*sin(a),.12,.12,brick)
    for x in (-4.65,-1.55,1.55,4.65):
        for z,h in [(6.52,2.05),(9.61,1.19)]:
            light(m,x,-7.18,z,1.76,h,STONE,bars=3)
            m.box((x,-7.14,z+h/2+.24),(2.14,.29,.19),lintel)
    for i in range(5):
        a,z = 6.46-1.28*i, 11+i*1.76
        m.box((0,-7.03,z+.88),(a*2,.36,1.76),brick)
        m.box((0,-7.11,z+1.7),(a*2+.24,.49,.21),lintel)
        for k in (.49,1.16):
            pane(m,0,-7.24,z+k,a*2,.11,STONE)
        for sign in (-1,1):
            x=sign*(a-.27)
            m.box((x,-7.21,z+.82),(.45,.3,1.72),STONE)
            m.cylinder((x,-7.16,z+1.71),(x,-7.16,z+2.55),.24,.015,SLATE,6)
        if i==4:
            for r,y,c in [(.48,-7.21,STONE),(.34,-7.29,GLASS)]:
                m.cylinder((0,y,z+.83),(0,y-.08,z+.83),r,r,c,12)
        for col in range(4-i):
            light(m,(col-(3-i)*.5)*2.56,-7.29,z+.82,1.27,.91,STONE,bars=2)
    m.box((0,-7.37,8.02),(.11,.12,1.3),BRASS)
    m.box((0,-7.43,7.94),(2.18,.13,.106),BRASS)
    for x in (-1,1):
        m.box((x,-7.43,7.55),(.055,.055,.78),BRASS)
        m.cylinder((x,-7.43,7.11),(x,-7.43,7.28),.18,.41,BRASS,8)


def buddenbrookhaus(m):
    # Mengstraße 4. White screen wall, five upper bays, three loft bays and oculus.
    stucco, trim = '#ece6d8', '#d2c8b3'
    m.box((0,0,4.96), (11,13,9.92), stucco)
    court(m,11,13,[2.68,7.77],4,trim)
    roof(m,11.3,13,9.92,14.53)
    tiles(m,11.3,12.99,9.92,14.53,'#bf5c45')
    for z in (.3,5.46,5.75,9.87):
        m.box((0,0,z),(11.3,13.43,.22),trim)
    for x in (-4.2,-2.36,2.36,4.2):
        arch(m,x,-6.75,.97,4.41,.7,trim,GLASS)
        pane(m,x,-6.9,2.71,.075,3.39,LIME)
        for z in (2.51,4.41):
            pane(m,x,-6.92,z,1.43,.14 if x < 0 else .28,LIME)
        for z in (1.51,1.95,3.16,3.64):
            pane(m,x,-6.93,z,1.41,.039,LIME)
    for i in range(-2,3):
        for z in (6.97,7.53,8.48):
            pane(m,2.07*i,-6.68,z,1.36,.039,LIME)
        light(m,2.07*i,-6.57,7.67,1.36,2.51,trim,bars=1)
    arch(m,0,-6.8,.08,3.29,1.03,trim)
    for s in (-1,1):
        m.box((1.32*s,-6.8,2.54),(.46,.51,5.02),trim)
        for z in (.82,1.63,2.44,3.25,4.06,5.05):
            m.box((1.32*s,-6.8,z),(.64,.63,.17),LIME)
        m.box((.49*s,-6.91,1.54),(.93,.18,2.99),'#6b6960')
        pane(m,.49*s,-7.03,1.57,.61,2.44,'#545553')
    m.box((0,-6.84,5.29),(3.38,.8,.29),LIME)
    for i in range(1,6):
        a = i*pi/6
        m.cylinder((0,-6.91,3.36),(.97*cos(a),-6.91,3.36+.97*sin(a)),.03,.03,trim,5)
    profile(m,-6.65,.42,9.8,[(5.49,10.38),(4.1,10.88),(3.58,11.14),
            (3.55,13.07),(2.81,13.37),(2.42,14.14),(1.72,14.44),
            (.85,15.28),(.36,15.48)],stucco,trim)
    m.box((0,-6.72,13.04),(7.5,.36,.19),trim)
    for x in (-2.19,0,2.19):
        light(m,x,-6.72,11.8,1.22,1.84,trim)
    for d,r,c in [(-6.68,.64,trim),(-6.78,.5,GLASS)]:
        m.cylinder((0,d,14.05),(0,d-.1,14.05),r,r,c,16)
    for t in range(4):
        a=t*pi/4
        m.cylinder((-.49*cos(a),-6.9,14.05-.49*sin(a)),(.49*cos(a),-6.9,14.05+.49*sin(a)),.035,.035,LIME,4)
    for x,z in [(0,15.49),(-4.55,10.78),(4.55,10.78)]:
        m.cylinder((x,-6.51,z),(x,-6.51,z+.47),.13,.34,trim,8)
        m.cylinder((x,-6.51,z+.47),(x,-6.51,z+.75),.36,.1,LIME,8)


def alter_schwede(m):
    brick, glaze = '#a64b34', '#593638'
    m.box((0,0,4.18), (11,13.6,8.36), brick)
    court(m,11,13.6,[2.5,6.84],4,glaze)
    roof(m,11.18,13.65,8.35,16.42,'#814137')
    tiles(m,11.18,13.61,8.35,16.42,'#9a4f3d')
    for s in (-1,1):
        light(m,s*3.13,-6.8,2.42,2.66,2.9,DARK,bars=2)
        for i in range(1,12):
            if i%4:
                pane(m,s*3.13+1.33-i*.222,-6.91,2.42,.032,2.89,'#8a7567')
        for i in range(1,12):
            pane(m,s*3.13,-6.93,2.42+1.45-i*.242,2.66,.08 if i%4==0 else .03,'#8a7567')
    arch(m,0,-6.82,0,2.99,1.03,glaze,pointed=True)
    for x in (-.48,.48):
        pane(m,x,-6.94,1.43,.88,2.82,'#554235')
    m.box((0,-6.87,5.06),(10.65,.41,.42),glaze)
    for i in range(33):
        pane(m,(i-16)*.306,-7.1,5.06,.105,.17,brick)
    # Pairs of pointed lights separated by four slender decorated brick piers.
    # The upper niches are open to the sky above the roof.
    for sign in (-1,1):
        for x,h in [(4.58,12.4),(1.46,16.8)]:
            m.box((x*sign,-7.08,(5.24+h)/2),(.62,.57,h-5.24),brick)
            m.box((x*sign,-7.36,(5.24+h)/2),(.19,.22,h-5.24),glaze)
            m.cylinder((x*sign,-7.08,h),(x*sign,-7.08,h+.37),.29,.047,glaze,6)
            for i in range(3 if h<13 else 5):
                m.box((x*sign,-7.09,7.32+i*2.19),(.7,.74,.19),glaze)
    for i, count in enumerate([6,6,6,4,2]):
        z=5.28+i*2.2
        for j in range(count):
            x=(j-(count-1)/2)*1.046
            if abs(x)>1:
                x += 1.03 if x>0 else -1.03
            # Open lancets in the screen project in front of the solid attic.
            if i>=2 and abs(x) > (count*.5-1.11):
                m.box((x,-6.98,z+2.03),(1.15,.42,.34),brick)
                for s in (-1,1):
                    m.box((x+s*.528,-6.98,z+.94),(.17,.33,1.88),brick)
                    m.cylinder((x+s*.5,-7,z+1.36),(x,-7,z+1.92),.121,.121,glaze,5)
            else:
                m.box((x,-6.86,z+1.1),(1.045,.27,2.2),brick)
                arch(m,x,-7,z+.18,z+1.35,.328,glaze,pointed=True)


def jan_bouman(m):
    brick, green = '#a45740', '#235043'
    m.box((0,0,3.61), (8,10,7.22), brick)
    court(m,8,10,[1.99,5.5],3,LIME)
    roof(m,8.16,10.07,7.22,10.51,'#924637')
    light(m,0,5.08,8.52,1.14,1.36,LIME)
    profile(m,-5.27,.39,7.14,[(4,7.54),(3.08,7.81),(2.38,8.36),
            (1.76,9.01),(1.44,9.68),(1.34,10.72)],brick,LIME)
    for x, z in [(-2.51,1.98),(0,1.98),(-2.51,5.42),(0,5.42),(2.51,5.42),(0,8.63)]:
        y = -5.27 if z>8 else -5
        light(m,x,y,z,1.46,1.85,LIME,SKY,bars=3)
        for dz in (-.27,-.6,.6):
            pane(m,x,y-.109,z+dz,1.45,.038,LIME)
        m.box((x,y-.091,z+1.08),(1.87,.21,.18),'#844636')
    m.box((2.51,-5.09,1.76),(1.84,.22,3.46),LIME)
    for x in (2.12,2.9):
        pane(m,x,-5.22,1.24,.759,2.42,green)
        for z,h in [(1.61,1.25),(.53,.47)]:
            pane(m,x,-5.247,z,.46,h,LIME)
            pane(m,x,-5.27,z,.31,h-.14,green)
    light(m,2.51,-5.21,2.98,1.39,.81,LIME,bars=3)
    m.box((2.51,-5.055,3.99),(2.34,.14,.53),LIME)
    for s in (-1,1):
        m.box((2.01*s,2.92,8.9),(.66,1.11,2.94),brick)
        m.box((2.01*s,2.92,10.36),(.87,1.27,.21),'#734638')
    for i in range(7):
        x=.55+i*.51
        m.box((x,0,10.51-3.29*x/4.08),(.092,10.09,.088),'#ad5d48')
        m.box((-x,0,10.51-3.29*x/4.08),(.092,10.09,.088),'#ad5d48')


def haus_lemke(m):
    # Low L around a paved terrace. Slit windows and garage on the approach.
    brick, iron = '#b26750', '#3e3938'
    m.box((0,0,.11),(16,12,.22),'#aaa199')
    for x,y,w,d in [(0,2.4,16,7.2),(4.8,-3.66,6.4,4.68)]:
        m.box((x,y+(.06 if x else 0),1.81),(w,d+(.12 if x else 0),3.54),brick)
        m.box((x,y,3.67),(w+.12,d+.12,.18),iron)
        m.box((x,y,3.8),(w-.06,d-.06,.1),'#888785')
    for side,x,y,n in [(False,-3.6,-1.2,6),(False,4.9,-6,4),(True,-3.6,1.6,3),
                       (True,1.6,8,5),(True,1.6,-8,3),(False,1.3,6,2)]:
        bay = 1.16
        for i in range(n):
            u=x+(i-(n-1)/2)*bay
            # The inner return facing the terrace points to -X.
            back = -1 if side and y==1.6 else 1 if y>0 else -1
            base = .28 if y in (-1.2,1.6) else 1
            a, b = 3.01-base, (3.01+base)*.5
            v=y+back*.055
            if side:
                m.box((v,u,b),(.11,bay,a),iron)
                m.box((v+.072*back,u,b),(.052,bay-.084,a-.128),SKY if i%2 else GLASS)
                m.box((v+.104*back,u,b+.52),(.028,bay-.14,.22),'#6b7c82')
            else:
                m.box((u,v,b),(bay,.11,a),iron)
                pane(m,u,y+.139*back,b,bay-.084,a-.125,SKY if i%2 else GLASS)
                pane(m,u,y+.16*back,b+.53,bay-.14,.22,'#6b7c82')
    for x in (4.39,6.52):
        light(m,x,6,2.65,1.39,.52,iron,SKY,bars=0)
    m.box((-5.7,6.04,1.44),(3.62,.16,2.7),iron)
    m.box((-2.34,6.04,1.46),(1.42,.16,2.58),GLASS)
    pane(m,-5.7,6.15,1.44,.08,2.69,DARK)
    for i in range(7):
        pane(m,-5.7,6.16,.45+.32*i,3.6,.035,'#665854')
    for i in range(8):
        m.box((-7.42+1.12*i,-3.62,.222),(1.1,4.72,.016),'#c3aea3')
    for j in range(1,4):
        m.box((-3.25,-6+1.19*j,.23),(9.42,.026,.014),'#796b61')
    for i in range(16):
        for x,y,w in [(4.8,-6,6.4),(-3.2,-1.2,9.6)]:
            z=.34+i*.2
            pane(m,x,y-.02,z,w,.027,'#92543f')
            for j in range(5):
                pane(m,x+(j-2)*1.13+.56*(i%2),y-.032,z+.1,.036,.16,'#975843')


def schoenhof(m):
    # Görlitz. Coral pilasters, a crowned two-storey corner oriel and a lantern.
    red, wall = '#b75e43', '#ad9f8f'
    m.box((0,0,5.75),(13.7,13,11.5),wall)
    court(m,13.7,13,[2.44,6.5,9.83],4,red)
    roof(m,13.8,13.32,11.49,15.92,'#a85d44',hip=3.1)
    for s in (-1,1):
        for y in (-2.85,2.85):
            m.box((4.74*s,y,12.36),(1.54,1.33,1.69),red)
            m.box((4.74*s,y,13.2),(1.72,1.57,.16),SLATE)
            pane(m,y,5.54*s,12.75,.93,.6,DARK,True)
    for z in (4.81,8.19,11.35):
        m.box((0,0,z),(14.16,13.39,.28),red)
    profile(m,-6.76,.44,11.46,[(6.85,11.59),(5.56,11.78),(4.48,12.77),
            (4.16,14),(3.32,14.01),(2.77,14.44),(2.38,15.3),
            (1.39,15.6),(.6,16.3),(.22,16.5)],wall,red)
    for x,h in [(-4.16,14.1),(-1.3,15.84),(1.3,15.84),(4.16,14.1)]:
        m.box((x,-6.8,(h+4.96)/2),(.26,.26,h-4.96),red)
    for x in (-5.58,-2.77,0,2.77,5.58):
        for z in (6.51,9.8):
            light(m,x,-6.7,z,1.6,1.99,red,bars=2)
            m.box((x,-6.82,z+1.22),(2.04,.28,.22),red)
            for dz in (-.48,.76):
                pane(m,x,-6.82,z+dz,1.59,.05,red)
    for x in (-2.77,0,2.77):
        light(m,x,-6.81,12.67,1.24,1.31,red)
    m.box((0,-6.8,14),(8.64,.26,.18),red)
    arch(m,-.55,-6.53,0,1.43,2.79,red)
    for x in (-1.63,.55):
        pane(m,x,-6.64,1.47,2.06,2.92,'#65412f')
    # Oriel faces the corner at 45 degrees.
    for z,h,w,c in [(4.73,.45,3.62,red),(8.13,6.4,3.4,red),(8.16,.25,3.58,STONE),
                    (11.4,.28,3.65,red),(11.64,.22,3.69,SLATE)]:
        m.box((5.68,-5.32,z),(w,w,h),c,pi/4)
    for x in (-.79,.79):
        for z in (6.62,9.81):
            for rot in (-pi/4,pi/4,3*pi/4):
                for ds,w,h,c in [(1.722,1.24,2.39,STONE),(1.753,1.03,2.17,DARK),
                                 (1.783,.095,2.18,red),(1.816,1.04,.12,red)]:
                    m.box((5.68+x*cos(rot)+ds*sin(rot),-5.32+x*sin(rot)-ds*cos(rot),z),
                          (w,.046,h),c,rot)
    m.cylinder((5.68,-5.32,11.7),(5.68,-5.32,12.32),1.99,1.47,SLATE,8)
    m.cylinder((5.68,-5.32,12.32),(5.68,-5.32,12.63),1.47,.16,SLATE,8)
    for a,b,r,t,c in [(14.88,16.82,.81,.81,STONE),(16.82,17.1,1,1,red),
                      (17.1,18.16,.66,.66,wall),(18.16,18.32,.81,.81,red),
                      (18.32,18.94,.86,.37,SLATE),(18.94,19.5,.3,.3,DARK),
                      (19.5,19.92,.47,.045,SLATE),(19.92,20.55,.059,.038,BRASS)]:
        m.cylinder((1.84,-1.81,a),(1.84,-1.81,b),r,t,c,8)
    m.box((2,-1.81,20.35),(.55,.046,.16),BRASS)


def prellerhaus(m):
    # Four columns of four individual balconies and the long shared end decks.
    iron, plaster = '#353a3c', '#e4e3de'
    m.box((0,0,1),(18,10,2),'#736f69')
    m.box((0,0,9.89),(18.1,10.1,15.78),plaster)
    m.box((0,0,17.79),(18.28,10.29,.17),iron)
    def rail(a, b):
        m.cylinder(a, b, .046, .046, iron, 3)

    for i in range(1,8):
        light(m,2.12*(i-3.5),-5,1.1,1.39,1.26,iron,bars=2)
    for i in range(7):
        pane(m,2.35*(i-3),5.04,1.04,1.65,1.41,iron)
    for z in (3.86,6.77,9.68,12.59,15.5):
        for x in (-6.45,-2.15,2.15,6.45):
            light(m,x,5.05,z,3.3,1.59,iron,SKY,bars=2)
            if x==-6.45 and z==3.86:
                for h in (3.36,4.33):
                    m.cylinder((-6.88,-5.05,h),(-6.88,-5.16,h),.24,.24,iron,10)
                light(m,-5.76,-5.05,z,.91,1.58,iron)
                continue
            light(m,x,-5.05,z,3.3,1.62,iron,GLASS,bars=2)
            if z==3.86:
                continue
            u=x+1.07
            pane(m,u,-5.17,z-1.11,1.16,.61,iron)
            m.box((u,-5.79,z-1.51),(1.83,1.56,.18),plaster)
            for s in (-1,1):
                rail((u+s*.84,-6.5,z-1.42),(u+s*.84,-6.5,z-.5))
            for h in (-.5,-.87,-1.2):
                rail((u-.86,-6.5,z+h),(u+.86,-6.5,z+h))
                for s in (-1,1):
                    rail((u+s*.84,-6.5,z+h),(u+s*.84,-5.05,z+h))
        for side in (-1,1):
            pane(m,-.18,side*9.09,z-.3,1.29,2.24,iron,True)
            if z==3.86:
                continue
            m.box((side*9.65,0,z-1.47),(1.31,7.48,.21),plaster)
            for h in (-.47,-.89):
                rail((side*10.23,-3.7,z+h),(side*10.23,3.7,z+h))
            for y in (-3.7,0,3.7):
                rail((side*10.23,y,z-1.38),(side*10.23,y,z-.46))
    pane(m,-7.77,-5.112,1,1.79,2,DARK)


def models(Mesh):
    for slug,state,title,build in [
        ('wasserschloss','hh','Wasserschloss, Hamburg',wasserschloss),
        ('stadtwaage','hb','Stadtwaage, Bremen',stadtwaage),
        ('buddenbrookhaus','sh','Buddenbrookhaus, Lübeck',buddenbrookhaus),
        ('alter-schwede','mv','Alter Schwede, Wismar',alter_schwede),
        ('jan-bouman-haus','bb','Jan Bouman Haus, Potsdam',jan_bouman),
        ('haus-lemke','be','Haus Lemke, Berlin',haus_lemke),
        ('schoenhof','sn','Schönhof, Görlitz',schoenhof),
        ('prellerhaus','st','Prellerhaus, Dessau',prellerhaus),
    ]:
        m=Mesh(slug)
        build(m)
        yield slug,state,title,m
