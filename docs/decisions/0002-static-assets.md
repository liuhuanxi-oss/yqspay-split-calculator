# ADR 0002: One public asset contract

Build and serve import the same assets/MIME manifest. Old duplicated lists and extension maps are deleted. Generated dist is cleaned only after verifying its resolved path is exactly the project's dist directory.

Tests independently preserve six public paths, bytes/MIME/security headers, HTML/module dependency closure and 404 behavior for private/unlisted files. They seed obsolete JS and a synthetic .env in dist and require a clean output set. split.css remains a comment-only public compatibility URL. No cross-repository runtime package is introduced; these tools must remain independently clonable/deployable.
