#!/usr/bin/env python3
"""Regenerates data.js (you only need this if the data ever looks wrong).

Reads a few files from the pret/pokefirered project, a reconstruction of the
FireRed/LeafGreen source code, and writes the encounter, type and HM tables the page uses.

Usage:  python3 tools/build_data.py
"""
import json
import re
import urllib.request
from pathlib import Path

BASE = "https://raw.githubusercontent.com/pret/pokefirered/master/"
OUT = Path(__file__).resolve().parent.parent / "data.js"

SPECIAL_NAMES = {
    "NIDORAN_F": "Nidoran♀", "NIDORAN_M": "Nidoran♂", "FARFETCHD": "Farfetch’d",
    "MR_MIME": "Mr. Mime", "HO_OH": "Ho-Oh",
}
# Eevee's day/night evolutions exist in the table, but these games have no clock.
TYPES = ["Normal", "Fire", "Water", "Electric", "Grass", "Ice", "Fighting", "Poison", "Ground",
         "Flying", "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark", "Steel"]
# Abilities that change how much damage a type does.
TYPE_ABILITIES = {"LEVITATE", "FLASH_FIRE", "WATER_ABSORB", "VOLT_ABSORB", "THICK_FAT", "WONDER_GUARD"}
# HMs in game order, with the ids rules.js uses for them.
HMS = {"HM01_CUT": "cut", "HM02_FLY": "fly", "HM03_SURF": "surf", "HM04_STRENGTH": "strength",
       "HM05_FLASH": "flash", "HM06_ROCK_SMASH": "smash", "HM07_WATERFALL": "waterfall"}
IMPOSSIBLE_EVOS = {"EVO_FRIENDSHIP_DAY", "EVO_FRIENDSHIP_NIGHT", "EVO_BEAUTY"}


def fetch(path):
    with urllib.request.urlopen(BASE + path) as r:
        return r.read().decode("utf-8")


def pretty(constant):
    return SPECIAL_NAMES.get(constant, constant.replace("_", " ").title())


def national_dex():
    """National dex constants are listed in order, starting at NONE = 0."""
    names = re.findall(r"^\s*NATIONAL_DEX_(\w+),", fetch("include/constants/pokedex.h"), re.M)
    if names[0] == "NONE":
        names = names[1:]
    return {name: i + 1 for i, name in enumerate(names) if i < 386}


def evolutions(dex):
    result = []
    text = fetch("src/data/pokemon/evolution.h")
    for source, body in re.findall(r"\[SPECIES_(\w+)\]\s*=\s*\{(.*?)\}\}", text, re.S):
        for kind, param, target in re.findall(r"\{(EVO_\w+),\s*(\w+),\s*SPECIES_(\w+)", body + "}"):
            if kind in IMPOSSIBLE_EVOS:
                continue
            item = pretty(param.replace("ITEM_", ""))
            if kind.startswith("EVO_LEVEL"):
                how = {"EVO_LEVEL_ATK_GT_DEF": " with Attack above Defense",
                       "EVO_LEVEL_ATK_LT_DEF": " with Defense above Attack",
                       "EVO_LEVEL_ATK_EQ_DEF": " with Attack equal to Defense"}.get(kind, "")
                how = f"at level {param}{how}"
            else:
                how = {"EVO_ITEM": f"with a {item}", "EVO_FRIENDSHIP": "with high friendship",
                       "EVO_TRADE": "by trading", "EVO_TRADE_ITEM": f"by trading while holding {item}"}[kind]
            result.append([dex[source], dex[target], how])
    return result


def encounters(dex):
    """{map: [[dex no, method, FireRed %, LeafGreen %, min level, max level], ...]}"""
    group = json.loads(fetch("src/data/wild_encounters.json"))["wild_encounter_groups"][0]
    fields = {f["type"]: f for f in group["fields"]}
    rods = {"old_rod": "old", "good_rod": "good", "super_rod": "super"}
    methods = {"land_mons": "walk", "water_mons": "surf", "rock_smash_mons": "smash"}
    maps, seen = {}, set()
    for enc in group["encounters"]:
        version = 0 if enc["base_label"].endswith("FireRed") else 1
        # Altering Cave has nine tables; all but the first needed a lost in-store event.
        if (enc["map"], version) in seen:
            continue
        seen.add((enc["map"], version))
        rows = maps.setdefault(enc["map"].replace("MAP_", ""), {})
        for field, spec in fields.items():
            if field not in enc:
                continue
            slot_method = {i: methods.get(field) for i in range(len(spec["encounter_rates"]))}
            for rod, slots in spec.get("groups", {}).items():
                slot_method.update({i: rods[rod] for i in slots})
            for i, mon in enumerate(enc[field]["mons"]):
                key = (dex[mon["species"].replace("SPECIES_", "")], slot_method[i])
                row = rows.setdefault(key, [0, 0, 100, 0])
                row[version] += spec["encounter_rates"][i]
                row[2] = min(row[2], mon["min_level"])
                row[3] = max(row[3], mon["max_level"])
    return {m: [[d, method, *v] for (d, method), v in rows.items()] for m, rows in maps.items()}


def matchups():
    """{attacking type: {defending type: multiplier}}, leaving out normal damage."""
    table = re.search(r"gTypeEffectiveness\[\d+\] =\s*\{(.*?)\};", fetch("src/battle_main.c"), re.S).group(1)
    multiplier = {"SUPER_EFFECTIVE": 2, "NOT_EFFECTIVE": 0.5, "NO_EFFECT": 0}
    result = {t: {} for t in TYPES}
    for attack, defend, kind in re.findall(r"TYPE_(\w+), TYPE_(\w+), TYPE_MUL_(\w+)", table):
        if attack.title() in result:  # skips the FORESIGHT and ENDTABLE markers
            result[attack.title()][defend.title()] = multiplier[kind]
    return result


def species_types(dex):
    """Types for each species in Pokédex order, and the abilities that affect matchups."""
    types, abilities = [None] * len(dex), {}
    pattern = r"\[SPECIES_(\w+)\] =\s*\{(?:(?!\[SPECIES_).)*?\.types = \{TYPE_(\w+), TYPE_(\w+)\}.*?\.abilities = \{ABILITY_(\w+), ABILITY_(\w+)\}"
    for name, one, two, first, second in re.findall(pattern, fetch("src/data/pokemon/species_info.h"), re.S):
        if name not in dex:
            continue
        types[dex[name] - 1] = [TYPES.index(t.title()) for t in dict.fromkeys((one, two))]
        for ability in {first, second} & TYPE_ABILITIES:
            abilities[dex[name]] = [pretty(ability), int(second == "NONE")]
    assert all(types), "some species have no types"
    return types, abilities


def hm_learners(dex):
    """{HM: [dex no of every species that can be taught it]}"""
    result, seen = {hm: [] for hm in HMS.values()}, set()
    text = fetch("src/data/pokemon/tmhm_learnsets.h")
    for name, body in re.findall(r"\[SPECIES_(\w+)\]\s*=\s*TMHM_LEARNSET\((.*?)\),\s*$", text, re.S | re.M):
        if name not in dex:
            continue
        seen.add(name)
        for hm, key in HMS.items():  # skips HM08 Dive, which these games never give you
            if f"TMHM({hm})" in body:
                result[key].append(dex[name])
    assert seen == set(dex), "some species have no HM data"
    return {hm: sorted(learners) for hm, learners in result.items()}


def main():
    dex = national_dex()
    names = [pretty(n) for n in dex]
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    wild = ",\n".join(f"{dump(m)}:{dump(rows)}" for m, rows in encounters(dex).items())
    types, abilities = species_types(dex)
    OUT.write_text(
        "// Generated by tools/build_data.py. Do not edit by hand.\n"
        "// Source: https://github.com/pret/pokefirered\n"
        f"const NAMES = {dump(names)};\n"
        "// [from, to, how]\n"
        f"const EVOLUTIONS = {dump(evolutions(dex))};\n"
        "// map: [dex no, method, FireRed %, LeafGreen %, min level, max level]\n"
        f"const WILD = {{\n{wild}\n}};\n"
        f"const TYPES = {dump(TYPES)};\n"
        "// attacking type: { defending type: damage multiplier }, normal damage left out\n"
        f"const MATCHUPS = {dump(matchups())};\n"
        "// Positions in TYPES, one entry per Pokémon in Pokédex order\n"
        f"const SPECIES_TYPES = {dump(types)};\n"
        "// dex no: [ability that changes matchups, 1 if it always has it]\n"
        f"const TYPE_ABILITIES = {dump(abilities)};\n"
        "// HM, in game order: dex no of every Pokémon that can learn it\n"
        f"const HM_LEARNERS = {dump(hm_learners(dex))};\n"
        "const DATA = { NAMES, EVOLUTIONS, WILD, TYPES, MATCHUPS, SPECIES_TYPES, TYPE_ABILITIES, HM_LEARNERS };\n"
        "if (typeof module !== 'undefined') module.exports = DATA;\n",
        encoding="utf-8")
    print(f"Wrote {OUT.name}: {len(names)} species")


if __name__ == "__main__":
    main()
