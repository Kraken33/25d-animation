#!/usr/bin/env node
/**
 * Usage: npm run new -- ep01-bunker
 * Creates a clean per-episode workspace in:
 *   - episodes/<slug>/          (SCRIPT.md, meta.json, voice/, audio/)
 *   - src/episodes/<slug>/      (Episode TSX entry + words.ts)
 *   - public/episodes/<slug>/   (final mix.wav / episode-specific assets)
 */
import fs from "node:fs";
import path from "node:path";

const slug = process.argv[2];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error("Usage: npm run new -- <episode-slug>  (lowercase letters, numbers, hyphens)");
  process.exit(1);
}

const root = process.cwd();
const epDataDir = path.join(root, "episodes", slug);
const epCodeDir = path.join(root, "src", "episodes", slug);
const epPubDir = path.join(root, "public", "episodes", slug);
const tplDir = path.join(root, "episodes", "_template");

if (fs.existsSync(epDataDir) || fs.existsSync(epCodeDir)) {
  console.error(`Episode "${slug}" already exists.`);
  process.exit(1);
}

const pascal = slug
  .split("-")
  .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
  .join("");

// 1. Copy data template
fs.cpSync(tplDir, epDataDir, { recursive: true });
const metaPath = path.join(epDataDir, "meta.json");
const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
meta.slug = slug;
fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + "\n");

const scriptPath = path.join(epDataDir, "SCRIPT.md");
fs.writeFileSync(
  scriptPath,
  fs.readFileSync(scriptPath, "utf8").replaceAll("<slug>", slug).replaceAll("<TITLE>", pascal)
);

// 2. Create public assets dir
fs.mkdirSync(epPubDir, { recursive: true });

// 3. Create Remotion episode starter code
fs.mkdirSync(epCodeDir, { recursive: true });
fs.writeFileSync(
  path.join(epCodeDir, `${pascal}.tsx`),
  `import React from "react";
import { AbsoluteFill } from "remotion";
import { Subtitles } from "../../engine/Subtitles";
import { SafeZones } from "../../engine/SafeZones";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsData from "../../../episodes/${slug}/voice/words.json";

export const ${pascal.toUpperCase()}_FRAMES = 2250; // 75 s @ 30 fps (adjust to voice.wav duration)

const WORDS = wordsData as WordTiming[];

export const ${pascal}: React.FC<EpisodeRenderProps> = ({
  safeZone = "off",
  subtitles = true,
}) => {
  return (
    <AbsoluteFill style={{ background: "#111722" }}>
      {/* TODO: Add ThreeCanvas scene for ${slug} */}
      {subtitles ? <Subtitles words={WORDS} /> : null}
      <SafeZones mode={safeZone} />
    </AbsoluteFill>
  );
};
`
);

console.log(`Created episode "${slug}":`);
console.log(`  - episodes/${slug}/          (script, meta.json, voice/, audio/)`);
console.log(`  - src/episodes/${slug}/${pascal}.tsx`);
console.log(`  - public/episodes/${slug}/`);
console.log(`\nNext step: register <Composition id="${pascal}" ... /> in src/Root.tsx`);
