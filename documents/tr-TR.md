# iScrcpy Kullanıcı Kılavuzu

iScrcpy, temiz bir GUI ve zengin özelleştirme seçenekleri sunan [scrcpy](https://github.com/Genymobile/scrcpy) tabanlı bir Android cihaz ekran yansıtma aracıdır.

## İçindekiler

- [Hızlı Başlangıç](#hızlı-başlangıç)
- [Cihazları Bağlama](#cihazları-bağlama)
- [Ekran Ayarları](#ekran-ayarları)
- [Kayıt](#kayıt)
- [Pencere Ayarları](#pencere-ayarları)
- [Kamera Yansıtma](#kamera-yansıtma)
- [Kodlama Ayarları](#kodlama-ayarları)
- [Sunucu Ayarları](#sunucu-ayarları)
- [SSS](#sss)
- [Kısayollar](#kısayollar)
- [Destek](#destek)
- [Lisans](#lisans)

---

## Hızlı Başlangıç

### Sistem Gereksinimleri

- Windows 10/11
- Android 5.0+ cihaz
- USB hata ayıklama etkin
- WiFi ağ bağlantısı

### İlk Kullanım

1. iScrcpy'yi indirin ve kurun
2. Android cihazınızı bilgisayara bağlayın
3. Cihazınızda USB hata ayıklamayı yetkilendirin
4. Cihaz kartındaki "Yansıtmayı Başlat" düğmesine tıklayın

### Arayüze Genel Bakış

**Başlık çubuğu**

- Sol üstteki logo aynı zamanda yan çubuğu açma/kapama düğmesidir: imleci üzerine getirin, daralt/genişlet simgesi soluklaşarak görünsün
- Temayı değiştir: açık / koyu arasında geçiş yapar (varsayılan koyu); geçiş, tıklama noktasından daire şeklinde yayılır
- Arayüz sesleri: açık / kapalı, varsayılan kapalı
- Dil menüsü: 简体中文, English, 日本語, 한국어, Español, Français, Türkçe
- Simge Durumuna Küçült / Ekranı Kapla / Kapat. Kapatırken "Tepsiye Küçült" (arka planda çalışmaya devam) mi "Kapat" mı istediğiniz sorulur

**Yan çubuğu**

- Sayfalar: Cihazlar, Ekran, Kodlama, Sunucu, Günlükler, Hakkında
- Daraltıldığında simge şeridine dönüşür; imleci simgenin üzerine getirince adı bir araç ipucunda görünür

Bildirimler (yansıtma başladı, kayıt başladı, hatalar…) pencerenin üst ortasında toast olarak gösterilir. Düğme ipuçları araç ipucu, onaylamalar iletişim kutusu kullanır.

---

## Cihazları Bağlama

### USB Bağlantısı

1. Telefonunuzu USB kablosuyla bilgisayara bağlayın
2. Yetkilendirme isteminde "İzin Ver"e dokunun
3. Cihaz USB cihazları listesinde görünecektir
4. "Yansıtmayı Başlat"a tıklayın

### WiFi Bağlantısı

**Yöntem 1: TCP/IP Modu Kullanma**

1. Önce USB ile bağlanın
2. Cihaz kartındaki "WiFi'yi Etkinleştir"e tıklayın
3. Cihaz IP'si alınana kadar bekleyin
4. USB'yi çıkarın ve WiFi bağlantısı kullanın

**Yöntem 2: Manuel Bağlantı**

1. Telefon ve bilgisayarın aynı ağda olduğundan emin olun
2. Telefonunuzda Geliştirici Seçenekleri → Kablosuz hata ayıklamayı etkinleştirin
3. "WiFi Cihazı Ekle"ye tıklayın
4. Cihaz IP adresini girin (örn: `192.168.1.100:5555`)

### Cihaz Kartı

Her kartta cihaz adı, kimliği, bir USB/WiFi rozeti ve bir durum rozeti bulunur: Yansıtılıyor, Bağlanıyor, Bağlandı, Yetkisiz, Çevrimdışı veya Başlatılıyor... Bir oturum kaydı sürerken `REC` rozeti gösterilir.

| Denetim | Ne zaman görünür | İşlev |
|---------|------------------|-------|
| Yansıtmayı Başlat / Yansıtmayı Durdur | Her zaman | Bu cihazın yansıtmasını başlatır veya durdurur |
| WiFi'yi Etkinleştir | Bağlı USB cihazı | Cihazı WiFi (TCP/IP) moduna geçirir |
| Kamera | Her zaman | Bu cihaz için bağımsız bir kamera penceresi açar veya kapatır |
| Dosya Yöneticisi | Bağlı | Depolamaya göz atar, dosya / klasör yükler, indirir, siler |
| APK Kur | Bağlı | Bilgisayardan bir APK kurar |
| Kaydet | Yansıtılırken | Geçerli oturum için kaydı başlatır / durdurur ("Otomatik Kayıt" ayarını değiştirmez) |
| Sesi kapat / Sesi aç | Yansıtılırken | Yalnızca geçerli oturumun sesini açıp kapatır |
| Cihazı kaldır | Yansıtılmıyorken | Cihazı listeden kaldırır |

Sayfa başlığında ayrıca Yenile, Tümünü Bağla (bağlı tüm cihazlarda yansıtmayı başlatır) ve WiFi Cihazı Ekle bulunur.

---

## Ekran Ayarları

"Ekran" sekmesini açın. Sayfa, üstte seçilen dört bölüme ayrılmıştır: **Video ve Ses**, **Giriş ve Pencere**, **Kayıt** ve **Ekran ve Kamera**. Değişiklikleri uygulamak için sağ üstteki "Ayarları Kaydet"e tıklayın. Bölümlerin altındaki **Komut Önizlemesi**, başlatılacak scrcpy komut satırını Kopyala düğmesiyle birlikte gösterir.

### Video ve Ses

| Seçenek | Açıklama | Varsayılan |
|---------|----------|------------|
| Videoyu Etkinleştir | Video akışını açar/kapatır | Açık |
| Sesi Etkinleştir | Ses akışını açar/kapatır | Açık |
| Ses Kaynağı | Çıkış (varsayılan): tüm sesi iletir ve cihazda oynatmayı kapatır; Oynatma: uygulama sesini yakalar (Android 13+) ve cihazda çalmaya devam eder; Mikrofon: cihaz mikrofonunu yakalar | Çıkış |
| Cihazda Oynatmaya Devam Et | Yalnızca Oynatma kaynağıyla: iletirken cihazda da oynatmaya devam eder | Kapalı |
| Maksimum Çözünürlük | Uzun kenar sınırı: Orijinal Çözünürlük, 480p, 720p, 1080p, 2K, 4K veya özel değer | 1080p |
| Video Bit Hızı | 1 / 2 / 4 / 8 / 16 / 32 Mbps veya özel değer | 8 Mbps |
| Kare Hızı | 30 / 60 / 90 / 120 / 144 fps veya özel değer | 60 fps |
| Video Tamponu | Milisaniye; yüksek değerler takılmayı azaltır ama gecikmeyi artırır (0 = kapalı) | 0 |

### Giriş ve Pencere

Bu bölümün **Giriş** kısmı:

| Seçenek | Açıklama | Varsayılan |
|---------|----------|------------|
| Klavye Modu | SDK (varsayılan), UHID (sanal HID) veya AOA (yalnızca USB). UHID / AOA fiziksel klavyeyi taklit eder; önce cihazda klavye düzenini ayarlayın. Windows'ta AOA seçilemez | SDK |
| Fare Modu | SDK (varsayılan), UHID (sanal HID) veya AOA (yalnızca USB). UHID / AOA fiziksel fareyi taklit eder; AOA yalnızca USB üzerinden çalışır | SDK |
| Kısayol Değiştiricisi | scrcpy kısayollarının değiştirici tuşu: Varsayılan (Sol Alt + Sol Super), Sol/Sağ Ctrl, Sol/Sağ Alt, Sol/Sağ Super | Varsayılan |

Bu bölümün **Pencere Davranışı** kısmı [Pencere Ayarları](#pencere-ayarları) bölümünde açıklanır.

### Sanal Ekran

**Ekran ve Kamera** bölümü sanal ekran seçeneklerini içerir:

| Seçenek | Açıklama | Varsayılan |
|---------|----------|------------|
| Sanal Ekran | Ana ekranı yansıtmak yerine ayrı bir Android ekranı oluşturur. Video akışının açık olması gerekir | Kapalı |
| Çözünürlük ve Yoğunluk | Biçim `1920x1080` veya `1920x1080/420`; boş bırakılırsa ana ekranın boyutu ve yoğunluğu kullanılır | Boş |
| Uygulama Başlat (paket) | Açılışta başlatılacak paket adı; uygulama adıyla eşlemek için `?` öneki ekleyin (örn. `?firefox`) | Boş |
| Ekran Kimliği | Yansıtılacak cihaz ekran kimliği; boş = ana ekran (0). "Cihazdan Oku" bağlı cihazın kimliklerini listeler | Boş |

---

## Kayıt

### Temel Kayıt

1. Yansıtma sırasında cihaz kartındaki kayıt düğmesine tıklayın
2. Kaydı durdurmak için tekrar tıklayın
3. Bir Kayıt Yolu ayarlanmadıysa videolar İndirilenler klasörüne kaydedilir

Kayıt düğmesi yalnızca geçerli oturumu etkiler; "Otomatik Kayıt" ayarını değiştirmez.

### Kayıt Ayarları

"Ekran" → "Kayıt" bölümünde:

| Seçenek | Açıklama | Varsayılan |
|---------|----------|------------|
| Otomatik Kayıt | Bağlandığında kaydı otomatik başlat | Kapalı |
| Kayıt Biçimi | MKV (çökmeye dayanıklı, varsayılan) veya MP4 (en geniş uyumluluk). MKV, scrcpy zorla kapatıldığında da oynatılabilir; MP4 dizinsiz kalabilir | MKV |
| Kayıt Yönü | Kaydı saat yönünde döndürür: 0° / 90° / 180° / 270°. 0 cihaz yönünü korur | 0° |
| Kayıtta Pencere Açma | Pencere açmadan kaydeder. Yalnızca kayıt sırasında uygulanır; normal yansıtmada yok sayılır | Kapalı |
| Sesi Kaydet | Video ile birlikte sesi kaydeder (ses akışını açık tutar) | Kapalı |
| Kayıt Yolu | Özel kayıt konumu; klasör seçmek için Gözat'a tıklayın. Boş = İndirilenler klasörü | Boş |
| Kayıt Zaman Sınırı | Saniye cinsinden süre sınırı; boş veya 0 = sınırsız | 0 |

### Kayıt Biçimleri

- Kapsayıcılar: MKV (varsayılan) ve MP4
- Video codec ve ses codec ayarları [Kodlama Ayarları](#kodlama-ayarları) bölümünü izler
- Kayıt yolu farklı bir kapsayıcı uzantısıyla bitiyorsa dosya, seçilen biçimle eşleşecek şekilde yeniden adlandırılır
- Kayıt kesilirse MKV dosyaları oynatılabilir kalır; MP4 için iScrcpy, kayıt durdurulurken kesilmiş dosyayı onarmayı dener (`*_fixed.mp4` olarak kaydedilir)

---

## Pencere Ayarları

Pencere seçenekleri Ekran sayfasının iki bölümüne dağılmıştır.

**Pencere Davranışı** (Ekran → Giriş ve Pencere)

| Seçenek | Açıklama |
|---------|----------|
| Her Zaman Üstte | Yansıtma penceresini üstte tut |
| Tam Ekran | Tam ekran modunda başlat |
| Uyanık Kal | Yansıtma sırasında cihaz ekranını açık tut |
| Ekranı Kapatarak Yansıt | Yansıtma başlar başlamaz cihaz ekranını kapatır (yansıtma devam eder) |
| Kapanışta Ekranı Kapat | scrcpy çıktığında cihaz ekranını kapatır |

**Pencere Ayarları** (Ekran → Ekran ve Kamera)

| Seçenek | Açıklama |
|---------|----------|
| Çerçevesiz Mod | Pencere başlık çubuğu ve kenarlıkları gizle |
| Ekran Koruyucuyu Devre Dışı Bırak | Yansıtma sırasında sistem uykusunu ve ekran koruyucuyu engelle |

---

## Kamera Yansıtma

### Kamera Yansıtmayı Başlatma

- Cihaz kartı → Kamera düğmesi: aşağıdaki kamera ayarları kullanılarak bu cihaz için bağımsız bir kamera penceresi açar (veya kapatır). Kamera penceresi ses tercihine uyar
- Ekran → Ekran ve Kamera → Kamera Aynasını Etkinleştir: "Yansıtmayı Başlat"a tıkladığınızda ekran yerine kamerayı yansıtır

### Kamera Ayarları

"Ekran" → "Ekran ve Kamera" bölümünde:

| Seçenek | Açıklama | Varsayılan |
|---------|----------|------------|
| Hedef Cihaz | "Cihazdan Oku" için kullanılan bağlı cihaz | İlk bağlanan cihaz |
| Kamera Aynasını Etkinleştir | Ekran yerine kamerayı yansıtır | Kapalı |
| Kamera Kimliği | Cihazın bildirdiği kamera kimliği; boş bırakılırsa scrcpy ilk kamerayı seçer. "Cihazdan Oku" hedef cihazın kimliklerini listeler | Boş |
| Kamera Çözünürlüğü | 640x480 (VGA), 1280x720 (720p), 1920x1080 (1080p), 2560x1440 (2K), 3840x2160 (4K) | 1920x1080 |
| Kamera Yönü | Otomatik (ilk kamera), Ön, Arka veya Harici | Otomatik |
| Kamera Kare Hızı | 15 / 24 / 30 / 60 / 90 / 120 fps | 30 |

---

## Kodlama Ayarları

Gelişmiş kodlama seçenekleri için "Kodlama" sekmesine gidin:

### Video Codec

| Codec | Açıklama |
|-------|----------|
| H.264 (AVC) | Varsayılan, en iyi uyumluluk |
| H.265 (HEVC) | Daha yüksek sıkıştırma, cihaz desteği gerekli |
| AV1 | En son codec, cihaz desteği gerekli |
| VP8 / VP9 | Cihaz desteği gerekli |

### Video Kodlayıcı

"Varsayılan (Sistem)" seçeneği kodlayıcıyı scrcpy'nin seçmesine izin verir. Açılır listeyi açtığınızda kodlayıcı listesi bağlı cihazdan okunur; donanım kodlayıcılar "Önerilen" olarak işaretlenir. Bağlı cihaz yoksa "Cihaz bağlı değil — Yeniden denemek için tıklayın" gösterilir.

### Ses Codec

| Codec | Açıklama |
|-------|----------|
| Opus | Varsayılan, önerilir |
| AAC | Daha iyi uyumluluk |
| RAW | Sıkıştırılmamış ses |

### Video Kodlayıcı Kısıtlamalarını Yoksay

Kodlayıcı yetenek kontrollerini atlar. Görüntü istenenden daha düşük çözünürlükte görüntüleniyorsa yararlıdır.

### Donanım Kod Çözme

Varsayılan olarak açıktır: video bilgisayarın GPU'su ile çözülür ve CPU kullanımı azalır. Görüntü bozuksa veya GPU desteklenmiyorsa "Kodlama" sekmesinde bu anahtarı kapatıp yazılım kod çözmeyi kullanın.

### Bit Hızı Modu

Desteklenmiyor olarak gösterilir: dahili scrcpy 5.x'te CBR/VBR CLI seçeneği yoktur. Alan yalnızca ayar uyumluluğu için tutulur ve başlatmayı etkilemez.

---

## Sunucu Ayarları

"Sunucu" sekmesini açın:

### Scrcpy / ADB

scrcpy ve adb yürütülebilir dosyalarının yolları. Varsayılan olarak dahili ikili dosyalar kullanılır; özel bir sürüm için Gözat'a tıklayın. Aşağıda scrcpy ve adb sürümleri gösterilir.

### Tünel Modu

- **Ters Tünel (varsayılan)**: `adb reverse` ile bağlan
- **İleri Tünel**: `adb forward` ile bağlan

### Otomatik Temizleme

Etkinleştirildiğinde, bağlantı kesildiğinde scrcpy sunucu süreçlerini otomatik temizler.

### Günlük

- **scrcpy Günlük Düzeyi**: Ayrıntılı, Hata ayıklama, Bilgi (varsayılan), Uyarı veya Hata. scrcpy çıktısı Günlükler sayfasında görülür
- **FPS Yazdır**: geçerli kare hızını scrcpy çıktısına yazar

### Yazılım güncellemeleri

- **İndirme yansısı**: Otomatik (önce doğrudan, sonra yansı), Yalnızca doğrudan bağlantı veya Her zaman gh-proxy.com üzerinden. Otomatik mod önce doğrudan GitHub'a bağlanır, başarısız olursa gh-proxy.com yansısına geçer; GitHub'a erişilemiyorsa (ör. Çin anakarası) yansıyı seçin
- Güncellemeleri kontrol etmek için "Hakkında" sayfasına gidin ve "Şimdi Kontrol Et"e tıklayın. İletişim kutusu geçerli ve en son sürümü ile sürüm notlarını gösterir; indirme düğmesi ilerlemeyi gösterir ve kurulum dosyası gh-proxy.com yansısı üzerinden alındığında bir bildirim görünür. İndirme tamamlanınca "Şimdi Kur" veya "Sonra"ya tıklayın

---

## SSS

### S: Cihaz yanıt vermiyor mu?

1. USB kablosunun veri aktarımını destekleyip desteklemediğini kontrol edin
2. Cihazda USB hata ayıklamanın etkin olduğunu onaylayın
3. USB kablosunu yeniden takmayı deneyin
4. Doğru ADB sürücülerinin yüklü olup olmadığını kontrol edin

### S: Yansıtma takılıyor mu?

1. Maksimum çözünürlüğü düşürün
2. Video bit hızını azaltın
3. Kare hızı sınırını düşürün
4. WiFi 5GHz ağı kullanmayı deneyin

### S: Ses yok mu?

1. "Ekran" → "Video ve Ses" bölümünde "Sesi Etkinleştir"in açık olduğunu kontrol edin
2. Oynatma kaynağını kullanırken telefonun ses çıkarmaya devam etmesini istiyorsanız "Cihazda Oynatmaya Devam Et"i açın
3. Bilgisayarın ses düzeyini ve cihaz kartının sessize alınmadığını kontrol edin
4. Bazı cihazlar ses iletimini desteklemeyebilir (Çıkış kaynağı Android 11+ gerektirir)

### S: Kayıt dosyası bozuldu mu?

1. Kaydı normal sonlandırmak için kayıt düğmesini kullanın
2. Varsayılan olan MKV'yi tercih edin: zorla kapatmaya dayanıklıdır
3. Kayıt sırasında zorla bağlantı kesmekten kaçının
4. Kesilmiş bir MP4 dosyasını iScrcpy otomatik olarak onarmayı deneyecektir

### S: UHID / AOA klavye yazmıyor mu?

1. UHID / AOA fiziksel klavyeyi taklit eder: önce cihazda klavye düzenini ayarlayın
2. AOA yalnızca USB üzerinden çalışır ve Windows'ta seçilemez
3. Aksi halde varsayılan SDK modunu kullanın

### S: Güncelleme kontrolü başarısız mı?

"Sunucu" → "Yazılım güncellemeleri" bölümünde "İndirme yansısı"nı "Her zaman gh-proxy.com üzerinden" yapın, ardından "Hakkında" sayfasında "Şimdi Kontrol Et"i yeniden deneyin.

### S: Tam ekrandan nasıl çıkılır?

`MOD+f` kısayoluna basın veya tam ekran seçeneği olmadan yansıtmayı yeniden başlatın.

---

## Kısayollar

`MOD`, kısayol değiştirici tuşudur: varsayılan Sol Alt veya Sol Super; "Ekran" → "Giriş ve Pencere" → "Kısayol Değiştiricisi" bölümünden değiştirilebilir.

| Kısayol | İşlev |
|---------|-------|
| `MOD+f` | Tam ekran aç/kapa |
| `MOD+Sol/Sağ` | Ekranı sola / sağa döndür |
| `MOD+g` | Pencereyi 1:1 (piksel hassasiyetinde) yeniden boyutlandır |
| `MOD+w` | Siyah kenarlıkları kaldır |
| `MOD+r` | Cihaz ekranını döndür |
| `MOD+o` / `MOD+Shift+o` | Cihaz ekranını kapat (yansıtma sürer) / aç |
| `MOD+h` / `MOD+b` / `MOD+p` | ANA EKRAN / GERİ / GÜÇ |
| `MOD+Yukarı/Aşağı` | Sesi artır / azalt |
| `MOD+i` | FPS sayacını aç / kapat |
| `Ctrl+Tık+Sürükle` | İki parmakla yakınlaştır / döndür |
| Sağ tık / orta tık | GERİ (ekran kapalıysa açar) / ANA EKRAN |
| Pencereye APK sürükleyip bırakma | APK'yi kur |

---

## Destek

- GitHub: [https://github.com/JochenYang/iScrcpy](https://github.com/JochenYang/iScrcpy)
- Sorun bildirimi: Lütfen GitHub Issues üzerinden gönderin

---

## Lisans

Apache License 2.0
