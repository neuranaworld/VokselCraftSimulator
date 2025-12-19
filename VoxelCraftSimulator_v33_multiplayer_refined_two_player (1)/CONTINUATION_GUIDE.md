# Devam Rehberi (anti-unutma / anti-çökme)

Bu projede en büyük risk: tek bir `bundle.js` büyüyüp *takip edilemez* hale gelmesi ve sürüm farklarının kaybolması.

## Önerilen iş akışı
1. Her sürümde `VERSION.txt` ve `CHANGES.md` güncelle.
2. Her release zip'inde `MANIFEST.json` bulunsun (sha256 + boyut).
3. Yeni geliştirmeleri *tam zip* yerine mümkünse **patch zip** olarak paylaş:
   - sadece değişen dosyalar
   - yanında `CHANGES.md`

## Hızlı doğrulama
- `MANIFEST.json` içindeki hash ile dosyaların hash'i uyuşuyor mu?
- Uyumsuzsa dosya bozulmuş / yanlış zip karışmış demektir.

## Proje içinden build bilgisi alma
Bu snapshot sürümünde `bundle.js` sonuna şu alan eklendi:
- `window.__VCS_BUILD_INFO__`
- `window.__VCS_DIAG__()`

Tarayıcı Console'da `__VCS_DIAG__()` yazınca sürüm bilgisi döner.
