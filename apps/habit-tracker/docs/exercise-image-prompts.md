# Exercise image generation

Paths and direct commands in this document are relative to `apps/habit-tracker/`.
Install workspace dependencies from the repository root.

## basic-crunches

- Asset: `public/work-out/core-abs/basic-crunches.png`
- Style reference: `public/work-out/core-abs/reverse-crunch.png`
- Tool: built-in image_gen

### Final prompt

Use case: scientific-educational. Create a square workout exercise poster matching the supplied reference's graphic format: white studio background, pale textured ice-blue title strip, grey 3D anatomical adult fitness mannequin, blue highlighted abdominal muscles, four thin grey corner brackets, small navy A at left and R at right. Reference is STYLE ONLY; draw a BASIC CRUNCH, different from its reverse crunch. Exact bold uppercase navy title: "BASIC CRUNCHES". Exact subtitle below: "Abs • Rectus Abdominis".
One adult mannequin wearing opaque grey athletic shorts lies on its back on a plain muted pink exercise mat, knees bent about 90 degrees, both feet flat on mat, hip-width apart. Show top of a SMALL abdominal crunch: only head and shoulder blades lifted slightly from mat, lower back and pelvis remain supported. Arms crossed over chest with hands resting on opposite shoulders, chin gently tucked with space between chin and chest. Side three-quarter view that clearly shows feet remain grounded and shoulder blades slightly raised. Highlight front rectus abdominis blue, other visible muscles grey. Entire figure and mat fully inside frame with generous white space, no split panel or anatomical inset, no additional labels. Correct anatomy, two arms and two legs. Neutral educational rendering, no nudity, no watermark.


## back-extension

- Asset: `public/work-out/back/back-extension.png`
- Style reference: `public/work-out/back/reverse-fly.png`
- Tool: built-in image_gen

### Final prompt

Use case: scientific-educational. Create a square exercise illustration matching the supplied reference's graphic format, grey 3D anatomical mannequin rendering and blue muscle highlights. Reference is STYLE ONLY. Exact navy uppercase title in pale textured ice-blue top banner: "BACK EXTENSION". Exact centered subtitle beneath: "Lower Back • Erector Spinae". White studio background, thin grey corner brackets, small navy A at middle left and R at middle right, soft shadows.
Show one adult grey anatomical fitness mannequin wearing opaque grey athletic shorts performing a back extension on a grey 45-degree Roman chair / hyperextension bench. Full body and complete bench visible from side/rear three-quarter view so the lower back is clearly visible. Feet planted on the lower footplate, ankles secured behind padded rollers, upper thighs supported on the upper hip pad ending below the hip crease, arms crossed over chest. Show the TOP position with head, torso and legs in one straight neutral line at about 45 degrees to floor; do not arch back past neutral. Head toward upper left, feet toward lower right, mechanically plausible stable bench. Highlight the erector spinae muscles along both sides of lumbar spine in bright blue; other muscles grey. Athletic educational appearance, detailed muscle fibers on exposed back, no nudity, no additional text or watermark, correct limbs and bench contact points. Keep title and equipment fully within square frame.


Generated with the built-in image_gen tool on 2026-09-08. References were used for visual style. Final PNGs are saved in the project and consumed by `src/utils/workout-images.ts`.

## reverse-fly

- Asset: `public/work-out/back/reverse-fly.png`
- Style reference: `public/work-out/back/face-pulls.png`

### Final prompt

Use case: scientific-educational. Create one square 1024x1024 exercise illustration for a workout tracker, matching the supplied reference image's visual format. The reference is STYLE ONLY; replace the exercise, pose, muscle highlights and text as specified. White studio background, pale textured ice-blue header strip occupying top 15%, large bold dark navy uppercase exercise title, centered smaller dark navy target-muscle subtitle below. Realistic grey 3D anatomical adult male mannequin with detailed muscle fibers, anatomically neutral pelvis without genital detail, blue/cyan highlights ONLY on specified target muscles. Soft studio shadows, grey equipment, four subtle grey corner brackets around main illustration, small navy A at middle left and R at middle right matching reference. One figure, clear uncropped equipment, polished educational poster. No additional labels, no watermark. Correct anatomy, two arms and two legs, realistic hands and grip.
Exact title: "REVERSE FLY". Exact subtitle: "Rear Delts & Upper Back". Show a standing dumbbell bent-over reverse fly from rear three-quarter view. Hinge at hips with neutral spine, knees softly bent, torso inclined forward, both arms extended outward to sides with slight elbow bends at top of fly, a dumbbell in each hand. Highlight the posterior deltoid caps strongly blue, upper back rhomboid region subtly blue. No cables or machine. Full body visible.

## sumo-squat

- Asset: `public/work-out/legs/sumo-squat.png`
- Style reference: `public/work-out/biceps/barbell-bicep-curl.png`

### Final prompt

Create a square educational fitness poster matching the reference's graphic design only: white background, pale ice-blue textured title strip across top 15%, bold uppercase navy title "SUMO SQUAT", subtitle "Quadriceps, Glutes & Inner Thighs". Single grey 3D adult fitness mannequin wearing opaque fitted grey athletic shorts and grey sleeveless exercise shirt and grey trainers, fully clothed. The mannequin is doing a wide-stance kettlebell sumo squat, feet wider than shoulders with toes outward, heels down, knees track with toes, torso upright, both hands gripping a single kettlebell hanging between knees. Front three-quarter view, full body and kettlebell uncropped. Mark the quadriceps and inner-thigh target areas with tasteful blue overlays on the shorts and visible lower thighs. Soft lighting, grey benchless studio floor shadow. Four thin grey corner brackets, navy A at left margin and R at right margin like reference. Clean professional workout illustration, no extra text, no watermark.

## wrist-curl

- Asset: `public/work-out/forearms/wrist-curl.png`
- Style reference: `public/work-out/biceps/barbell-bicep-curl.png`

### Final prompt

Use case: scientific-educational. Create one square 1024x1024 exercise illustration for a workout tracker, matching the supplied reference image's visual format. The reference is STYLE ONLY; replace the exercise, pose, muscle highlights and text as specified. White studio background, pale textured ice-blue header strip occupying top 15%, large bold dark navy uppercase exercise title, centered smaller dark navy target-muscle subtitle below. Realistic grey 3D anatomical adult male mannequin with detailed muscle fibers, anatomically neutral pelvis without genital detail, blue/cyan highlights ONLY on specified target muscles. Soft studio shadows, grey equipment, four subtle grey corner brackets around main illustration, small navy A at middle left and R at middle right matching reference. One figure, clear uncropped equipment, polished educational poster. No additional labels, no watermark. Correct anatomy, two arms and two legs, realistic hands and grip.
Exact title: "WRIST CURL". Exact subtitle: "Forearm Flexors". Seated mannequin on a plain grey bench, leaning slightly forward with both forearms supported on thighs. Both palms face UP toward ceiling, holding one small dumbbell per hand, wrists just past knees. Show the wrist-flexion phase with palms curling slightly upward while forearms remain supported and elbows still. Three-quarter front view clearly displaying PALM sides of forearms and hands. Highlight palm-side forearm flexor muscles blue, NOT biceps. Figure centered and large enough to read hand position; entire seated figure and bench fit.

## reverse-wrist-curl

- Asset: `public/work-out/forearms/reverse-wrist-curl.png`
- Style reference: `public/work-out/biceps/barbell-bicep-curl.png`

### Final prompt

Use case: scientific-educational. Create one square 1024x1024 exercise illustration for a workout tracker, matching the supplied reference image's visual format. The reference is STYLE ONLY; replace the exercise, pose, muscle highlights and text as specified. White studio background, pale textured ice-blue header strip occupying top 15%, large bold dark navy uppercase exercise title, centered smaller dark navy target-muscle subtitle below. Realistic grey 3D anatomical adult male mannequin with detailed muscle fibers, anatomically neutral pelvis without genital detail, blue/cyan highlights ONLY on specified target muscles. Soft studio shadows, grey equipment, four subtle grey corner brackets around main illustration, small navy A at middle left and R at middle right matching reference. One figure, clear uncropped equipment, polished educational poster. No additional labels, no watermark. Correct anatomy, two arms and two legs, realistic hands and grip.
Exact title: "REVERSE WRIST CURL". Exact subtitle: "Forearm Extensors". Seated mannequin on a plain grey bench, leaning slightly forward with both forearms supported on thighs. Both palms face DOWN toward floor, holding one small dumbbell per hand, wrists just past knees. Show wrist-extension phase with backs of hands lifting slightly upward, forearms remain supported. Three-quarter front elevated view clearly displaying BACKS of hands and dorsal forearms; knuckles face upward. Highlight dorsal forearm extensor muscles blue, NOT biceps. Figure centered and large enough to read hand position; entire seated figure and bench fit.

## reverse-curl

- Asset: `public/work-out/forearms/reverse-curl.png`
- Style reference: `public/work-out/biceps/barbell-bicep-curl.png`

### Final prompt

Use case: scientific-educational. Create one square 1024x1024 exercise illustration for a workout tracker, matching the supplied reference image's visual format. The reference is STYLE ONLY; replace the exercise, pose, muscle highlights and text as specified. White studio background, pale textured ice-blue header strip occupying top 15%, large bold dark navy uppercase exercise title, centered smaller dark navy target-muscle subtitle below. Realistic grey 3D anatomical adult male mannequin with detailed muscle fibers, anatomically neutral pelvis without genital detail, blue/cyan highlights ONLY on specified target muscles. Soft studio shadows, grey equipment, four subtle grey corner brackets around main illustration, small navy A at middle left and R at middle right matching reference. One figure, clear uncropped equipment, polished educational poster. No additional labels, no watermark. Correct anatomy, two arms and two legs, realistic hands and grip.
Exact title: "REVERSE CURL". Exact subtitle: "Brachioradialis & Forearms". Standing full-body mannequin in three-quarter front view doing a reverse EZ-bar curl at midpoint: elbows tucked by ribs, forearms roughly horizontal, both hands shoulder-width holding grey EZ-bar with modest plates in an OVERHAND pronated grip. Knuckles and backs of hands face upward and toward viewer, palms face down, thumbs wrap safely, wrists straight. Highlight lateral upper forearm brachioradialis muscles blue on both sides, NOT biceps. Keep bar fully visible and anatomy coherent.
