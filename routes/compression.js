const express = require('express');
const crypto = require('crypto');
const huffman = require('../algorithms/huffman');

const router = express.Router();

router.post('/analyze', (req, res) => {
  const { text } = req.body;
  if (text === undefined || text === null || text === '') {
    return res.status(400).json({ error: 'Input text cannot be empty' });
  }

  const freq = huffman.getFrequencies(text);
  const totalChars = text.length;
  const uniqueChars = Object.keys(freq).length;

  return res.json({
    freq,
    totalChars,
    uniqueChars
  });
});

router.post('/compress', (req, res) => {
  const { text, password } = req.body;

  if (!text || text.length === 0) {
    return res.status(400).json({ error: 'Input text cannot be empty' });
  }

  if (!password || password.trim().length === 0) {
    return res.status(400).json({ error: 'Password is required' });
  }

  const freq = huffman.getFrequencies(text);
  const { root, steps } = huffman.buildTree(text);
  const codes = huffman.generateCodes(root);
  const encodedBits = huffman.encodeText(text, codes);
  const { buffer, bitLength, padding } = huffman.packBits(encodedBits);

  const originalSizeBits = text.length * 8;
  const originalSizeBytes = text.length;
  const compressedSizeBits = bitLength;
  const compressedSizeBytes = buffer.length;

  const compressionRatio = originalSizeBits > 0
    ? (originalSizeBits / compressedSizeBits).toFixed(2)
    : '1.00';

  const spaceSavedPercent = originalSizeBits > 0
    ? (((originalSizeBits - compressedSizeBits) / originalSizeBits) * 100).toFixed(2)
    : '0.00';

  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(password, salt, 32);
  const iv = crypto.randomBytes(12);

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encryptedData = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const tag = cipher.getAuthTag();

  const payloadObj = {
    salt: salt.toString('hex'),
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
    encryptedData: encryptedData.toString('hex'),
    tree: root,
    bitLength: bitLength,
    padding: padding
  };

  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64');

  return res.json({
    freq,
    uniqueChars: Object.keys(freq).length,
    originalSizeBits,
    originalSizeBytes,
    compressedSizeBits,
    compressedSizeBytes,
    compressionRatio,
    spaceSavedPercent,
    tree: root,
    steps,
    codes,
    encodedBits,
    payload
  });
});

router.post('/decompress', (req, res) => {
  const { payload, password } = req.body;

  if (!payload || payload.trim().length === 0) {
    return res.status(400).json({ error: 'Payload is required' });
  }

  if (!password || password.trim().length === 0) {
    return res.status(400).json({ error: 'Password is required' });
  }

  let payloadObj;
  try {
    const jsonStr = Buffer.from(payload, 'base64').toString('utf8');
    payloadObj = JSON.parse(jsonStr);
  } catch (err) {
    return res.status(400).json({ error: 'Invalid payload format' });
  }

  const { salt, iv, tag, encryptedData, tree, bitLength } = payloadObj;

  if (!salt || !iv || !tag || !encryptedData || !tree || bitLength === undefined) {
    return res.status(400).json({ error: 'Payload is corrupted or missing components' });
  }

  try {
    const saltBuf = Buffer.from(salt, 'hex');
    const key = crypto.scryptSync(password, saltBuf, 32);
    const ivBuf = Buffer.from(iv, 'hex');
    const tagBuf = Buffer.from(tag, 'hex');
    const encryptedBuf = Buffer.from(encryptedData, 'hex');

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, ivBuf);
    decipher.setAuthTag(tagBuf);

    const decryptedBuffer = Buffer.concat([
      decipher.update(encryptedBuf),
      decipher.final()
    ]);

    const encodedBits = huffman.unpackBits(decryptedBuffer, bitLength);
    const recoveredText = huffman.decodeText(encodedBits, tree);

    return res.json({
      recoveredText
    });
  } catch (err) {
    return res.status(400).json({ error: 'Incorrect password or tampered data' });
  }
});

module.exports = router;
