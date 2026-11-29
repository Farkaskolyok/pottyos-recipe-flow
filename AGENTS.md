<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

- Apply sample quantity marking only to explicitly demo products through `packagingWeight`; use the same result in preview and master export so real product data remains unchanged.
- Pack sizes live on Product.packSizes (src/lib/recipe/packs.ts): spec lists all, Szövegterv is one DocModel per pack via packDocs(); never invent missing net weights.
- Document-specific overrides use Product.overrides keys `doc.<sheet|spec|pack>.<field>` with a required reason (docOverrides.ts); explicit overrides are excluded from cross-document diffs.
- Version comparison diffs flattened snapshots (versions.ts), recorded on approval or via "Verzió rögzítése".
- Admin changes to dictionary/rules/template settings are logged in Settings.adminAudit (adminAudit.ts).
