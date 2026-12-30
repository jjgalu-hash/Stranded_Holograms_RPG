# out/*.json (from bake.cjs) → art/<name>.js, js/folk.js, and Jimbo's face and colors
import json,re
I='/root/island/';O='/root/bake/out/'
# file, name, sex, how light the skin really is (Lab L, judged by eye because the lamps differ from picture to picture), a, b
P=[('Anika01','Anika','w',43,19,25),('Beth01','Beth','w',61,17,28),('Fumiko01','Fumiko','w',52,22,33),('Monica01','Monica','w',44,20,25),('Pamela01','Pamela','w',60,17,29),('Priya01','Priya','w',52,20,29),('Rin01','Rin','w',61,17,28),('Sally01','Sally','w',57,18,30),
('Chad01','Chad','m',59,18,27),('Fred01','Fred','m',60,19,30),('Julius02','Julian','m',59,19,28),('Jonathan01','Jonathan','m',40,17,26),('Kand01','Kand','m',59,18,30),('Steve02','Steve','m',36,20,27),('Terry01','Terry','m',48,21,32),('Jimbo02','Jimbo','m',58,19,29)]
def hexof(L,a,b):
  fy=(L+16)/116;f=lambda t:t**3 if t**3>.008856 else (t-16/116)/7.787
  x,y,z=.95047*f(fy+a/500),f(fy),1.08883*f(fy-b/200)
  v=[3.2406*x-1.5372*y-.4986*z,-.9689*x+1.8758*y+.0415*z,.0557*x-.2040*y+1.0570*z]
  return '#'+''.join('%02x'%round(255*max(0,min(1,(12.92*c if c<=.0031308 else 1.055*c**(1/2.4)-.055)))) for c in v)
rows=[]
for f,n,s,L,a,b in P:
  o=json.load(open(O+f+'.json'));art=o['art'];of={**art.pop('of'),'skin':hexof(L,a,b)};file='Jimbo02' if n=='Jimbo' else n
  open(I+'art/%s.js'%file,'w').write('(window.FOLK ||= {}).%s = %s;\n'%(file,json.dumps(art,separators=(',',':'))))
  d='{'+','.join("%s: '%s'"%(k,of[k]) for k in ['hair','skin','top','bottom','shoes'] if k in of)+'}'
  if n=='Jimbo':
    t=open(I+'js/looks.js').read();t,c=re.subn(r"  Jimbo: \{[^}]*\}",'  Jimbo: '+d,t);assert c==1;open(I+'js/looks.js','w').write(t)
    t=open(I+'js/faces.js').read();m=re.search(r"(['\"]?Jimbo['\"]?\s*:\s*['\"])data:image/webp;base64,[A-Za-z0-9+/=]+",t);t=t[:m.start()]+m.group(1)+o['face']+t[m.end():];open(I+'js/faces.js','w').write(t)
  else: rows.append("  '~%s': {name: '%s', sex: '%s', drawn: %s, face: '%s'},"%(n,n,s,d,o['face']))
  print(n,d)
open(I+'js/folk.js','w').write('''// People who come with the game besides the usual eight. Anybody can be cast as one of the first eight, and the rest are born as children (see heir in main.js).
// The ~ in front keeps these figures apart from pictures a player adds: nobody can type it. The pictures are in art/<name>.js and load when somebody first looks like that.
// drawn.skin is how light the skin really is, judged by eye, because the lamps differ from picture to picture. Children are matched to their parents with it.
export const FOLK = {
'''+'\n'.join(rows)+'''
};
export const FILES = {Jimbo: 'Jimbo02', ...Object.fromEntries(Object.entries(FOLK).map(([k, f]) => [k, f.name]))}; // figures in the new kind of file: five views and a walk
export const YOUNG = {'~Priya': '~Sally'}; // a child wears something else until they're grown up
''')
