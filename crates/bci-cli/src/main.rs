use std::fs::File;
use std::io::{Read, Write};
use std::path::PathBuf;

use anyhow::{Context, Result};
use clap::{Parser, Subcommand};
use serde::Serialize;

use bci_core::{Decoder, Encoder, EncoderConfig};
use bci_spec::BciFile;

#[derive(Parser, Debug)]
#[command(name = "bci")] 
#[command(about = "BCI image tools", long_about = None)]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand, Debug)]
enum Commands {
    /// Encode a placeholder .bci file (no real compression yet)
    EncodePlaceholder {
        #[arg(long)] width: u32,
        #[arg(long)] height: u32,
        #[arg(long, default_value_t = 4)] tiles_x: u16,
        #[arg(long, default_value_t = 4)] tiles_y: u16,
        #[arg(long, default_value_t = 3)] mip_levels: u8,
        #[arg(long, default_value_t = 8)] bit_depth: u8,
        #[arg(long, default_value_t = false)] alpha: bool,
        /// Output file path (.bci)
        #[arg(short, long)] out: PathBuf,
    },
    /// Inspect a .bci file header/index and print as JSON
    Inspect {
        /// Input .bci file
        #[arg(short, long)] input: PathBuf,
    },
}

#[derive(Serialize)]
struct InspectOut<'a> {
    header: &'a bci_spec::Header,
    index_len: usize,
    has_aux: bool,
}

fn main() -> Result<()> {
    let cli = Cli::parse();
    match cli.command {
        Commands::EncodePlaceholder { width, height, tiles_x, tiles_y, mip_levels, bit_depth, alpha, out } => {
            let enc = Encoder::new(EncoderConfig { width, height, tiles_x, tiles_y, mip_levels, bit_depth, has_alpha: alpha });
            let bci: BciFile = enc.encode_placeholder();
            let mut f = File::create(&out).with_context(|| format!("creating {:?}", out))?;
            bci.write_to(&mut f)?;
            println!("wrote {:?} (placeholder)", out);
        }
        Commands::Inspect { input } => {
            let mut f = File::open(&input).with_context(|| format!("opening {:?}", input))?;
            let bci = Decoder::read_from(&mut f)?;
            let out = InspectOut { header: &bci.header, index_len: bci.index.entries.len(), has_aux: bci.aux.is_some() };
            println!("{}", serde_json::to_string_pretty(&out)?);
        }
    }
    Ok(())
}
