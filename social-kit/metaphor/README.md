# Metaphor explainers (CyberAbeer)

One picture, one familiar place, and every security control labelled on it.
The reader understands the idea in five seconds. First one: "Your network is a
Kuwaiti house" (the diwaniya is the DMZ: guests are served there and never walk
into the family rooms).

Rules: Drive file "CyberAbeer Playbook Addendum 13".

## Make one

1. Generate the scene (Canva generate-image, PORTRAIT_4_5, no text, empty space
   on the left, light warm background). Export it as a 1080x1350 JPG.
2. Open the scene and note the pixel point (x, y) of each part you will label.
3. Copy `example-kuwaiti-house.json`, change `image`, the texts and the points;
   `hl` is the index of the one label that carries the main insight (gold).
   Labels go top to bottom in the order of their points' y values.
4. Run `python3 social-kit/metaphor/build.py spec.json` (needs Playwright and
   Chromium; Cairo fonts in $CAIRO_DIR, default /tmp/fonts). Output:
   `metaphor_en.jpg`, `metaphor_ar.jpg` (1080x1350).
5. Look at both images before posting: no label over the title, no line
   crossing a label, Arabic shaped correctly.
