# Low-end Android check (144p, 2 GB RAM)

The proposal's Sprint 6 asks for "low-bandwidth 144p & 2 GB RAM Android device verification". **This has not been
done**: there was no Android device or emulator, and the Android SDK licences are not accepted on the computer
the work was done on. What was measured instead is in `docs/PROPOSAL_IMPLEMENTATION.md` (Sprint 6). This is
the list to run on a real phone, so the claim can be made honestly.

## Set up

1. Phone: Android 8 or later with 2 GB RAM or less (or an emulator profile with 2 GB RAM, 1 to 2 cores). Developer
   options on, USB debugging on.
2. `flutter doctor --android-licenses` (accept the licences yourself), then in `Mobile`: `flutter doctor` shows
   the toolchain without a warning and `flutter devices` lists the phone.
3. API reachable from the phone (same Wi-Fi, `APP_URL`/`CORS_ORIGINS` set for the computer's address), a course
   with a video segment, a narrated-slides segment and a checkpoint quiz, a learner enrolled in it.
4. Release build, not debug: `flutter build apk --release --split-per-abi`. Write down the APK size
   (SQLCipher adds native libraries; the proposal gives no size limit, so record it).

## Run and record

| # | Check | How | Pass when |
|---|---|---|---|
| 1 | Cold start | Open the app from nothing, sign in | Dashboard shows in a time you accept (note it); no ANR |
| 2 | 144p chosen on a bad link | Throttle the phone to about 200 kbps (Android developer network profile or a throttled access point), play a video segment | Plays the 144p rendition (the master lists 360p first: check the player does not stall on it); no endless spinner |
| 3 | Bytes at 144p | `adb shell dumpsys netstats` or the API's access log for one minute of 144p | About 1.7 MB a minute (measured 28 KB/s on the server side) |
| 4 | Heartbeats on a slow link | Watch 2 minutes at 144p | Each segment completes; no heartbeat refused; no integrity violation recorded (read `segment_progress`) |
| 5 | Memory while watching | `adb shell dumpsys meminfo <package>` every 30 s for 10 minutes of video | Total PSS stays below what the phone can spare (about 300 MB is a sensible ceiling on 2 GB; note the number), no low-memory kill |
| 6 | Narrated slides | Open a narrated document segment, scroll to the last slide | Audio keeps its sync, progress credited, no crash on page change |
| 7 | Offline store | Turn on flight mode, finish a watch (only once a player records into the store, which is not built yet), turn it off | The batch is sent once, the encrypted file opens, nothing is credited twice |
| 8 | Background kill | Watch, press Home, open several heavy apps, return | The session resumes or is reopened; the server keeps one active session |
| 9 | Battery | 30 minutes of playback at 144p, screen on | Note the percentage drop (no target in the proposal) |
| 10 | Quiz with a photo attachment | Answer a written question with a camera photo | Upload finishes on the slow link; the photo is under the size limit |

Record the phone model, Android version, RAM, APK size, the numbers above and the date, and add them to
`docs/PROPOSAL_IMPLEMENTATION.md` under Sprint 6 before saying the item is verified.

## Things to look at first

- The HLS master (`modules/media/video-processing.ts`) lists the 360p rendition before 144p. Players differ in
  where they start; if the phone stalls first, list 144p first or set the player's start level.
- The 64 kbps audio-only file (`audio.m4a`) exists but is not in the HLS master, so nothing switches to it
  automatically. If audio-only playback is wanted on the weakest links, it needs a rendition entry.
- Offline media download and offline playback are not built (Sprint 5 note), so check 7 cannot be completed yet.
