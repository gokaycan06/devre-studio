# Devre Studio

![Devre Studio kapak görseli](Devre%20Studio%20Kapak.png)

Spor ve e-spor karşılaşmalarının sonucunu yüzde olarak tahmin eden, tahminini gerçek sonuçla karşılaştıran yerel web uygulaması. Olasılıkları projenin kendi modelleri hesaplar; AIMO üzerinden erişilen Claude sonuçları Türkçe yorumlar.

**Hazırlayan:** Gökay Can

## Bölümler

Futbol, basketbol (EuroLeague ve NBA), League of Legends, Counter-Strike 2, Valorant, Dota 2, Rocket League, satranç ve çift zar.

## Çalıştırma

[Node.js](https://nodejs.org) yeterli; ek paket kurulmaz.

```powershell
cd MacAnalizi
node server.cjs 8766
```

Tarayıcıda `http://127.0.0.1:8766` adresini aç. Oyuncu fotoğrafları, armalar ve AIMO yorumu için internet gerekir.

AIMO yorumu için sunucuyu başlatmadan önce `AIMO_API_KEY` adlı ortam değişkenini tanımla. Anahtarı hiçbir dosyaya yazma. Anahtar yoksa tahminler çalışır, yalnızca yorum düğmesi hata verir.

## Modeller ve test sonuçları

| Bölüm | Yöntem | Doğru bilinen | Basit kural |
| --- | --- | --- | --- |
| LoL, 10. dakika | Lojistik regresyon | 1.443/1.976 (%73,0) | %72,2 (altını fazla olan) |
| NBA | Elo | 334/501 (%66,7) | %52,9 (ev sahibi) |
| Counter-Strike 2 | Elo | 246/384 (%64,1) | %47,4 (ilk yazılan takım) |
| LoL, profesyonel | Elo | 586/962 (%60,9) | %58,3 (ilk yazılan takım) |
| EuroLeague | Elo | 107/177 (%60,5) | %53,7 (ev sahibi) |
| Dota 2 | Elo | 133/231 (%57,6) | %51,9 (ilk yazılan takım) |
| Süper Lig, maç öncesi | Poisson | 150/306 (%49,0) | %42,2 (ev sahibi) |

Valorant, satranç ve Rocket League için başarı testi yapılmadı. Maç içi istatistik katsayıları LoL 10. dakika modeli dışında elle seçildi. Ayrıntılar ve kaynakça proje raporunda (`.docx`).

## Ekranlar

![Maç istatistikleri ve tahmin](gorseller/tahmin.jpg)

| Kadro | Ayrıntılı analiz | Basketbol |
| --- | --- | --- |
| ![Kadro](gorseller/kadro.jpg) | ![Analiz](gorseller/analiz.jpg) | ![Basketbol](gorseller/basketbol.jpg) |

## Dosyalar

- `MacAnalizi/server.cjs`: yerel sunucu ve AIMO bağlantısı
- `MacAnalizi/matchday.src`, `arena.src`: futbol ekranı ve diğer sekiz bölüm
- `MacAnalizi/build.cjs`: parçaları `app.js` içinde birleştirir; `app.js` elle düzenlenmez
- `MacAnalizi/fetch-rosters.cjs`, `fetch-sports.cjs`: güncel verileri indirir
- `MacAnalizi/analiz.cjs`, `build-sports.cjs`: Elo hesabı, test ve veri hazırlığı
- `LoL10/train.cjs`: LoL modelini eğitir

## Veri ve kullanım

Veriler Transfermarkt, EA FC 27 kart arşivi, ESPN, EuroLeague, Kaggle, Leaguepedia (CC BY-SA), Valve, OpenDota, vlr.gg ve FIDE'den alındı; hakları sahiplerine aittir. Uygulama eğitim amaçlıdır, bahis önerisi içermez.
