# SignBridge project handoff

## Project and purpose

SignBridge is a Tech for Inclusivity hackathon prototype for mobile medical campaigns, starting with the team's proposed use case in rural Morocco. A Deaf patient who signs and cannot rely on written text may be able to point to where they feel discomfort, while the doctor still cannot tell whether the patient means pain, nausea, or something else. SignBridge gives the patient and doctor a shared screen to show, review, and confirm what the patient is trying to communicate.

The idea began as a general sign-to-text app, briefly used a campus help desk as an example, then narrowed to the medical campaign scenario for a 10-hour build. An earlier three-handshape experiment considered ASL ILY, A, and B. The current MVP uses two symptom signs and a third scenario that demonstrates the visual fallback.

## Current deliverables

- [Public iPhone demo](https://signbridge-demo.emeralddell7.chatgpt.site). Open directly in Safari. No ChatGPT login is required for visitors. HTTPS and the application assets were verified with signed-out requests. The hosting was included under the owner's plan when published.
- Share the latest source ZIP, SignBridge_MVP_Source.zip, alongside this handoff. The source archive contains the static site files and is suitable for another HTTPS static host.
- An earlier seven-slide SignBridge deck exists without speaker notes. It describes the general everyday conversation concept and uses a campus example. Update it to reflect the medical campaign scope before presenting the current MVP.

## Decisions for the MVP

- Two sides share one iPhone session. The **Patient** side covers the patient acting directly or a volunteer tapping on their behalf. The **Doctor** side reviews the confirmed information and can ask a follow-up on the same screen. There is no separate volunteer role or account.
- The patient can tap the body map directly or point to their own body while someone assists. Left and right refer to the patient.
- The camera opens on the rear lens by default and offers a front-camera switch. The prototype runs online in English. French, Arabic, and offline operation are future work.
- The app suggests a symptom for the patient to confirm or change. **Use pictures** is available without recognition. **Unclear** is available when the parties cannot establish the meaning.
- The app processes camera frames on the phone. It does not save video or patient details. **New patient** clears the temporary session.
- This is a staged communication demo. The output describes what the patient indicated and is not a diagnosis. The two implemented signs are ASL demo signs. Their suitability for the intended Moroccan campaign community still needs local validation.

## Three end-to-end demo scenarios

1. **Left knee pain.** The patient points to their knee and signs HURT. The doctor can see where they are pointing but cannot interpret the sign. Open **Use camera**, tap **Detect sign**, wait for **2 hands tracked**, then repeat the two inward index-finger jabs. Confirm **Pain**, select the patient's left knee, show the highlight back to the patient, and confirm the location. The doctor summary says **Patient indicated pain in the left knee**. [ASL HURT / PAIN demonstration](https://www.youtube.com/watch?v=LfX1mkqwU7w)
2. **Dizziness.** The patient signs DIZZY without choosing a body part. Tap **Detect sign** and, with the other hand out of frame, make a small circle with a loose claw-shaped hand near the upper front-right side of the head. After **1 hand tracked**, keep repeating the motion. Confirm **Dizziness**. In the summary, choose **Ask if happening now** and record the patient's response on the shared screen. [ASL DIZZY demonstration](https://www.youtube.com/watch?v=68igHxkWBfw)
3. **Unrecognized sign and visual fallback.** The patient points toward their abdomen and shows a motion the prototype does not support. After **Sign not recognized**, tap **Use pictures** and let the patient select **Feeling like vomiting**. Show the choice back and confirm it. Ask whether it is happening now, record the answer, and review it together. This demonstrates that pointing at the abdomen could have been misread as pain and that the conversation can continue through pictures.

## Implementation

| Component | What it does |
|---|---|
| index.html | Main screen, camera controls, and in-app sign instructions |
| style.css | Mobile layout, large controls, body map highlighting |
| app.mjs | Browser camera API, lens switching, MediaPipe loading, scan loop, symptom and body map flow, confirmation, doctor summary, follow-up, reset |
| signs.mjs | Classification rules for motion and hand shape using MediaPipe hand landmarks |

This is buildless HTML, CSS, JavaScript, and SVG. No app store package, backend, database, or paid inference API is needed. MediaPipe Tasks Vision loads a browser bundle, WASM files, and a pretrained Hand Landmarker over HTTPS. The app uses its own rules for the two motion patterns. It does not use a custom trained sign-language model. For a separate deployment, serve the four files together on an HTTPS static host and preserve the JavaScript MIME type for .mjs files.

## Verification and limitations

- Synthetic landmark tests passed for both intended patterns and rejection examples. Automated interaction tests passed for the symptom flows, body-map correction, follow-up, and reset.
- The first phone trial opened the camera but rejected both signs. The scan was changed to run for up to 6.5 seconds, use a rolling window, and show live hand counts. After refreshing, the project owner reported that detection was working on their iPhone.
- No measured real-world accuracy or multi-signer evaluation exists. The DIZZY rule does not track the head and can accept a similar circular movement elsewhere near the top of the frame. Recognition should remain a suggestion until the patient confirms it.
- The visual fallback is essential. Its icons and follow-up prompts need to be checked with intended users. If understanding cannot be confirmed, record **Unclear** and use a suitable human communication method.

## Next work

1. Rehearse the three scenarios using the public URL on the demo iPhone. Check rear-to-front switching, denied camera permission, correction, and reset between sessions.
2. Co-design signs and pictures with Deaf people from the campaign community and work with a local interpreter or Deaf association. Verify which sign varieties patients actually use.
3. Collect consented examples across signers, camera angles, and lighting. Test with signers who were not part of development and measure missed signs and false positives separately. Improve location-aware recognition and support more locally verified signs.
4. Add French and Arabic, including right-to-left layout where appropriate. Test patient-facing visual prompts alongside the doctor-facing translations.
5. Test offline use and expand the two-way visual follow-up after the core workflow has been evaluated.
