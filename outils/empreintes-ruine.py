# Empreintes des décors que le jeu dessine dans les bâtiments à explorer (corps, lits, plantes, grilles…), pour les reconnaître dans l'image affichée.
# python outils/empreintes-ruine.py <myhordes>  ->  src/ruine-empreintes.js : par lieu, les 16 tuiles et les décors réduits à 150 points par tronçon, et la place de chaque décor
import sys, re, io, json, base64
from PIL import Image
R, N = sys.argv[1] + '/', 150; A = R + 'assets/img/explore/'; src = open(R + 'src/Enum/Game/ExplorableRuinSkin.php', encoding='utf8').read().split('assetDecals')[1]
def webp(im, q):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return base64.b64encode(b.getvalue()).decode()
def pose(f, w, h, x, y):      # comme le jeu : l'image étirée à sa place exacte, en fractions de tronçon
    s = Image.open(f).convert('RGBA'); x0, y0, W, H = int(x * N) - 1, int(y * N) - 1, int(w * N) + 4, int(h * N) + 4; sx, sy = s.width / (w * N) / 4, s.height / (h * N) / 4
    return s.transform((W * 4, H * 4), Image.AFFINE, (sx, 0, (x0 - x * N) * sx * 4, 0, sy, (y0 - y * N) * sy * 4), Image.BICUBIC).resize((W, H), Image.BOX), [x0, y0, W, H]
ENTETE = """// Des images, pas du code : chaque longue suite de lettres est une image WebP écrite en base64.
// À quoi ça sert : reconnaître, dans l'image que le jeu affiche déjà, les décors du couloir (corps, lits, plantes,
// grilles…). Lu par ruine-lit.js, et par lui seul.
// Pour chaque lieu : les tuiles 0 (entrée) à 15, puis les décors empilés, puis la place de chacun [nom, x, y, l, h].
// Tout vient des images publiques du jeu (MyHordes, CC BY-NC-SA 4.0), réduites. Pour refaire ce fichier :
// python outils/empreintes-ruine.py <dossier de MyHordes>
"""
S = {}
for lieu, bloc in re.findall(r"self::(\w+) => new ArrayCollection\(\[(.*?)\]\),", src, re.S):
    l = lieu.lower(); tu = Image.new('RGB', (4 * N, 4 * N))
    for c in range(16): f = f'{A}{l}/' + (f'{c >> 3 & 1}{c >> 1 & 1}{c & 1}{c >> 2 & 1}' if c else 'exit') + '.png'; im = Image.new('RGBA', (N, N), (0, 0, 0, 255)); im.alpha_composite(Image.open(f).convert('RGBA').resize((N, N), Image.BOX)); tu.paste(im.convert('RGB'), (c % 4 * N, c // 4 * N))
    D = [(k, *pose(f"{A}{l}/{i.split('/')[-1]}", *map(float, (w, h, x, y)))) for k, w, h, x, y, i in re.findall(r"'(\d+[ab]?)' => \[\s*'w' => ([\d.]+),\s*'h' => ([\d.]+),\s*'x' => ([\d.]+),\s*'y' => ([\d.]+),\s*'i' => [\"']([^\"']+)", bloc)]
    pl = Image.new('RGBA', (max(p[2] for _, _, p in D), sum(p[3] for _, _, p in D))); y = 0; P = []
    for k, im, p in D: pl.paste(im, (0, y)); P.append([k, *p]); y += p[3]
    S[l] = [webp(tu, 45), webp(pl, 70), P]
open('src/ruine-empreintes.js', 'w', encoding='utf8', newline='\n').write(ENTETE + 'export const EMPREINTES = {\n' + ''.join(f"  {l}: ['{a}', '{b}', {json.dumps(p, separators=(',', ':'))}],\n" for l, (a, b, p) in S.items()) + '};\n')
