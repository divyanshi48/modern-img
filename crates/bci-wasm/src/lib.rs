//! WASM bindings for BCI. Minimal placeholder that compiles on native and wasm.

#[cfg(target_arch = "wasm32")]
use wasm_bindgen::prelude::*;

use bci_core::{Decoder, Encoder, EncoderConfig};
use bci_spec::BciFile;

#[cfg_attr(target_arch = "wasm32", wasm_bindgen)]
pub fn encode_placeholder(width: u32, height: u32) -> Vec<u8> {
    let enc = Encoder::new(EncoderConfig { width, height, tiles_x: 4, tiles_y: 4, mip_levels: 3, bit_depth: 8, has_alpha: false });
    let file: BciFile = enc.encode_placeholder();
    let mut buf = Vec::new();
    file.write_to(&mut buf).expect("serialize bci");
    buf
}

#[cfg_attr(target_arch = "wasm32", wasm_bindgen)]
pub fn inspect_header(bytes: &[u8]) -> (u32, u32, u8) {
    let file = Decoder::read_from(bytes).expect("parse bci");
    (
        file.header.descriptor.width,
        file.header.descriptor.height,
        file.header.descriptor.bit_depth,
    )
}
