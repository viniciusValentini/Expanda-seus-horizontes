let pyodide = null;
let currentOut = null;
const statusEl = document.getElementById("status");

async function init() {
  try {
    pyodide = await loadPyodide();
    pyodide.setStdout({ batched: s => { if (currentOut) currentOut.textContent += s + "\n"; } });
    pyodide.setStderr({ batched: s => { if (currentOut) currentOut.textContent += s + "\n"; } });
    pyodide.setStdin({ stdin: () => { const v = window.prompt("input():"); return v === null ? undefined : v; } });
    statusEl.textContent = "Python pronto! Pode rodar os exemplos.";
    statusEl.className = "ok";
    setTimeout(() => statusEl.style.display = "none", 3000);
  } catch (e) {
    statusEl.textContent = "Não foi possível carregar o Python (verifique a internet): " + e;
  }
}

async function run(code, out) {
  out.textContent = "";
  out.classList.remove("err");
  if (!pyodide) { out.textContent = "O Python ainda está carregando, aguarde..."; return; }
  currentOut = out;
  try {
    const ns = pyodide.toPy({ __name__: "__main__" });
    await pyodide.runPythonAsync(code, { globals: ns });
    ns.destroy();
    if (!out.textContent) out.textContent = "(programa terminou sem imprimir nada)";
  } catch (e) {
    const lines = String(e.message).trim().split("\n");
    // mostra só a parte útil do traceback (a partir do código do usuário)
    const idx = lines.findIndex(l => l.includes('File "<exec>"'));
    out.textContent += (idx >= 0 ? lines.slice(idx).join("\n") : lines.slice(-3).join("\n"));
    out.classList.add("err");
  }
  currentOut = null;
}

document.querySelectorAll(".ex").forEach(box => {
  const ta = box.querySelector("textarea");
  const original = ta.value;
  ta.rows = Math.max(5, ta.value.split("\n").length + 1);
  ta.spellcheck = false;

  const btnRun = document.createElement("button");
  btnRun.textContent = "▶ Executar";
  const btnReset = document.createElement("button");
  btnReset.textContent = "↺ Restaurar exemplo";
  const hint = document.createElement("span");
  hint.className = "hint";
  hint.textContent = "Ctrl+Enter para executar";
  const out = document.createElement("pre");
  out.className = "out";

  box.append(document.createElement("br"), btnRun, btnReset, hint, out);

  btnRun.onclick = () => run(ta.value, out);
  btnReset.onclick = () => { ta.value = original; out.textContent = ""; };
  ta.addEventListener("keydown", e => {
    if (e.key === "Tab") {
      e.preventDefault();
      const s = ta.selectionStart;
      ta.value = ta.value.slice(0, s) + "    " + ta.value.slice(ta.selectionEnd);
      ta.selectionStart = ta.selectionEnd = s + 4;
    } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      run(ta.value, out);
    }
  });
});

const btnTeoria = document.getElementById("toggleTeoria");
btnTeoria.addEventListener("click", () => {
  const all = document.querySelectorAll("details.teoria");
  const abrir = ![...all].some(d => d.open);
  all.forEach(d => d.open = abrir);
  btnTeoria.textContent = abrir ? "Recolher toda a teoria" : "Expandir toda a teoria";
});

init();
