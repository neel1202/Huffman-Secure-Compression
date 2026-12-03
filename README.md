# huffman-secure-compression

An interactive **Design and Analysis of Algorithms (DAA)** project that demonstrates **Huffman Coding** (greedy lossless text compression) with step-by-step min-heap and tree visualizations, paired with password-based **AES-256-GCM** encryption.

## Features

- Analyze character frequencies from text input or `.txt` file upload
- Visualize the Huffman binary tree and step-by-step priority queue (min-heap) merges
- Generate prefix bit codes and pack encoded bits into bytes
- Encrypt compressed data using **AES-256-GCM** with `scrypt` key derivation
- Decrypt and decompress Base64 payloads back to the original text
- Download generated Huffman codes and encrypted payloads

## Tech Stack

- **Backend:** Node.js, Express, built-in Node.js `crypto`
- **Frontend:** HTML, CSS, JavaScript (SVG tree visualization)

## Run Locally

Requirements: [Node.js](https://nodejs.org/) (LTS recommended) and `npm`.

```bash
git clone https://github.com/<your-username>/huffman-secure-compression.git
cd huffman-secure-compression
npm install
npm start
```

Open `http://localhost:3000` in your browser.

To run on a different port:
- **PowerShell:** `$env:PORT = "4000"; npm start`
- **Bash:** `PORT=4000 npm start`

## Complexity

For an input of length `N` with `K` unique characters:
- Frequency counting & encoding: `O(N)`
- Min-heap tree construction: `O(K log K)`
- **Overall:** `O(N + K log K)`

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/analyze` | Returns character frequencies and symbol counts |
| `POST` | `/api/compress` | Builds Huffman tree/codes and returns stats + encrypted Base64 payload |
| `POST` | `/api/decompress` | Decrypts payload with password and recovers original text |

## Project Structure

```text
├── algorithms/
│   └── huffman.js      # Min-heap, Huffman tree, bit packing & decoding
├── routes/
│   └── compression.js  # Compression, analysis, and decryption routes
├── public/
│   ├── index.html      # Web interface
│   ├── script.js       # UI logic and SVG visualizations
│   └── style.css       # Styles
├── server.js           # Express server entry point
├── package.json        # Project metadata and scripts
├── package-lock.json   # Locked dependencies
└── .gitignore          # Ignored files and folders
```

## Notes

- No `.env` file or API key is required (`PORT` defaults to `3000`).
- Passwords are not stored; keep your password to decrypt saved payloads.
- Built for educational use as a DAA course project.
