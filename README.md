# JamBase · BAÜN Game Jam

[Canlı demoyu aç](https://gamejam-musap.vercel.app/) · [Kurulum](#kurulum) · [Puanlama ve seçim](#başvuru-puanlama-ve-seçim)

JamBase, bir Game Jam etkinliğinde öğrencinin başvurusundan organizatörün asil ve yedek listelerini oluşturmasına kadar olan süreci gösterir. Öğrenciler görevleri tamamlayarak XP kazanır. Oyun puanları aday sıralamasını etkilemez.

## Demoyu iki dakikada deneyin

Üstteki **DEMO** çubuğundan öğrenci ve yönetici panellerine şifresiz geçebilirsiniz.

1. **Öğrenci** ile örnek başvuruyu açın. Görevleri, rozetleri ve Hafıza Arenası’nı inceleyin.
2. **Başvuru** ekranında Kristal Koşusu’nu deneyin. Örnek bilgiler ve belgelerle formu gönderin. Oyun isteğe bağlıdır.
3. Aynı sekmede **Yönetici → Başvurular** yolunu izleyin. Adayın adına tıklayıp belgeleri inceleyin. GitHub profili varsa herkese açık projelerini getirin ve değerlendirmeyi kaydedin.
4. **Asil / Yedek** bölümünde kontenjanları ve sıralamayı kontrol edin. Ön izlemeyi inceleyip listeleri uygulayın. Başlangıca dönmek için **Demoyu sıfırla** düğmesini kullanın.

> Yalnızca örnek veri kullanın. Canlı demo kayıtları bu tarayıcının IndexedDB alanında saklanır. Başka cihazlardaki kullanıcılar kayıtlarınızı göremez. Tarayıcı depolamayı engellerse sayfa yenilendiğinde değişiklikler kaybolabilir.

## Kurulum

Node.js 24 ve npm ile çalıştırın.

```sh
git clone https://github.com/musapkarakayali/gamejam.git
cd gamejam
npm ci
npm test
npm run build:demo
npm run preview:demo
```

[Demo ön izlemesi](http://127.0.0.1:4173) Vercel ile aynı derleme modunu kullanır.

| Komut | İşlev |
| --- | --- |
| `npm run dev` | Yerel Node.js sunucusunu geliştirme modunda başlatır. |
| `npm run build` | Tür kontrolü yapar ve yerel sunucu için `dist/` üretir. |
| `npm start` | Derlenmiş uygulamayı [5173 portunda](http://127.0.0.1:5173) sunar. |
| `npm test` | Başvuru, seçim ve veri saklama kurallarını sınar. |

## Mimari ve yayın

- **Arayüz** React, TypeScript ve Vite kullanır. `src/api.ts` istekleri çalışma moduna göre yönlendirir.
- **Canlı demo** için `demo/engine.mjs` tarayıcıda SQL.js çalıştırır. GitHub proje sorguları tarayıcıdan yapılır.
- **Yerel sunucu** için `server.mjs` HTTP isteklerini, `store.mjs` SQLite işlemlerini yönetir. İlk çalıştırmada üç örnek etkinlik ve sentetik adaylar oluşturulur.
- **Vercel** üzerindeki `gamejam` projesi GitHub’a bağlıdır. `main` dalına gönderilen değişiklikler otomatik olarak derlenir ve başarılı derlemeler [canlı demoda](https://gamejam-musap.vercel.app/) yayımlanır. `vercel.json` içindeki `npm run build:demo` komutu `showcase/` dizinini üretir. Yerel sunucu, parola dosyası ve veritabanı yayımlanmaz.

## Yerel sunucuda deneme

Yönetim paneline yonetim@jambase.local ve .env.organizer dosyasındaki ilk parola ile girin. İlk açılışta parola özeti SQLite veritabanına yazılır. Dosyayı sonradan düzenlemek parolayı değiştirmez. Bu dosyayı paylaşmayın. Yeni etkinlik oluşturun. Başvurular sayfasından iki programcı ve bir tasarımcı ekleyin. Her satırı açarak kabul edin. Takımlar sayfasında 2+1 dağıtımını çalıştırın. Program sayfasından bir oturum ekleyin. Etkinlik değiştirip geri dönerek kayıtları kontrol edin.

## Başvuru inceleme

Başvurular seçilen etkinlik altında saklanır. Başvurular ekranında Yalnızca formdan gelenler filtresiyle yeni form kayıtlarını listeleyin. Aday adına tıklayarak profili, harici bağlantıları ve belgeleri inceleyin. Önceki kayıtlar ve elle eklenen adaylar belgesiz olabilir. Transkript zorunlu, CV isteğe bağlıdır. Her PDF en fazla 10 MB olabilir. Belgeler SQLite içinde tutulur ve yönetici oturumuyla indirilir. PDF yapı kontrolleri yapılır, antivirüs taraması yoktur.

İlk etkinlikte Geliştirici paneline deneme başvurusu seçeneğini işaretleyerek örnek PDF ile deneme yapılabilir. Bu kayıtlar geliştirici girişindeki yönetici paneline gider. Diğer başvurular yalnızca kalıcı yönetici hesabında görünür.

## Sınırlar

Bu sürüm yerel demodur. Öğrenci başvuru kodu, yönetici e-posta ve parola kullanır. Üniversite kimliği doğrulanmaz. İnternete açmayın, gerçek kişisel veri kullanmayın. Başvuru ekleme organizatörün örnek kayıt girmesi içindir. Öğrenci doğrulama, davet, yoklama, hakediş, oyun teslimi, jüri ve sertifika işlemleri henüz geliştirilmedi. Başvuru durumu ayarlardan elle değiştirilir. Program satırları tarih kısıtı uygulamaz.

## Kristal Koşusu

Ana sayfa oyunlu başvuru ekranıdır. Yönetim paneline sağ üstten veya /#panel ile erişilir. Aktif etkinliğin başvuruları kapalıysa oyun ekranı başvurusu açık ilk etkinliği kullanır. Birden fazla açık etkinlik varsa listeden seçilebilir.

Oyuna başlamak ve zıplamak için oyun alanına dokunun veya Boşluk tuşuna basın. Esc oyunu duraklatır. Puan sadece tarayıcıda tutulur ve başvuruyla gönderilmez. Üç renk seçeneği aynı hareket kurallarını kullanır. Başvuru için oyun zorunlu değildir.

## Öğrenci girişi

Ana sayfada başvuruyu gönderince görünen kişisel kodu kaydedin. Öğrenci panelime git bağlantısı o sekmede doğrudan başvuruyu açar. Daha sonra /#ogrenci adresine başvurudaki e-posta ve kod ile girin. Oturum bir saat geçerlidir. Panelde Yenile ile güncel sonucu alın.

Önceki kayıtlar veya kayıp kodlar için organizatör /#panel üzerinden Başvurular listesinden kaydı açıp Başvuru kodu oluştur seçeneğini kullanabilir. Yeni kod eskisini geçersiz kılar. E-posta gönderimi yoktur. Bu işlem yerel demo içindir.

## Geliştirici girişi

Yerel npm start ve npm run dev komutları --demo seçeneğini açar. Giriş ekranlarının altındaki Geliştirici girişi bölümünden organizatör veya üç örnek öğrenci durumundan birini seçin. İki panel aynı geçici demo veritabanını kullanır. Sunucuyu yeniden başlatınca demo değişiklikleri sıfırlanır. Kalıcı kayıtlar ayrıdır. Geliştirici girişini kapatmak için derlemeden sonra node server.mjs --production komutuyla çalıştırın.

## Öğrenci görevleri

Öğrenci panelinde başvuru durumuna tıklayarak ayrıntıları açın. Başvuru, avatar seçimi, programdan bir kaydı işaretleme, Kristal Koşusu’nda 30 puana ulaşma ve Hafıza Arenası’nda altı çifti bulma görevleri toplam 300 XP verir. Rozetler, puanlar ve favoriler başvuru ve etkinlik bazında bu tarayıcıda saklanır. Değerlendirme sürecine aktarılmaz.

## Başvuru puanlama ve seçim

Yönetim → Başvurular ekranında aday adına tıklayın. GitHub profili varsa “GitHub projelerini getir” düğmesi herkese açık depoları en son kod gönderilenlerden başlayarak getirir. Sunucu yanıtı beş dakika saklar. Erişim sorunu veya istek sınırı puanlamayı durdurmaz. Geliştirici panelinde ilk örnek aday için octocat profili ve 45 aday için sentetik puan verilir.

Ölçütler proje veya portfolyo (%40), rol becerisi (%25), motivasyon (%20) ve akademik geçmiştir (%15). Her birine 0–100 tam sayı girilir. Özel not ve puanlar öğrenciye gösterilmez. Her adayın tek yönetici değerlendirmesi vardır. Yeniden kaydetmek önceki değerlendirmeyi günceller. Asil / Yedek sekmesinden etkinlik ağırlıklarını değiştirebilirsiniz.

Ön izleme ve CSV tüm etkinliği kapsar. Mevcut kabuller korunur. Puanlanmış bekleyen ve yedek adaylar kalan kontenjanlar için kategori bazında sıralanır. Eşitlikte geçmiş yıllarda ret, ardından 2. veya 3. sınıf ve son olarak kayıt sırası kullanılır. Yedek sırası ancak Listeleri uygula onayından sonra öğrenciye görünür. Kontenjan boşaldığında yeni ön izlemeyi kontrol edip tekrar uygulayın. Puanlanmamış başvurular beklemede kalır. Reddedilen adaylar sıralamaya alınmaz.

## Yazı tipi

Inter için [SIL Open Font License](public/OFL-Inter.txt) geçerlidir.
