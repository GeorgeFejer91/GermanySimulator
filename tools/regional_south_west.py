"""Blender city-kit geometry for south and west Germany. See REGIONAL-SOUTH-WEST.md."""
from math import cos, sin, tau

IVORY = "#efe4c8"
SLATE = "#444958"
PANE = "#30404a"
BLUE = "#526671"
OAK = "#50302c"
GOLD = "#d6a53f"


def face(m, y, points, color, side=False):
    """CCW contour in facade coordinates. Flip for the opposite wall."""
    verts = [(y, x, z) if side else (x, y, z) for x, z in points]
    if (y > 0) != side:
        verts.reverse()
    m.add(verts, [tuple(range(len(verts)))], color)


def panel(m, x, y, z, w, h, color, side=False):
    a, b = w/2, h/2
    face(m, y, [(x-a,z-b),(x+a,z-b),(x+a,z+b),(x-a,z+b)], color, side)


def glass(m, x, y, z, w=1, h=1.5, trim=IVORY, side=False, bars=True, tint=PANE):
    # Flush leadwork, no interior geometry or translucent draw pass.
    out = .025 if y > 0 else -.025
    panel(m, x, y+out, z, w+.2, h+.2, trim, side)
    panel(m, x, y+out*2, z, w, h, tint, side)
    if bars:
        panel(m, x, y+out*3, z, .065, h, trim, side)
        panel(m, x, y+out*4, z+h*.14, w, .065, trim, side)


def arch(m, x, y, bottom, spring, r, color, side=False):
    points = [(x-r,bottom), (x+r,bottom)]
    points += [(x+r*cos(tau*i/20),spring+r*sin(tau*i/20)) for i in range(11)]
    face(m, y, points, color, side)


def roof(m, w, d, z, peak, color, gable, x=0, y=0, across=False):
    # Ridge runs toward the viewer unless across=True.
    a,b = w/2,d/2
    v = [(-a,-b,z),(a,-b,z),(a,b,z),(-a,b,z),(0,-b,peak),(0,b,peak)]
    v = [(x-j,y+i,k) if across else (x+i,y+j,k) for i,j,k in v]
    m.add(v, [(0,3,2,1),(0,4,5,3),(1,2,5,4)], color)
    m.add(v, [(0,1,4),(2,3,5)], gable)


def rake(m, x1, z1, x2, z2, y, width, color, side=False):
    length = ((x2-x1)**2+(z2-z1)**2)**.5
    a, b = (z2-z1)*width/(2*length), (x1-x2)*width/(2*length)
    face(m, y, [(x1+a,z1+b),(x2+a,z2+b),(x2-a,z2-b),(x1-a,z1-b)], color, side)


def guild(m):
    # The projecting guildhall levels carry individual painted panels and joists.
    red, wood, roof_color = "#9c4430", "#56312a", "#434451"
    m.box((0,0,1.8), (12,14,3.6), "#70402d")
    arch(m, .7, -7.04, 0, 1.65, 1.88, IVORY)
    arch(m, .7, -7.08, 0, 1.65, 1.66, "#372322")
    for x in (-5.1,-3.6,-2.1,3.55,5.05):
        glass(m,x,-7,1.68,1.08,2.1,"#b58a5b")
    for x in (-.26,.7,1.66):
        panel(m,x,-7.12,1.12,.85,1.97,"#663b24")
        panel(m,x,-7.16,1.48,.65,.95,"#ba8b57")
        panel(m,x,-7.19,1.48,.48,.78,BLUE)
    for i in range(-3,4):
        glass(m,i*1.65,7,1.74,1.01,2.1,"#b58a5b")
        for s in (-1,1):
            glass(m,i*1.91,s*6,1.74,1.2,2.08,"#b58a5b",True)
    for n,(z,w,d,count) in enumerate([(3.6,12.4,14.4,9),(6.6,12.8,14.8,10),
                                        (9.6,13.2,15.2,10),(12.6,10.4,15.7,8),
                                        (15.6,7.3,16.1,6)]):
        a,b = w/2,d/2
        # The higher two storeys sit in the pitched roof. Only the front projects.
        if n < 3:
            m.box((0,0,z+1.5),(w,d,3),red)
            m.box((0,0,z+.1),(w+.22,d+.22,.22),wood)
            for j in range(6):
                glass(m,(j-2.5)*1.88,b,z+1.92,1.28,1.55,IVORY,False,True,BLUE)
            for s in (-1,1):
                for i in range(8):
                    glass(m,(i-3.5)*1.76,s*a,z+1.9,1.06,1.54,IVORY,True,False)
                for i in range(11):
                    panel(m,(i-5)*1.39,s*(a+.08),z+1.55,.17,2.85,wood,True)
                panel(m,0,s*(a+.03),z+.9,d,.14,wood,True)
        else:
            m.box((0,-b+.31,z+1.5),(w,.62,3),red)
        m.box((0,-b-.07,z+.21),(w+.16,.32,.24),wood)
        panel(m,0,-b-.04,z+.95,w,.14,wood)
        pitch=w/count
        for i in range(count):
            x = -a+(i+.5)*pitch
            glass(m,x,-b,z+1.94,pitch*.68,1.52,IVORY,False,False,BLUE)
            panel(m,x,-b-.085,z+1.94,.075,1.52,IVORY)
            panel(m,x-pitch/2+.065,-b-.11,z+1.61,.14,2.77,wood)
            panel(m,x,-b-.06,z+.61,pitch*.73,.47,(wood,"#b8723e","#6b3b32")[i%3])
            face(m,-b-.1,[(x-.24,z+.72),(x,z+.4),(x+.24,z+.72)],
                 (GOLD,"#447278",IVORY)[(i+n)%3])
    roof(m,13.55,15.38,12.57,24,roof_color,wood)
    for z,count in ((13.87,6),(16.46,4),(18.93,2),(21.28,1)):
        for i in range(count):
            glass(m,(i-(count-1)/2)*1.6,7.69,z,.91,1.27,IVORY)
        panel(m,0,7.72,z-.94,(24.0-z+.94)*1.14,.2,red)
    for s in (-1,1):
        for i in (-4.65,-1.55,1.55,4.65):
            m.box((s*3.93,i,17.33),(.96,1.28,1.16),roof_color)
            glass(m,i,s*4.41,17.47,.84,.68,wood,True,False)
            roof(m,1.43,1.3,17.91,18.43,roof_color,wood,s*3.93,i,True)
        m.box((s*1.16,s*3.46,22.58),(.93,.93,2.94),red)
        m.box((s*1.16,s*3.46,24.07),(1.2,1.2,.22),wood)
    # Slate-clad upper gable and its three louvres.
    roof(m,7.7,.52,18.55,24,roof_color,roof_color,0,-7.86)
    for x,z in [(-1.25,19.74),(1.25,19.74),(0,21.64)]:
        m.box((x,-8.1,z),(.68,.27,.68),wood)
        roof(m,.95,.56,z+.31,z+.64,SLATE,SLATE,x,-8.03)
    for s in (-1,1):
        m.cylinder((0,-8.19,24),(s*3.86,-8.19,18.52),.085,.085,wood,5)
        for i in (-4,0,4):
            m.box((s*5.87,i,13.39),(1.05,1.12,1.42),roof_color)
            glass(m,i,s*6.395,13.5,.75,.73,wood,True,False)
    m.cylinder((0,-7.65,23.75),(0,-7.65,24.7),.08,.04,GOLD,6)


def goethe(m):
    honey, sandstone, lintel = "#deb773", "#945337", "#f7e9c9"
    m.box((0,0,6.83),(14,10.4,6.7),honey)
    m.box((0,0,2.14),(14.06,10.46,2.92),sandstone)
    m.box((0,0,.39),(14.16,10.55,.78),"#ad8b71")
    for z in (3.61,6.88,10.2):
        m.box((0,0,z),(14.31,10.76,.18),lintel)
    for k in range(-3,4):
        x=k*1.94
        if k:
            glass(m,x,-5.24,1.93,1.1,1.94,"#553631")
            for j in range(-2,3):
                panel(m,x+j*.19,-5.375,1.93,.035,1.94,"#1b2022")
        for z in (5.35,8.52):
            glass(m,x,-5.2,z,1.17,1.97,lintel)
    arch(m,0,-5.35,.13,2.28,.97,"#733823")
    arch(m,0,-5.39,.13,2.28,.81,"#342826")
    for i in (-1,1):
        for h in (.67,1.99):
            panel(m,i*.35,-5.43,h,.52,.78,OAK)
        panel(m,i*.19,-5.45,1.33,.092,.22,GOLD)
        m.box((i*.91,-5.45,1.24),(.22,.31,2.43),"#bf7653")
        for j in range(4):
            for z in (1.94,5.27,8.45):
                glass(m,(j-1.5)*2.43,i*(7.04 if z<3 else 7),z,1.02,1.61,lintel,True)
    m.box((0,-5.51,.1),(2.3,.57,.2),"#776a65")
    for x in (-5,-2.5,0,2.5,5):
        for z in (1.93,5.35,8.52):
            glass(m,x,5.25,z,1.21,1.77,lintel)
    roof(m,10.78,14.43,10.26,15.47,SLATE,honey,across=True)
    for x in (-5.46,5.46):
        m.box((x,-4.24,11.44),(1.61,2.05,2.4),SLATE)
        m.box((x,-4.24,12.64),(1.88,2.23,.16),lintel)
        glass(m,x,-5.27,11.48,1.11,1.68,lintel)
        m.box((x,1.1,14.94),(.8,1,2.05),sandstone)
        m.box((x,1.1,15.97),(.97,1.14,.24),OAK)
    for x in (-4.22,0,4.22):
        m.box((x,3.74,11.46),(1.58,2.23,1.91),SLATE)
        roof(m,1.84,2.4,12.36,13.17,SLATE,honey,x,3.74)
        glass(m,x,4.86,11.64,1,1.28,lintel)
    for s in (-1,1):
        for x in (-1.84,0,1.84):
            glass(m,x,s*7.215,11.81,.94,1.29,lintel,True)
    for w,z,n in ((6.59,10.28,3),(3.85,13.33,1)):
        m.box((0,-3.04,z+1.5),(w,4.58,3),honey)
        m.box((0,-3.04,z+3.01),(w+.3,4.72,.23),lintel)
        for x in range(n):
            glass(m,(x-(n-1)/2)*1.96,-5.33,z+1.52,1.18,1.8,lintel)
    roof(m,4.27,5.02,16.38,18.47,SLATE,honey,0,-3.03)
    for k in (-1,1):
        rake(m,k*2.15,16.38,0,18.43,-5.57,.23,lintel)
    m.cylinder((0,-5.5,17.1),(0,-5.63,17.1),.43,.43,lintel,12)
    m.cylinder((0,-5.63,17.1),(0,-5.67,17.1),.29,.29,PANE,12)


def colliery(m):
    # A compact bank hall below the two gantries. Free space between beam webs.
    iron, rust, brick = "#ac4730","#733728","#924d39"
    m.box((0,0,2.64),(18,12,5.28),brick)
    m.box((0,0,5.31),(18.28,12.26,.22),SLATE)
    m.box((0,0,7.93),(7.94,8,5.12),brick)
    m.box((0,0,10.54),(8.2,8.2,.19),SLATE)
    for s in (-1,1):
        for a,b,n,side in ((6,9,10,False),(9,6,6,True)):
            for z in (.38,1.37,3.88,5.05):
                panel(m,0,s*(a+.05),z,b*2,.115,rust,side)
            panel(m,0,s*(a+.025),2.64,b*2,2.13,BLUE,side)
            for i in range(n+1):
                panel(m,2*(i/n-.5)*(b-.07),s*(a+.08),2.61,.12,5.22,rust,side)
            panel(m,0,s*(a+.11),2.61,b*2,.085,iron,side)
        for side in (True,False):
            a=3.97 if side else 4
            panel(m,0,s*(a+.02),8,3.4,4.62,PANE,side)
            for z in (6.14,7.84,9.54):
                panel(m,0,s*(a+.08),z,7.88,.134,iron,side)
            for x in range(-3,4):
                panel(m,x*1.12,s*(a+.065),7.93,.12,5,iron,side)
    m.box((0,-6.12,1.65),(3.97,.28,3.3),rust)
    panel(m,0,-6.29,1.57,3.49,3.14,PANE)
    for z in (.4,.88,1.36,1.84,2.32,2.8):
        panel(m,0,-6.32,z,3.44,.05,BLUE)
    for y in (-2.32,2.32):
        for s in (-1,1):
            # Tapered, rectangular flanges, not round poles.
            x1,x2=8.04*s,2.89*s
            m.add([(x+s*dx,y+dy,z) for x,z in ((x1,5.38),(x2,19.14))
                   for dx,dy in [(-.57,-.44),(.57,-.44),(.57,.44),(-.57,.44)]],
                  [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
                  if s==1 else [(1,2,3,0),(7,6,5,4),(4,5,1,0),(5,6,2,1),(6,7,3,2),(7,4,0,3)], iron)
            m.box((x2,y,21.18),(1.14,.91,4.48),iron)
            m.box((x1,y,5.69),(1.42,1.22,.55),rust)
        for z,w in ((12.64,9.34),(16,7.43),(19,6.67),(22.55,12.8)):
            m.box((0,y,z),(w,.83,.76),iron)
        for z in (14.63,18.23):
            for x in (-1.84,1.84):
                # The Y-axis permutation reverses the winding of the kit torus.
                start=len(m.faces)
                m.torus((x,y*.61,z),1.81,.135,rust,axis="y",segments=16,sides=5)
                m.faces[start:]=[tuple(reversed(f)) for f in m.faces[start:]]
                for i in range(4):
                    a,b=1.78*cos(tau*i/8),1.78*sin(tau*i/8)
                    m.cylinder((x-a,y*.61,z-b),(x+a,y*.61,z+b),.07,.07,rust,4)
                m.cylinder((x,y*.61-.34,z),(x,y*.61+.34,z),.28,.28,iron,8)
    for z,w in ((11.22,8.54),(20,6.47),(23.14,12.95)):
        m.box((0,0,z),(w,5.84,.37),rust)
    for s in (-1,1):
        for x in (-1.8,1.8):
            m.cylinder((x,s*2.68,16.28),(x,s*5.85,5.35),.051,.051,SLATE,4)
        for z in (23.62,24.1):
            m.box((0,s*2.8,z),(12.95,.067,.067),iron)
        for x in (-6.4,-3.2,0,3.2,6.4):
            m.box((x,s*2.8,23.7),(.078,.078,.86),iron)


def vintner(m):
    # Bernkastel wine house. The upper frame is wider than the lane-level cellar.
    timber, cream = "#883f2c", "#f7eacd"
    m.box((0,0,.98),(3.34,7.7,1.96),"#c9b396")
    m.box((0,0,3.54),(3.42,7.8,3.16),cream)
    m.box((0,0,6.83),(5.16,8.48,3.46),cream)
    m.box((0,0,5.17),(5.29,8.6,.24),timber)
    m.box((0,0,8.5),(5.31,8.65,.21),timber)
    roof(m,5.52,8.87,8.59,14.01,SLATE,cream)
    m.box((0,-3.94,1.2),(1.72,.23,2.4),"#4c5445")
    for s in (-1,1):
        for z in (.18,.55,.92,1.29,1.66):
            rake(m,.81*s,z,0,z+.55,-4.08,.055,"#78745a")
        for j in (-2.67,0,2.67):
            glass(m,j,s*1.67,1.04,1.32,.81,"#926448",True)
        glass(m,s*.78,3.85,1.13,.77,.71,timber)
        for a,b,z,h in ((1.71,3.9,3.51,3.02),(2.58,4.24,6.88,3.31)):
            for x in (-a+.13,0,a-.13):
                panel(m,x,s*(b+.03),z,.18,h,timber)
            panel(m,0,s*b*1.013,z-h*.13,2*a,.15,timber)
            for i in range(-3,3):
                rake(m,1.25*i,z-h*.45,1.25*(i+1),z-h*.13,s*(a+.09),.12,timber,True)
            for i in range(-3,4):
                panel(m,1.25*i,s*(a+.06),z,.17,h,timber,True)
            for i in range(-2,3):
                glass(m,1.25*i,s*a,z+.42,.76,1.46,timber,True)
            panel(m,0,s*(a+.12),z-.48,b*2,.15,timber,True)
        for i in range(-3,4):
            m.box((s*2.08,i*1.22,5.02),(1.21,.2,.29),timber)
            m.cylinder((s*1.7,i*1.22,3.78),(s*2.46,i*1.22,4.96),.124,.124,timber,5)
        for z,x,w,h,b in ((3.87,.67,.95,1.65,3.91),(7.35,.84,1.26,1.47,4.25),
                          (10.45,.54,.67,.91,4.45)):
            for y in (b,-b):
                glass(m,s*x,y,z,w,h,timber,False,False,BLUE)
                # Diagonal lattice in the leaded glass.
                for k in (-1,1):
                    rake(m,s*x-w*.45,z+k*h*.46,s*x+w*.45,z-k*h*.46,
                         y*1.024,.048,IVORY)
        for v in (-1,1):
            rake(m,s*1.54,5.27,s*2.41,6.46,v*4.32,.19,timber)
            rake(m,s*2.59,8.61,0,13.93,v*4.49,.18,timber)
            rake(m,s*1.31,8.58,s*.59,12.37,v*4.49,.12,timber)
        for z in (8.74,9.74,11.28,12.42,13.21):
            panel(m,0,s*4.526,z,5.21*(14.01-z)/5.42,.15,timber)
    m.box((0,-4.11,2.78),(2.45,.45,.26),OAK)
    for i in range(-3,4):
        m.box((i*.32,-4.15,3.02),(.31,.38,.32),"#556741")
        m.box((i*.32,-4.19,3.22),(.19,.21,.14),"#b3383a")
    m.box((0,.63,13.57),(.54,.64,2),timber)
    m.box((0,.63,14.55),(.7,.82,.22),SLATE)


def townhall(m):
    # Saarbrücken Schlossplatz, axial double entry and off-centre bell tower.
    plaster, ashlar, charcoal = "#e7e1d3","#cabea8","#343946"
    m.box((0,0,4.71),(23.8,9,9.42),plaster)
    m.box((0,0,.29),(23.98,9.15,.58),ashlar)
    m.box((6,0,4.97),(4.55,9.5,9.94),"#f3edda")
    for z in (3.45,6.36,9.38):
        m.box((0,0,z),(24.14,9.53,.17),ashlar)
    for s in (-1,1):
        for i in range(12):
            x=(i-5.5)*2
            mid=x in (5,7)
            y=s*(4.75 if mid else 4.5)
            if mid:
                arch(m,x,y+s*.038,.12,2.15,.76,ashlar)
                arch(m,x,y+s*.078,.12,2.15,.61,OAK)
            else:
                glass(m,x,y,1.9,.86,1.59,ashlar)
            for z in (4.78,7.8):
                glass(m,x,y,z,.91,1.49 if z>5 else 1.86,ashlar)
        for x in (-3,-1,1,3):
            for z in (1.9,4.78,7.8):
                glass(m,x,11.9*s,z,.96,1.59,ashlar,True)
    m.box((6,-5.03,3.38),(4.35,1.26,.24),ashlar)
    for i in range(13):
        m.box((4.04+.326*i,-5.58,3.87),(.055,.058,.81),PANE)
    m.box((6,-5.58,4.31),(4.23,.12,.1),PANE)
    for z,w,d,u,v in ((9.46,24.3,9.65,21.5,6.87),(12.47,21.5,6.87,17.4,.15)):
        peak=12.47 if z<10 else 13.95
        m.add([(i*a/2,j*b/2,h) for a,b,h in ((w,d,z),(u,v,peak))
               for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],
              [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],charcoal)
    for s in (-1,1):
        for x in (-9.8,-6.9,-4,-1.1,1.8,6,10.02):
            m.box((x,s*3.89,10.64),(1.01,1.35,1.47),ashlar)
            glass(m,x,s*4.565,10.68,.67,1,IVORY)
            roof(m,1.33,1.73,11.33,11.81,SLATE,IVORY,x,s*3.89)
        face(m,4.84*s,[(3.35,9.43),(8.65,9.43),(7.81,10.17),(6,10.63),(4.19,10.17)],plaster)
        m.cylinder((6,s*4.82,9.96),(6,s*4.98,9.96),.41,.41,ashlar,10)
    m.box((6,0,14.18),(3.26,3.26,3.51),SLATE)
    for s in (-1,1):
        m.cylinder((6,1.63*s,14.65),(6,1.71*s,14.65),.74,.74,IVORY,16)
        m.cylinder((6,1.71*s,14.65),(6,1.79*s,14.65),.62,.62,charcoal,16)
        rake(m,6,14.65,6.42,14.93,s*1.84,.086,GOLD)
        rake(m,6,14.65,5.66,14.87,s*1.84,.118,GOLD)
        m.cylinder((6+1.63*s,0,14.65),(6+1.71*s,0,14.65),.74,.74,IVORY,16)
        m.cylinder((6+1.71*s,0,14.65),(6+1.79*s,0,14.65),.62,.62,charcoal,16)
        rake(m,0,14.65,.42,14.93,6+s*1.84,.086,GOLD,True)
        rake(m,0,14.65,-.34,14.87,6+s*1.84,.118,GOLD,True)
        if s<0:  # Both clock faces have positive x but opposite normals.
            m.faces[-2:]=[tuple(reversed(f)) for f in m.faces[-2:]]
    m.box((6,0,15.92),(3.53,3.53,.22),ashlar)
    m.cylinder((6,0,16),(6,0,17.81),1.31,1.31,charcoal,8)
    for i in range(8):
        x,y=6+1.22*cos(i*tau/8),1.22*sin(i*tau/8)
        m.cylinder((x,y,16),(x,y,17.86),.114,.114,ashlar,5)
    for z,p,a,b in [(17.81,18.19,1.46,1.1),(18.19,18.76,1.1,1.38),(18.76,19.28,1.38,1.19),
                    (19.28,20.06,1.19,.24),(20.06,20.73,.24,.059)]:
        m.cylinder((6,0,z),(6,0,p),a,b,charcoal,12)
    m.cylinder((6,0,20.62),(6,0,21.38),.079,.05,GOLD,6)
    m.box((6.32,0,21.17),(.69,.06,.24),GOLD)


def bauhaus(m):
    # Low perimeter, central roof lantern and asymmetrical openings on all sides.
    stucco, zinc, enamel = "#e6e3d8","#8e9497","#f7f6ec"
    m.box((0,0,1.71),(12.8,12.8,3.42),stucco)
    m.box((0,0,.17),(12.88,12.88,.34),"#79706b")
    m.box((0,0,3.42),(13.06,13.06,.146),zinc)
    m.box((0,0,4.14),(6.1,6.1,1.33),stucco)
    m.box((0,0,4.84),(6.26,6.26,.13),SLATE)
    m.box((0,0,4.93),(6.13,6.13,.061),zinc)
    m.box((2.44,2.36,5.05),(.71,.74,.5),stucco)
    m.box((2.44,2.36,5.32),(.8,.83,.09),SLATE)
    for side in (True,False):
        for s in (-1,1):
            if side:
                m.box((s*6.46,0,3.56),(.097,13,.18),SLATE)
            else:
                m.box((0,s*6.46,3.56),(13,.097,.18),SLATE)
            panel(m,0,s*3.08,4.17,4.85,.85,PANE,side)
            for i in range(-1,2):
                panel(m,i*1.58,s*3.11,4.17,1.48,.69,"#8caaad",side)
            if s==-1 and not side:
                windows=[(-4.22,1.92),(.12,1), (2.76,1), (4.87,1)]
                m.box((-1.94,-6.48,1.41),(1.42,.22,2.58),PANE)
                panel(m,-1.94,-6.61,1.41,1.23,2.42,"#787d65")
                panel(m,-1.94,-6.65,2.17,1.01,.71,"#93aeb3")
                m.box((-1.94,-6.85,2.84),(2.12,1.14,.11),SLATE)
                for i in range(2):
                    m.box((-1.94,-6.49-i*.32,.15-i*.08),(2.2,.56,.27-i*.13),zinc)
            elif s==-1:
                windows=[(-4.02,1.38),(-.52,2.14),(2.28,1)]
            elif side:
                windows=[(-3.77,1.38),(-1.24,1.12),(2.35,3.52)]
            else:
                windows=[(-3.23,3.08),(.44,1.46),(4.28,1.46)]
            for x,w in windows:
                glass(m,x,s*6.4,1.97,w,1.45,enamel,side,False,BLUE)
                if side:
                    m.box((s*6.49,x,1.16),(.27,w+.23,.088),zinc)
                else:
                    m.box((x,s*6.49,1.16),(w+.23,.27,.088),zinc)
                for i in range(int(w)):
                    panel(m,x-w/2+w*(i+1)/(int(w)+1),s*6.49,1.97,.071,1.44,enamel,side)
            x,y=(s*6.47,5.61) if side else (5.99,s*6.47)
            m.cylinder((x,y,.04),(x,y,3.46),.065,.065,zinc,6)
    m.box((-1.42,-6.71,1.12),(.068,.14,.29),zinc)
    for x in (-5.85,-.83):
        m.box((x,-6.51,.64),(.32,.23,.46),SLATE)
        for z in (.54,.66,.78):
            panel(m,x,-6.64,z,.26,.055,zinc)
    for i in range(-5,6):
        y=abs(i)<3
        for s in (-1,1):
            m.box((i,s*(4.75 if y else 3.2),3.51),(.026,3.14 if y else 6.35,.049),SLATE)
        m.box((i*.56,0,4.97),(.02,5.97,.031),SLATE)


def kaufhaus(m):
    # Four pointed vaults, projecting oriels and a steep tiled roof.
    red, sandstone, tile = "#b3483d","#912e29","#64644b"
    m.box((0,.63,2.38),(18.16,9.98,4.76),sandstone)
    m.box((0,0,7.23),(18.2,11.31,4.94),red)
    m.box((0,0,4.84),(18.44,11.53,.29),"#792d29")
    for x in (-6.6,-2.2,2.2,6.6):
        arch(m,x,-4.41,0,2.03,1.31,"#732c27")
        arch(m,x,-4.47,0,2,1.12,"#4f2e26")
        for i in range(-2,3):
            panel(m,x+i*.39,-4.51,1.38,.064,2.67,"#724232")
        # Narrow strips surround an actual opening above each pier.
        for i in range(10):
            u,v=i*tau/20,(i+1)*tau/20
            a,b=x+1.98*cos(u),x+1.98*cos(v)
            lo,hi=2.18+1.99*sin(u),2.18+1.99*sin(v)
            m.add([(a,y,lo) for y in (-5.68,-4.33)] + [(b,y,hi) for y in (-5.68,-4.33)]
                  + [(a,-5.68,4.76),(b,-5.68,4.76)],[(0,4,5,2),(0,2,3,1)],red)
    for x in (-8.8,-4.4,0,4.4,8.8):
        m.box((x,-5.04,2.38),(.49,1.3,4.76),red)
        for z in (.27,2.18):
            m.box((x,-5.04,z),(.68,1.53,.33),sandstone)
    m.box((0,-6,5.04),(12.47,1.09,.21),sandstone)
    for z in (5.14,6.01):
        m.box((0,-6.47,z),(12.47,.16,.12),sandstone)
    for i in range(-8,9):
        m.box((i*.76,-6.47,5.53),(.092,.092,.89),OAK)
    for x in (-4.2,0,4.2):
        glass(m,x,-5.66,7.46,2.13,2.59,sandstone)
        for dx in (-.7,.7):
            panel(m,x+dx,-5.789,7.46,.092,2.59,red)
        face(m,-5.79,[(x-1.23,8.72),(x+1.23,8.72),(x,9.4)],OAK)
    for x in (-6.22,-2.1,2.1,6.22):
        m.box((x,-5.89,6.58),(.6,.59,.19),sandstone)
        m.cylinder((x,-5.91,6.64),(x,-5.91,8.06),.32,.19,IVORY,6)
        m.cylinder((x,-5.91,8.08),(x,-5.91,8.47),.21,.17,GOLD,6)
        m.cylinder((x,-5.91,8.67),(x,-5.91,9.41),.46,.041,IVORY,6)
    for s in (-1,1):
        x,y=s*8.46,-5.66
        m.cylinder((x,y,3.8),(x,y,5.54),.21,1.28,sandstone,8)
        m.cylinder((x,y,5.54),(x,y,9.28),1.25,1.25,OAK,8)
        for z in (5.56,6.41,8.21,9.25):
            m.cylinder((x,y,z),(x,y,z+.13),1.33,1.33,GOLD,8)
        for k in range(8):
            dx,dy=cos(tau*k/8),sin(tau*k/8)
            m.box((x+1.22*dx,y+1.22*dy,7.68),(.099,.099,2.66),IVORY)
            m.cylinder((x+1.17*dx,y+1.17*dy,5.97),
                       (x+1.17*dx,y+1.17*dy,6.31),.21,.28,IVORY,5)
        for i in range(6):
            r=1.44-i*.23
            m.cylinder((x,y,9.35+i*.8),(x,y,10.15+i*.8),r,r-.23,
                       (tile,IVORY,"#577568",GOLD)[i%4],8)
        m.cylinder((x,y,14.1),(x,y,15.1),.072,.048,GOLD,6)
        for i in range(-6,7):
            h=8.91-abs(i)*1.21
            m.box((s*9.18,i*.88,9.54+h/2),(.26,.9,h),red)
            m.box((s*9.18,i*.88,9.54+h),(.39,.95,.18),OAK)
        for z in (2.24,7.38,11.23,14.94):
            for tx in ((-2.63,0,2.63) if z<12 else (0,)):
                glass(m,tx,s*(9.32 if z>10 else 9.11),z,.81,1.43,sandstone,True)
    roof(m,11.51,18.31,9.71,17.92,tile,red,across=True)
    for x,y,z in [(-4.81,-4.46,11.21),(0,-4.46,11.21),(4.81,-4.46,11.21),
                  (-2.44,-2.66,13.71),(2.44,-2.66,13.71)]:
        m.box((x,y,z+.57),(1.18,1.34,1.2),tile)
        m.box((x,y,z+1.23),(1.47,1.58,.2),OAK)
        glass(m,x,y-.67,z+.73,.81,.72,OAK,False,False)
    for x in range(-7,8,2):
        for z in (2.27,7.11):
            glass(m,x,5.66,z,1.06,2.19,sandstone)


def pilatus(m):
    # Trompe l'oeil architecture is flush with the plaster. Six window axes
    # flank the painted portico, below a broad low-pitched alpine roof.
    plaster, sienna, ochre, shingle = "#f4e8cf","#a95d43","#d7a068","#574a3e"
    m.box((0,0,3.55),(18,10.44,7.1),plaster)
    m.box((0,0,.26),(18.12,10.53,.52),"#beaa91")
    m.box((0,0,6.98),(18.27,10.62,.19),OAK)
    roof(m,10.44,18.04,7.1,9.32,shingle,plaster,across=True)
    for s in (-1,1):
        # Extend only the tiles so the painted gables stay on the end walls.
        m.add([(x,s*y,z) for x in (-9.81,9.81)
               for y,z in ((0,9.46),(6.13,6.85),(6.13,6.68),(0,9.29))],
              [(0,1,5,4),(1,2,6,5),(2,3,7,6),(0,3,2,1),(4,5,6,7)]
              if s==-1 else [(4,5,1,0),(5,6,2,1),(6,7,3,2),(1,2,3,0),(7,6,5,4)],shingle)
        m.box((0,s*6.11,6.76),(19.75,.16,.25),OAK)
        for i in range(1,8):
            m.box((0,s*i*.76,9.476-i*.323),(19.54,.085,.071),"#806c55")
        m.box((s*3.5,0,9.61),(.72,.79,1.55),plaster)
        m.box((s*3.5,0,10.42),(.91,.97,.18),shingle)
        roof(m,.93,1.11,10.52,10.85,shingle,plaster,s*3.5,0,True)
        for x in (-8.66,8.66):
            panel(m,x,s*5.25,3.54,.63,6.78,sienna)
            panel(m,x,s*5.28,3.54,.31,6.78,ochre)
        panel(m,0,s*5.29,6.15,17.97,.23,sienna)
        panel(m,0,s*5.31,6.34,17.97,.13,ochre)
        for x in (-7.36,-4.62,-2.12,2.12,4.62,7.36):
            for z in (1.84,5.26):
                panel(m,x,s*5.25,z,1.49,1.94,sienna)
                glass(m,x,s*5.26,z,1.01,1.3,OAK)
                panel(m,x,s*5.31,z-.94,1.67,.17,ochre)
                face(m,s*5.32,[(x-.98,z+.77),(x+.98,z+.77),(x,z+1.32)],sienna)
                face(m,s*5.34,[(x-.63,z+.86),(x+.63,z+.86),(x,z+1.18)],ochre)
            for dx in (-.56,0,.56):
                panel(m,x+dx,s*5.27,3.46,.11,1.67,ochre)
            face(m,s*5.29,[(x-.62,.84),(x,.42),(x+.62,.84)],sienna)
        for y in (-4.13,-2.43,-.77,.77,2.43,4.13):
            for z in (1.84,5.26):
                panel(m,y,s*9.05,z,1.24,1.89,ochre,True)
                glass(m,y,s*9.06,z,.83,1.34,OAK,True)
            for dx in (-.44,.44):
                panel(m,y+dx,s*9.07,3.53,.092,1.74,sienna,True)
        for y in (-1.75,1.75):
            glass(m,y,s*9.07,7.49,.62,.75,ochre,True)
        for y in (-4.88,4.88):
            panel(m,y,s*9.09,3.55,.52,6.98,sienna,True)
        rake(m,-4.95,6.63,0,7.18,s*9.12,.18,ochre,True)
        rake(m,4.95,6.63,0,7.18,s*9.12,.18,ochre,True)
        arch(m,0,s*5.28,0,1.94,.76,OAK)
    arch(m,0,-5.37,2.86,5.47,1.32,"#b58c65")
    arch(m,0,-5.4,3.14,5.37,1.07,"#819398")
    for x in (-1.24,-.91,.91,1.24):
        panel(m,x,-5.46,1.57,.23,3.14,sienna)
        panel(m,x,-5.47,1.57,.091,3.14,ochre)
    face(m,-5.51,[(-1.7,3.03),(1.7,3.03),(0,3.79)],sienna)
    panel(m,0,-5.54,3.06,3.48,.13,ochre)
    for x,h,color in [(-.64,.87,sienna),(0,1.19,IVORY),(.56,.91,OAK)]:
        face(m,-5.45,[(x-.32,3.77),(x+.32,3.77),(x,3.77+h)],color)
        m.cylinder((x,-5.45,3.84+h),(x,-5.48,3.84+h),.145,.145,ochre,7)


def models(Mesh):
    for slug,state,title,build in [
        ("knochenhaueramtshaus","ni","Knochenhaueramtshaus, Hildesheim",guild),
        ("goethe-haus","he","Frankfurter Goethe-Haus, Frankfurt am Main",goethe),
        ("zollverein","nw","Zeche Zollverein, Schacht XII, Essen",colliery),
        ("spitzhaeuschen","rp","Spitzhäuschen, Bernkastel-Kues",vintner),
        ("altes-rathaus","sl","Altes Rathaus, Saarbrücken",townhall),
        ("haus-am-horn","th","Haus Am Horn, Weimar",bauhaus),
        ("historisches-kaufhaus","bw","Historisches Kaufhaus, Freiburg im Breisgau",kaufhaus),
        ("pilatushaus","by","Pilatushaus, Oberammergau",pilatus),
    ]:
        mesh=Mesh(slug)
        build(mesh)
        yield slug,state,title,mesh
