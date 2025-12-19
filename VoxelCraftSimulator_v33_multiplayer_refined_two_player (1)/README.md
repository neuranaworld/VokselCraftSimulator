# MiniCraft HTML v6 (İyi Organize)

Bu paket, senin istediğin gibi **alanlarına göre ayrıştırılmış** bir proje yapısıdır.
Modül modül ilerleyebilmen için her şey klasörlere bölündü.

## Klasörler (İstediğin Başlıklarla Eşleşecek Şekilde)
- `js/blocks/`
  - Block registry (block tipleri, place/break kuralları)
- `js/textures/`
  - Texture üretimi + ikonlar
- `js/world/`
  - Dünya oluşturucu (generator) + world storage + instanced mesh rebuild
- `js/player/`
  - Oyuncu (movement, look, gravity) + interaction (raycast, break/place)
- `js/ui/`
  - Oyuncu arayüzü (HUD), mobil kontroller, envanter UI, console UI
- `js/systems/`
  - Envanter, craft, ekipman/durability, admin komutları
- `js/anim/`
  - Animasyon altyapısı (şimdilik küçük camera bob gibi)
- `js/utils/`
  - Küçük yardımcılar (clamp, lerp vs.)
- `css/`
  - UI stilleri ayrı dosyalarda

## Telefonla Çalıştırma
ES module kullanıldığı için **local server** ile açman gerekir:
- PC: `python -m http.server 8000`
- Sonra: `http://localhost:8000`

Telefon için:
- Dosyayı bir siteye yüklemek veya "local server" uygulamasıyla servis etmek gerekir.

## v7 - Aşama 1: Chunk sistemi + World streaming (sırana göre 1. adım)
Dünya artık chunk'lara ayrıldı ve oyuncu hareket ettikçe yeni chunk'lar otomatik üretiliyor, uzaktakiler unload ediliyor.

- Chunk kodu: `js/world/Chunk.js`
- Chunk üretimi: `js/world/WorldGenerator.js`
- Streaming: `js/world/World.js` → `ensureAround(player)`
- Noise: `js/utils/noise.js`
- Streaming çağrısı: `js/app/App.js` içinde ~0.20sn'de bir

Sonraki:
- Aşama 2: blok kırılma animasyonu (crack stages)
- Aşama 3: ekipman türleri (kazma/balta/kılıç/kürek) + loot/hasar

## v8 - Aşama 2: Blok kırılma animasyonu (Crack stages)
Blok kırarken hedef blok üstünde aşamalı çatlama overlay'i var.

- Crack texture üretimi: `js/textures/CrackTextures.js`
- Overlay mesh: `js/ui/CrackOverlay.js`
- Stage hesap + gösterim: `js/player/Interaction.js` içindeki break progress

Not: Şu an çatlaklar demo amaçlı canvas texture ile üretildi (Minecraft'a benzer görünüm).

## v9 - Aşama 3: Ekipman türleri + durability + loot
Bu sürümde:
- Tool türleri: pickaxe / axe / shovel / sword
- Doğru tool => daha hızlı kırma
- Yanlış tool => daha yavaş + 2x durability kaybı
- Loot sistemi:
  - grass → dirt
  - leaves → leaves (+ %18 stick)
  - diğerleri → kendisi

Kod yerleri:
- Item tanımları: `js/systems/ItemDefinitions.js`
- Loot: `js/systems/LootSystem.js`
- Ekipman kuralları: `js/systems/EquipmentSystem.js`
- Kırma + loot + durability entegrasyonu: `js/player/Interaction.js`

## v10 - Chunk persistence (değişiklikler kaybolmasın)
Bu sürümde chunk unload/reload olduğunda yaptığın değişiklikler artık kaybolmaz:

- Kaydetme: `js/world/World.js` → `saveQueue` + `flushSaves()`
- Depolama: `js/world/WorldStorage.js` (localStorage)
- Chunk serialize/deserialize: `js/world/Chunk.js` → `toList()` / `loadFromList()`

Notlar:
- Save işlemi performans için anlık değil, ~2 saniyede bir flush edilir.
- İstersen admin konsolundan `/clearsave` ile kayıtları temizleyebilirsin.


## v11 - Face Culling + Greedy Meshing (Minecraft hissi için kritik)
Bu sürümde artık her blok için ayrı küp çizmek yerine:
- İç yüzler çizilmez (face culling)
- Aynı blok yüzleri büyük quad'lara birleştirilir (greedy meshing)
- UV'ler tile edilir (texture tekrar eder)

Kod:
- Mesher: `js/world/meshing/GreedyMesher.js`
- Chunk mesh rebuild: `js/world/Chunk.js`

Not:
- Raycast artık instanceId değil, hit.point + normal ile block koordinatı hesaplar.

## v12 - Işık + gün/gece + basit skylight (Minecraft hissi için)
Bu sürümde:
- Gün/gece döngüsü (scene background + fog + sun/ambient intensity)
- Basit skylight: oyuncunun üstü kapalıysa ortam ışığı azalır ("mağara" hissi)
- HUD'da saat göstergesi

Kod yerleri:
- Zaman sistemi: `js/systems/TimeOfDay.js`
- Uygulama entegrasyonu + skylight raycast: `js/app/App.js`
- Saat UI: `index.html` + `css/ui.css` + `js/ui/HUD.js`

## v13 - Dünya oluşturucu: Biome + mağara + maden (öncelik 1)
Bu sürümde worldgen daha "Minecraft gibi":

- Biome: plains / forest / desert (üst bloklar değişiyor)
- Mağara: 3D noise ile yer altı oyukları
- Maden: coal_ore / iron_ore / diamond_ore (Y aralığına göre)

Kod:
- 3D noise: `js/utils/noise.js` (valueNoise3 / fbm3)
- Worldgen: `js/world/WorldGenerator.js`
- Yeni bloklar: `js/blocks/BlockRegistry.js`
- Item tanımları: `js/systems/ItemDefinitions.js`

## v14 - Crafting 3x3 + craft table yakınlığına göre mod
Bu sürümde:
- Craft grid artık 2x2 veya 3x3 çalışır.
- Oyuncunun yakınında (radius=3) craft table varsa otomatik 3x3 moda geçer.
- Tool tarifleri 3x3 olarak düzenlendi (Minecraft hissi).

Kod:
- Crafting: `js/systems/CraftingSystem.js`
- UI: `js/ui/InventoryUI.js`, `index.html`, `css/inventory.css`
- Mode switching: `js/app/App.js` (yakın table kontrolü)

## v15 - Recipe Pack (JSON) / tarifleri dosyalara ayırma
Bu sürümde craft tarifleri artık JSON dosyalarından yüklenebilir:

- `data/recipes/index.json` → pack tanımı + dosya listesi
- `data/recipes/base_2x2.json` → temel 2x2 tarifler
- `data/recipes/tools_3x3.json` → 3x3 (craft table) tool tarifleri
- Loader: `js/systems/RecipePackLoader.js`

Not:
- Bazı tarayıcılarda **file://** ile açınca `fetch()` engellenebilir.
- Bu durumda oyun yine çalışır; `CraftingSystem` built-in tariflerle devam eder.

## v16 - Crafting eksiklerini düzeltme (offset + mirror + shapeless altyapısı) + file:// recipe pack sorunu çözümü
Bu sürümde:
- Recipe pack artık **embedded** (JS içinde) olarak da var: file:// açınca bile tarifler çalışır.
- Pattern tariflerde **offset** desteği (2x2 tarifler 3x3 grid içinde kaydırılabilir).
- **Mirror** (ayna) desteği: JSON'da `mirror:true` ile yatay aynalanmış pattern de eşleşir.
- **Shapeless** altyapısı: JSON'da `shapeless:true` + `ingredients:[...]` ile sırasız tarif eklenebilir (örnek eklemeye hazır).

Dosyalar:
- Embedded pack: `js/data/DefaultRecipePack.js`
- Craft engine: `js/systems/CraftingSystem.js`

## v17 - Fırın (Smelting) + Ore/Block eksikleri düzeltildi
Bu sürümde:
- Daha önce worldgen'in ürettiği ama registry/texture tarafında eksik kalan **maden blokları** düzeltildi:
  - `coal_ore`, `iron_ore`, `diamond_ore` artık görünür + envanter ikonu var.
- **Fırın (furnace)** bloğu eklendi + yakınındayken envanterde “Fırın” paneli açılır.
- Smelting (demo):
  - `iron_ore` → `iron_ingot`
  - `sand` → `glass`
  - `wood` → `charcoal`
- Fuel (demo): `coal`, `charcoal`, `wood`, `plank`, `stick`

Dosyalar:
- Furnace: `js/systems/FurnaceSystem.js`
- UI: `index.html`, `css/inventory.css`, `js/ui/InventoryUI.js`
- Ores/Texture: `js/textures/TextureFactory.js`, `js/blocks/BlockRegistry.js`, `js/systems/LootSystem.js`, `js/systems/ItemDefinitions.js`


## v18 - Fırın iyileştirmeleri (per-furnace state) + daha Minecraft hissi
Bu sürümde:
- Fırın artık **tek bir global slot** değil; her yerleştirilen fırının kendi state'i var (x,y,z ile).
- UI en yakındaki fırını **aktif fırın** olarak gösterir.
- Yakında birden fazla fırın varsa ipucu satırında sayısı + aktif koordinat görünür.

Dosyalar:
- `js/systems/FurnaceSystem.js`
- `js/ui/InventoryUI.js`
- `js/app/App.js` (scan + aktif fırın seçimi)


## v19 - Recipe Book (arama + otomatik yerleştirme) + Smelting Pack (JSON)
Bu sürümde:
- Envanter içinde **Recipe Book** eklendi:
  - Arama kutusu (Tarif ara)
  - Tarif listesi (ikon + id)
  - Malzeme varsa tıklayınca craft grid'e **otomatik yerleştirir**
- Smelting tarifleri artık JSON pack'ten geliyor:
  - `data/smelting/index.json`, `data/smelting/smelting_basic.json`
  - Embedded fallback: `js/data/DefaultSmeltingPack.js`
  - Loader: `js/systems/SmeltingPackLoader.js`

Not:
- file:// açınca fetch engellense bile embedded pack sayesinde craft + smelt çalışır.


## v20 - Smelt Book (arama + otomatik fırın doldurma)
Bu sürümde:
- Fırın paneline **Smelt Book** eklendi:
  - Arama kutusu
  - Smelt tarif listesi (input → output)
  - Malzeme varsa tıklayınca fırın input slotuna **otomatik 1 adet** koyar
  - Fuel slotu boşsa otomatik yakıt dener: `coal > charcoal > wood > plank > stick`

Dosyalar:
- `index.html`, `css/inventory.css`, `js/ui/InventoryUI.js`


## v21 - Can/Açlık + Yemek (Elma) + Düşme Hasarı + Ye butonu
- HUD artık **can (kalp)** ve **açlık** değerlerini gerçek sistemden güncelliyor.
- **Açlık** zamanla düşer (hareket/kazma sırasında daha hızlı).
- Açlık yüksekken **yenilenme** olur (yavaşça can basar).
- Açlık 0 olursa **açlıktan hasar** verir.
- **Düşme hasarı** eklendi (sert inişte can gider).
- **Elma** eklendi:
  - Yaprak kırınca küçük ihtimal elma düşer.
  - Mobile: **Ye** butonu (hotbar seçili item yenir).
  - Desktop: **E** ile ye.


## v23 - file:// CORS fix
- Chrome file:// altında ES Module (type=module) CORS engeline takıldığı için proje `bundle.js` ile tek script olarak çalışır.
- three.js artık importmap yerine `three.min.js` CDN script ile global THREE olarak yüklenir.


## v26 - Ground collision fix
- Player artık zeminde "çamura batma"/aşağı kayma yapmıyor.
- file:// modunda smelting JSON fetch denemesi yapılmıyor; bundled JSON kullanılıyor.


## v27 - PC desteği + Blok çarpışma + Envanter görünüş iyileştirme
- PC: WASD hareket, fare bakış (tıkla), sol tık kır (basılı), sağ tık koy, Space zıpla, I envanter, T komut, 1-9 hotbar
- Player artık blokların içinden geçmez (X/Z duvar çarpışması eklendi)
- Envanter ve hotbar daha "Minecraft benzeri" kare/metal görünüm aldı
- file:// modunda JSON fetch denemesi yapılmaz (CORS spam yok)
- three.js global build sürümü r149 (deprecated uyarısı yok)


## v28 - PC + Çarpışma düzeltme + Passive event fix + Envanter görünüş
- Duvar çarpışması artık **iki yönlü** (+/- X, +/- Z). Blokların içinden geçme düzeltildi.
- Keyboard listener'da passive hatası düzeltildi (preventDefault artık hata vermez).
- file:// modunda recipes/smelting JSON fetch denemesi yapılmaz (CORS spam yok).
- Envanter slotları büyütüldü ve seçili slot vurgusu iyileştirildi.
