# Test stand-ins for the big models: right shapes, no thinking
import torch,numpy as np,time
from PIL import Image
S=Image.open('/mnt/project-files/island/art/originals/Steven.jpg').convert('RGB')
class FakeDraw:
    @classmethod
    def INPUT_TYPES(s): return {'required':{'prompt':('STRING',{}),'seed':('INT',{'default':0,'max':2**60})},'optional':{'picture':('IMAGE',)}}
    RETURN_TYPES=('IMAGE',); FUNCTION='go'; CATEGORY='t'
    def go(self,prompt,seed,picture=None):
        if 'FAILME' in prompt: raise RuntimeError('CUDA out of memory. Tried to allocate 3 GiB')
        i=0 if 'directly in front' in prompt else 1 if 'front three-quarter' in prompt else 3 if 'back three-quarter' in prompt else 2 if 'side profile' in prompt else 4
        w=S.width/5; im=S.crop((round(i*w),0,round((i+1)*w),S.height))
        if i in (1,2,3): im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        time.sleep(1); return (torch.from_numpy(np.asarray(im).astype('float32')/255)[None],)
class FakeWalk:
    @classmethod
    def INPUT_TYPES(s): return {'required':{'prompt':('STRING',{}),'picture':('IMAGE',),'frames':('IMAGE',)}}
    RETURN_TYPES=('IMAGE',); FUNCTION='go'; CATEGORY='t'
    def go(self,prompt,picture,frames): time.sleep(2); return (frames,)
NODE_CLASS_MAPPINGS={'FakeDraw':FakeDraw,'FakeWalk':FakeWalk}
