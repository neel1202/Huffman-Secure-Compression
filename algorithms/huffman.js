function getFrequencies(text) {
  const freq = {};
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    freq[char] = (freq[char] || 0) + 1;
  }
  return freq;
}

function compareNodes(a, b) {
  if (a.freq !== b.freq) {
    return a.freq - b.freq;
  }
  return a.order - b.order;
}

function pushHeap(heap, node) {
  heap.push(node);
  let idx = heap.length - 1;
  while (idx > 0) {
    let parentIdx = Math.floor((idx - 1) / 2);
    if (compareNodes(heap[idx], heap[parentIdx]) < 0) {
      const temp = heap[idx];
      heap[idx] = heap[parentIdx];
      heap[parentIdx] = temp;
      idx = parentIdx;
    } else {
      break;
    }
  }
}

function popHeap(heap) {
  if (heap.length === 0) return null;
  const top = heap[0];
  const bottom = heap.pop();
  if (heap.length > 0) {
    heap[0] = bottom;
    let idx = 0;
    while (true) {
      let left = 2 * idx + 1;
      let right = 2 * idx + 2;
      let smallest = idx;

      if (left < heap.length && compareNodes(heap[left], heap[smallest]) < 0) {
        smallest = left;
      }
      if (right < heap.length && compareNodes(heap[right], heap[smallest]) < 0) {
        smallest = right;
      }
      if (smallest !== idx) {
        const temp = heap[idx];
        heap[idx] = heap[smallest];
        heap[smallest] = temp;
        idx = smallest;
      } else {
        break;
      }
    }
  }
  return top;
}

function cloneNodeSummary(node) {
  if (!node) return null;
  return {
    id: node.id,
    char: node.char,
    freq: node.freq,
    isLeaf: node.left === null && node.right === null
  };
}

function cloneTree(node) {
  if (!node) return null;
  return {
    id: node.id,
    char: node.char,
    freq: node.freq,
    left: cloneTree(node.left),
    right: cloneTree(node.right)
  };
}

function buildTree(text) {
  if (!text || text.length === 0) {
    return { root: null, steps: [] };
  }

  const freqMap = getFrequencies(text);
  const chars = Object.keys(freqMap).sort();
  const heap = [];
  const steps = [];
  let nextId = 1;

  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    pushHeap(heap, {
      id: nextId++,
      order: i,
      char: char,
      freq: freqMap[char],
      left: null,
      right: null
    });
  }

  if (heap.length === 1) {
    const singleNode = heap[0];
    steps.push({
      stepIndex: 1,
      extracted1: cloneNodeSummary(singleNode),
      extracted2: null,
      merged: cloneNodeSummary(singleNode),
      heapState: [cloneNodeSummary(singleNode)],
      forest: [cloneTree(singleNode)]
    });
    return { root: singleNode, steps };
  }

  let stepCount = 1;
  let orderCounter = chars.length;

  while (heap.length > 1) {
    const node1 = popHeap(heap);
    const node2 = popHeap(heap);

    const merged = {
      id: nextId++,
      order: orderCounter++,
      char: null,
      freq: node1.freq + node2.freq,
      left: node1,
      right: node2
    };

    pushHeap(heap, merged);

    steps.push({
      stepIndex: stepCount++,
      extracted1: cloneNodeSummary(node1),
      extracted2: cloneNodeSummary(node2),
      merged: cloneNodeSummary(merged),
      heapState: heap.map(cloneNodeSummary),
      forest: heap.map(cloneTree)
    });
  }

  const root = popHeap(heap);
  return { root, steps };
}

function generateCodes(root, code = "", codes = {}) {
  if (!root) return codes;
  if (root.left === null && root.right === null) {
    codes[root.char] = code === "" ? "0" : code;
    return codes;
  }
  if (root.left) {
    generateCodes(root.left, code + "0", codes);
  }
  if (root.right) {
    generateCodes(root.right, code + "1", codes);
  }
  return codes;
}

function encodeText(text, codes) {
  let result = "";
  for (let i = 0; i < text.length; i++) {
    result += codes[text[i]];
  }
  return result;
}

function packBits(bitString) {
  const bitLength = bitString.length;
  const padding = (8 - (bitLength % 8)) % 8;
  const paddedBitString = bitString + "0".repeat(padding);
  const byteCount = paddedBitString.length / 8;
  const buffer = Buffer.alloc(byteCount);

  for (let i = 0; i < byteCount; i++) {
    const byteSegment = paddedBitString.substr(i * 8, 8);
    buffer[i] = parseInt(byteSegment, 2);
  }

  return { buffer, bitLength, padding };
}

function unpackBits(buffer, bitLength) {
  let bitString = "";
  for (let i = 0; i < buffer.length; i++) {
    let byteBits = buffer[i].toString(2).padStart(8, "0");
    bitString += byteBits;
  }
  return bitString.substring(0, bitLength);
}

function decodeText(bitString, root) {
  if (!root || bitString.length === 0) return "";

  if (root.left === null && root.right === null) {
    return root.char.repeat(bitString.length);
  }

  let result = "";
  let current = root;

  for (let i = 0; i < bitString.length; i++) {
    const bit = bitString[i];
    if (bit === "0") {
      current = current.left;
    } else if (bit === "1") {
      current = current.right;
    }

    if (current.left === null && current.right === null) {
      result += current.char;
      current = root;
    }
  }

  return result;
}

module.exports = {
  getFrequencies,
  buildTree,
  generateCodes,
  encodeText,
  packBits,
  unpackBits,
  decodeText
};
