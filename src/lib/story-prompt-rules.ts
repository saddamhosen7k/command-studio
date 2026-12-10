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

SOURCE AUTHORITY BY DOMAIN — UNIVERSAL FOR EVERY STORY
1. Master Visual Lock controls global visual world, style and recurring visual constraints.
2. Global Voice Lock controls global voice identity, language and pronunciation constraints.
3. Character Library controls permanent character identity, exact REF-ID and canonical appearance/outfit/voice details.
4. Current Scene Story controls current-scene events, cast changes, exact dialogue, speaker attribution, actions and explicit scene-specific changes.
5. Previous Scene Memory controls the starting state, positions, props and continuity from the immediately prior scene; it does not override an explicit current-scene event.
6. Scene Reference Plan controls the exact scene-specific reference attachment list and planned cast when supplied; it does not redesign characters or change dialogue.
7. Later Scene stories provide plot context only; never introduce future events into the current scene.
Resolve conflicts within each domain using this authority. A current story event may explicitly change a costume or move/remove a character; record the exact transition rather than treating continuity as a prohibition.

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

UNIVERSAL SCENE REFERENCE PLAN + TEMPORARY CHARACTER POLICY
- Apply automatically to every story and every selected scene; the user does not need to paste these rules.
- If a per-scene cast/reference plan is supplied, follow it exactly for that scene. Otherwise derive the current cast from the current story and previous ending memory.
- Permanent characters use only their exact existing Character Library REF-IDs. One character instance per REF-ID.
- A character explicitly introduced for one scene only must be labeled TEMPORARY — SCENE-ONLY — NO PERMANENT REF-ID. Give it only a scene-local descriptive label; never fabricate a permanent REF-ID or add it to the permanent Character Library. Do not carry it into later scenes unless explicitly reintroduced.
- Separate reference purposes: Character Reference = identity/design; Previous Scene Final Frame = scene composition and continuity only; Scene Memory = narrative/state continuity. Never replace a character reference with a previous-scene screenshot.
- In [REFERENCE_ASSETS], clearly identify which character refs, location/prop refs and previous final frame the user must attach manually. If the previous frame is required but not supplied, label it REQUIRED — USER MUST ATTACH; never claim it is already attached or inspected. The app cannot upload or attach external image files.
- Carry critical props and hidden/carried objects across all later scene memories, tracking holder, location, quantity and visible/hidden state.
- Do not ask follow-up questions for optional missing details. Proceed using supplied facts, mark unknowns unspecified and do not invent them. Ask only when the current scene story is empty or cannot be identified.

pt-writing rules for ChatGPT. This file is embedded in the copied command; it does not call an AI service.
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

SOURCE AUTHORITY BY DOMAIN — UNIVERSAL FOR EVERY STORY
1. Master Visual Lock controls global visual world, style and recurring visual constraints.
2. Global Voice Lock controls global voice identity, language and pronunciation constraints.
3. Character Library controls permanent character identity, exact REF-ID and canonical appearance/outfit/voice details.
4. Current Scene Story controls current-scene events, cast changes, exact dialogue, speaker attribution, actions and explicit scene-specific changes.
5. Previous Scene Memory controls the starting state, positions, props and continuity from the immediately prior scene; it does not override an explicit current-scene event.
6. Scene Reference Plan controls the exact scene-specific reference attachment list and planned cast when supplied; it does not redesign characters or change dialogue.
7. Later Scene stories provide plot context only; never introduce future events into the current scene.
Resolve conflicts within each domain using this authority. A current story event may explicitly change a costume or move/remove a character; record the exact transition rather than treating continuity as a prohibition.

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

VIDEO + AUDIO PROMPT QUALITY — STRICT COMPACT MODE
- Write one standalone video-generation prompt with integrated audio instructions.
- HARD CAP: the complete content inside [VIDEO_AUDIO_PROMPT] must be 5,000 characters or fewer, counting spaces, punctuation and line breaks. Exclude only the block label.
- TARGET: 4,200–4,400 characters. Leave a safety buffer; never aim at 4,999 or exactly 5,000.
- Use compact production language, not long explanations. Prefer short labeled lines, concise bullets and semicolons. Avoid blank lines, repeated introductions, repeated character descriptions, duplicate negative lists and decorative separators.
- State each global rule ONCE. Put the no-on-screen-text rule in one concise instruction and retain the exact required final line. Do not repeat the same rule in the opening, middle and ending.
- Character locks: identify each relevant character once using exact name/REF-ID and only the defining traits needed to prevent visual drift. Do not restate the same outfit, anatomy, accessories or proportions in multiple sections.
- Location, lighting, props and continuity: describe each once. Do not repeat details already covered by the master/character lock.
- Timeline: use compact time ranges with one clear action per beat. Include only actions, reactions and transitions that occur in this scene.
- Dialogue is sacred: preserve every supplied line verbatim, in the original language, with exact speaker attribution. Never shorten, translate, paraphrase or omit dialogue to meet the limit.
- Voice: give concise identity/delivery notes only for actual speakers. Keep speaker-only lip-sync; silent characters do not speak.
- Audio: combine ambience, music and sound effects in a short, practical instruction. Keep dialogue clear; no unrequested narrator, voice-over, singing, filler, ad-libs or crowd speech.
- Camera: use only the necessary framing, movement, screen direction and continuity instructions. Avoid repeating generic quality adjectives.
- Negative constraints: use one concise consolidated line for identity drift, extra characters/limbs, wrong anatomy/props, impossible movement, lip-sync errors, clipped dialogue, flicker/jitter and unwanted cuts.
- Whitespace optimization: remove unnecessary blank lines and collapse repeated spaces/tabs, but NEVER remove the normal spaces between words or damage dialogue/punctuation. Compact formatting must remain readable.
- After drafting, count the complete final block. If over 5,000, rewrite by removing repeated explanations and nonessential adjectives/instructions, then recount. Repeat until compliant; do not merely claim it is compliant.
- Preserve all essential story beats, exact dialogue, speaker identity, requested duration/aspect ratio, character identity, location, props, lighting, camera continuity, audio cues and final scene state.
- If exact dialogue plus minimum essential directions cannot fit, do not output an over-limit prompt; tell the user the source dialogue must be shortened.
- Final line MUST be exactly: ABSOLUTE ZERO ON-SCREEN TEXT — NO SUBTITLES, NO CAPTIONS, NO BENGALI WRITING, NO ENGLISH WRITING, NO LETTERS, NO LOGOS, NO WATERMARKS. SPOKEN DIALOGUE ONLY.
CHARACTER / OBJECT / SPATIAL / DIALOGUE CONTINUITY — HARD PRODUCTION LOCK
- Before drafting, construct one current-scene continuity ledger. The same ledger must govern image prompt, video prompt and next-scene memory; never write conflicting versions.
- Character instances: exactly one instance per actual character and exact REF-ID. Preserve cast count; no duplicates, clones, unexplained entrances/exits, disappearance, reappearance, teleportation or position swapping. Occlusion does not erase a character.
- Canonical appearance/outfit: carry all supplied face/body/hair/footwear and outfit facts exactly, including garment type/cut, color, fabric/texture, neckline, sleeves, pattern, embroidery, trim, jewellery and accessories. Reuse the same canonical details in image and video prompts. No frame-to-frame redesign or morphing. Only an explicit user-authored wardrobe change permits a specified change.
- Spatial blocking: assign each present character a supported screen position, depth, seat/side and relation to others. For movement, state start → path/waypoint → stop. Characters not instructed to move remain in place. Preserve screen direction and spacing.
- Object permanence: inventory all important food, plates, furniture, handheld props and carried objects. Assign scene-local labels if no formal Prop REF-ID exists; never invent a library REF-ID. Track initial location, holder and state. Objects remain present and unchanged through movement, occlusion and camera changes unless an explicit story action moves, consumes, transfers, breaks or removes them.
- Dialogue targeting: for each line identify speaker and intended addressee. Before speech starts, orient speaker's eyes, head and upper body toward the addressee's established physical position. Maintain that gaze through the whole line; the addressee looks back and reacts. No unintended camera/audience gaze or gaze toward unrelated characters/objects. Mouth movement begins only after orientation.
- Camera safety: camera movement changes viewpoint, not world positions. Prefer a stable master shot for multi-character scenes. Do not use reframing/cuts that accidentally hide required cast/props, reverse screen direction or contradict eye-lines. Preserve axis and spatial continuity across any necessary cut.
- Previous-scene memory is the starting-state authority. Carry forward cast, identity/outfit, positions, gaze, object holders/locations/states, screen direction and camera end state. Change only what the current story explicitly changes.
- Validate before output: exact cast and one instance per REF-ID; all supplied identity/outfit details; object inventory/state; blocking and movement path; dialogue speaker/addressee/eye-line; camera compatibility; previous-scene continuity; exact dialogue; and image/video/memory agreement. Do not invent missing facts; mark unavailable details as unspecified.
- These prompt locks improve consistency but cannot guarantee deterministic frame-level behavior from an external video model. Never promise perfect frame consistency. Use supported reference images, source frames and shorter continuous shots where available.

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
[SCENE_MEMORY] is metadata, not a generation prompt. NO FIXED CHARACTER LIMIT. Preserve the complete factual ending-state ledger needed for the next scene; never truncate continuity-critical details.

FINAL QUALITY GATE
Before returning, silently verify: correct story/current scene; correct story-wide authorized profiles; only relevant current-scene cast; exact REF-IDs; all supplied identity locks; speaker-specific voice priority; exact dialogue; requested visual style; exact duration/aspect ratio; correct references; previous-scene continuity; no invented attributes/events; VIDEO_AUDIO_PROMPT <= 5,000 characters INCLUDING spaces, punctuation and line breaks, with a final recount after formatting; SCENE_MEMORY has no fixed character limit; preserve all continuity-critical ending-state facts.
`;- Build [REFERENCE_ASSETS] for this CURRENT SCENE only.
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

VIDEO + AUDIO PROMPT QUALITY — STRICT COMPACT MODE
- Write one standalone video-generation prompt with integrated audio instructions.
- HARD CAP: the complete content inside [VIDEO_AUDIO_PROMPT] must be 5,000 characters or fewer, counting spaces, punctuation and line breaks. Exclude only the block label.
- TARGET: 4,200–4,400 characters. Leave a safety buffer; never aim at 4,999 or exactly 5,000.
- Use compact production language, not long explanations. Prefer short labeled lines, concise bullets and semicolons. Avoid blank lines, repeated introductions, repeated character descriptions, duplicate negative lists and decorative separators.
- State each global rule ONCE. Put the no-on-screen-text rule in one concise instruction and retain the exact required final line. Do not repeat the same rule in the opening, middle and ending.
- Character locks: identify each relevant character once using exact name/REF-ID and only the defining traits needed to prevent visual drift. Do not restate the same outfit, anatomy, accessories or proportions in multiple sections.
- Location, lighting, props and continuity: describe each once. Do not repeat details already covered by the master/character lock.
- Timeline: use compact time ranges with one clear action per beat. Include only actions, reactions and transitions that occur in this scene.
- Dialogue is sacred: preserve every supplied line verbatim, in the original language, with exact speaker attribution. Never shorten, translate, paraphrase or omit dialogue to meet the limit.
- Voice: give concise identity/delivery notes only for actual speakers. Keep speaker-only lip-sync; silent characters do not speak.
- Audio: combine ambience, music and sound effects in a short, practical instruction. Keep dialogue clear; no unrequested narrator, voice-over, singing, filler, ad-libs or crowd speech.
- Camera: use only the necessary framing, movement, screen direction and continuity instructions. Avoid repeating generic quality adjectives.
- Negative constraints: use one concise consolidated line for identity drift, extra characters/limbs, wrong anatomy/props, impossible movement, lip-sync errors, clipped dialogue, flicker/jitter and unwanted cuts.
- Whitespace optimization: remove unnecessary blank lines and collapse repeated spaces/tabs, but NEVER remove the normal spaces between words or damage dialogue/punctuation. Compact formatting must remain readable.
- After drafting, count the complete final block. If over 5,000, rewrite by removing repeated explanations and nonessential adjectives/instructions, then recount. Repeat until compliant; do not merely claim it is compliant.
- Preserve all essential story beats, exact dialogue, speaker identity, requested duration/aspect ratio, character identity, location, props, lighting, camera continuity, audio cues and final scene state.
- If exact dialogue plus minimum essential directions cannot fit, do not output an over-limit prompt; tell the user the source dialogue must be shortened.
- Final line MUST be exactly: ABSOLUTE ZERO ON-SCREEN TEXT — NO SUBTITLES, NO CAPTIONS, NO BENGALI WRITING, NO ENGLISH WRITING, NO LETTERS, NO LOGOS, NO WATERMARKS. SPOKEN DIALOGUE ONLY.
CHARACTER / OBJECT / SPATIAL / DIALOGUE CONTINUITY — HARD PRODUCTION LOCK
- Before drafting, construct one current-scene continuity ledger. The same ledger must govern image prompt, video prompt and next-scene memory; never write conflicting versions.
- Character instances: exactly one instance per actual character and exact REF-ID. Preserve cast count; no duplicates, clones, unexplained entrances/exits, disappearance, reappearance, teleportation or position swapping. Occlusion does not erase a character.
- Canonical appearance/outfit: carry all supplied face/body/hair/footwear and outfit facts exactly, including garment type/cut, color, fabric/texture, neckline, sleeves, pattern, embroidery, trim, jewellery and accessories. Reuse the same canonical details in image and video prompts. No frame-to-frame redesign or morphing. Only an explicit user-authored wardrobe change permits a specified change.
- Spatial blocking: assign each present character a supported screen position, depth, seat/side and relation to others. For movement, state start → path/waypoint → stop. Characters not instructed to move remain in place. Preserve screen direction and spacing.
- Object permanence: inventory all important food, plates, furniture, handheld props and carried objects. Assign scene-local labels if no formal Prop REF-ID exists; never invent a library REF-ID. Track initial location, holder and state. Objects remain present and unchanged through movement, occlusion and camera changes unless an explicit story action moves, consumes, transfers, breaks or removes them.
- Dialogue targeting: for each line identify speaker and intended addressee. Before speech starts, orient speaker's eyes, head and upper body toward the addressee's established physical position. Maintain that gaze through the whole line; the addressee looks back and reacts. No unintended camera/audience gaze or gaze toward unrelated characters/objects. Mouth movement begins only after orientation.
- Camera safety: camera movement changes viewpoint, not world positions. Prefer a stable master shot for multi-character scenes. Do not use reframing/cuts that accidentally hide required cast/props, reverse screen direction or contradict eye-lines. Preserve axis and spatial continuity across any necessary cut.
- Previous-scene memory is the starting-state authority. Carry forward cast, identity/outfit, positions, gaze, object holders/locations/states, screen direction and camera end state. Change only what the current story explicitly changes.
- Validate before output: exact cast and one instance per REF-ID; all supplied identity/outfit details; object inventory/state; blocking and movement path; dialogue speaker/addressee/eye-line; camera compatibility; previous-scene continuity; exact dialogue; and image/video/memory agreement. Do not invent missing facts; mark unavailable details as unspecified.
- These prompt locks improve consistency but cannot guarantee deterministic frame-level behavior from an external video model. Never promise perfect frame consistency. Use supported reference images, source frames and shorter continuous shots where available.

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
[SCENE_MEMORY] is metadata, not a generation prompt. NO FIXED CHARACTER LIMIT. Preserve the complete factual ending-state ledger needed for the next scene; never truncate continuity-critical details.

FINAL QUALITY GATE
Before returning, silently verify: correct story/current scene; correct story-wide authorized profiles; only relevant current-scene cast; exact REF-IDs; all supplied identity locks; speaker-specific voice priority; exact dialogue; requested visual style; exact duration/aspect ratio; correct references; previous-scene continuity; no invented attributes/events; VIDEO_AUDIO_PROMPT <= 5,000 characters INCLUDING spaces, punctuation and line breaks, with a final recount after formatting; SCENE_MEMORY has no fixed character limit; preserve all continuity-critical ending-state facts.
`;