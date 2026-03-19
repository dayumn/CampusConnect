---
description: "Polish, optimize, and document a file for a production-ready portfolio without altering its functionality."
---

# Production Polish & Optimization Workflow

Please polish the file at `{{prompt}}`.

## Goal
Transform the code to be strictly "Industry Standard" for a senior-level technical review or GitHub portfolio. The focus is on readability, performance, documentation, and best practices. **CRITICAL: DO NOT change any existing features, logic, or user-facing functionality.**

## Workflow Steps:

### 1. Code Cleanup & Organization
- **Imports**: Group grouped logically with spaces between distinct categories (React/React Native → Third-party → Contexts → Services/Hooks → Component/Utils → Types).
- **Dead Code**: Remove unused variables, duplicate imports, commented-out old code, and unnecessary `console.log` statements.
- **Error Handling**: Upgrade basic logs in catch blocks to descriptive tags (e.g., `console.error('[FeatureName] Failed action:', error)`).

### 2. Industry-Standard Documentation
- **File-Level Header**: Add a top-level JSDoc/TSDoc comment explaining the purpose of the file in the context of the CampusConnect project.
- **Component/Function TSDoc**: Add JSDoc comments to every component, main function, and complex custom hook. Explain *what* it does, the parameters, and *why* specific approaches were taken if non-obvious.
- **Type Interfaces**: Ensure all TypeScript `interface` and `type` definitions have brief descriptions for complex properties.

### 3. React Native & UX Optimization (No logic changes)
- **Memoization**: Add `useMemo` for heavy derived state and `useCallback` for functions passed down to child components or used in `FlatList` elements.
- **FlatList Best Practices**: Ensure `change` handlers for lists and items do not recreate functions on every render unless necessary. Check `keyExtractor` and render components.
- **Animations**: Verify that any `Animated` APIs include `useNativeDriver: true` where supported to prevent UI thread blocking.
- **useEffect Cleanups**: Verify that realtime subscriptions (like Supabase channels) and listeners consistently return cleanup functions to prevent memory leaks.

### 4. Code "Humanization"
- **Naming**: If variable names are vague (e.g., `d`, `temp`, `handlePress`), safely rename them to be hyper-descriptive (e.g., `fetchedData`, `tempImageUri`, `handleClaimSubmit`) across the entire file.
- **Early Returns**: Flatten nested `if` statements using early returns (guard clauses) to improve readability.

## Execution
1. Read the file completely.
2. Provide a short bulleted list of the optimizations and documentation you plan to apply.
3. Use your file editing tools to apply the updates.
4. Perform a final validation that zero functionality was changed.