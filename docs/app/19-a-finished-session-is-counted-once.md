# Interpretation 19: A finished session is counted once

19. **A finished session is counted once.** `sessionFinished` reaches the collection exactly once per finished session (tested). If the skill-model save fails, the engine does not re-emit it; a session played again after a reload is a new session and earns its own egg.
