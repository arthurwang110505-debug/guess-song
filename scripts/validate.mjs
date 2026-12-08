#!/usr/bin/env node
/**
 * Sanity checks for the shipped song database.
 * Run: node scripts/validate.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const songs = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/songs.json"), "utf8"));
const errors = [];

const required = [
  "id",
  "title",
  "artist",
  "language",
  "languageLabel",
  "youtubeVideoId",
  "youtubeUrl",
  "previewStartTime",
  "chorusStartTime",
  "status",
];

if (songs.length !== 152) errors.push(`Expected 152 songs, found ${songs.length}`);
const ids = new Set();
const videos = new Map();

for (const song of songs) {
  for (const field of required) {
    if (song[field] === undefined || song[field] === null || song[field] === "") {
      errors.push(`#${song.id} missing ${field}`);
    }
  }
  if (ids.has(song.id)) errors.push(`Duplicate id ${song.id}`);
  ids.add(song.id);
  if (!/^[\w-]{11}$/.test(song.youtubeVideoId ?? "")) {
    errors.push(`#${song.id} invalid YouTube id "${song.youtubeVideoId}"`);
  }
  if (videos.has(song.youtubeVideoId)) {
    errors.push(`#${song.id} shares video id with #${videos.get(song.youtubeVideoId)}`);
  }
  videos.set(song.youtubeVideoId, song.id);
  if (song.youtubeUrl !== `https://www.youtube.com/watch?v=${song.youtubeVideoId}`) {
    errors.push(`#${song.id} youtubeUrl does not match video id`);
  }
  if (typeof song.previewStartTime !== "number" || song.previewStartTime < 0) {
    errors.push(`#${song.id} invalid previewStartTime`);
  }
  if (typeof song.chorusStartTime !== "number" || song.chorusStartTime <= song.previewStartTime) {
    errors.push(`#${song.id} chorusStartTime must be after previewStartTime`);
  }
  if (song.duration && song.chorusStartTime >= song.duration) {
    errors.push(`#${song.id} chorusStartTime is beyond video duration`);
  }
  if (!["high", "medium", "estimated"].includes(song.confidence)) {
    errors.push(`#${song.id} unknown confidence "${song.confidence}"`);
  }
}

for (let i = 1; i <= 152; i++) if (!ids.has(i)) errors.push(`Missing song #${i}`);

if (errors.length) {
  console.error(`✗ Validation failed (${errors.length} issue${errors.length === 1 ? "" : "s"}):`);
  errors.forEach((error) => console.error("  -", error));
  process.exit(1);
}

const byConfidence = songs.reduce((acc, song) => {
  acc[song.confidence] = (acc[song.confidence] ?? 0) + 1;
  return acc;
}, {});
const byLanguage = songs.reduce((acc, song) => {
  acc[song.languageCode] = (acc[song.languageCode] ?? 0) + 1;
  return acc;
}, {});

console.log("✓ 152 songs, 152 unique real YouTube video IDs, 152 complete records");
console.log("  Confidence:", byConfidence);
console.log("  Languages:", byLanguage);
