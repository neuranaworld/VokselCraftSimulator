# VoxelCraftSimulator – History (zips seen in this chat)

Bu dosya, bu sohbet içinde paylaşılan zip'lerin *gerçek* dosya farklarını özetler.  
Amaç: sürüm drift'i ve "ne vardı?" belirsizliğini azaltmak.

## Zips
- **v28**: `minicraft_html_v28_pc_collision_passive_inventory.zip`
- **v29**: `VoxelCraftSimulator_v29_menu_worlds.zip`
- **v30**: `VoxelCraftSimulator_v30_stage1_interaction_streaming_fix.zip`
- **v31**: `VoxelCraftSimulator_v31_stage2B_craft_plus.zip`
- **v32**: `VoxelCraftSimulator_v32_meshfix_inv_drag.zip`

## Dosya bazlı farklar (hash karşılaştırması)

### v28 → v29 (değişen 3 dosya)
- `index.html`
- `css/ui.css`
- `bundle.js`

### v29 → v30 (değişen 2 dosya)
- `bundle.js`
- `js/player/Interaction.js`

### v30 → v31 (değişen 9 dosya)
- `bundle.js`
- `data/recipes/index.json`
- `data/recipes/base_2x2.json`
- `data/recipes/tools_3x3.json`
- `js/data/DefaultRecipePack.js`
- `js/systems/AdminCommands.js`
- `js/systems/EquipmentSystem.js`
- `js/systems/ItemDefinitions.js`
- `js/textures/TextureFactory.js`

### v31 → v32 (değişen 5 dosya)
- `bundle.js`
- `js/world/meshing/GreedyMesher.js`
- `js/systems/InventorySystem.js`
- `js/ui/InventoryUI.js`
- `MANIFEST.json`

## Notlar
- Bu history, "ben öyle demiştim" değil, **zip içeriği** üzerinden çıkarıldı.
- `MANIFEST.json` ile her dosyanın sha256 hash'i kayıt altına alınır.
