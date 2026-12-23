import sys,time; sys.path.insert(0,sys.argv[1]); from watch import *
G=(.95,.66,.30)
# nom: (montre, rotation (x,y,z), caméra (pos, cible, focale), fond, force du sol)
S={
 'plongee':(dict(bezel='plonge',style='plonge',hands='plonge',dial=(.004,.004,.005),texture='laque',band='oyster',date=10,sub1='300 M',seconde=(.6,.02,.02)),(0,0,-16),((0,-9,19),(0,0,0),100),(.010,.011,.013)),
 'plongee-bleue':(dict(bezel='plonge',style='plonge',hands='plonge',dial=(.006,.05,.22),insert=(.004,.02,.10),metal2='or_',index='or_',band='oyster',date=10),(0,0,12),((3,-11,15),(0,0,0),100),(.008,.014,.035)),
 'chronographe':(dict(bezel='tachy',style='baton',hands='baton',dial=(.75,.74,.71),texture='mat',ink=(.01,.01,.01),index='noir',chrono=1,band='cuir',bandcolor=(.022,.008,.004),stitch=(.55,.45,.32),seconde=(.7,.02,.02),flange=(.75,.74,.71),subs=[(-.68,0,.42,(.006,.006,.008),250,(.9,.9,.9)),(.68,0,.42,(.006,.006,.008),40,(.9,.9,.9)),(0,-.68,.42,(.006,.006,.008),160,(.9,.9,.9))]),(0,0,14),((0,-8,19),(0,0,0),100),(.05,.036,.026)),
 'chrono-noir':(dict(bezel='tachy',style='baton',hands='baton',dial=(.006,.006,.007),texture='mat',chrono=1,band='oyster',subs=[(-.68,0,.42,(.012,.012,.013),250),(.68,0,.42,(.012,.012,.013),40),(0,-.68,.42,(.012,.012,.013),160)]),(0,0,-20),((-4,-9,16),(0,0,0),100),(.011,.011,.012)),
 'habillee-or':(dict(metal='or_',index='or_',dial=(.80,.76,.66),texture='soleil',ink=(.05,.03,.01),band='cuir',bandcolor=(.004,.003,.003),lune=1,flange=(.7,.66,.56)),(0,0,10),((0,-7,19.5),(0,0,0),100),(.055,.034,.018)),
 'verte':(dict(dial=(.004,.065,.030),bezel='cannelee',band='jubile',date=24),(0,0,-14),((0,-9,19),(0,0,0),100),(.006,.022,.013)),
 'bordeaux':(dict(metal='rose',index='rose',dial=(.13,.006,.018),band='cuir',bandcolor=(.045,.006,.010),stitch=(.35,.08,.08)),(0,0,20),((0,-9,19),(0,0,0),100),(.040,.006,.011)),
 'pilote':(dict(metal='noir',index='lume' if 0 else 'acier',style='arabe',hands='plonge',lume=1,dial=(.005,.005,.006),texture='mat',band='cuir',bandcolor=(.075,.028,.010),stitch=(.6,.45,.28),lugs='brosse'),(0,0,-12),((0,-9,19),(0,0,0),100),(.018,.016,.014)),
 'romaine':(dict(style='romain',hands='dauphine',handcolor=(.02,.05,.40),dial=(.82,.82,.80),texture='grain',ink=(.01,.01,.012),band='cuir',bandcolor=(.010,.016,.035),flange=(.8,.8,.78)),(0,0,8),((0,-7,19.5),(0,0,0),100),(.030,.038,.052)),
 'saumon':(dict(dial=(.72,.33,.20),texture='soleil',ink=(.03,.02,.02),band='cuir',bandcolor=(.028,.026,.026),subs=[(0,-.70,.40,(.66,.30,.18),215,(.05,.03,.03))],flange=(.6,.28,.18)),(0,0,-10),((0,-8,19),(0,0,0),100),(.028,.026,.028)),
 'macro-bleue':(dict(dial=(.01,.045,.19),band='cuir',bandcolor=(.006,.012,.03),date=23),(0,0,24),((1.5,-5.4,5.6),(.25,.25,.2),85),(.010,.014,.028)),
 'macro-chrono':(dict(bezel='tachy',style='baton',hands='baton',dial=(.006,.006,.007),texture='mat',chrono=1,band='oyster',seconde=(.7,.02,.02),subs=[(-.68,0,.42,(.012,.012,.013),250),(.68,0,.42,(.012,.012,.013),40),(0,-.68,.42,(.012,.012,.013),160)]),(0,0,-35),((3.6,-4.2,3.4),(.55,-.1,.2),75),(.010,.010,.011)),
 'macro-or':(dict(metal='or_',index='or_',dial=(.006,.006,.008),texture='laque',bezel='cannelee',band='jubile',date=1),(0,0,30),((-2.6,-5.2,4.8),(-.1,-.1,.2),85),(.020,.012,.006)),
}
if __name__=='__main__':
    out,names,pct,spp=sys.argv[2],sys.argv[3].split(','),int(sys.argv[4]),int(sys.argv[5])
    for n in (S if names==['all'] else names):
        c,rot,cam,bg=S[n]; t=time.time(); reset(); r=build(dict(c)); r.rotation_euler=[radians(x) for x in rot]
        mac=n.startswith('macro'); studio(bg,floor=-2.9,rough=.62); camera(cam[0],cam[1],cam[2],f=5.6 if mac else None,focus=None).data.sensor_fit='HORIZONTAL'; bpy.context.scene.camera.data.sensor_width=28.8
        render(f'{out}/{n}.jpg',1080,1920,spp,pct); print(n,round(time.time()-t,1),flush=True)
