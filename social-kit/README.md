# CyberAbeer social kit

Shared by the scheduled publishing runs for @drabeerss (Instagram) and Dr. Abeer's LinkedIn.

- `template.html`: approved carousel style (blue gradient, white cards, yellow accents, IBM Plex Sans Arabic + Oswald, RTL, 1080x1350). Copy it, keep the `<style>` block, replace the `<section class="slide" id="sN">` blocks.
- `render.py`: renders every slide section to `slideN.jpg`.

Setup in a fresh container:

    mkdir -p ~/work && cd ~/work
    npm install --no-save @fontsource/ibm-plex-sans-arabic @fontsource/oswald
    cp <repo>/social-kit/template.html slides.html   # then edit
    python3 <repo>/social-kit/render.py slides.html

Final images go in `design-system/public/media/social/YYYY-MM-DD-slug/` and are served at
`https://cyberabeer.com/media/social/YYYY-MM-DD-slug/slideN.jpg` after Vercel deploys the push.
Never overwrite or delete an existing folder: earlier posts link to those URLs.

## Instagram agent skill (added 14 Dec 2026, CEO request)

`social-kit/instagram-agent-skill/` holds the MIT-licensed Instagram skill pack by Jake Schincariol (13 skills: ig-reel, ig-caption, ig-human, ig-comment, ig-viral, ig-plan, ig-audit and more). Dr. Abeer's voice profile is `instagram-agent-skill/voice.md`.

Use in every social run:
1. `mkdir -p ~/.claude/instagram && cp social-kit/instagram-agent-skill/voice.md ~/.claude/instagram/voice.md`
2. Read `instagram-agent-skill/skills/ig-reel/SKILL.md` and follow it for every reel: three hooks from `hooks.json`, score them with `python3 hookscore.py hooks.txt` (shoot only a hook scoring 60 or more), then time the script with `python3 beats.py script.txt --target 30` and fix every flag.
3. Captions: follow `skills/ig-caption/SKILL.md` (`caption.py` shows the first 125 characters the feed shows).
4. Before publishing any text: run `skills/ig-human` (`detect.py`, `humanize.py`) to strip AI-sounding phrasing.
5. Comments on other posts: follow `skills/ig-comment/SKILL.md`.
The skills never post anything; Buffer posting rules in the playbook still apply. Arabic rules (no «وش», "CyberAbeer" in Latin letters) win over anything in the pack.

## Official video voice (17 Dec 2026, approved by Dr. Abeer)

Every video voiceover in English uses Dr. Abeer's official voice: Kokoro TTS, voice `af_heart` (American English), plus the fixed `cyberabeer.com` watermark for the whole video. Setup, settings and the `voiceover.py` script are in `social-kit/voice/README.md`. Do not use another voice or a voice clone. Arabic voiceovers stay her own recorded voice or captions until she approves an Arabic voice.
