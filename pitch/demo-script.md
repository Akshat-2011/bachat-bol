# Demo video script (under 3 minutes)

The submission video must be on YouTube (public or unlisted), **3:00 or shorter**, and should show real voice input. Aim for 2:50 of recording; the finishing step adds a 5-second end card.

## Before you record

- [ ] Google Chrome (not Chromium or Brave: their speech recognition fails on Linux) at the live link or `http://localhost:3000`. Click **Reset demo**.
- [ ] Phone-sized window (DevTools device toolbar, about 400px wide) so it looks like the bookkeeper's phone. Zoom so the passbook is readable.
- [ ] Microphone allowed for the page. Say "मीटिंग शुरू" once as a test, then **Reset demo** again.
- [ ] A wired or laptop mic. A Bluetooth headset switches to call-quality audio when its mic is in use, which makes the read-back sound bad.
- [ ] System volume up: the app's spoken read-back must be in the recording.
- [ ] Do one full dry run. Speak the Hindi lines clearly and wait for each read-back to finish before the next line.

## Recording

Pause your English voiceover while the app is speaking; talk over the gaps, not over the read-back.

| Time | Do / say into the mic | Voiceover (English) |
|---|---|---|
| 0:00–0:18 | App's empty screen. Don't speak to the app yet. | "In India's 94 lakh self-help groups, every rupee is said aloud at the meeting, but one woman writes it into registers most members can't read. Mistakes surface later, as disputes or a stuck bank loan. Bachat Bol keeps the books by listening." |
| 0:18–0:32 | Tap the mic: **"मीटिंग शुरू"** | Let the app speak the group, meeting number and last cash. "She runs the meeting the way she already does." |
| 0:32–0:50 | **"कमला नहीं आई"**, then **"सुनीता ने 100 रुपये बचत जमा की"** | "Kamla is marked absent. Every entry is read back aloud, so members who can't read still hear exactly what was written." |
| 0:50–1:10 | **"गीता ने 100 बचत, 500 किस्त और 50 ब्याज दिया"** | "Three entries in one sentence: saving, repayment and interest. It tells Geeta her remaining loan." |
| 1:10–1:22 | **"नहीं, ब्याज 40 था"** | "A member objects. The entry is fixed and the correction logged; the old amount is struck through, not erased." |
| 1:22–1:38 | **"पुष्पा 100 बचत और 100 किस्त"**, then **"राधा को 2000 का लोन दिया"** | "A new loan goes out. Watch 'available to lend' drop by 2,000." |
| 1:38–1:55 | **"सुनीता ने 100 रुपये बचत जमा की"** (again), then **"गलत है, हटाओ"** | "Sunita's saving was said twice. The read-back catches it, and the duplicate is struck out." |
| 1:55–2:05 | **"बाकी सबने 100-100 जमा किए"** | "'Everyone else paid 100', which is how meetings really sound. Four savings at once." |
| 2:05–2:25 | **"बॉक्स में 1,590 हैं"**. Hold on the red "₹100 short" banner and the eight dashed cells in the passbook while the app answers. | "She counts the box: 100 short. Every entry was read back correctly, so what went wrong? Someone announced a payment but didn't hand over the money. Only the cash count can catch that, and the app marks the eight 100-rupee entries to check." |
| 2:25–2:37 | **"अनीता ने बचत नहीं दी"**, then **"बॉक्स में 1,590 हैं"** | "Anita hadn't paid. Her saving is removed and logged; the old count is marked out of date, she counts again, and it matches." |
| 2:37–2:50 | **"मीटिंग खत्म"**. After the read-back the screen scrolls to the minutes beside the passbook; tap the play button next to Geeta. | "At the end: passbook lines, each woman's balance as a voice note, and minutes with every correction. Paper stays the official record. The AI only hears; every rupee is counted by plain, tested code." |
| 2:50–2:55 | End card (added when finishing) | — |

"हिसाब बताओ" (the running totals) is also in the **Try saying** list. It is left out here to save time; use it only if you are well under 2:50.

**Hinglish (optional, about 10 seconds, only if under time):** after "मीटिंग शुरू", tap **Hinglish** in the masthead to show that every line redraws in Latin script for an English-reading judge, then tap **Hindi** again before the next entry. Skip it if you are near 2:50.

**If recognition mishears a line:** let the read-back show it (that is the product working), say "गलत है, हटाओ", and say it again or tap the phrase under **Try saying**. Use the buttons for at most one or two lines so the video still shows live voice.

## Recording and finishing with the script

[`demo-video.sh`](demo-video.sh) records with `gpu-screen-recorder` (screen capture that works on Wayland, where plain ffmpeg can't) and finishes with ffmpeg. It needs `gpu-screen-recorder`, `slurp`, `ffmpeg` and Google Chrome.

```bash
pitch/demo-video.sh record          # drag a box around the Chrome window, perform, Ctrl+C to stop
pitch/demo-video.sh finish 2.5 172  # trim start/end in seconds, add end card, cap at 3:00
```

The result is `~/Videos/bachat-bol-demo/bachat-bol-demo.mp4`. Watch it once with sound, check it is under 3:00, then upload to YouTube as **unlisted** and paste the link into the submission.
