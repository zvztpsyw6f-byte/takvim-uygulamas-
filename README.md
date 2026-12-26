# DersTakvim — Akıllı Takvim ve Ders Çalışma Takip Uygulaması

Hem telefondan (iPhone / Android) hem bilgisayardan açabileceğin, ödev teslim tarihlerini ve tekrarlayan rutinlerini otomatik olarak günlük programa dağıtan **sıfır-kurulum (build gerektirmeyen) PWA** uygulaması.

## Özellikler

- **Akıllı Otomatik Planlayıcı:**
  - *Sabit günlü rutinleri* (ör. Pzt-Çar-Cum Almanca, 45 dk) ilgili günlere yerleştirir.
  - *Haftalık kotalı rutinleri* (ör. Haftada 2 gün dinleme, 30 dk) haftanın en boş günlerine dağıtır.
  - *Ödevleri* son teslim tarihine ve önceliğine göre kalan günlere dengeli bloklara bölerek yerleştirir.
  - Yetişmeyecek ödevler için otomatik uyarı çıkarır.
- **Bugün Ekranı:** Günlük çalışma blokları, ilerleme çubuğu, tek tıkla tamamlandı/atlandı işaretleme.
- **Dahili Pomodoro Sayacı:** Herhangi bir çalışma bloğunu başlat, bitince süreyi otomatik kaydet.
- **Takvim:** Haftalık ve aylık görünüm, günlük doluluk göstergesi, teslim günü rozetleri.
- **Çevrimdışı & Mobil Uyum:** Service Worker + Web App Manifest ile telefona "Ana ekrana ekle" diyerek uygulama gibi yüklenir.

---

## Bu Kodu Nereye Atacağım? (En Kolay 3 Adım)

Bu proje **hiçbir kurulum (`npm`, `node` vb.) gerektirmez**. Doğrudan yükleyip yayınlayabilirsin.

### 1. GitHub'a Yükle
1. [github.com](https://github.com) üzerinde ücretsiz hesap aç.
2. Sağ üstten **New repository** de, adını `ders-takvim` yap ve **Create repository**'ye bas.
3. **uploading an existing file** linkine tıkla.
4. Bu klasördeki tüm dosyaları (`index.html`, `styles.css`, `manifest.json`, `icon.svg`, `sw.js`, `js/` klasörü) sürükleyip bırak → **Commit changes**.

### 2. Vercel ile Ücretsiz Yayına Al
1. [vercel.com](https://vercel.com) sitesine GitHub hesabınla giriş yap.
2. **Add New → Project** seç.
3. `ders-takvim` deponu seç → **Deploy** butonuna bas (Framework ayarına dokunma, "Other" kalabilir).
4. 10 saniyede sana `https://ders-takvim-xxxx.vercel.app` gibi **kendi web linkini** verir.

### 3. iPhone / Android ve Bilgisayarda Kullan
- **Bilgisayar:** Vercel linkini tarayıcıda aç ve yer imlerine ekle.
- **iPhone (Safari):** Linki Safari'de aç → Alt ortadaki **Paylaş** ikonuna bas → **Ana Ekrana Ekle** seç.
- **Android (Chrome):** Linki aç → Sağ üst menü → **Ana ekrana ekle / Uygulamayı yükle** seç.

> [!NOTE]
> Şu an veriler cihazın tarayıcısında (`localStorage`) saklanır; bu yüzden ilk açılışta hemen çalışır. İstersen Ayarlar > **Dışa Aktar** ile yedek alıp diğer cihazda **İçe Aktar** yapabilirsin. İki cihaz arasında *anlık otomatik senkronizasyon* istediğinde `supabase/schema.sql` dosyasını ücretsiz bir Supabase projesine yapıştırıp bağlayabiliriz.
