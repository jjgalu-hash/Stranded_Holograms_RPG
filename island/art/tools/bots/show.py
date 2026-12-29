from PIL import Image
o=Image.new('RGB',(8*180,4*312),(90,90,100))
for i,n in enumerate(('Claude','Grokbot','GPT','Gemini')):
    im=Image.open(f'/root/bots/{n}.png')
    for j,(r,c) in enumerate(((0,12),(1,12),(2,2),(3,12),(4,12),(6,8),(0,3),(7,12))):
        t=im.crop((c*120,r*208,c*120+120,r*208+208)).resize((180,312),Image.LANCZOS);o.paste(t,(j*180,i*312),t)
o.save('/root/bots/show.png')
