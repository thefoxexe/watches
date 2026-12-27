import cv2,numpy as np
P={'datejust':((.42,.36),.868,[[(5,85),(35,80),(50,108),(95,112),(98,130),(72,160),(28,178),(0,172),(-14,150),(-14,110)],[(66,248),(128,214),(140,226),(84,262)]]),
'panthere':((.40,.22),.781,[[(91,214),(145,203),(148,221),(98,232)]]),
'seiko-5':((.45,.32),1.042,[[(32,95),(105,82),(110,100),(102,112),(100,138),(62,142),(56,118),(34,118)]]),
'orient':((.40,.30),1.046,[[(108,206),(150,198),(175,212),(180,240),(118,266),(100,246)]]),
'jaeger':((.35,.28),.919,[[(208,218),(252,216),(257,240),(284,262),(280,277),(163,246),(168,226),(208,235)]])}
rows=[]
for k,(o,s,qs) in P.items():
    m=cv2.imread(f'/home/user/watches/public/photos/site/poignet-{k}.jpg'); h,w=m.shape[:2]; M=np.zeros((h,w),np.uint8); all=[]
    for q in qs:
        p=np.array([(int(o[0]*w)+x/s,int(o[1]*h)+y/s) for x,y in q],np.int32); cv2.fillPoly(M,[p],255); all+=list(p)
    r=cv2.inpaint(m,M,4,cv2.INPAINT_TELEA); b=cv2.GaussianBlur(r,(0,0),5); n=np.random.default_rng(1).normal(0,2,m.shape[:2])[...,None]; a=cv2.GaussianBlur(M,(0,0),1.5)[...,None]/255
    r=np.clip(r*(1-a)+(b+n)*a,0,255).astype(np.uint8); cv2.imwrite(f'a/poignet-{k}.jpg',r,[1,95])
    c=np.mean(all,0).astype(int); x,y=max(0,c[0]-200),max(0,c[1]-200); rows.append(cv2.resize(r[y:y+400,x:x+400],(480,480)))
cv2.imwrite('logos.png',np.hstack(rows))
