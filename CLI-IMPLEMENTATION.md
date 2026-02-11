# CLI Implementation Summary

This document summarizes the changes made to add CLI functionality to NeuroMono.

## Changes Made

### 1. New File: `src/cli.ts`
A complete command-line interface implementation with three commands:
- `convert` - Convert stereo WAV files to mono
- `analyze` - Analyze stereo characteristics of audio files
- `presets` - List available configuration presets

### 2. Modified: `package.json`
Added:
- `bin` field: Maps `neuro-mono` command to `./dist/cli.js`
- Dependencies: `commander` (^12.0.0) for CLI parsing, `wav` (^1.0.2) for WAV file I/O
- Keywords: Added CLI-related terms (cli, command-line, audio-converter, wav)

### 3. Modified: `README.md`
Added comprehensive CLI documentation including:
- Installation instructions
- Command reference
- Usage examples
- Preset descriptions
- Common workflows

### 4. New File: `examples/cli-usage.txt`
Practical examples for using the CLI tool, including:
- Basic conversion examples
- Preset usage
- Custom settings
- Batch processing
- Integration with other tools

## Installation & Usage

After pulling these changes, run:

```bash
npm install
npm run build
```

Then you can use the CLI:

```bash
# Show help
npx neuro-mono --help

# Convert a file
npx neuro-mono convert input.wav output.wav

# Analyze a file
npx neuro-mono analyze input.wav

# List presets
npx neuro-mono presets
```

For global installation:
```bash
npm install -g .
neuro-mono convert input.wav output.wav
```

## CLI Features

### Convert Command
- Input/output file paths
- Width preservation (0.0-1.0)
- Richness preservation (0.0-1.0)
- Volume compensation (0.5-2.0)
- Quality setting (0.0-1.0)
- Sample rate conversion
- Spectral analysis toggle
- Preset support (voice, music, fast)

### Analyze Command
- Human-readable or JSON output
- Shows: stereo width, richness, RMS, peak, phase correlation, frequency distribution

### Presets Command
Lists all available presets with their settings:
- voice: Optimized for podcasts/voice
- music: Maximum quality for music
- fast: Quick processing for large files

## Technical Notes

- CLI uses `commander` for argument parsing
- WAV file I/O uses `wav` library
- Reads stereo WAV files (32-bit float format recommended)
- Writes mono WAV files (32-bit float)
- Error handling with user-friendly messages
- Proper exit codes for scripting

## Future Enhancements

Potential improvements:
- Support for additional audio formats (MP3, FLAC, OGG)
- Progress indicators for long conversions
- Parallel batch processing
- Configuration file support
- More sophisticated preset management
- Audio format detection and conversion
- Better handling of various WAV bit depths
