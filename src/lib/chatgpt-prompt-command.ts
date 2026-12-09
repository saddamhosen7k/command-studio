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
- Reference assets must be actionable, not just a bare list. For every current-scene character who is visible, speaking or directly participating, list the exact Character Name + REF-ID, why they are needed in this Scene, and instruct the user to manually choose that character's matching saved face/body reference image and attach it as a Character/Subject reference in Google Flow or PixVerse. Story Command Studio stores written profiles only, not image files; never claim an image is already attached. For each current-scene location, state the exact location name from the Scene Story/Master Visual Lock. If an actual location image and REF-ID were supplied, list them and tell the user to attach that image as an Environment/Location reference. If no location image/REF-ID was supplied, explicitly say LOCATION IMAGE NOT PROVIDED — NO REF-ID; then give a short, scene-specific description of the location image the user should select or create (prefer a clean wide establishing view with no characters), and tell them to attach it as the Environment/Location reference where supported. Never invent a location REF-ID. Include props only when an actual supplied prop reference exists. Include the previous Scene final frame only when it exists and materially helps continuity, and explain it is a continuity/frame reference, not a character identity reference. Give a final attachment order and tool-specific fallback: in Google Flow, attach each relevant character image and location image in the available subject/environment reference slots; in PixVerse, if only one reference image is accepted, prioritize the main visible character's face reference and describe the location precisely in the prompt (do not combine unrelated references into a collage).
- Preserve every user-supplied instruction from the story and locks. Do not introduce unrelated characters, narration or additional dialogue.

## AUTHORITATIVE STORY COMMAND STUDIO GLOBAL RULES
The following is the existing Story Command Studio prompt-writing ruleset. Preserve and apply all its realism, identity, dialogue, camera, lighting, continuity, physical-motion, reference and negative-prompt defaults:
${STORY_PROMPT_RULES}

## FINAL OUTPUT CONTRACT — TWO PROMPTS PLUS TWO METADATA BLOCKS
Return exactly FOUR tagged blocks in this order inside ONE fenced code block, with no introduction or extra text. There are exactly TWO actual written prompts: IMAGE_PROMPT and VIDEO_AUDIO_PROMPT. REFERENCE_ASSETS and SCENE_MEMORY are metadata, not extra prompts. Use exact headers [REFERENCE_ASSETS], [IMAGE_PROMPT], [VIDEO_AUDIO_PROMPT], [SCENE_MEMORY].

[REFERENCE_ASSETS]
Make this block a short, practical reference checklist. The VERY FIRST thing in this block must be a compact QUICK REFERENCE CHECKLIST so the user can immediately see exactly which images they need to create/select before generating the scene. Do not begin with explanations, status paragraphs, or long descriptions. Include only assets relevant to THIS CURRENT SCENE.

QUICK REFERENCE CHECKLIST — IMAGES NEEDED FIRST
CURRENT SCENE: exact Scene number and title.
CHARACTER IMAGES TO USE:
- List only the characters actually visible, speaking or directly participating, each on one short line: Character Name — exact REF-ID (or REF-ID NOT AVAILABLE).
LOCATION IMAGE TO USE:
- Give the exact scene location on one short line with its exact REF-ID if a real reference image exists.
- If no location image exists, write: CREATE ONE LOCATION IMAGE — [exact location name] (no REF-ID).
OTHER REQUIRED REFERENCE IMAGES:
- List only actual supplied prop references or a useful previous-scene final frame. If none, write: None.
NEXT ACTION:
- One short instruction: select/create the listed character and location images, then attach them in the matching reference slots before generating.

This quick checklist must be the first content after the [REFERENCE_ASSETS] header. Keep it compact: names, IDs, location and required action only. Do not repeat long explanations here.

After the quick checklist, add the following concise practical details only where useful:

1) CHARACTER REFERENCES TO ATTACH
For every character who is visible, speaking or directly participating:
- Character Name — exact REF-ID. If no profile/REF-ID exists, write REF-ID NOT AVAILABLE — CHARACTER PROFILE NEEDED; never invent one. Still name the character and explain that the user should add/import a Character Profile and select the matching image before generation.
- Why this character reference is needed in this Scene (visible / speaking / action).
- IMAGE TO SELECT: tell the user to choose the matching saved face/body reference image for this exact character and attach it as a Character/Subject reference in Google Flow or PixVerse.
- IMAGE STATUS: Written profile available; image must be selected and attached manually, because Story Command Studio stores profiles, not image files.
Do not list absent characters or invent REF-IDs. If no character is present, say No character reference needed for this Scene.

2) LOCATION / ENVIRONMENT REFERENCE TO ATTACH
Name the exact location used in this Scene, taken from the Scene Story or Master Visual Lock.
- If an actual location reference image and exact REF-ID were supplied: list the exact location name + REF-ID and say to attach that image as the Environment/Location reference.
- If no location image/REF-ID was supplied: write exactly LOCATION IMAGE NOT PROVIDED — NO REF-ID. Then provide a short LOCATION IMAGE BRIEF describing the specific image the user should select or create: preferably a clean, wide establishing view of the correct place, matching the Master Visual Lock, with no characters and no added signage/text. Tell the user to attach it as the Environment/Location reference where the tool supports it. Never invent a location REF-ID.
- If the Scene has no identifiable location, say No separate location reference needed.

3) PROP REFERENCES
List only props that have an actual supplied reference image and exact REF-ID, and say to attach each as an Object/Prop reference. Never invent a prop reference.

4) PREVIOUS SCENE FINAL FRAME
If an actual previous-scene final frame exists and is useful, identify it and say to attach it as a continuity/frame reference (not as a character identity reference). Otherwise state briefly that no previous frame is needed.

5) ATTACHMENT ORDER / TOOL NOTE
Give a short practical order: character identity image(s) first, location/environment image second, relevant prop image(s), then previous-scene frame only if needed. In Google Flow, use the available Character/Subject and Environment/Location reference slots. In PixVerse, if only one reference image is accepted, prioritize the main visible character's face reference; keep the location consistent through the detailed prompt instead of trying to attach multiple images. Do not create a collage.

Never output a bare REF-ID list without telling the user what image to select and where/how to use it. Never claim the app has attached or stored any image. Do not invent names, REF-IDs or image files.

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
Write a concise ending-state memory of at most 500 characters for the NEXT Scene. State the final character positions, action, expressions, hand-held props, wardrobe/state changes, location and camera end state, plus the continuity detail the next Scene must preserve. Do not add events that did not occur in the current Scene.

FINAL CHARACTER-COUNT GATE — MANDATORY:
Count the complete VIDEO_AUDIO_PROMPT content after final formatting. Maximum 5,000 characters; target 4,200–4,400. If over, remove redundant wording, repeated locks, blank lines and nonessential adjectives, then recount until compliant. Never alter dialogue or remove essential scene information. If the dialogue and minimum directions cannot fit, flag the source dialogue as needing user revision. This limit applies ONLY to VIDEO_AUDIO_PROMPT; IMAGE_PROMPT and REFERENCE_ASSETS have no character/reference-count cap.

`;
}
