# Réduit l'opening JoJo (1080p) à la taille de l'écran de la télé de la chambre : 52×24 px.
# Écran de la télé dans la chambre : x 106 → 158, y 20 → 44 (pixels du jeu).
# « Cover » : on remplit tout l'écran (52×30) puis on rogne le haut et le bas (52×24).
# Usage (PowerShell, depuis le dossier du projet, ffmpeg installé) :
#   .\docs\design\outils\reduire-video-tele.ps1 ..\opening-jojo-part2.mp4
param([string]$source = "..\opening-jojo-part2.mp4")
ffmpeg -y -i $source -map 0:v:0 -map 0:a:0 `
  -vf "scale=52:30:flags=area,crop=52:24:0:3,eq=saturation=1.25:contrast=1.08" `
  -c:v libx264 -profile:v baseline -pix_fmt yuv420p -crf 20 -r 24000/1001 `
  -c:a aac -b:a 128k -ac 2 -movflags +faststart `
  public/assets/video/opening-jojo-part2.mp4
