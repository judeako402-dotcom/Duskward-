# Duskward Filipino Voice Clips (`public/audio/voice/`)

Place recorded or generated Filipino (Tagalog / Taglish) voice clips here to replace browser `speechSynthesis` TTS fallback (Priority #1 in `docs/architecture-and-priority-roadmap.md`).

Preferred format: `.ogg` (Opus/Vorbis, smallest size) or `.mp3` (universal fallback). Mono, 44.1 kHz, normalized around `-3 dB`.

## Recommended Clip Map

### Radio / Megaphone (`voice: 'radio'`, play through Web Audio bandpass 350Hz–2800Hz + squelch chirp)
- `megaphone_wave1.ogg` — *"Paalala sa mga residente: manatiling kalmado. Walang emergency sa barangay."*
- `mutation_tier1.ogg` — *"Hindi sila bumabagal. Lalong lumalala yung bulok."*
- `responder_note.ogg` — *"Kung nababasa mo ’to, walang dumating na backup."*
- `holdout_start.ogg` — *"Hawakan ang linya! Baka may makarinig sa radyo."*

### Survivor (`voice: 'survivor'`)
- `boss_01.ogg` — *"Hala, may malaki! Maghanda kayo!"*
- `boss_02.ogg` — *"Nandiyan na yung malaking bulok! Iwas muna!"*
- `boss_03.ogg` — *"Ingat! Mabigat yan, ’wag palapit!"*
- `blood_moon.ogg` — *"Pulang buwan… labas lahat sila!"*
- `hurt_01.ogg` — *"Aray! Layo ka sa’kin!"*
- `hurt_02.ogg` — *"Lintek, ang sakit!"*
- `hurt_03.ogg` — *"’Wag mo ’kong kagatin!"*
- `hurt_04.ogg` — *"Tama na, pare!"*
- `hurt_05.ogg` — *"Diyos ko, muntik na!"*
- `loot_01.ogg` — *"Paldo! Ayos ’to!"*
- `loot_02.ogg` — *"Swerte, may magandang gamit!"*
- `loot_03.ogg` — *"Ayan, mabubuhay pa!"*

### Infected / Muffled Distress (`voice: 'infected'`)
- `infected_01.ogg` — *"Kainin kitaaa…"*
- `infected_02.ogg` — *"Amoy sariwa…"*
- `infected_03.ogg` — *"Dito ka na…"*
- `infected_04.ogg` — *"Gutoooom…"*
- `infected_05.ogg` — *"’Wag kang tumakbo…"*
- `distress_01.ogg` — *"Tatay, tulong po…"*
- `distress_02.ogg` — *"May tao ba diyan? Buksan n’yo…"*
- `distress_03.ogg` — *"Ma, nasaan ka…"*

## Integration Notes for Next AI Session
1. In `src/game/audio.ts`, cache decoded `AudioBuffer`s in a `Map<string, AudioBuffer>`.
2. On `playTagalogLine(text, voice, ...)`, check for a matching loaded clip buffer first; if present, play it through `sfxGain` (plus bandpass filter for `radio`).
3. If the clip fails to load or is missing, keep falling back cleanly to `window.speechSynthesis`.
