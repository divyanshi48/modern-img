//! BCI core encoder/decoder (MVP placeholder)

use bci_spec::{
    AuxDirectory, BciFile, BciIndex, BciFlags, ColorProfile, Header, ImageDescriptor, IndexEntry,
    Version,
};
use thiserror::Error;

#[derive(Debug, Error)]
pub enum CoreError {
    #[error("spec error: {0}")]
    Spec(#[from] bci_spec::SpecError),
    #[error("io error: {0}")]
    Io(#[from] std::io::Error),
}

pub struct EncoderConfig {
    pub width: u32,
    pub height: u32,
    pub tiles_x: u16,
    pub tiles_y: u16,
    pub mip_levels: u8,
    pub bit_depth: u8,
    pub has_alpha: bool,
}

impl Default for EncoderConfig {
    fn default() -> Self {
        Self {
            width: 16,
            height: 16,
            tiles_x: 4,
            tiles_y: 4,
            mip_levels: 3,
            bit_depth: 8,
            has_alpha: false,
        }
    }
}

pub struct Encoder {
    pub cfg: EncoderConfig,
}

impl Encoder {
    pub fn new(cfg: EncoderConfig) -> Self { Self { cfg } }

    /// Placeholder encoder: builds a BciFile with empty tile payloads and index metadata only.
    pub fn encode_placeholder(&self) -> BciFile {
        let header = Header {
            version: Version { major: 0, minor: 1 },
            flags: BciFlags::empty(),
            descriptor: ImageDescriptor {
                width: self.cfg.width,
                height: self.cfg.height,
                bit_depth: self.cfg.bit_depth,
                color_profile: ColorProfile::Srgb,
                has_alpha: self.cfg.has_alpha,
                tiles_x: self.cfg.tiles_x,
                tiles_y: self.cfg.tiles_y,
                mip_levels: self.cfg.mip_levels,
            },
        };

        let mut entries: Vec<IndexEntry> = Vec::new();
        for level in 0..self.cfg.mip_levels {
            for ty in 0..self.cfg.tiles_y {
                for tx in 0..self.cfg.tiles_x {
                    entries.push(IndexEntry {
                        level,
                        tile_x: tx,
                        tile_y: ty,
                        offset: 0,
                        length: 0,
                        checksum: 0,
                    });
                }
            }
        }

        BciFile { header, index: BciIndex { entries }, aux: Some(AuxDirectory { entries: vec![] }) }
    }
}

pub struct Decoder;

impl Decoder {
    pub fn read_from<R: std::io::Read>(r: R) -> Result<BciFile, CoreError> { Ok(BciFile::read_from(r)?) }
}
