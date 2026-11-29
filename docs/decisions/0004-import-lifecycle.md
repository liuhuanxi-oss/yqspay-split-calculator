# ADR 0004: File cleanup belongs to its selected file

The DOM form is the editable source of truth; the last calculated result is a disposable validated snapshot. A generation token cancels pending imports when a later import, form edit or preset changes the user's intent. Invalid imports preserve the form and its existing valid result. Keep these responsibilities in app rather than adding a forwarding state service.

Observed browser failure: select slow file A, then slow file B; when A finishes, its unconditional finally block clears B's file input. The generation check protected calculation but not cleanup. Completion now clears the input only when it still contains the exact File captured by that operation. The latest successful import still resets its own input, allowing the same file to be selected again.

Five controlled browser scenarios verify old success/failure cannot clear a newer file, the newest result wins, edits/presets cancel a read, and an active read failure preserves the current result. Real File.text promises are delayed and released explicitly by the test; no production test hook or sleep is added. Both state and functional suites run in CI. Financial rules, result schema and CLI contracts remain unchanged.
