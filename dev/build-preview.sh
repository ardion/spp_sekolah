#!/bin/sh
# Rakit preview lokal di dev/build: web/ + backend apps-script/*.gs + mock layanan Google.
set -e
cd "$(dirname "$0")"
rm -rf build && mkdir -p build
cp -R ../web/. build/
cat ../apps-script/*.gs > build/backend.js
cp mock-gas.js mock-run.js build/
echo "export const API_URL = 'https://mock.local/exec';" > build/assets/js/config.js
# Mock + backend dimuat sebelum modul aplikasi.
sed 's#<script type="module" src="/assets/js/main.js"></script>#<script src="/mock-gas.js"></script><script src="/backend.js"></script><script src="/mock-run.js"></script>\n  &#' ../web/index.html > build/index.html
grep -q mock-run.js build/index.html
echo "dev/build siap → node dev/serve.js"
