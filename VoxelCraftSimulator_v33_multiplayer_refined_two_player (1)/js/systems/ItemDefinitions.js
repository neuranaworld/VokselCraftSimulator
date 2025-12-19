/**
 * Item definitions (not all items are placeable blocks).
 * - id: unique item id
 * - kind: 'block' | 'tool' | 'material'
 * - placeAs: if kind=block, the block id to place (usually same as id)
 * - iconKey: key used by UI to find iconURL from TextureFactory
 * - maxStack: stack limit (tools are 1)
 * - durability: for tools
 * - toolType: 'pickaxe' | 'axe' | 'shovel' | 'sword'
 */
export const ITEMS = {
  // Blocks (placeable)
  grass:  { id:'grass',  kind:'block', placeAs:'grass',  iconKey:'grass',  maxStack:64 },
  dirt:   { id:'dirt',   kind:'block', placeAs:'dirt',   iconKey:'dirt',   maxStack:64 },
  stone:  { id:'stone',  kind:'block', placeAs:'stone',  iconKey:'stone',  maxStack:64 },
  coal_ore:{ id:'coal_ore', kind:'block', placeAs:'coal_ore', iconKey:'coal_ore', maxStack:64 },
  iron_ore:{ id:'iron_ore', kind:'block', placeAs:'iron_ore', iconKey:'iron_ore', maxStack:64 },
  diamond_ore:{ id:'diamond_ore', kind:'block', placeAs:'diamond_ore', iconKey:'diamond_ore', maxStack:64 },
  sand:   { id:'sand',   kind:'block', placeAs:'sand',   iconKey:'sand',   maxStack:64 },
  plank:  { id:'plank',  kind:'block', placeAs:'plank',  iconKey:'plank',  maxStack:64 },
  wood:   { id:'wood',   kind:'block', placeAs:'wood',   iconKey:'wood',   maxStack:64 },
  leaves: { id:'leaves', kind:'block', placeAs:'leaves', iconKey:'leaves', maxStack:64 },
  brick:  { id:'brick',  kind:'block', placeAs:'brick',  iconKey:'brick',  maxStack:64 },
  obs:    { id:'obs',    kind:'block', placeAs:'obs',    iconKey:'obs',    maxStack:64 },
  glass:  { id:'glass',  kind:'block', placeAs:'glass',  iconKey:'glass',  maxStack:64 },

  // Craft table (placeable)
  table:  { id:'table',  kind:'block', placeAs:'table',  iconKey:'table',  maxStack:64 },
  // Furnace (placeable)
  furnace:{ id:'furnace',kind:'block', placeAs:'furnace',iconKey:'furnace',maxStack:64 },

  // Materials
  stick:  { id:'stick',  kind:'material', iconKey:'stick', maxStack:64 },
  apple:  { id:'apple', kind:'material', iconKey:'apple', maxStack:64, edible:true, food:4, heal:0 },
  coal:  { id:'coal',  kind:'material', iconKey:'coal', maxStack:64 },
  charcoal:{ id:'charcoal', kind:'material', iconKey:'charcoal', maxStack:64 },
  iron_ingot:{ id:'iron_ingot', kind:'material', iconKey:'iron_ingot', maxStack:64 },
  diamond:{ id:'diamond', kind:'material', iconKey:'diamond', maxStack:64 },

  // Tools (non-stackable, durability)
  // Wood tier
  pickaxe:{ id:'pickaxe', kind:'tool', iconKey:'pickaxe', maxStack:1, durability:90,  toolType:'pickaxe', tier:'wood' },
  axe:    { id:'axe',     kind:'tool', iconKey:'axe',     maxStack:1, durability:80,  toolType:'axe',     tier:'wood' },
  shovel: { id:'shovel',  kind:'tool', iconKey:'shovel',  maxStack:1, durability:70,  toolType:'shovel',  tier:'wood' },
  sword:  { id:'sword',   kind:'tool', iconKey:'sword',   maxStack:1, durability:60,  toolType:'sword',   tier:'wood' },

  // Stone tier
  stone_pickaxe:{ id:'stone_pickaxe', kind:'tool', iconKey:'stone_pickaxe', maxStack:1, durability:131, toolType:'pickaxe', tier:'stone' },
  stone_axe:    { id:'stone_axe',     kind:'tool', iconKey:'stone_axe',     maxStack:1, durability:131, toolType:'axe',     tier:'stone' },
  stone_shovel: { id:'stone_shovel',  kind:'tool', iconKey:'stone_shovel',  maxStack:1, durability:131, toolType:'shovel',  tier:'stone' },
  stone_sword:  { id:'stone_sword',   kind:'tool', iconKey:'stone_sword',   maxStack:1, durability:131, toolType:'sword',   tier:'stone' },

  // Iron tier
  iron_pickaxe:{ id:'iron_pickaxe', kind:'tool', iconKey:'iron_pickaxe', maxStack:1, durability:250, toolType:'pickaxe', tier:'iron' },
  iron_axe:    { id:'iron_axe',     kind:'tool', iconKey:'iron_axe',     maxStack:1, durability:250, toolType:'axe',     tier:'iron' },
  iron_shovel: { id:'iron_shovel',  kind:'tool', iconKey:'iron_shovel',  maxStack:1, durability:250, toolType:'shovel',  tier:'iron' },
  iron_sword:  { id:'iron_sword',   kind:'tool', iconKey:'iron_sword',   maxStack:1, durability:250, toolType:'sword',   tier:'iron' },

  // Diamond tier
  diamond_pickaxe:{ id:'diamond_pickaxe', kind:'tool', iconKey:'diamond_pickaxe', maxStack:1, durability:450, toolType:'pickaxe', tier:'diamond' },
  diamond_axe:    { id:'diamond_axe',     kind:'tool', iconKey:'diamond_axe',     maxStack:1, durability:450, toolType:'axe',     tier:'diamond' },
  diamond_shovel: { id:'diamond_shovel',  kind:'tool', iconKey:'diamond_shovel',  maxStack:1, durability:450, toolType:'shovel',  tier:'diamond' },
  diamond_sword:  { id:'diamond_sword',   kind:'tool', iconKey:'diamond_sword',   maxStack:1, durability:450, toolType:'sword',   tier:'diamond' },
};

export function getItemDef(id){
  return ITEMS[id] ?? null;
}

export function isTool(id){
  const d = getItemDef(id);
  return d?.kind === 'tool';
}

export function isPlaceable(id){
  const d = getItemDef(id);
  return d?.kind === 'block';
}

export function stackLimit(id){
  const d = getItemDef(id);
  return d?.maxStack ?? 64;
}

export function defaultDurability(id){
  const d = getItemDef(id);
  return d?.durability ?? null;
}
