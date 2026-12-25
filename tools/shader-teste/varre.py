# ganho de croma por matiz com croma BAIXO, a zona da pedra/céu/névoa
import sys,re
src=open(__file__.replace('varre.py','hue.py')).read()
src=src.replace("((.22,.03),(.35,.04),(.55,.06))","((.15,.012),(.15,.025),(.25,.012),(.25,.025),(.25,.045),(.40,.012),(.40,.025),(.40,.045),(.60,.015),(.60,.030))").replace("f' L={L}'","f' {L} C{C}'")
exec(src)
