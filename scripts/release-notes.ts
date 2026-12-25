// Prints the notes of a release: its section of CHANGELOG.md. `node scripts/release-notes.ts v1.2.3` is the release's
// guard too, and fails unless the tag, the manifests and the changelog agree. Without a tag it is a rehearsal, and
// prints what the next release would say.

import { readFileSync } from "node:fs";
import { join } from "node:path";

/** What a release is made of: the manifest owns the version, the npm files follow it. */
export interface ReleaseFiles {
	readonly manifest: string;
	readonly npmVersions: readonly (string | undefined)[];
	readonly changelog: string;
}

/** The notes of `tag`'s release, or of the coming one without a tag. Throws, saying what to change. */
export function releaseNotes({ manifest, npmVersions, changelog }: ReleaseFiles, tag?: string): string {
	if (npmVersions.some((version) => version !== manifest))
		throw new Error(`plugin.json is at ${manifest}: set that version in package.json and package-lock.json too.`);
	if (tag === undefined) {
		const next = sectionOf(changelog, "Unreleased") ?? sectionOf(changelog, manifest);
		return next?.text || "Nothing in CHANGELOG.md yet.";
	}
	if (tag !== `v${manifest}`) throw new Error(`The tag is ${tag}, but plugin.json is at ${manifest}.`);
	const section = sectionOf(changelog, manifest);
	if (section === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(section.date) || section.text === "")
		throw new Error(`CHANGELOG.md needs its entries under "## [${manifest}] - <year-month-day>".`);
	return section.text;
}

/** The entry under `## [<name>] - <date>`, up to the next heading of its level. */
function sectionOf(changelog: string, name: string): { readonly date: string; readonly text: string } | undefined {
	for (const entry of changelog.split(/^## /m).slice(1)) {
		const [, named, date = ""] = /^\[([^\]]+)\](?: - (.*))?/.exec(entry) ?? [];
		if (named === name) return { date: date.trim(), text: entry.slice(entry.indexOf("\n") + 1).trim() };
	}
	return undefined;
}

/** The files of this repository. */
export function readReleaseFiles(root = join(import.meta.dirname, "..")): ReleaseFiles {
	const json = (file: string) => JSON.parse(readFileSync(join(root, file), "utf8"));
	const lock = json("package-lock.json");
	return {
		manifest: json("plugin.json").version,
		npmVersions: [json("package.json").version, lock.version, lock.packages[""].version],
		changelog: readFileSync(join(root, "CHANGELOG.md"), "utf8"),
	};
}

if (import.meta.main) {
	try {
		console.log(releaseNotes(readReleaseFiles(), process.argv[2]));
	} catch (error) {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	}
}
