# Génère les sons 8 bits du portfolio (WAV mono 22 kHz, 16 bits).
# Python standard uniquement (pas de numpy) : python gen-sons.py public/assets/audio
import math, random, struct, sys, wave
from pathlib import Path

TAUX = 22050  # échantillons par seconde : suffisant pour du 8 bits, fichiers légers
VOLUME = 0.45  # volume général : tout est baissé d'un coup ici

def carre(f, t, rapport=0.5):
    # Onde carrée : le son typique des vieilles consoles. rapport = largeur du créneau.
    return 1.0 if (f * t) % 1 < rapport else -1.0

def triangle(f, t):
    # Onde triangle : plus ronde et douce que la carrée (sons type « Undertale »).
    x = (f * t) % 1
    return 4 * x - 1 if x < 0.5 else 3 - 4 * x

def enveloppe(i, n, attaque=0.005, relache=0.6):
    # Monte vite puis redescend : évite les « clics » au début et à la fin.
    t = i / TAUX
    duree = n / TAUX
    a = min(1.0, t / attaque) if attaque else 1.0
    fin = duree * relache
    r = 1.0 if t < duree - fin else max(0.0, (duree - t) / fin)
    return a * r

def note(f, duree, volume=0.3, rapport=0.5, glisse=0.0):
    # Une note carrée ; glisse = variation de fréquence (Hz/s) pour les effets montants/descendants.
    n = int(duree * TAUX)
    return [volume * enveloppe(i, n) * carre(f + glisse * i / TAUX, i / TAUX, rapport) for i in range(n)]

def doux(f, duree, volume=0.3, glisse=0.0, relache=0.8):
    # Note triangle, avec glissé de fréquence ; la phase est cumulée pour un glissé propre.
    n = int(duree * TAUX)
    sortie, phase = [], 0.0
    for i in range(n):
        phase += (f + glisse * i / TAUX) / TAUX
        x = phase % 1
        v = 4 * x - 1 if x < 0.5 else 3 - 4 * x
        sortie.append(volume * enveloppe(i, n, 0.002, relache) * v)
    return sortie

def silence(duree):
    return [0.0] * int(duree * TAUX)

def bruit(duree, volume=0.25, grain=8):
    # Bruit « pixelisé » : une valeur au hasard gardée sur quelques échantillons (son plus sourd).
    random.seed(4)
    n = int(duree * TAUX)
    sortie, v = [], 0.0
    for i in range(n):
        if i % grain == 0:
            v = random.uniform(-1, 1)
        sortie.append(volume * enveloppe(i, n, 0.002, 0.9) * v)
    return sortie

def ecrire(chemin, echantillons):
    with wave.open(str(chemin), 'wb') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(TAUX)
        f.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, e * VOLUME)) * 32767)) for e in echantillons))

SONS = {
    # 1. Pas : petit « pouc » grave et rond qui descend ; 2 hauteurs jouées en alternance (gauche/droite)
    'pas-1': doux(150, 0.06, volume=0.5, glisse=-900),
    'pas-2': doux(135, 0.06, volume=0.5, glisse=-900),
    # 2. Bip de dialogue : note courte et aiguë, jouée toutes les 2-3 lettres
    'dialogue': note(880, 0.04, volume=0.15, rapport=0.25),
    # 3. Allumage du PC : arpège montant do-mi-sol-do
    'pc-allumage': note(523, 0.07) + note(659, 0.07) + note(784, 0.07) + note(1047, 0.18),
    # 4a. Ouverture de fenêtre : petit glissé vers l'aigu
    'fenetre-ouvrir': note(500, 0.08, volume=0.2, glisse=4000),
    # 4b. Fermeture : le même vers le grave
    'fenetre-fermer': note(820, 0.08, volume=0.2, glisse=-4000),
    # 5. Notification « carillon » : deux notes douces (sol puis do) ; choisie le 6 déc (la « bulle » écartée)
    'notification': doux(784, 0.09, volume=0.4) + doux(1047, 0.22, volume=0.4),
}

if __name__ == '__main__':
    dossier = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
    dossier.mkdir(parents=True, exist_ok=True)
    for nom, echantillons in SONS.items():
        ecrire(dossier / f'{nom}.wav', echantillons)
        print(nom, f'{len(echantillons) / TAUX:.2f} s')
