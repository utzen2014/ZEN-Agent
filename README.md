# Agent Ofisi (Android)

## 1. Firebase
1. console.firebase.google.com > yeni proje > Web uygulaması ekle. Ayarları `firebase-config.js` içine yapıştır.
2. Authentication > Sign-in method > E-posta/Şifre'yi aç.
3. Firestore Database oluştur > Rules sekmesine `firestore.rules` içeriğini yapıştır > Publish.

## 2. APK'yı GitHub'da derle
1. github.com'da yeni depo aç, Add file > Upload files ile tüm dosyaları yükle.
2. Add file > Create new file. Ad kutusuna `.github/workflows/apk.yml` yaz, `apk.yml` içeriğini yapıştır, Commit.
3. Actions sekmesinde APK işinin yeşil olmasını bekle.
4. İşin içine gir, en alttan `agent-ofisi-apk` dosyasını indir ve zip'i aç.
5. `app-debug.apk` dosyasını telefona atıp kur (bilinmeyen kaynaklardan kuruluma izin ver).

## Notlar
- OpenRouter anahtarını dosyalara yazma; uygulamada sorulunca gir. Harcama limiti koy.
- Bu bir test (debug) APK'sı. Yeni sürümü kurarken eskisini kaldırman gerekebilir. Play Store için imzalı sürüm gerekir.
- Agentlar kodu yazar ama çalıştırmaz. Sohbet geçmişi uygulama kapanınca silinir.
