// The release's guard and its notes.
import assert from "node:assert/strict";
import { it } from "node:test";
import { type ReleaseFiles, readReleaseFiles, releaseNotes } from "../scripts/release-notes.ts";

const files: ReleaseFiles = {
	manifest: "1.2.0",
	npmVersions: ["1.2.0", "1.2.0"],
	changelog: "## [1.2.0] - 2026-01-02\n\n### Added\n\n- New.\n\n## [1.1.0] - 2026-01-01\n\n- Old.\n",
};

it("reads the notes of the tagged version alone", () => {
	assert.equal(releaseNotes(files, "v1.2.0"), "### Added\n\n- New.");
});

it("refuses a tag, a manifest or a changelog that does not agree", () => {
	assert.throws(() => releaseNotes(files, "v1.3.0"), /The tag is v1\.3\.0, but plugin\.json is at 1\.2\.0/);
	assert.throws(() => releaseNotes({ ...files, npmVersions: ["1.1.0"] }, "v1.2.0"), /package\.json/);
	for (const changelog of [
		"## [Unreleased]\n\n- New.\n",
		"## [1.2.0]\n\n- New.\n",
		"## [1.2.0] - 2026-01-02\n\n## [1.1.0] - 2026-01-01\n\n- Old.\n",
	])
		assert.throws(() => releaseNotes({ ...files, changelog }, "v1.2.0"), /CHANGELOG\.md needs its entries/);
});

it("rehearses without a tag, on what is not released yet", () => {
	assert.equal(releaseNotes({ ...files, changelog: `## [Unreleased]\n\n- Next.\n\n${files.changelog}` }), "- Next.");
	assert.equal(releaseNotes(files), "### Added\n\n- New.");
});

it("finds this repository's own versions in step", () => {
	assert.notEqual(releaseNotes(readReleaseFiles()), "");
});
