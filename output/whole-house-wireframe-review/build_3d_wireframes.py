"""Render four true 3D wireframe views of the Jaipur house massing.

This is a procedural review illustration only. It uses approximate room and
volume extents from the supplied plans; it does not create or modify a GLB,
walkthrough, maintained 3D model, or construction geometry.
"""

from dataclasses import dataclass
from math import sqrt
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


OUT = Path(__file__).parent
FONT = "/System/Library/Fonts/Avenir Next.ttc"
S = 2
W, H = 1900, 1400
PLOT_BOX = (65, 185, 1420, 1280)

# Feet in source drawings. East/road is y=0, west/rear y=60. x=0 is south.
GF = 0.0
FF = 11.25                 # first finished floor, stair section
TERRACE = 22.25            # second/terrace finished floor, stair section
HALL_TOP = 31.75           # illustrative only; terrace room height not supplied


def f(size):
    return ImageFont.truetype(FONT, size * S)


def dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def norm(a):
    q = sqrt(dot(a, a))
    return tuple(x/q for x in a)


def between(a, b):
    return tuple((x+y)/2 for x, y in zip(a, b))


@dataclass
class Edge:
    a: tuple
    b: tuple
    color: str
    width: float = 2
    dashed: bool = False


@dataclass
class Face:
    pts: tuple
    fill: str
    normal: tuple


class Scene:
    def __init__(self):
        self.edges = []
        self.faces = []

    def edge(self, a, b, color="#3f5967", width=2.2, dashed=False):
        self.edges.append(Edge(a, b, color, width, dashed))

    def path(self, pts, color="#3f5967", width=2.2, dashed=False, closed=False):
        for a, b in zip(pts, pts[1:]):
            self.edge(a, b, color, width, dashed)
        if closed:
            self.edge(pts[-1], pts[0], color, width, dashed)

    def face(self, pts, fill, normal=(0, 0, 1)):
        self.faces.append(Face(tuple(pts), fill, normal))

    def rect(self, x0, y0, x1, y1, z, color="#3f5967", width=2.2,
             fill=None, dashed=False):
        pts = [(x0,y0,z), (x1,y0,z), (x1,y1,z), (x0,y1,z)]
        if fill:
            self.face(pts, fill)
        self.path(pts, color, width, dashed, True)

    def wall(self, a, b, z0, z1, fill=None, color="#59717b", width=2):
        a0 = (a[0],a[1],z0); b0 = (b[0],b[1],z0)
        a1 = (a[0],a[1],z1); b1 = (b[0],b[1],z1)
        if fill:
            self.face((a0,b0,b1,a1), fill, (b[1]-a[1],a[0]-b[0],0))
        for u,v in [(a0,b0),(a1,b1),(a0,a1),(b0,b1)]:
            self.edge(u,v,color,width)

    def post(self, x, y, z0, z1, color="#4d7283", width=3.4):
        self.edge((x,y,z0),(x,y,z1),color,width)


def make_scene():
    s = Scene()
    gray = "#96a8ae"
    shell = "#365767"
    core = "#278e95"
    terrace = "#ba874a"
    hall = "#647f9d"
    balcony = "#b27a72"

    # Plot outline and east road edge. Dashed because this is a review massing.
    s.rect(0,0,27,60,GF,"#c1cace",1.5,dashed=True)
    s.edge((0,0,GF),(27,0,GF),"#b67d51",3)

    # Ground and first floor slabs. The ground is enclosed except for the
    # northeast/front parking bay; no load path is asserted by this drawing.
    for z in (GF,FF):
        s.rect(0,10,27,60,z,shell,3.2,fill="#f0f5f7")
    s.rect(0,10,27,60,TERRACE,terrace,3.2,fill="#fbf4e6")

    # Full height perimeter edges and approximate ground-floor enclosure.
    for x,y in [(0,10),(27,10),(0,60),(27,60)]:
        s.post(x,y,GF,TERRACE,shell,3.1)
    for a,b in [((0,10),(0,60)),((0,60),(27,60)),((27,30),(27,60)),
                ((0,10),(15,10)),((15,10),(15,30))]:
        s.wall(a,b,GF,FF,fill="#e4edf1",color="#617d89",width=2.3)
    # Parking front is an open bay below Bedroom 3. Schematic edge posts only.
    for x,y in [(15,10),(27,10),(27,30)]:
        s.post(x,y,GF,FF,"#557688",3.6)
    s.edge((15,10,FF),(27,10,FF),shell,3.0)

    # First floor envelope; detailed doors/windows stay in the architect plan.
    for a,b in [((0,10),(27,10)),((27,10),(27,60)),((27,60),(0,60)),((0,60),(0,10))]:
        s.wall(a,b,FF,TERRACE,fill="#e9f2f4",color=shell,width=2.7)

    # First-floor front balcony/open edge shown on plans. Low upstand is solid;
    # dashed upper line warns that actual rail/guard is not yet specified.
    s.rect(0,5,15,10,FF,balcony,2.2,fill="#f8eeee")
    s.wall((0,5),(15,5),FF,FF+0.75,color=balcony,width=2.2)
    s.edge((0,5,FF+3.25),(15,5,FF+3.25),balcony,1.9,True)
    for x in (0,15):
        s.edge((x,5,FF+0.75),(x,5,FF+3.25),balcony,1.7,True)

    # Vertical circulation: core is carried across both main floors and the
    # terrace. Rectangles identify position, not lift installation geometry.
    for z in (GF,FF,TERRACE):
        s.rect(18,25,27,47,z,core,2.2)
        s.rect(22,42,27,47,z,core,2.6)
    for x,y in [(18,25),(27,25),(18,47),(27,47),(22,42)]:
        s.post(x,y,GF,TERRACE,core,1.9)
    s.edge((18,25,TERRACE),(18,42,TERRACE),core,2.6)

    # Open terrace, with low front upstand and a dashed, unverified guard line.
    s.wall((0,10),(15,10),TERRACE,TERRACE+0.75,color=terrace,width=2.4)
    s.edge((0,10,TERRACE+3.25),(15,10,TERRACE+3.25),terrace,1.8,True)
    for a,b in [((15,10),(27,10)),((0,10),(0,43)),((27,10),(27,25))]:
        s.wall(a,b,TERRACE,TERRACE+3.25,color=terrace,width=2.0)

    # L-shaped terrace hall and wet/lift zone. Its roof height is illustrative;
    # the actual terrace room section has not been supplied.
    roof_xy = [(0,43),(27,43),(27,60),(11,60),(11,55.5),(0,55.5)]
    roof = [(x,y,HALL_TOP) for x,y in roof_xy]
    s.face(roof,"#e6edf5")
    s.path(roof,hall,3.1,closed=True)
    for a,b in zip(roof_xy,roof_xy[1:]+roof_xy[:1]):
        s.wall(a,b,TERRACE,HALL_TOP,fill="#eaf0f6",color=hall,width=2.3)
    # OTS is deliberately left unroofed at the southwest rear corner.
    s.rect(0,55.5,11,60,TERRACE,"#84a9ae",1.8,dashed=True)

    # Stair head on the terrace: an open frame, roof condition not defined.
    stair_top = HALL_TOP-1.0
    for x,y in [(18,25),(27,25),(18,43),(27,43)]:
        s.edge((x,y,TERRACE),(x,y,stair_top),core,1.7,True)
    s.rect(18,25,27,43,stair_top,core,1.8,dashed=True)
    return s


SCENE = make_scene()


class Camera:
    def __init__(self, direction):
        self.view = norm(direction)
        self.right = norm((-self.view[1],self.view[0],0))
        self.up = norm((-self.view[2]*self.right[1],
                        self.view[2]*self.right[0],
                        self.view[0]*self.right[1]-self.view[1]*self.right[0]))
        # The up-vector above is the cross product of view and right.

    def raw(self, pt):
        return dot(pt,self.right), dot(pt,self.up)

    def depth(self, pt):
        return dot(pt,self.view)


def draw_dashed(d, a, b, fill, width=2, unit=12):
    dx,dy = b[0]-a[0],b[1]-a[1]
    ln = sqrt(dx*dx+dy*dy)
    n = max(1,int(ln/unit))
    for i in range(0,n,2):
        u=i/n;v=min(i+1,n)/n
        d.line(((a[0]+dx*u,a[1]+dy*u),(a[0]+dx*v,a[1]+dy*v)),fill=fill,width=width)


def draw_view(filename, title, subtitle, direction, callouts, notes):
    camera = Camera(direction)
    scene = SCENE
    pts = [p for e in scene.edges for p in (e.a,e.b)]
    pts += [p for face in scene.faces for p in face.pts]
    raw = [camera.raw(p) for p in pts]
    xmin,xmax = min(p[0] for p in raw),max(p[0] for p in raw)
    ymin,ymax = min(p[1] for p in raw),max(p[1] for p in raw)
    x0,y0,x1,y1 = PLOT_BOX
    scale = min((x1-x0)/(xmax-xmin),(y1-y0)/(ymax-ymin))*0.92
    cx,cy = (xmin+xmax)/2,(ymin+ymax)/2
    ox,oy = (x0+x1)/2,(y0+y1)/2

    def proj(p):
        x,y = camera.raw(p)
        return ((ox+(x-cx)*scale)*S,(oy-(y-cy)*scale)*S)

    im = Image.new("RGB",(W*S,H*S),"#f8f9f7")
    d = ImageDraw.Draw(im,"RGBA")
    d.text((70*S,55*S),title,font=f(42),fill="#1c303b")
    d.text((70*S,116*S),subtitle,font=f(23),fill="#5d6e76")
    d.line(((70*S,165*S),(1830*S,165*S)),fill="#c4ced1",width=2*S)

    # Faint transparent surface planes create depth while keeping linework
    # visible through the building, as a proper wireframe review.
    visible_faces=[]
    for face in scene.faces:
        if dot(face.normal,camera.view)>-0.05:
            mid=tuple(sum(q[i] for q in face.pts)/len(face.pts) for i in range(3))
            visible_faces.append((camera.depth(mid),face))
    for _,face in sorted(visible_faces):
        d.polygon([proj(p) for p in face.pts],fill=face.fill+"4c")

    # Distant lines first, near lines last. Dashed lines are unverified guards,
    # plot boundary or the possible stair-head enclosure.
    for edge in sorted(scene.edges,key=lambda e:camera.depth(between(e.a,e.b))):
        a,b=proj(edge.a),proj(edge.b)
        fill=edge.color
        width=max(2,round(edge.width*S))
        if edge.dashed:
            draw_dashed(d,a,b,fill,width,13*S)
        else:
            d.line((a,b),fill=fill,width=width,joint="curve")

    # Numbered 3D anchors keep labels out of the geometry.
    for number,point,color in callouts:
        x,y=proj(point)
        r=20*S
        d.ellipse((x-r,y-r,x+r,y+r),fill="#ffffff",outline=color,width=3*S)
        bb=d.textbbox((0,0),str(number),font=f(21))
        d.text((x-(bb[2]-bb[0])/2,y-(bb[3]-bb[1])/2-3*S),str(number),font=f(21),fill=color)

    # Sidebar identifies visible massing features, not construction claims.
    sx,sy=1470*S,245*S
    d.rounded_rectangle((sx,sy,1840*S,1210*S),radius=18*S,fill="#ffffff",outline="#d6dfe0",width=2*S)
    d.text((1500*S,280*S),"READ THIS VIEW",font=f(27),fill="#263c48")
    yy=355*S
    for number,label,color in notes:
        r=18*S
        d.ellipse((1502*S,yy,1502*S+2*r,yy+2*r),fill="#ffffff",outline=color,width=3*S)
        d.text((1513*S,yy+2*S),str(number),font=f(20),fill=color)
        lines=label.split("\n")
        for i,row in enumerate(lines):
            d.text((1555*S,yy+i*32*S),row,font=f(20),fill="#41535d")
        yy += (len(lines)*32+32)*S
    d.line(((1500*S,1040*S),(1810*S,1040*S)),fill="#d8e0e1",width=2*S)
    for i,row in enumerate(["East/road = front.","Diagrammatic massing only.","Roof-room height illustrative.","Dashed = unresolved detail."]):
        d.text((1500*S,(1060+i*32)*S),row,font=f(18),fill="#657780")

    d.line(((70*S,1310*S),(1830*S,1310*S)),fill="#c4ced1",width=2*S)
    d.text((70*S,1330*S),"REVIEW WIREFRAME  •  not a measured model or structural, facade, terrace or lift approval",font=f(20),fill="#65767d")
    out=OUT/filename
    im.resize((W,H),Image.Resampling.LANCZOS).save(out,optimize=True)
    print(out)


def main():
    views=[
        ("3d-wireframe-front-east.png","01 / FRONT-EAST WIREFRAME",
         "Street-facing massing, looking toward the west/rear",(-65,-85,45),
         [(1,(22,17,5),"#4d7283"),(2,(22,12,17),"#365767"),
          (3,(7,7,FF+1),"#b27a72"),(4,(15,51,HALL_TOP),"#647f9d")],
         [(1,"Open parking bay\non ground floor","#4d7283"),
          (2,"Bedroom 3 volume\nabove parking","#365767"),
          (3,"Front balcony/open\nedge; guard TBD","#b27a72"),
          (4,"Rear terrace hall\nroof outline","#647f9d")]),
        ("3d-wireframe-rear-west.png","02 / REAR-WEST WIREFRAME",
         "Rear massing, looking toward the east/road",(65,85,45),
         [(1,(4,57,TERRACE),"#84a9ae"),(2,(20,56,17),"#365767"),
          (3,(17,57,HALL_TOP),"#647f9d"),(4,(24,43,19),"#278e95")],
         [(1,"Rear OTS/shaft\nstays open","#84a9ae"),
          (2,"Bedroom zones\nstack below","#365767"),
          (3,"Partial terrace\nhall roof","#647f9d"),
          (4,"Lift/stair core\ncontinues upward","#278e95")]),
        ("3d-wireframe-south-side.png","03 / SOUTH-SIDE WIREFRAME",
         "Long-side view showing the front-to-rear sequence",(-90,-28,32),
         [(1,(5,14,4),"#b67d51"),(2,(5,31,14),"#365767"),
          (3,(4,51,18),"#365767"),(4,(8,23,TERRACE),"#ba874a")],
         [(1,"Kitchen is toward\nthe east/front","#b67d51"),
          (2,"Living sits in\nthe middle","#365767"),
          (3,"Rear rooms are\ntoward the west","#365767"),
          (4,"Open terrace\nabove front half","#ba874a")]),
        ("3d-wireframe-roof-oblique.png","04 / ROOF-OBLIQUE WIREFRAME",
         "High view of open terrace, roof hall and vertical core",(60,-55,105),
         [(1,(8,22,TERRACE),"#ba874a"),(2,(15,53,HALL_TOP),"#647f9d"),
          (3,(23,35,TERRACE+2),"#278e95"),(4,(8,10,TERRACE+1),"#b67d51")],
         [(1,"Large open terrace\ntoward the east","#ba874a"),
          (2,"Enclosed hall at\nthe west/rear","#647f9d"),
          (3,"Stair and lift\non north side","#278e95"),
          (4,"Front edge guard\ndetail unresolved","#b67d51")]),
    ]
    for args in views:
        draw_view(*args)

    # A compact index image; the four full-resolution views remain available
    # individually for close inspection.
    names = [view[0] for view in views]
    thumb_w, thumb_h, gap = 1180, 870, 24
    sheet = Image.new("RGB", (2*thumb_w+3*gap, 2*thumb_h+3*gap), "#e9eeed")
    for i,name in enumerate(names):
        src = Image.open(OUT/name).convert("RGB")
        src.thumbnail((thumb_w,thumb_h),Image.Resampling.LANCZOS)
        x=gap+(i%2)*(thumb_w+gap)
        y=gap+(i//2)*(thumb_h+gap)
        sheet.paste(src,(x,y))
    out=OUT/"3d-wireframe-four-views.png"
    sheet.save(out,optimize=True)
    print(out)


if __name__ == "__main__":
    main()
