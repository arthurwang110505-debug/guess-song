#!/usr/bin/env node
/**
 * Sanity checks for the shipped song database.
 * Run: node scripts/validate.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const songs = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/songs.json"), "utf8"));
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/song-list.json"), "utf8"));
const expectedCount = catalog.length;
const errors = [];

const required = [
  "id",
  "title",
  "artist",
  "language",
  "languageLabel",
  "languageCode",
  "genre",
  "youtubeVideoId",
  "youtubeUrl",
  "previewStartTime",
  "chorusStartTime",
  "status",
  "duration",
];

if (songs.length !== expectedCount) errors.push(`Expected ${expectedCount} songs, found ${songs.length}`);
const ids = new Set();
const videos = new Map();

for (let index = 0; index < songs.length; index++) {
  const song = songs[index];
  const expected = catalog[index];
  if (!expected) continue;
  const [expectedLanguage, expectedTitle, expectedArtist] = expected;
  if (song.id !== index + 1) errors.push(`Expected id ${index + 1}, found ${song.id}`);
  if (song.languageCode !== expectedLanguage) errors.push(`#${song.id} expected language ${expectedLanguage}, found ${song.languageCode}`);
  if (song.title !== expectedTitle) errors.push(`#${song.id} expected title "${expectedTitle}", found "${song.title}"`);
  if (song.artist !== expectedArtist) errors.push(`#${song.id} expected artist "${expectedArtist}", found "${song.artist}"`);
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

for (let i = 1; i <= expectedCount; i++) if (!ids.has(i)) errors.push(`Missing song #${i}`);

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

console.log(`✓ ${expectedCount} songs match the catalog manifest, with ${videos.size} unique YouTube IDs and complete records`);
console.log("  Confidence:", byConfidence);
console.log("  Languages:", byLanguage);
