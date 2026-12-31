"""Short sections of German residential streets for repeating lots, in metres."""

TRIM, GLASS, ZINC = "#E8E2CF", "#395061", "#58636B"


def panes(m, x, y, z, width=1.35, height=1.55, divided=True):
    side = -1 if y < 0 else 1
    m.box((x, y, z), (width + .18, .16, height + .18), TRIM)
    m.box((x, y + side * .086, z), (width, .046, height), GLASS)
    if divided:
        m.box((x, y + side * .12, z), (.065, .05, height), TRIM)
        m.box((x, y + side * .12, z + height * .21), (width, .045, .062), TRIM)


def ends(m, width, levels, spacing):
    for side in (-1, 1):
        for i in range(levels):
            for y in (-2.05, 2.05):
                z = i * spacing + 1.65
                m.box((side * width / 2, y, z), (.12, 1.45, 1.58), TRIM)
                m.box((side * (width / 2 + .06), y, z), (.07, 1.26, 1.38), GLASS)


def britz(m):
    # Three repeated two-storey bays with projecting brick porch walls.
    m.box((0, 0, 3.03), (15, 7.6, 6.06), "#B43B2C")
    m.box((0, 0, .21), (15.08, 7.68, .42), "#784537")
    m.box((0, 0, 6.11), (15.3, 7.9, .18), ZINC)
    m.box((0, 0, 6.22), (15.12, 7.72, .07), "#83847C")
    for x in (-5, 0, 5):
        for z in (1.72, 4.65):
            panes(m, x - .9, -3.8, z, 1.73, 1.57)
            panes(m, x, 3.8, z, 2.62, 1.68)
        panes(m, x + 1.27, -3.8, 4.58, .92, 1.28, False)
        m.box((x + 1.25, -3.83, 1.29), (1.23, .14, 2.58), "#253739")
        panes(m, x + 1.25, -3.93, 1.96, .77, .68, False)
        m.box((x + .42, -4.33, 1.36), (.29, 1.1, 2.72), "#8A3B29")
        for i in range(12):
            m.box((x + .42, -4.89, .15 + i * .215), (.295, .035, .02), "#CC8D6C")
        m.box((x + 1.23, -4.36, 2.72), (2.12, 1.32, .14), ZINC)
        m.box((x + 1.3, -4.36, .12), (1.46, 1.16, .24), "#A35841")
        m.box((x - 2.33, -3.86, 3.01), (.085, .105, 6.02), ZINC)
    ends(m, 15, 2, 2.89)
    return m


def haidhausen(m):
    # Weißenburger Straße 39. Paired outer windows, a shallow central oriel,
    # four residential floors above shop windows and a carriage door.
    wall, trim = "#C3B9AA", "#F5E9D4"
    m.box((0, 0, 8), (16, 9.5, 16), wall)
    m.box((0, -4.92, 10.36), (3.25, .6, 11.28), trim)
    for z, d in [(3.38, 9.96), (9.94, 10.65), (15.82, 10.77)]:
        m.box((0, 0, z), (16.34, d, .23), trim)
        m.box((0, 0, z - .19), (16.15, d - .05, .16), "#A29681")
    for i in range(4):
        z = 5 + i * 3.05
        for x in (-6.77, -5.31, -3.08, 0, 3.08, 5.31, 6.77):
            y = -5.22 if x == 0 else -4.75
            panes(m, x, y, z, 1.05, 1.82)
            if i in (1, 3):
                m.box((x, y - .12, z + 1.08), (1.42, .24, .12), trim)
                m.box((x, y - .13, z + 1.25), (.55, .28, .23), trim)
        for x in (-6, -3, 0, 3, 6):
            panes(m, x, 4.75, z, 1.38, 1.75, False)
    for x in (-6, -2, 2):
        panes(m, x, -4.75, 1.56, 3.24, 2.42)
        m.box((x, -5.06, 2.91), (3.68, .75, .26), "#2D5143")
    m.box((6, -4.8, 1.49), (2.54, .23, 2.98), "#613E2E")
    for x in (5.43, 6.57):
        m.box((x, -4.94, 1.08), (.96, .12, 1.76), "#855734")
        m.box((x, -4.94, 2.36), (.94, .08, .55), GLASS)
    m.roof(16.52, 10.87, 16, 18.9, ZINC)
    for x in (-5, 0, 5):
        m.box((x, -3, 16.65), (1.97, 2.14, 1.6), ZINC)
        panes(m, x, -4.07, 16.98, 1.24, .7, False)
        m.box((x - .63, 1.26, 18.6), (.77, 1.2, 2.27), "#9A8171")
    ends(m, 16, 5, 3.1)
    return m


def marzahn(m):
    # Short section of a renovated panel block. Alternating paired loggias.
    m.box((0, 0, 7.25), (16, 9.2, 14.5), "#D2CAB2")
    m.box((0, 0, 14.58), (16.23, 9.48, .19), "#727B83")
    m.box((0, -4.69, 7.25), (3.35, .29, 14.5), "#E5D6A9")
    for i in range(5):
        z = i * 2.9
        m.box((0, 0, z + .03), (16.03, 9.26, .05), "#8D8E87")
        if i:
            panes(m, 0, -4.85, z + 1, 1.62, 1.15)
        for x in (-6, -3, 0, 3, 6):
            panes(m, x, 4.62, z + 1.68, 2, 1.4, False)
        for x in (-6.4, -3.3, 3.3, 6.4):
            panes(m, x, -4.63, z + 1.52, 2.37, 1.96)
            m.box((x, -5.19, z + .15), (3.08, 1.23, .24), "#ABB1AE")
            m.box((x, -5.77, z + .63), (3.04, .1, .87), "#658DA1" if i % 2 else "#879CA6")
            m.box((x, -5.77, z + 1.13), (3.09, .11, .065), ZINC)
        for x in (-7.94, -4.85, -1.79, 1.79, 4.85, 7.94):
            m.box((x, -5.18, z + 1.52), (.1, 1.2, 2.74), TRIM)
    m.box((0, -4.92, 1.22), (1.94, .32, 2.44), "#2B4856")
    m.box((0, -5.44, 2.54), (3.24, 1.23, .17), ZINC)
    ends(m, 16, 5, 2.9)
    return m


def biq(m):
    # Four floors behind banks of louvres and a smaller lime penthouse.
    lime = "#BECA48"
    m.box((0, 0, 6.05), (16.3, 10, 12.1), "#424C4B")
    m.box((0, 0, 13.52), (11.4, 8.06, 2.84), lime)
    m.box((0, 0, 15), (11.63, 8.29, .17), TRIM)
    for side in (-1, 1):
        panes(m, -.95, side * 4.03, 13.44, 2.2, 1.42)
        panes(m, 1.2, side * 4.03, 13.44, .68, 1.42, False)
        for i in range(4):
            z = 1.53 + 3 * i
            for j in range(16):
                x = j - 7.5
                if j in (3, 4, 5, 10, 11, 12):
                    m.box((x, side * 5.04, z), (.95, .18, 2.73), "#233C48")
                else:
                    angle = .31 if j < 8 else -.44
                    m.box((x, side * 5.56, z), (.99, .14, 2.85), TRIM, angle)
                    m.box((x, side * 5.57, z), (.837, .19, 2.62),
                          ("#739744", "#92A449", "#476E60")[(j + i) % 3], angle)
            m.box((3.5, side * 5.82, z - .98), (2.92, .08, 1.02), "#658179")
            m.box((3.5, side * 5.84, z - .4), (3.04, .11, .1), TRIM)
    for i in range(5):
        m.box((0, 0, .11 + i * 3), (16.63, 11.92, .21), TRIM)
    for side in (-1, 1):
        m.box((8.16 * side, 0, 6.13), (.14, 4.35, 11.9), lime)
    ends(m, 16.3, 4, 3)
    return m


def models(Mesh):
    yield "britz", "be", "Reihenhäuser, Britz", britz(Mesh("britz"))
    yield "haidhausen", "by", "Weißenburger Straße 39, München", haidhausen(Mesh("haidhausen"))
    yield "marzahn", "be", "Mehrower Allee, Marzahn", marzahn(Mesh("marzahn"))
    yield "biq", "hh", "BIQ, Hamburg-Wilhelmsburg", biq(Mesh("biq"))
