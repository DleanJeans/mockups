# Mockups

HTML design mockups, served by GitHub Pages at https://dleanjeans.github.io/mockups/

## Publish a mockup

Show the mockup as an artifact first. Upload it here only after the requester says "build it" or "go ahead".

1. Save it as a standalone page at `<project>/<TICKET>/index.html` (`lyricsionary/LYR-n/`, `recupero/REC-n/`).
   Extra screens or assets go in the same folder, linked with relative paths.
   Give each page its date in `<head>`: `<meta name="mockup-date" content="2026-12-25T10:22:00+07:00">`.
   Also label its screen or feature, reusing a label the front page already lists: `<meta name="mockup-tag" content="Word Details">`.
2. This repo and its site are public: use made-up sample data only (no real names, emails, tokens or personal data).
3. Commit and push straight to `main` (`git pull --rebase` first).
4. The page is live within a few minutes at `https://dleanjeans.github.io/mockups/<project>/<TICKET>/`.
   Put that link and a screenshot on the ticket.

The front page lists every mockup by itself; nothing to add by hand.

Design boards that use `{{ }}`, `<sc-if>` or `<sc-for>` are drawn by [board.js](board.js); keep its script tag at the end of the page.
