---
name: 3d-characters-and-worlds
title: 3D characters, worlds and walkthroughs
description: Use when creating or fixing 3D models, rigged characters, 3D scenes, product turntables or floor plan walkthrough videos, even if Blender is not mentioned.
needs: Blender with a Blender MCP connection. Optional: an image-to-3D model such as TRELLIS.2, UniRig. Some need a strong graphics card.
version: 2.0.0
author: Trinity
license: Proprietary
---

# 3D characters, worlds and walkthroughs

## Goal
A model or scene that holds up from every camera angle used, with sources and licences known.

## Ask first
Purpose (still, video, game, print, web); realism or style; reference images; polygon or file size limit; which format is needed.

## Character
1. Make front, side and back references (see consistent-characters).
2. Generate a starting mesh from images, or block it out by hand.
3. Inspect from all sides and in wireframe. Fix holes, fused fingers, doubled surfaces and wrong scale.
4. Retopologise if it will move. Unwrap, then texture.
5. Skeleton (UniRig or Blender rigging). Bend elbows, knees, shoulders and neck to extremes and fix the weights.
6. Clothes and hair last; test them with movement.
7. Render under neutral light beside the reference, list differences, fix, repeat.

## World
1. Draw a top view with distances.
2. Block with simple shapes at real scale and set the camera paths.
3. Replace blocks with assets, most detail where the camera looks.
4. Light in this order: key, fill, accent; then fog and colour.
5. Render test frames along the whole path before the final render.

## Floor plan walkthrough
Confirm units and one known measurement; build walls, doors and windows; place camera at eye height (about 1.6 m); approve one still per room; then render the path. Label it a visualisation, not the real property, and do not invent views or finishes presented as fact.

## Quality checks
Real-world scale; no floating or intersecting objects; textures not stretched; consistent style; file opens in the target program.

## Common failures
Judging from one angle; rigging a messy mesh; heavy textures that crash the viewer; downloaded assets with unclear rights.

## Tools
Blender Skills, Blender MCP, TRELLIS.2, UniRig, GarmentCode, Poly Haven assets.

## Before finishing
- Run the quality checks above and say which passed, which failed and which could not be run.
- Say which tools were actually used and which were not available.
- Tool names come from public posts and were not tested here. Check licence, price and safety first.
