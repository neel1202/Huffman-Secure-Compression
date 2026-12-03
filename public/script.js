let currentCompressData = null;
let currentSteps = [];
let currentStepIdx = 0;
let playInterval = null;

const inputText = document.getElementById('inputText');
const charCount = document.getElementById('charCount');
const bitCount = document.getElementById('bitCount');
const fileUpload = document.getElementById('fileUpload');
const passwordInput = document.getElementById('passwordInput');
const errorBanner = document.getElementById('errorBanner');

const btnSample1 = document.getElementById('btnSample1');
const btnSample2 = document.getElementById('btnSample2');
const btnSample3 = document.getElementById('btnSample3');

const btnAnalyze = document.getElementById('btnAnalyze');
const btnCompress = document.getElementById('btnCompress');
const btnClear = document.getElementById('btnClear');
const btnDownloadCompressed = document.getElementById('btnDownloadCompressed');
const btnDownloadCodes = document.getElementById('btnDownloadCodes');

const statOriginalBits = document.getElementById('statOriginalBits');
const statOriginalBytes = document.getElementById('statOriginalBytes');
const statCompressedBits = document.getElementById('statCompressedBits');
const statCompressedBytes = document.getElementById('statCompressedBytes');
const statRatioVal = document.getElementById('statRatioVal');
const statSavedVal = document.getElementById('statSavedVal');
const statSymbolsVal = document.getElementById('statSymbolsVal');
const uniqueSymbolsPill = document.getElementById('uniqueSymbolsPill');

const freqContainer = document.getElementById('freqContainer');
const codesContainer = document.getElementById('codesContainer');
const treeSvgContainer = document.getElementById('treeSvgContainer');
const stepTreeSvgContainer = document.getElementById('stepTreeSvgContainer');

const encodedBitsDisplay = document.getElementById('encodedBitsDisplay');
const payloadDisplay = document.getElementById('payloadDisplay');

const stepControls = document.getElementById('stepControls');
const stepDescription = document.getElementById('stepDescription');
const btnPrevStep = document.getElementById('btnPrevStep');
const btnNextStep = document.getElementById('btnNextStep');
const btnPlayStep = document.getElementById('btnPlayStep');
const stepCounter = document.getElementById('stepCounter');

const decompressPayloadInput = document.getElementById('decompressPayloadInput');
const decompressPasswordInput = document.getElementById('decompressPasswordInput');
const btnExecuteDecompress = document.getElementById('btnExecuteDecompress');
const recoveredTextDisplay = document.getElementById('recoveredTextDisplay');
const verificationStatus = document.getElementById('verificationStatus');

function updateMetaCounts() {
  const len = inputText.value.length;
  charCount.textContent = len;
  bitCount.textContent = (len * 8) + ' bits';
}

inputText.addEventListener('input', updateMetaCounts);

btnSample1.addEventListener('click', () => {
  inputText.value = 'HELLO WORLD';
  updateMetaCounts();
});

btnSample2.addEventListener('click', () => {
  inputText.value = 'ABRACADABRA';
  updateMetaCounts();
});

btnSample3.addEventListener('click', () => {
  inputText.value = 'huffman coding is a greedy algorithm used for lossless data compression';
  updateMetaCounts();
});

const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane');

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    tabPanes.forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const tabId = btn.getAttribute('data-tab');
    document.getElementById(tabId).classList.add('active');
  });
});

function showError(msg) {
  errorBanner.textContent = msg;
  errorBanner.classList.remove('hidden');
}

function hideError() {
  errorBanner.textContent = '';
  errorBanner.classList.add('hidden');
}

function formatCharDisplay(char) {
  if (char === ' ') return 'space';
  if (char === '\n') return '\\n';
  if (char === '\t') return '\\t';
  if (char === '\r') return '\\r';
  return char;
}

fileUpload.addEventListener('change', (e) => {
  hideError();
  const file = e.target.files[0];
  if (!file) return;

  if (!file.name.endsWith('.txt')) {
    showError('Only .txt files are allowed');
    fileUpload.value = '';
    return;
  }

  if (file.size === 0) {
    showError('Uploaded file is empty');
    fileUpload.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    inputText.value = event.target.result;
    updateMetaCounts();
  };
  reader.readAsText(file);
});

function resetCompressionOutputs() {
  currentCompressData = null;
  currentSteps = [];
  currentStepIdx = 0;
  if (playInterval) {
    clearInterval(playInterval);
    playInterval = null;
  }

  statOriginalBits.textContent = '0 bits';
  statOriginalBytes.textContent = '0 Bytes';
  statCompressedBits.textContent = '0 bits';
  statCompressedBytes.textContent = '0 Bytes';
  statRatioVal.textContent = '0.00 : 1';
  statSavedVal.textContent = '0.00 %';

  codesContainer.innerHTML = '<p class="empty-msg">Huffman character bit codes will appear after full compression.</p>';
  treeSvgContainer.innerHTML = '<p class="empty-msg">Huffman tree will render after full compression.</p>';
  stepTreeSvgContainer.innerHTML = '<p class="empty-msg">Build steps visualization will appear after full compression.</p>';

  encodedBitsDisplay.textContent = '-';
  payloadDisplay.textContent = '-';

  stepControls.classList.add('hidden');
  stepDescription.classList.add('hidden');

  btnDownloadCompressed.disabled = true;
  btnDownloadCodes.disabled = true;
}

btnAnalyze.addEventListener('click', async () => {
  hideError();
  const text = inputText.value;
  if (!text) {
    showError('Please enter text or upload a file first');
    return;
  }

  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    const data = await res.json();
    if (!res.ok) {
      showError(data.error || 'Analysis failed');
      return;
    }

    resetCompressionOutputs();

    renderFrequencyTable(data.freq, data.totalChars);
    statSymbolsVal.textContent = data.uniqueChars;
    uniqueSymbolsPill.textContent = data.uniqueChars + ' Unique Symbols';

    document.querySelector('[data-tab="tabFreq"]').click();
  } catch (err) {
    showError('Network error during analysis');
  }
});

btnCompress.addEventListener('click', async () => {
  hideError();
  const text = inputText.value;
  const password = passwordInput.value;

  if (!text) {
    showError('Input text cannot be empty');
    return;
  }

  if (!password || password.trim().length === 0) {
    showError('Password is required for secure compression');
    return;
  }

  try {
    const res = await fetch('/api/compress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, password })
    });
    const data = await res.json();
    if (!res.ok) {
      showError(data.error || 'Compression failed');
      return;
    }

    currentCompressData = data;
    currentSteps = data.steps;
    currentStepIdx = 0;

    renderFrequencyTable(data.freq, text.length);
    renderCodesTable(data.codes, data.freq);
    renderSvgTree(data.tree, treeSvgContainer);

    statOriginalBits.textContent = `${data.originalSizeBits} bits`;
    statOriginalBytes.textContent = `${data.originalSizeBytes} Bytes`;

    statCompressedBits.textContent = `${data.compressedSizeBits} bits`;
    statCompressedBytes.textContent = `${data.compressedSizeBytes} Bytes`;

    statRatioVal.textContent = `${data.compressionRatio} : 1`;
    statSavedVal.textContent = `${data.spaceSavedPercent} %`;
    statSymbolsVal.textContent = data.uniqueChars;
    uniqueSymbolsPill.textContent = data.uniqueChars + ' Unique Symbols';

    encodedBitsDisplay.textContent = data.encodedBits;
    payloadDisplay.textContent = data.payload;

    decompressPayloadInput.value = data.payload;
    decompressPasswordInput.value = password;

    btnDownloadCompressed.disabled = false;
    btnDownloadCodes.disabled = false;

    stepControls.classList.remove('hidden');
    stepDescription.classList.remove('hidden');
    renderStep(currentStepIdx);

    document.querySelector('[data-tab="tabFreq"]').click();
  } catch (err) {
    showError('Network error during compression');
  }
});

btnExecuteDecompress.addEventListener('click', async () => {
  hideError();
  const payload = decompressPayloadInput.value;
  const password = decompressPasswordInput.value;

  if (!payload) {
    showError('Payload is required for decompression');
    return;
  }
  if (!password) {
    showError('Password is required for decryption');
    return;
  }

  try {
    const res = await fetch('/api/decompress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload, password })
    });
    const data = await res.json();
    if (!res.ok) {
      recoveredTextDisplay.value = '';
      verificationStatus.className = 'status-badge status-error';
      verificationStatus.textContent = 'Decompression Failure: ' + (data.error || 'Invalid credentials');
      verificationStatus.classList.remove('hidden');
      return;
    }

    recoveredTextDisplay.value = data.recoveredText;
    const originalText = inputText.value;

    verificationStatus.classList.remove('hidden');
    if (originalText && data.recoveredText === originalText) {
      verificationStatus.className = 'status-badge status-success';
      verificationStatus.textContent = 'Text recovered correctly';
    } else {
      verificationStatus.className = 'status-badge status-success';
      verificationStatus.textContent = 'Payload decrypted successfully';
    }
  } catch (err) {
    showError('Network error during decompression');
  }
});

btnClear.addEventListener('click', () => {
  hideError();
  inputText.value = '';
  fileUpload.value = '';
  passwordInput.value = '';
  decompressPayloadInput.value = '';
  decompressPasswordInput.value = '';
  recoveredTextDisplay.value = '';

  updateMetaCounts();
  resetCompressionOutputs();

  freqContainer.innerHTML = '<p class="empty-msg">No analysis performed yet. Click "Start Compression" or "Analyze Frequency Only".</p>';
  statSymbolsVal.textContent = '0';
  uniqueSymbolsPill.textContent = '0 Unique Symbols';

  verificationStatus.classList.add('hidden');
});

btnDownloadCompressed.addEventListener('click', () => {
  if (!currentCompressData || !currentCompressData.payload) return;
  const blob = new Blob([currentCompressData.payload], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'compressed_payload.huff';
  a.click();
  URL.revokeObjectURL(url);
});

btnDownloadCodes.addEventListener('click', () => {
  if (!currentCompressData || !currentCompressData.codes) return;
  let text = 'Character\tCode\n';
  for (const [char, code] of Object.entries(currentCompressData.codes)) {
    text += `${formatCharDisplay(char)}\t${code}\n`;
  }
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'huffman_codes.txt';
  a.click();
  URL.revokeObjectURL(url);
});

function renderFrequencyTable(freqMap, totalChars) {
  if (!freqMap || Object.keys(freqMap).length === 0) {
    freqContainer.innerHTML = '<p class="empty-msg">No character data available.</p>';
    return;
  }

  let html = '<table><thead><tr><th>#</th><th>Character</th><th>ASCII Value</th><th>Frequency</th><th>Probability (%)</th><th>Frequency Bar</th></tr></thead><tbody>';
  const entries = Object.entries(freqMap).sort((a, b) => b[1] - a[1]);
  const maxFreq = entries[0][1];

  entries.forEach(([char, count], idx) => {
    const pct = ((count / totalChars) * 100).toFixed(1);
    const ascii = char.charCodeAt(0);
    const barWidth = Math.max(5, Math.round((count / maxFreq) * 100));

    html += `<tr>
      <td>${idx + 1}</td>
      <td><code>${formatCharDisplay(char)}</code></td>
      <td>${ascii}</td>
      <td>${count}</td>
      <td>${pct}%</td>
      <td><div class="freq-bar" style="width: ${barWidth}%;"></div></td>
    </tr>`;
  });

  html += '</tbody></table>';
  freqContainer.innerHTML = html;
}

function renderCodesTable(codesMap, freqMap) {
  if (!codesMap || Object.keys(codesMap).length === 0) {
    codesContainer.innerHTML = '<p class="empty-msg">No character codes available.</p>';
    return;
  }

  let html = '<table><thead><tr><th>Character</th><th>Frequency</th><th>Huffman Code</th><th>Code Length</th></tr></thead><tbody>';
  const entries = Object.entries(codesMap).sort((a, b) => a[1].length - b[1].length);

  for (const [char, code] of entries) {
    const count = freqMap[char] || 0;
    html += `<tr>
      <td><code>${formatCharDisplay(char)}</code></td>
      <td>${count}</td>
      <td><code>${code}</code></td>
      <td>${code.length} bits</td>
    </tr>`;
  }
  html += '</tbody></table>';
  codesContainer.innerHTML = html;
}

function renderStep(idx) {
  if (idx < 0 || idx >= currentSteps.length) return;
  const step = currentSteps[idx];
  stepCounter.textContent = `Step ${idx + 1} of ${currentSteps.length}`;

  let desc = `Step ${step.stepIndex}: `;
  if (step.extracted2) {
    const label1 = step.extracted1.char ? `'${formatCharDisplay(step.extracted1.char)}'` : `Node(freq:${step.extracted1.freq})`;
    const label2 = step.extracted2.char ? `'${formatCharDisplay(step.extracted2.char)}'` : `Node(freq:${step.extracted2.freq})`;
    desc += `Extracted ${label1} (freq ${step.extracted1.freq}) and ${label2} (freq ${step.extracted2.freq}). Merged into internal node with freq ${step.merged.freq}.`;
  } else {
    desc += `Single node tree created for character '${formatCharDisplay(step.extracted1.char)}'.`;
  }
  stepDescription.textContent = desc;

  const currentForest = step.forest || [];
  renderForestSvg(currentForest, step.merged ? step.merged.id : null, stepTreeSvgContainer);
}

btnNextStep.addEventListener('click', () => {
  if (currentStepIdx < currentSteps.length - 1) {
    currentStepIdx++;
    renderStep(currentStepIdx);
  }
});

btnPrevStep.addEventListener('click', () => {
  if (currentStepIdx > 0) {
    currentStepIdx--;
    renderStep(currentStepIdx);
  }
});

btnPlayStep.addEventListener('click', () => {
  if (playInterval) {
    clearInterval(playInterval);
    playInterval = null;
    btnPlayStep.textContent = 'Play';
    return;
  }

  btnPlayStep.textContent = 'Pause';
  playInterval = setInterval(() => {
    if (currentStepIdx < currentSteps.length - 1) {
      currentStepIdx++;
      renderStep(currentStepIdx);
    } else {
      clearInterval(playInterval);
      playInterval = null;
      btnPlayStep.textContent = 'Play';
    }
  }, 900);
});

function getTreeDepth(node) {
  if (!node) return 0;
  return 1 + Math.max(getTreeDepth(node.left), getTreeDepth(node.right));
}

function renderSvgTree(root, container) {
  if (!root) {
    container.innerHTML = '<p class="empty-msg">Empty tree.</p>';
    return;
  }
  renderForestSvg([root], null, container);
}

function renderForestSvg(forest, highlightedId, container) {
  if (!forest || forest.length === 0) {
    container.innerHTML = '<p class="empty-msg">No tree data.</p>';
    return;
  }

  const svgWidth = 800;
  const svgHeight = 320;
  let svgContent = `<svg width="${svgWidth}" height="${svgHeight}" xmlns="http://www.w3.org/2000/svg">`;

  const forestCount = forest.length;
  const subWidth = svgWidth / forestCount;

  forest.forEach((tree, idx) => {
    const startX = idx * subWidth;
    const nodes = [];
    const links = [];

    function layout(node, xMin, xMax, y, level) {
      if (!node) return;
      const x = (xMin + xMax) / 2;
      nodes.push({ node, x, y });

      if (node.left) {
        const nextY = y + 55;
        links.push({ x1: x, y1: y, x2: (xMin + x) / 2, y2: nextY, label: '0' });
        layout(node.left, xMin, x, nextY, level + 1);
      }
      if (node.right) {
        const nextY = y + 55;
        links.push({ x1: x, y1: y, x2: (x + xMax) / 2, y2: nextY, label: '1' });
        layout(node.right, x, xMax, nextY, level + 1);
      }
    }

    layout(tree, startX, startX + subWidth, 35, 1);

    links.forEach(link => {
      svgContent += `<line x1="${link.x1}" y1="${link.y1}" x2="${link.x2}" y2="${link.y2}" stroke="#9ca3af" stroke-width="1.5" />`;
      const midX = (link.x1 + link.x2) / 2;
      const midY = (link.y1 + link.y2) / 2 - 2;
      svgContent += `<text x="${midX}" y="${midY}" fill="#4b5563" font-size="11" font-weight="600" text-anchor="middle">${link.label}</text>`;
    });

    nodes.forEach(item => {
      const isLeaf = item.node.left === null && item.node.right === null;
      const isHighlighted = highlightedId && item.node.id === highlightedId;

      const fillColor = isHighlighted ? '#fef3c7' : (isLeaf ? '#eff6ff' : '#ffffff');
      const strokeColor = isHighlighted ? '#d97706' : (isLeaf ? '#2563eb' : '#4b5563');
      const strokeWidth = isHighlighted ? '2.5' : '1.5';

      if (isLeaf) {
        const rectWidth = 44;
        const rectHeight = 28;
        svgContent += `<rect x="${item.x - rectWidth / 2}" y="${item.y - rectHeight / 2}" width="${rectWidth}" height="${rectHeight}" rx="4" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`;
        const charLabel = formatCharDisplay(item.node.char);
        svgContent += `<text x="${item.x}" y="${item.y - 1}" fill="#1e40af" font-size="11" font-weight="700" text-anchor="middle">${charLabel}</text>`;
        svgContent += `<text x="${item.x}" y="${item.y + 10}" fill="#6b7280" font-size="9" text-anchor="middle">:${item.node.freq}</text>`;
      } else {
        svgContent += `<circle cx="${item.x}" cy="${item.y}" r="15" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`;
        svgContent += `<text x="${item.x}" y="${item.y + 4}" fill="#111827" font-size="11" font-weight="600" text-anchor="middle">${item.node.freq}</text>`;
      }
    });
  });

  svgContent += '</svg>';
  container.innerHTML = svgContent;
}
