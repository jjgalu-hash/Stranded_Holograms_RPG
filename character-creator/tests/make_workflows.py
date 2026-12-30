# Writes the built-in workflows, in ComfyUI's API form. Node titles in capitals are where the creator puts its values in.
import json
HF='https://huggingface.co/'
WNEG=json.load(open('/tmp/wt/video_wan2_2_5B_ti2v.json')); WNEG=[n for n in WNEG['nodes'] if n['id']==7][0]['widgets_values'][0]
def n(t,inp,title=None): return {'class_type':t,'inputs':inp,'_meta':{'title':title or t}}
def model(kind,file,url,size,at): return {'folder':kind,'file':file,'url':HF+url,'size':size,'at':at}
W={}
def qwen(edit):
    g={'1':n('UNETLoader',{'unet_name':'qwen_image_2.1_turbo_int8_convrot.safetensors','weight_dtype':'default'}),
       '2':n('CLIPLoader',{'clip_name':'qwen3vl_8b_int8_convrot.safetensors','type':'qwen_image','device':'default'}),
       '3':n('VAELoader',{'vae_name':'qwen_image_2.1_vae_bf16.safetensors'}),
       '4':n('QwenImage21Cache',{'model':['1',0],'device':'auto','dtype':'default'}),
       '5':n('TextEncodeQwenImage21',{'clip':['2',0],'prompt':'','negative_prompt':'','resolution':1024,'vae':['3',0]},'PROMPT'),
       '6':n('EmptyLatentImage',{'width':768,'height':1344,'batch_size':1}),
       '7':n('ManualSigmas',{'sigmas':'1.0, 0.978453, 0.95418, 0.926626, 0.89508, 0.845148, 0.704534, 0.414568, 0'}),
       '8':n('KSamplerSelect',{'sampler_name':'euler'}),'9':n('RandomNoise',{'noise_seed':0},'SEED'),
       '10':n('CFGGuider',{'model':['4',0],'positive':['5',0],'negative':['5',1],'cfg':1}),
       '11':n('SamplerCustomAdvanced',{'noise':['9',0],'guider':['10',0],'sampler':['8',0],'sigmas':['7',0],'latent_image':['6',0]}),
       '12':n('VAEDecode',{'samples':['11',0],'vae':['3',0]}),'13':n('SaveImage',{'images':['12',0],'filename_prefix':'creator/picture'},'RESULT')}
    if edit: g['14']=n('LoadImage',{'image':''},'PICTURE'); g['5']['inputs']['images.image_1']=['14',0]
    return g
Q='Comfy-Org/Qwen-Image-2.1/resolve/main/'
qm=[model('diffusion_models','qwen_image_2.1_turbo_int8_convrot.safetensors',Q+'diffusion_models/qwen_image_2.1_turbo_int8_convrot.safetensors',6.76,['1','unet_name']),
    model('text_encoders','qwen3vl_8b_int8_convrot.safetensors',Q+'text_encoders/qwen3vl_8b_int8_convrot.safetensors',8.71,['2','clip_name']),
    model('vae','qwen_image_2.1_vae_bf16.safetensors',Q+'vae/qwen_image_2.1_vae_bf16.safetensors',.64,['3','vae_name'])]
W['qwen']={'name':'Qwen Image 2.1 Turbo','note':'Best pictures','kind':'pictures','models':qm,'draw':qwen(0),'edit':qwen(1)}
def klein(edit):
    g={'1':n('UNETLoader',{'unet_name':'flux-2-klein-4b-fp8.safetensors','weight_dtype':'default'}),
       '2':n('CLIPLoader',{'clip_name':'qwen_3_4b.safetensors','type':'flux2','device':'default'}),'3':n('VAELoader',{'vae_name':'flux2-vae.safetensors'}),
       '4':n('CLIPTextEncode',{'clip':['2',0],'text':''},'PROMPT'),'5':n('ConditioningZeroOut',{'conditioning':['4',0]}),
       '6':n('EmptyFlux2LatentImage',{'width':768,'height':1344,'batch_size':1}),'7':n('Flux2Scheduler',{'steps':4,'width':768,'height':1344}),
       '8':n('KSamplerSelect',{'sampler_name':'euler'}),'9':n('RandomNoise',{'noise_seed':0},'SEED'),
       '10':n('CFGGuider',{'model':['1',0],'positive':['4',0],'negative':['5',0],'cfg':1}),
       '11':n('SamplerCustomAdvanced',{'noise':['9',0],'guider':['10',0],'sampler':['8',0],'sigmas':['7',0],'latent_image':['6',0]}),
       '12':n('VAEDecode',{'samples':['11',0],'vae':['3',0]}),'13':n('SaveImage',{'images':['12',0],'filename_prefix':'creator/picture'},'RESULT')}
    if edit:
        g.update({'14':n('LoadImage',{'image':''},'PICTURE'),'15':n('ImageScaleToTotalPixels',{'image':['14',0],'upscale_method':'area','megapixels':1,'resolution_steps':16}),
          '16':n('VAEEncode',{'pixels':['15',0],'vae':['3',0]}),'17':n('ReferenceLatent',{'conditioning':['4',0],'latent':['16',0]}),'18':n('ReferenceLatent',{'conditioning':['5',0],'latent':['16',0]})})
        g['10']['inputs'].update(positive=['17',0],negative=['18',0])
    return g
W['klein']={'name':'FLUX.2 Klein 4B','note':'Lighter','kind':'pictures','draw':klein(0),'edit':klein(1),'models':[
    model('diffusion_models','flux-2-klein-4b-fp8.safetensors','black-forest-labs/FLUX.2-klein-4b-fp8/resolve/main/flux-2-klein-4b-fp8.safetensors',3.79,['1','unet_name']),
    model('text_encoders','qwen_3_4b.safetensors','Comfy-Org/z_image_turbo/resolve/main/split_files/text_encoders/qwen_3_4b.safetensors',7.49,['2','clip_name']),
    model('vae','flux2-vae.safetensors','Comfy-Org/flux2-dev/resolve/main/split_files/vae/flux2-vae.safetensors',.32,['3','vae_name'])]}
rs=lambda src:n('ResizeImageMaskNode',{'input':src,'resize_type':'scale dimensions','resize_type.width':480,'resize_type.height':832,'resize_type.crop':'center','scale_method':'area'})
A='Comfy-Org/Wan-Animate-2/resolve/main/'
sv={'format':'auto','format.codec':'auto'}
W['animate']={'name':'Wan Animate 2 Distilled','note':'Copies a real walk','kind':'walk','moves':True,'walk':{
    '1':n('UNETLoader',{'unet_name':'wan_animate_2_distill_int8_convrot.safetensors','weight_dtype':'default'}),
    '2':n('CLIPLoader',{'clip_name':'umt5_xxl_fp8_e4m3fn_scaled.safetensors','type':'wan','device':'default'}),
    '3':n('VAELoader',{'vae_name':'Wan2_1_VAE_bf16.safetensors'}),'4':n('CLIPVisionLoader',{'clip_name':'clip_vision_h.safetensors'}),
    '5':n('CLIPTextEncode',{'clip':['2',0],'text':''},'PROMPT'),'6':n('CLIPTextEncode',{'clip':['2',0],'text':WNEG}),'7':n('CLIPTextEncode',{'clip':['2',0],'text':''},'ACTION'),
    '8':n('LoadImage',{'image':''},'PICTURE'),'9':n('LoadVideo',{'file':''},'MOTION'),'10':n('GetVideoComponents',{'video':['9',0]}),
    '11':rs(['8',0]),'12':rs(['10',0]),'13':n('ImageFromBatch',{'image':['12',0],'batch_index':0,'length':1}),
    '14':n('CLIPVisionEncode',{'clip_vision':['4',0],'image':['11',0],'crop':'none'}),'15':n('CLIPVisionEncode',{'clip_vision':['4',0],'image':['13',0],'crop':'none'}),
    '16':n('WanAnimate2ToVideo',{'positive':['5',0],'negative':['6',0],'vae':['3',0],'reference_image':['11',0],'pose_video':['12',0],'clip_vision_output':['14',0],'positive_pose':['7',0],'clip_vision_output_pose':['15',0],'width':480,'height':832,'length':49,'batch_size':1,'video_frame_offset':0,'pose_strength':1,'pose_start_percent':0,'pose_end_percent':1,'reference_image_strength':1}),
    '17':n('WanAnimate2Cache',{'model':['1',0],'device':'cpu','dtype':'int8'}),'18':n('ModelSamplingSD3',{'model':['17',0],'shift':5}),'19':n('BasicScheduler',{'model':['17',0],'scheduler':'simple','steps':10,'denoise':1}),
    '20':n('KSamplerSelect',{'sampler_name':'lcm'}),'21':n('SamplerCustom',{'model':['18',0],'add_noise':True,'noise_seed':0,'cfg':1,'positive':['16',0],'negative':['16',1],'sampler':['20',0],'sigmas':['19',0],'latent_image':['16',2]},'SEED'),
    '22':n('TrimVideoLatent',{'samples':['21',0],'trim_amount':['16',3]}),'23':n('VAEDecode',{'samples':['22',0],'vae':['3',0]}),
    '24':n('CreateVideo',{'images':['23',0],'fps':24}),'25':n('SaveVideo',{'video':['24',0],'filename_prefix':'creator/walk',**sv},'RESULT')},'models':[
    model('diffusion_models','wan_animate_2_distill_int8_convrot.safetensors',A+'diffusion_models/wan_animate_2_distill_int8_convrot.safetensors',15.51,['1','unet_name']),
    model('text_encoders','umt5_xxl_fp8_e4m3fn_scaled.safetensors',A+'text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors',6.27,['2','clip_name']),
    model('clip_vision','clip_vision_h.safetensors',A+'clip_vision/clip_vision_h.safetensors',1.18,['4','clip_name']),model('vae','Wan2_1_VAE_bf16.safetensors',A+'vae/Wan2_1_VAE_bf16.safetensors',.24,['3','vae_name'])]}
P='Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/'
W['wan5b']={'name':'Wan 2.2 5B','note':'Lighter, makes up its own walk','kind':'walk','moves':False,'walk':{
    '1':n('UNETLoader',{'unet_name':'wan2.2_ti2v_5B_fp16.safetensors','weight_dtype':'default'}),'2':n('CLIPLoader',{'clip_name':'umt5_xxl_fp8_e4m3fn_scaled.safetensors','type':'wan','device':'default'}),
    '3':n('VAELoader',{'vae_name':'wan2.2_vae.safetensors'}),'4':n('CLIPTextEncode',{'clip':['2',0],'text':''},'PROMPT'),'5':n('CLIPTextEncode',{'clip':['2',0],'text':WNEG}),
    '6':n('LoadImage',{'image':''},'PICTURE'),'7':n('ResizeImageMaskNode',{'input':['6',0],'resize_type':'scale dimensions','resize_type.width':704,'resize_type.height':1280,'resize_type.crop':'center','scale_method':'area'}),
    '8':n('Wan22ImageToVideoLatent',{'vae':['3',0],'start_image':['7',0],'width':704,'height':1280,'length':73,'batch_size':1}),'9':n('ModelSamplingSD3',{'model':['1',0],'shift':8}),
    '10':n('KSampler',{'model':['9',0],'positive':['4',0],'negative':['5',0],'latent_image':['8',0],'seed':0,'steps':20,'cfg':5,'sampler_name':'uni_pc','scheduler':'simple','denoise':1},'SEED'),
    '11':n('VAEDecode',{'samples':['10',0],'vae':['3',0]}),'12':n('CreateVideo',{'images':['11',0],'fps':24}),'13':n('SaveVideo',{'video':['12',0],'filename_prefix':'creator/walk',**sv},'RESULT')},'models':[
    model('diffusion_models','wan2.2_ti2v_5B_fp16.safetensors',P+'diffusion_models/wan2.2_ti2v_5B_fp16.safetensors',9.31,['1','unet_name']),
    model('text_encoders','umt5_xxl_fp8_e4m3fn_scaled.safetensors',A+'text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors',6.27,['2','clip_name']),
    model('vae','wan2.2_vae.safetensors',P+'vae/wan2.2_vae.safetensors',1.31,['3','vae_name'])]}
for k,v in W.items(): json.dump({'id':k,**v},open(f'creator/workflows/{k}.json','w'),indent=1,ensure_ascii=False)
