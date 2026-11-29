(() => {
  const dropzone = document.getElementById("dropzone");
  const fileIn = document.getElementById("file-in");
  const qRange = document.getElementById("q-range");
  const qVal = document.getElementById("q-val");
  const maxWSel = document.getElementById("max-w");
  const prefixIn = document.getElementById("seo-prefix");
  const summaryEl = document.getElementById("summary");
  const listEl = document.getElementById("file-list");
  const btnZip = document.getElementById("btn-zip");

  let converted = [];

  qRange.addEventListener("input", () => { qVal.textContent = `${qRange.value}%`; });
  dropzone.addEventListener("click", () => fileIn.click());
  dropzone.addEventListener("dragover", (e) => { e.preventDefault(); });
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    if (e.dataTransfer?.files?.length) processFiles(e.dataTransfer.files);
  });
  fileIn.addEventListener("change", (e) => {
    if (e.target.files?.length) processFiles(e.target.files);
  });

  async function convertOne(file, idx) {
    const bmp = await createImageBitmap(file);
    const maxW = +maxWSel.value || 0;
    let w = bmp.width;
    let h = bmp.height;
    if (maxW > 0 && w > maxW) {
      h = Math.round((h * maxW) / w);
      w = maxW;
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(bmp, 0, 0, w, h);
    const q = (+qRange.value || 82) / 100;
    const blob = await new Promise((res) => canvas.toBlob(res, "image/webp", q));
    const buf = new Uint8Array(await blob.arrayBuffer());
    const prefix = (prefixIn.value || "imagen").trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-");
    const num = String(idx + 1).padStart(2, "0");
    return {
      origName: file.name,
      origSize: file.size,
      name: `${prefix}-${num}.webp`,
      data: buf,
      newSize: buf.length,
    };
  }

  async function processFiles(fileList) {
    const arr = [...fileList].filter(f => f.type.startsWith("image/"));
    if (!arr.length) return;
    converted = [];
    listEl.innerHTML = "";
    summaryEl.textContent = `Procesando ${arr.length} imágenes...`;

    let totalOrig = 0;
    let totalNew = 0;
    for (let i = 0; i < arr.length; i++) {
      const item = await convertOne(arr[i], i);
      converted.push(item);
      totalOrig += item.origSize;
      totalNew += item.newSize;
      const row = document.createElement("div");
      row.className = "item";
      const pct = totalOrig ? Math.round((1 - item.newSize / item.origSize) * 100) : 0;
      row.innerHTML = `<span>${item.origName} → <strong>${item.name}</strong></span><span>${(item.origSize/1024).toFixed(1)} KB → ${(item.newSize/1024).toFixed(1)} KB (${pct}% ahorro)</span>`;
      listEl.appendChild(row);
    }

    const totalPct = totalOrig > 0 ? Math.round((1 - totalNew / totalOrig) * 100) : 0;
    summaryEl.textContent = `${converted.length} imágenes convertidas · ${(totalOrig/1024).toFixed(1)} KB → ${(totalNew/1024).toFixed(1)} KB (${totalPct}% ahorro total)`;
    btnZip.disabled = converted.length === 0;
  }

  btnZip.addEventListener("click", () => {
    if (!converted.length) return;
    const zipBlob = window.ZipBuilder.buildZip(converted.map(c => ({ name: c.name, data: c.data })));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(zipBlob);
    a.download = "imagenes-optimizadas-webp.zip";
    a.click();
  });
})();
