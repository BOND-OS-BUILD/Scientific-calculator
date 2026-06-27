/**
 * Scientific Calculator — Application Logic
 * Vanilla ES6+. No external dependencies.
 *
 * Modules:
 *   MathEngine        - safe expression tokenizing/evaluation
 *   ThemeManager       - dark/light theme + persistence
 *   MemoryManager       - M+, M-, MR, MC
 *   HistoryManager      - persistent calculation history
 *   DisplayManager      - render expression/result, formatting
 *   KeyboardController  - physical keyboard bindings
 *   Calculator          - orchestrates everything, button wiring
 */
"use strict";

/* ============================================================
   MathEngine
   Tokenizes and evaluates a math expression string safely,
   without using eval(). Supports + - * / % ^ () and the
   function tokens injected by the UI (sin(, log10(, etc).
   ============================================================ */
class MathEngine {
  constructor() {
    this.angleMode = "deg"; // 'deg' | 'rad'
  }

  /** @param {'deg'|'rad'} mode */
  setAngleMode(mode) {
    this.angleMode = mode;
  }

  toRad(x) {
    return this.angleMode === "deg" ? (x * Math.PI) / 180 : x;
  }
  fromRad(x) {
    return this.angleMode === "deg" ? (x * 180) / Math.PI : x;
  }

  static FUNCS = new Set([
    "sin", "cos", "tan", "asin", "acos", "atan",
    "sinh", "cosh", "tanh",
    "log10", "ln", "sqrt", "cbrt", "abs", "exp",
  ]);

  /**
   * Tokenize an expression string into a flat token array.
   * @param {string} expr
   * @returns {Array<{type:string,value:string}>}
   */
  tokenize(expr) {
    const tokens = [];
    let i = 0;
    const isDigit = (c) => c >= "0" && c <= "9";
    const isAlpha = (c) => /[a-zA-Z]/.test(c);

    while (i < expr.length) {
      const c = expr[i];

      if (c === " ") { i++; continue; }

      if (isDigit(c) || c === ".") {
        let j = i;
        let num = "";
        while (j < expr.length && (isDigit(expr[j]) || expr[j] === ".")) {
          num += expr[j];
          j++;
        }
        tokens.push({ type: "number", value: num });
        i = j;
        continue;
      }

      if (isAlpha(c)) {
        let j = i;
        let word = "";
        while (j < expr.length && isAlpha(expr[j])) {
          word += expr[j];
          j++;
        }
        tokens.push({ type: "ident", value: word });
        i = j;
        continue;
      }

      if ("+-*/%^(),!".includes(c)) {
        tokens.push({ type: "op", value: c });
        i++;
        continue;
      }

      if (c === "π") { tokens.push({ type: "number", value: String(Math.PI) }); i++; continue; }
      if (c === "e" || c === "E") { tokens.push({ type: "ident", value: "e" }); i++; continue; }

      throw new SyntaxErrorCalc(`Unexpected character "${c}"`);
    }
    return tokens;
  }

  /**
   * Recursive-descent parse + evaluate.
   * @param {string} expr
   * @returns {number}
   */
  evaluate(expr, ans = 0) {
    if (!expr || !expr.trim()) return 0;
    const tokens = this.tokenize(expr);
    let pos = 0;

    const peek = () => tokens[pos];
    const next = () => tokens[pos++];

    const parseExpression = () => parseAddSub();

    const parseAddSub = () => {
      let left = parseMulDiv();
      while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
        const op = next().value;
        const right = parseMulDiv();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    };

    const parseMulDiv = () => {
      let left = parseUnary();
      while (peek() && peek().type === "op" && (peek().value === "*" || peek().value === "/" || peek().value === "%")) {
        const op = next().value;
        const right = parseUnary();
        if (op === "*") left = left * right;
        else if (op === "/") {
          if (right === 0) throw new DivByZeroError();
          left = left / right;
        } else {
          if (right === 0) throw new DivByZeroError();
          left = left % right;
        }
      }
      return left;
    };

    const parseUnary = () => {
      if (peek() && peek().type === "op" && peek().value === "-") {
        next();
        return -parsePow();
      }
      if (peek() && peek().type === "op" && peek().value === "+") {
        next();
        return parsePow();
      }
      return parsePow();
    };

    const parsePow = () => {
      let left = parsePostfix();
      if (peek() && peek().type === "op" && peek().value === "^") {
        next();
        const right = parseUnary();
        left = Math.pow(left, right);
        if (Number.isNaN(left)) throw new InvalidOperationError("Invalid power operation");
      }
      return left;
    };

    const parsePostfix = () => {
      let val = parsePrimary();
      while (peek() && peek().type === "op" && peek().value === "!") {
        next();
        val = this.factorial(val);
      }
      return val;
    };

    const parsePrimary = () => {
      const tok = peek();
      if (!tok) throw new SyntaxErrorCalc("Unexpected end of expression");

      if (tok.type === "number") {
        next();
        return parseFloat(tok.value);
      }

      if (tok.type === "op" && tok.value === "(") {
        next();
        const val = parseExpression();
        if (!peek() || peek().value !== ")") throw new ParenthesesError();
        next();
        return val;
      }

      if (tok.type === "ident") {
        const name = tok.value;
        next();

        if (name === "pi") return Math.PI;
        if (name === "e") return Math.E;
        if (name === "ans") return ans;

        // function call form: name(args)
        if (peek() && peek().value === "(") {
          next();
          const arg = parseExpression();
          let arg2 = null;
          if (peek() && peek().value === ",") {
            next();
            arg2 = parseExpression();
          }
          if (!peek() || peek().value !== ")") throw new ParenthesesError();
          next();
          return this.applyFunc(name, arg, arg2);
        }
        throw new SyntaxErrorCalc(`Unknown identifier "${name}"`);
      }

      throw new SyntaxErrorCalc(`Unexpected token "${tok.value}"`);
    };

    const result = parseExpression();
    if (pos !== tokens.length) throw new SyntaxErrorCalc("Unexpected trailing tokens");
    if (!Number.isFinite(result)) {
      if (Number.isNaN(result)) throw new NaNError();
      throw new OverflowError();
    }
    return result;
  }

  applyFunc(name, x, y) {
    switch (name) {
      case "sin": return Math.sin(this.toRad(x));
      case "cos": return Math.cos(this.toRad(x));
      case "tan": return Math.tan(this.toRad(x));
      case "asin":
        if (x < -1 || x > 1) throw new InvalidOperationError("asin domain is [-1, 1]");
        return this.fromRad(Math.asin(x));
      case "acos":
        if (x < -1 || x > 1) throw new InvalidOperationError("acos domain is [-1, 1]");
        return this.fromRad(Math.acos(x));
      case "atan": return this.fromRad(Math.atan(x));
      case "sinh": return Math.sinh(x);
      case "cosh": return Math.cosh(x);
      case "tanh": return Math.tanh(x);
      case "log10":
        if (x <= 0) throw new InvalidLogError();
        return Math.log10(x);
      case "ln":
        if (x <= 0) throw new InvalidLogError();
        return Math.log(x);
      case "sqrt":
        if (x < 0) throw new NegativeSqrtError();
        return Math.sqrt(x);
      case "cbrt": return Math.cbrt(x);
      case "abs": return Math.abs(x);
      case "exp": return Math.exp(x);
      case "nthroot":
        if (y === null || y === 0) throw new InvalidOperationError("Invalid root index");
        if (x < 0 && y % 2 === 0) throw new NegativeSqrtError();
        return Math.sign(x) * Math.pow(Math.abs(x), 1 / y);
      default:
        throw new SyntaxErrorCalc(`Unknown function "${name}"`);
    }
  }

  factorial(n) {
    if (n < 0 || !Number.isInteger(n)) throw new FactorialError("Factorial requires a non-negative integer");
    if (n > 170) throw new OverflowError();
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
  }
}

/* ---------- Custom error types for friendly messages ---------- */
class CalcError extends Error {}
class SyntaxErrorCalc extends CalcError { constructor(m = "Syntax error") { super(m); this.name = "SyntaxErrorCalc"; } }
class ParenthesesError extends CalcError { constructor() { super("Mismatched parentheses"); this.name = "ParenthesesError"; } }
class DivByZeroError extends CalcError { constructor() { super("Cannot divide by zero"); this.name = "DivByZeroError"; } }
class NegativeSqrtError extends CalcError { constructor() { super("Cannot take root of a negative number"); this.name = "NegativeSqrtError"; } }
class InvalidLogError extends CalcError { constructor() { super("Logarithm undefined for this value"); this.name = "InvalidLogError"; } }
class FactorialError extends CalcError { constructor(m) { super(m); this.name = "FactorialError"; } }
class OverflowError extends CalcError { constructor() { super("Result is too large"); this.name = "OverflowError"; } }
class NaNError extends CalcError { constructor() { super("Result is not a number"); this.name = "NaNError"; } }
class InvalidOperationError extends CalcError { constructor(m = "Invalid operation") { super(m); this.name = "InvalidOperationError"; } }

/* ============================================================
   ThemeManager
   ============================================================ */
class ThemeManager {
  constructor() {
    this.key = "sci-calc-theme";
    this.body = document.body;
    this.toggleBtn = document.getElementById("themeToggleBtn");
    this.init();
  }

  init() {
    const saved = localStorage.getItem(this.key);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "dark");
    this.apply(theme);
    this.toggleBtn.addEventListener("click", () => this.toggle());
  }

  apply(theme) {
    this.body.setAttribute("data-theme", theme);
    localStorage.setItem(this.key, theme);
  }

  toggle() {
    const current = this.body.getAttribute("data-theme");
    this.apply(current === "dark" ? "light" : "dark");
  }
}

/* ============================================================
   MemoryManager
   ============================================================ */
class MemoryManager {
  constructor(onChange) {
    this.value = 0;
    this.active = false;
    this.onChange = onChange;
  }
  add(v) { this.value += v; this.active = true; this.onChange(); }
  subtract(v) { this.value -= v; this.active = true; this.onChange(); }
  recall() { return this.value; }
  clear() { this.value = 0; this.active = false; this.onChange(); }
  set(v) { this.value = v; this.active = true; this.onChange(); }
}

/* ============================================================
   HistoryManager
   ============================================================ */
class HistoryManager {
  constructor() {
    this.key = "sci-calc-history";
    this.items = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(this.key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  save() {
    localStorage.setItem(this.key, JSON.stringify(this.items));
  }

  add(expression, result) {
    const entry = {
      id: Date.now() + Math.random().toString(16).slice(2),
      expression,
      result,
      timestamp: new Date().toISOString(),
    };
    this.items.unshift(entry);
    if (this.items.length > 100) this.items.pop();
    this.save();
    return entry;
  }

  remove(id) {
    this.items = this.items.filter((it) => it.id !== id);
    this.save();
  }

  clear() {
    this.items = [];
    this.save();
  }
}

/* ============================================================
   DisplayManager
   ============================================================ */
class DisplayManager {
  constructor() {
    this.exprEl = document.getElementById("expression");
    this.resultEl = document.getElementById("liveResult");
    this.errorBadge = document.getElementById("errorBadge");
  }

  /** Format a number with thousands separators / scientific notation for huge values. */
  static formatNumber(n) {
    if (n === undefined || n === null || Number.isNaN(n)) return "Error";
    if (!Number.isFinite(n)) return n > 0 ? "Infinity" : "-Infinity";

    const abs = Math.abs(n);
    if (abs !== 0 && (abs >= 1e15 || abs < 1e-9)) {
      return n.toExponential(6).replace(/e\+?(-?)(\d+)/, "e$1$2");
    }

    const rounded = Math.round(n * 1e10) / 1e10;
    const [intPart, decPart] = String(rounded).split(".");
    const withSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return decPart ? `${withSep}.${decPart}` : withSep;
  }

  renderExpression(text) {
    this.exprEl.textContent = text || "0";
  }

  renderResult(text, { isError = false, pulse = false } = {}) {
    this.resultEl.textContent = text;
    this.resultEl.classList.toggle("error", isError);
    if (pulse) {
      this.resultEl.classList.remove("pulse");
      // restart animation
      void this.resultEl.offsetWidth;
      this.resultEl.classList.add("pulse");
    }
  }

  showError(message) {
    this.errorBadge.textContent = message;
    this.errorBadge.hidden = false;
    clearTimeout(this._errTimer);
    this._errTimer = setTimeout(() => { this.errorBadge.hidden = true; }, 2600);
  }
}

/* ============================================================
   KeyboardController
   ============================================================ */
class KeyboardController {
  constructor(calculator) {
    this.calc = calculator;
    window.addEventListener("keydown", (e) => this.handle(e));
  }

  handle(e) {
    const key = e.key;

    if ((e.ctrlKey || e.metaKey) && key.toLowerCase() === "c") {
      e.preventDefault();
      this.calc.copyResult();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && key.toLowerCase() === "z") {
      e.preventDefault();
      this.calc.undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && key.toLowerCase() === "y") {
      e.preventDefault();
      this.calc.redo();
      return;
    }

    if (/^[0-9]$/.test(key)) { this.calc.flashKey(key); this.calc.input(key); return; }

    const map = {
      "+": "add", "-": "subtract", "*": "multiply", "/": "divide",
      "%": "percent", "^": "pow", "(": "paren-open", ")": "paren-close",
      ".": "decimal", "Enter": "equals", "=": "equals",
      "Escape": "ac", "Delete": "ce", "Backspace": "del",
    };

    if (map[key]) {
      e.preventDefault();
      this.calc.flashKey(key);
      this.calc.performAction(map[key]);
    }
  }
}

/* ============================================================
   Calculator (orchestrator)
   ============================================================ */
class Calculator {
  constructor() {
    this.engine = new MathEngine();
    this.display = new DisplayManager();
    this.history = new HistoryManager();
    this.memory = new MemoryManager(() => this.renderMemoryIndicator());

    this.expression = "";
    this.lastAnswer = 0;
    this.angleMode = "deg";
    this.invMode = false;
    this.secondMode = false;
    this.undoStack = [];
    this.redoStack = [];
    this.justEvaluated = false;

    this.cacheDom();
    this.bindButtons();
    this.bindMisc();
    new KeyboardController(this);

    this.renderHistory();
    this.renderMemoryIndicator();
    this.updateDisplay();
  }

  cacheDom() {
    this.toastEl = document.getElementById("toast");
    this.degRadBtn = document.getElementById("degRadBtn");
    this.invBtn = document.getElementById("invBtn");
    this.secondBtn = document.getElementById("secondBtn");
    this.memIndicator = document.getElementById("memIndicator");
    this.historyPanel = document.getElementById("historyPanel");
    this.historyToggleBtn = document.getElementById("historyToggleBtn");
    this.historyList = document.getElementById("historyList");
    this.historyEmpty = document.getElementById("historyEmpty");
  }

  bindButtons() {
    document.querySelectorAll(".btn[data-action]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        this.ripple(btn, e);
        this.performAction(btn.dataset.action, btn);
      });
    });
  }

  bindMisc() {
    this.degRadBtn.addEventListener("click", () => this.toggleAngleMode());
    this.invBtn.addEventListener("click", () => this.toggleInv());
    this.secondBtn.addEventListener("click", () => this.toggleSecond());
    this.historyToggleBtn.addEventListener("click", () => this.toggleHistoryPanel());
    document.getElementById("clearHistoryBtn").addEventListener("click", () => this.clearHistory());
    document.getElementById("copyBtn").addEventListener("click", () => this.copyResult());
    document.getElementById("undoBtn").addEventListener("click", () => this.undo());
    document.getElementById("redoBtn").addEventListener("click", () => this.redo());
  }

  /* ---------- Visual feedback ---------- */

  ripple(btn, e) {
    const circle = document.createElement("span");
    circle.className = "ripple";
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    circle.style.width = circle.style.height = `${size}px`;
    const x = (e.clientX ?? rect.left + rect.width / 2) - rect.left - size / 2;
    const y = (e.clientY ?? rect.top + rect.height / 2) - rect.top - size / 2;
    circle.style.left = `${x}px`;
    circle.style.top = `${y}px`;
    btn.appendChild(circle);
    btn.classList.add("pressed");
    setTimeout(() => { btn.classList.remove("pressed"); circle.remove(); }, 500);
  }

  flashKey(key) {
    const action = {
      "+": "add", "-": "subtract", "*": "multiply", "/": "divide",
      "%": "percent", "^": "pow", "(": "paren-open", ")": "paren-close",
      ".": "decimal",
    }[key] || key;
    const btn = document.querySelector(`.btn[data-action="${action}"]`);
    if (btn) {
      btn.classList.add("key-flash");
      setTimeout(() => btn.classList.remove("key-flash"), 180);
    }
  }

  toast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add("show");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.remove("show"), 1800);
  }

  /* ---------- State / history stack for undo-redo ---------- */

  pushUndo() {
    this.undoStack.push(this.expression);
    if (this.undoStack.length > 50) this.undoStack.shift();
    this.redoStack = [];
  }

  undo() {
    if (!this.undoStack.length) return;
    this.redoStack.push(this.expression);
    this.expression = this.undoStack.pop();
    this.updateDisplay();
  }

  redo() {
    if (!this.redoStack.length) return;
    this.undoStack.push(this.expression);
    this.expression = this.redoStack.pop();
    this.updateDisplay();
  }

  /* ---------- Input handling ---------- */

  input(value) {
    this.pushUndo();
    if (this.justEvaluated) {
      this.expression = "";
      this.justEvaluated = false;
    }
    this.expression += value;
    this.updateDisplay();
  }

  performAction(action, btnEl) {
    switch (action) {
      case "0": case "1": case "2": case "3": case "4":
      case "5": case "6": case "7": case "8": case "9":
        this.input(action);
        break;
      case "decimal": this.input("."); break;
      case "add": this.input("+"); break;
      case "subtract": this.input("-"); break;
      case "multiply": this.input("*"); break;
      case "divide": this.input("/"); break;
      case "percent": this.input("%"); break;
      case "pow": this.input("^"); break;
      case "paren-open": this.input("("); break;
      case "paren-close": this.input(")"); break;

      case "ac": this.allClear(); break;
      case "ce": this.clearEntry(); break;
      case "del": this.backspace(); break;
      case "equals": this.evaluate(); break;

      case "sin": this.applyUnaryFn(this.invMode ? "asin" : "sin"); break;
      case "cos": this.applyUnaryFn(this.invMode ? "acos" : "cos"); break;
      case "tan": this.applyUnaryFn(this.invMode ? "atan" : "tan"); break;
      case "log10": this.applyUnaryFn("log10"); break;
      case "ln": this.applyUnaryFn("ln"); break;
      case "sqrt": this.applyUnaryFn("sqrt"); break;
      case "cbrt": this.applyUnaryFn("cbrt"); break;
      case "abs": this.applyUnaryFn("abs"); break;
      case "exp": this.applyUnaryFn("exp"); break;

      case "square": this.input("^2"); break;
      case "cube": this.input("^3"); break;
      case "recip": this.wrapExpression("1/(", ")"); break;
      case "fact": this.input("!"); break;
      case "mod": this.input("%"); break;
      case "pow10": this.wrapExpression("(10^(", "))"); break;
      case "nthroot": this.input(","); this.toast("Enter root index, then )"); break;

      case "pi": this.input("π"); break;
      case "euler": this.input("e"); break;
      case "ans": this.input("ans"); break;
      case "rand": this.input(String(Math.round(Math.random() * 1000) / 1000)); break;

      case "deg-rad": this.toggleAngleMode(); break;
      case "second": this.toggleSecond(); break;

      case "mc": this.memory.clear(); this.toast("Memory cleared"); break;
      case "mr": this.input(String(this.memory.recall())); break;
      case "mplus": this.memSafeOp((v) => this.memory.add(v)); break;
      case "mminus": this.memSafeOp((v) => this.memory.subtract(v)); break;
      case "ms": this.memSafeOp((v) => this.memory.set(v)); break;

      default: break;
    }
  }

  wrapExpression(prefix, suffix) {
    this.pushUndo();
    if (this.justEvaluated) { this.expression = ""; this.justEvaluated = false; }
    this.expression = `${prefix}${this.expression}${suffix}`;
    this.updateDisplay();
  }

  applyUnaryFn(name) {
    this.pushUndo();
    if (this.justEvaluated) { this.expression = ""; this.justEvaluated = false; }
    if (!this.expression) {
      this.expression = `${name}(`;
    } else {
      this.expression = `${name}(${this.expression})`;
    }
    this.updateDisplay();
  }

  memSafeOp(fn) {
    try {
      const val = this.expression ? this.engine.evaluate(this.expression, this.lastAnswer) : this.lastAnswer;
      fn(val);
      this.toast("Memory updated");
    } catch {
      this.toast("Nothing to store");
    }
  }

  allClear() {
    this.pushUndo();
    this.expression = "";
    this.justEvaluated = false;
    this.updateDisplay(true);
  }

  clearEntry() {
    this.pushUndo();
    this.expression = "";
    this.updateDisplay();
  }

  backspace() {
    this.pushUndo();
    this.expression = this.expression.slice(0, -1);
    this.updateDisplay();
  }

  /* ---------- Evaluation ---------- */

  liveEvaluate() {
    if (!this.expression) return { ok: true, value: 0 };
    try {
      const value = this.engine.evaluate(this.expression, this.lastAnswer);
      return { ok: true, value };
    } catch (err) {
      return { ok: false, error: err };
    }
  }

  evaluate() {
    if (!this.expression) return;
    try {
      const value = this.engine.evaluate(this.expression, this.lastAnswer);
      const formatted = DisplayManager.formatNumber(value);
      this.display.renderResult(formatted, { pulse: true });
      this.history.add(this.expression, formatted);
      this.renderHistory();
      this.lastAnswer = value;
      this.expression = formatted.replace(/,/g, "");
      this.justEvaluated = true;
      this.display.renderExpression(this.expression);
    } catch (err) {
      this.handleError(err);
    }
  }

  handleError(err) {
    const friendly = {
      DivByZeroError: "Cannot divide by zero",
      NegativeSqrtError: "Invalid input: negative root",
      InvalidLogError: "Invalid input: logarithm",
      FactorialError: "Factorial needs a non-negative integer",
      OverflowError: "Number overflow",
      NaNError: "Not a number",
      ParenthesesError: "Mismatched parentheses",
      SyntaxErrorCalc: "Syntax error",
      InvalidOperationError: err.message || "Invalid operation",
    }[err.name] || "Something went wrong";

    this.display.showError(friendly);
    this.display.renderResult("Error", { isError: true });
  }

  /* ---------- Display sync ---------- */

  updateDisplay(forceZero = false) {
    this.display.renderExpression(this.expression || "0");

    if (!this.expression && forceZero) {
      this.display.renderResult("0");
      return;
    }
    const res = this.liveEvaluate();
    if (res.ok) {
      this.display.renderResult(DisplayManager.formatNumber(res.value));
    } else {
      this.display.renderResult("...", { isError: false });
    }
  }

  /* ---------- Modes ---------- */

  toggleAngleMode() {
    this.angleMode = this.angleMode === "deg" ? "rad" : "deg";
    this.engine.setAngleMode(this.angleMode);
    this.degRadBtn.textContent = this.angleMode.toUpperCase();
    this.degRadBtn.setAttribute("aria-pressed", String(this.angleMode === "rad"));
    this.updateDisplay();
  }

  toggleInv() {
    this.invMode = !this.invMode;
    this.invBtn.setAttribute("aria-pressed", String(this.invMode));
    document.querySelectorAll(".trig").forEach((btn) => {
      btn.textContent = this.invMode ? `a${btn.dataset.action}` : btn.dataset.action;
    });
  }

  toggleSecond() {
    this.secondMode = !this.secondMode;
    this.secondBtn.setAttribute("aria-pressed", String(this.secondMode));
  }

  /* ---------- Memory indicator ---------- */

  renderMemoryIndicator() {
    this.memIndicator.classList.toggle("active", this.memory.active);
  }

  /* ---------- History UI ---------- */

  toggleHistoryPanel() {
    const isOpen = this.historyPanel.classList.toggle("open");
    this.historyToggleBtn.setAttribute("aria-pressed", String(isOpen));
    this.historyPanel.setAttribute("aria-hidden", String(!isOpen));
  }

  renderHistory() {
    this.historyList.innerHTML = "";
    this.historyEmpty.style.display = this.history.items.length ? "none" : "block";

    this.history.items.forEach((item) => {
      const li = document.createElement("li");
      li.className = "history-item";
      li.tabIndex = 0;
      li.setAttribute("role", "button");
      li.setAttribute("aria-label", `Restore ${item.expression} = ${item.result}`);

      const time = new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

      li.innerHTML = `
        <span class="h-expr">${this.escapeHtml(item.expression)}</span>
        <span class="h-result">${this.escapeHtml(item.result)}</span>
        <span class="h-time">${time}</span>
        <button class="h-delete" type="button" aria-label="Delete entry">✕</button>
      `;

      li.addEventListener("click", (e) => {
        if (e.target.closest(".h-delete")) {
          this.history.remove(item.id);
          this.renderHistory();
          return;
        }
        this.restoreFromHistory(item);
      });
      li.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.restoreFromHistory(item); }
      });

      this.historyList.appendChild(li);
    });
  }

  restoreFromHistory(item) {
    this.pushUndo();
    this.expression = String(item.result).replace(/,/g, "");
    this.justEvaluated = true;
    this.updateDisplay();
  }

  clearHistory() {
    this.history.clear();
    this.renderHistory();
    this.toast("History cleared");
  }

  escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  /* ---------- Misc actions ---------- */

  copyResult() {
    const text = this.display.resultEl.textContent;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(
        () => this.toast("Copied to clipboard"),
        () => this.toast("Copy failed")
      );
    } else {
      this.toast("Clipboard unavailable");
    }
  }
}

/* ============================================================
   Bootstrap
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
  new ThemeManager();
  window.calculator = new Calculator();
});
