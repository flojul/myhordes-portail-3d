# Empreintes des tuiles et des portes des bâtiments à explorer, pour reconnaître dans l'image affichée par le jeu la forme du couloir et la porte.
# python outils/signatures-ruine.py <myhordes>/assets/img/explore  ->  src/ruine-signatures.js (de petits tableaux de nombres, aucune image)
import sys, base64
from PIL import Image
A, LIEUX, PORTES = sys.argv[1] + '/', ['hospital', 'hotel', 'bunker'], ['dtl', 'dt', 'dtr', 'dl', 'dr', 'dbl', 'db', 'dbr']
def tuile(f):      # 25 x 25, luminance
    im = Image.open(f).convert('RGBA'); n = Image.new('RGBA', im.size, (0, 0, 0, 255)); n.alpha_composite(im); return n.convert('L').resize((25, 25), Image.BOX).tobytes()
def porte(f):      # 15 x 15, RVBA (150 x 0,1014 = 15,2)
    return Image.open(f).convert('RGBA').resize((15, 15), Image.BOX).tobytes()
ENTETE = """// Des nombres, pas du code : chaque longue suite de lettres est un tableau d'octets écrit en base64.
// À quoi ça sert : reconnaître, dans l'image que le jeu affiche déjà, la forme du couloir et la porte. Lu par
// ruine-lit.js, et par lui seul.
// Pour chaque lieu : les tuiles 1 à 15 (25 x 25 points, luminance), puis les portes (fermée, ouverte, monte,
// descend ; places 1 à 8 ; 15 x 15 points, RVBA).
// Tout vient des images publiques du jeu (MyHordes, CC BY-NC-SA 4.0), réduites. Pour refaire ce fichier :
// python outils/signatures-ruine.py <dossier de MyHordes>/assets/img/explore
"""
S = {}
for l in LIEUX:
    t = b''.join(tuile(f'{A}{l}/{i >> 3 & 1}{i >> 1 & 1}{i & 1}{i >> 2 & 1}.png') for i in range(1, 16)); bas, haut = ('_r', '_b') if l == 'bunker' else ('_b', '_r')
    p = b''.join(porte(f'{A}{l}/{d}{e}.png') for e in ['c', 'o', 'o' + haut, 'o' + bas] for d in PORTES); S[l] = [base64.b64encode(x).decode() for x in (t, p)]
open('src/ruine-signatures.js', 'w', encoding='utf8', newline='\n').write(ENTETE + 'export const SIGNES = {\n' + ''.join(f"  {l}: ['{a}', '{b}'],\n" for l, (a, b) in S.items()) + '};\n')
