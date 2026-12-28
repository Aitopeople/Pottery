# Custom effects

When the catalog does not have the look (`pottery-immersive`). For a picture that is not a shader layer see its I11.

1. Build the closest stack from [the looks](looks.md) and read its filmstrip. Keep it only if the requested features survive. A custom renderer is also an option (I6).
2. Split the look into generator, warp, color mapping, mask, finish and interaction. Only the part the catalog lacks is new.
3. Copy the closest effect: `pottery add effect <closest> --as <new-name>`. Read the technique card for that part (`effects/techniques/` in the design system; `system.dir` in `pottery info --json` says where) and the chunk reference (`effects/std/REFERENCE.md`).
4. Write it with standard chunks only: the ones in `uses` are all the GLSL may call. Colors arrive as props, and loops have constant bounds.
   - A generator that declares `reveal` gets its intro from the compiler, so its GLSL neither reads `c.reveal` nor calls `finish_applyReveal`. To place the intro by hand declare `reveal: "none"`.
   - GLSL that reads `c.dark` declares `themes` (`ink` or `own`), and `themes` without a `c.dark` branch is an error.
   - Read ideas anywhere and write the code yourself. Never copy from React Bits, LYGIA or Shadertoy; credit structure or constants taken from MIT or Apache sources in the file.
5. Run `pottery verify --effect <new-name>`: compile errors at your line, the measured tier next to the declared one, and each story's filmstrip.
6. Over its tier: fewer octaves, then fewer warp levels, then a smaller loop; only then declare `T2`.
7. Declare its inputs, light treatment, still image, source failure and teardown. A second mount leaves one listener and one loop, and removal leaves none.
8. Write `effect.md` and `effect.ko.md`: the split, the cards and sources used, and when not to use it.
