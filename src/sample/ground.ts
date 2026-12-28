import { sampleRole } from "./role";
import { emptySample, standIn } from "./store";

// The first thing the site does (src/main.tsx): every module after this one reads and writes the
// store of the look round, when there is one.
const role = sampleRole();
if (role) {
  standIn(role);
  document.documentElement.dataset.sample = role;
} else
  try {
    // A page that is being left saves once more: that goes too.
    emptySample();
  } catch {
    // This browser keeps nothing.
  }
