#!/usr/bin/env node

import { Command } from 'commander';
import * as fs from 'fs';
import * as wav from 'wav';
import { createConverter, analyze, AudioBuffer } from './index';

const program = new Command();

program
  .name('neuro-mono')
  .description('Neural network-based intelligent stereo to mono audio conversion')
  .version('1.0.0');

program
  .command('convert')
  .description('Convert stereo audio file to mono')
  .argument('<input>', 'Input WAV file path')
  .argument('<output>', 'Output WAV file path')
  .option('-w, --width <level>', 'Preserve stereo width level (0.0-1.0)', '0.7')
  .option('-r, --richness <level>', 'Preserve audio richness level (0.0-1.0)', '0.8')
  .option('-v, --volume <factor>', 'Volume compensation factor (0.5-2.0)', '1.1')
  .option('-q, --quality <level>', 'Processing quality (0.0-1.0)', '0.8')
  .option('-s, --sample-rate <rate>', 'Target sample rate (use source if not specified)')
  .option('--no-spectral', 'Disable spectral analysis')
  .option('--preset <name>', 'Use preset configuration (voice, music, fast)', '')
  .action(async (input: string, output: string, options: any) => {
    try {
      const converter = createConverter();

      if (options.preset) {
        applyPreset(converter, options.preset);
      } else {
        converter
          .preserveWidth(parseFloat(options.width))
          .preserveRichness(parseFloat(options.richness))
          .volumeCompensation(parseFloat(options.volume))
          .quality(parseFloat(options.quality))
          .spectralAnalysis(options.spectral);
      }

      if (options.sampleRate) {
        converter.sampleRate(parseInt(options.sampleRate, 10));
      }

      console.log(`Reading: ${input}`);
      const buffer = await readWavFile(input);
      console.log(`  Sample rate: ${buffer.sampleRate} Hz`);
      console.log(`  Duration: ${(buffer.left.length / buffer.sampleRate).toFixed(2)} seconds`);

      console.log('\nConverting to mono...');
      const mono = converter.convert(buffer);

      console.log(`Writing: ${output}`);
      await writeWavFile(output, mono, buffer.sampleRate);
      console.log('Conversion complete!');
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('analyze')
  .description('Analyze stereo audio characteristics')
  .argument('<input>', 'Input WAV file path')
  .option('-j, --json', 'Output in JSON format')
  .action(async (input: string, options: any) => {
    try {
      console.log(`Analyzing: ${input}`);
      const buffer = await readWavFile(input);
      const analysis = analyze(buffer);

      if (options.json) {
        console.log(JSON.stringify(analysis, null, 2));
      } else {
        console.log('\nStereo Analysis Results:');
        console.log('─'.repeat(40));
        console.log(`Stereo Width:          ${(analysis.width * 100).toFixed(1)}%`);
        console.log(`Spectral Richness:     ${(analysis.richness * 100).toFixed(1)}%`);
        console.log(`RMS Level:             ${analysis.rmsLevel.toFixed(4)}`);
        console.log(`Peak Level:            ${analysis.peakLevel.toFixed(4)}`);
        console.log(`Phase Correlation:     ${analysis.phaseCorrelation.toFixed(4)}`);
        console.log('\nFrequency Distribution:');
        console.log(`  Low:                 ${(analysis.frequencyDistribution.low * 100).toFixed(1)}%`);
        console.log(`  Mid:                 ${(analysis.frequencyDistribution.mid * 100).toFixed(1)}%`);
        console.log(`  High:                ${(analysis.frequencyDistribution.high * 100).toFixed(1)}%`);
        console.log('─'.repeat(40));
      }
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('presets')
  .description('List available presets')
  .action(() => {
    console.log('\nAvailable Presets:');
    console.log('─'.repeat(40));
    console.log('  voice    - Optimized for voice/podcast content');
    console.log('             Width: 0.3, Richness: 0.6, Volume: 1.2x');
    console.log('\n  music    - Optimized for music content');
    console.log('             Width: 0.9, Richness: 0.95, Volume: 1.1x');
    console.log('\n  fast     - Fast processing with basic quality');
    console.log('             Width: 0.5, Richness: 0.5, Quality: 0.5');
    console.log('─'.repeat(40));
  });

program.parse();

function applyPreset(converter: ReturnType<typeof createConverter>, preset: string): void {
  switch (preset.toLowerCase()) {
    case 'voice':
      converter
        .preserveWidth(0.3)
        .preserveRichness(0.6)
        .volumeCompensation(1.2);
      console.log('Using preset: voice');
      break;
    case 'music':
      converter
        .preserveWidth(0.9)
        .preserveRichness(0.95)
        .volumeCompensation(1.1);
      console.log('Using preset: music');
      break;
    case 'fast':
      converter
        .preserveWidth(0.5)
        .preserveRichness(0.5)
        .quality(0.5)
        .spectralAnalysis(false);
      console.log('Using preset: fast');
      break;
    default:
      console.warn(`Unknown preset '${preset}', using defaults`);
  }
}

function readWavFile(filePath: string): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new wav.Reader();
    let leftData: Float32Array | null = null;
    let rightData: Float32Array | null = null;

    reader.on('format', (format: any) => {
      if (format.channels < 1 || format.channels > 2) {
        reject(new Error(`Unsupported channel count: ${format.channels}. Only mono and stereo are supported.`));
        return;
      }
    });

    reader.on('data', (chunk: Buffer) => {
      const samples = new Float32Array(chunk.buffer);
      
      if (leftData === null) {
        leftData = samples;
      } else {
        const newLeft = new Float32Array(leftData.length + samples.length);
        newLeft.set(leftData);
        newLeft.set(samples, leftData.length);
        leftData = newLeft;
      }
    });

    reader.on('end', () => {
      if (!leftData) {
        reject(new Error('No audio data found'));
        return;
      }

      const format = (reader as any)._format;
      
      if (format.channels === 2) {
        const halfLength = Math.floor(leftData.length / 2);
        const left = new Float32Array(halfLength);
        const right = new Float32Array(halfLength);
        
        for (let i = 0; i < halfLength; i++) {
          left[i] = leftData[i * 2];
          right[i] = leftData[i * 2 + 1];
        }
        
        resolve({ left, right, sampleRate: format.sampleRate });
      } else if (format.channels === 1) {
        reject(new Error('Input file is already mono. Stereo input required for conversion.'));
      } else {
        reject(new Error(`Unexpected channel count: ${format.channels}`));
      }
    });

    reader.on('error', reject);

    fs.createReadStream(filePath)
      .pipe(reader)
      .on('error', reject);
  });
}

function writeWavFile(filePath: string, monoData: Float32Array, sampleRate: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels: 1,
      sampleRate: sampleRate,
      bitDepth: 32
    });

    const output = fs.createWriteStream(filePath);
    
    writer.on('error', reject);
    output.on('error', reject);
    output.on('finish', resolve);

    writer.pipe(output);
    
    const buffer = Buffer.from(monoData.buffer);
    writer.write(buffer);
    writer.end();
  });
}
