"""Architectural 3D cutaways for whole-house layout confirmation.

First-floor walls, columns and openings are read from the maintained traced
architect plan. Ground-floor and terrace adaptations are review traces from
the supplied Plan-8 sheets. Nothing here edits the maintained model.
"""

import json
from dataclasses import dataclass
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from build_3d_wireframes import Camera, dot, between, draw_dashed


HERE = Path(__file__).parent
GEOM = json.loads((HERE.parent / "jaipur-home/model/plan-geometry.json").read_text())
FONT = "/System/Library/Fonts/Avenir Next.ttc"
S = 2
W,H = 2400,1700
CUT = 4.5  # feet; explicit cutaway height for visibility, not a ceiling level
WALL = "#405e6a"
PART = "#6b8189"
DOOR = "#bd7149"
WINDOW = "#2a98a9"
CORE = "#238b90"


def f(size):
    return ImageFont.truetype(FONT,size*S)


@dataclass
class Edge:
    a: tuple
    b: tuple
    color: str
    width: float=1.6
    dashed: bool=False


@dataclass
class Surface:
    pts: tuple
    color: str
    alpha: int


class Cutaway:
    def __init__(self):
        self.edges=[]
        self.surfaces=[]
        self.labels=[]

    def edge(self,a,b,color=WALL,width=1.6,dashed=False):
        self.edges.append(Edge(a,b,color,width,dashed))

    def path(self,pts,color=WALL,width=1.6,dashed=False,closed=False):
        for a,b in zip(pts,pts[1:]):self.edge(a,b,color,width,dashed)
        if closed:self.edge(pts[-1],pts[0],color,width,dashed)

    def surface(self,pts,color,alpha=40):
        self.surfaces.append(Surface(tuple(pts),color,alpha))

    def floor_rect(self,box,color,alpha=74,outline=None):
        x0,y0,x1,y1=box
        pts=[(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0)]
        self.surface(pts,color,alpha)
        if outline:self.path(pts,outline,1.25,closed=True)

    def wall_span(self,axis,fixed,a,b,z0,z1,color=PART,alpha=55):
        if b-a<0.03 or z1-z0<0.03:return
        if axis=="x":
            pts=((a,fixed,z0),(b,fixed,z0),(b,fixed,z1),(a,fixed,z1))
        else:
            pts=((fixed,a,z0),(fixed,b,z0),(fixed,b,z1),(fixed,a,z1))
        self.surface(pts,"#e1eaed",alpha)
        self.path(pts,color,1.5,closed=True)

    def feature_line(self,axis,fixed,a,b,z,color,width=2.2):
        if axis=="x":p=(a,fixed,z);q=(b,fixed,z)
        else:p=(fixed,a,z);q=(fixed,b,z)
        self.edge(p,q,color,width)

    def jamb(self,axis,fixed,at,z0,z1,color):
        if axis=="x":p=(at,fixed,z0);q=(at,fixed,z1)
        else:p=(fixed,at,z0);q=(fixed,at,z1)
        self.edge(p,q,color,2.4)

    def wall(self,w,override_openings=None,cut=CUT):
        x0,y0,x1,y1=w["bounds"]
        axis="x" if x1-x0>y1-y0 else "y"
        fixed=(y0+y1)/2 if axis=="x" else (x0+x1)/2
        start,end=(x0,x1) if axis=="x" else (y0,y1)
        openings=w.get("openings",[]) if override_openings is None else override_openings
        openings=sorted((o for o in openings if o.get("end",0)>start and o.get("start",0)<end),key=lambda o:o["start"])
        col=WALL if "perimeter" in w["name"].lower() else PART
        cursor=start
        for o in openings:
            aa=max(start,min(end,o["start"]));bb=max(start,min(end,o["end"]))
            self.wall_span(axis,fixed,cursor,aa,0,cut,col)
            kind=o.get("kind")
            sill=float(o.get("sill") or 0)
            lintel=float(o.get("lintel") or 8.25)
            if kind=="window":
                self.wall_span(axis,fixed,aa,bb,0,min(sill,cut),col)
                if lintel<cut:self.wall_span(axis,fixed,aa,bb,lintel,cut,col)
                if sill<cut:
                    self.feature_line(axis,fixed,aa,bb,sill,WINDOW)
                    for at in (aa,bb):self.jamb(axis,fixed,at,sill,min(lintel,cut),WINDOW)
            else:
                if lintel<cut:self.wall_span(axis,fixed,aa,bb,lintel,cut,col)
                for at in (aa,bb):self.jamb(axis,fixed,at,0,min(lintel,cut),DOOR)
                self.feature_line(axis,fixed,aa,bb,0.06,DOOR,1.7)
            cursor=bb
        self.wall_span(axis,fixed,cursor,end,0,cut,col)

    def column(self,box):
        x0,y0,x1,y1=box
        low=[(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0)]
        top=[(x,y,CUT) for x,y,_ in low]
        self.path(low,"#3b515b",1.65,closed=True)
        self.path(top,"#3b515b",1.65,closed=True)
        for a,b in zip(low,top):self.edge(a,b,"#3b515b",1.8)

    def void(self,box):
        x0,y0,x1,y1=box
        pts=[(x0,y0,0.05),(x1,y0,0.05),(x1,y1,0.05),(x0,y1,0.05)]
        self.path(pts,"#94b6bb",1.55,dashed=True,closed=True)
        self.edge(pts[0],pts[2],"#b8ced0",1.0,True)
        self.edge(pts[1],pts[3],"#b8ced0",1.0,True)

    def stairs(self):
        # Two drawn flights, divided by the central landing.
        self.floor_rect((19.6,22.2,26.2,39.4),"#e0ebed",65,"#3b858d")
        for x0,x1 in ((19.75,22.65),(23.15,26.05)):
            for j in range(11):
                y=23.1+j*1.36
                self.edge((x0,y,0.06),(x1,y,0.06),"#4a9aa1",1.35)
        self.label("U-STAIR",(23.0,30.3,0.3),16)

    def label(self,label,at,size=18):
        self.labels.append((label,at,size))


def key_wall(name):
    return next(w for w in GEOM["walls"] if w["name"]==name)


def common_base(c):
    c.floor_rect((0,0,27,60),"#ffffff",255,"#8a9ba2")
    for v in GEOM["voids"]:c.void(v["bounds"])
    for col in GEOM["columns"]:c.column(col["bounds"])


def first_floor():
    c=Cutaway();common_base(c)
    zones=[
      ("MASTER",(0.75,5.0,11.75,20.25),"#e9eaf6",20),
      ("BED 2",(12.1,0.38,26.25,12.63),"#e9eaf6",21),
      ("BED 3",(15.75,39.5,26.25,55.0),"#e9eaf6",21),
      ("LIVING",(6.75,21.0,19.25,39.13),"#f6eed7",21),
      ("KITCHEN",(0.75,37.0,15.37,49.25),"#f4e6dc",21),
      ("MASTER WC",(0.75,21.0,6.37,30.0),"#dceff2",15),
      ("COMMON WC",(16.0,13.0,20.5,21.75),"#dceff2",15),
      ("STORE",(0.75,34.25,6.37,37.0),"#e9eee9",14),
      ("WASH",(3.38,30.4,6.37,34.25),"#dceff2",14),
      ("LIFT",(21.25,16.38,26.25,21.38),"#d4eef0",17),
      ("BALCONY",(0.75,50.0,15.0,55.4),"#f7e9e3",16),
    ]
    for name,box,color,size in zones:
        c.floor_rect(box,color,110)
        c.label(name,((box[0]+box[2])/2,(box[1]+box[3])/2,0.18),size)
    c.stairs()
    for w in GEOM["walls"]:c.wall(w,cut=min(CUT,float(w.get("height") or CUT)))
    return c


def ground_floor():
    c=Cutaway();common_base(c)
    zones=[
      ("MASTER",(0.75,5.0,11.75,20.25),"#e9eaf6",20),
      ("BEDROOM",(12.1,0.38,26.25,12.63),"#e9eaf6",20),
      ("LIVING",(6.75,21.0,19.25,39.13),"#f6eed7",21),
      ("KITCHEN",(0.75,37.0,15.0,49.25),"#f4e6dc",21),
      ("PARKING",(15.75,39.5,26.25,59.3),"#edf0f3",22),
      ("MASTER WC",(0.75,21.0,6.37,30.0),"#dceff2",15),
      ("COMMON WC",(16.0,13.0,20.5,21.75),"#dceff2",15),
      ("STORE",(0.75,34.25,6.37,37.0),"#e9eee9",14),
      ("WASH",(3.38,30.4,6.37,34.25),"#dceff2",14),
      ("LIFT",(21.25,16.38,26.25,21.38),"#d4eef0",17),
      ("FRONT OPEN",(0.75,50.0,15.0,55.4),"#f7e9e3",15),
    ]
    for name,box,color,size in zones:
        c.floor_rect(box,color,110)
        c.label(name,((box[0]+box[2])/2,(box[1]+box[3])/2,0.18),size)
    c.stairs()
    omit={"Bedroom 3 north","Bedroom 3 west / terrace","Bedroom 3 south","Front edge shown stippled in plan"}
    for w in GEOM["walls"]:
        if w["name"] in omit:continue
        if w["name"] in ("West perimeter","North perimeter"):
            w=dict(w);x0,y0,x1,y1=w["bounds"];w["bounds"]=[x0,y0,x1,50.0]
        if w["name"]=="Kitchen front":
            c.wall(w,[{"kind":"window","start":4.1,"end":8.35,"sill":3.5,"lintel":8.25}]);continue
        if w["name"]=="Bedroom 3 entry wall":
            c.wall(w,[{"kind":"window","start":43.0,"end":47.5,"sill":2.5,"lintel":8.25}]);continue
        c.wall(w)
    # Ground-floor parking tank is shown in plan, but vertical construction is
    # unknown; only a dashed plan footprint is included.
    c.path([(18.1,44.0,0.05),(24.1,44.0,0.05),(24.1,54.0,0.05),(18.1,54.0,0.05)],
           "#a1a8b1",1.5,True,True)
    return c


def terrace_floor():
    c=Cutaway();c.floor_rect((0,0,27,60),"#ffffff",255,"#8a9ba2")
    c.void((0.75,0.375,11.75,4.625))
    c.floor_rect((0.75,21.0,19.25,55.4),"#faefd7",130)
    c.floor_rect((19.25,39.5,26.25,55.4),"#faefd7",130)
    c.label("OPEN TERRACE",(9.5,38.0,0.2),27)
    hall1=(0.75,4.625,16.0,21.0)
    hall2=(11.75,0.375,26.25,13.0)
    for box in (hall1,hall2):c.floor_rect(box,"#e6edf6",120)
    c.label("HALL",(9.0,13.5,0.2),23)
    c.floor_rect((16.0,13.0,20.5,21.75),"#dceff2",115)
    c.label("WC",(18.25,17.3,0.2),17)
    c.floor_rect((21.25,16.38,26.25,21.38),"#d4eef0",115)
    c.label("LIFT",(23.75,18.9,0.2),17)
    c.stairs()
    # Exterior enclosure and the L-shaped hall. These wall locations are
    # visually traced from the terrace working layout; heights are cutaway only.
    wall_lines=[
        ((0.75,4.625),(11.75,4.625)),((0.75,4.625),(0.75,21.0)),
        ((0.75,21.0),(16.0,21.0)),((11.75,0.375),(26.25,0.375)),
        ((26.25,0.375),(26.25,21.75)),((11.75,0.375),(11.75,4.625)),
        ((16.0,13.0),(26.25,13.0)),((16.0,13.0),(16.0,21.75)),
        ((20.5,13.0),(20.5,21.75)),((16.0,21.75),(26.25,21.75)),
        ((19.25,21.75),(19.25,39.5)),((26.25,21.75),(26.25,39.5)),
    ]
    for a,b in wall_lines:
        axis="x" if abs(a[0]-b[0])>abs(a[1]-b[1]) else "y"
        fixed=a[1] if axis=="x" else a[0]
        start=min(a[0],b[0]) if axis=="x" else min(a[1],b[1])
        end=max(a[0],b[0]) if axis=="x" else max(a[1],b[1])
        c.wall_span(axis,fixed,start,end,0,CUT,PART)
    # Open terrace front and side edges: only low guard-line cues, not a final
    # railing or parapet detail.
    for a,b in [((0.75,55.4),(26.25,55.4)),((0.75,21.0),(0.75,55.4)),
                ((26.25,39.5),(26.25,55.4))]:
        c.edge((a[0],a[1],0.0),(b[0],b[1],0.0),"#ba874a",2)
        c.edge((a[0],a[1],3.25),(b[0],b[1],3.25),"#ba874a",1.5,True)
    return c


def draw_cutaway(scene,name,title,sub,notes):
    cam=Camera((-55,75,115))  # looking from southeast toward west/rear
    pts=[p for e in scene.edges for p in (e.a,e.b)]
    pts += [p for surf in scene.surfaces for p in surf.pts]
    # Mirror the image-plane x axis so plan south stays on the viewer's left
    # and north on the right, matching the architect sheet orientation.
    def oriented(p):
        x,y=cam.raw(p)
        return -x,y
    raw=[oriented(p) for p in pts]
    xmin,xmax=min(a for a,b in raw),max(a for a,b in raw)
    ymin,ymax=min(b for a,b in raw),max(b for a,b in raw)
    plot=(75,225,1670,1530)
    sc=min((plot[2]-plot[0])/(xmax-xmin),(plot[3]-plot[1])/(ymax-ymin))*0.94
    cx,cy=(xmin+xmax)/2,(ymin+ymax)/2
    ox,oy=(plot[0]+plot[2])/2,(plot[1]+plot[3])/2
    def proj(p):
        x,y=oriented(p)
        return ((ox+(x-cx)*sc)*S,(oy-(y-cy)*sc)*S)

    im=Image.new("RGB",(W*S,H*S),"#f8f9f7")
    d=ImageDraw.Draw(im,"RGBA")
    d.text((75*S,50*S),title,font=f(43),fill="#1d313a")
    d.text((75*S,112*S),sub,font=f(23),fill="#5b6e77")
    d.line(((75*S,165*S),(2320*S,165*S)),fill="#c8d1d3",width=2*S)

    surfaces=[]
    for surf in scene.surfaces:
        mid=tuple(sum(p[i] for p in surf.pts)/len(surf.pts) for i in range(3))
        surfaces.append((cam.depth(mid),surf))
    for _,surf in sorted(surfaces):
        fill=surf.color+format(surf.alpha,"02x")
        d.polygon([proj(p) for p in surf.pts],fill=fill)
    for e in sorted(scene.edges,key=lambda a:cam.depth(between(a.a,a.b))):
        a,b=proj(e.a),proj(e.b);w=max(2,round(e.width*S))
        if e.dashed:draw_dashed(d,a,b,e.color,w,12*S)
        else:d.line((a,b),fill=e.color,width=w,joint="curve")

    # Room names are printed last, on a pale backing for legibility in a dense
    # architectural wireframe.
    for label,at,size in scene.labels:
        x,y=proj(at);font=f(size)
        bb=d.textbbox((0,0),label,font=font)
        tw,th=bb[2]-bb[0],bb[3]-bb[1]
        d.rounded_rectangle((x-tw/2-9*S,y-th/2-8*S,x+tw/2+9*S,y+th/2+8*S),
                            radius=5*S,fill="#ffffffdb")
        d.text((x-tw/2,y-th/2-2*S),label,font=font,fill="#233a44")

    # Source and limitations are in a separate panel so the spatial drawing
    # remains the focus.
    px,py=1770*S,252*S
    d.rounded_rectangle((px,py,2320*S,1450*S),radius=18*S,fill="#ffffff",outline="#d4dddf",width=2*S)
    d.text((1802*S,285*S),"WHAT THIS SHOWS",font=f(28),fill="#233c48")
    yy=355*S
    for item in notes:
        for i,row in enumerate(item.split("\n")):
            d.text((1803*S,yy+i*30*S),row,font=f(21),fill="#405661")
        yy+=(len(item.split("\n"))*30+28)*S
    d.line(((1802*S,1200*S),(2290*S,1200*S)),fill="#d4dddf",width=2*S)
    for i,row in enumerate(["Dark lines: walls / columns", "Orange: doors", "Teal: window openings", "Walls cut at 1,372 mm", "Not a construction drawing"]):
        d.text((1803*S,(1220+i*37)*S),row,font=f(20),fill="#5c7078")

    d.line(((75*S,1590*S),(2320*S,1590*S)),fill="#c8d1d3",width=2*S)
    d.text((75*S,1612*S),"EAST / ROAD = near edge   •   SOUTH = left   •   NORTH = right   •   review cutaway only",font=f(21),fill="#647780")
    out=HERE/name
    im.resize((W,H),Image.Resampling.LANCZOS).save(out,optimize=True)
    print(out)


def main():
    draw_cutaway(ground_floor(),"3d-cutaway-ground.png","GROUND FLOOR / ARCHITECTURAL WIREFRAME",
                 "Plan-8 working layout review trace; front/road is at the near edge",
                 ["Rear: master + bedroom", "Middle: living, two WCs,", "store and washing niche", "Front: kitchen + open parking", "Stair and lift on north side", "Tank shown as a floor mark only"])
    draw_cutaway(first_floor(),"3d-cutaway-first.png","FIRST FLOOR / ARCHITECTURAL WIREFRAME",
                 "Revised OP-1 traced walls, columns and openings; front/road is near",
                 ["Rear: master + Bedroom 2", "Middle: living, two WCs,", "store and washing niche", "Front: kitchen + Bedroom 3", "U-stair and lift on north side", "Terrace/balcony edge at front"])
    draw_cutaway(terrace_floor(),"3d-cutaway-terrace.png","TERRACE / ARCHITECTURAL WIREFRAME",
                 "Plan-8 terrace layout review trace; walls cut for visibility",
                 ["West/rear: enclosed hall", "WC and lift beside the hall", "Stair reaches central lobby", "East/front: large open terrace", "Dashed edge line is provisional", "Hall height/roof remains a hold"])
    sheet=Image.new("RGB",(2400,1700),"#edf1f0")
    for name,xy in (("ground",(0,0)),("first",(1200,0)),("terrace",(600,850))):
        panel=Image.open(HERE/f"3d-cutaway-{name}.png")
        sheet.paste(panel.resize((1200,850),Image.Resampling.LANCZOS),xy)
    sheet.save(HERE/"3d-architectural-cutaways.png",optimize=True)


if __name__=="__main__":main()
