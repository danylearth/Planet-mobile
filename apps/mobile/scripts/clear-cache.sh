#!/usr/bin/env bash
# Limpeza agressiva de cache – Expo, Metro, NativeWind, navegador
# Rode: ./scripts/clear-cache.sh   ou   npm run clear-cache

set -e
MOBILE_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MONOREPO_ROOT="$(cd "$MOBILE_ROOT/../.." && pwd)"

echo "=== Limpeza agressiva de cache ==="
echo "App mobile: $MOBILE_ROOT"
echo ""

# 1. Cache do Expo
echo "[1/7] Removendo .expo..."
rm -rf "$MOBILE_ROOT/.expo"
rm -rf "$MONOREPO_ROOT/.expo"
echo "     OK"

# 2. Cache do Metro (local e global)
echo "[2/7] Removendo cache do Metro..."
rm -rf "$MOBILE_ROOT/node_modules/.cache"
rm -rf "$MONOREPO_ROOT/node_modules/.cache"
rm -rf "$MOBILE_ROOT/.metro"
rm -rf /tmp/metro-* 2>/dev/null || true
rm -rf /tmp/haste-* 2>/dev/null || true
echo "     OK"

# 3. Cache do Babel
echo "[3/7] Removendo cache do Babel..."
rm -rf "$MOBILE_ROOT/node_modules/.cache/babel-loader" 2>/dev/null || true
rm -rf "$MONOREPO_ROOT/node_modules/.cache/babel-loader" 2>/dev/null || true
echo "     OK"

# 4. Build outputs e temp do NativeWind/Expo
echo "[4/7] Removendo builds e temp..."
rm -rf "$MOBILE_ROOT/dist" 2>/dev/null || true
rm -rf "$MOBILE_ROOT/.expo-shared" 2>/dev/null || true
rm -rf "$MOBILE_ROOT/.nativewind" 2>/dev/null || true
echo "     OK"

# 5. Watchman (se existir)
echo "[5/7] Limpando Watchman..."
watchman watch-del-all 2>/dev/null || echo "     (Watchman não instalado ou nada para limpar)"
echo "     OK"

# 6. Cache do npm (opcional, descomente se precisar)
# echo "[6/7] Limpando cache npm..."
# npm cache clean --force
# echo "     OK"

echo "[6/7] Pulando cache npm (use 'npm cache clean --force' manualmente se quiser)"
echo "     OK"

# 7. Instrução para o navegador
echo "[7/7] Concluído."
echo ""
echo "=== Próximos passos ==="
echo "1. Feche TODAS as abas do app (localhost:8081 etc.)."
echo "2. No navegador: limpe o cache do site ou use uma janela anônima:"
echo "   - Chrome/Edge: DevTools (F12) → Application → Clear storage → Clear site data"
echo "   - Ou abra em aba anônima (Ctrl+Shift+N / Cmd+Shift+N)"
echo "3. Rode o app de novo:"
echo "   cd $MOBILE_ROOT"
echo "   npx expo start --clear --web"
echo ""
