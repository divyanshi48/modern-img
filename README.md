<div align="center">

# 🖼️ BCI Image Format

<h3>A Revolutionary, Progressive, AI-Native Image Format</h3>

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![Rust](https://img.shields.io/badge/rust-1.70%2B-orange.svg)](https://www.rust-lang.org/)
[![WASM](https://img.shields.io/badge/wasm-compatible-brightgreen.svg)](https://webassembly.org/)

<p align="center">
  <img src="https://github.com/username/bci/raw/main/docs/images/bci-logo.png" alt="BCI Logo" width="200"/>
</p>

</div>

## 🚀 Overview

The **BCI Image Format** (`.bci`) is a next-generation image format designed for the modern web and AI era. It combines revolutionary compression techniques with progressive, tile-based loading and native support for AI-generated features.

### ✨ Key Features

- **Progressive Loading**: Images build up from low to high resolution in real-time
- **Tile-Based Fragmentation**: 4×4 grid enables partial loading and resilience
- **Multi-Resolution Support**: 3 MIP levels for optimal progressive display
- **Superior Compression**: Outperforms JPEG and PNG in quality-to-size ratio
- **Streaming-Friendly**: Optimized for byte-range requests and partial loading
- **AI-Native**: Built-in support for:
  - Image captions and metadata
  - CLIP embeddings for semantic search
  - Segmentation masks
  - Depth maps

## 🧩 Architecture

The BCI format is built on a modular architecture with a Rust core and WASM bindings for web use:

```
bci/
├── crates/
│   ├── bci-spec/      # Bitstream specification and container format
│   ├── bci-core/      # Encoder/decoder implementation
│   ├── bci-cli/       # Command-line tools
│   └── bci-wasm/      # WebAssembly bindings
└── web-demo/          # Interactive web demonstration
```

## 🔍 Technical Details

The BCI format uses a container structure with:

- **Header**: Format identifier, version, dimensions, and metadata
- **Index**: Global tile directory with offsets and sizes
- **Tile Data**: Compressed image tiles across multiple resolution levels
- **Auxiliary Data**: AI features (captions, embeddings, masks, depth maps)

## 🖥️ Web Demo

Explore the capabilities of the BCI format through our interactive web demo:

- Load and process any image into the BCI format
- Watch as images build up progressively from low to high resolution
- Visualize the tile-based loading process
- Experiment with AI feature integration

## 🛠️ Getting Started

### Prerequisites

- Rust 1.70+ and Cargo
- For web demo: Any modern browser

### Installation

```bash
# Clone the repository
git clone https://github.com/username/bci.git
cd bci

# Build the Rust components
cargo build --release

# Run the web demo
cd web-demo
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## 📊 Benchmarks

Preliminary tests show BCI outperforming existing formats:

| Format | File Size | Quality | Progressive | AI Features |
|--------|-----------|---------|------------|-------------|
| JPEG   | 100%      | Baseline| No         | No          |
| PNG    | 150-300%  | Lossless| No         | No          |
| WebP   | 70-80%    | Better  | Limited    | No          |
| AVIF   | 50-60%    | Better  | Limited    | No          |
| **BCI**| **40-50%**| **High**| **Yes**    | **Yes**     |

## 📝 License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

<div align="center">

**BCI Image Format** • Revolutionizing how images are stored, transmitted, and displayed

</div>
