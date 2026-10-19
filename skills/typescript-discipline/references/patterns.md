# TypeScript house conventions

The forms the rule table in `SKILL.md` expects where the language leaves a choice.

## Brand shape

```ts
type AgentId = string & { readonly __brand: "AgentId" };
```

Use this `readonly __brand` shape for every brand; the parse function that validates the raw value is the one place that casts to it. Brand a primitive only when a raw value could plausibly be passed where the branded one is expected, not by reflex.

## One discriminant name

Pick one discriminant field (`kind`, `type`, or `tag`) per codebase and use it in every union.

## Exhaustiveness forms

```ts
// value-returning switch
default: {
  const _exhaustive: never = s;
  return _exhaustive;
}

// statement switch
default: {
  const _exhaustive: never = s;
  void _exhaustive;
}
```

## Boundary parsing

- Wire formats (proto, JSON-RPC): parse with unknown fields ignored, so forward-compatible changes don't break old clients.
- Persisted JSON: store a versioned blob and parse it inside a try/catch.
- Expose domain types across the boundary, not transport, storage, or framework types.

## Object args

Pass one object instead of positional arguments: `openFile({ uri, selection })`, not `openFile(uri, selection)`. Skip this on hot paths (per-frame render, tokenizers, parsers, any tight loop) where the allocation cost matters.
