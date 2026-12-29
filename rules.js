// Hand-written game knowledge: what you can collect, and what each area needs.
// This is the file to edit if a rule is wrong or an area is missing.

// `implies` lists what you must already have had to get this item. Ticking it
// ticks those too, so catching up mid-playthrough takes a few taps.
const ITEMS = {
  // Badges
  boulder: { group: 'badge', name: 'Boulder', implies: ['parcel'] },
  cascade: { group: 'badge', name: 'Cascade', implies: ['boulder'] },
  thunder: { group: 'badge', name: 'Thunder', implies: ['cut', 'cascade'] },
  rainbow: { group: 'badge', name: 'Rainbow', implies: ['cut', 'cascade'] },
  soul: { group: 'badge', name: 'Soul', implies: ['flute'] },
  marsh: { group: 'badge', name: 'Marsh', implies: ['tea', 'flute'] },
  volcano: { group: 'badge', name: 'Volcano', implies: ['surf', 'soul'] },
  earth: { group: 'badge', name: 'Earth', implies: ['boulder', 'cascade', 'thunder', 'rainbow', 'soul', 'marsh', 'volcano'] },

  // HMs. `badge` is the badge that lets you use the move outside battle.
  cut: { group: 'hm', name: 'Cut', badge: 'cascade', implies: ['ticket'], hint: 'S.S. Anne captain' },
  flash: { group: 'hm', name: 'Flash', badge: 'boulder', implies: ['cut', 'cascade'], hint: 'Oak’s aide, Route 2, after 10 caught' },
  fly: { group: 'hm', name: 'Fly', badge: 'thunder', implies: ['cut', 'cascade'], hint: 'House on Route 16, behind the tree' },
  strength: { group: 'hm', name: 'Strength', badge: 'rainbow', implies: ['flute'], hint: 'Safari Zone warden, for his Gold Teeth' },
  surf: { group: 'hm', name: 'Surf', badge: 'soul', implies: ['flute'], hint: 'Secret House in the Safari Zone' },
  smash: { group: 'hm', name: 'Rock Smash', badge: 'marsh', implies: ['tripass', 'surf', 'soul'], hint: 'Ember Spa, One Island' },
  waterfall: { group: 'hm', name: 'Waterfall', badge: 'volcano', implies: ['rainbowpass', 'surf', 'soul'], hint: 'Icefall Cave, Four Island' },

  // Rods and key items
  old: { group: 'item', name: 'Old Rod', implies: ['ticket'], hint: 'Fishing guru, Vermilion City' },
  good: { group: 'item', name: 'Good Rod', implies: ['flute'], hint: 'Fishing guru’s brother, Fuchsia City' },
  super: { group: 'item', name: 'Super Rod', implies: ['flute'], hint: 'Fishing house, Route 12' },
  bike: { group: 'item', name: 'Bicycle', implies: ['ticket'], hint: 'Bike Voucher from the Vermilion Fan Club' },
  coincase: { group: 'item', name: 'Coin Case', implies: ['cut', 'cascade'], hint: 'Celadon restaurant' },
  tea: { group: 'item', name: 'Tea', implies: ['cut', 'cascade'], hint: 'Celadon Mansion, ground floor. Opens Saffron' },
  scope: { group: 'item', name: 'Silph Scope', implies: ['cut', 'cascade'], hint: 'Rocket Hideout, Celadon' },
  flute: { group: 'item', name: 'Poké Flute', implies: ['scope'], hint: 'Mr. Fuji, after Pokémon Tower' },

  // Story
  parcel: { group: 'story', name: 'Got the Pokédex', implies: [], hint: 'Deliver Oak’s Parcel' },
  ticket: { group: 'story', name: 'S.S. Ticket', implies: ['boulder'], hint: 'Help Bill on Route 25' },
  tripass: { group: 'story', name: 'Tri-Pass', implies: ['volcano'], hint: 'Bill, after the Volcano Badge. Islands 1–3' },
  champion: { group: 'story', name: 'Hall of Fame', implies: ['earth', 'surf', 'strength'], hint: 'Beat the Elite Four' },
  natdex: { group: 'story', name: 'National Dex', implies: ['champion'], hint: 'Oak, after the Hall of Fame with 60 caught' },
  rainbowpass: { group: 'story', name: 'Rainbow Pass', implies: ['natdex', 'tripass'], hint: 'Bring Celio the Ruby. Islands 4–7' },
  network: { group: 'story', name: 'Network Machine', implies: ['rainbowpass'], hint: 'Bring Celio the Sapphire' },
  mystic: { group: 'story', name: 'Mystic Ticket', implies: ['champion'], hint: 'Given after the Hall of Fame on Switch; event only on GBA' },
  aurora: { group: 'story', name: 'Aurora Ticket', implies: ['champion'], hint: 'Given after the Hall of Fame on Switch; event only on GBA' },
};

const GROUPS = { badge: 'Badges', hm: 'HMs', item: 'Rods and key items', story: 'Story' };

const METHODS = {
  walk: { name: 'Walking', needs: [] },
  surf: { name: 'Surfing', needs: ['surf'] },
  old: { name: 'Old Rod', needs: ['old'] },
  good: { name: 'Good Rod', needs: ['good'] },
  super: { name: 'Super Rod', needs: ['super'] },
  smash: { name: 'Rock Smash', needs: ['smash'] },
};

// Shared requirement lists. Naming an HM also requires its badge.
const EAST = ['cut'];              // past the tree on Route 9: Lavender, Celadon
const SOUTH = ['flute'];           // past Snorlax: Fuchsia and around
const S123 = ['tripass'];
const S4567 = ['rainbowpass'];

// maps:    game map -> floor label, or [label, extra needs]
// methods: extra needs for one method across the whole area
// special: one-off Pokémon. `only` limits it to 'fire' or 'leaf'.
const AREAS = [
  { id: 'pallet', name: 'Pallet Town', region: 'Kanto', needs: [], maps: { PALLET_TOWN: '' }, special: [
    { dex: 1, how: 'Gift', note: 'Choose one starter' },
    { dex: 4, how: 'Gift', note: 'Choose one starter' },
    { dex: 7, how: 'Gift', note: 'Choose one starter' }] },
  { id: 'r1', name: 'Route 1', region: 'Kanto', needs: [], maps: { ROUTE1: '' } },
  { id: 'viridian', name: 'Viridian City', region: 'Kanto', needs: [], maps: { VIRIDIAN_CITY: '' } },
  { id: 'r22', name: 'Route 22', region: 'Kanto', needs: [], maps: { ROUTE22: '' } },
  { id: 'r2', name: 'Route 2', region: 'Kanto', needs: ['parcel'], maps: { ROUTE2: '' }, special: [
    { dex: 122, how: 'In-game trade', note: 'For an Abra', needs: ['cut'] }] },
  { id: 'forest', name: 'Viridian Forest', region: 'Kanto', needs: ['parcel'], maps: { VIRIDIAN_FOREST: '' } },
  { id: 'pewter', name: 'Pewter City', region: 'Kanto', needs: ['parcel'], maps: {}, special: [
    { dex: 142, how: 'Fossil', note: 'Old Amber from the back of the museum, revived on Cinnabar', needs: ['cut', 'surf'] }] },
  { id: 'r3', name: 'Route 3', region: 'Kanto', needs: ['boulder'], maps: { ROUTE3: '' } },
  { id: 'moon', name: 'Mt. Moon', region: 'Kanto', needs: ['boulder'], maps: { MT_MOON_1F: '1F', MT_MOON_B1F: 'B1F', MT_MOON_B2F: 'B2F' }, special: [
    { dex: 138, how: 'Fossil', note: 'Helix Fossil, revived on Cinnabar. One fossil per game', needs: ['surf'] },
    { dex: 140, how: 'Fossil', note: 'Dome Fossil, revived on Cinnabar. One fossil per game', needs: ['surf'] }] },
  { id: 'r4', name: 'Route 4', region: 'Kanto', needs: ['boulder'], maps: { ROUTE4: '' }, methods: { old: ['surf'], good: ['surf'], super: ['surf'] }, special: [
    { dex: 129, how: 'Buy', note: '₽500 in the Pokémon Center' }] },
  { id: 'cerulean', name: 'Cerulean City', region: 'Kanto', needs: ['boulder'], maps: { CERULEAN_CITY: '' }, methods: { old: ['surf'], good: ['surf'], super: ['surf'] }, special: [
    { dex: 124, how: 'In-game trade', note: 'For a Poliwhirl' }] },
  { id: 'r24', name: 'Route 24', region: 'Kanto', needs: ['boulder'], maps: { ROUTE24: '' } },
  { id: 'r25', name: 'Route 25', region: 'Kanto', needs: ['boulder'], maps: { ROUTE25: '' } },
  { id: 'r5', name: 'Route 5', region: 'Kanto', needs: ['ticket'], maps: { ROUTE5: '' }, special: [
    { dex: 29, only: 'fire', how: 'In-game trade', note: 'For a Nidoran♂, Underground Path' },
    { dex: 32, only: 'leaf', how: 'In-game trade', note: 'For a Nidoran♀, Underground Path' }] },
  { id: 'r6', name: 'Route 6', region: 'Kanto', needs: ['ticket'], maps: { ROUTE6: '' } },
  { id: 'vermilion', name: 'Vermilion City', region: 'Kanto', needs: ['ticket'], maps: { VERMILION_CITY: '' }, special: [
    { dex: 83, how: 'In-game trade', note: 'For a Spearow' }] },
  { id: 'r11', name: 'Route 11', region: 'Kanto', needs: ['ticket'], maps: { ROUTE11: '' }, special: [
    { dex: 30, only: 'fire', how: 'In-game trade', note: 'For a Nidorino, upstairs in the east gate' },
    { dex: 33, only: 'leaf', how: 'In-game trade', note: 'For a Nidorina, upstairs in the east gate' }] },
  { id: 'diglett', name: 'Diglett’s Cave', region: 'Kanto', needs: ['ticket'], maps: { DIGLETTS_CAVE_B1F: '' } },
  { id: 'r9', name: 'Route 9', region: 'Kanto', needs: EAST, maps: { ROUTE9: '' } },
  { id: 'r10', name: 'Route 10', region: 'Kanto', needs: EAST, maps: { ROUTE10: '' } },
  { id: 'tunnel', name: 'Rock Tunnel', region: 'Kanto', needs: EAST, tip: 'Dark inside. Flash helps but is optional.', maps: { ROCK_TUNNEL_1F: '1F', ROCK_TUNNEL_B1F: 'B1F' } },
  { id: 'tower', name: 'Pokémon Tower', region: 'Kanto', needs: ['cut', 'scope'], maps: { POKEMON_TOWER_3F: '3F', POKEMON_TOWER_4F: '4F', POKEMON_TOWER_5F: '5F', POKEMON_TOWER_6F: '6F', POKEMON_TOWER_7F: '7F' } },
  { id: 'r8', name: 'Route 8', region: 'Kanto', needs: EAST, maps: { ROUTE8: '' } },
  { id: 'r7', name: 'Route 7', region: 'Kanto', needs: EAST, maps: { ROUTE7: '' } },
  { id: 'celadon', name: 'Celadon City', region: 'Kanto', needs: EAST, maps: { CELADON_CITY: '' }, special: [
    { dex: 133, how: 'Gift', note: 'Roof room of Celadon Mansion. Only one, so breed it for more' },
    { dex: 63, only: 'fire', how: 'Game Corner', note: '180 coins', needs: ['coincase'] },
    { dex: 63, only: 'leaf', how: 'Game Corner', note: '120 coins', needs: ['coincase'] },
    { dex: 35, only: 'fire', how: 'Game Corner', note: '500 coins', needs: ['coincase'] },
    { dex: 35, only: 'leaf', how: 'Game Corner', note: '750 coins', needs: ['coincase'] },
    { dex: 147, only: 'fire', how: 'Game Corner', note: '2,800 coins', needs: ['coincase'] },
    { dex: 147, only: 'leaf', how: 'Game Corner', note: '4,600 coins', needs: ['coincase'] },
    { dex: 123, only: 'fire', how: 'Game Corner', note: '5,500 coins', needs: ['coincase'] },
    { dex: 127, only: 'leaf', how: 'Game Corner', note: '2,500 coins', needs: ['coincase'] },
    { dex: 137, only: 'fire', how: 'Game Corner', note: '9,999 coins', needs: ['coincase'] },
    { dex: 137, only: 'leaf', how: 'Game Corner', note: '6,500 coins', needs: ['coincase'] }] },
  { id: 'r16', name: 'Route 16', region: 'Kanto', needs: EAST, maps: { ROUTE16: '' }, special: [
    { dex: 143, how: 'One-time battle', note: 'Wake it with the Poké Flute. Save first', needs: ['flute'] }] },
  { id: 'saffron', name: 'Saffron City', region: 'Kanto', needs: ['cut', 'tea'], maps: {}, special: [
    { dex: 106, how: 'Gift', note: 'Beat the Fighting Dojo. Choose this or Hitmonchan' },
    { dex: 107, how: 'Gift', note: 'Beat the Fighting Dojo. Choose this or Hitmonlee' },
    { dex: 131, how: 'Gift', note: 'Silph Co. 7F', needs: ['flute'] }] },
  { id: 'r12', name: 'Route 12', region: 'Kanto', needs: EAST, maps: { ROUTE12: '' }, methods: { walk: ['flute'] }, special: [
    { dex: 143, how: 'One-time battle', note: 'Wake it with the Poké Flute. Save first', needs: ['flute'] }] },
  { id: 'r13', name: 'Route 13', region: 'Kanto', needs: SOUTH, maps: { ROUTE13: '' } },
  { id: 'r14', name: 'Route 14', region: 'Kanto', needs: SOUTH, maps: { ROUTE14: '' } },
  { id: 'r15', name: 'Route 15', region: 'Kanto', needs: SOUTH, maps: { ROUTE15: '' } },
  { id: 'r17', name: 'Route 17 (Cycling Road)', region: 'Kanto', needs: ['flute', 'bike'], maps: { ROUTE17: '' } },
  { id: 'r18', name: 'Route 18', region: 'Kanto', needs: SOUTH, maps: { ROUTE18: '' }, special: [
    { dex: 108, only: 'fire', how: 'In-game trade', note: 'For a Golduck, upstairs in the gate' },
    { dex: 108, only: 'leaf', how: 'In-game trade', note: 'For a Slowbro, upstairs in the gate' }] },
  { id: 'fuchsia', name: 'Fuchsia City', region: 'Kanto', needs: SOUTH, maps: { FUCHSIA_CITY: '' } },
  { id: 'safari', name: 'Safari Zone', region: 'Kanto', needs: SOUTH, maps: { SAFARI_ZONE_CENTER: 'Center', SAFARI_ZONE_EAST: 'East', SAFARI_ZONE_NORTH: 'North', SAFARI_ZONE_WEST: 'West' } },
  { id: 'r19', name: 'Route 19', region: 'Kanto', needs: SOUTH, maps: { ROUTE19: '' } },
  { id: 'r20', name: 'Route 20', region: 'Kanto', needs: ['surf'], maps: { ROUTE20: '' } },
  { id: 'seafoam', name: 'Seafoam Islands', region: 'Kanto', needs: ['surf'], maps: { SEAFOAM_ISLANDS_1F: '1F', SEAFOAM_ISLANDS_B1F: 'B1F', SEAFOAM_ISLANDS_B2F: 'B2F', SEAFOAM_ISLANDS_B3F: 'B3F', SEAFOAM_ISLANDS_B4F: 'B4F' }, special: [
    { dex: 144, how: 'One-time battle', note: 'B4F, after the boulder puzzle. Save first', needs: ['strength'] }] },
  { id: 'cinnabar', name: 'Cinnabar Island', region: 'Kanto', needs: ['surf'], maps: { CINNABAR_ISLAND: '' }, special: [
    { dex: 86, how: 'In-game trade', note: 'For a Ponyta, Pokémon Lab' },
    { dex: 101, how: 'In-game trade', note: 'For a Raichu, Pokémon Lab' },
    { dex: 114, how: 'In-game trade', note: 'For a Venonat, Pokémon Lab' }] },
  { id: 'mansion', name: 'Pokémon Mansion', region: 'Kanto', needs: ['surf'], maps: { POKEMON_MANSION_1F: '1F', POKEMON_MANSION_2F: '2F', POKEMON_MANSION_3F: '3F', POKEMON_MANSION_B1F: 'B1F' } },
  { id: 'r21', name: 'Route 21', region: 'Kanto', needs: ['surf'], maps: { ROUTE21_NORTH: 'North', ROUTE21_SOUTH: 'South' } },
  { id: 'plant', name: 'Power Plant', region: 'Kanto', needs: ['surf'], maps: { POWER_PLANT: '' }, special: [
    { dex: 101, how: 'One-time battle', note: 'Two are disguised as item balls' },
    { dex: 145, how: 'One-time battle', note: 'Save first' }] },
  { id: 'r23', name: 'Route 23', region: 'Kanto', needs: ['earth', 'surf'], maps: { ROUTE23: '' } },
  { id: 'victory', name: 'Victory Road', region: 'Kanto', needs: ['earth', 'surf'], tip: 'You need Strength to get all the way through.', maps: { VICTORY_ROAD_1F: '1F', VICTORY_ROAD_2F: '2F', VICTORY_ROAD_3F: '3F' } },
  { id: 'ceruleancave', name: 'Cerulean Cave', region: 'Kanto', needs: ['network', 'surf'], maps: { CERULEAN_CAVE_1F: '1F', CERULEAN_CAVE_2F: '2F', CERULEAN_CAVE_B1F: 'B1F' }, special: [
    { dex: 150, how: 'One-time battle', note: 'B1F. Save first' }] },
  { id: 'roaming', name: 'Roaming Kanto', region: 'Kanto', needs: ['network'], maps: {}, special: [
    { dex: 243, how: 'Roaming', note: 'Only if you started with Squirtle' },
    { dex: 244, how: 'Roaming', note: 'Only if you started with Bulbasaur' },
    { dex: 245, how: 'Roaming', note: 'Only if you started with Charmander' }] },

  { id: 'one', name: 'One Island', region: 'Sevii Islands 1–3', needs: S123, maps: { ONE_ISLAND: '' } },
  { id: 'kindle', name: 'Kindle Road', region: 'Sevii Islands 1–3', needs: S123, methods: { walk: ['surf'] }, maps: { ONE_ISLAND_KINDLE_ROAD: '' } },
  { id: 'treasure', name: 'Treasure Beach', region: 'Sevii Islands 1–3', needs: ['tripass', 'surf'], maps: { ONE_ISLAND_TREASURE_BEACH: '' } },
  { id: 'ember', name: 'Mt. Ember', region: 'Sevii Islands 1–3', needs: ['tripass', 'surf'], maps: {
    MT_EMBER_EXTERIOR: ['Outside', ['strength']], MT_EMBER_SUMMIT_PATH_1F: ['Summit path', ['strength']], MT_EMBER_SUMMIT_PATH_2F: ['Summit path', ['strength']], MT_EMBER_SUMMIT_PATH_3F: ['Summit path', ['strength']],
    MT_EMBER_RUBY_PATH_1F: ['Ruby path', ['natdex']], MT_EMBER_RUBY_PATH_B1F: ['Ruby path', ['natdex']], MT_EMBER_RUBY_PATH_B2F: ['Ruby path', ['natdex']],
    MT_EMBER_RUBY_PATH_B3F: ['Ruby path, deep', ['natdex', 'strength']], MT_EMBER_RUBY_PATH_B1F_STAIRS: ['Ruby path, deep', ['natdex', 'strength']], MT_EMBER_RUBY_PATH_B2F_STAIRS: ['Ruby path, deep', ['natdex', 'strength']] }, special: [
    { dex: 146, how: 'One-time battle', note: 'Summit. Save first', needs: ['strength'] }] },
  { id: 'cape', name: 'Cape Brink', region: 'Sevii Islands 1–3', needs: S123, maps: { TWO_ISLAND_CAPE_BRINK: '' } },
  { id: 'bond', name: 'Bond Bridge', region: 'Sevii Islands 1–3', needs: S123, maps: { THREE_ISLAND_BOND_BRIDGE: '' } },
  { id: 'berry', name: 'Berry Forest', region: 'Sevii Islands 1–3', needs: S123, maps: { THREE_ISLAND_BERRY_FOREST: '' }, special: [
    { dex: 97, how: 'One-time battle', note: 'When you rescue Lostelle' }] },
  { id: 'port', name: 'Three Isle Port', region: 'Sevii Islands 1–3', needs: ['tripass', 'natdex'], maps: { THREE_ISLAND_PORT: '' } },

  { id: 'four', name: 'Four Island', region: 'Sevii Islands 4–7', needs: S4567, maps: { FOUR_ISLAND: '' } },
  { id: 'icefall', name: 'Icefall Cave', region: 'Sevii Islands 4–7', needs: S4567, maps: { FOUR_ISLAND_ICEFALL_CAVE_ENTRANCE: 'Entrance', FOUR_ISLAND_ICEFALL_CAVE_1F: ['1F', ['surf']], FOUR_ISLAND_ICEFALL_CAVE_B1F: ['B1F', ['surf']], FOUR_ISLAND_ICEFALL_CAVE_BACK: ['Back', ['surf', 'waterfall']] } },
  { id: 'five', name: 'Five Island', region: 'Sevii Islands 4–7', needs: S4567, maps: { FIVE_ISLAND: '' } },
  { id: 'meadow', name: 'Five Isle Meadow', region: 'Sevii Islands 4–7', needs: S4567, maps: { FIVE_ISLAND_MEADOW: '' } },
  { id: 'pillar', name: 'Memorial Pillar', region: 'Sevii Islands 4–7', needs: ['rainbowpass', 'surf'], maps: { FIVE_ISLAND_MEMORIAL_PILLAR: '' } },
  { id: 'labyrinth', name: 'Water Labyrinth', region: 'Sevii Islands 4–7', needs: ['rainbowpass', 'surf'], maps: { FIVE_ISLAND_WATER_LABYRINTH: '' }, special: [
    { dex: 175, how: 'Egg', note: 'From the man there, if your lead Pokémon is very friendly' }] },
  { id: 'resort', name: 'Resort Gorgeous', region: 'Sevii Islands 4–7', needs: ['rainbowpass', 'surf'], maps: { FIVE_ISLAND_RESORT_GORGEOUS: '' } },
  { id: 'lost', name: 'Lost Cave', region: 'Sevii Islands 4–7', needs: ['rainbowpass', 'surf'], maps: Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`FIVE_ISLAND_LOST_CAVE_ROOM${i + 1}`, `Room ${i + 1}`])) },
  { id: 'waterpath', name: 'Water Path', region: 'Sevii Islands 4–7', needs: S4567, maps: { SIX_ISLAND_WATER_PATH: '' } },
  { id: 'ruin', name: 'Ruin Valley', region: 'Sevii Islands 4–7', needs: S4567, maps: { SIX_ISLAND_RUIN_VALLEY: '' } },
  { id: 'greenpath', name: 'Green Path', region: 'Sevii Islands 4–7', needs: ['rainbowpass', 'surf'], maps: { SIX_ISLAND_GREEN_PATH: '' } },
  { id: 'pattern', name: 'Pattern Bush', region: 'Sevii Islands 4–7', needs: ['rainbowpass', 'surf'], maps: { SIX_ISLAND_PATTERN_BUSH: '' } },
  { id: 'outcast', name: 'Outcast Island', region: 'Sevii Islands 4–7', needs: ['rainbowpass', 'surf'], maps: { SIX_ISLAND_OUTCAST_ISLAND: '' } },
  { id: 'altering', name: 'Altering Cave', region: 'Sevii Islands 4–7', needs: ['rainbowpass', 'surf'], maps: { SIX_ISLAND_ALTERING_CAVE: '' } },
  { id: 'trainertower', name: 'Trainer Tower', region: 'Sevii Islands 4–7', needs: S4567, maps: { SEVEN_ISLAND_TRAINER_TOWER: '' } },
  { id: 'canyonentrance', name: 'Canyon Entrance', region: 'Sevii Islands 4–7', needs: S4567, maps: { SEVEN_ISLAND_SEVAULT_CANYON_ENTRANCE: '' } },
  { id: 'canyon', name: 'Sevault Canyon', region: 'Sevii Islands 4–7', needs: S4567, maps: { SEVEN_ISLAND_SEVAULT_CANYON: '' } },
  { id: 'tanoby', name: 'Tanoby Ruins', region: 'Sevii Islands 4–7', needs: S4567, tip: 'Each chamber holds different Unown letters.', maps: {
    SEVEN_ISLAND_TANOBY_RUINS: 'Outside',
    ...Object.fromEntries(['MONEAN', 'LIPTOO', 'WEEPTH', 'DILFORD', 'SCUFIB', 'RIXY', 'VIAPOIS'].map(c => [`SEVEN_ISLAND_TANOBY_RUINS_${c}_CHAMBER`, ['Chambers', ['surf', 'strength']]])) } },

  { id: 'navel', name: 'Navel Rock', region: 'Ticket islands', needs: ['mystic'], maps: {}, special: [
    { dex: 249, how: 'One-time battle', note: 'Bottom of the rock. Save first' },
    { dex: 250, how: 'One-time battle', note: 'Top of the rock. Save first' }] },
  { id: 'birth', name: 'Birth Island', region: 'Ticket islands', needs: ['aurora'], maps: {}, special: [
    { dex: 386, how: 'One-time battle', note: 'Solve the triangle puzzle. Save first' }] },
];

// Babies from the Four Island Day Care: [parent, baby]
const BREEDING = [[25, 172], [35, 173], [39, 174], [106, 236], [107, 236], [124, 238], [125, 239], [126, 240]];

const RULES = { ITEMS, GROUPS, METHODS, AREAS, BREEDING };
if (typeof module !== 'undefined') module.exports = RULES;
