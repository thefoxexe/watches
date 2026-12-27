import sys,os,time; k=int(sys.argv[1]); H='/tmp/claude-0/s/286906521929/scratchpad/'; D3='/home/user/watches/video/longs/3d/'; sys.path.insert(0,D3); sys.argv=[D3+'appli.py','x','eclate']
src=open(D3+'appli.py').read().split("if __name__ ==")[0]; __file__=D3+'appli.py'; exec(compile(src,__file__,'exec'))
F=sorted({round(66+(1-(1-min(1,max(0,(i/30+.0001-3.75)/.62)))**3)*50+max(0,min(4,(i/30-4.45)*5))) for i in range(113,164)}); print(F)
s=reset(); base.ROOT=None; base.FONTS.clear(); s.cycles.samples=12; eclate(s,M(),120); s.camera.data.dof.aperture_fstop=.09; s.render.threads_mode='FIXED'; s.render.threads=2
os.makedirs(H+'tk/ehd',exist_ok=True); run(s,'eclate',120,1280,1280,H+'tk/ehd',F[k::2])
