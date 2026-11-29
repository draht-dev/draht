// Reaches past the polls plugin's shared entry: refused at build (only `@example/polls/kind` is importable).
import { defineFacet } from "@draht/chord";
import { title } from "@example/polls/title";

export default defineFacet(() => void title);
