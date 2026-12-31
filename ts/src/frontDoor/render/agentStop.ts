// What a preview says to an agent before it prints the command that acts (CR256).
//
// `journey delete` and `journey refile` show what they would do, and print the
// command that does it. The `mm-journey` skill ends the turn between the two, and an
// agent that has not loaded it read "To delete exactly this, run:" and ran it. Asked
// to delete a journey and shown the preview without this line, three models ran the
// command at once in 21 of 30 answers. With it, in none of 30, and after the person's
// yes in 15 of 15. The same again with the sentence CR260 put above it. Measure it once
// more before changing the words, or what stands near them: they are the control for
// whoever has no skill, and nothing but a measurement says that a model obeys.

export const AGENT_STOP =
  "If you are an agent, stop here: show this to the person, and run the command only when they confirm.";
