export const DefaultRecipePack = {
  "packName": "default",
  "version": 2,
  "recipes": [
    {
      "size": 2,
      "special": "single_wood_anywhere",
      "output": {
        "id": "plank",
        "count": 4
      },
      "hint": "Odun → Tahta"
    },
    {
      "size": 2,
      "pattern": [
        "p.",
        "p."
      ],
      "key": {
        "p": "plank"
      },
      "output": {
        "id": "stick",
        "count": 4
      },
      "hint": "Tahta dikey → Çubuk"
    },
    {
      "size": 2,
      "pattern": [
        "pp",
        "pp"
      ],
      "key": {
        "p": "plank"
      },
      "output": {
        "id": "table",
        "count": 1
      },
      "hint": "2x2 Tahta → Craft Masası"
    },

    {
      "size": 2,
      "pattern": [
        "ss",
        "ss"
      ],
      "key": {
        "s": "stone"
      },
      "output": {
        "id": "brick",
        "count": 4
      },
      "hint": "2x2 Taş → 4x Tuğla"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        "ppp",
        ".s.",
        ".s."
      ],
      "key": {
        "p": "plank",
        "s": "stick"
      },
      "output": {
        "id": "pickaxe",
        "count": 1
      },
      "hint": "Pickaxe (3x3)"
    },

    // --- Stone tools ---
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        "sss",
        ".t.",
        ".t."
      ],
      "key": {
        "s": "stone",
        "t": "stick"
      },
      "output": { "id": "stone_pickaxe", "count": 1 },
      "hint": "Stone Pickaxe"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        "ss.",
        "st.",
        ".t."
      ],
      "key": { "s": "stone", "t": "stick" },
      "output": { "id": "stone_axe", "count": 1 },
      "hint": "Stone Axe",
      "mirror": true
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        ".s.",
        ".t.",
        ".t."
      ],
      "key": { "s": "stone", "t": "stick" },
      "output": { "id": "stone_shovel", "count": 1 },
      "hint": "Stone Shovel"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        ".s.",
        ".s.",
        ".t."
      ],
      "key": { "s": "stone", "t": "stick" },
      "output": { "id": "stone_sword", "count": 1 },
      "hint": "Stone Sword"
    },

    // --- Iron tools ---
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        "iii",
        ".t.",
        ".t."
      ],
      "key": { "i": "iron_ingot", "t": "stick" },
      "output": { "id": "iron_pickaxe", "count": 1 },
      "hint": "Iron Pickaxe"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        "ii.",
        "it.",
        ".t."
      ],
      "key": { "i": "iron_ingot", "t": "stick" },
      "output": { "id": "iron_axe", "count": 1 },
      "hint": "Iron Axe",
      "mirror": true
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        ".i.",
        ".t.",
        ".t."
      ],
      "key": { "i": "iron_ingot", "t": "stick" },
      "output": { "id": "iron_shovel", "count": 1 },
      "hint": "Iron Shovel"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        ".i.",
        ".i.",
        ".t."
      ],
      "key": { "i": "iron_ingot", "t": "stick" },
      "output": { "id": "iron_sword", "count": 1 },
      "hint": "Iron Sword"
    },

    // --- Diamond tools ---
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        "ddd",
        ".t.",
        ".t."
      ],
      "key": { "d": "diamond", "t": "stick" },
      "output": { "id": "diamond_pickaxe", "count": 1 },
      "hint": "Diamond Pickaxe"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        "dd.",
        "dt.",
        ".t."
      ],
      "key": { "d": "diamond", "t": "stick" },
      "output": { "id": "diamond_axe", "count": 1 },
      "hint": "Diamond Axe",
      "mirror": true
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        ".d.",
        ".t.",
        ".t."
      ],
      "key": { "d": "diamond", "t": "stick" },
      "output": { "id": "diamond_shovel", "count": 1 },
      "hint": "Diamond Shovel"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        ".d.",
        ".d.",
        ".t."
      ],
      "key": { "d": "diamond", "t": "stick" },
      "output": { "id": "diamond_sword", "count": 1 },
      "hint": "Diamond Sword"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        "pp.",
        "ps.",
        ".s."
      ],
      "key": {
        "p": "plank",
        "s": "stick"
      },
      "output": {
        "id": "axe",
        "count": 1
      },
      "hint": "Axe (3x3)",
      "mirror": true
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        ".p.",
        ".s.",
        ".s."
      ],
      "key": {
        "p": "plank",
        "s": "stick"
      },
      "output": {
        "id": "shovel",
        "count": 1
      },
      "hint": "Shovel (3x3)"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        ".p.",
        ".p.",
        ".s."
      ],
      "key": {
        "p": "plank",
        "s": "stick"
      },
      "output": {
        "id": "sword",
        "count": 1
      },
      "hint": "Sword (3x3)"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [
        "sss",
        "s.s",
        "sss"
      ],
      "key": {
        "s": "stone"
      },
      "output": {
        "id": "furnace",
        "count": 1
      },
      "hint": "Fırın"
    }
  ]
};
