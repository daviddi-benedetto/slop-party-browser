import sys,os
import numpy as np
from PIL import Image
from PIL.ImageFilter import GaussianBlur
# colours above, cover below. The fine still noise of the bake is taken out where nothing else is (it costs a megabyte); the game adds its own again.
a=np.frombuffer(open(sys.argv[1],'rb').read(),np.uint8).reshape(1024,4096,4);q=int(sys.argv[3]) if len(sys.argv)>3 else 93
im=np.concatenate([a[:,:,:3],np.repeat(a[:,:,3:],3,2)]);g=np.dstack([np.asarray(Image.fromarray(im[:,:,c]).filter(GaussianBlur(1.6))) for c in range(3)]).astype(int)
calm=np.abs(g-im).max(2)<=2;im2=np.where(calm[...,None],g,im).astype(np.uint8);Image.fromarray(im2).save(sys.argv[2],quality=q,method=6)
b=np.asarray(Image.open(sys.argv[2]).convert('RGB'),float);d=np.abs(b-im)
print(os.path.getsize(sys.argv[2])//1024,'KB, off by %.2f on average, %.1f at the worst percent'%(d.mean(),np.percentile(d,99)))
