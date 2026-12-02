#!/bin/zsh
# Render every NN-*.html page here to PNG at 2x. Usage: ./render.sh [file.html ...]
cd "${0:A:h}"
for f in ${@:-[0-9][0-9]-*.html}; do
  h=$(grep -o 'body{[^}]*height:[0-9]*px' $f | grep -o 'height:[0-9]*' | cut -d: -f2); h=${h:-1140}
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
    --force-device-scale-factor=2 --window-size=1600,$h --virtual-time-budget=6000 \
    --screenshot="$PWD/${f%.html}.png" "file://${PWD// /%20}/$f" 2>/dev/null && echo "✓ ${f%.html}.png"
done
