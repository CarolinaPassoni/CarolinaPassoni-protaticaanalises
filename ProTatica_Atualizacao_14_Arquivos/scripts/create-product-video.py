from PIL import Image, ImageDraw, ImageFont
import math,subprocess
from pathlib import Path
out=Path(__file__).resolve().parents[1] / 'public' / 'media'
W,H,FPS,DURATION=1280,720,24,30
red='#cb1229';ink='#23161b';muted='#796970';line='#eedfe2';paper='#fffafa'
font=lambda n,b=True:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
F={n:font(n) for n in [16,18,20,22,25,28,32,36,42,48,54,64,76]}
R={n:font(n,False) for n in [16,18,20,22,24,26]}
scenes=[('01 / ANÁLISE','Cada partida,\num novo olhar.','Vídeos, trechos e análise tática assistida por IA.'),('02 / EVIDÊNCIAS','Volte ao lance.\nReveja a decisão.','Linha do tempo, momentos-chave e contexto do jogo.'),('03 / DESEMPENHO','Entenda o coletivo.\nObserve o individual.','Scouting, indicadores e distribuição por terços.'),('04 / PREPARAÇÃO','Leia o adversário.\nPlaneje o próximo jogo.','Dossiês, quadro tático e organização dos treinos.'),('05 / EVOLUÇÃO','Transforme análise\nem acompanhamento.','Histórico, comparativos e metas para a equipe.'),('06 / RELATÓRIOS','O pós-jogo chega\nà comissão.','PDF e envio ao WhatsApp após ativação da integração.')]
def rounded(d,box,fill,outline=None,r=20,width=1):d.rounded_rectangle(box,r,fill,outline,width)
def text(d,xy,s,f=22,fill=ink,regular=False):d.text(xy,s,font=(R if regular else F)[f],fill=fill,spacing=9)
def pitch(d,x,y,w,h,t):
 rounded(d,(x,y,x+w,y+h),'#faf1f3',line,12)
 margin=18;d.rectangle((x+margin,y+margin,x+w-margin,y+h-margin),outline='#d7a3ad',width=2)
 d.line((x+w/2,y+margin,x+w/2,y+h-margin),fill='#d7a3ad',width=2);d.ellipse((x+w/2-35,y+h/2-35,x+w/2+35,y+h/2+35),outline='#d7a3ad',width=2)
 d.rectangle((x+margin,y+h*.32,x+margin+42,y+h*.68),outline='#d7a3ad',width=2)
 d.rectangle((x+w-margin-42,y+h*.32,x+w-margin,y+h*.68),outline='#d7a3ad',width=2)
 pts=[(.12,.5),(.28,.23),(.28,.73),(.45,.45),(.57,.22),(.62,.72),(.8,.45)]
 for j,(a,b) in enumerate(pts):
  px=x+a*w+math.sin(t*1.1+j)*10;py=y+b*h+math.cos(t+j)*7
  d.ellipse((px-12,py-12,px+12,py+12),fill=red,outline='white',width=3)
 for j,(a,b) in enumerate([(.8,.7),(.7,.3),(.5,.62),(.38,.2),(.88,.5)]):
  px=x+a*w+math.cos(t+j)*5;py=y+b*h
  d.ellipse((px-10,py-10,px+10,py+10),fill='#a6989c',outline='white',width=2)
 bx=x+w*(.3+.4*(.5+.5*math.sin(t*.9)));by=y+h*(.45+.12*math.cos(t));d.ellipse((bx-5,by-5,bx+5,by+5),fill=ink)
def card_scene(d,i,t):
 x,y,w,h=680,126,536,458
 rounded(d,(x,y,x+w,y+h),'white',line,24)
 d.line((x+22,y+59,x+w-22,y+59),fill=line,width=1)
 text(d,(x+24,y+21),'PROTÁTICA',20,red);text(d,(x+w-150,y+24),'DEMONSTRAÇÃO',16,muted)
 if i==0:
  text(d,(x+24,y+80),'VISÃO DA PARTIDA',18,muted);pitch(d,x+24,y+120,w-48,226,t)
  rounded(d,(x+24,y+366,x+w-24,y+423),'#fff1f3',r=12)
  text(d,(x+42,y+383),'Vídeo  >  Evidências  >  Análise',18,red)
 elif i==1:
  text(d,(x+24,y+83),'LINHA DO TEMPO',22)
  for j,(stamp,title,desc) in enumerate([('12:08','Saída de bola','Revisar ocupação dos espaços'),('24:32','Transição defensiva','Observar reação após a perda'),('36:15','Ataque organizado','Identificar opções de passe')]):
   yy=y+134+j*91;highlight=int(t/1.6)%3==j
   rounded(d,(x+24,yy,x+w-24,yy+77),'#fff0f2' if highlight else '#faf8f9',r=12)
   text(d,(x+38,yy+24),stamp,20,red);text(d,(x+126,yy+15),title,18);text(d,(x+126,yy+44),desc,16,muted,True)
 elif i==2:
  text(d,(x+24,y+83),'LEITURA DE DESEMPENHO',22)
  for j,(label,val) in enumerate([('Organização ofensiva',.78),('Recomposição defensiva',.62),('Ocupação de espaços',.86)]):
   yy=y+143+j*73;text(d,(x+26,yy),label,18,ink,True);rounded(d,(x+26,yy+31,x+w-26,yy+43),'#f7ebee',r=6);rounded(d,(x+26,yy+31,x+26+(w-52)*val*min(1,t/1.5),yy+43),red,r=6)
  rounded(d,(x+24,y+380,x+w-24,y+424),'#faf8f9',r=10);text(d,(x+38,y+393),'Gráfico ilustrativo. Não representa medição.',16,muted,True)
 elif i==3:
  text(d,(x+24,y+83),'PREPARAÇÃO DA EQUIPE',22)
  for j,(title,desc) in enumerate([('Dossiê do adversário','Cruze evidências de partidas anteriores.'),('Quadro tático','Organize jogadores e ideias de jogo.'),('Plano de treino','Registre objetivos e comportamentos.')]):
   yy=y+138+j*88;rounded(d,(x+24,yy,x+w-24,yy+73),'#fff5f6',r=12);d.ellipse((x+40,yy+20,x+65,yy+45),fill=red);text(d,(x+82,yy+13),title,20);text(d,(x+82,yy+43),desc,16,muted,True)
 elif i==4:
  text(d,(x+24,y+83),'ACOMPANHAMENTO',22)
  for j,label in enumerate(['Histórico de análises','Comparação de partidas','Metas da equipe']):
   yy=y+135+j*67;rounded(d,(x+24,yy,x+w-24,yy+53),'#fff5f6',r=10);text(d,(x+42,yy+17),label,18);d.line((x+w-60,yy+23,x+w-52,yy+32,x+w-37,yy+17),fill=red,width=3)
  d.line((x+36,y+392,x+115,y+373,x+210,y+387,x+310,y+354,x+442,y+339),fill=red,width=4)
  text(d,(x+25,y+425),'Evolução ilustrativa',16,muted,True)
 else:
  rounded(d,(x+115,y+86,x+w-115,y+307),'#fff5f6',line,12)
  text(d,(x+145,y+107),'RELATÓRIO',22,red);text(d,(x+145,y+141),'PÓS-JOGO',22)
  for j in range(5):rounded(d,(x+145,y+190+j*17,x+w-145-(j%2)*45,y+195+j*17),'#e5cbd1',r=2)
  yy=y+331;rounded(d,(x+24,yy,x+w-24,yy+79),red,r=14)
  text(d,(x+44,yy+15),'PDF para o treinador',22,'white');text(d,(x+44,yy+48),'WhatsApp · Integração configurável',16,'white',True)
  text(d,(x+24,y+427),'Envio após concluir uma nova análise.',16,muted,True)

def frame(t):
 i=min(5,int(t/5));u=t-i*5
 im=Image.new('RGB',(W,H),paper);d=ImageDraw.Draw(im)
 d.rectangle((0,0,12,H),fill=red);d.ellipse((1040,-170,1440,230),fill='#fce8ec');d.ellipse((-240,510,200,950),fill='#fce8ec')
 text(d,(64,45),'PROTÁTICA',28,red);text(d,(64,88),'INTELIGÊNCIA PARA A SUA COMISSÃO',16,muted)
 label,title,desc=scenes[i]
 text(d,(64,191),label,18,red)
 # Slight upward easing at each cut.
 off=int(16*max(0,1-u*3))
 text(d,(60,239+off),title,42)
 words=desc.split();rows=[];current=''
 for word in words:
  nxt=(current+' '+word).strip()
  if d.textlength(nxt,font=R[22])>540:rows.append(current);current=word
  else:current=nxt
 rows.append(current)
 for j,row in enumerate(rows):text(d,(64,383+off+j*34),row,22,muted,True)
 card_scene(d,i,u)
 text(d,(64,593),'ANÁLISE  /  PREPARAÇÃO  /  EVOLUÇÃO',16,red)
 d.rectangle((64,655,1216,659),fill='#f0dfe3');d.rectangle((64,655,64+int(1152*t/DURATION),659),fill=red)
 text(d,(64,678),'Cenas ilustrativas dos recursos. IA sujeita à revisão técnica.',16,muted,True)
 # restrained fade between scenes
 fade=min(1,u/.22,(5-u)/.22)
 if fade<1:im=Image.blend(Image.new('RGB',(W,H),paper),im,max(0,fade))
 return im
out.mkdir(exist_ok=True,parents=True)
frame(2.5).save(out/'protatica-apresentacao-poster.jpg',quality=94)
proc=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-vcodec','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'protatica-apresentacao.mp4')],stdin=subprocess.PIPE)
for n in range(FPS*DURATION):proc.stdin.write(frame(n/FPS).tobytes())
proc.stdin.close();assert proc.wait()==0
print('Vídeo gerado:',out/'protatica-apresentacao.mp4')
