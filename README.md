# hdarşivcenneti

**hdarşivcenneti**, kullanıcıların izledikleri ve izlemek istedikleri film ile dizileri kişisel bir sinema arşivinde düzenleyebildikleri, her yapım için özel anı/replik notları tutabildikleri ve diğer sinefillerle etkileşime geçebildikleri tam yığın (full-stack) bir web uygulamasıdır. Node.js, Express ve MongoDB tabanlı REST API altyapısını modern bir React arayüzü ve harici film/dizi veri servisleriyle birleştirir.

---

## Özellikler

- **Kişisel Arşiv & Anı Defteri:** İzlenen, izlenmekte olan ve izlenecek yapımları tür, yıl, durum ve puana göre filtreleme; `[Poster | Anı Defteri]` görünüm anahtarıyla her yapım için özel not, favori replik, ruh hali etiketleri, izleme ortamı ve tekrar izleme sayısı kaydetme.
- **İzleme Listesi & Dizi Bölüm Takibi:** İzlenecek yapımlar için sadeleştirilmiş liste yönetimi; dizilerde sezon/bölüm bazlı ilerleme takibi, TVMaze üzerinden otomatik bölüm adı çekme ve tek tıkla `+1 Bölüm` ilerletme.
- **Özel Koleksiyonlar:** Kullanıcıların kendi tematik film/dizi listelerini oluşturup düzenleyebilmesi.
- **Zengin Film/Dizi Detay Sayfası & Sayfa İçi Fragman Oynatıcı:** IMDb, Rotten Tomatoes ve Metascore rozetleri, açılır-kapanır özet, oyuncu kadrosu portreleri, ödüller & teknik künye, 1–10 puanlama (tarih damgalı puan geçmişiyle), sayfa içi YouTube fragman oynatıcı ve harici API'den gelen benzer yapım önerileri.
- **Dinamik Keşfet (Ana Sayfa Vitrini):** Harici API'lerden beslenen ve karıştırılabilen "Öne Çıkan Filmler" / "Gündemdeki Diziler" şeritleri, eksik/kırık poster ve arka plan görsellerini otomatik onarma ve "Ne İzlesem?" rastgele öneri aracı.
- **Sosyal Etkileşim, Takip & Bildirimler:** Kullanıcı arama ("Sinefil Bul"), takip et/takipten çık, ana sayfada ve toplulukta "Takip Ettiklerinden Son Hareketler" aktivite akışı, inceleme beğenme/yanıtlama, haftanın tartışması, kullanıcılar arası mesajlaşma, arkadaşa yapım önerme ve bildirim merkezi.
- **Profil, Sinema DNA'sı & İstatistikler:** Toplam ekran süresi, 1–10 puan dağılımı, en çok izlenen tür/yönetmen analizi, yıllık izleme hedefi, "Favori 4'lüm" vitrini, otomatik rozetler ve kullanıcılar arası zevk uyumu yüzdesi.

---

## Kurulum ve Çalıştırma

### Gereksinimler
- **Node.js** (v18 veya üzeri önerilir)
- **MongoDB** (yerel `mongodb://localhost:27017/deneme` veya `MONGO_URI` ortam değişkeni)

### 1. Projeyi Klonlayın
```bash
git clone https://github.com/OzgurBurakGozubuyuk/hdarsivcenneti.git
cd hdarsivcenneti
```

### 2. Backend Bağımlılıklarını Kurun ve Sunucuyu Başlatın
```bash
cd backend
npm install
npm start
```
Backend varsayılan olarak `http://localhost:5000` adresinde çalışır.

### 3. Frontend Bağımlılıklarını Kurun ve Arayüzü Başlatın
Yeni bir terminal açın:
```bash
cd frontend
npm install
npm run dev
```
Frontend varsayılan olarak `http://localhost:5173` adresinde açılır ve `/api` isteklerini otomatik olarak backend sunucusuna yönlendirir.
