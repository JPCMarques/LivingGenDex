# Slot machine returns: writes fr.c (FireRed) and em.c (Emerald) from the pret decompilations in /tmp/x/g3 (edit the paths), then:
#   gcc -O3 -w -DAIM=0 fr.c -o fr -lm && ./fr 6 1     (./fr <timing spread in frames> <1 = aim for 7s, 0 = press at random>)
#   gcc -O3 -w -DAIM=1 em.c -o em -lm && ./em 3 1
# AIM = how many symbols before the middle row the 7 is when you press.
import re
def grab(src,names,isdata=False):
    out=[]
    for n in names:
        m=re.search(r'^(?:static )?[^\n;=]*\b'+n+(r'\[[^\n;]*=' if isdata else r'\([^;{}]*\)\n(?=\{)'),src,re.M)
        assert m,n
        e=re.compile(r'^\};' if isdata else r'^\}',re.M).search(src,m.start()); out.append(src[m.start():e.end()])
    return '\n'.join(out)
H='''#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef uint8_t u8;typedef int8_t s8;typedef uint16_t u16;typedef int16_t s16;typedef int32_t s32;typedef uint32_t u32;typedef u8 bool8;typedef u32 bool32;
#define TRUE 1
#define FALSE 0
#define ARRAY_COUNT(a) (sizeof(a)/sizeof((a)[0]))
static uint64_t S=88172645463325252ull;static u16 Random(void){S^=S<<13;S^=S>>7;S^=S<<17;return (u16)(S>>24);}
static double U(void){return (Random()*65536.0+Random())/4294967296.0;}
static double N(void){return sqrt(-2*log(U()+1e-12))*cos(6.283185307*U());}
'''
# ---- FireRed
f=open('/tmp/x/g3/pokefirered/src/slot_machine.c').read()
en=re.search(r'enum \{\n    ICON_7,.*?\};',f,re.S).group(0)+'\n'+re.search(r'enum \{\n    PAYOUT_NONE,.*?\};',f,re.S).group(0)
D=grab(f,['sSecondReelBiasCheckIndices','sThirdReelBiasCheckIndices','sRowAttributes','sReelBiasChances','sReelIconAnimByReelAndPos','sPayoutTable'],1)
F=grab(f,['TestReelIconAttribute','ReelIconToPayoutRank','TwoReelBiasCheck','OneReelBiasCheck','GetNextReelPosition','StopReel1','StopReel2','StopReel3','CalcSlotBias','CalcPayout'])
C=H+'''#define NUM_REELS 3
#define REEL_LENGTH 21
#define NUM_MATCH_LINES 5
#define ROWATTR_COL1POS 0
#define ROWATTR_COL2POS 1
#define ROWATTR_COL3POS 2
#define ROWATTR_MINBET 3
'''+en+'''
struct M{u16 machineIdx,machineBias,bet,payout,biasCooldown;s16 reelPositions[3],reelSubpixel[3],destReelPos[3],reelStopOrder[3];u8 winFlags[5];int reel2BiasInPlay;} mm,*sSlotMachineState=&mm;
static bool32 TestReelIconAttribute(s32,s32);
'''+D+'\n'+F+'''
// phase = frames since the reel sat at position 0 (3 frames a symbol, position goes down)
static void press(int r,int ph){ph=((ph%63)+63)%63;int sub=ph%3,p=(21-ph/3)%21;mm.reelPositions[r]=p;mm.reelSubpixel[r]=sub;if(r==0)StopReel1(0);else if(r==1)StopReel2(1);else StopReel3(2);mm.reelPositions[r]=mm.destReelPos[r];mm.reelSubpixel[r]=0;}
int main(int c,char**v){double J=atof(v[1]);int aim=atoi(v[2]);long T=20000000;
 for(int id=0;id<6;id++){memset(&mm,0,sizeof mm);mm.machineIdx=id;double pay=0,p7=0,pr=0;long hits=0;
  for(long t=0;t<T;t++){mm.bet=3;CalcSlotBias();
   for(int r=0;r<3;r++){int ph;if(!aim)ph=Random()%63;else{ // want a 7 about 2 symbols above the window: best = position where icon 7 will come in
      int s[3],k=0;for(int i=0;i<21;i++)if(sReelIconAnimByReelAndPos[r][i]==ICON_7)s[k++]=i;int q=s[Random()%k];
      int pos=(q+AIM+21)%21;ph=(21-pos)*3+(int)lrint(N()*J);}
     press(r,ph);}
   int m=CalcPayout();pay+=mm.payout;if(m){hits++;mm.machineBias=0;}if(m==PAYOUT_7)p7++;if(m==PAYOUT_ROCKET)pr++;}
  printf("machine %d return %.3f coins per 3 bet  net %.2f/spin  777 1 in %.0f rocket 1 in %.0f hit %.2f\\n",id,pay/T,pay/T-3,T/p7,T/pr,(double)hits/T);}
}
'''
open('fr.c','w').write(C)
# ---- Emerald
s=open('/tmp/x/g3/pokeemerald/src/slot_machine.c').read()
en='\n'.join(re.findall(r'^enum \{\n    (?:SYMBOL|MATCH|LEFT).*?^\};',s,re.S|re.M))
st=re.search(r'^struct SlotMachine\n\{.*?^\};',s,re.S|re.M).group(0)
st=re.split(r'\n[^\n]*slotReelTasks',st)[0]+'\n};'
names=re.findall(r'^static \w+ (DecideStop_\w+|MismatchedSyms_\w+|NeitherMatchNor7Mismatch|IfSymbol7_SwitchColor|EitherSymbolAtPos_Reel1|AreCherriesOnScreen_Reel1|BiasedTowardCherryOr7s|GetBiasSymbol|GetSymbolAtRest|GetSymbol|GetMatchFromSymbols|CheckMatch\w*|ShouldTrySpecialBias|TrySelectBias_\w+|DrawMachineBias|ResetBiasFailure|GetReelTimeSpinProbability|GetReelTimeDraw|ReelTimeSpeed)\([^\n]*\)$',s,re.M)
names=list(dict.fromkeys(names))
F=grab(s,names); pro='\n'.join(re.sub(r'\n\{.*',';',x,flags=re.S) for x in [grab(s,[n]) for n in names])
D=grab(s,['sReelSymbols','sSpecialDrawOdds','sBiasProbabilities_Special','sBiasProbabilities_Regular','sReelTimeProbabilities_NormalGame','sReelTimeProbabilities_LuckyGame','sReelTimeSpeed_Probabilities','sQuarterSpeed_ProbabilityBoost','sBiasSymbols','sBiasesSpecial','sBiasesRegular','sSymbolToMatch','sSlotMatchFlags','sSlotPayouts'],1)
D2='\n'.join(re.search(r'^static [^\n]*'+n+r'\[?.*?^\};',s,re.S|re.M).group(0) for n in re.findall(r'\((?:\*const )?\*?(?:const )?(sDecideStop_\w+)\[',s))
defs='\n'.join(re.findall(r'^#define (?:BIAS_|MAX_BET|SYMBOLS_PER|REEL_|MAX_EXTRA)[^\n]*',s,re.M)); defs='\n'.join(re.findall(r'^(#define (?:BIAS_|MAX_BET|SYMBOLS_PER|REEL_|MAX_EXTRA)[^\n]*)',s,re.M))
C=H+defs+'\nenum {SLOT_MACHINE_UNLUCKIEST,SLOT_MACHINE_UNLUCKIER,SLOT_MACHINE_UNLUCKY,SLOT_MACHINE_LUCKY,SLOT_MACHINE_LUCKIER,SLOT_MACHINE_LUCKIEST,NUM_SLOT_MACHINE_IDS};\n#define MAX_COINS 9999\n'+en+'\n'+st+'\nstatic struct SlotMachine mm,*sSlotMachine=&mm;static void FlashMatchLine(u8 x){}\n'+pro+'\n'+D+'\n'+D2+'\n'+F+'''
static void press(int r,int px){px=((px%504)+504)%504;mm.reelPixelOffsets[r]=px;mm.reelPositions[r]=21-px/24;mm.winnerRows[r]=0;mm.reelExtraTurns[r]=0;
 if(mm.reelTimeSpinsLeft==0){if(mm.machineBias==0||!mm.didNotFailBias||!sDecideStop_Bias[r]()){mm.didNotFailBias=FALSE;sDecideStop_NoBias[r]();}}
 if(px%24)px+=24-px%24;px+=24*mm.reelExtraTurns[r];px%=504;mm.reelPixelOffsets[r]=px;mm.reelPositions[r]=21-px/24;}
int main(int c,char**v){double J=atof(v[1]);int aim=atoi(v[2]);long T=6000000;
 for(int id=0;id<6;id++){memset(&mm,0,sizeof mm);mm.machineId=id;double pay=0,bet=0,p7=0,pm=0,rt=0;int replay=0;
  for(long t=0;t<T;t++){mm.payout=0;mm.machineBias&=BIAS_7;if(!replay)bet+=3;mm.bet=3;replay=0;
   DrawMachineBias();if(mm.machineBias&BIAS_REELTIME){GetReelTimeDraw();if(mm.reelTimeDraw)mm.pikaPowerBolts=0;mm.reelTimeSpinsUsed=0;mm.reelTimeSpinsLeft=mm.reelTimeDraw;mm.machineBias&=~BIAS_REELTIME;}
   int sp=8;if(mm.reelTimeSpinsLeft){sp=ReelTimeSpeed();rt++;}
   ResetBiasFailure();int col=-1,row=2;
   for(int r=0;r<3;r++){int px;if(!aim)px=Random()%504;else{int want=col<0?(Random()&1):col;int s[3],k=0;for(int i=0;i<21;i++)if(sReelSymbols[r][i]==want)s[k++]=i;int q=s[Random()%k];
      int rows=mm.reelTimeSpinsLeft?2:2-AIM; // symbol q at this row when pressed
      int pos=q-rows;px=((21-pos)*24-(mm.reelTimeSpinsLeft?12:0))+(int)lrint(N()*J)*sp;}
     press(r,px);if(r==0){for(int i=1;i<4;i++){int g=GetSymbolAtRest(0,i);if(g<2){col=g;row=i;}}}}
   mm.machineBias&=BIAS_7;CheckMatch();if(mm.reelTimeSpinsLeft){mm.reelTimeSpinsLeft--;mm.reelTimeSpinsUsed++;}
   if(mm.matches){pay+=mm.payout;mm.netCoinLoss-=mm.payout;if(mm.netCoinLoss<0)mm.netCoinLoss=0;
     int st=mm.matches&((1<<MATCH_BLUE_7)|(1<<MATCH_RED_7));if(st)p7++;if(mm.matches&(1<<MATCH_MIXED_7))pm++;
     if(st||mm.matches&(1<<MATCH_MIXED_7)){mm.machineBias=0;if(st){mm.reelTimeSpinsLeft=0;mm.luckyGame=!!(mm.matches&(1<<MATCH_BLUE_7));}}
     if(mm.matches&(1<<MATCH_POWER)&&mm.pikaPowerBolts<16)mm.pikaPowerBolts++;if(mm.matches&(1<<MATCH_REPLAY))replay=1;}
   else{mm.netCoinLoss+=3;if(mm.netCoinLoss>9999)mm.netCoinLoss=9999;}}
  printf("machine %d back %.1f%% net %.2f/spin 777 1 in %.0f mixed 1 in %.0f reeltime spins 1 in %.0f\\n",id,100*pay/bet,(pay-bet)/T,T/p7,T/pm,T/rt);}
}
'''
open('em.c','w').write(C)
