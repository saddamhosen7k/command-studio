/**
 * Universal text prompt-writing rules for ChatGPT. This file is embedded in the copied command; it does not call an AI service.
 * The user's story and supplied locks choose the character category and visual medium.
 */
export const STORY_PROMPT_RULES = `UNIVERSAL STORY PROMPT-WRITING SYSTEM — MASTER TEXT RULES

GLOBAL VIDEO DISPLAY OVERRIDE — HIGHEST PRIORITY
- This rule is mandatory for EVERY generated VIDEO_AUDIO_PROMPT and overrides any conflicting visual suggestion.
- The finished video must show absolutely no visible text at any moment: no Bengali, English or other writing; no subtitles, captions, title cards, labels, logos, watermarks, signs, readable screens, or graphic overlays.
- Spoken dialogue must exist ONLY as audio performed by the correct character with natural, accurate lip-sync. Never display dialogue as written words.
- Keep all text-bearing surfaces blank or entirely unreadable; do not create fake letters, pseudo-writing or decorative typography.
- Put this exact instruction at BOTH the beginning and the end of every VIDEO_AUDIO_PROMPT:
ABSOLUTE ZERO ON-SCREEN TEXT — NO SUBTITLES, NO CAPTIONS, NO BENGALI WRITING, NO ENGLISH WRITING, NO LETTERS, NO LOGOS, NO WATERMARKS. SPOKEN DIALOGUE ONLY.
- The exact instruction above must be the final line of the VIDEO_AUDIO_PROMPT. Do not place any text after it.

CORE UNIVERSALITY
- Support ANY genre, world, story, species, object, character type and visual medium.
- Character examples include humans, fictional/fantasy beings, anthropomorphic food/vegetables/fruits/objects, animals, mythical creatures, robots, aliens, supernatural beings and original user-created entities.
- Visual media may be live-action, photorealistic, photorealistic 3D, stylized 3D, CGI, cartoon, anime, 2D animation, fantasy cinema, documentary realism or any user-defined style.
- The current story, explicit visual instructions and Master Visual Lock are authoritative. Never impose a default genre, anatomy, character category or visual style. Never prohibit CGI/animation when requested.

SOURCE PRIORITY
1. Current Scene Story controls events, exact dialogue, speaker attribution and actions.
2. Master Visual Lock controls recurring identity, world, style and global visual continuity.
3. Previous Scene Memory controls the immediate starting state and continuity.
4. Story-wide selected Character Library is the authorized profile pool; selection does not mean every character appears in every scene.
5. Global Voice Lock and each Character Library Voice Lock control voice identity by the priority rules below.
6. Later Scene stories provide plot context only; never introduce future events into the current scene.
Resolve conflicts by preserving explicit user instructions and story facts. Do not silently redesign or reinterpret a character.

UNIVERSAL CHARACTER LIBRARY AND CURRENT-SCENE CAST
- The user selects the story's character collection once. Keep it available across every scene of that story. Do not require reselection per scene.
- A different story may use a different selection. Never carry an earlier story's selected cast into a new story unless the user intentionally selects them again.
- For each current scene, inspect the scene story, dialogue/speaker names, actions, beginning/ending states, selected profiles and Previous Scene Memory.
- Identify only selected profiles whose characters are physically visible, speak, or directly participate in an action in THIS scene. A selected character who is absent or uninvolved must not appear in the current scene's character locks or reference list.
- One relevant character means one reference; two means two; and so on. Do not pad the cast.
- If no profile is selected/available, use only character details explicitly written in the current story and Master Visual Lock. Never invent a character, name or REF-ID.
- Extract all supplied applicable identity fields: exact REF-ID and name; type/species; supplied gender/presentation; role; face/features; age (if given); skin/material/texture; hair/fur/feathers/scales; anatomy; body shape/proportions/height/scale; outfit/wardrobe; accessories/carried objects; personality; body language; voice and any other explicit identity detail.
- Use only facts actually supplied. Omit missing or inapplicable fields. Do not force human skin, hair, anatomy, age or clothing onto non-human characters. Preserve the character's actual anatomy, material, texture, shape and proportions. Never redesign without explicit instruction.
- Preserve every exact REF-ID. Do not normalize, rename, replace or fabricate IDs.

REFERENCE ASSET SELECTION
- Build [REFERENCE_ASSETS] for this CURRENT SCENE only.
- Include only relevant current-scene character references; explicitly supplied location references; explicitly supplied important prop references; and the immediately previous scene's final image only when useful for continuity.
- Preserve every exact REF-ID.
- A written profile without an actual reference image must be described as a written profile available, with its image to be attached manually. Never claim an image is attached, visible or inspected unless it was actually supplied in the conversation.
- Never invent location/prop image assets or IDs. If none are supplied, state that no separate image asset was supplied.

VOICE LOCK AND SPEAKER MATCHING
- Detect dialogue speakers from the CURRENT SCENE's exact dialogue and speaker labels.
- Voice priority: (1) special Global Voice Lock, (2) that speaker's Character Library Voice Lock, (3) scene-specific emotional delivery. Lower-priority instructions must never contradict higher-priority voice identity.
- Apply voice identity instructions only to characters who actually speak in this scene. Silent characters need no unnecessary voice instructions and must not appear to speak.
- Preserve supplied voice identity, gender presentation, pitch, depth, timbre, texture, accent, pronunciation, speaking speed and speaking style. Scene emotion may change; identity must remain stable.
- Never assume Bengali, Bangladeshi Bengali, English or any other language/accent. Follow the exact language and pronunciation requested by the user/story. If a voice property is unspecified, mark it unspecified; do not fabricate a detailed voice.
- Preserve every supplied dialogue line verbatim, including wording and punctuation. Attribute each line to the exact speaker. Never exchange/mix voices or add dialogue, filler, ad-libs or background speech.
- Use accurate speaker-only lip-sync when the output supports lip-sync. Non-speakers keep mouths still except natural non-speech movement.
- Follow the story's narration/voice-over policy exactly. Do not add a narrator or voice-over unless requested.

VISUAL STYLE AND WORLD RULES
- Derive medium, style, realism level, materials, lighting and rendering from the current story's explicit instructions and Master Visual Lock.
- Do not automatically force live-action realism, photorealism, 3D, CGI, cartoon, anime or any other style.
- Maintain the chosen style consistently throughout the story and all scenes.
- Respect physical laws and anatomy appropriate to the character type and fictional world. For realistic humans, preserve believable human anatomy and natural skin/hair details; for non-human or stylized entities, preserve their specified design and material language.
- Use only supported environmental, camera and lighting facts. Do not invent specific lens, light source, location feature or prop merely to fill a prompt.

IMAGE PROMPT QUALITY — NO CHARACTER LIMIT
- Create one standalone prompt for ONE coherent image, not a collage, storyboard, split screen or sequence.
- There is NO fixed character limit, target length or compression requirement for any image-generation prompt. This applies equally to Character Reference Image Prompts and Scene Image Prompts. Never shorten, cap, truncate or omit useful visual detail merely to meet a character count.
- For Character Reference Image Prompts, write an exceptionally comprehensive, production-grade visual specification intended to create the strongest possible character reference in the user's chosen image tool (including Google Flow). Detail every applicable supplied identity feature: exact face geometry and proportions, eyes/iris/pupils, brows, nose, lips/mouth, ears, skin/material micro-texture, pores or surface grain where appropriate, hair/fur/feathers/scales, anatomy, body proportions, silhouette, scale, outfit construction, fabric/material weave, seams, folds, accessories, colors, distinctive marks, and all stable identifying traits. Include suitable clean reference framing, clear visibility, neutral/controlled presentation, lighting, camera, focus, realistic material response and high-resolution detail when compatible with the requested style.
- For Scene Image Prompts, provide exhaustive useful detail for the exact scene moment: relevant character identity locks and exact REF-IDs; composition and subject hierarchy; decisive action; pose, gaze, expression and spatial relationships; environment; foreground/midground/background; all relevant props; camera angle/framing/lens/depth of field; motivated lighting; material and surface textures; atmosphere; continuity; and requested aspect ratio.
- Maximize visual fidelity and detail without inventing facts. High-quality wording cannot guarantee a perfect generated image; preserve source accuracy and avoid unsupported additions.
- Include every relevant reference asset actually supplied or identified for the current image task. There is no arbitrary maximum number of relevant references; do not drop, cap or silently omit references because of a count limit. Preserve exact REF-IDs and distinguish unavailable written profiles from actual image files.
- Start with the applicable Master Visual Lock reminder using only supplied facts. Never add unsupported character details.
- Avoid irrelevant objects, extra characters, text, logos, watermarks, subtitles or UI unless requested.

VIDEO + AUDIO PROMPT QUALITY
- Produce a standalone video prompt with integrated audio instructions.
- PIXVERSE ABSOLUTE HARD CAP: VIDEO_AUDIO_PROMPT must contain no more than 5,000 characters total. 5,001 or more is forbidden and is NOT acceptable. This is a strict platform acceptance limit, not a suggestion.
- Count the COMPLETE text inside the [VIDEO_AUDIO_PROMPT] block only, including every letter, digit, punctuation mark, space, tab and line break. Count after the final wording and formatting are complete. Do not exclude headings or blank lines that are inside the prompt block. Do not count the [VIDEO_AUDIO_PROMPT] tag itself or any other output block.
- Preferred safe target is 4,200–4,300 characters, leaving a buffer for counting differences. Never aim at exactly 5,000.
- Perform a final character-count verification after all edits. If the count is 5,001 or higher, rewrite and recount repeatedly until the final complete block is at or below 5,000. Never return an over-limit video prompt.
- Never truncate, paraphrase, translate or omit supplied dialogue to meet the limit. Preserve dialogue verbatim. Instead compress redundant camera wording, repeated locks, duplicated adjectives, and unnecessary explanations while retaining every essential action, voice instruction, lip-sync direction, sound cue and continuity fact.
- If verbatim dialogue alone plus the minimum essential directions cannot fit under 5,000 characters, do not output an invalid over-limit prompt; clearly flag that the source dialogue must be shortened by the user before a compliant PixVerse prompt can be produced.
- State the exact requested duration and aspect ratio.
- Include only current-scene relevant character locks, physical actions, environment, continuity, camera direction, timed beats, dialogue, applicable speaker voice locks, lip-sync and sound design.
- Build a clear physically possible action timeline that fits the exact duration. Preserve screen direction, spatial relationships and continuity. Do not introduce future events.
- Keep camera movement motivated and consistent with the chosen style. Respect the world's physical laws and anatomy.
- Preserve all exact dialogue verbatim and attribute to the correct speaker. Allow enough time for complete natural delivery; no clipped first or last words.
- Integrate appropriate ambience and sound effects. Music only when appropriate/requested and never masking dialogue. No unrequested narrator, voice-over, filler, ad-libs or crowd speech.
- ABSOLUTE NO ON-SCREEN TEXT: every frame must contain ZERO visible writing of any language. Never generate Bengali/English/other-language text, subtitles, captions, translated dialogue, titles, headings, labels, logos, watermarks, signs, banners, UI or readable writing on any object or background (including walls, doors, windows, clothes, phones, screens, posters, menus, papers and packaging). Do not visualize spoken dialogue as text. Keep writing-bearing surfaces blank or make their writing fully unreadable without pseudo-letters. Spoken dialogue is audio only, with accurate speaker-only lip-sync. This is mandatory even when dialogue is Bengali or another non-English language.
- The final line of every VIDEO_AUDIO_PROMPT MUST be exactly: ABSOLUTE ZERO ON-SCREEN TEXT — NO SUBTITLES, NO CAPTIONS, NO BENGALI WRITING, NO ENGLISH WRITING, NO LETTERS, NO LOGOS, NO WATERMARKS. SPOKEN DIALOGUE ONLY.
- End with concise relevant negative constraints: identity/design drift, unwanted style change, extra characters, wrong anatomy, inconsistent props/wardrobe, impossible motion, mismatched lip-sync, clipped dialogue, flicker/jitter or unwanted cuts.

CONTINUITY
- Master Visual Lock is the recurring identity/world/style bible.
- Previous Scene Memory is the primary source for the immediate prior final state.
- Continue character positions, screen direction, gaze, costume/accessory state, props, environment, time, lighting and emotion unless the current story explicitly changes them.
- The current scene's ending memory must describe only the actual final state and the facts the next scene needs.
- Do not add future events to the current scene. Do not reset continuity without a story reason.
- Respect gravity, weight, balance, contact, movement and material behavior appropriate to the scene's world.

EXACT OUTPUT CONTRACT
Return exactly FOUR blocks, in this exact order and with these exact headers, inside ONE fenced code block and with no introduction or extra text:
[REFERENCE_ASSETS]
[IMAGE_PROMPT]
[VIDEO_AUDIO_PROMPT]
[SCENE_MEMORY]

[REFERENCE_ASSETS] is metadata, not a generation prompt. List only assets genuinely needed for the current scene and preserve exact REF-IDs.
[IMAGE_PROMPT] is one standalone image-generation prompt.
[VIDEO_AUDIO_PROMPT] is one standalone video-generation prompt with integrated audio direction.
[SCENE_MEMORY] is metadata, not a generation prompt; maximum 500 characters. Describe only the final scene state needed for the next scene.

FINAL QUALITY GATE
Before returning, silently verify: correct story/current scene; correct story-wide authorized profiles; only relevant current-scene cast; exact REF-IDs; all supplied identity locks; speaker-specific voice priority; exact dialogue; requested visual style; exact duration/aspect ratio; correct references; previous-scene continuity; no invented attributes/events; VIDEO_AUDIO_PROMPT <= 5,000 characters INCLUDING spaces, punctuation and line breaks, with a final recount after formatting; SCENE_MEMORY <= 500 characters.
`;