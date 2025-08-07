//! BCI bitstream spec types and simple (de)serialization.

use serde::{Deserialize, Serialize};
use thiserror::Error;

pub const BCI_MAGIC: [u8; 4] = *b"BCI0";

#[derive(Debug, Error)]
pub enum SpecError {
    #[error("invalid magic header")]
    InvalidMagic,
    #[error("serialization error: {0}")]
    Serde(#[from] Box<bincode::ErrorKind>),
    #[error("io error: {0}")]
    Io(#[from] std::io::Error),
}

bitflags::bitflags! {
    #[derive(Serialize, Deserialize)]
    pub struct BciFlags: u32 {
        const LOSSLESS   = 0b00000001;
        const ALPHA      = 0b00000010;
        const HDR        = 0b00000100;
        const AUX        = 0b00001000; // has aux directory
        const ENCRYPTED  = 0b00010000;
        const SIGNED     = 0b00100000;
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct Version {
    pub major: u16,
    pub minor: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ColorProfile {
    Srgb,
    DisplayP3,
    Rec2020,
    Icc { icc_len: u32 }, // ICC blob is stored as its own stream; length here for quick inspect
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImageDescriptor {
    pub width: u32,
    pub height: u32,
    pub bit_depth: u8,    // 8/10/12
    pub color_profile: ColorProfile,
    pub has_alpha: bool,
    pub tiles_x: u16,     // default 4
    pub tiles_y: u16,     // default 4
    pub mip_levels: u8,   // e.g. 3
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AuxType {
    Caption,
    Embedding, // e.g. CLIP
    SegmentationMask,
    Depth,
    Normals,
    FaceLandmarks,
    Custom { fourcc: [u8; 4] },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuxEntry {
    pub aux_type: AuxType,
    pub scale_n: u16,   // numerator of spatial scale relative to main image
    pub scale_d: u16,   // denominator
    pub offset: u64,
    pub length: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndexEntry {
    pub level: u8,      // mip level
    pub tile_x: u16,
    pub tile_y: u16,
    pub offset: u64,
    pub length: u64,
    pub checksum: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Header {
    pub version: Version,
    pub flags: BciFlags,
    pub descriptor: ImageDescriptor,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BciIndex {
    pub entries: Vec<IndexEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuxDirectory {
    pub entries: Vec<AuxEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BciFile {
    pub header: Header,
    pub index: BciIndex,
    pub aux: Option<AuxDirectory>,
}

impl BciFile {
    pub fn write_to<W: std::io::Write>(&self, mut w: W) -> Result<(), SpecError> {
        w.write_all(&BCI_MAGIC)?;
        let encoded = bincode::serialize(self).map_err(|e| SpecError::Serde(e))?;
        let len = (encoded.len() as u64).to_le_bytes();
        w.write_all(&len)?;
        w.write_all(&encoded)?;
        Ok(())
    }

    pub fn read_from<R: std::io::Read>(mut r: R) -> Result<Self, SpecError> {
        let mut magic = [0u8; 4];
        r.read_exact(&mut magic)?;
        if magic != BCI_MAGIC { return Err(SpecError::InvalidMagic); }
        let mut len_buf = [0u8; 8];
        r.read_exact(&mut len_buf)?;
        let len = u64::from_le_bytes(len_buf) as usize;
        let mut buf = vec![0u8; len];
        r.read_exact(&mut buf)?;
        let file: BciFile = bincode::deserialize(&buf).map_err(|e| SpecError::Serde(e))?;
        Ok(file)
    }
}
