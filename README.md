# Equal Share Press — Exploration Workbench v0.2

A dependency-free browser application for maintaining a version-controlled registry of mathematical explorations. GitHub stores the registry; the editor runs locally. No backend or third-party scripts are required. The included 30 records are provisional; no source locations, publication approvals, or testing results have been invented.

## Files

- `tools/workbench.html`: standalone authoring interface (HTML, CSS, JavaScript).
- `registry/registry.json`: initial 30-record inventory, schema version 2.
- `registry/registry.schema.json`: JSON Schema Draft 2020-12.
- `tests/test_workbench.py`: eight Chromium interface tests with an in-memory GitHub API mock.
- `tools/update_csp.py`: refreshes the script integrity hash after editing the HTML.

## Installation / upgrading from v0.1

**New repository:** copy the contents of this package into the root of `equalsharepress/special-functions`. Commit the files. The repository must contain `registry/registry.json` before the workbench can load it. Default branch is `main`.

**Existing repository with edits:** do not overwrite the existing `registry/registry.json` with the supplied seed. Back up or commit the existing registry first. Replace `tools/workbench.html`, add the schema and optional testing/development files, and merge any useful README changes rather than replacing your own documentation blindly. Open the new workbench, load the existing GitHub registry, and review the in-memory migration. Commit it explicitly to write schema version 2. All original exploration IDs and unrelated metadata are preserved; nonempty legacy source fields are transferred to an implementation object, and empty unknown source placeholders become an empty array. Old v0.1 editors cannot edit schema v2. Git history retains the pre-migration file.

## Running the editor

Download or clone a trusted copy of the repository. Double-click `tools/workbench.html` and either import the registry or load from GitHub. Alternatively, serve the repository root locally:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://localhost:8000/tools/workbench.html`. When served over HTTP, the adjacent registry is loaded as a local draft if available. Loading from GitHub is still required before direct commits. GitHub's repository browser displays HTML source, not a running app. A private repository and locally executed editor are recommended; public GitHub Pages hosting is not necessary for the workbench.

## GitHub authentication

Create a [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new), select the Equal Share Press organization as resource owner and the `special-functions` repository only, and grant Contents read/write (Metadata read-only is implicit). Set an expiration. Organization approval or branch protection may affect access. Do not share or commit the token. Enter it only in a trusted local editor. The app does not persist it in localStorage, cookies or the registry; it is retained in the password input during the page session. Your browser/password manager may offer its own storage; decline if unwanted. The Clear token button clears the input. Read-only access to a public registry can work without a token. Contents permission applies to the selected repository, not only the registry file.

The app uses GitHub's Contents REST API (version `2022-11-28`) with the current file SHA, and CORS support. See [API documentation](https://docs.github.com/en/rest/repos/contents?apiVersion=2022-11-28). A restrictive content security policy allows the bundled script by hash and limits network connections to the page origin and GitHub API. It is not a substitute for a trustworthy local copy. Redirected API requests are rejected rather than forwarded. No external JavaScript libraries are loaded.

## Normal workflow

1. Open GitHub connection. Check owner, repository, branch and path. Enter the token and click Load from GitHub.
2. Select an exploration. Search and filter by chapter, stage or disposition. The editor tabs separate overview, implementations, validation, publication and notes.
3. Record multiple source locations independently. For example, add an Observable notebook and a local HTML implementation to the same exploration. Source version is an author-provided label, not an automatically detected Git revision.
4. Run Validate. This checks structure, IDs, alias uniqueness (case-insensitive), URLs and known field types. The included JSON Schema describes the structure; the browser performs its own dependency-free checks including rules JSON Schema alone does not cover. Validation is not mathematical, mobile, or publication certification.
5. Click Review & commit. Inspect the target and record/field differences, enter a commit message, then explicitly confirm. GitHub creates a commit and returns the new file SHA. No automatic commits occur.
6. Export JSON at any point for local backup; export does not commit. Invalid drafts are exportable under a distinct filename for recovery, but must be fixed manually before importing or committing.

### Conflicts and imported drafts

If a commit fails (including a timeout), the draft is kept and further commits are disabled until a successful remote reload. Export your draft first. Verify the remote file because a timeout does not prove the write failed. Compare changes with Git history, reload the latest remote registry, and manually reconcile any overlapping edits. Importing JSON after loading GitHub can replace the entire local working copy against the loaded SHA; it does **not** merge records or detect whether the imported file is stale. Inspect the complete commit review and reconcile carefully before saving. Importing without a GitHub baseline only creates a local draft. Configuration changes disable commits until the target matches the loaded baseline or is reloaded. During API requests editing and other actions are disabled.

## Data model

Each exploration retains an immutable ID in the editor, chapter/section, pedagogical objective, stage, disposition, notes and backlog. `implementations[]` records source type, URL, original filename, standalone HTML path, version and notes. Validation fields record author assessments of mathematics, desktop/mobile/offline operation and design-system conformance. Publication fields distinguish the publisher URL, alias, redirect destination, release path, release version, and explicit author approval. Published/aliased records cannot be deleted in the ordinary editor; use archived disposition. Imports can still replace records, so review changes carefully. No automatic readiness gate, QR generation, redirects, deployment, link checking or GitHub source discovery is implemented yet.

## Testing and development

To run the browser harness (optional; not required to use the workbench):

```sh
pip install playwright
python -m playwright install chromium
python tests/test_workbench.py
```

If system Chromium is installed at `/usr/bin/chromium`, the harness uses it; set `CHROMIUM_PATH` to another executable if needed. The tests inject the actual HTML into Chromium and replace `fetch` with simulated responses. They cover save/revert/repeated SHA updates, conflict handling, target and token controls, multiple implementations, schema migration/import, malformed data, duplicate aliases/recovery export and a 390-pixel viewport. They do not exercise real HTTP/CORS, authentication, physical devices or branch protection. The original eight tests passed during v0.2 development; v0.3 adds two focused tests. The original seed also passed Draft 2020-12 schema validation.

After editing the JavaScript in the HTML, run `python tools/update_csp.py` to refresh its CSP SHA-256 hash. Otherwise browsers will block the modified script. Run tests after changes. The single HTML approach remains deliberate for portability; separate modules can be introduced when the application grows.

## Workbench v0.3: change requests and phone preview

The **Changes** tab records one request at a time, with a stable ID, creation date, status, resolution notes and an optional pull-request URL. Use Pending, In development, Ready for review, Accepted, or Tabled; completed and tabled requests remain in the record. The **Open changes only** checkbox filters the list to records with pending, in-development or ready-for-review requests. The existing free-text `backlog` is preserved. `changeRequests` is an optional schema-v2 field; no registry migration or rewrite is required. Additions are local drafts until you use the existing **Review & commit** workflow. The workbench does not automatically implement or commit exploration changes.

The **Preview** tab has a sandboxed iframe with 360 × 800, 393 × 852 and 430 × 932 CSS-pixel presets, rotation, reload, an open-full-page link and quick change-request entry. It defaults to the deployed Equal Share Press GitHub Pages exploration and can instead load a local candidate at a fixed loopback origin. Select Local candidate and, from the root of a local working copy containing the proposed HTML and assets, run:

```sh
python -m http.server 8765 --bind 127.0.0.1
```

This is only a static file server; no new backend, build system or deployment is required. Refresh the preview after saving a local edit. To preview a proposed pull request, check out its branch in a clean local working copy (or copy the candidate HTML and its assets into a disposable working copy). The deployed Pages version does not automatically follow a pull request. A preview does not write to GitHub. Review the result, then commit local edits or merge the proposed PR as appropriate.

Security: the iframe is restricted to scripts (no `allow-same-origin`, top navigation or popups), sends no referrer, and receives no workbench token. Its allowed frame origins are the publisher's GitHub Pages origin and `http://127.0.0.1:8765`. Preview URLs are built from constrained repository-relative HTML paths, not arbitrary implementation URLs. Open full page opens a new tab with no opener. Sandbox origin isolation can block local or remote asset requests that lack CORS support; use Open full page and optional Chrome DevTools device emulation for such explorations. A fixed-size iframe tests responsive layout, not mobile hardware, mobile user-agent, DPR or touch emulation. Use a trusted local workbench copy for token entry, and serve only a trusted working copy.

The browser harness now uses a deterministic three-record fixture instead of the live registry, with additional tests for change requests and preview controls. It uses simulated GitHub responses and preview URLs; it is optional and does not test real mobile hardware, authentication, actual asset requests or GitHub Pages deployment.

## Workbench v0.4: common changes and preview QR

Use **Common changes** in the toolbar for collection-wide design, shared-library and workbench requests. They are stored in optional top-level `commonChangeRequests`, with the same fields/statuses as per-exploration requests and collection-prefixed IDs. Common changes do not create a fake exploration record or an index entry. Existing schema-v2 registries remain valid. The commit review includes the complete before/after common request list. Save-status text explains why Review & commit may be disabled. Add requests, review the draft, then explicitly commit to GitHub; the editor does not autosave.

The Preview tab displays a locally generated QR code for the selected deployed GitHub Pages exploration. It includes a four-module quiet zone, uses QR version 6-L byte mode, and does not contact a QR service. It is a development link, not a permanent book QR code. Local candidate mode intentionally shows no QR code because loopback addresses refer to the scanning phone itself. Review proposed local versions with the desktop preview; phone testing uses the deployed version. No shared CSS or JavaScript migration is made until concrete common requests are reviewed.
