# Darija Drills: native desktop (GPUI prototype)

This explores a native desktop version of the site, built on [GPUI](https://gpui.rs), the GPU-rendered UI framework from Zed.
It covers one drill, **Verbs**. The rest of the site is not ported.

![The verb drill after a wrong answer](docs/screenshot.png)

## Run

```sh
cd desktop
cargo run --release
```

It reads `../data/` (the website's JSON), so you don't need to copy or convert anything. Set `DARIJA_DATA=/path/to/data` to run it from somewhere else.

Linux needs the usual GPUI system packages:
`libxkbcommon-dev libxkbcommon-x11-dev libwayland-dev libvulkan-dev libfontconfig-dev`, plus a Vulkan driver.
macOS needs Xcode with the Metal toolchain. Windows works with stock MSVC.

Keys: **1–4** answer · **Enter / Space / →** next · **E** switches between the table and examples · **S** cycles the script (arabizi, Arabic, both).

## What's ported

| Web | Here |
|---|---|
| `assets/verbs-data.js`: load verbs, build the future, `negate`, `halfNegations` | `src/data.rs` |
| `common.js` `norm` (typed-answer matching) | `src/data.rs` `norm` (ported and tested, not used in the UI yet) |
| `assets/verbs.js` pool + `render` (choices: half-negations first, then the same tense, then the other tense) | `src/drill.rs` `rebuild_pool`, `next_question` |
| `quiz.js` trait weights (√ of the product; a miss adds 1 up to 8, a hit multiplies by 0.9 down to 0.3), streak, best, Weak, per-day history | `src/drill.rs` `grade`, `weak_traits` |
| `exampleTable` ranking (same person and polarity first) | `after_panel` in `src/main.rs` |
| Gruvbox tokens from `style.css` | `mod c` in `src/main.rs` |

Progress is saved to `<data dir>/darija-drills/progress.json` (`~/.local/share` on Linux, `~/Library/Application Support` on macOS).
The JSON uses the same shape as the site's `darija:verbs` and `darija:history` localStorage keys, so you could import from or export to the browser later.

## Findings

- **Arabic works.** GPUI shapes and lays out right-to-left Arabic correctly: joined letters, correct order. It does this through cosmic-text on Linux and the system text stack on macOS and Windows. I picked the font per OS: Noto Naskh Arabic, Geeza Pro, Segoe UI. Mixed-direction runs inside one line haven't been tested.
- **The layout maps well from the CSS.** GPUI's Tailwind-style builders (`flex`, `gap_3`, `rounded_lg`, `hover`) fit `style.css` closely. The whole drill screen is about 550 lines.
- **Keyboard-first suits desktop.** `on_key_down` on a focused root gives 1–4, Enter and so on with no plumbing.
- **There's no text input built in.** GPUI ships no text field; Zed's `examples/input.rs` is about 700 lines of IME and selection handling. The site's **Type** mode needs either a copy of that example or [`gpui-component`](https://github.com/longbridge/gpui-component), which also has buttons, tabs, a sidebar and themes, and would shrink this code.
- **Building has rough edges.** The crates.io release (`gpui 0.2.2`) is behind Zed's main branch. Its HTTP client pulls in `xattr 0.2.3`, which no longer compiles against current `libc`. `vendor/xattr` carries a one-line fix (`ENOATTR` is `ENODATA` on Linux) through `[patch.crates-io]`. Depending on gpui by git rev is the other option, but the API changes often.
- **Binary size:** a release build is 25 MB, or 19 MB stripped, on Linux. The lockfile holds about 700 crates, so the first build takes a few minutes.

## Where it could go

1. Hold several drills in one window, with the sidebar as navigation: Verbs, Nouns, Prepositions, Match, Order. Most `render()` functions on the site become a `fn next_question() -> Question` like the one here. Build-the-sentence mode (`order.js`) needs draggable or clickable tiles, which GPUI handles well.
2. Add the topic and verb-type filters, starred verbs and a dictionary view. A `uniform_list` handles 700 rows with no effort.
3. Add Type mode, using `gpui-component`'s `Input`.
4. Port the Progress page. GPUI has no chart widget, but per-day bars are easy to draw with divs, or with `canvas` and paths.
5. Embed `data/` with `include_str!` or `include_dir` for a single self-contained binary. Then bundle a `.app`, `.msi` or AppImage with `cargo-bundle` or `cargo-packager`.
6. Share the drill logic. If the web and desktop versions should stay in step, move `data.rs` and `drill.rs` into a small `darija-core` crate. The web could then use it through wasm later, or the two can stay as parallel implementations checked against the same tests.
