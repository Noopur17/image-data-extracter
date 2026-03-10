/* global navigator */
(() => {
  const $ = (id) => document.getElementById(id);
  const drop = $("drop");
  const fileInput = $("file");
  const runBtn = $("runBtn");
  const out = $("out");
  const status = $("status");
  const includeExif = $("includeExif");
  const includeIcc = $("includeIcc");
  const computeHashes = $("computeHashes");
  const serverPretty = $("serverPretty");
  const previewWrap = $("previewWrap");
  const previewImg = $("preview");
  const previewFallback = $("previewFallback");
  const factName = $("factName");
  const factSize = $("factSize");
  const factType = $("factType");
  const copyBtn = $("copyBtn");
  const downloadBtn = $("downloadBtn");
  const curlHint = $("curlHint");

  let currentFile = null;
  let currentJsonText = "{}";

  const fmtBytes = (n) => {
    if (typeof n !== "number" || !isFinite(n)) return "-";
    const units = ["B", "KB", "MB", "GB"];
    let idx = 0;
    let v = n;
    while (v >= 1024 && idx < units.length - 1) {
      v /= 1024;
      idx += 1;
    }
    return `${v.toFixed(v >= 10 || idx === 0 ? 0 : 1)} ${units[idx]}`;
  };

  const setStatus = (msg, kind) => {
    status.textContent = msg || "";
    status.classList.toggle("error", kind === "error");
  };

  const setOutput = (text) => {
    currentJsonText = text;
    out.textContent = text;
    copyBtn.disabled = !text || text === "{}";
    downloadBtn.disabled = !text || text === "{}";
  };

  const setPreview = (file) => {
    if (!file) {
      previewWrap.classList.remove("has");
      previewImg.removeAttribute("src");
      previewFallback.style.display = "block";
      return;
    }
    const url = URL.createObjectURL(file);
    previewImg.onload = () => URL.revokeObjectURL(url);
    previewImg.src = url;
    previewWrap.classList.add("has");
    previewFallback.style.display = "none";
  };

  const updateFacts = (file) => {
    if (!file) {
      factName.textContent = "-";
      factSize.textContent = "-";
      factType.textContent = "-";
      return;
    }
    factName.textContent = file.name || "-";
    factSize.textContent = fmtBytes(file.size);
    factType.textContent = file.type || "image/*";
  };

  const updateCurlHint = (file) => {
    if (!file) {
      curlHint.textContent = "";
      return;
    }
    const qs = new URLSearchParams();
    qs.set("include_exif", includeExif.checked ? "1" : "0");
    qs.set("include_icc", includeIcc.checked ? "1" : "0");
    qs.set("compute_hashes", computeHashes.checked ? "1" : "0");
    if (serverPretty.checked) qs.set("pretty", "1");
    curlHint.textContent =
      `curl -F "file=@${file.name}" "http://127.0.0.1:8000/metadata?${qs.toString()}"`;
  };

  const setFile = (file) => {
    currentFile = file;
    runBtn.disabled = !file;
    setStatus(file ? "Ready." : "Choose a file to start.");
    setPreview(file);
    updateFacts(file);
    updateCurlHint(file);
    setOutput("{}");
  };

  const onPick = () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    setFile(file);
  };

  const uploadAndExtract = async () => {
    if (!currentFile) return;
    runBtn.disabled = true;
    setStatus("Uploading...", "info");

    const qs = new URLSearchParams();
    qs.set("include_exif", includeExif.checked ? "1" : "0");
    qs.set("include_icc", includeIcc.checked ? "1" : "0");
    qs.set("compute_hashes", computeHashes.checked ? "1" : "0");
    if (serverPretty.checked) qs.set("pretty", "1");

    const form = new FormData();
    form.append("file", currentFile, currentFile.name);

    try {
      const res = await fetch(`/metadata?${qs.toString()}`, {
        method: "POST",
        body: form,
      });

      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      const text = await res.text();
      if (!res.ok) {
        setStatus(`HTTP ${res.status}: ${text}`, "error");
        setOutput("{}");
        return;
      }

      if (serverPretty.checked) {
        // Server returned JSON text already formatted.
        setOutput(text);
      } else if (contentType.includes("application/json")) {
        const parsed = JSON.parse(text);
        setOutput(JSON.stringify(parsed, null, 2));
      } else {
        // Defensive fallback.
        setOutput(text);
      }

      setStatus("Done.");
    } catch (err) {
      setStatus(String(err || "Request failed"), "error");
      setOutput("{}");
    } finally {
      runBtn.disabled = !currentFile;
      updateCurlHint(currentFile);
    }
  };

  drop.addEventListener("dragenter", (e) => {
    e.preventDefault();
    drop.classList.add("drag");
  });
  drop.addEventListener("dragover", (e) => {
    e.preventDefault();
    drop.classList.add("drag");
  });
  drop.addEventListener("dragleave", () => {
    drop.classList.remove("drag");
  });
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    drop.classList.remove("drag");
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) setFile(file);
  });

  drop.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") fileInput.click();
  });

  fileInput.addEventListener("change", onPick);
  runBtn.addEventListener("click", uploadAndExtract);

  for (const el of [includeExif, includeIcc, computeHashes, serverPretty]) {
    el.addEventListener("change", () => updateCurlHint(currentFile));
  }

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(currentJsonText);
      setStatus("Copied.");
      setTimeout(() => setStatus("Ready."), 800);
    } catch {
      setStatus("Copy failed (clipboard permission).", "error");
    }
  });

  downloadBtn.addEventListener("click", () => {
    const blob = new Blob([currentJsonText], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = (currentFile && `${currentFile.name}.metadata.json`) || "metadata.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  });

  setFile(null);
})();

