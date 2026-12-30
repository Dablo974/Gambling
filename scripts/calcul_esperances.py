"""Exact enumeration for MINIGAMES.md (virtual currency only; Python 3, stdlib)."""
from collections import Counter
from fractions import Fraction as F
from itertools import product, permutations, combinations
from math import sqrt

def dist(rows):
    out = Counter()
    for r,p in rows: out[F(r)] += F(p)
    assert sum(out.values()) == 1, out
    return out

def mix(a,b,p):
    return dist([(r,w*(1-p)) for r,w in a.items()]+[(r,w*p) for r,w in b.items()])

def mapped(d,fn):
    return dist((fn(r),p) for r,p in d.items())

def protect_and_boost(d):
    # G1 on loss (10% shortfall), G2 on profit (5% net profit).
    return mapped(d,lambda r: r+max(0,1-r)*F('0.10')+max(0,r-1)*F('0.05'))

def stats(d):
    mu=sum(r*p for r,p in d.items())
    sd=sqrt(float(sum((r-mu)**2*p for r,p in d.items())))
    return float(mu),sd,float(sum(p for r,p in d.items() if r<1)),float(d.get(F(0),0))

def duel(a,b): return F('2.05') if a>b else F(1) if a==b else F(0)
dice=dist((duel(a,b),F(1,36)) for a,b in product(range(1,7),repeat=2))
dice_s=dist((duel(2 if a==1 else a,b),F(1,36)) for a,b in product(range(1,7),repeat=2))
coin=dist([(0,F(1,2)),('2.04',F(1,2))])
coin_s=dist([(0,F(19,40)),('2.04',F(21,40))])
deck=list(product(range(2,15),range(4)))
# Only ranks matter for the duel. Enumerate ordered draws of distinct physical cards.
card_rows=Counter(); card_best_rows=Counter()
for a,b,c in permutations(deck,3):
    card_rows[duel(b[0],a[0])]+=1
    card_best_rows[duel(max(b[0],c[0]),a[0])]+=1
n=sum(card_rows.values())
card=dist((r,F(k,n)) for r,k in card_rows.items())
card_best=dist((r,F(k,n)) for r,k in card_best_rows.items())
card_s=mix(card,card_best,F(1,5))

def score(d):
    n=len(set(d));s=sorted(d)
    return sum(d)+(12 if n==1 else 3 if n==2 else 5 if s[2]-s[1]==s[1]-s[0]==1 else 0)
def triple_pay(s):
    return F('0.4' if s<=10 else '0.8' if s<=14 else '1.8' if s<=18 else '2.7' if s<=22 else '4')
def jade(d):
    a=list(d); i=a.index(min(a)); a[i]=min(6,a[i]+1);return tuple(a)
def mira(d):
    a=list(d);p=next((x for x in a if a.count(x)==2),None)
    if p is not None:
        i=next(i for i,x in enumerate(a) if x!=p)
        if abs(a[i]-p)==1:a[i]=p
    return tuple(a)
trip=dist((triple_pay(score(d)),F(1,216)) for d in product(range(1,7),repeat=3))
def apply_triple(d,eff):
    out=Counter()
    for state,p in d.items():
        new=jade(state) if eff=='jade' and min(state)<=2 else mira(state) if eff=='mira' else state
        chance=F(1,4) if eff=='jade' else F(1,5)
        out[state]+=p*(1-chance);out[new]+=p*chance
    return out
trip_start=Counter({d:F(1,216) for d in product(range(1,7),repeat=3)})
def triple_team(order):
    d=trip_start
    for eff in order:d=apply_triple(d,eff)
    return dist((triple_pay(score(s)),p) for s,p in d.items())
trip_s=triple_team(['jade'])
wheel=dist([(0,F(35,100)),('0.5',F(30,100)),('1.5',F(20,100)),(3,F(10,100)),('5.4',F(5,100))])
wheel_s=dist([(0,F(28,100))]+[(r,p*F(7,100)) for r,p in wheel.items()]+[(r,p) for r,p in wheel.items() if r!=0])

def number_pay(gap,t):return F('8.2' if t in (1,10) else '6.2') if gap==0 else F(2) if gap==1 else F(0)
def number(target,active=False):
    return dist((number_pay(max(0,abs(x-target)-step),target),F(1,10)*p) for x in range(1,11) for step,p in ([(0,F(9,10)),(1,F(1,10))] if active else [(0,F(1))]))
chest=dist((r,F(1,3)) for r in [0,'1.05','2.01'])
chest_s=mix(chest,dist((r,F(1,2)) for r in ['1.05','2.01']),F(1,5))

def combination(cards):
    ranks=sorted(r for r,_ in cards); suits={s for _,s in cards}
    straight=len(set(ranks))==3 and (ranks[2]-ranks[1]==ranks[1]-ranks[0]==1 or ranks==[2,3,14])
    flush=len(suits)==1
    if straight and flush:return 'straight_flush'
    if len(set(ranks))==1:return 'triple'
    if straight:return 'straight'
    if flush:return 'flush'
    if len(set(ranks))==2:return 'pair'
    return 'high'
pay={'high':F('.67'),'pair':F('1.8'),'flush':F(2),'straight':F('2.5'),'triple':F(5),'straight_flush':F(10)}
counts=Counter(combination(c) for c in combinations(deck,3))
n=sum(counts.values())
three=dist((pay[k],F(v,n)) for k,v in counts.items())
three_s=dist((pay[k]+(F('.30') if k=='pair' else 0),F(v,n)) for k,v in counts.items())

if __name__=='__main__':
    print('game|base RTP|SD|P(net loss)|P(total loss)|special RTP|team RTP')
    for name,b,s in [('Duel',dice,dice_s),('Coin',coin,coin_s),('Card',card,card_s),('Triple',trip,trip_s),('Wheel',wheel,wheel_s),('Number center',number(5),number(5,True)),('Number edge',number(1),number(1,True)),('Chests',chest,chest_s),('Three cards',three,three_s)]:
        print(name,*[f'{x:.6f}' for x in (*stats(b),stats(s)[0],stats(protect_and_boost(s))[0])],sep='|')
    print('Three cards counts:',counts)
    for order in [['jade','mira'],['mira','jade']]:
        d=triple_team(order)
        print(order,stats(d)[0],stats(mapped(d,lambda r:r+max(0,r-1)*F('.05')))[0])
    print('Triple base counts:',{str(k):str(v) for k,v in trip.items()})
