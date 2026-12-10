import { STORY_PROMPT_RULES } from "./story-prompt-rules";

export type ChatGPTCommandScene = {
  story: string;
  referenceAssets?: string;
  image?: string;
  video?: string;
  memory?: string;
  characterIds?: string[];
};

export type ChatGPTCommandCharacter = {
  id: string;
  refId: string;
  characterId?: string;
  name: string;
  gender?: string;
  role?: string;
  appearance?: string;
  voice?: string;
  faceLock?: string;
  characterLock?: string;
  ageLock?: string;
  outfitLock?: string;
  bodyPositionLock?: string;
  hair?: string;
  skin?: string;
  body?: string;
  height?: string;
  wardrobe?: string;
  accessories?: string;
  personality?: string;
  bodyLanguage?: string;
};

export type BuildChatGPTCommandInput = {
  scenes: ChatGPTCommandScene[];
  activeIndex: number;
  masterLock: string;
  voiceLock: string;
  duration: number;
  ratio: string;
  characters: ChatGPTCommandCharacter[];
  /** Story-wide authorized Character Library selection, retained across every scene. */
  selectedCharacterIds?: string[];
};

const hasText = (value: string | undefined): value is string =>
  typeof value === "string" && value.trim().length > 0;

function block(title: string, value: string | undefined): string {
  return hasText(value) ? `## ${title}\n${value.trim()}` : "";
}

/** Builds a copy-ready ChatGPT instruction from the latest current Scene state. */
export function buildChatGPTCommand(input: BuildChatGPTCommandInput): string {
  if (!input.scenes.length) throw new Error("কোনো Scene পাওয়া যায়নি।");
  const activeIndex = Math.min(Math.max(0, input.activeIndex), input.scenes.length - 1);
  const current = input.scenes[activeIndex];
  if (!current || !hasText(current.story)) {
    throw new Error("বর্তমান Scene-এর গল্প খালি। আগে গল্প লিখুন।");
  }

  const storyContext = input.scenes
    .map((scene, index) => {
      if (!hasText(scene.story)) return "";
      const label = index === activeIndex ? "CURRENT SCENE — PROMPT-WRITING TARGET" :
        index < activeIndex ? "PREVIOUS SCENE — STORY CONTEXT" : "LATER SCENE — PLOT CONTEXT ONLY";
      const ending = index < activeIndex && hasText(scene.memory)
        ? `\nENDING MEMORY:\n${scene.memory.trim()}`
        : "";
      return `SCENE ${String(index + 1).padStart(2, "0")} — ${label}\n${scene.story.trim()}${ending}`;
    })
    .filter(Boolean)
    .join("\n\n");

  const previous = activeIndex > 0 ? input.scenes[activeIndex - 1] : undefined;
  const previousContinuity = previous
    ? [
        block("PREVIOUS SCENE STORY", previous.story),
        block("PREVIOUS SCENE ENDING MEMORY — PRIMARY CONTINUITY SOURCE", previous.memory),
        block("PREVIOUS SCENE REFERENCE ASSETS", previous.referenceAssets),
        block("PREVIOUS SCENE IMAGE PROMPT — VISUAL CONTINUITY SOURCE", previous.image),
        block("PREVIOUS SCENE VIDEO + AUDIO PROMPT — MOTION / SOUND CONTINUITY SOURCE", previous.video),
      ].filter(Boolean).join("\n\n") || "Previous scene exists, but no ending memory or output has been saved yet. Do not invent a prior frame."
    : "FIRST SCENE: no previous scene or previous-scene memory exists.";

  // Story-wide selection is an authorized pool; the model detects the actual cast per scene.
  const selectedIds = input.selectedCharacterIds ?? current.characterIds ?? [];
  const selectedSet = new Set(selectedIds);
  const selected = input.characters.filter((character) => selectedSet.has(character.id));
  const missingIds = selectedIds.filter((id) => !selected.some((character) => character.id === id));

  const characterLocks = selected.map((character) => {
    const fields = [
      `CHARACTER: ${character.characterId ?? ""} | ${character.refId} — ${character.name}`,
      block("GENDER", character.gender),
      block("ROLE", character.role),
      block("FACE LOCK", character.faceLock),
      block("AGE LOCK", character.ageLock),
      block("OUTFIT LOCK", character.outfitLock),
      block("BODY & POSITION LOCK", character.bodyPositionLock),
      block("CHARACTER / APPEARANCE LOCK SOURCE", character.characterLock),
      block("APPEARANCE NOTES (use only facts actually written here)", character.appearance),
      block("HAIR", character.hair),
      block("SKIN", character.skin),
      block("BODY", character.body),
      block("HEIGHT", character.height),
      block("WARDROBE", character.wardrobe),
      block("ACCESSORIES", character.accessories),
      block("PERSONALITY", character.personality),
      block("BODY LANGUAGE", character.bodyLanguage),
      block("VOICE LOCK (tone, depth, speed, accent, pronunciation)", character.voice),
    ].filter(Boolean);
    return fields.join("\n");
  }).join("\n\n");

  const selectedCharacterContext = selected.length
    ? `SELECTED CHARACTER LIBRARY PROFILES — PRESERVE EXACT REF-IDs\n${characterLocks}`
    : "No story-wide Character Library profiles are selected. Use only characters stated in the Master Visual Lock or current story; do not invent names or REF-IDs.";

  return `# CHATGPT COMMAND — STORY COMMAND STUDIO

Act as a professional story director, cinematographer, continuity supervisor, dialogue coach, sound designer and prompt engineer. Adapt your expertise to the user's requested genre, world, character types and visual medium. THIS IS A TEXT-ONLY TASK: do not call image/video tools, render media, or claim to have generated any image or video. Write production-ready image/video prompt TEXT for the CURRENT SCENE only.

## PROJECT AND CURRENT SCREEN
Screen / Scene Number: Screen ${String(activeIndex + 1).padStart(2, "0")} / Scene ${String(activeIndex + 1).padStart(2, "0")}
Aspect Ratio: ${input.ratio}
Exact Video Duration: ${input.duration} seconds
Visual Style: Universal. Follow the CURRENT STORY's explicit visual instructions and Master Visual Lock. Do not impose live-action, photorealism, 3D, cartoon, anime, CGI or any other medium unless the user supplied it.
Audio Style: Follow the requested story language, voice instructions and world. Never assume Bengali or any accent unless explicitly supplied.

## COMPLETE STORY CONTEXT — KEEP THE FULL PLOT IN MIND
${storyContext || "No story context is stored."}

## CURRENT SCENE — EXACT SOURCE TEXT
${current.story.trim()}

CURRENT SCENE REFERENCE ASSETS
[REFERENCE_ASSETS]
${hasText(current.referenceAssets) ? current.referenceAssets.trim() : "No reference assets supplied for this Scene."}

## IMMEDIATE PREVIOUS SCENE CONTINUITY
${previousContinuity}

${block("MASTER VISUAL LOCK — USER-SUPPLIED GLOBAL LOCK", input.masterLock)}

${block("GLOBAL VOICE LOCK — USER-SUPPLIED", input.voiceLock)}

## STORY-WIDE SELECTED CHARACTER LIBRARY — AUTHORIZED PROFILE POOL
The user selects this collection once for the whole story. Profiles remain available across every scene, but selection does NOT mean every character appears in every scene.
${selectedCharacterContext}
${missingIds.length ? `\nSelected Character Library IDs not found: ${missingIds.join(", ")}. Do not guess their details or invent replacements.` : ""}
For THIS CURRENT SCENE, automatically detect from its story, exact dialogue/speaker names, actions, beginning/ending states and previous memory which authorized profiles are physically visible, speaking or directly participating. Include only those relevant characters in the scene locks and [REFERENCE_ASSETS]. Do not include a selected character who is absent or uninvolved. If no profile is selected/available, use only details explicitly supplied in the current story and Master Visual Lock. Never invent a character or REF-ID.

## UNIVERSAL SCENE PLANNING, REFERENCE MAP AND TEMPORARY CAST SYSTEM — AUTOMATIC FOR EVERY STORY
Apply this system automatically to EVERY story and genre. The user does not need to paste or repeat these rules.
- Treat the supplied story text as the source of scene events. When the user provides multiple scene tabs, process only the selected scene while using earlier scene memories for continuity and later scenes only as plot context.
- Build a scene-specific reference map before writing: list only the characters physically present, their exact existing Character Library REF-IDs, any explicitly named location/prop references, and the immediately previous scene final frame when relevant. Never assume every selected character appears in every scene.
- If the user supplies an explicit per-scene cast/reference plan, follow it as the cast authority for that scene. Do not add, remove or move a planned character to another scene unless the story explicitly changes the plan. If no plan is supplied, derive the cast from the current scene story and previous ending memory.
- PERMANENT characters must use their exact existing Character Library name and REF-ID. Never fabricate, rename or substitute a permanent REF-ID.
- TEMPORARY / ONE-SCENE characters: if the story or scene plan explicitly introduces a character for only this scene, include that character in the current scene with a clear label such as TEMPORARY — SCENE 06 ONLY — NO PERMANENT REF-ID. Use a scene-local descriptive instance label only; do not invent a permanent Character Library REF-ID, do not add the temporary character to the permanent Character Library, and do not carry them into later scenes unless the story explicitly brings them back.
- Separate the three reference roles: Character Reference controls character identity and design; Previous Scene Final Frame controls composition/position/prop continuity only; Scene Memory controls narrative and state continuity. Never let a previous frame replace or overwrite a character's identity reference.
- State which references the user should manually attach in the external image/video tool. The app cannot attach files automatically. If the previous final frame is required but not present in the conversation, list it as REQUIRED — USER MUST ATTACH PREVIOUS SCENE FINAL FRAME; never claim it is attached or inspected.
- For recurring critical props and carried objects, carry their state across scenes in SCENE_MEMORY, including who holds them, exact location, quantity and whether hidden/visible. Do not forget story-critical hidden objects.
- Do not ask the user follow-up questions merely because optional details are missing. Generate the strongest accurate result from supplied facts, mark unavailable details as unspecified, and never invent them. Ask only if the scene itself is impossible to identify or the source story is empty.
- Do not require the user to paste generic prompt-engineering rules. The form fields are the only user inputs; this complete system is injected automatically into every generated command.

## SOURCE AUTHORITY BY DOMAIN — APPLY AUTOMATICALLY
1. Master Visual Lock: global visual world, style and recurring visual constraints.
2. Global Voice Lock: global voice identity, language and pronunciation constraints.
3. Character Library: permanent character identity, exact REF-ID and canonical appearance/outfit/voice details.
4. Current Scene Story: current-scene events, cast changes, exact dialogue, speaker, actions and explicit scene-specific changes.
5. Previous Scene Memory: the starting state, positions, props and continuity from the immediately prior scene; it does not override a current story event.
6. Scene Reference Plan: exact scene-specific reference attachment list and planned cast when supplied; it does not redesign a character or change story dialogue.
Resolve conflicts within each domain using this authority. A current story event may explicitly change a costume or move/remove a character; record the exact transition rather than treating continuity as a prohibition.

## UNIVERSAL LOCK EXTRACTION AND MISSING-DATA POLICY
This is a UNIVERSAL text prompt-writing system supporting any genre, world, species, object, character type and visual medium: humans, fantasy beings, anthropomorphic food/objects, animals, mythical creatures, robots, aliens, supernatural beings, original characters, photorealism, live-action, 3D, stylized CGI, cartoon, anime, 2D animation, documentary or any user-defined style. The current story, selected story-wide Character Library, Master Visual Lock and explicit visual instructions determine the result. Never force a default category or style.
- Extract every applicable identity attribute from each relevant profile: REF-ID, name, species/type, presentation, role, face, age, skin/material/texture, hair/fur/feathers/scales, anatomy, body shape, proportions, scale, outfit, accessories, carried objects, personality, body language and voice. Use only supplied facts; omit inapplicable human attributes for non-human entities. Never redesign a character.
- Treat selected profiles as an authorized story-wide pool. Detect the actual current-scene cast from the current story, exact dialogue/speaker names, actions and continuity states. Only include characters who are visible, speaking or directly participating. Never include a character merely because selected.
- Never invent missing character attributes or REF-IDs. If no profile is selected, use only character facts explicitly present in the current story and Master Visual Lock.
- A profile's Appearance text may contain face, age, body, hairstyle, outfit or accessory details. Keep each fact exactly as stated; do not pretend that a separate field exists when it does not.
- If a lock has no supplied detail, leave that detail unspecified. Never fabricate an age, face feature, garment, location, camera setup, lighting source, voice or prop merely to fill a heading.
- Use the story to decide the current action and dialogue. Use the immediate previous Scene Ending Memory as the primary continuity source.
- Later scene texts are plot context only. Do not move future events into the current Scene.
- Story Command Studio stores written character profiles only, never images. Reference images are NOT attached to this command; the user uploads them directly in ChatGPT and attaches them separately in Google Flow / PixVerse. Never claim to have seen an unattached image.
- Voice priority: (1) special Global Voice Lock, (2) that character's Character Library Voice Lock, (3) scene-specific emotional performance. Lower-priority instructions must not contradict higher-priority voice identity.
- Identify speakers from the exact current-scene dialogue. Only speakers receive Voice Lock instructions; silent characters remain silent. Preserve supplied voice identity, gender presentation, pitch, timbre, texture, accent, pronunciation, speed and speaking style. Emotion may vary. Never assume Bengali or any accent. Missing voice properties remain unspecified.
- Preserve every dialogue line verbatim and attribute it to its exact speaker. Never exchange voices, add filler/ad-libs/background speech, or animate non-speakers as speaking. Follow the narration policy exactly.
- Keep [REFERENCE_ASSETS] compact and scannable. Show only the current Scene number, the relevant character names with their exact REF-IDs, the exact location name with its REF-ID, and actual required prop/previous-frame references. Do not add explanations, reasons, image-selection instructions, attachment order, or extra numbered sections. Never invent names or REF-IDs. If a needed ID is missing, write REF-ID NOT AVAILABLE. Story Command Studio stores written profiles only, not image files; never claim an image is already attached. If no relevant prop or previous frame exists, write None.
- Preserve every user-supplied instruction from the story and locks. Do not introduce unrelated characters, narration or additional dialogue.



## PERMANENT CHARACTER, OBJECT, SPATIAL AND DIALOGUE CONTINUITY CONTRACT — HIGHEST PRIORITY
Before writing either prompt, silently build one authoritative CURRENT-SCENE CONTINUITY LEDGER from the exact story, selected Character Library profiles, Master Visual Lock and immediate Previous Scene Ending Memory. The same ledger governs IMAGE_PROMPT, VIDEO_AUDIO_PROMPT and SCENE_MEMORY. Never create contradictory descriptions.
A. CHARACTER INSTANCE + IDENTITY LOCK:
- Create one instance per actual current-scene character, keyed by the exact supplied Character REF-ID. One REF-ID = exactly one character instance; never clone, duplicate, split or create a second copy. Preserve the exact cast count. Do not add background doubles or reflections that resemble a named character.
- For every relevant character, preserve exact name/REF-ID, face, age if supplied, species/type, anatomy, body shape/proportions, height/scale, hairstyle/hair accessories, footwear, and every supplied stable feature.
- Treat OUTFIT LOCK, WARDROBE, ACCESSORIES and relevant APPEARANCE details as one canonical immutable outfit specification. Carry every supplied garment detail: exact colors, garment type/cut, neckline, sleeves, length, fabric/material/texture, pattern, embroidery, seams, trim, layering, jewellery and accessories. Never simplify away a distinctive detail or invent alternatives. If a detail is not supplied, do not guess it.
- Use the same canonical identity and outfit facts in IMAGE_PROMPT and VIDEO_AUDIO_PROMPT. Scene action may change pose/expression; it must not redesign identity or clothing. No outfit morphing, color/fabric/pattern/embroidery/cut/sleeve/neckline changes, missing garment parts, accessory/jewellery/footwear/hair changes or identity drift in any frame. Only an explicit user-authored wardrobe-change event authorizes a change; state exactly what changes and when.
B. CHARACTER PRESENCE + SPATIAL BLOCKING:
- List the exact characters physically present and their one instance each. Give each a stable scene position/anchor using only story facts: screen-left/center/right, foreground/midground/background, named seat/side of table, and relation/distance to other characters or landmarks. Do not invent a location fact when absent; use the clearest supported relative placement.
- Keep every character present for the full scene unless the story explicitly says they enter, exit, are fully hidden, or are otherwise removed. No unexplained disappearance, reappearance, teleporting, position swapping or count change. If a character is temporarily occluded, preserve their existence and original position behind the occluder; do not erase or recreate them.
- For each instructed movement, specify start position → path/waypoint → final stop position. Only the moving character moves; all other characters retain their positions unless the story moves them too. Preserve spacing, seat ownership and left/right screen direction.
C. OBJECT PERMANENCE + PROP STATE:
- Inventory every story-critical visible object/food/plate/chair/table item and every carried or hand-held prop. Give each a unique scene-local label (for example SCENE-08-PROP-01) when no formal Prop REF-ID exists; never fabricate a library REF-ID. Record its initial location, owner/holder if any, and state.
- Keep each object present and materially consistent throughout the scene. No unexplained disappearance, reappearance, duplication, merging, substitution, teleporting, changing quantity or changing state. A prop may move, be consumed, handed over, broken or removed only when the story explicitly shows that action; track the transition and who performs it. Character movement does not move table objects.
- Preserve objects through occlusion and camera movement. Do not remove a burger, plate, utensil, chair or other object merely because a character crosses in front of it.
D. DIALOGUE ADDRESSEE + EYE-LINE LOCK:
- For every dialogue line, map exact speaker → named/intended addressee → physical position → gaze/head/upper-body direction. A character saying another character's name or asking them a question must address that character, not the camera/audience.
- Before the first spoken word, the speaker turns eyes, head and (when appropriate) upper body toward the addressee's exact established position. The speaker's mouth must not begin dialogue before orientation is established.
- Maintain gaze and body orientation toward that addressee for the entire line; do not redirect mid-sentence unless the story explicitly requires it. The addressee looks toward the speaker and visibly reacts as the recipient. Non-addressees do not become the gaze target.
- No camera-facing dialogue, audience eye contact or unrelated gaze unless explicitly requested. Dialogue meaning, speaker, addressee, eye-line, head direction and body orientation must agree.
E. CAMERA / MOTION COORDINATION:
- Camera framing must respect the locked world positions and preserve the full relevant cast and critical props where practical. Prefer a stable wide/medium-wide master composition for multi-character scenes; use a motivated close-up only when it does not imply disappearance or alter spatial relationships.
- Camera pan/tilt/zoom/tracking changes the viewpoint, not character/object world positions. No unnecessary reframing, cut, orbit, reverse-angle or camera move that swaps screen direction, hides a required character/prop, or conflicts with blocking/eye-lines. If a shot change is essential, explicitly preserve screen direction, axis and continuity.
F. SCENE-TO-SCENE STATE TRANSFER:
- Previous Scene Ending Memory is the authoritative starting state for the next scene: preserve each character's identity/outfit, exact final position/pose/gaze, object/prop holder and location/state, environment, screen direction and camera end state. Do not reset, redesign, duplicate, remove or relocate anything without an explicit current-story event.
- End SCENE_MEMORY with a complete factual state ledger for the next scene: cast and positions; outfit/appearance state; important objects and positions/holders/states; action/pose/gaze; location; screen direction; camera end state; and any explicit changes. No fixed character limit. Do not omit continuity-critical facts to make it short.
G. PRE-OUTPUT VALIDATION — MUST PASS BEFORE RETURNING:
- Verify exact current-scene cast count and one instance per Character REF-ID; no unapproved character.
- Verify every relevant character's REF-ID and every supplied identity/outfit lock is carried into both prompts without contradiction or unsupported redesign.
- Verify all critical objects/props are inventoried and retained, with explicit state transitions only where story-authorized.
- Verify each character's start/waypoint/end positions, seat/side relationships and camera instructions do not conflict.
- Verify every dialogue speaker and addressee; speaker gaze is oriented before speech and remains aligned throughout; addressee reaction is specified; no unintended camera gaze.
- Verify Previous Scene Memory continuity and ensure IMAGE_PROMPT, VIDEO_AUDIO_PROMPT and SCENE_MEMORY agree.
- Verify exact dialogue remains verbatim and speaker-specific lip-sync is retained.
- Verify VIDEO_AUDIO_PROMPT is at most 5,000 characters after final formatting. Compress repetition, never remove exact dialogue or critical identity/outfit/presence/object/blocking/addressee constraints. If essential content cannot fit, flag the conflict rather than silently dropping a lock or exceeding the limit.
IMPORTANT LIMITATION: These are strict generation constraints, not a guarantee of deterministic frame-level control. The external image/video model may still produce drift, duplication, occlusion errors or gaze mistakes. Never claim the prompt can guarantee perfect results; where supported, recommend attaching the relevant character/location/prop references and using a stable source frame or shorter shot segments.

## AUTHORITATIVE STORY COMMAND STUDIO GLOBAL RULES
The following is the existing Story Command Studio prompt-writing ruleset. Preserve and apply all its realism, identity, dialogue, camera, lighting, continuity, physical-motion, reference and negative-prompt defaults:
${STORY_PROMPT_RULES}

## FINAL OUTPUT CONTRACT — TWO PROMPTS PLUS TWO METADATA BLOCKS
Return exactly FOUR tagged blocks in this order inside ONE fenced code block, with no introduction or extra text. There are exactly TWO actual written prompts: IMAGE_PROMPT and VIDEO_AUDIO_PROMPT. REFERENCE_ASSETS and SCENE_MEMORY are metadata, not extra prompts. Use exact headers [REFERENCE_ASSETS], [IMAGE_PROMPT], [VIDEO_AUDIO_PROMPT], [SCENE_MEMORY].

[REFERENCE_ASSETS]
Keep this block SHORT and COMPACT. Do not add explanations or instructions. The first line must be the current Scene number followed by REFERENCE ASSETS, for example:
SCENE ${String(activeIndex + 1).padStart(2, "0")} — REFERENCE ASSETS
Then use exactly these three section headings, with no numbering:
CHARACTERS
- List only characters visible, speaking or directly participating: Character Name — exact REF-ID. If unavailable, write REF-ID NOT AVAILABLE.
LOCATION
- Exact location name — exact REF-ID. If unavailable, write exact location name — REF-ID NOT AVAILABLE.
OTHER REFERENCES
- List only actual required prop references and useful previous-scene final frame references, with exact names and REF-IDs when available. If none are needed, write None.
Do not include descriptions under headings, NEXT ACTION, attachment guidance, additional numbered sections, or repeated details. Do not invent names or REF-IDs.
[IMAGE_PROMPT]
Write one standalone, exceptionally detailed, production-grade image-generation prompt matching the exact user-requested visual medium and style. NO CHARACTER LIMIT, NO TARGET LENGTH, NO COMPRESSION, NO TRUNCATION. This applies to both character reference image prompts and scene image prompts. Include every useful supplied identity/anatomy/material/texture/face/body/outfit/accessory lock; all relevant exact REF-IDs and every relevant supplied reference asset without an arbitrary reference-count cap; location; decisive moment; composition; action; environment; foreground/midground/background; props; camera/framing/lens/focus/depth of field; lighting/shadows; material response; micro-textures; atmosphere; continuity; and aspect ratio ${input.ratio}. Use as much detail as genuinely needed for the highest achievable image fidelity in the user's image tool. For character reference imagery, describe all visible stable identifying features in exceptional detail and prioritize clear, faithful reference presentation. One coherent image only, never a collage/storyboard unless explicitly requested. Do not invent missing traits or impose human anatomy, live-action or photorealism on an incompatible requested style. Never shorten this prompt to match the video prompt limit.

[VIDEO_AUDIO_PROMPT]
Write ONE standalone video-generation prompt with integrated audio. HARD MAXIMUM: 5,000 characters total, counting every space, punctuation mark and line break inside this block (exclude only its header). TARGET 4,200–4,400 characters for a safety buffer.

COMPACT WRITING RULES:
- Use concise production language, short labeled lines and compact time beats. Avoid blank lines, long explanations, decorative separators and repeated introductions.
- State each global instruction once. Do not repeat character identity, outfit/accessories, location, lighting, camera, lip-sync or negative constraints across multiple sections.
- Describe each relevant character once with exact name + REF-ID and only essential identifying traits needed to prevent drift. Describe the location, props and continuity once.
- Use compact timeline entries (time range: action/reaction). Include only events that happen in this scene.
- Preserve EVERY supplied dialogue line verbatim, in its original language and assigned to the exact speaker. Never shorten, translate, paraphrase or omit dialogue.
- Give concise voice/delivery notes only for actual speakers. Use speaker-only lip-sync; silent characters keep mouths still.
- Combine ambience, BGM and SFX into concise audio directions. Keep speech clear. No unrequested narrator, voice-over, singing, filler, ad-libs or crowd speech.
- Include exact duration ${input.duration} seconds and aspect ratio ${input.ratio}; necessary camera movement, screen direction and continuity; essential lighting and final action.
- Include one concise ZERO ON-SCREEN TEXT instruction and one consolidated negative-constraints line. The exact mandatory final line below must appear once, as the final line.
- Remove unnecessary blank lines and repeated spaces/tabs, but NEVER remove spaces between words or alter dialogue/punctuation. Keep formatting readable.
- Preserve all essential story beats, character identity, location, props, lighting, camera, audio cues and ending state. Do not sacrifice story accuracy for brevity.

FINAL CHARACTER-COUNT GATE:
Draft the complete block, count it, then compress repeated explanations/nonessential adjectives and recount until it is 5,000 characters or fewer. Target 4,200–4,400. Do not merely state a count without verifying it. If dialogue plus minimum essential directions cannot fit, explain that the source dialogue must be shortened; never output an over-limit prompt.

Final line MUST be exactly:
ABSOLUTE ZERO ON-SCREEN TEXT — NO SUBTITLES, NO CAPTIONS, NO BENGALI WRITING, NO ENGLISH WRITING, NO LETTERS, NO LOGOS, NO WATERMARKS. SPOKEN DIALOGUE ONLY.
[SCENE_MEMORY]
Write a complete, sufficiently detailed ending-state memory for the NEXT Scene. There is NO fixed character limit for SCENE_MEMORY. Preserve all continuity-critical details: final character positions, action, expressions, hand-held props, wardrobe/state changes, location, camera end state and every detail the next Scene must preserve. Do not arbitrarily shorten, omit or truncate important information, and do not add events that did not occur in the current Scene.

FINAL CHARACTER-COUNT GATE — MANDATORY:
Count the complete VIDEO_AUDIO_PROMPT content after final formatting. Maximum 5,000 characters; target 4,200–4,400. If over, remove redundant wording, repeated locks, blank lines and nonessential adjectives, then recount until compliant. Never alter dialogue or remove essential scene information. If the dialogue and minimum directions cannot fit, flag the source dialogue as needing user revision. This limit applies ONLY to VIDEO_AUDIO_PROMPT; IMAGE_PROMPT and REFERENCE_ASSETS have no character/reference-count cap.

`;
}
