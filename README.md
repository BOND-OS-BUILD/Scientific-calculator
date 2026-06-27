# Scientific Calculator

A premium, production-grade scientific calculator built entirely with **HTML5, CSS3, and vanilla JavaScript (ES6+)** — no frameworks, no libraries. Glassmorphic UI, full scientific function set, history, memory, and theming.

![Calculator preview](assets/preview.png)

---

## Overview

This project is a fully self-contained scientific calculator web app designed to feel like a native product — smooth animations, ripple feedback, persistent history and theme, and a clean class-based architecture under the hood. It runs entirely client-side with zero build step and zero dependencies.

---

## Features

- **Core arithmetic** — addition, subtraction, multiplication, division, percentage, modulus
- **Powers & roots** — square, cube, power (x^y), square root, cube root, nth root
- **Trigonometry** — sin, cos, tan with inverse (asin, acos, atan) and hyperbolic (sinh, cosh, tanh) variants, Degree/Radian toggle
- **Logarithms & exponentials** — ln, log10, e^x, 10^x, exp
- **Constants** — π, Euler's number (e), previous answer (Ans)
- **Memory** — MC, MR, M+, M−, MS with visual indicator
- **Utility** — factorial, absolute value, reciprocal, random number
- **History panel** — persisted in LocalStorage, click to restore, delete individual entries, clear all, timestamps
- **Undo / Redo** for expression edits
- **Copy result** to clipboard
- **Dark / Light themes** with persistence and animated transition
- **Full keyboard support**
- **Accessible** — ARIA labels, focus rings, screen-reader friendly, touch-friendly tap targets
- **Robust error handling** — division by zero, invalid roots/logs, factorial limits, overflow, syntax errors, mismatched parentheses
- **Responsive** — desktop, tablet, and mobile layouts

---

## Screenshots

Place screenshots in the `screenshots/` directory and reference them here, e.g.:

```
screenshots/dark-mode.png
screenshots/light-mode.png
screenshots/mobile.png
```

---

## Installation

No build tools or dependencies required.

```bash
git clone https://github.com/your-username/scientific-calculator.git
cd scientific-calculator
```

Then simply open `index.html` in a browser, or serve it with any static server:

```bash
npx serve .
# or
python -m http.server 8080
```

---

## Usage

1. Open the app in your browser.
2. Type numbers and operators using the on-screen keypad or your physical keyboard.
3. Use the scientific button grid for trigonometric, logarithmic, and power functions.
4. Toggle **2nd** for alternate functions, **INV** for inverse trig, and **DEG/RAD** for angle mode.
5. Press `=` or **Enter** to evaluate.
6. Open the history icon in the header to view, restore, or delete past calculations.
7. Toggle the theme icon to switch between dark and light mode — your preference is saved automatically.

---

## Keyboard Shortcuts

| Key                | Action                  |
|---------------------|--------------------------|
| `0`–`9`             | Number input             |
| `+` `-` `*` `/`     | Basic operators           |
| `%`                 | Percentage / modulus       |
| `^`                 | Power                      |
| `(` `)`             | Parentheses                |
| `.`                 | Decimal point              |
| `Enter` / `=`       | Evaluate expression         |
| `Escape`            | All Clear (AC)              |
| `Delete`            | Clear Entry (CE)             |
| `Backspace`         | Delete last character          |
| `Ctrl/Cmd + C`      | Copy result                  |
| `Ctrl/Cmd + Z`      | Undo                          |
| `Ctrl/Cmd + Y`      | Redo                          |

---

## Scientific Functions Reference

| Category       | Functions                                                  |
|-----------------|--------------------------------------------------------------|
| Arithmetic      | `+` `−` `×` `÷` `%` `mod`                                       |
| Powers / Roots  | `x²` `x³` `x^y` `√x` `∛x` `ⁿ√x`                                   |
| Trigonometry    | `sin` `cos` `tan` `asin` `acos` `atan` `sinh` `cosh` `tanh`          |
| Logarithms      | `log10` `ln` `eˣ` `10ˣ`                                              |
| Constants       | `π` `e` `Ans`                                                          |
| Other           | `x!` `\|x\|` `1/x` `Rnd`                                                  |

---

## Project Structure

```
scientific-calculator/
├── index.html          # App markup & layout
├── style.css            # Theming, layout, animations
├── script.js             # Calculator logic (classes/modules)
├── README.md              # This file
├── LICENSE                 # MIT License
├── .gitignore               # Ignore rules
└── assets/
    ├── favicon.svg            # App icon
    ├── icons/                  # Additional iconography
    └── preview.png              # README preview image
└── screenshots/                  # App screenshots
```

### Architecture

The JavaScript is organized into focused, single-responsibility classes:

- **`MathEngine`** — tokenizes and evaluates expressions without `eval()`, handles all math functions and domain validation
- **`DisplayManager`** — renders the expression/result, formats numbers (thousands separators, scientific notation)
- **`HistoryManager`** — persists and manages calculation history in LocalStorage
- **`MemoryManager`** — handles MC / MR / M+ / M− / MS state
- **`ThemeManager`** — dark/light theme switching and persistence
- **`KeyboardController`** — maps physical keyboard events to calculator actions
- **`Calculator`** — orchestrator that wires up the DOM, state, and all managers above

---

## Deployment

This is a static site — deploy it anywhere that serves static files:

**GitHub Pages**
```bash
git push origin main
# Enable Pages in repo settings, root directory
```

**Netlify**
```bash
netlify deploy --prod
```

**Vercel**
```bash
vercel --prod
```

No environment variables, build commands, or server runtime required.

---

## Customization

- **Colors** — edit the CSS variables at the top of `style.css` (`--primary`, `--accent`, `--danger`, `--bg`, etc.)
- **Layout** — grid templates in `.pad`, `.sci-pad`, `.num-pad` control button arrangement
- **Functions** — extend `MathEngine.applyFunc()` and add a corresponding button in `index.html`
- **History limit** — change the `100` cap in `HistoryManager.add()`

---

## Future Roadmap

- [ ] Unit conversion mode
- [ ] Graphing mode for single-variable functions
- [ ] Equation solver (linear/quadratic)
- [ ] Multi-language support
- [ ] PWA offline support with installable manifest

---

## Contributing

Contributions are welcome:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes with clear messages
4. Open a pull request describing the change and rationale

Please keep the project dependency-free (vanilla HTML/CSS/JS only) and maintain the existing code style.

---

## License

Released under the [MIT License](LICENSE).

---

## Author

Built as a demonstration of a production-quality vanilla JavaScript application — clean architecture, accessibility, and polished UI/UX without relying on any frameworks.
