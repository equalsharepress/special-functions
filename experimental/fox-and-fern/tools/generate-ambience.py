"""Original procedural low-volume ambient loops. No samples or music."""
import numpy as np
from scipy.io.wavfile import write
from pathlib import Path
import subprocess
rng=np.random.default_rng(69271)
sr=24000; duration=72; n=sr*duration; t=np.arange(n)/sr; f=np.fft.rfftfreq(n,1/sr)
out=Path(__file__).resolve().parents[1]
def noise(lo,hi):
    # Periodic filtered noise, seamless at the buffer boundary.
    x=np.fft.rfft(rng.normal(size=n))
    band=(1-np.exp(-(f/max(1,lo))**4))*np.exp(-(f/hi)**4)
    a=np.fft.irfft(x*band,n=n); return a/(np.std(a)+1e-9)
def softmod(*freqs):
    return sum(np.sin(2*np.pi*k*t/duration+rng.uniform(0,2*np.pi)) for k in freqs)/len(freqs)
def bird(x,start,base,phrase):
    for i,(d,shift) in enumerate(phrase):
        L=int(d*sr);u=np.arange(L)/sr; a=int(start*sr)
        # Short gently changing whistles, softly rounded, low density.
        freq=base+shift+330*np.sin(np.pi*u/d)+100*np.sin(2*np.pi*5*u)
        ph=np.cumsum(freq)*2*np.pi/sr
        env=np.sin(np.pi*u/d)**1.8
        sig=(np.sin(ph)+.17*np.sin(2*ph)) * env
        idx=(np.arange(L)+a)%n
        x[idx]+=(.028+rng.uniform(0,.015))*sig
        start+=d+rng.uniform(.09,.25)
def save(name,x,rms=.022):
    x=x-np.mean(x); x*=rms/(np.std(x)+1e-9); x=np.tanh(x/.26)*.26
    # Baked 2.5-second raised-cosine entrance/exit eliminates abrupt playback restarts.
    # Unlike a browser volume ramp this also works on mobile platforms that ignore volume.
    fade=int(2.5*sr); envelope=.5-.5*np.cos(np.linspace(0,np.pi,fade))
    x[:fade]*=envelope; x[-fade:]*=envelope[::-1]
    wav=Path('/tmp')/(name+'.wav');write(wav,sr,(x*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-codec:a','libmp3lame','-b:a','56k',str(out/(name+'.mp3'))],check=True)
wind=.011*noise(70,560)*(.68+.30*softmod(3,5,7))+.005*noise(500,1750)*(.7+.3*softmod(7,9,14))
forest=wind.copy()
for start,base in [(2.4,2350),(8.6,1730),(15.4,2800),(23.3,2160),(30.2,2600),(39.4,2100),(49.0,2650),(58.3,1820),(66.1,2380)]:
    bird(forest,start,base,[(.18,200),(.12,-190),(.22,80)])
save('ambience-woods',forest,.020)
water=.014*noise(90,720)*(.63+.37*softmod(10,12,15))+.007*noise(850,4200)*(.55+.42*softmod(9,11,16))+.004*wind
for start,base in [(6.5,2000),(24.5,2480),(43.1,2200),(61.7,1930)]:bird(water,start,base,[(.18,150),(.24,-60)])
save('ambience-shore',water,.024)
winter=.017*noise(50,420)*(.66+.34*softmod(3,5,7))+.006*noise(400,1000)*(.65+.32*softmod(8,11,13))
save('ambience-winter',winter,.018)
fire=.005*noise(60,350)+.008*noise(300,1900)*(.8+.2*softmod(5,7,9))
for _ in range(500):
    a=rng.integers(n);d=rng.uniform(.009,.065);L=int(d*sr);u=np.arange(L)/sr
    click=rng.normal(size=L)*np.exp(-u/(d/4))*np.minimum(1,u/.0008)
    fire[(a+np.arange(L))%n]+=click*rng.uniform(.015,.060)
save('ambience-hearth',fire,.022)
