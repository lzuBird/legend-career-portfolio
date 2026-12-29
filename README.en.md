# Legend Career

[Play the browser demo in Chinese](https://lzubird.github.io/legend-career-portfolio/) · [简体中文](README.md) · [Detailed case studies in Chinese](case-studies.md)

![Legend Career portfolio cover with four stages of a football career plotted on a pitch.](legend-career-cover.png)

**Play through the career of one footballer, from a first contract at 16 to retirement.** Choose whether to compete for a place at a top club or move somewhere you can play regularly. Your season results and decisions affect the next contract, transfer opportunities and national team selection.

The browser demo covers your first contract and season. Choose a fictional club, negotiate your role, pick a focus for the rest of the season, and decide where to play next.

- **Format:** A single-player, offline Android football career simulator. This portfolio documents personal test build 1.2.17.
- **Implementation:** Java and Android WebView, with an HTML, CSS and JavaScript interface and simulation.
- **My role:** I designed gameplay rules, tuned the simulation, playtested the game and directed revisions. I used OpenAI Codex to assist with implementation, debugging and verification.

## How a career plays out

Compare contract offers and squad roles. Respond to training and rivalry events. Review appearances, goals, assists and competition results at the end of each season. Selected finals can lead to playable penalty shootouts. The career archive brings together club spells, honours, personal awards and achievements.

## Two changes driven by playtesting

**Contract roles.** Strong players were often offered a bench role when they initiated contact with a club. I chose to evaluate the competition at the player's position and use the player's recent form. Self-initiated approaches, club invitations and renewals now use the same initial role assessment. The offer explains the competition for playing time.

**National team selection.** A rating threshold could rule out a player in exceptional form. The revised system weighs ability and position-specific club performance, while accounting for attendance and health. Strong form can earn consideration below the team's rating reference. The season report identifies injury-related absence when the game records it.

[Read the implementation trade-offs and local checks in Chinese](case-studies.md)

This repository contains the browser demo, project write-up and a portfolio illustration. The demo uses fictional clubs and a simplified simulation. The case studies document Android test build 1.2.17 using fictional test inputs.
