---
name: consistent-characters
title: Same character in every shot
description: Use whenever an AI character, mascot or presenter must look the same across several images or video shots, or when a character keeps changing between generations.
needs: An image model that accepts reference images, and a video model.
version: 2.0.0
author: Trinity
license: Proprietary
---

# Same character in every shot

## Goal
The viewer never wonders whether it is the same person. Consistency comes from a fixed written description plus fixed reference images, reused without changes.

## Ask first
Who is it (original character, or a real person who agreed in writing); style (photo, 3D, illustration); where it appears; how many shots.

## Character card
Write this once and paste it unchanged into every prompt: name; apparent adult age; face shape, eyes, brows, nose, mouth; hair colour, length and parting; skin tone; build and height; one distinctive mark; outfit with materials and colours; things that never change; things that may change.

## Reference sheets
1. **Identity sheet:** three panels (face close-up; front of the body cropped at the neck; back view). Plain white, flat light, no text. Cropping the second panel keeps one clear face.
2. **Expression sheet:** neutral, smile, surprise, concentration.
3. **Outfit sheet** for each outfit.
Pick the best version of each and freeze it.

Sheet prompt: Character reference sheet, three panels side by side: face close-up of [CARD]; front view of the body in [OUTFIT] cropped at the neck; back view in the same outfit. Plain white background, flat even light, no shadows, no text.

## Shots
1. List shots with framing, action, camera, place and light.
2. Generate a still for each shot with the sheet attached. Approve stills before animating, because video costs more to redo.
3. Animate one action per clip, a few seconds long, with one camera move.
4. Reuse the last good frame as the start of the next clip where the action continues.

Shot prompt: [CARD]. Same person and outfit as the reference. [Framing], [action], [place], [light], [camera move]. Nothing else about the character changes.

## Check every shot
Face shape, hairline, distinctive mark, outfit details, hands, teeth, logos or text, body proportions. Put shots side by side with the sheet.

## When it drifts
Shorten the prompt around the changing part; restate the card; use a closer reference; reduce head turns and fast motion; split the action; regenerate and do not patch a bad clip.

## Limits
Label synthetic people. Never imitate a real person or a protected character. Do not present an invented person as a real customer.

## Tools
Higgsfield (including Soul ID trained only on consenting faces), Seedance, Kling.

## Before finishing
- Run the quality checks above and say which passed, which failed and which could not be run.
- Say which tools were actually used and which were not available.
- Tool names come from public posts and were not tested here. Check licence, price and safety first.
